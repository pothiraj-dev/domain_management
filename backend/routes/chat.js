const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getConversations,
  getMessages,
  sendMessage,
  createGroupConversation,
  getOnlineUsers,
  updateOnlineStatus,
  getUnreadCount,
  markAsRead
} = require('../controllers/chatController');

// Get user's conversations
router.get('/conversations', authenticateToken, getConversations);

// Get messages for a conversation (updated to match frontend)
router.get('/conversations/:type/:conversationId/messages', authenticateToken, getMessages);

// Send a message
router.post('/messages', authenticateToken, sendMessage);

// Create a group conversation
router.post('/conversations/group', authenticateToken, createGroupConversation);

// Get online users
router.get('/users/online', authenticateToken, getOnlineUsers);

// Update online status
router.put('/users/status', authenticateToken, updateOnlineStatus);

// Get unread message count
router.get('/unread-count', authenticateToken, getUnreadCount);

// Mark messages as read
router.post('/mark-read', authenticateToken, markAsRead);

module.exports = router; 