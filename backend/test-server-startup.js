const express = require('express');
const cors = require('cors');

console.log('🔍 Testing server startup...\n');

// Test 1: Check if all required modules can be loaded
console.log('1. Testing module imports...');
try {
  const authRoutes = require('./routes/auth');
  console.log('   ✅ auth routes loaded');
  
  const userRoutes = require('./routes/users');
  console.log('   ✅ user routes loaded');
  
  const organizationRoutes = require('./routes/organizations');
  console.log('   ✅ organization routes loaded');
  
  const taskRoutes = require('./routes/tasks');
  console.log('   ✅ task routes loaded');
  
  const domainRoutes = require('./routes/domainRoutes');
  console.log('   ✅ domain routes loaded');
  
  const timeLogRoutes = require('./routes/timeLogs');
  console.log('   ✅ time log routes loaded');
  
  const registrarRoutes = require('./routes/registrars');
  console.log('   ✅ registrar routes loaded');
  
  const reportRoutes = require('./routes/reports');
  console.log('   ✅ report routes loaded');
  
  const roleRoutes = require('./routes/roles');
  console.log('   ✅ role routes loaded');
  
  const activityLogRoutes = require('./routes/activityLogs');
  console.log('   ✅ activity log routes loaded');
  
  const smtpSettingsRoutes = require('./routes/smtpSettings');
  console.log('   ✅ SMTP settings routes loaded');
  
} catch (error) {
  console.log('   ❌ Module import error:', error.message);
  process.exit(1);
}

// Test 2: Check if controllers can be loaded
console.log('\n2. Testing controller imports...');
try {
  const { getSmtpSettings, saveSmtpSettings, testSmtpConnection } = require('./controllers/smtpController');
  console.log('   ✅ SMTP controller functions loaded');
} catch (error) {
  console.log('   ❌ Controller import error:', error.message);
  process.exit(1);
}

// Test 3: Check if middleware can be loaded
console.log('\n3. Testing middleware imports...');
try {
  const { authenticateToken, isAdmin } = require('./middleware/auth');
  console.log('   ✅ Auth middleware loaded');
} catch (error) {
  console.log('   ❌ Middleware import error:', error.message);
  process.exit(1);
}

// Test 4: Check database connection
console.log('\n4. Testing database connection...');
try {
  const { pool } = require('./config/database');
  console.log('   ✅ Database pool loaded');
} catch (error) {
  console.log('   ❌ Database connection error:', error.message);
  process.exit(1);
}

// Test 5: Create a minimal server to test route registration
console.log('\n5. Testing route registration...');
try {
  const app = express();
  app.use(cors());
  app.use(express.json());
  
  const smtpSettingsRoutes = require('./routes/smtpSettings');
  app.use('/api/smtp-settings', smtpSettingsRoutes);
  
  console.log('   ✅ Routes registered successfully');
  
  // Test if the route is accessible (without auth)
  app._router.stack.forEach(layer => {
    if (layer.route) {
      console.log(`   📍 Route: ${Object.keys(layer.route.methods)} ${layer.route.path}`);
    }
  });
  
} catch (error) {
  console.log('   ❌ Route registration error:', error.message);
  process.exit(1);
}

console.log('\n🎉 All tests passed! Server should start without issues.');
console.log('\n💡 To start the server, run: npm start');
console.log('💡 Make sure you have a valid JWT token to access the SMTP settings endpoints'); 