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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Snackbar,
  InputAdornment,
  CircularProgress,
} from '@mui/material';
import { Add as AddIcon, Search as SearchIcon } from '@mui/icons-material';
import api from '../services/api';
import { useSelector } from 'react-redux';
import { 
  CreateGuard,
  TimeLogsGuard 
} from '../components/PermissionGuard';
import { MODULES } from '../services/permissions';

function TimeLogs() {
  const { permissions } = useSelector((state) => state.auth);
  const [timeLogs, setTimeLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [searchTerm, setSearchTerm] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [taskFilter, setTaskFilter] = useState('all');

  const [formData, setFormData] = useState({
    task_id: '',
    hours: '',
    date: '',
    description: '',
  });

  useEffect(() => {
    fetchTimeLogs();
    fetchTasks();
    fetchUsers();
  }, []);

  const fetchTimeLogs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/time-logs');
      // Ensure timeLogs is always an array
      const logs = Array.isArray(response.data) ? response.data : [];
      setTimeLogs(logs);
      setError('');
    } catch (error) {
      console.error('Error fetching time logs:', error);
      setError('Failed to fetch time logs');
      setTimeLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await api.get('/tasks');
      // Ensure tasks is always an array
      const tasksData = Array.isArray(response.data) ? response.data : [];
      setTasks(tasksData);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setTasks([]);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      const usersData = Array.isArray(response.data) ? response.data : [];
      setUsers(usersData);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    }
  };

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Client-side validation
    if (!formData.task_id || !formData.hours || !formData.date) {
      setSnackbar({
        open: true,
        message: 'Please fill in all required fields',
        severity: 'error'
      });
      return;
    }

    const hoursNum = parseFloat(formData.hours);
    if (isNaN(hoursNum) || hoursNum <= 0) {
      setSnackbar({
        open: true,
        message: 'Hours must be a positive number',
        severity: 'error'
      });
      return;
    }

    try {
      console.log('Submitting time log:', formData);
      const response = await api.post('/time-logs', formData);
      console.log('Time log created:', response.data);
      
      handleClose();
      fetchTimeLogs();
      setFormData({
        task_id: '',
        hours: '',
        date: '',
        description: '',
      });
      setSnackbar({
        open: true,
        message: 'Time log created successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error creating time log:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error creating time log',
        severity: 'error'
      });
    }
  };

  const handleSnackbarClose = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const filteredTimeLogs = timeLogs.filter((log) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      (log.task?.title?.toLowerCase() || '').includes(term) ||
      (log.user?.name?.toLowerCase() || '').includes(term) ||
      (log.description?.toLowerCase() || '').includes(term);
    
    const matchesUser = userFilter === 'all' || log.user?.id === userFilter;
    const matchesTask = taskFilter === 'all' || log.task?.id === taskFilter;

    return matchesSearch && matchesUser && matchesTask;
  });

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <Typography>Loading time logs...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Time Logs
        </Typography>
        <CreateGuard module={MODULES.TIME_LOGS}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpen}
          >
              Add New Time Log
          </Button>
        </CreateGuard>
      </Box>

      <Paper sx={{ p: 2, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <TextField
          label="Search"
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ flexGrow: 1, minWidth: '200px' }}
        />
        <FormControl variant="outlined" size="small" sx={{ minWidth: 150 }}>
          <InputLabel>User</InputLabel>
          <Select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            label="User"
          >
            <MenuItem value="all">All Users</MenuItem>
            {users.map((user) => (
              <MenuItem key={user.id} value={user.id}>{user.name}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Task</InputLabel>
          <Select
            value={taskFilter}
            onChange={(e) => setTaskFilter(e.target.value)}
            label="Task"
          >
            <MenuItem value="all">All Tasks</MenuItem>
            {tasks.map((task) => (
              <MenuItem key={task.id} value={task.id}>{task.title}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {snackbar.open && (
        <Alert 
          severity={snackbar.severity} 
          onClose={handleSnackbarClose} 
          sx={{ mb: 2 }}
        >
          {snackbar.message}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell align="center">Task</TableCell>
              <TableCell align="center">User</TableCell>
              <TableCell align="center">Hours</TableCell>
              <TableCell align="center">Date</TableCell>
              <TableCell align="center">Description</TableCell>
              {/* <TableCell align="center">Organization</TableCell> */}
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredTimeLogs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  No time logs found
                </TableCell>
              </TableRow>
            ) : (
              filteredTimeLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell align="center">{log.task?.title || 'N/A'}</TableCell>
                  <TableCell align="center">{log.user?.name || 'N/A'}</TableCell>
                  <TableCell align="center">{log.hours}</TableCell>
                  <TableCell align="center">
                    {log.date ? new Date(log.date).toLocaleDateString() : 'N/A'}
                  </TableCell>
                  <TableCell align="center">{log.description || 'N/A'}</TableCell>
                  {/* <TableCell align="center">{log.organization?.name || 'N/A'}</TableCell> */}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Time Log</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
            <FormControl fullWidth margin="normal">
            <InputLabel>Task</InputLabel>
            <Select
              name="task_id"
              value={formData.task_id}
              onChange={handleChange}
              label="Task"
                required
            >
              {tasks.map((task) => (
                <MenuItem key={task.id} value={task.id}>
                    {task.title}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
              fullWidth
              label="Hours"
            name="hours"
            type="number"
            value={formData.hours}
            onChange={handleChange}
              margin="normal"
              required
              inputProps={{ min: 0, step: 0.5 }}
          />
          <TextField
              fullWidth
              label="Date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
              margin="normal"
              required
              InputLabelProps={{ shrink: true }}
          />
          <TextField
              fullWidth
              label="Description"
            name="description"
            multiline
              rows={3}
            value={formData.description}
            onChange={handleChange}
              margin="normal"
          />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default TimeLogs; 