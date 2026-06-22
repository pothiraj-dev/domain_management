import React from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  Avatar,
  Chip,
  Divider,
  CircularProgress
} from '@mui/material';
import {
  Send as SendIcon,
  Group as GroupIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { useSelector } from 'react-redux';

const MessageArea = ({ 
  conversation, 
  messages, 
  onSendMessage, 
  newMessage, 
  setNewMessage, 
  sending, 
  onKeyPress,
  messagesEndRef 
}) => {
  const currentUser = useSelector(state => state.auth.user);

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getConversationHeader = () => {
    if (conversation.type === 'direct') {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar>
            <PersonIcon />
          </Avatar>
          <Box>
            <Typography variant="h6">{conversation.other_user_name}</Typography>
            <Typography variant="caption" color="text.secondary">
              {conversation.other_user_email}
            </Typography>
          </Box>
        </Box>
      );
    }

    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Avatar sx={{ bgcolor: 'primary.main' }}>
          <GroupIcon />
        </Avatar>
        <Box>
          <Typography variant="h6">{conversation.name}</Typography>
          <Typography variant="caption" color="text.secondary">
            Group conversation
          </Typography>
        </Box>
      </Box>
    );
  };

  const renderMessage = (message) => {
    const isOwnMessage = message.sender_id === currentUser?.id;
    const showDate = true; // You can add logic to show date only when it changes

    return (
      <Box key={message.id}>
        {showDate && (
          <Box sx={{ textAlign: 'center', my: 2 }}>
            <Chip
              label={formatDate(message.created_at)}
              size="small"
              variant="outlined"
              sx={{ backgroundColor: 'background.paper' }}
            />
          </Box>
        )}
        <Box
          sx={{
            display: 'flex',
            justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
            mb: 1,
            px: 2
          }}
        >
          <Box
            sx={{
              maxWidth: '70%',
              display: 'flex',
              flexDirection: isOwnMessage ? 'row-reverse' : 'row',
              alignItems: 'flex-end',
              gap: 1
            }}
          >
            {!isOwnMessage && (
              <Avatar sx={{ width: 32, height: 32 }}>
                <PersonIcon />
              </Avatar>
            )}
            <Box>
              {!isOwnMessage && conversation.type === 'group' && (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                  {message.sender_name}
                </Typography>
              )}
              <Paper
                sx={{
                  p: 1.5,
                  backgroundColor: isOwnMessage ? 'primary.main' : 'grey.100',
                  color: isOwnMessage ? 'white' : 'text.primary',
                  borderRadius: 2,
                  wordBreak: 'break-word'
                }}
              >
                <Typography variant="body2">{message.message}</Typography>
              </Paper>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ 
                  display: 'block', 
                  mt: 0.5,
                  textAlign: isOwnMessage ? 'right' : 'left',
                  ml: isOwnMessage ? 0 : 1
                }}
              >
                {formatTime(message.created_at)}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    );
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Paper sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        {getConversationHeader()}
      </Paper>

      {/* Messages */}
      <Box sx={{ flex: 1, overflow: 'auto', py: 1 }}>
        {messages.length === 0 ? (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            height: '100%',
            color: 'text.secondary'
          }}>
            <Typography variant="body2">
              No messages yet. Start the conversation!
            </Typography>
          </Box>
        ) : (
          messages.map(renderMessage)
        )}
        <div ref={messagesEndRef} />
      </Box>

      {/* Message Input */}
      <Paper sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={onKeyPress}
            disabled={sending}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
              }
            }}
          />
          <IconButton
            color="primary"
            onClick={onSendMessage}
            disabled={!newMessage.trim() || sending}
            sx={{
              backgroundColor: 'primary.main',
              color: 'white',
              '&:hover': {
                backgroundColor: 'primary.dark',
              },
              '&.Mui-disabled': {
                backgroundColor: 'grey.300',
                color: 'grey.500',
              }
            }}
          >
            {sending ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
          </IconButton>
        </Box>
      </Paper>
    </Box>
  );
};

export default MessageArea; 