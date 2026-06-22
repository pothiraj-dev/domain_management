import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
  Alert,
  Snackbar,
  Grid,
  InputAdornment,
  CircularProgress,
  Chip,
  FormControl,
  InputLabel,
  Select,
  Card,
  CardContent,
  CardActions,
  Avatar,
  ToggleButtonGroup,
  ToggleButton,
  Tooltip,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Business as BusinessIcon,
  Add as AddIcon,
  ViewList as ViewListIcon,
  ViewModule as ViewModuleIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Person as PersonIcon,
  Label as LabelIcon,
  Visibility as VisibilityIcon,
  History as HistoryIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../services/api';
import { useSelector } from 'react-redux';
import { 
  CreateGuard, 
  UpdateGuard, 
  DeleteGuard, 
  HistoryGuard,
  OrganizationsGuard 
} from '../components/PermissionGuard';
import { MODULES } from '../services/permissions';

const getStatusChipProps = (status) => {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        sx: {
          backgroundColor: 'success.light',
          color: 'success.dark',
          fontWeight: 'bold',
        },
      };
    case 'inactive':
      return {
        label: 'Inactive',
        sx: {
          backgroundColor: 'warning.light',
          color: 'warning.dark',
          fontWeight: 'bold',
        },
      };
    default:
      return {
        label: 'Unknown',
        sx: {
          backgroundColor: 'grey.300',
          color: 'grey.800',
          fontWeight: 'bold',
        },
      };
  }
};

