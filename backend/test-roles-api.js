const axios = require('axios');
const http = require('http');

const API_BASE = 'http://localhost:5000/api';

async function testRolesAPI() {
  try {
    console.log('🧪 Testing Roles API...');
    
    // Test health endpoint first
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get(`${API_BASE}/health`);
    console.log('✅ Health check passed:', healthResponse.data.message);
    
    // Test roles endpoint without auth (should fail)
    console.log('\n2. Testing roles endpoint without authentication...');
    try {
      await axios.get(`${API_BASE}/roles`);
      console.log('❌ Roles endpoint should require authentication');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Roles endpoint correctly requires authentication');
      } else {
        console.log('⚠️ Unexpected error:', error.response?.status, error.response?.data);
      }
    }
    
    // Test login to get token
    console.log('\n3. Testing login to get authentication token...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    if (loginResponse.data.token) {
      console.log('✅ Login successful, got token');
      const token = loginResponse.data.token;
      
      // Test roles endpoint with auth
      console.log('\n4. Testing roles endpoint with authentication...');
      const rolesResponse = await axios.get(`${API_BASE}/roles`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✅ Roles endpoint working, found', rolesResponse.data.length, 'roles:');
      rolesResponse.data.forEach(role => {
        console.log(`   - ${role.name}: ${role.description}`);
      });
      
    } else {
      console.log('❌ Login failed - no token received');
    }
    
    console.log('\n🎉 All tests completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Check if server is running
async function checkServer() {
  try {
    await axios.get(`${API_BASE}/health`);
    return true;
  } catch (error) {
    return false;
  }
}

async function main() {
  console.log('🔍 Checking if server is running...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   cd backend && node start-server.js');
    return;
  }
  
  await testRolesAPI();
}

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/roles',
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  console.log(`Headers: ${JSON.stringify(res.headers)}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response body:');
    try {
      const jsonData = JSON.parse(data);
      console.log(JSON.stringify(jsonData, null, 2));
    } catch (e) {
      console.log('Raw response:', data);
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

req.end();

main();

// First login to get token
function login() {
  return new Promise((resolve, reject) => {
    const loginData = JSON.stringify({
      email: 'admin@domain-system.com',
      password: 'admin123'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(loginData)
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log('Login response status:', res.statusCode);
          console.log('Login response:', response);
          if (response.token) {
            console.log('✅ Login successful, got token');
            resolve(response.token);
          } else {
            console.log('❌ Login failed');
            reject(new Error('Login failed'));
          }
        } catch (e) {
          console.log('❌ Invalid login response:', data);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      console.error('❌ Login request error:', e.message);
      reject(e);
    });

    req.write(loginData);
    req.end();
  });
}

// Test roles endpoint with token
function testRolesWithAuth(token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/roles',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    };

    const req = http.request(options, (res) => {
      console.log(`\nRoles API Status: ${res.statusCode}`);
      console.log('Roles API Headers:', res.headers);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          console.log('✅ Roles API Response:');
          console.log(JSON.stringify(jsonData, null, 2));
          resolve(jsonData);
        } catch (e) {
          console.log('❌ Invalid roles response:', data);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      console.error('❌ Roles request error:', e.message);
      reject(e);
    });

    req.end();
  });
}

// Run the test
async function runTest() {
  try {
    console.log('🔐 Testing Roles Management API...');
    const token = await login();
    await testRolesWithAuth(token);
    console.log('\n✅ Test completed successfully!');
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  }
}

runTest(); 