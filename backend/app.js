const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const organizationRoutes = require('./routes/organizations');
const taskRoutes = require('./routes/tasks');
const domainRoutes = require('./routes/domainRoutes');
const timeLogRoutes = require('./routes/timeLogs');
const registrarRoutes = require('./routes/registrars');
const reportRoutes = require('./routes/reports');
const roleRoutes = require('./routes/roles');
const activityLogRoutes = require('./routes/activityLogs');
const smtpSettingsRoutes = require('./routes/smtpSettings');
const twoFactorRoutes = require('./routes/twoFactor');
const apiKeyRoutes = require('./routes/apiKeys');
const securityRoutes = require('./routes/security');
const dashboardRoutes = require('./routes/dashboard');
const chatRoutes = require('./routes/chat');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

// Trust proxy configuration for rate limiting
app.set('trust proxy', 1);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Add a simple health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running', timestamp: new Date().toISOString() });
});

// Temporary test endpoint for SMTP settings (without auth for debugging)
app.get('/api/test-smtp', async (req, res) => {
  try {
    const { pool } = require('./config/database');
    const [settings] = await pool.query('SELECT COUNT(*) as count FROM smtp_settings');
    res.json({ 
      message: 'SMTP settings table accessible', 
      recordCount: settings[0].count,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Test endpoint to check user role and permissions
app.get('/api/test-user-info', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.json({ 
      message: 'No token provided',
      hasToken: false,
      userRole: null
    });
  }
  
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ 
      message: 'Token decoded successfully',
      hasToken: true,
      userRole: decoded.role,
      userId: decoded.id,
      userEmail: decoded.email
    });
  } catch (error) {
    res.json({ 
      message: 'Invalid token',
      hasToken: true,
      userRole: null,
      error: error.message
    });
  }
});

// Test SMTP settings endpoint (requires auth but not admin)
app.get('/api/test-smtp-auth', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }
  
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const { pool } = require('./config/database');
    const [settings] = await pool.query('SELECT COUNT(*) as count FROM smtp_settings');
    
    res.json({ 
      message: 'SMTP settings accessible with auth',
      userRole: decoded.role,
      recordCount: settings[0].count,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Temporary test endpoint for saving SMTP settings (without auth for debugging)
app.post('/api/test-smtp-save', async (req, res) => {
  try {
    const { smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email } = req.body;
    
    console.log('Received SMTP settings:', { smtp_server, smtp_port, smtp_username, from_email, to_email });
    
    // Validate required fields
    if (!smtp_server || !smtp_port || !smtp_username || !smtp_password || !from_email || !to_email) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    const { pool } = require('./config/database');
    
    // Deactivate all existing settings
    await pool.query('UPDATE smtp_settings SET is_active = FALSE');
    
    // Insert new settings
    const [result] = await pool.query(
      'INSERT INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) VALUES (?, ?, ?, ?, ?, ?)',
      [smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email]
    );
    
    console.log('SMTP settings saved with ID:', result.insertId);
    
    res.json({ 
      message: 'SMTP settings saved successfully (test endpoint)',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error saving SMTP settings:', error);
    res.status(500).json({ message: 'Failed to save SMTP settings', error: error.message });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/domains', domainRoutes);
app.use('/api/time-logs', timeLogRoutes);
app.use('/api/registrars', registrarRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/smtp-settings', smtpSettingsRoutes);
app.use('/api/2fa', twoFactorRoutes);
app.use('/api/api-keys', apiKeyRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/chat', chatRoutes);

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app; 