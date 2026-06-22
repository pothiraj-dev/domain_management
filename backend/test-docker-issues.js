const axios = require('axios');
const mysql = require('mysql2/promise');

const BASE_URL = 'http://localhost:5000/api';

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'domain_management'
};

async function testDatabaseConnection() {
  console.log('\n🔍 Testing Database Connection...');
  try {
    const connection = await mysql.createConnection(dbConfig);
    console.log('✅ Database connection successful');
    
    // Test basic queries
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`✅ Found ${tables.length} tables in database`);
    
    // Check if smtp_settings table exists
    const [smtpTable] = await connection.query("SHOW TABLES LIKE 'smtp_settings'");
    if (smtpTable.length > 0) {
      console.log('✅ smtp_settings table exists');
      const [smtpCount] = await connection.query('SELECT COUNT(*) as count FROM smtp_settings');
      console.log(`✅ smtp_settings has ${smtpCount[0].count} records`);
    } else {
      console.log('❌ smtp_settings table does not exist');
    }
    
    // Check users table
    const [users] = await connection.query('SELECT id, name, email, role FROM users LIMIT 5');
    console.log(`✅ Found ${users.length} users in database`);
    users.forEach(user => {
      console.log(`   - ${user.name} (${user.email}) - Role: ${user.role}`);
    });
    
    await connection.end();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
  }
}

async function testServerEndpoints() {
  console.log('\n🔍 Testing Server Endpoints...');
  
  try {
    // Test health endpoint
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health endpoint working:', healthResponse.data.message);
  } catch (error) {
    console.error('❌ Health endpoint failed:', error.message);
    return;
  }
  
  try {
    // Test SMTP endpoint without auth
    const smtpResponse = await axios.get(`${BASE_URL}/test-smtp`);
    console.log('✅ SMTP test endpoint working:', smtpResponse.data.message);
  } catch (error) {
    console.error('❌ SMTP test endpoint failed:', error.response?.data || error.message);
  }
}

async function testUserAuthentication() {
  console.log('\n🔍 Testing User Authentication...');
  
  try {
    // Try to login with admin user
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    const token = loginResponse.data.token;
    console.log('✅ Admin login successful');
    console.log('   User role:', loginResponse.data.user.role);
    console.log('   User ID:', loginResponse.data.user.id);
    
    // Test user info endpoint
    const userInfoResponse = await axios.get(`${BASE_URL}/test-user-info`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ User info endpoint working:', userInfoResponse.data.message);
    console.log('   Token role:', userInfoResponse.data.userRole);
    
    // Test SMTP settings with auth
    try {
      const smtpAuthResponse = await axios.get(`${BASE_URL}/test-smtp-auth`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ SMTP auth endpoint working:', smtpAuthResponse.data.message);
      console.log('   User role for SMTP:', smtpAuthResponse.data.userRole);
    } catch (error) {
      console.error('❌ SMTP auth endpoint failed:', error.response?.data || error.message);
    }
    
    // Test actual SMTP settings endpoint (should fail for non-admin)
    try {
      const smtpSettingsResponse = await axios.get(`${BASE_URL}/smtp-settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ SMTP settings endpoint working (unexpected for non-admin)');
    } catch (error) {
      if (error.response?.status === 403) {
        console.log('✅ SMTP settings endpoint correctly blocked non-admin access');
      } else {
        console.error('❌ SMTP settings endpoint unexpected error:', error.response?.data || error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Login failed:', error.response?.data || error.message);
  }
}

async function runTests() {
  console.log('🚀 Starting Docker Issues Test Suite...');
  console.log('=====================================');
  
  await testDatabaseConnection();
  await testServerEndpoints();
  await testUserAuthentication();
  
  console.log('\n✅ Test suite completed');
}

// Run tests
runTests().catch(console.error); 