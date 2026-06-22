const { pool } = require('../config/database');

// Get all conversations for a user
const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const connection = await pool.getConnection();
    
    try {
      // Get direct message conversations
      const [directMessages] = await connection.query(`
        SELECT DISTINCT 
          CASE 
            WHEN m.sender_id = ? THEN m.receiver_id
            ELSE m.sender_id
          END as other_user_id,
          u.name as other_user_name,
          u.email as other_user_email,
          u.status as other_user_status,
          (SELECT message FROM chat_messages 
           WHERE (sender_id = ? AND receiver_id = other_user_id) 
              OR (sender_id = other_user_id AND receiver_id = ?)
           ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM chat_messages 
           WHERE (sender_id = ? AND receiver_id = other_user_id) 
              OR (sender_id = other_user_id AND receiver_id = ?)
           ORDER BY created_at DESC LIMIT 1) as last_message_time,
          (SELECT COUNT(*) FROM chat_messages 
           WHERE sender_id = other_user_id AND receiver_id = ? AND is_read = FALSE) as unread_count
        FROM chat_messages m
        JOIN users u ON (m.sender_id = ? AND u.id = m.receiver_id) 
                    OR (m.receiver_id = ? AND u.id = m.sender_id)
        WHERE m.sender_id = ? OR m.receiver_id = ?
        ORDER BY last_message_time DESC
      `, [userId, userId, userId, userId, userId, userId, userId, userId, userId, userId]);

      // Get group conversations
      const [groupConversations] = await connection.query(`
        SELECT 
          c.id,
          c.name,
          c.is_group,
          c.created_at,
          (SELECT message FROM chat_conversation_messages 
           WHERE conversation_id = c.id 
           ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM chat_conversation_messages 
           WHERE conversation_id = c.id 
           ORDER BY created_at DESC LIMIT 1) as last_message_time,
          (SELECT COUNT(*) FROM chat_conversation_messages 
           WHERE conversation_id = c.id AND sender_id != ? AND created_at > 
             (SELECT COALESCE(MAX(created_at), '1970-01-01') FROM chat_conversation_messages 
              WHERE conversation_id = c.id AND sender_id = ?)) as unread_count
        FROM chat_conversations c
        JOIN chat_conversation_participants cp ON c.id = cp.conversation_id
        WHERE cp.user_id = ? AND c.is_group = TRUE
        ORDER BY last_message_time DESC
      `, [userId, userId, userId]);

      const conversations = [
        ...directMessages.map(msg => ({
          ...msg,
          type: 'direct',
          conversation_id: `direct_${msg.other_user_id}`
        })),
        ...groupConversations.map(conv => ({
          ...conv,
          type: 'group'
        }))
      ];

      res.json(conversations);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Error fetching conversations' });
  }
};

// Get messages for a conversation
const getMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const { conversationId, type } = req.params;
    const connection = await pool.getConnection();
    
    try {
      let messages = [];
      
      if (type === 'direct') {
        const otherUserId = conversationId.replace('direct_', '');
        
        // Get direct messages
        const [directMessages] = await connection.query(`
          SELECT 
            m.*,
            u.name as sender_name,
            u.email as sender_email
          FROM chat_messages m
          JOIN users u ON m.sender_id = u.id
          WHERE (m.sender_id = ? AND m.receiver_id = ?) 
             OR (m.sender_id = ? AND m.receiver_id = ?)
          ORDER BY m.created_at ASC
        `, [userId, otherUserId, otherUserId, userId]);
        
        messages = directMessages;
        
        // Mark messages as read
        await connection.query(`
          UPDATE chat_messages 
          SET is_read = TRUE 
          WHERE sender_id = ? AND receiver_id = ? AND is_read = FALSE
        `, [otherUserId, userId]);
        
      } else if (type === 'group') {
        // Check if user is participant in this group
        const [participants] = await connection.query(`
          SELECT user_id FROM chat_conversation_participants 
          WHERE conversation_id = ? AND user_id = ?
        `, [conversationId, userId]);
        
        if (participants.length === 0) {
          return res.status(403).json({ message: 'Not a participant in this conversation' });
        }
        
        // Get group messages
        const [groupMessages] = await connection.query(`
          SELECT 
            m.*,
            u.name as sender_name,
            u.email as sender_email
          FROM chat_conversation_messages m
          JOIN users u ON m.sender_id = u.id
          WHERE m.conversation_id = ?
          ORDER BY m.created_at ASC
        `, [conversationId]);
        
        messages = groupMessages;
      }
      
      res.json(messages);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};

