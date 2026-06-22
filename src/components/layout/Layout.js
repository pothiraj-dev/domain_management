import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  Chip,
  useMediaQuery,
  Tooltip,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Domain as DomainIcon,
  Assignment as AssignmentIcon,
  Timer as TimerIcon,
  Assessment as AssessmentIcon,
  AccountCircle as AccountCircleIcon,
  Circle as CircleIcon,
  Public as PublicIcon,
  Settings as SettingsIcon,
  Logout as LogoutIcon,
  History as HistoryIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  Chat as ChatIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import api from '../../services/api';
import { setDashboardStats } from '../../store/slices/dashboardSlice';
import { styled, useTheme } from '@mui/material/styles';
import useIdle from '../../hooks/useIdle';
import { getAccessibleMenuItems, hasAnyPermission, MODULES } from '../../services/permissions';
import SessionTimeoutWarning from '../SessionTimeoutWarning';
import Chat from '../Chat/Chat';

const drawerWidth = 280;

// Icon mapping for menu items
const iconMap = {
  DashboardIcon: DashboardIcon,
  BusinessIcon: BusinessIcon,
  PeopleIcon: PeopleIcon,
  DomainIcon: DomainIcon,
  AssignmentIcon: AssignmentIcon,
  TimerIcon: TimerIcon,
  AssessmentIcon: AssessmentIcon,
  HistoryIcon: HistoryIcon,
  SettingsIcon: SettingsIcon,
  AdminPanelSettingsIcon: AdminPanelSettingsIcon,
  ChatIcon: ChatIcon,
};

const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme, open }) => ({
    flexGrow: 1,
    p: 3,
    width: { sm: `calc(100% - ${drawerWidth}px)` },
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    ...(open && {
      width: { sm: `calc(100% - ${drawerWidth}px)` },
    }),
  }),
);

