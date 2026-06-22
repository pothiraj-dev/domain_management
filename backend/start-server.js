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
const { testConnection } = require('./config/database');
const app = require('./app');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    console.log('🚀 Starting Domain Management Server...');
    
    // Test database connection first
    console.log('📊 Testing database connection...');
    await testConnection();
    console.log('✅ Database connection successful');
    
    // Start the server
    app.listen(PORT, () => {
      console.log(`🎉 Server is running on port ${PORT}`);
      console.log(`📧 SMTP settings endpoint: http://localhost:${PORT}/api/smtp-settings`);
      console.log(`🧪 Test SMTP endpoint: http://localhost:${PORT}/api/test-smtp`);
      console.log(`💾 Test SMTP save endpoint: http://localhost:${PORT}/api/test-smtp-save`);
      console.log(`👤 Test user info endpoint: http://localhost:${PORT}/api/test-user-info`);
      console.log(`🔐 Test SMTP auth endpoint: http://localhost:${PORT}/api/test-smtp-auth`);
      console.log(`🏥 Health check endpoint: http://localhost:${PORT}/api/health`);
      console.log(`🔐 2FA endpoints: http://localhost:${PORT}/api/2fa`);
      console.log(`🔑 API Key endpoints: http://localhost:${PORT}/api/api-keys`);
      console.log(`🛡️ Security endpoints: http://localhost:${PORT}/api/security`);
      console.log(`👥 Users endpoint: http://localhost:${PORT}/api/users`);
      console.log(`🎭 Roles endpoint: http://localhost:${PORT}/api/roles`);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down server gracefully...');
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

startServer(); 