import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Typography,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Chip,
  Alert,
  Grid,
  Card,
  CardContent,
  CardActions,
  InputAdornment,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  CircularProgress,
  FormHelperText,
  Checkbox,
  FormControlLabel,
  Menu,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import { 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  Search as SearchIcon,
  ViewList as ViewListIcon,
  ViewModule as ViewModuleIcon,
  History as HistoryIcon,
  Add as AddIcon,
  Visibility as VisibilityIcon,
  Email as EmailIcon,
  GetApp as DownloadIcon,
  TableChart as ExcelIcon,
  Description as CsvIcon
} from '@mui/icons-material';
import * as XLSX from 'xlsx';
import api from '../services/api';
import { useSelector } from 'react-redux';
import { 
  ExportGuard, 
  EmailGuard, 
  CreateGuard, 
  UpdateGuard, 
  DeleteGuard, 
  HistoryGuard,
  DomainsGuard 
} from '../components/PermissionGuard';
import { MODULES } from '../services/permissions';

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

const getDomainStatus = (expiryDate) => {
  if (!expiryDate) return 'Unknown';
  const daysRemaining = getDaysRemaining(expiryDate);
  if (typeof daysRemaining === 'string') return 'Expired'; // 'Expired'
  if (daysRemaining <= 0) return 'Expired';
  if (daysRemaining <= 30) return 'Expiring Soon';
  return 'Active';
};

const getStatusBackgroundColor = (status) => {
  switch (status) {
    case 'Expired':
      return 'rgba(255, 0, 0, 0.1)'; // Light red
    case 'Expiring Soon':
      return 'rgba(255, 165, 0, 0.1)'; // Light orange/yellow
    default:
      return 'transparent';
  }
};

