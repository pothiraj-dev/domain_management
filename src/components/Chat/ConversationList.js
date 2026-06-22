import React from 'react';
import {
  List,
  ListItem,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Typography,
  Badge,
  Chip,
  Box,
  Divider
} from '@mui/material';
import {
  Group as GroupIcon,
  Person as PersonIcon,
  Circle as CircleIcon
} from '@mui/icons-material';

const ConversationList = ({ conversations, selectedConversation, onConversationSelect, onlineUsers }) => {
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const isUserOnline = (userId) => {
    const user = onlineUsers.find(u => u.id === userId);
    return user?.is_online || false;
  };

  const getConversationName = (conversation) => {
    if (conversation.type === 'direct') {
      return conversation.other_user_name;
    }
    return conversation.name;
  };

  const getConversationAvatar = (conversation) => {
    if (conversation.type === 'direct') {
      return (
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          badgeContent={
            isUserOnline(conversation.other_user_id) ? (
              <CircleIcon sx={{ fontSize: 12, color: 'success.main' }} />
            ) : null
          }
        >
          <Avatar>
            <PersonIcon />
          </Avatar>
        </Badge>
      );
    }
    
    return (
      <Avatar sx={{ bgcolor: 'primary.main' }}>
        <GroupIcon />
      </Avatar>
    );
  };

  const getLastMessage = (conversation) => {
    if (!conversation.last_message) {
      return 'No messages yet';
    }
    
    // Truncate long messages
    const message = conversation.last_message;
    return message.length > 50 ? `${message.substring(0, 50)}...` : message;
  };

  if (conversations.length === 0) {
    return (
      <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
        <Typography variant="body2">
          No conversations yet
        </Typography>
        <Typography variant="caption">
          Start a conversation to begin chatting
        </Typography>
      </Box>
    );
  }

  return (
    <List sx={{ p: 0 }}>
      {conversations.map((conversation, index) => {
        const isSelected = selectedConversation && 
          selectedConversation.conversation_id === conversation.conversation_id &&
          selectedConversation.type === conversation.type;
        
        return (
          <React.Fragment key={`${conversation.type}_${conversation.conversation_id || conversation.id}`}>
            <ListItem disablePadding>
              <ListItemButton
                selected={isSelected}
                onClick={() => onConversationSelect(conversation)}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: 'primary.light',
                    '&:hover': {
                      backgroundColor: 'primary.light',
                    },
                  },
                }}
              >
                <ListItemAvatar>
                  {getConversationAvatar(conversation)}
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography
                        variant="subtitle2"
                        sx={{
                          fontWeight: conversation.unread_count > 0 ? 'bold' : 'normal',
                          color: conversation.unread_count > 0 ? 'text.primary' : 'text.primary'
                        }}
                      >
                        {getConversationName(conversation)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatTime(conversation.last_message_time)}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography
                        variant="body2"
                        sx={{
                          color: conversation.unread_count > 0 ? 'text.primary' : 'text.secondary',
                          fontWeight: conversation.unread_count > 0 ? 'medium' : 'normal',
                          maxWidth: '70%'
                        }}
                      >
                        {getLastMessage(conversation)}
                      </Typography>
                      {conversation.unread_count > 0 && (
                        <Chip
                          label={conversation.unread_count}
                          size="small"
                          color="primary"
                          sx={{ minWidth: 20, height: 20, fontSize: '0.75rem' }}
                        />
                      )}
                    </Box>
                  }
                />
              </ListItemButton>
            </ListItem>
            {index < conversations.length - 1 && <Divider />}
          </React.Fragment>
        );
      })}
    </List>
  );
};

export default ConversationList; 