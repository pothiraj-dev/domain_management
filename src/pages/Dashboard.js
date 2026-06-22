import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Button,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from '@mui/material';
import {
  Business as BusinessIcon,
  Domain as DomainIcon,
  Timer as TimerIcon,
  Person as PersonIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Close as CloseIcon,
  EventNote as EventNoteIcon,
  Circle as CircleIcon,
  Assessment as AssessmentIcon,
} from '@mui/icons-material';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import { parseISO } from 'date-fns';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import moment from 'moment';
import { useTheme } from '@mui/material/styles';
import { setDashboardStats } from '../store/slices/dashboardSlice';
import { getAccessibleMenuItems } from '../services/permissions';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const localizer = momentLocalizer(moment);

// Helper function to calculate days remaining
const getDaysRemaining = (expiryDate) => {
  if (!expiryDate) return 'N/A';
  const today = new Date();
  const expiry = new Date(expiryDate);
  // Reset time part to compare dates only
  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 0 ? diffDays : 'Expired';
};

// Helper to calculate days remaining or since expiry
const getDaysForDomain = (expiryDate) => {
  if (!expiryDate) return 'N/A';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

function Dashboard() {
  const { user, permissions } = useSelector((state) => state.auth);
  const [stats, setStats] = useState({
    organizations: 0,
    users: 0,
    domains: { total: 0, expiring: 0, expired: 0, active: 0 },
  });
  const [recentActivities, setRecentActivities] = useState({
    expiringDomains: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [domainDialogOpen, setDomainDialogOpen] = useState(false);
  const [domainDialogStatus, setDomainDialogStatus] = useState('');
  const [domainDialogList, setDomainDialogList] = useState([]);
  const [allDomains, setAllDomains] = useState([]);
  const [allOrganizations, setAllOrganizations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [statDialogOpen, setStatDialogOpen] = useState(false);
  const [statDialogType, setStatDialogType] = useState('');
  const [statDialogList, setStatDialogList] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const theme = useTheme();
  const dispatch = useDispatch();

  const accessibleMenuItems = permissions ? getAccessibleMenuItems(permissions) : [];

  useEffect(() => {
    fetchDashboardData();
    fetchAllDomains();
    fetchAllOrganizations();
    fetchAllUsers();
  }, []);

    const fetchDashboardData = async () => {
      try {
      setLoading(true);
      setError('');
      // Fetch dashboard statistics (no filters)
      const statsResponse = await api.get('/dashboard/stats');
      setStats(statsResponse.data);
      dispatch(setDashboardStats(statsResponse.data));

      // Fetch recent activities (no filters)
      const activitiesResponse = await api.get('/dashboard/recent-activities');
      setRecentActivities(activitiesResponse.data);
    } catch (error) {
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllDomains = async () => {
    try {
      const response = await api.get('/domains');
      setAllDomains(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setAllDomains([]);
    }
  };

  const fetchAllOrganizations = async () => {
    try {
      const response = await api.get('/organizations');
      setAllOrganizations(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setAllOrganizations([]);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await api.get('/users');
      setAllUsers(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
      setAllUsers([]);
    }
  };



  const StatCard = ({ title, value, icon, color, subtitle, onClick, clickable }) => (
    <Card
      sx={{ 
        height: '100%', 
        background: `linear-gradient(135deg, ${color}15 0%, ${color}08 100%)`,
        border: `2px solid ${color}30`,
        borderRadius: 3,
        cursor: clickable ? 'pointer' : 'default', 
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
        position: 'relative',
        overflow: 'hidden',
        '&:hover': clickable ? { 
          transform: 'translateY(-8px)',
          boxShadow: `0 20px 40px ${color}40`,
          border: `2px solid ${color}60`,
        } : {},
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: `linear-gradient(90deg, ${color}, ${color}80)`,
        }
      }}
      onClick={clickable ? onClick : undefined}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Box sx={{ 
            p: 1.5, 
            borderRadius: 2, 
            background: `linear-gradient(135deg, ${color}, ${color}80)`,
            color: 'white',
            mr: 2,
            boxShadow: `0 4px 12px ${color}40`
          }}>
          {icon}
          </Box>
          <Typography variant="h6" component="div" sx={{ 
            ml: 1, 
            fontWeight: 'bold',
            background: `linear-gradient(45deg, ${color}, ${color}80)`,
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            {title}
          </Typography>
        </Box>
        <Typography variant="h3" component="div" sx={{ 
          fontWeight: 'bold',
          background: `linear-gradient(45deg, ${color}, ${color}80)`,
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textShadow: `0 2px 4px ${color}20`,
          mb: 1
        }}>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ 
            mt: 1,
            color: 'text.secondary',
            fontWeight: 'medium',
            opacity: 0.8
          }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  const ActivityItem = ({ icon, primary, secondary, color = 'primary' }) => (
    <ListItem sx={{ 
      borderRadius: 2, 
      mb: 1, 
      background: `linear-gradient(135deg, ${color === 'primary' ? '#1976d2' : '#7b1fa2'}10 0%, ${color === 'primary' ? '#1976d2' : '#7b1fa2'}05 100%)`,
      border: `1px solid ${color === 'primary' ? '#1976d2' : '#7b1fa2'}20`,
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateX(8px)',
        background: `linear-gradient(135deg, ${color === 'primary' ? '#1976d2' : '#7b1fa2'}20 0%, ${color === 'primary' ? '#1976d2' : '#7b1fa2'}10 100%)`,
        boxShadow: `0 4px 12px ${color === 'primary' ? '#1976d2' : '#7b1fa2'}30`
      }
    }}>
      <ListItemIcon sx={{ 
        color: `${color === 'primary' ? '#1976d2' : '#7b1fa2'}`,
        background: `linear-gradient(135deg, ${color === 'primary' ? '#1976d2' : '#7b1fa2'}20, ${color === 'primary' ? '#1976d2' : '#7b1fa2'}10)`,
        borderRadius: 1,
        p: 0.5,
        mr: 2
      }}>
        {icon}
      </ListItemIcon>
      <ListItemText
        primary={primary}
        secondary={secondary}
        primaryTypographyProps={{ 
          variant: 'body2', 
          fontWeight: 'medium',
          color: 'text.primary'
        }}
        secondaryTypographyProps={{ 
          variant: 'caption',
          color: 'text.secondary'
        }}
      />
    </ListItem>
  );

  // Helper to filter domains by status
  const getDomainsByStatus = (status) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (status === 'expired') {
      return allDomains.filter(domain => {
        const expiry = new Date(domain.expiry_date);
        expiry.setHours(0, 0, 0, 0);
        return expiry < today;
      });
    } else if (status === 'expiring') {
      return allDomains.filter(domain => {
        const expiry = new Date(domain.expiry_date);
        expiry.setHours(0, 0, 0, 0);
        return expiry >= today && expiry <= new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
      });
    } else if (status === 'active') {
      return allDomains.filter(domain => {
        const expiry = new Date(domain.expiry_date);
        expiry.setHours(0, 0, 0, 0);
        return expiry > new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
      });
    }
    return [];
  };

  // Handler for clicking a status box
  const handleDomainStatusClick = (status) => {
    const list = getDomainsByStatus(status);
    setDomainDialogStatus(status);
    setDomainDialogList(list);
    setDomainDialogOpen(true);
  };

  const handleDomainDialogClose = () => {
    setDomainDialogOpen(false);
    setDomainDialogStatus('');
    setDomainDialogList([]);
  };

  // Export domainDialogList to Excel
  const exportDomainListToExcel = () => {
    if (!domainDialogList || domainDialogList.length === 0) return;
    const exportData = domainDialogList.map(domain => ({
      'Domain Name': domain.domain_name,
      'Organization': domain.organization_name || 'N/A',
      'Registrar': domain.registrar || 'N/A',
      'Expiry Date': domain.expiry_date ? new Date(domain.expiry_date).toLocaleDateString() : 'N/A',
      'Status': domainDialogStatus === 'expired' ? 'expired' : (domainDialogStatus === 'expiring' ? 'expiring' : (domainDialogStatus === 'active' ? 'active' : (domain.status || 'N/A'))),
      'Notes': domain.notes || '',
      'Days': getDaysForDomain(domain.expiry_date)
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Domains');
    XLSX.writeFile(workbook, `${domainDialogStatus}-domains.xlsx`);
  };

  // Export domainDialogList to CSV
  const exportDomainListToCSV = () => {
    if (!domainDialogList || domainDialogList.length === 0) return;
    const headers = ['Domain Name', 'Organization', 'Registrar', 'Expiry Date', 'Status', 'Notes', 'Days'];
    const rows = domainDialogList.map(domain => [
      domain.domain_name,
      domain.organization_name || 'N/A',
      domain.registrar || 'N/A',
      domain.expiry_date ? new Date(domain.expiry_date).toLocaleDateString() : 'N/A',
      domainDialogStatus === 'expired' ? 'expired' : (domainDialogStatus === 'expiring' ? 'expiring' : (domainDialogStatus === 'active' ? 'active' : (domain.status || 'N/A'))),
      domain.notes || '',
      getDaysForDomain(domain.expiry_date)
    ]);
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => typeof val === 'string' && val.includes(',') ? `"${val}"` : val).join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${domainDialogStatus}-domains.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Stat card click handler
  const handleStatCardClick = (type) => {
    let list = [];
    switch (type) {
      case 'organizations':
        list = allOrganizations;
        break;
      case 'users':
        list = allUsers;
        break;
      case 'domains':
        list = allDomains;
        break;
      case 'tasks':
        list = [];
        break;
      default:
        list = [];
    }
    setStatDialogType(type);
    setStatDialogList(list);
    setStatDialogOpen(true);
  };

  const handleStatDialogClose = () => {
    setStatDialogOpen(false);
    setStatDialogType('');
    setStatDialogList([]);
  };

  // Export statDialogList to Excel
  const exportStatListToExcel = () => {
    if (!statDialogList || statDialogList.length === 0) return;
    let exportData = [];
    let sheetName = '';
    switch (statDialogType) {
      case 'organizations':
        exportData = statDialogList.map(org => ({
          'Name': org.name,
          'Contact Person': org.contact_person || 'N/A',
          'Email': org.email || 'N/A',
          'Phone': org.phone || 'N/A',
          'Status': org.status,
          'Created': org.created_at ? new Date(org.created_at).toLocaleDateString() : 'N/A',
        }));
        sheetName = 'Organizations';
        break;
      case 'users':
        exportData = statDialogList.map(user => ({
          'Name': user.name,
          'Email': user.email,
          'Role': user.role,
          'Status': user.status,
          'Created': user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A',
        }));
        sheetName = 'Users';
        break;
      case 'domains':
        exportData = statDialogList.map(domain => ({
          'Domain Name': domain.domain_name,
          'Organization': domain.organization_name || 'N/A',
          'Registrar': domain.registrar || 'N/A',
          'Expiry Date': domain.expiry_date ? new Date(domain.expiry_date).toLocaleDateString() : 'N/A',
          'Status': domain.status
        }));
        sheetName = 'Domains';
        break;

      default:
        exportData = [];
    }
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, `${statDialogType}-list.xlsx`);
  };

  // Export statDialogList to CSV
  const exportStatListToCSV = () => {
    if (!statDialogList || statDialogList.length === 0) return;
    let headers = [];
    let rows = [];
    switch (statDialogType) {
      case 'organizations':
        headers = ['Name', 'Contact Person', 'Email', 'Phone', 'Status', 'Created'];
        rows = statDialogList.map(org => [
          org.name,
          org.contact_person || 'N/A',
          org.email || 'N/A',
          org.phone || 'N/A',
          org.status,
          org.created_at ? new Date(org.created_at).toLocaleDateString() : 'N/A',
        ]);
        break;
      case 'users':
        headers = ['Name', 'Email', 'Role', 'Status', 'Created'];
        rows = statDialogList.map(user => [
          user.name,
          user.email,
          user.role,
          user.status,
          user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A',
        ]);
        break;
      case 'domains':
        headers = ['Domain Name', 'Organization', 'Registrar', 'Expiry Date', 'Status'];
        rows = statDialogList.map(domain => [
          domain.domain_name,
          domain.organization_name || 'N/A',
          domain.registrar || 'N/A',
          domain.expiry_date ? new Date(domain.expiry_date).toLocaleDateString() : 'N/A',
          domain.status
        ]);
        break;

      default:
        headers = [];
        rows = [];
    }
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => typeof val === 'string' && val.includes(',') ? `"${val}"` : val).join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${statDialogType}-list.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filtered domain events for calendar (multi-select)
  const filteredDomainEvents = allDomains
    .map(domain => {
      let status = domain.status;
      let color = '#1976d2'; // default blue
      if (status === 'expired') color = '#d32f2f';
      if (status === 'expiring') color = '#ffa000';
      if (status === 'active') color = '#388e3c';
      return {
        ...domain,
        title: `${domain.domain_name} (${status})`,
        start: parseISO(domain.expiry_date),
        end: parseISO(domain.expiry_date),
        allDay: true,
        resource: { status, color, domain }
      };
    });
  const eventPropGetter = (event) => ({
    style: {
      backgroundColor: event.resource.color,
      color: 'white',
      borderRadius: '4px',
      border: 'none'
    }
  });
  const handleEventSelect = (event) => {
    setSelectedEvent(event);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, backgroundColor: '#f4f6f8', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography 
          variant="h4" 
          sx={{ 
            fontWeight: 'bold',
            color: 'primary.main',
            textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
            background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontSize: '2.5rem',
            letterSpacing: '0.5px'
          }}
        >
        Dashboard
      </Typography>
        <Box>
          <Button
            variant="contained"
            color="primary"
            onClick={() => window.location.reload()}
          >
            Refresh Data
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress size={60} />
        </Box>
      ) : (
        <>
          <style>{`
            .calendar-container .rbc-toolbar button {
              color: white !important;
              background: rgba(255, 255, 255, 0.1) !important;
              border: 1px solid rgba(255, 255, 255, 0.2) !important;
            }
            .calendar-container .rbc-toolbar button:hover,
            .calendar-container .rbc-toolbar button:focus {
              background: rgba(255, 255, 255, 0.2) !important;
            }
            .calendar-container .rbc-btn-group .rbc-active {
              background: rgba(255, 255, 255, 0.25) !important;
            }
            .calendar-container .rbc-toolbar-label {
              color: white !important;
              font-size: 1.5rem;
              font-weight: 600;
            }
            .calendar-container .rbc-header {
              background: rgba(0, 0, 0, 0.1) !important;
              border: none !important;
              padding: 12px 0 !important;
              color: white !important;
              font-weight: bold;
              text-transform: uppercase;
              font-size: 0.9em;
            }
            .calendar-container .rbc-day-bg, .calendar-container .rbc-month-row {
              border-left: 1px solid rgba(255, 255, 255, 0.1) !important;
              border-top: 1px solid rgba(255, 255, 255, 0.1) !important;
            }
            .calendar-container .rbc-month-view {
              border: none !important;
            }
            .calendar-container .rbc-off-range-bg {
              background: rgba(0, 0, 0, 0.1) !important;
            }
            .calendar-container .rbc-today {
              background-color: #dbeafe !important;
            }
            .calendar-container .rbc-today a {
              color: #1e40af !important;
              font-weight: bold;
            }
            .calendar-container .rbc-date-cell a {
              color: white !important;
            }
          `}</style>
          {/* Domain Status Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={4}>
              <StatCard
                title="Active Domains"
                value={stats.domains.active}
                icon={<CheckCircleIcon />}
                color="#00c853"
                subtitle="Domains in good standing"
                onClick={() => handleDomainStatusClick('active')}
                clickable={true}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <StatCard
                title="Expiring Soon"
                value={stats.domains.expiring}
                icon={<ScheduleIcon />}
                color="#ff9800"
                subtitle="Expiring within 30 days"
                onClick={() => handleDomainStatusClick('expiring')}
                clickable={true}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <StatCard
                title="Expired Domains"
                value={stats.domains.expired}
                icon={<WarningIcon />}
                color="#f44336"
                subtitle="Domains that have expired"
                onClick={() => handleDomainStatusClick('expired')}
                clickable={true}
              />
            </Grid>
          </Grid>

          {/* Domain Expiry Calendar */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12}>
              <Paper sx={{
                p: 3,
                background: 'linear-gradient(175deg, #75a8ff 0%, #c4abff 100%)',
                color: 'white',
                borderRadius: 3,
                boxShadow: '0 20px 40px rgba(102, 126, 234, 0.3)',
                '& .rbc-today': {
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                }
              }}>
                <Typography variant="h6" gutterBottom sx={{
                  fontWeight: 'bold',
                  color: 'white',
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  <EventNoteIcon sx={{ fontSize: 28, color: 'white' }} />
                  Domain Expiry Calendar
                </Typography>
                <Box sx={{ height: '500px' }}>
                  <Calendar
                    localizer={localizer}
                    events={allDomains.map(domain => {
                      const daysRemaining = getDaysRemaining(domain.expiry_date);
                      let status, color;
                      
                      if (daysRemaining === 'Expired') {
                        status = 'expired';
                        color = '#f44336'; // Bright Red
                      } else if (daysRemaining <= 30) {
                        status = 'expiring';
                        color = '#ff9800'; // Bright Orange
                      } else {
                        status = 'active';
                        color = '#00c853'; // Bright Green
                      }
                      
                      return {
                        id: domain.id,
                        title: `${domain.domain_name} - ${domain.organization_name || 'No Organization'}`,
                        start: parseISO(domain.expiry_date),
                        end: parseISO(domain.expiry_date),
                        allDay: true,
                        resource: { status, color, domain }
                      };
                    })}
                    eventPropGetter={eventPropGetter}
                    onSelectEvent={handleEventSelect}
                    views={['month', 'week', 'day']}
                    defaultView="month"
                    style={{ height: '100%' }}
                    tooltipAccessor={(event) => `${event.title} (${getDaysRemaining(event.resource.domain.expiry_date)} days remaining)`}
                  />
                </Box>
              </Paper>
            </Grid>
          </Grid>

          {/* Calendar Legend */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12}>
              <Paper sx={{ 
                p: 2,
                background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
                borderRadius: 3,
                boxShadow: '0 10px 30px rgba(168, 237, 234, 0.3)'
              }}>
                <Typography variant="subtitle2" gutterBottom sx={{ 
                  fontWeight: 'bold', 
                  color: '#2c3e50',
                  textShadow: '0 1px 2px rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  <CircleIcon sx={{ fontSize: 20, color: '#3498db' }} />
                  Calendar Legend
                </Typography>
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 1,
                    background: 'rgba(255,255,255,0.3)',
                    p: 1,
                    borderRadius: 2,
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}>
                    <Box sx={{ width: 16, height: 16, backgroundColor: '#00c853', borderRadius: '4px', boxShadow: '0 2px 4px rgba(0,200,83,0.3)' }} />
                    <Typography variant="body2" sx={{ color: '#2c3e50', fontWeight: 'medium' }}>Active Domains (30+ days remaining)</Typography>
                  </Box>
                  <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 1,
                    background: 'rgba(255,255,255,0.3)',
                    p: 1,
                    borderRadius: 2,
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}>
                    <Box sx={{ width: 16, height: 16, backgroundColor: '#ff9800', borderRadius: '4px', boxShadow: '0 2px 4px rgba(255,152,0,0.3)' }} />
                    <Typography variant="body2" sx={{ color: '#2c3e50', fontWeight: 'medium' }}>Expiring Soon (≤30 days remaining)</Typography>
                  </Box>
                  <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 1,
                    background: 'rgba(255,255,255,0.3)',
                    p: 1,
                    borderRadius: 2,
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}>
                    <Box sx={{ width: 16, height: 16, backgroundColor: '#f44336', borderRadius: '4px', boxShadow: '0 2px 4px rgba(244,67,54,0.3)' }} />
                    <Typography variant="body2" sx={{ color: '#2c3e50', fontWeight: 'medium' }}>Expired Domains</Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          </Grid>

          {/* Stats Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Organizations"
            value={stats.organizations}
                icon={<BusinessIcon />}
                color="#1976d2"
                subtitle="Total Organizations"
                onClick={() => handleStatCardClick('organizations')}
                clickable={true}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
                title="Users"
                value={stats.users}
                icon={<PersonIcon />}
                color="#388e3c"
                subtitle="Total Users"
                onClick={() => handleStatCardClick('users')}
                clickable={true}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
                title="Domains"
                value={stats.domains.total}
                icon={<DomainIcon />}
                color="#f57c00"
                subtitle="Total Domains"
                onClick={() => handleStatCardClick('domains')}
                clickable={true}
          />
        </Grid>

        </Grid>

          {/* Charts and Activities */}
          {/* Removed: Time Logs Trend, Task Status Distribution, Recent Time Logs, Recent Tasks */}
        </>
      )}

      {/* Domain Status Dialog */}
      <Dialog open={domainDialogOpen} onClose={handleDomainDialogClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" component="div">
              {domainDialogStatus === 'active' && 'Active Domains'}
              {domainDialogStatus === 'expiring' && 'Expiring Soon Domains'}
              {domainDialogStatus === 'expired' && 'Expired Domains'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {domainDialogList.length} domains found
            </Typography>
          </Box>
          <IconButton onClick={handleDomainDialogClose}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ mb: 2, display: 'flex', gap: 1 }}>
            <Button variant="outlined" size="small" onClick={exportDomainListToExcel}>
              Export to Excel
            </Button>
            <Button variant="outlined" size="small" onClick={exportDomainListToCSV}>
              Export to CSV
            </Button>
          </Box>
          <TableContainer component={Paper} elevation={0} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Domain Name</TableCell>
                  <TableCell>Organization</TableCell>
                  <TableCell align="right">Expiry Date</TableCell>
                  <TableCell align="right">Days</TableCell>
                  <TableCell align="right">Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {domainDialogList.length > 0 ? (
                  domainDialogList.map((domain) => (
                    <TableRow key={domain.id} hover>
                      <TableCell sx={{ fontWeight: 500 }}>{domain.domain_name}</TableCell>
                      <TableCell>{domain.organization_name || 'N/A'}</TableCell>
                      <TableCell align="right">{new Date(domain.expiry_date).toLocaleDateString()}</TableCell>
                      <TableCell align="right">{getDaysForDomain(domain.expiry_date)}</TableCell>
                      <TableCell align="right">{domain.notes || ''}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      No domains to display.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleDomainDialogClose} variant="outlined">Close</Button>
        </DialogActions>
      </Dialog>

      {/* Stats Dialog */}
      <Dialog open={statDialogOpen} onClose={handleStatDialogClose} maxWidth="md" fullWidth>
        <DialogTitle>
          {statDialogType === 'organizations' && 'All Organizations'}
          {statDialogType === 'users' && 'All Users'}
          {statDialogType === 'domains' && 'All Domains'}

        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 2, display: 'flex', gap: 1 }}>
            <Button variant="outlined" size="small" onClick={exportStatListToExcel}>
              Export to Excel
            </Button>
            <Button variant="outlined" size="small" onClick={exportStatListToCSV}>
              Export to CSV
            </Button>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  {statDialogType === 'organizations' && (
                    <>
                      <TableCell align="center">Name</TableCell>
                      <TableCell align="center">Email</TableCell>
                      <TableCell align="center">Phone</TableCell>
                    </>
                  )}
                  {statDialogType === 'users' && (
                    <>
                      <TableCell align="center">Name</TableCell>
                      <TableCell align="center">Email</TableCell>
                      <TableCell align="center">Role</TableCell>
                    </>
                  )}
                  {statDialogType === 'domains' && (
                    <>
                      <TableCell align="center">Domain Name</TableCell>
                      <TableCell align="center">Organization</TableCell>
                      <TableCell align="center">Expiry Date</TableCell>
                    </>
                  )}

                </TableRow>
              </TableHead>
              <TableBody>
                {statDialogList.map((item) => (
                  <TableRow key={item.id}>
                    {statDialogType === 'organizations' && (
                      <>
                        <TableCell align="center">{item.name}</TableCell>
                        <TableCell align="center">{item.email}</TableCell>
                        <TableCell align="center">{item.phone}</TableCell>
                      </>
                    )}
                    {statDialogType === 'users' && (
                      <>
                        <TableCell align="center">{item.name}</TableCell>
                        <TableCell align="center">{item.email}</TableCell>
                        <TableCell align="center">{item.role}</TableCell>
                      </>
                    )}
                    {statDialogType === 'domains' && (
                      <>
                        <TableCell align="center">{item.domain_name}</TableCell>
                        <TableCell align="center">{item.organization_name}</TableCell>
                        <TableCell align="center">{new Date(item.expiry_date).toLocaleDateString()}</TableCell>
                      </>
                    )}

                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleStatDialogClose}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Event Details Dialog */}
      <Dialog open={!!selectedEvent} onClose={() => setSelectedEvent(null)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Domain Details</Typography>
            <IconButton onClick={() => setSelectedEvent(null)}>
              <CloseIcon />
            </IconButton>
              </Box>
        </DialogTitle>
        <DialogContent>
          {selectedEvent && (
              <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                {selectedEvent.resource.domain.domain_name}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Organization:</strong> {selectedEvent.resource.domain.organization_name || 'No Organization'}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Registrar:</strong> {selectedEvent.resource.domain.registrar || 'N/A'}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Expiry Date:</strong> {new Date(selectedEvent.resource.domain.expiry_date).toLocaleDateString()}
                </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Days Remaining:</strong> {getDaysRemaining(selectedEvent.resource.domain.expiry_date)}
                </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Status:</strong> 
                <Chip 
                  label={selectedEvent.resource.status} 
                  color={selectedEvent.resource.status === 'active' ? 'success' : selectedEvent.resource.status === 'expiring' ? 'warning' : 'error'} 
                  size="small" 
                  sx={{ ml: 1 }}
                />
                </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedEvent(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Dashboard; 