const Domains = () => {
  const [domains, setDomains] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [registrars, setRegistrars] = useState([]);
  const [open, setOpen] = useState(false);
  const [editingDomain, setEditingDomain] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'grid'
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [organizationFilter, setOrganizationFilter] = useState('all');
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTitle, setHistoryTitle] = useState('');
  const [formData, setFormData] = useState({
    domain_name: '',
    registrar_id: '',
    order_id: '',
    invoice_number: '',
    purchase_date: '',
    expiry_date: '',
    organization_id: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const { user, permissions } = useSelector((state) => state.auth);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewDomain, setViewDomain] = useState(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailConfirmOpen, setEmailConfirmOpen] = useState(false);
  const [emailDomainCounts, setEmailDomainCounts] = useState({ expiring: 0, expired: 0 });
  const [emailSelection, setEmailSelection] = useState({ expiring: true, expired: true });
  
  // New state for individual domain email
  const [emailPopupOpen, setEmailPopupOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState(null);
  const [emailAddress, setEmailAddress] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  // Export functionality state
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    fetchDomains();
    fetchOrganizations();
    fetchRegistrars();
  }, []);

  // Clear success message when filters change
  useEffect(() => {
    if (success) {
      setSuccess('');
    }
  }, [searchTerm, statusFilter, organizationFilter, success]);

  const fetchDomains = async () => {
    try {
      const response = await api.get('/domains');
      setDomains(Array.isArray(response.data) ? response.data : []);
      setError('');
    } catch (error) {
      console.error('Error fetching domains:', error);
      setError('Failed to fetch domains');
      setDomains([]);
    }
  };

  const fetchOrganizations = async () => {
    try {
      const response = await api.get('/organizations');
      setOrganizations(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      setError('Failed to fetch organizations');
      setOrganizations([]);
    }
  };

  const fetchRegistrars = async () => {
    try {
      const response = await api.get('/registrars');
      setRegistrars(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching registrars:', error);
      setRegistrars([]);
    }
  };

  const handleOpen = (domain = null) => {
    if (domain) {
      setEditingDomain(domain);
      setFormData({
        domain_name: domain.domain_name,
        registrar_id: domain.registrar_id || '',
        order_id: domain.order_id || '',
        invoice_number: domain.invoice_number || '',
        purchase_date: domain.purchase_date.split('T')[0],
        expiry_date: domain.expiry_date.split('T')[0],
        organization_id: domain.organization_id,
        notes: domain.notes || '',
      });
    } else {
      setEditingDomain(null);
      setFormData({
        domain_name: '',
        registrar_id: '',
        order_id: '',
        invoice_number: '',
        purchase_date: '',
        expiry_date: '',
        organization_id: '',
        notes: '',
      });
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditingDomain(null);
    setFormData({
      domain_name: '',
      registrar_id: '',
      order_id: '',
      invoice_number: '',
      purchase_date: '',
      expiry_date: '',
      organization_id: '',
      notes: '',
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.domain_name) newErrors.domain_name = 'Domain name is required';
    if (!formData.purchase_date) newErrors.purchase_date = 'Purchase date is required';
    if (!formData.expiry_date) newErrors.expiry_date = 'Expiry date is required';
    if (!formData.organization_id) newErrors.organization_id = 'Organization is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        ...formData,
        organization_id: parseInt(formData.organization_id, 10),
        registrar_id: formData.registrar_id ? parseInt(formData.registrar_id, 10) : null,
        order_id: formData.order_id || null  // Keep as string, don't parse as integer
      };

      console.log('--- FRONTEND PAYLOAD ---');
      console.log(payload);

      console.log('Submitting domain data:', payload);

      if (editingDomain) {
        const response = await api.put(`/domains/${editingDomain.id}`, payload);
        console.log('Update response:', response.data);
      } else {
        const response = await api.post('/domains', payload);
        console.log('Create response:', response.data);
      }

      handleClose();
      fetchDomains();
    } catch (error) {
      console.error('Error saving domain:', error);
      console.error('Error response:', error.response?.data);
      
      if (error.response?.data?.errors) {
        const backendErrors = {};
        error.response.data.errors.forEach(err => {
          backendErrors[err.path] = err.msg;
        });
        setErrors(backendErrors);
      } else if (error.response?.data?.error) {
        setErrors({ submit: error.response.data.error });
      } else if (error.response?.data?.message) {
        setErrors({ submit: error.response.data.message });
      } else {
        setErrors({ submit: 'An error occurred while saving the domain. Please try again.' });
      }
    }
  };

  const handleDelete = async (id) => {
    const domainToDelete = domains.find(d => d.id === id);
    if (domainToDelete && domainToDelete.registrar_id && domainToDelete.organization_id) {
      setShowDeleteAlert(true);
      return;
    }

    if (window.confirm('Are you sure you want to delete this domain?')) {
      try {
        await api.delete(`/domains/${id}`);
        fetchDomains();
      } catch (error) {
        console.error('Error deleting domain:', error);
      }
    }
  };

  const handleOpenHistory = async (entityId, entityName) => {
    setHistoryOpen(true);
    setLoadingHistory(true);
    setHistoryTitle(`Action History for "${entityName}"`);
    try {
      const response = await api.get(`/domains/${entityId}/history`);
      setHistoryData(response.data);
    } catch (error) {
      console.error('Failed to fetch history', error);
      setHistoryData([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCloseHistory = () => {
    setHistoryOpen(false);
  };

  const renderHistoryDetails = (details) => {
    try {
      const changes = JSON.parse(details);
      if (Array.isArray(changes)) {
        return (
          <TableContainer component={Paper} variant="outlined" sx={{ my: 1 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Field</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Previous</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Current</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {changes.map((change, index) => (
                  <TableRow key={index}>
                    <TableCell sx={{ textTransform: 'capitalize', fontWeight: 'medium' }}>{change.field}</TableCell>
                    <TableCell>
                      <Chip label={change.old || 'N/A'} size="small" variant="outlined" sx={{ backgroundColor: '#ffcdd2' }}/>
                    </TableCell>
                    <TableCell>
                      <Chip label={change.new || 'N/A'} size="small" variant="outlined" sx={{ backgroundColor: '#c8e6c9' }}/>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        );
      }
    } catch (e) {
      // Not a JSON string, just display as is
    }
    return <Typography variant="body2">{details}</Typography>;
  };

  const handleView = (domain) => {
    setViewDomain(domain);
    setViewOpen(true);
  };

  const handleCloseView = () => {
    setViewOpen(false);
    setViewDomain(null);
  };

  const filteredDomains = domains.filter(domain => {
    const matchesSearch = domain.domain_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (domain.registrar_name && domain.registrar_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (domain.order_id && domain.order_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (domain.invoice_number && domain.invoice_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (domain.organization_name && domain.organization_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (domain.notes && domain.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || getDomainStatus(domain.expiry_date) === statusFilter;
    const matchesOrganization = organizationFilter === 'all' || String(domain.organization_id) === String(organizationFilter);
    
    return matchesSearch && matchesStatus && matchesOrganization;
  });

  const handleViewModeChange = (event, newViewMode) => {
    if (newViewMode !== null) {
      setViewMode(newViewMode);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSendEmailNotification = async () => {
    // Get expiring and expired domains first
    const expiringDomains = domains.filter(domain => {
      const daysRemaining = getDaysRemaining(domain.expiry_date);
      return typeof daysRemaining === 'number' && daysRemaining <= 30 && daysRemaining > 0;
    });
    
    const expiredDomains = domains.filter(domain => {
      const daysRemaining = getDaysRemaining(domain.expiry_date);
      return daysRemaining === 'Expired';
    });

    if (expiringDomains.length === 0 && expiredDomains.length === 0) {
      setEmailSuccess('No domains require notification at this time.');
      return;
    }

    // Set domain counts for confirmation dialog
    setEmailDomainCounts({
      expiring: expiringDomains.length,
      expired: expiredDomains.length
    });

    // Show confirmation dialog
    setEmailConfirmOpen(true);
  };

  const handleConfirmEmailSend = async () => {
    setEmailConfirmOpen(false);
    setEmailLoading(true);
    setEmailError('');
    setEmailSuccess('');
    
    try {
      // Get expiring and expired domains
      const expiringDomains = domains.filter(domain => {
        const daysRemaining = getDaysRemaining(domain.expiry_date);
        return typeof daysRemaining === 'number' && daysRemaining <= 30 && daysRemaining > 0;
      });
      
      const expiredDomains = domains.filter(domain => {
        const daysRemaining = getDaysRemaining(domain.expiry_date);
        return daysRemaining === 'Expired';
      });

      // Only include domains for selected types
      const selectedExpiringDomains = emailSelection.expiring ? expiringDomains : [];
      const selectedExpiredDomains = emailSelection.expired ? expiredDomains : [];

      // Check if any domains are selected
      if (selectedExpiringDomains.length === 0 && selectedExpiredDomains.length === 0) {
        setEmailSuccess('No domains selected for notification.');
        setEmailLoading(false);
        return;
      }

      // Send email notification
      const response = await api.post('/domains/send-expiry-notifications', {
        expiringDomains: selectedExpiringDomains,
        expiredDomains: selectedExpiredDomains
      });

      if (response.data.success) {
        setEmailSuccess(`Email notifications sent successfully! ${selectedExpiringDomains.length} expiring domains and ${selectedExpiredDomains.length} expired domains notified.`);
      } else {
        setEmailError('Failed to send email notifications');
      }
    } catch (error) {
      console.error('Error sending email notifications:', error);
      
      // Provide specific error messages based on the error type
      let errorMessage = 'Failed to send email notifications. Please try again.';
      
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.details) {
        errorMessage = `Email Error: ${error.response.data.details}`;
      } else if (error.code === 'ECONNREFUSED') {
        errorMessage = 'SMTP Connection Error: Unable to connect to email server. Please check your email configuration.';
      } else if (error.code === 'EAUTH') {
        errorMessage = 'SMTP Authentication Error: Invalid email credentials. Please check your email username and password.';
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = 'SMTP Timeout Error: Email server connection timed out. Please try again later.';
      } else if (error.message?.includes('SMTP')) {
        errorMessage = `SMTP Error: ${error.message}`;
      }
      
      setEmailError(errorMessage);
    } finally {
      setEmailLoading(false);
    }
  };

  const handleCancelEmailSend = () => {
    setEmailConfirmOpen(false);
    setEmailSelection({ expiring: true, expired: true });
  };

  // New handlers for individual domain email
  const handleOpenEmailPopup = (domain) => {
    setSelectedDomain(domain);
    setEmailAddress('');
    setEmailPopupOpen(true);
  };

  const handleCloseEmailPopup = () => {
    setEmailPopupOpen(false);
    setSelectedDomain(null);
    setEmailAddress('');
    setEmailSuccess('');
    setEmailError('');
  };

  const handleSendDomainEmail = async () => {
    if (!emailAddress.trim()) {
      setEmailError('Please enter an email address');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailAddress.trim())) {
      setEmailError('Please enter a valid email address');
      return;
    }

    try {
      setSendingEmail(true);
      setEmailError('');
      setEmailSuccess('');

      const response = await api.post('/domains/send-details-email', {
        domainId: selectedDomain.id,
        emailAddress: emailAddress.trim()
      });

      setEmailSuccess(response.data.message || 'Domain details sent successfully!');
      setEmailAddress('');
      
      // Close popup after 2 seconds
      setTimeout(() => {
        handleCloseEmailPopup();
      }, 2000);

    } catch (error) {
      console.error('Error sending domain email:', error);
      const errorMessage = error.response?.data?.message || 'Failed to send domain details email';
      setEmailError(errorMessage);
    } finally {
      setSendingEmail(false);
    }
  };

  // Export functionality
  const handleExportMenuOpen = (event) => {
    setExportMenuAnchor(event.currentTarget);
  };

  const handleExportMenuClose = () => {
    setExportMenuAnchor(null);
  };

  const getFilteredDomainsForExport = () => {
    return filteredDomains.map(domain => ({
      'Domain Name': domain.domain_name,
      'Organization': domain.organization_name || 'N/A',
      'Registrar': domain.registrar_name || 'N/A',
      'Order ID': domain.order_id || 'N/A',
      'Invoice Number': domain.invoice_number || 'N/A',
      'Purchase Date': domain.purchase_date ? new Date(domain.purchase_date).toLocaleDateString() : 'N/A',
      'Expiry Date': domain.expiry_date ? new Date(domain.expiry_date).toLocaleDateString() : 'N/A',
      'Days Remaining': getDaysRemaining(domain.expiry_date),
      'Status': getDomainStatus(domain.expiry_date),
      'Notes': domain.notes || 'N/A',
      'Created': domain.created_at ? new Date(domain.created_at).toLocaleDateString() : 'N/A',
      'Updated': domain.updated_at ? new Date(domain.updated_at).toLocaleDateString() : 'N/A'
    }));
  };

  const exportToExcel = () => {
    try {
      setExportLoading(true);
      const exportData = getFilteredDomainsForExport();
      
      if (exportData.length === 0) {
        setError('No data to export');
        return;
      }

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Domains');
      
      // Generate filename with filters
      const timestamp = new Date().toISOString().split('T')[0];
      const statusText = statusFilter !== 'all' ? `-${statusFilter.replace(' ', '-')}` : '';
      const orgText = organizationFilter !== 'all' ? `-${organizations.find(org => org.id === organizationFilter)?.name || 'filtered'}` : '';
      const searchText = searchTerm ? `-${searchTerm.replace(/[^a-zA-Z0-9]/g, '')}` : '';
      
      const filename = `domains${statusText}${orgText}${searchText}-${timestamp}.xlsx`;
      XLSX.writeFile(workbook, filename);
      
      setError('');
      setSuccess(`Successfully exported ${exportData.length} domains to Excel`);
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      setError('Failed to export to Excel');
    } finally {
      setExportLoading(false);
      handleExportMenuClose();
    }
  };

  const exportToCSV = () => {
    try {
      setExportLoading(true);
      const exportData = getFilteredDomainsForExport();
      
      if (exportData.length === 0) {
        setError('No data to export');
        return;
      }

      const headers = Object.keys(exportData[0]);
      const rows = exportData.map(row => headers.map(header => row[header]));
      
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(val => typeof val === 'string' && val.includes(',') ? `"${val}"` : val).join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename with filters
      const timestamp = new Date().toISOString().split('T')[0];
      const statusText = statusFilter !== 'all' ? `-${statusFilter.replace(' ', '-')}` : '';
      const orgText = organizationFilter !== 'all' ? `-${organizations.find(org => org.id === organizationFilter)?.name || 'filtered'}` : '';
      const searchText = searchTerm ? `-${searchTerm.replace(/[^a-zA-Z0-9]/g, '')}` : '';
      
      const filename = `domains${statusText}${orgText}${searchText}-${timestamp}.csv`;
      link.download = filename;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      setError('');
      setSuccess(`Successfully exported ${exportData.length} domains to CSV`);
    } catch (error) {
      console.error('Error exporting to CSV:', error);
      setError('Failed to export to CSV');
    } finally {
      setExportLoading(false);
      handleExportMenuClose();
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Domains
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <ExportGuard module={MODULES.DOMAINS}>
            <Tooltip title="Export Filtered Domains">
              <IconButton
                color="primary"
                onClick={handleExportMenuOpen}
                disabled={exportLoading || filteredDomains.length === 0}
                sx={{
                  backgroundColor: 'rgba(76, 175, 80, 0.1)',
                  '&:hover': {
                    backgroundColor: 'rgba(76, 175, 80, 0.2)',
                  }
                }}
              >
                {exportLoading ? <CircularProgress size={24} /> : <DownloadIcon />}
              </IconButton>
            </Tooltip>
            
            <Menu
              anchorEl={exportMenuAnchor}
              open={Boolean(exportMenuAnchor)}
              onClose={handleExportMenuClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem onClick={exportToExcel} disabled={exportLoading}>
                <ListItemIcon>
                  <ExcelIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Export to Excel (.xlsx)</ListItemText>
              </MenuItem>
              <MenuItem onClick={exportToCSV} disabled={exportLoading}>
                <ListItemIcon>
                  <CsvIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Export to CSV (.csv)</ListItemText>
              </MenuItem>
            </Menu>
          </ExportGuard>

          <EmailGuard module={MODULES.DOMAINS}>
            <Tooltip title="Send Domain Expiry Notifications">
              <IconButton
                color="primary"
                onClick={handleSendEmailNotification}
                disabled={emailLoading}
                sx={{
                  backgroundColor: 'rgba(25, 118, 210, 0.1)',
                  '&:hover': {
                    backgroundColor: 'rgba(25, 118, 210, 0.2)',
                  }
                }}
              >
                {emailLoading ? <CircularProgress size={24} /> : <EmailIcon />}
              </IconButton>
            </Tooltip>
          </EmailGuard>

          <CreateGuard module={MODULES.DOMAINS}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpen()}
            >
              Add New Domain
            </Button>
          </CreateGuard>
        </Box>
      </Box>

      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess('')} sx={{ mb: 2 }}>{success}</Alert>}

      <Paper sx={{ p: 2, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1, minWidth: '200px' }}>
          <TextField
            label="Search"
            variant="outlined"
            size="small"
            fullWidth
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
        </Box>
        <FormControl variant="outlined" size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            label="Status"
          >
            <MenuItem value="all">All Statuses</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Expiring Soon">Expiring Soon</MenuItem>
            <MenuItem value="Expired">Expired</MenuItem>
          </Select>
        </FormControl>

        <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Organization</InputLabel>
          <Select
            value={organizationFilter}
            onChange={(e) => setOrganizationFilter(e.target.value)}
            label="Organization"
          >
            <MenuItem value="all">All Organizations</MenuItem>
            {organizations.map((org) => (
              <MenuItem key={org.id} value={org.id}>
                {org.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />

        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={handleViewModeChange}
          aria-label="view mode"
        >
          <ToggleButton value="table" aria-label="table view">
            <ViewListIcon />
          </ToggleButton>
          <ToggleButton value="grid" aria-label="grid view">
            <ViewModuleIcon />
          </ToggleButton>
        </ToggleButtonGroup>
      </Paper>
      
      {emailSuccess && <Alert severity="success" onClose={() => setEmailSuccess('')} sx={{ mb: 2 }}>{emailSuccess}</Alert>}
      {emailError && <Alert severity="error" onClose={() => setEmailError('')} sx={{ mb: 2 }}>{emailError}</Alert>}
      
      {showDeleteAlert && (
        <Alert severity="warning" onClose={() => setShowDeleteAlert(false)} sx={{ mb: 2 }}>
          This domain cannot be deleted because it is linked to a registrar and an organization.
        </Alert>
      )}

      {/* Results Count */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredDomains.length} of {domains.length} domains.
        </Typography>
        {filteredDomains.length > 0 && (
          <Typography variant="body2" color="primary" sx={{ fontWeight: 'medium' }}>
            Ready to export {filteredDomains.length} domains
          </Typography>
        )}
      </Box>

      {/* View Mode Content */}
      {viewMode === 'table' ? (
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 'bold' } }}>
              <TableCell>Domain Name</TableCell>
                <TableCell>Organization</TableCell>
              <TableCell>Registrar</TableCell>
              <TableCell>Expiry Date</TableCell>
                <TableCell>Days Remaining</TableCell>
              <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
              {filteredDomains.map((domain) => (
                <TableRow 
                  key={domain.id} 
                  hover
                  sx={{ 
                    backgroundColor: getStatusBackgroundColor(getDomainStatus(domain.expiry_date))
                  }}
                >
                <TableCell>{domain.domain_name}</TableCell>
                  <TableCell>{domain.organization_name}</TableCell>
                  <TableCell>{domain.registrar_name}</TableCell>
                <TableCell>{new Date(domain.expiry_date).toLocaleDateString()}</TableCell>
                  <TableCell>{getDaysRemaining(domain.expiry_date)}</TableCell>
                <TableCell>
                  <Chip
                      label={getDomainStatus(domain.expiry_date)}
                      color={getDomainStatus(domain.expiry_date) === 'Active' ? 'success' : getDomainStatus(domain.expiry_date) === 'Expiring Soon' ? 'warning' : 'error'}
                    size="small"
                  />
                </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                      <Tooltip title="View Details">
                        <IconButton onClick={() => handleView(domain)} size="small">
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      
                      <EmailGuard module={MODULES.DOMAINS}>
                        <Tooltip title="Send Domain Details via Email">
                          <IconButton onClick={() => handleOpenEmailPopup(domain)} size="small" color="primary">
                            <EmailIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </EmailGuard>
                      
                      <UpdateGuard module={MODULES.DOMAINS}>
                        <Tooltip title="Edit Domain">
                          <IconButton onClick={() => handleOpen(domain)} size="small">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </UpdateGuard>
                      
                      <DeleteGuard module={MODULES.DOMAINS}>
                        <Tooltip title="Delete Domain">
                          <IconButton onClick={() => handleDelete(domain.id)} size="small">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </DeleteGuard>
                      
                      <HistoryGuard module={MODULES.DOMAINS}>
                        <Tooltip title="View History">
                          <IconButton onClick={() => handleOpenHistory(domain.id, domain.domain_name)} size="small">
                            <HistoryIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </HistoryGuard>
                    </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      ) : (
        <Grid container spacing={2}>
          {filteredDomains.map((domain) => (
            <Grid item xs={12} sm={6} md={4} key={domain.id}>
              <Card>
                <CardContent>
                  <Typography variant="h6" component="div" gutterBottom>
                    {domain.domain_name}
                  </Typography>
                  <Typography sx={{ mb: 1.5 }} color="text.secondary">
                    {domain.organization_name}
                  </Typography>
                  <Typography variant="body2">
                    Expires on: {new Date(domain.expiry_date).toLocaleDateString()}
                  </Typography>
                  <Box sx={{ mt: 1, mb: 1 }}>
                    <Chip
                      label={getDomainStatus(domain.expiry_date)}
                      color={getDomainStatus(domain.expiry_date) === 'Active' ? 'success' : getDomainStatus(domain.expiry_date) === 'Expiring Soon' ? 'warning' : 'error'}
                      size="small"
                    />
                  </Box>
                </CardContent>
                <CardActions>
                  <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                    <Tooltip title="View Details">
                      <IconButton onClick={() => handleView(domain)} size="small">
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    
                    <EmailGuard module={MODULES.DOMAINS}>
                      <Tooltip title="Send Domain Details via Email">
                        <IconButton onClick={() => handleOpenEmailPopup(domain)} size="small" color="primary">
                          <EmailIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </EmailGuard>
                    
                    <UpdateGuard module={MODULES.DOMAINS}>
                      <Tooltip title="Edit Domain">
                        <IconButton onClick={() => handleOpen(domain)} size="small">
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </UpdateGuard>
                    
                    <DeleteGuard module={MODULES.DOMAINS}>
                      <Tooltip title="Delete Domain">
                        <IconButton onClick={() => handleDelete(domain.id)} size="small">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </DeleteGuard>
                    
                    <HistoryGuard module={MODULES.DOMAINS}>
                      <Tooltip title="View History">
                        <IconButton onClick={() => handleOpenHistory(domain.id, domain.domain_name)} size="small">
                          <HistoryIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </HistoryGuard>
                  </Box>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add/Edit Domain Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editingDomain ? 'Edit Domain' : 'Add New Domain'}</DialogTitle>
        <form onSubmit={handleSubmit} noValidate>
        <DialogContent>
            {errors.submit && <Alert severity="error" sx={{ mb: 2 }}>{errors.submit}</Alert>}
            <TextField
              autoFocus
              margin="normal"
              name="domain_name"
              label="Domain Name"
              type="text"
              fullWidth
              required
              value={formData.domain_name}
              onChange={handleChange}
              error={!!errors.domain_name}
              helperText={errors.domain_name}
            />
            <FormControl fullWidth margin="normal" required error={!!errors.organization_id}>
              <InputLabel>Organization</InputLabel>
              <Select
                name="organization_id"
                value={formData.organization_id}
                onChange={handleChange}
                label="Organization"
              >
                {organizations.map(org => (
                  <MenuItem key={org.id} value={org.id}>{org.name}</MenuItem>
                ))}
              </Select>
              {errors.organization_id && <FormHelperText>{errors.organization_id}</FormHelperText>}
            </FormControl>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  name="purchase_date"
                  label="Purchase Date"
                  type="date"
                  fullWidth
                  required
                  value={formData.purchase_date}
                  onChange={handleChange}
                  error={!!errors.purchase_date}
                  helperText={errors.purchase_date}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  name="expiry_date"
                  label="Expiry Date"
                  type="date"
                  fullWidth
                  required
                  value={formData.expiry_date}
                  onChange={handleChange}
                  error={!!errors.expiry_date}
                  helperText={errors.expiry_date}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
            <FormControl fullWidth margin="normal" error={!!errors.registrar_id}>
              <InputLabel>Registrar</InputLabel>
              <Select
                name="registrar_id"
                value={formData.registrar_id}
                onChange={handleChange}
                label="Registrar"
              >
                <MenuItem value=""><em>None</em></MenuItem>
                {registrars.map(reg => (
                  <MenuItem key={reg.id} value={reg.id}>{reg.name}</MenuItem>
                ))}
              </Select>
              {errors.registrar_id && <FormHelperText>{errors.registrar_id}</FormHelperText>}
            </FormControl>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  name="order_id"
                  label="Order ID"
                  type="text"
                  fullWidth
                  value={formData.order_id}
                  onChange={handleChange}
                  error={!!errors.order_id}
                  helperText={errors.order_id}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  name="invoice_number"
                  label="Invoice Number"
                  type="text"
                  fullWidth
                  value={formData.invoice_number}
                  onChange={handleChange}
                  error={!!errors.invoice_number}
                  helperText={errors.invoice_number}
                />
              </Grid>
            </Grid>
            <TextField
              margin="normal"
              name="notes"
              label="Notes"
              type="text"
              fullWidth
              multiline
              rows={3}
              value={formData.notes}
              onChange={handleChange}
              error={!!errors.notes}
              helperText={errors.notes}
            />
          </DialogContent>
          <DialogActions sx={{ p: '0 24px 24px' }}>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingDomain ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={showDeleteAlert} onClose={() => setShowDeleteAlert(false)}>
        <DialogTitle>Deletion Blocked</DialogTitle>
        <DialogContent>
          <Alert severity="error" sx={{ mb: 2 }}>
            This domain cannot be deleted because it is linked to a registrar and an organization.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteAlert(false)} color="primary" variant="contained">
            OK
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={historyOpen} onClose={handleCloseHistory} maxWidth="md" fullWidth>
        <DialogTitle>{historyTitle}</DialogTitle>
        <DialogContent>
          {loadingHistory ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Action</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Date & Time</TableCell>
                    <TableCell>Details</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyData.length > 0 ? historyData.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{entry.action}</TableCell>
                      <TableCell>{entry.user_name || 'System'}</TableCell>
                      <TableCell>{new Date(entry.created_at).toLocaleString()}</TableCell>
                      <TableCell>{renderHistoryDetails(entry.details)}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={4} align="center">No history found.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseHistory}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={viewOpen} onClose={handleCloseView} maxWidth="md" fullWidth>
        <DialogTitle>Domain Details</DialogTitle>
        <DialogContent>
          {viewDomain && (
            <TableContainer component={Paper} sx={{ mt: 2 }}>
              <Table>
                <TableBody>
                  {Object.entries(viewDomain).map(([key, value]) => (
                    <TableRow key={key}>
                      <TableCell component="th" scope="row" sx={{ fontWeight: 'bold', width: '40%' }}>
                        {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </TableCell>
                      <TableCell sx={{ width: '60%' }}>
                        {value === null || value === undefined ? '-' : String(value)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseView} color="primary" variant="contained">Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={emailConfirmOpen} onClose={handleCancelEmailSend} maxWidth="sm" fullWidth>
        <DialogTitle>Send Domain Expiry Notifications</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Select which types of domain notifications you want to send:
          </Alert>
          
          <Box sx={{ mb: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={emailSelection.expiring}
                  onChange={(e) => setEmailSelection(prev => ({ ...prev, expiring: e.target.checked }))}
                  color="primary"
                />
              }
              label={`Expiring Domains (${emailDomainCounts.expiring} domains)`}
            />
            <Typography variant="body2" color="text.secondary" sx={{ ml: 4, mb: 1 }}>
              Domains expiring within the next 30 days
            </Typography>
          </Box>
          
          <Box sx={{ mb: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={emailSelection.expired}
                  onChange={(e) => setEmailSelection(prev => ({ ...prev, expired: e.target.checked }))}
                  color="primary"
                />
              }
              label={`Expired Domains (${emailDomainCounts.expired} domains)`}
            />
            <Typography variant="body2" color="text.secondary" sx={{ ml: 4, mb: 1 }}>
              Domains that have already expired
            </Typography>
          </Box>
          
          {!emailSelection.expiring && !emailSelection.expired && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Please select at least one type of notification to send.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelEmailSend} color="primary">
            Cancel
          </Button>
          <Button 
            onClick={handleConfirmEmailSend} 
            color="primary" 
            variant="contained"
            disabled={!emailSelection.expiring && !emailSelection.expired}
          >
            Send Notifications
          </Button>
        </DialogActions>
      </Dialog>

      {/* Email Domain Details Popup */}
      <Dialog open={emailPopupOpen} onClose={handleCloseEmailPopup} maxWidth="sm" fullWidth>
        <DialogTitle>
          Send Domain Details via Email
          {selectedDomain && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Domain: {selectedDomain.domain_name}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {emailError && <Alert severity="error" sx={{ mb: 2 }}>{emailError}</Alert>}
          {emailSuccess && <Alert severity="success" sx={{ mb: 2 }}>{emailSuccess}</Alert>}
          
          <TextField
            autoFocus
            margin="normal"
            label="Email Address"
            type="email"
            fullWidth
            required
            value={emailAddress}
            onChange={(e) => setEmailAddress(e.target.value)}
            placeholder="Enter email address to send domain details"
            disabled={sendingEmail}
            helperText="The domain details will be sent to this email address"
          />
          
          {selectedDomain && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary">
                <strong>Domain Details to be sent:</strong>
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                • Domain Name: {selectedDomain.domain_name}
              </Typography>
              <Typography variant="body2">
                • Organization: {selectedDomain.organization_name || 'Not assigned'}
              </Typography>
              <Typography variant="body2">
                • Registrar: {selectedDomain.registrar_name || 'Not assigned'}
              </Typography>
              <Typography variant="body2">
                • Expiry Date: {new Date(selectedDomain.expiry_date).toLocaleDateString()}
              </Typography>
              <Typography variant="body2">
                • Days Remaining: {getDaysRemaining(selectedDomain.expiry_date)}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: '0 24px 24px' }}>
          <Button onClick={handleCloseEmailPopup} disabled={sendingEmail}>
            Cancel
          </Button>
          <Button 
            onClick={handleSendDomainEmail} 
            variant="contained" 
            disabled={sendingEmail || !emailAddress.trim()}
            startIcon={sendingEmail ? <CircularProgress size={16} /> : <EmailIcon />}
          >
            {sendingEmail ? 'Sending...' : 'Send Email'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Domains; 