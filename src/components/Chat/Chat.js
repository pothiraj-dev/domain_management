import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  TextField,
  IconButton,
  Badge,
  Divider,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  OutlinedInput,
  Checkbox,
  ListItemButton,
  Tooltip,
  Alert
} from '@mui/material';
import {
  Send as SendIcon,
  Add as AddIcon,
  Group as GroupIcon,
  Person as PersonIcon,
  MoreVert as MoreVertIcon,
  Search as SearchIcon,
  Circle as CircleIcon
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import ConversationList from './ConversationList';
import MessageArea from './MessageArea';
import CreateGroupDialog from './CreateGroupDialog';
import UserList from './UserList';

const Chat = () => {
  const user = useSelector(state => state.auth.user);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showUserList, setShowUserList] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef(null);
  const pollingIntervalRef = useRef(null);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Polling for new messages and online status
  useEffect(() => {
    const pollData = async () => {
      try {
        await Promise.all([
          fetchConversations(),
          fetchOnlineUsers()
        ]);
        setLoading(false);
      } catch (error) {
        console.error('Error polling data:', error);
        setLoading(false);
      }
    };

    // Initial load
    pollData();

    // Set up polling every 5 seconds
    pollingIntervalRef.current = setInterval(pollData, 5000);

    // Update online status
    updateOnlineStatus(true);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      updateOnlineStatus(false);
    };
  }, []);

  // Fetch conversations
  const fetchConversations = async () => {
    try {
      const response = await api.get('/chat/conversations');
      setConversations(response.data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setError('Failed to load conversations');
    }
  };

  // Fetch messages for selected conversation
  const fetchMessages = async (conversationId, type) => {
    try {
      const response = await api.get(`/chat/conversations/${type}/${conversationId}/messages`);
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
      setError('Failed to load messages');
    }
  };

  // Fetch online users
  const fetchOnlineUsers = async () => {
    try {
      const response = await api.get('/chat/users/online');
      setOnlineUsers(response.data);
    } catch (error) {
      console.error('Error fetching online users:', error);
    }
  };

  // Update online status
  const updateOnlineStatus = async (isOnline) => {
    try {
      await api.put('/chat/users/status', { isOnline });
    } catch (error) {
      console.error('Error updating online status:', error);
    }
  };

  // Handle conversation selection
  const handleConversationSelect = (conversation) => {
    setSelectedConversation(conversation);
    fetchMessages(conversation.conversation_id || conversation.id, conversation.type);
  };

  // Send message
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    setSending(true);
    try {
      const payload = {
        conversationId: selectedConversation.conversation_id || selectedConversation.id,
        type: selectedConversation.type,
        message: newMessage.trim(),
        messageType: 'text'
      };

      const response = await api.post('/chat/messages', payload);
      
      // Add new message to the list
      setMessages(prev => [...prev, response.data]);
      setNewMessage('');
      
      // Update conversation list to show latest message
      await fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  // Handle key press in message input
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Create new group conversation
  const handleCreateGroup = async (groupData) => {
    try {
      await api.post('/chat/conversations/group', groupData);
      setShowCreateGroup(false);
      await fetchConversations();
    } catch (error) {
      console.error('Error creating group:', error);
      setError('Failed to create group');
    }
  };

  // Start direct message
  const handleStartDirectMessage = async (otherUser) => {
    try {
      // Check if conversation already exists
      const existingConversation = conversations.find(
        conv => conv.type === 'direct' && conv.other_user_id === otherUser.id
      );

      if (existingConversation) {
        handleConversationSelect(existingConversation);
      } else {
        // Create a new conversation by sending a message
        const payload = {
          conversationId: `direct_${otherUser.id}`,
          type: 'direct',
          message: 'Hello! 👋',
          messageType: 'text'
        };

        await api.post('/chat/messages', payload);
        await fetchConversations();
        
        // Find and select the new conversation
        const newConversations = await api.get('/chat/conversations');
        const newConversation = newConversations.data.find(
          conv => conv.type === 'direct' && conv.other_user_id === otherUser.id
        );
        
        if (newConversation) {
          handleConversationSelect(newConversation);
        }
      }
      
      setShowUserList(false);
    } catch (error) {
      console.error('Error starting direct message:', error);
      setError('Failed to start conversation');
    }
  };

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv => {
    const searchLower = searchTerm.toLowerCase();
    if (conv.type === 'direct') {
      return conv.other_user_name.toLowerCase().includes(searchLower) ||
             conv.other_user_email.toLowerCase().includes(searchLower);
    } else {
      return conv.name.toLowerCase().includes(searchLower);
    }
  });

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Typography>Loading chat...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Paper sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            Internal Chat
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Start Direct Message">
              <IconButton onClick={() => setShowUserList(true)} color="primary">
                <PersonIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Create Group">
              <IconButton onClick={() => setShowCreateGroup(true)} color="primary">
                <GroupIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Paper>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ m: 2 }}>
          {error}
        </Alert>
      )}

      {/* Main Chat Area */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Conversation List */}
        <Box sx={{ width: 350, borderRight: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column' }}>
          {/* Search */}
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
          </Box>

          {/* Conversations */}
          <Box sx={{ flex: 1, overflow: 'auto' }}>
            <ConversationList
              conversations={filteredConversations}
              selectedConversation={selectedConversation}
              onConversationSelect={handleConversationSelect}
              onlineUsers={onlineUsers}
            />
          </Box>
        </Box>

        {/* Message Area */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {selectedConversation ? (
            <MessageArea
              conversation={selectedConversation}
              messages={messages}
              onSendMessage={handleSendMessage}
              newMessage={newMessage}
              setNewMessage={setNewMessage}
              sending={sending}
              onKeyPress={handleKeyPress}
              messagesEndRef={messagesEndRef}
            />
          ) : (
            <Box sx={{ 
              flex: 1, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexDirection: 'column',
              color: 'text.secondary'
            }}>
              <Typography variant="h6" gutterBottom>
                Welcome to Internal Chat
              </Typography>
              <Typography variant="body2" textAlign="center">
                Select a conversation from the list or start a new one
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Dialogs */}
      <CreateGroupDialog
        open={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        onCreateGroup={handleCreateGroup}
        users={onlineUsers}
      />

      <UserList
        open={showUserList}
        onClose={() => setShowUserList(false)}
        users={onlineUsers}
        onUserSelect={handleStartDirectMessage}
        currentUserId={user?.id}
      />
    </Box>
  );
};

export default Chat; 