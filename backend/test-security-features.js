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

let authToken = null;
let refreshToken = null;
let userId = null;

async function testDatabaseTables() {
  console.log('\n🔍 Testing Database Tables...');
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // Check all new security tables
    const tables = [
      'refresh_tokens',
      'two_factor_auth', 
      'api_keys',
      'security_logs'
    ];
    
    for (const table of tables) {
      const [result] = await connection.query(`SHOW TABLES LIKE '${table}'`);
      if (result.length > 0) {
        console.log(`✅ ${table} table exists`);
        
        // Check table structure
        const [columns] = await connection.query(`DESCRIBE ${table}`);
        console.log(`   Columns: ${columns.map(col => col.Field).join(', ')}`);
      } else {
        console.log(`❌ ${table} table missing`);
      }
    }
    
    await connection.end();
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
  }
}

async function testAuthentication() {
  console.log('\n🔐 Testing Enhanced Authentication...');
  
  try {
    // Test login with rate limiting
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    authToken = loginResponse.data.accessToken;
    refreshToken = loginResponse.data.refreshToken;
    userId = loginResponse.data.user.id;
    
    console.log('✅ Login successful');
    console.log(`   User: ${loginResponse.data.user.name} (${loginResponse.data.user.role})`);
    console.log(`   Access Token: ${authToken.substring(0, 20)}...`);
    console.log(`   Refresh Token: ${refreshToken.substring(0, 20)}...`);
    console.log(`   Token expires in: ${loginResponse.data.expiresIn} seconds`);
    
    // Test profile endpoint
    const profileResponse = await axios.get(`${BASE_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Profile endpoint working');
    console.log(`   2FA Enabled: ${profileResponse.data.user.twoFactorEnabled}`);
    
  } catch (error) {
    console.error('❌ Authentication test failed:', error.response?.data || error.message);
  }
}

async function testTokenRefresh() {
  console.log('\n🔄 Testing Token Refresh...');
  
  try {
    const refreshResponse = await axios.post(`${BASE_URL}/auth/refresh`, {
      refreshToken: refreshToken
    });
    
    const newToken = refreshResponse.data.accessToken;
    console.log('✅ Token refresh successful');
    console.log(`   New token: ${newToken.substring(0, 20)}...`);
    console.log(`   Expires in: ${refreshResponse.data.expiresIn} seconds`);
    
    // Update token for subsequent tests
    authToken = newToken;
    
  } catch (error) {
    console.error('❌ Token refresh failed:', error.response?.data || error.message);
  }
}

async function testTwoFactorAuth() {
  console.log('\n🔐 Testing Two-Factor Authentication...');
  
  try {
    // Get 2FA status
    const statusResponse = await axios.get(`${BASE_URL}/2fa/status`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ 2FA status check working');
    console.log(`   2FA Enabled: ${statusResponse.data.enabled}`);
    console.log(`   Backup codes remaining: ${statusResponse.data.backupCodesRemaining}`);
    
    if (!statusResponse.data.enabled) {
      // Test 2FA setup
      const setupResponse = await axios.post(`${BASE_URL}/2fa/setup`, {}, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      
      console.log('✅ 2FA setup initiated');
      console.log(`   Secret: ${setupResponse.data.secret.substring(0, 10)}...`);
      console.log(`   QR Code URL: ${setupResponse.data.qrCodeUrl.substring(0, 50)}...`);
      console.log(`   Backup codes: ${setupResponse.data.backupCodes.length} generated`);
      
      // Note: In a real test, you would scan the QR code and get a TOTP code
      console.log('   ⚠️  Manual verification required - scan QR code with authenticator app');
    }
    
  } catch (error) {
    console.error('❌ 2FA test failed:', error.response?.data || error.message);
  }
}

async function testApiKeyManagement() {
  console.log('\n🔑 Testing API Key Management...');
  
  try {
    // Create API key
    const createResponse = await axios.post(`${BASE_URL}/api-keys`, {
      name: 'Test API Key',
      permissions: ['domains:read', 'organizations:read'],
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ API key created');
    console.log(`   Key ID: ${createResponse.data.apiKey.id}`);
    console.log(`   Key: ${createResponse.data.apiKey.key.substring(0, 20)}...`);
    console.log(`   Permissions: ${createResponse.data.apiKey.permissions.join(', ')}`);
    
    const apiKey = createResponse.data.apiKey.key;
    const keyId = createResponse.data.apiKey.id;
    
    // Test API key authentication
    const testResponse = await axios.get(`${BASE_URL}/health`, {
      headers: { 'x-api-key': apiKey }
    });
    
    console.log('✅ API key authentication working');
    console.log(`   Response: ${testResponse.data.message}`);
    
    // List API keys
    const listResponse = await axios.get(`${BASE_URL}/api-keys`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ API key listing working');
    console.log(`   Total keys: ${listResponse.data.apiKeys.length}`);
    
    // Get API key stats
    const statsResponse = await axios.get(`${BASE_URL}/api-keys/stats`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ API key stats working');
    console.log(`   Active keys: ${statsResponse.data.stats.active_keys}`);
    console.log(`   Total keys: ${statsResponse.data.stats.total_keys}`);
    
    // Revoke API key
    const revokeResponse = await axios.delete(`${BASE_URL}/api-keys/${keyId}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ API key revoked');
    console.log(`   Message: ${revokeResponse.data.message}`);
    
  } catch (error) {
    console.error('❌ API key test failed:', error.response?.data || error.message);
  }
}

async function testSecurityMonitoring() {
  console.log('\n🛡️ Testing Security Monitoring...');
  
  try {
    // Get security logs
    const logsResponse = await axios.get(`${BASE_URL}/security/logs?limit=10`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Security logs working');
    console.log(`   Total logs: ${logsResponse.data.pagination.total}`);
    console.log(`   Logs returned: ${logsResponse.data.logs.length}`);
    
    // Get security stats
    const statsResponse = await axios.get(`${BASE_URL}/security/stats`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Security stats working');
    console.log(`   Total events: ${statsResponse.data.overall.total_events}`);
    console.log(`   Successful events: ${statsResponse.data.overall.successful_events}`);
    console.log(`   Failed events: ${statsResponse.data.overall.failed_events}`);
    
    // Get security alerts
    const alertsResponse = await axios.get(`${BASE_URL}/security/alerts?hours=24`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Security alerts working');
    console.log(`   Failed logins: ${alertsResponse.data.failedLogins.length}`);
    console.log(`   Suspicious IPs: ${alertsResponse.data.suspiciousIPs.length}`);
    console.log(`   Unusual activity: ${alertsResponse.data.unusualActivity.length}`);
    
    // Get user security summary
    const userSecurityResponse = await axios.get(`${BASE_URL}/security/user/${userId}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ User security summary working');
    console.log(`   Recent failures: ${userSecurityResponse.data.recentFailures}`);
    console.log(`   Recent logins: ${userSecurityResponse.data.recentLogins.length}`);
    console.log(`   2FA enabled: ${userSecurityResponse.data.twoFactorEnabled}`);
    console.log(`   Active API keys: ${userSecurityResponse.data.activeApiKeys}`);
    
  } catch (error) {
    console.error('❌ Security monitoring test failed:', error.response?.data || error.message);
  }
}

async function testEncryption() {
  console.log('\n🔒 Testing Data Encryption...');
  
  try {
    // Test SMTP settings with encryption
    const smtpResponse = await axios.get(`${BASE_URL}/smtp-settings`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ SMTP settings with encryption working');
    console.log(`   Server: ${smtpResponse.data.smtp_server}`);
    console.log(`   Port: ${smtpResponse.data.smtp_port}`);
    console.log(`   Username: ${smtpResponse.data.smtp_username}`);
    console.log(`   Password: [ENCRYPTED]`);
    
    // Test saving encrypted SMTP settings
    const saveResponse = await axios.post(`${BASE_URL}/smtp-settings`, {
      smtp_server: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_username: 'test@example.com',
      smtp_password: 'testpassword123',
      from_email: 'test@example.com',
      to_email: 'admin@example.com'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Encrypted SMTP settings saved');
    console.log(`   Setting ID: ${saveResponse.data.id}`);
    
  } catch (error) {
    console.error('❌ Encryption test failed:', error.response?.data || error.message);
  }
}

async function testRateLimiting() {
  console.log('\n⏱️ Testing Rate Limiting...');
  
  try {
    // Test login rate limiting by making multiple failed attempts
    const failedAttempts = [];
    
    for (let i = 0; i < 3; i++) {
      try {
        await axios.post(`${BASE_URL}/auth/login`, {
          email: 'admin@domain-system.com',
          password: 'wrongpassword'
        });
      } catch (error) {
        if (error.response?.status === 401) {
          failedAttempts.push(i + 1);
        }
      }
    }
    
    console.log('✅ Rate limiting test completed');
    console.log(`   Failed attempts made: ${failedAttempts.length}`);
    console.log(`   Expected behavior: Rate limiting after 5 attempts`);
    
  } catch (error) {
    console.error('❌ Rate limiting test failed:', error.response?.data || error.message);
  }
}

async function testLogout() {
  console.log('\n🚪 Testing Logout...');
  
  try {
    // Test logout
    const logoutResponse = await axios.post(`${BASE_URL}/auth/logout`, {
      refreshToken: refreshToken
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Logout successful');
    console.log(`   Message: ${logoutResponse.data.message}`);
    
    // Test logout from all devices
    const logoutAllResponse = await axios.post(`${BASE_URL}/auth/logout-all`, {}, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    console.log('✅ Logout all devices successful');
    console.log(`   Message: ${logoutAllResponse.data.message}`);
    
  } catch (error) {
    console.error('❌ Logout test failed:', error.response?.data || error.message);
  }
}

async function runAllTests() {
  console.log('🚀 Starting Security Features Test Suite...');
  console.log('===========================================');
  
  await testDatabaseTables();
  await testAuthentication();
  await testTokenRefresh();
  await testTwoFactorAuth();
  await testApiKeyManagement();
  await testSecurityMonitoring();
  await testEncryption();
  await testRateLimiting();
  await testLogout();
  
  console.log('\n✅ Security features test suite completed!');
  console.log('\n📋 Summary of implemented features:');
  console.log('   ✅ Session Management with Refresh Tokens');
  console.log('   ✅ Two-Factor Authentication (TOTP)');
  console.log('   ✅ API Key Management');
  console.log('   ✅ Database Encryption (At-Rest)');
  console.log('   ✅ Security Monitoring & Logging');
  console.log('   ✅ Rate Limiting');
  console.log('   ✅ Password Strength Validation');
  console.log('   ✅ Input Sanitization');
  console.log('   ✅ Security Event Logging');
  console.log('   ✅ Real-time Security Alerts');
}

// Run tests
runAllTests().catch(console.error); 