function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, isAuthenticated, permissions } = useSelector((state) => state.auth);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [open, setOpen] = useState(!isMobile);

  // Activate the idle timer when the user is authenticated.
  useIdle({ isAuthenticated });

  // Get accessible menu items based on user permissions
  const accessibleMenuItems = permissions ? getAccessibleMenuItems(permissions, user?.role) : [];

  // Check if user has chat permissions
  const hasChatPermission = permissions ? hasAnyPermission(permissions, MODULES.CHAT) : false;

  const domainsStats = useSelector(state => state.dashboard?.stats?.domains || {});
  const expiredCount = domainsStats.expired || 0;
  const expiringCount = domainsStats.expiring || 0;
  const activeCount = domainsStats.active || 0;

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard/stats');
        dispatch(setDashboardStats(res.data));
      } catch (e) {
        // Optionally handle error
      }
    };
    fetchStats();
  }, [dispatch]);

  // Fetch unread message count
  useEffect(() => {
    if (hasChatPermission && isAuthenticated) {
      const fetchUnreadCount = async () => {
        try {
          const response = await api.get('/chat/unread-count');
          setUnreadMessages(response.data.count || 0);
        } catch (error) {
          console.error('Error fetching unread count:', error);
        }
      };

      fetchUnreadCount();
      // Poll for new messages every 30 seconds
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [hasChatPermission, isAuthenticated]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleChatOpen = () => {
    setChatOpen(true);
    setUnreadMessages(0); // Clear unread count when opening chat
  };

  const handleChatClose = () => {
    setChatOpen(false);
  };

  const drawer = (
    <div>
      <Toolbar sx={{ 
        background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
        minHeight: '80px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <PublicIcon sx={{ 
            fontSize: 32, 
            color: '#ffffff',
            filter: 'drop-shadow(0 2px 4px rgba(255, 255, 255, 0.3))'
          }} />
          <Typography 
            variant="h6" 
            noWrap 
            component="div"
            sx={{
              background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontWeight: 700,
              fontSize: '1.25rem',
              letterSpacing: '-0.025em',
              textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
            }}
          >
            Domain Management
        </Typography>
        </Box>
      </Toolbar>
      <List sx={{ pt: 2 }}>
        {accessibleMenuItems.map((item) => {
          const IconComponent = iconMap[item.icon];
          return (
            <ListItem
              button
              key={item.text}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                mx: 1,
                mb: 0.5,
                borderRadius: 2,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  transform: 'translateX(8px)',
                  '& .MuiListItemIcon-root': {
                    transform: 'scale(1.1)',
                    color: '#f8fafc',
                  }
                },
                '&.Mui-selected': {
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                  borderLeft: '4px solid #ffffff',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.4)',
                  },
                },
              }}
            >
              <ListItemIcon sx={{ 
                color: '#ffffff', 
                minWidth: 40,
                transition: 'all 0.3s ease',
                '&:hover': {
                  color: '#f8fafc',
                  transform: 'scale(1.1)',
                }
              }}>
                {IconComponent ? <IconComponent /> : <DashboardIcon />}
              </ListItemIcon>
              <ListItemText 
                primary={item.text} 
                sx={{ 
                  '& .MuiListItemText-primary': {
                    fontWeight: 500,
                    fontSize: '0.95rem',
                    color: '#f1f5f9'
                  }
                }}
              />
            </ListItem>
          );
        })}
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          borderRadius: 0,
        }}
      >
        <Toolbar sx={{ minHeight: '70px' }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          
          <Box sx={{ flexGrow: 1 }} />

          {/* Domain Status Indicators */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 2, mr: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'rgba(255, 255, 255, 0.9)' }}>
              Domain Status:
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Tooltip title="Active Domains">
              <Chip
                icon={<CircleIcon sx={{ fontSize: 16 }} />}
                  label={activeCount}
                size="small"
                sx={{
                    backgroundColor: 'rgba(22, 163, 74, 0.2)',
                    color: '#bbf7d0',
                  fontWeight: 600,
                    '& .MuiChip-icon': { color: '#16a34a' }
                }}
              />
              </Tooltip>
              <Tooltip title="Expiring Domains">
              <Chip
                icon={<CircleIcon sx={{ fontSize: 16 }} />}
                label={expiringCount}
                size="small"
                sx={{
                  backgroundColor: 'rgba(245, 158, 11, 0.2)',
                  color: '#fed7aa',
                  fontWeight: 600,
                  '& .MuiChip-icon': { color: '#f59e0b' }
                }}
              />
              </Tooltip>
              <Tooltip title="Expired Domains">
              <Chip
                icon={<CircleIcon sx={{ fontSize: 16 }} />}
                  label={expiredCount}
                size="small"
                sx={{
                    backgroundColor: 'rgba(220, 38, 38, 0.2)',
                    color: '#fecaca',
                  fontWeight: 600,
                    '& .MuiChip-icon': { color: '#dc2626' }
                }}
              />
              </Tooltip>
            </Box>
          </Box>

          {/* Chat Button in Header */}
          {hasChatPermission && (
            <Tooltip title="Internal Chat">
              <IconButton
                color="inherit"
                onClick={handleChatOpen}
                sx={{ mr: 2 }}
              >
                <Badge badgeContent={unreadMessages} color="error">
                  <ChatIcon />
                </Badge>
              </IconButton>
            </Tooltip>
          )}

          {/* User Menu */}
          <IconButton
            size="large"
            edge="end"
            aria-label="account of current user"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            onClick={handleMenuOpen}
            color="inherit"
          >
            <Avatar sx={{ 
              width: 36, 
              height: 36,
              background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
              fontWeight: 600
            }}>
              {user?.name?.charAt(0)?.toUpperCase() || <AccountCircleIcon />}
            </Avatar>
          </IconButton>
          <Menu
            id="menu-appbar"
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            PaperProps={{
              sx: {
                borderRadius: 2,
                mt: 1,
                minWidth: 200,
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              }
            }}
          >
            <MenuItem onClick={handleMenuClose} sx={{ py: 1.5 }}>
              <AccountCircleIcon sx={{ mr: 2, color: 'primary.main' }} />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {user?.name || 'User'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.email || 'user@example.com'}
                </Typography>
              </Box>
            </MenuItem>
            {hasChatPermission && (
              <MenuItem onClick={() => { handleChatOpen(); handleMenuClose(); }} sx={{ py: 1.5 }}>
                <ChatIcon sx={{ mr: 2, color: 'primary.main' }} />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography>Chat</Typography>
                  {unreadMessages > 0 && (
                    <Badge badgeContent={unreadMessages} color="error" size="small" />
                  )}
                </Box>
              </MenuItem>
            )}
            <MenuItem onClick={handleLogout} sx={{ py: 1.5 }}>
              <LogoutIcon sx={{ mr: 2, color: 'error.main' }} />
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
              color: '#f8fafc',
              borderRight: 'none',
              boxShadow: '4px 0 8px rgba(0, 0, 0, 0.1)',
              borderRadius: 0,
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
              color: '#f8fafc',
              borderRight: 'none',
              boxShadow: '4px 0 8px rgba(0, 0, 0, 0.1)',
              borderRadius: 0,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Main open={open}>
        <Toolbar sx={{ minHeight: '70px' }} />
        <Outlet />
      </Main>
      
      {/* Floating Chat Button */}
      {hasChatPermission && (
        <Fab
          color="primary"
          aria-label="chat"
          onClick={handleChatOpen}
          sx={{
            position: 'fixed',
            bottom: 16,
            right: 16,
            zIndex: 1000,
            background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
            '&:hover': {
              background: 'linear-gradient(160deg, rgba(79, 70, 229, 1) 0%, rgba(124, 58, 237, 1) 100%)',
              transform: 'scale(1.1)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          <Badge badgeContent={unreadMessages} color="error">
            <ChatIcon />
          </Badge>
        </Fab>
      )}
      
      {/* Chat Dialog */}
      <Dialog
        open={chatOpen}
        onClose={handleChatClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            height: '80vh',
            maxHeight: '80vh',
            borderRadius: 3,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%)',
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Internal Chat
          </Typography>
          <IconButton
            onClick={handleChatClose}
            sx={{ color: 'white' }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column' }}>
          <Chat />
        </DialogContent>
      </Dialog>
      
      {/* Session Timeout Warning */}
      <SessionTimeoutWarning isAuthenticated={isAuthenticated} />
    </Box>
  );
}

export default Layout; 