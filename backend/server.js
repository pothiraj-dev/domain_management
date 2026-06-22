const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const socketIo = require('socket.io');
const { testConnection } = require('./config/database');
require('dotenv').config();

// Set default JWT_SECRET if not provided
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'your-super-secret-jwt-key-here-2024';
  console.log('JWT_SECRET not found in environment, using default');
}

const scheduleDomainStatusCheck = require('./cron/domainStatusChecker');
const scheduleDomainExpiryNotifications = require('./cron/domainExpiryNotifier');

// Import routes
const authRoutes = require('./routes/auth');
const organizationRoutes = require('./routes/organizations');
const userRoutes = require('./routes/users');
const domainRoutes = require('./routes/domainRoutes');
const taskRoutes = require('./routes/tasks');
const timeLogRoutes = require('./routes/timeLogs');
const dashboardRoutes = require('./routes/dashboard');
const reportRoutes = require('./routes/reports');
const registrarRoutes = require('./routes/registrars');
const roleRoutes = require('./routes/roles');
const activityLogRoutes = require('./routes/activityLogs');
const smtpSettingsRoutes = require('./routes/smtpSettings');
const twoFactorRoutes = require('./routes/twoFactor');
const chatRoutes = require('./routes/chat');


const app = express();

// Security middleware
app.use(helmet());

// Rate limiting - Disabled for development
const isProduction = process.env.NODE_ENV === 'production';

// Only apply rate limiting in production
if (isProduction) {
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  skip: (req) => req.method === 'OPTIONS',
});
app.use('/api/', limiter);

// Stricter rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many login attempts, please try again later.',
  skip: (req) => req.method === 'OPTIONS',
});
app.use('/api/auth/', authLimiter);
} else {
  console.log('Rate limiting disabled for development');
}

// Handle preflight requests for all routes
app.options('*', cors());

// CORS configuration - restrict to specific origins
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create HTTP server
const server = http.createServer(app);

// Socket.IO configuration
const io = socketIo(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New client connected');

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/domains', domainRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/time-logs', timeLogRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/registrars', registrarRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/smtp-settings', smtpSettingsRoutes);
app.use('/api/2fa', twoFactorRoutes);
app.use('/api/chat', chatRoutes);


// Initialize cron jobs
scheduleDomainStatusCheck();
scheduleDomainExpiryNotifications();

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const startServer = async (port) => {
  try {
    await testConnection();
    server.listen(port, '0.0.0.0', () => {
      console.log(`Server is running on port ${port}`);
      console.log(`Server is accessible at http://localhost:${port}`);
    });
  } catch (error) {
    if (error.code === 'EADDRINUSE') {
      console.log(`Port ${port} is in use, trying ${port + 1}`);
      startServer(port + 1);
    } else {
      console.error('Failed to start server:', error);
    }
  }
};

const PORT = process.env.PORT || 5000;
startServer(PORT); 