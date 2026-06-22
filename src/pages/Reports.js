import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Tabs,
  Tab,
  Card,
  CardContent,
  Grid,
  Alert,
  CircularProgress,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Business as BusinessIcon,
  Domain as DomainIcon,
  Assignment as AssignmentIcon,
  Assessment as AssessmentIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import api from '../services/api';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`report-tabpanel-${index}`}
      aria-labelledby={`report-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

function Reports() {
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [organizationsData, setOrganizationsData] = useState(null);
  const [domainsData, setDomainsData] = useState(null);
  const [tasksData, setTasksData] = useState(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch all reports in parallel
      const [orgResponse, domainsResponse, tasksResponse] = await Promise.all([
        api.get('/reports/organizations'),
        api.get('/reports/domains'),
        api.get('/reports/tasks')
      ]);

      setOrganizationsData(orgResponse.data);
      setDomainsData(domainsResponse.data);
      setTasksData(tasksResponse.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
      setError('Failed to load reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const downloadReport = (data, filename) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadCSV = (data, filename) => {
    if (!data || !data.data || data.data.length === 0) return;

    const headers = Object.keys(data.data[0]);
    const csvContent = [
      headers.join(','),
      ...data.data.map(row => 
        headers.map(header => {
          const value = row[header];
          return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
    link.download = filename;
      document.body.appendChild(link);
      link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'expired': return 'error';
      case 'expiring': return 'warning';
      case 'completed': return 'success';
      case 'in_progress': return 'warning';
      case 'pending': return 'info';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress size={60} />
      </Box>
    );
    }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Reports
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchReports}
          disabled={loading}
        >
          Refresh Data
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ width: '100%' }}>
        <Tabs 
          value={tabValue} 
          onChange={handleTabChange} 
          aria-label="report tabs"
          variant="fullWidth"
        >
          <Tab 
            icon={<BusinessIcon />} 
            label="Organizations" 
            iconPosition="start"
          />
          <Tab 
            icon={<DomainIcon />} 
            label="Domains" 
            iconPosition="start"
          />
          <Tab 
            icon={<AssignmentIcon />} 
            label="Tasks" 
            iconPosition="start"
          />
        </Tabs>

        {/* Organizations Tab */}
        <TabPanel value={tabValue} index={0}>
          {organizationsData && (
    <Box>
              <Paper sx={{ p: 2, mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Organizations Summary
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => downloadReport(organizationsData, 'organizations-report.json')}
                  >
                    JSON
                  </Button>
          <Button
            variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => downloadCSV(organizationsData, 'organizations-report.csv')}
          >
                    CSV
          </Button>
        </Box>
              </Paper>

              {/* Summary Cards */}
              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                        {organizationsData.summary?.total || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Organizations
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main" sx={{ fontWeight: 'bold' }}>
                        {organizationsData.summary?.active || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Active Organizations
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main" sx={{ fontWeight: 'bold' }}>
                        {organizationsData.summary?.inactive || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Inactive Organizations
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="info.main" sx={{ fontWeight: 'bold' }}>
                        {organizationsData.summary?.domains || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Domains
              </Typography>
                    </CardContent>
                  </Card>
                </Grid>
          </Grid>

              {/* Organizations Table */}
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell align="center">Name</TableCell>
                      <TableCell align="center">Contact Person</TableCell>
                      <TableCell align="center">Email</TableCell>
                      <TableCell align="center">Phone</TableCell>
                      <TableCell align="center">Status</TableCell>
                      <TableCell align="center">Domain Count</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {organizationsData.data?.map((org) => (
                      <TableRow key={org.id}>
                        <TableCell align="center">{org.name}</TableCell>
                        <TableCell align="center">{org.contact_person}</TableCell>
                        <TableCell align="center">{org.email}</TableCell>
                        <TableCell align="center">{org.phone}</TableCell>
                        <TableCell align="center">
                          <Chip 
                            label={org.status} 
                            color={org.status === 'active' ? 'success' : 'default'} 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell align="center">{org.domain_count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </TabPanel>

        {/* Domains Tab */}
        <TabPanel value={tabValue} index={1}>
          {domainsData && (
            <Box>
              <Paper sx={{ p: 2, mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Domains Summary
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => downloadReport(domainsData, 'domains-report.json')}
                  >
                    JSON
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => downloadCSV(domainsData, 'domains-report.csv')}
                  >
                    CSV
                  </Button>
                </Box>
              </Paper>

              {/* Summary Cards */}
              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                        {domainsData.summary?.total || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Domains
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main" sx={{ fontWeight: 'bold' }}>
                        {domainsData.summary?.active || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Active Domains
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main" sx={{ fontWeight: 'bold' }}>
                        {domainsData.summary?.expiring || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Expiring Soon
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="error.main" sx={{ fontWeight: 'bold' }}>
                        {domainsData.summary?.expired || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Expired Domains
              </Typography>
                    </CardContent>
                  </Card>
                </Grid>
          </Grid>

              {/* Domains Table */}
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell align="center">Domain Name</TableCell>
                      <TableCell align="center">Organization</TableCell>
                      <TableCell align="center">Registrar</TableCell>
                      <TableCell align="center">Expiry Date</TableCell>
                      <TableCell align="center">Days Remaining</TableCell>
                      <TableCell align="center">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {domainsData.data?.map((domain) => (
                      <TableRow key={domain.id}>
                        <TableCell align="center">{domain.domain_name}</TableCell>
                        <TableCell align="center">{domain.organization?.name}</TableCell>
                        <TableCell align="center">{domain.registrar}</TableCell>
                        <TableCell align="center">
                          {domain.expiry_date ? new Date(domain.expiry_date).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell align="center">{domain.days_remaining}</TableCell>
                        <TableCell align="center">
                          <Chip 
                            label={domain.status} 
                            color={getStatusColor(domain.status)} 
                            size="small" 
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </TabPanel>

        {/* Tasks Tab */}
        <TabPanel value={tabValue} index={2}>
          {tasksData && (
            <Box>
              <Paper sx={{ p: 2, mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Tasks Summary
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => downloadReport(tasksData, 'tasks-report.json')}
                  >
                    JSON
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => downloadCSV(tasksData, 'tasks-report.csv')}
                  >
                    CSV
                  </Button>
                </Box>
              </Paper>

              {/* Summary Cards */}
              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
                        {tasksData.summary?.total || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Tasks
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main" sx={{ fontWeight: 'bold' }}>
                        {tasksData.summary?.completed || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Completed Tasks
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main" sx={{ fontWeight: 'bold' }}>
                        {tasksData.summary?.in_progress || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        In Progress
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" color="info.main" sx={{ fontWeight: 'bold' }}>
                        {tasksData.summary?.pending || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Pending Tasks
              </Typography>
                    </CardContent>
                  </Card>
          </Grid>
        </Grid>

              {/* Tasks Table */}
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell align="center">Title</TableCell>
                      <TableCell align="center">Assigned To</TableCell>
                      <TableCell align="center">Priority</TableCell>
                      <TableCell align="center">Status</TableCell>
                      <TableCell align="center">Due Date</TableCell>
                      <TableCell align="center">Progress</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tasksData.data?.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell align="center">{task.title}</TableCell>
                        <TableCell align="center">{task.assigned_to?.name || 'Unassigned'}</TableCell>
                        <TableCell align="center">
                          <Chip 
                            label={task.priority} 
                            color={getPriorityColor(task.priority)} 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Chip 
                            label={task.status} 
                            color={getStatusColor(task.status)} 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell align="center">
                          {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell align="center">{task.progress || 0}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </TabPanel>
      </Paper>
    </Box>
  );
}

export default Reports; 