// Send a message
const sendMessage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { conversationId, type, message, messageType = 'text' } = req.body;
    const connection = await pool.getConnection();
    
    try {
      let result;
      
      if (type === 'direct') {
        const receiverId = conversationId.replace('direct_', '');
        
        // Insert direct message
        const [insertResult] = await connection.query(`
          INSERT INTO chat_messages (sender_id, receiver_id, message, message_type)
          VALUES (?, ?, ?, ?)
        `, [userId, receiverId, message, messageType]);
        
        // Get the created message with sender info
        const [messages] = await connection.query(`
          SELECT 
            m.*,
            u.name as sender_name,
            u.email as sender_email
          FROM chat_messages m
          JOIN users u ON m.sender_id = u.id
          WHERE m.id = ?
        `, [insertResult.insertId]);
        
        result = messages[0];
        
      } else if (type === 'group') {
        // Check if user is participant in this group
        const [participants] = await connection.query(`
          SELECT user_id FROM chat_conversation_participants 
          WHERE conversation_id = ? AND user_id = ?
        `, [conversationId, userId]);
        
        if (participants.length === 0) {
          return res.status(403).json({ message: 'Not a participant in this conversation' });
        }
        
        // Insert group message
        const [insertResult] = await connection.query(`
          INSERT INTO chat_conversation_messages (conversation_id, sender_id, message, message_type)
          VALUES (?, ?, ?, ?)
        `, [conversationId, userId, message, messageType]);
        
        // Get the created message with sender info
        const [messages] = await connection.query(`
          SELECT 
            m.*,
            u.name as sender_name,
            u.email as sender_email
          FROM chat_conversation_messages m
          JOIN users u ON m.sender_id = u.id
          WHERE m.id = ?
        `, [insertResult.insertId]);
        
        result = messages[0];
      }
      
      res.status(201).json(result);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message' });
  }
};

// Create a new group conversation
const createGroupConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, participantIds } = req.body;
    const connection = await pool.getConnection();
    
    try {
      // Create conversation
      const [conversationResult] = await connection.query(`
        INSERT INTO chat_conversations (name, is_group, created_by)
        VALUES (?, TRUE, ?)
      `, [name, userId]);
      
      const conversationId = conversationResult.insertId;
      
      // Add participants (including creator)
      const allParticipants = [...new Set([userId, ...participantIds])];
      for (const participantId of allParticipants) {
        await connection.query(`
          INSERT INTO chat_conversation_participants (conversation_id, user_id, is_admin)
          VALUES (?, ?, ?)
        `, [conversationId, participantId, participantId === userId]);
      }
      
      // Get the created conversation
      const [conversations] = await connection.query(`
        SELECT * FROM chat_conversations WHERE id = ?
      `, [conversationId]);
      
      res.status(201).json(conversations[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error creating group conversation:', error);
    res.status(500).json({ message: 'Error creating group conversation' });
  }
};

// Get online users
const getOnlineUsers = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    try {
      const [users] = await connection.query(`
        SELECT 
          u.id,
          u.name,
          u.email,
          u.status,
          COALESCE(uos.is_online, FALSE) as is_online,
          uos.last_seen
        FROM users u
        LEFT JOIN user_online_status uos ON u.id = uos.user_id
        WHERE u.status = 'active'
        ORDER BY uos.is_online DESC, u.name ASC
      `);
      
      res.json(users);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching online users:', error);
    res.status(500).json({ message: 'Error fetching online users' });
  }
};

// Update user online status
const updateOnlineStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { isOnline } = req.body;
    const connection = await pool.getConnection();
    
    try {
      await connection.query(`
        INSERT INTO user_online_status (user_id, is_online, last_seen)
        VALUES (?, ?, NOW())
        ON DUPLICATE KEY UPDATE 
          is_online = VALUES(is_online),
          last_seen = NOW()
      `, [userId, isOnline]);
      
      res.json({ message: 'Status updated successfully' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error updating online status:', error);
    res.status(500).json({ message: 'Error updating online status' });
  }
};

// Get unread message count for current user
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get unread count for direct messages
    const [directMessages] = await pool.query(`
      SELECT COUNT(*) as count
      FROM chat_messages
      WHERE receiver_id = ? AND is_read = FALSE
    `, [userId]);

    // Get unread count for group messages
    const [groupMessages] = await pool.query(`
      SELECT COUNT(*) as count
      FROM chat_conversation_messages ccm
      JOIN chat_conversation_participants ccp ON ccm.conversation_id = ccp.conversation_id
      WHERE ccp.user_id = ? AND ccm.sender_id != ?
      AND ccm.id > (
        SELECT COALESCE(MAX(message_id), 0)
        FROM chat_message_reads
        WHERE user_id = ? AND conversation_id = ccm.conversation_id
      )
    `, [userId, userId, userId]);

    const totalUnread = (directMessages[0]?.count || 0) + (groupMessages[0]?.count || 0);

    res.json({ count: totalUnread });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ message: 'Failed to get unread count' });
  }
};

// Mark messages as read
const markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { conversationId, messageId } = req.body;

    if (conversationId) {
      // Mark group conversation messages as read
      await pool.query(`
        INSERT INTO chat_message_reads (user_id, conversation_id, message_id, read_at)
        VALUES (?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE read_at = NOW()
      `, [userId, conversationId, messageId]);
    } else {
      // Mark direct messages as read
      await pool.query(`
        UPDATE chat_messages
        SET is_read = TRUE
        WHERE receiver_id = ? AND sender_id = ?
      `, [userId, req.body.senderId]);
    }

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ message: 'Failed to mark messages as read' });
  }
};

module.exports = {
  getConversations,
  getMessages,
  sendMessage,
  createGroupConversation,
  getOnlineUsers,
  updateOnlineStatus,
  getUnreadCount,
  markAsRead
}; 