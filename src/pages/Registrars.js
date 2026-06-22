import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, IconButton, Tooltip, Snackbar, Alert, CircularProgress,
  Grid, Card, CardContent, CardActions, InputAdornment, ToggleButton, ToggleButtonGroup, Chip
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, History as HistoryIcon, Search as SearchIcon, ViewList as ViewListIcon, ViewModule as ViewModuleIcon } from '@mui/icons-material';
import api from '../services/api';
import { useSelector } from 'react-redux';
import { 
  CreateGuard, 
  UpdateGuard, 
  DeleteGuard, 
  HistoryGuard,
  RegistrarsGuard 
} from '../components/PermissionGuard';
import { MODULES } from '../services/permissions';

function Registrars() {
  const { permissions } = useSelector((state) => state.auth);
  const [registrars, setRegistrars] = useState([]);
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [domainsLoading, setDomainsLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', notes: '', status: 'active' });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTitle, setHistoryTitle] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('table');

  useEffect(() => {
    fetchRegistrars();
    fetchDomains();
  }, []);

  const fetchDomains = async () => {
    setDomainsLoading(true);
    try {
      const res = await api.get('/domains');
      setDomains(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to load domains for dependency check", e);
      setDomains([]); // Ensure domains is an array on failure
    } finally {
      setDomainsLoading(false);
    }
  };

  const fetchRegistrars = async () => {
    setLoading(true);
    try {
      const res = await api.get('/registrars');
      setRegistrars(res.data);
    } catch (e) {
      setSnackbar({ open: true, message: 'Failed to load registrars', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (registrar = null) => {
    if (registrar) {
      setEditId(registrar.id);
      setForm({
        name: registrar.name,
        contact_person: registrar.contact_person || '',
        email: registrar.email || '',
        phone: registrar.phone || '',
        notes: registrar.notes || '',
        status: registrar.status || 'active'
      });
    } else {
      setEditId(null);
      setForm({ name: '', contact_person: '', email: '', phone: '', notes: '', status: 'active' });
    }
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/registrars/${editId}`, form);
        setSnackbar({ open: true, message: 'Registrar updated', severity: 'success' });
      } else {
        await api.post('/registrars', form);
        setSnackbar({ open: true, message: 'Registrar added', severity: 'success' });
      }
      handleClose();
      fetchRegistrars();
    } catch (e) {
      let errorMessage = 'Failed to save registrar';
      
      if (e.response?.data?.errors) {
        // Handle validation errors
        const validationErrors = e.response.data.errors.map(err => err.msg).join(', ');
        errorMessage = `Validation errors: ${validationErrors}`;
      } else if (e.response?.data?.message) {
        // Handle other backend errors
        errorMessage = e.response.data.message;
      } else if (e.response?.data?.error) {
        // Handle error field
        errorMessage = e.response.data.error;
      }
      
      setSnackbar({ open: true, message: errorMessage, severity: 'error' });
    }
  };

  const handleDelete = async (id, name) => {
    const isUsed = domains.some(domain => domain.registrar_id === id);

    if (isUsed) {
      setSnackbar({ open: true, message: `Cannot delete "${name}" because it is in use by one or more domains.`, severity: 'error' });
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      await api.delete(`/registrars/${id}`);
      setSnackbar({ open: true, message: 'Registrar deleted', severity: 'success' });
      fetchRegistrars();
    } catch (e) {
      setSnackbar({ open: true, message: `Failed to delete registrar. ${e.response?.data?.message || ''}`, severity: 'error' });
    }
  };

  const handleOpenHistory = async (registrar) => {
    setHistoryOpen(true);
    setLoadingHistory(true);
    setHistoryTitle(`Action History for "${registrar.name}"`);
    try {
      const response = await api.get(`/registrars/${registrar.id}/history`);
      setHistoryData(response.data);
    } catch (error) {
      console.error('Failed to fetch history', error);
      setHistoryData([]);
    } finally {
      setLoadingHistory(false);
    }
  };
  
  const handleCloseHistory = () => setHistoryOpen(false);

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

  const filteredRegistrars = registrars.filter(r => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.contact_person && r.contact_person.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (r.email && r.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (r.phone && r.phone.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleViewModeChange = (event, newViewMode) => {
    if (newViewMode !== null) {
      setViewMode(newViewMode);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Registrars
        </Typography>
        <CreateGuard module={MODULES.REGISTRARS}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => handleOpen()}
          >
            Add New Registrar
          </Button>
        </CreateGuard>
      </Box>

      <Paper sx={{ p: 2, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <TextField
            label="Search Registrars"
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

      {snackbar.open && (
        <Alert 
          severity={snackbar.severity} 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          sx={{ mb: 2 }}
        >
          {snackbar.message}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress size={60} />
        </Box>
      ) : (
        <>
          <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
            Showing {filteredRegistrars.length} of {registrars.length} registrars.
          </Typography>
          {viewMode === 'table' ? (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow sx={{ '& th': { fontWeight: 'bold' } }}>
                    <TableCell align="center">Name</TableCell>
                    <TableCell align="center">Contact Person</TableCell>
                    <TableCell align="center">Email</TableCell>
                    <TableCell align="center">Phone</TableCell>
                    <TableCell align="center">Notes</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredRegistrars.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell align="center">{r.name}</TableCell>
                      <TableCell align="center">{r.contact_person}</TableCell>
                      <TableCell align="center">{r.email}</TableCell>
                      <TableCell align="center">{r.phone}</TableCell>
                      <TableCell align="center">{r.notes}</TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                          <UpdateGuard module={MODULES.REGISTRARS}>
                            <IconButton onClick={() => handleOpen(r)}><EditIcon /></IconButton>
                          </UpdateGuard>
                          <DeleteGuard module={MODULES.REGISTRARS}>
                            <IconButton 
                              color="error"
                              onClick={() => handleDelete(r.id, r.name)}
                              disabled={domainsLoading}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </DeleteGuard>
                          <HistoryGuard module={MODULES.REGISTRARS}>
                            <Tooltip title="View History">
                              <IconButton onClick={() => handleOpenHistory(r)}><HistoryIcon /></IconButton>
                            </Tooltip>
                          </HistoryGuard>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredRegistrars.length === 0 && !loading && (
                    <TableRow><TableCell colSpan={6} align="center">No registrars found</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Grid container spacing={2}>
              {filteredRegistrars.map((r) => (
                <Grid item xs={12} sm={6} md={4} key={r.id}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" component="div" gutterBottom>{r.name}</Typography>
                      {r.contact_person && <Typography color="text.secondary">Contact: {r.contact_person}</Typography>}
                      {r.email && <Typography color="text.secondary">Email: {r.email}</Typography>}
                      {r.phone && <Typography color="text.secondary">Phone: {r.phone}</Typography>}
                    </CardContent>
                    <CardActions sx={{ justifyContent: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <UpdateGuard module={MODULES.REGISTRARS}>
                          <IconButton onClick={() => handleOpen(r)}><EditIcon /></IconButton>
                        </UpdateGuard>
                        <DeleteGuard module={MODULES.REGISTRARS}>
                          <IconButton 
                            color="error"
                            onClick={() => handleDelete(r.id, r.name)}
                            disabled={domainsLoading}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </DeleteGuard>
                        <HistoryGuard module={MODULES.REGISTRARS}>
                          <Tooltip title="View History">
                            <IconButton onClick={() => handleOpenHistory(r)}><HistoryIcon /></IconButton>
                          </Tooltip>
                        </HistoryGuard>
                      </Box>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {/* Add/Edit Registrar Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Edit Registrar' : 'Add New Registrar'}</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
            <TextField 
              margin="normal" 
              name="name" 
              label="Name" 
              fullWidth 
              required 
              value={form.name} 
              onChange={handleChange} 
            />
            <TextField 
              margin="normal" 
              name="contact_person" 
              label="Contact Person" 
              fullWidth 
              value={form.contact_person} 
              onChange={handleChange} 
            />
            <TextField 
              margin="normal" 
              name="email" 
              label="Email" 
              type="email"
              fullWidth 
              value={form.email} 
              onChange={handleChange} 
            />
            <TextField 
              margin="normal" 
              name="phone" 
              label="Phone" 
              fullWidth 
              value={form.phone} 
              onChange={handleChange} 
            />
            <TextField 
              margin="normal" 
              name="notes" 
              label="Notes" 
              fullWidth 
              multiline 
              rows={4} 
              value={form.notes} 
              onChange={handleChange} 
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" color="primary">
            {editId ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyOpen} onClose={handleCloseHistory} maxWidth="md" fullWidth>
        <DialogTitle>{historyTitle}</DialogTitle>
        <DialogContent dividers>
          {loadingHistory ? <CircularProgress /> : (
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
                  {historyData.map((entry) => (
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

export default Registrars; 