function Organizations() {
  const { permissions } = useSelector((state) => state.auth);
  const [organizations, setOrganizations] = useState([]);
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table');
  const [viewOpen, setViewOpen] = useState(false);
  const [viewOrg, setViewOrg] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTitle, setHistoryTitle] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    status: 'active',
    description: '',
  });
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedOrgName, setSelectedOrgName] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [orgsRes, domainsRes] = await Promise.all([
        api.get('/organizations'),
        api.get('/domains'),
      ]);
      setOrganizations(orgsRes.data);
      setDomains(Array.isArray(domainsRes.data) ? domainsRes.data : []);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (organization = null) => {
    if (organization) {
      setFormData(organization);
      setEditMode(true);
    } else {
      setFormData({
        name: '',
        contact_person: '',
        email: '',
        phone: '',
        status: 'active',
        description: '',
      });
      setEditMode(false);
    }
    setOpen(true);
    setError('');
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
  };

  const handleView = (organization) => {
    setViewOrg(organization);
    setViewOpen(true);
  };

  const handleCloseView = () => {
    setViewOpen(false);
    setViewOrg(null);
  };

  const handleOpenHistory = async (organization) => {
    setHistoryOpen(true);
    setLoadingHistory(true);
    setHistoryTitle(`Action History for "${organization.name}"`);
    setSelectedOrgName(organization.name);
    try {
      const response = await api.get(`/organizations/${organization.id}/history`);
      setHistory(response.data);
    } catch (error) {
      setError('Failed to fetch history');
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCloseHistory = () => setHistoryOpen(false);

  const validateForm = () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      setError('Name, email, and phone are required.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Invalid email address format.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editMode) {
        await api.put(`/organizations/${formData.id}`, formData);
        setSuccess('Organization updated successfully');
      } else {
        await api.post('/organizations', formData);
        setSuccess('Organization created successfully');
      }
      fetchData();
      handleClose();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save organization');
    }
  };

  const handleDelete = async (id, name) => {
    const isUsed = domains.some((domain) => domain.organization_id === id);
    if (isUsed) {
      setError(`Cannot delete "${name}" as it's linked to domains.`);
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      try {
        await api.delete(`/organizations/${id}`);
        setSuccess('Organization deleted successfully');
        fetchData();
      } catch (error) {
        setError(error.response?.data?.message || 'Failed to delete organization');
      }
    }
  };

  const handleCloseSnackbar = () => {
    setSuccess('');
    setError('');
  };

  const handleViewModeChange = (event, newViewMode) => {
    if (newViewMode !== null) {
      setViewMode(newViewMode);
    }
  };

  const filteredOrganizations = organizations.filter((org) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      org.name.toLowerCase().includes(term) ||
      (org.contact_person && org.contact_person.toLowerCase().includes(term)) ||
      (org.email && org.email.toLowerCase().includes(term));
    const matchesStatus = statusFilter === 'all' || org.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getDomainCount = (orgId) => {
    return domains.filter((d) => d.organization_id === orgId).length;
  };

  const renderContent = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      );
    }
    return viewMode === 'table' ? renderTable() : renderGrid();
  };

  const renderGrid = () => (
    <Grid container spacing={3}>
      {filteredOrganizations.map((org) => (
        <Grid item xs={12} sm={6} md={4} key={org.id}>
          <Card
            sx={{
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              borderRadius: 2,
              transition: 'box-shadow 0.3s ease, transform 0.3s ease',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: (theme) => theme.shadows[3],
              },
            }}
          >
            <CardContent sx={{ flexGrow: 1, p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <BusinessIcon />
                </Avatar>
                <Typography variant="h6" noWrap title={org.name}>{org.name}</Typography>
              </Box>
              <Chip {...getStatusChipProps(org.status)} size="small" />
              <Typography variant="body2" sx={{ mt: 1.5 }} color="text.secondary">
                Domains: {getDomainCount(org.id)}
              </Typography>
            </CardContent>
            <CardActions sx={{ justifyContent: 'center', p: 1, borderTop: '1px solid', borderColor: 'grey.200' }}>
              <Tooltip title="View Details">
                <IconButton onClick={() => handleView(org)} size="small"><VisibilityIcon /></IconButton>
              </Tooltip>
              
              <UpdateGuard module={MODULES.ORGANIZATIONS}>
                <Tooltip title="Edit">
                  <IconButton onClick={() => handleOpen(org)} size="small"><EditIcon /></IconButton>
                </Tooltip>
              </UpdateGuard>
              
              <DeleteGuard module={MODULES.ORGANIZATIONS}>
                <Tooltip title="Delete">
                  <IconButton onClick={() => handleDelete(org.id, org.name)} size="small"><DeleteIcon /></IconButton>
                </Tooltip>
              </DeleteGuard>
              
              <HistoryGuard module={MODULES.ORGANIZATIONS}>
                <Tooltip title="History">
                  <IconButton onClick={() => handleOpenHistory(org)} size="small"><HistoryIcon /></IconButton>
                </Tooltip>
              </HistoryGuard>
            </CardActions>
          </Card>
        </Grid>
      ))}
    </Grid>
  );

  const renderTable = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow sx={{ '& th': { fontWeight: 'bold' } }}>
            <TableCell>Name</TableCell>
            <TableCell>Contact Person</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Phone</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Created At</TableCell>
            <TableCell align="center">Domains</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {filteredOrganizations.map((org) => (
            <TableRow key={org.id} hover>
              <TableCell>{org.name}</TableCell>
              <TableCell>{org.contact_person}</TableCell>
              <TableCell>{org.email}</TableCell>
              <TableCell>{org.phone}</TableCell>
              <TableCell>
                <Chip {...getStatusChipProps(org.status)} />
              </TableCell>
              <TableCell>{format(new Date(org.created_at), 'PPP')}</TableCell>
              <TableCell align="center">{getDomainCount(org.id)}</TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                  <Tooltip title="View Details">
                    <IconButton onClick={() => handleView(org)} size="small"><VisibilityIcon /></IconButton>
                  </Tooltip>
                  
                  <UpdateGuard module={MODULES.ORGANIZATIONS}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => handleOpen(org)} size="small"><EditIcon /></IconButton>
                    </Tooltip>
                  </UpdateGuard>
                  
                  <DeleteGuard module={MODULES.ORGANIZATIONS}>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => handleDelete(org.id, org.name)} size="small"><DeleteIcon /></IconButton>
                    </Tooltip>
                  </DeleteGuard>
                  
                  <HistoryGuard module={MODULES.ORGANIZATIONS}>
                    <Tooltip title="History">
                      <IconButton onClick={() => handleOpenHistory(org)} size="small"><HistoryIcon /></IconButton>
                    </Tooltip>
                  </HistoryGuard>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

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

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Organizations
        </Typography>
        <CreateGuard module={MODULES.ORGANIZATIONS}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpen()}
          >
            Add New Organization
          </Button>
        </CreateGuard>
      </Box>

      <Snackbar open={!!success || !!error} autoHideDuration={6000} onClose={handleCloseSnackbar}>
        <Alert onClose={handleCloseSnackbar} severity={success ? 'success' : 'error'} sx={{ width: '100%' }}>
          {success || error}
        </Alert>
      </Snackbar>

      <Paper sx={{ p: 2, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1, minWidth: '200px' }}>
          <TextField
            label="Search by name, contact, or email"
            variant="outlined"
            size="small"
            fullWidth
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
            }}
          />
        </Box>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            label="Status"
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </Select>
        </FormControl>
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={handleViewModeChange}
          size="small"
        >
          <ToggleButton value="table" aria-label="table view">
            <ViewListIcon />
          </ToggleButton>
          <ToggleButton value="grid" aria-label="grid view">
            <ViewModuleIcon />
          </ToggleButton>
        </ToggleButtonGroup>
      </Paper>

      {renderContent()}

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editMode ? 'Edit Organization' : 'Add New Organization'}</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
            <TextField
              autoFocus
              margin="dense"
              name="name"
              label="Organization Name"
              type="text"
              fullWidth
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <TextField
              margin="dense"
              name="contact_person"
              label="Contact Person"
              type="text"
              fullWidth
              value={formData.contact_person}
              onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
            />
            <TextField
              margin="dense"
              name="email"
              label="Email Address"
              type="email"
              fullWidth
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <TextField
              margin="dense"
              name="phone"
              label="Phone Number"
              type="tel"
              fullWidth
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <FormControl fullWidth margin="dense">
              <InputLabel>Status</InputLabel>
              <Select
                name="status"
                value={formData.status}
                label="Status"
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
            <TextField
              margin="dense"
              name="description"
              label="Description"
              type="text"
              fullWidth
              multiline
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">{editMode ? 'Save Changes' : 'Create'}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={viewOpen} onClose={handleCloseView} maxWidth="sm" fullWidth>
        <DialogTitle>Organization Details</DialogTitle>
        <DialogContent>
          {viewOrg && (
            <TableContainer component={Paper} sx={{ mt: 2 }}>
              <Table>
                <TableBody>
                  {Object.entries(viewOrg).map(([key, value]) => (
                    <TableRow key={key}>
                      <TableCell component="th" scope="row" sx={{ fontWeight: 'bold', textTransform: 'capitalize' }}>
                        {key.replace(/_/g, ' ')}
                      </TableCell>
                      <TableCell>{value || 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseView}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={historyOpen} onClose={handleCloseHistory} maxWidth="md" fullWidth>
        <DialogTitle>{historyTitle}</DialogTitle>
        <DialogContent dividers>
          {historyLoading ? <CircularProgress /> : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Details</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{new Date(entry.created_at).toLocaleString()}</TableCell>
                      <TableCell>{entry.user_name}</TableCell>
                      <TableCell>{entry.action}</TableCell>
                      <TableCell colSpan={entry.action === 'update' ? 1 : 0} sx={{ p: entry.action === 'update' ? 1 : 'inherit' }}>
                        {renderHistoryDetails(entry.details)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseHistory}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Organizations; 