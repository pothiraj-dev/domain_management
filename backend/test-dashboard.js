const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testDashboard() {
  try {
    console.log('🧪 Testing Dashboard API...\n');

    // First, login to get a token
    console.log('1. Logging in...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });

    console.log('✅ Login successful');
    console.log('   Response status:', loginResponse.status);
    console.log('   Response data:', JSON.stringify(loginResponse.data, null, 2));

    const token = loginResponse.data.token;
    console.log(`   Token: ${token ? 'Received' : 'Not received'}`);

    if (!token) {
      console.log('❌ No token received, cannot test dashboard');
      return;
    }

    // Set up axios with authentication
    const authAxios = axios.create({
      baseURL: BASE_URL,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    // Test dashboard stats endpoint
    console.log('\n2. Testing dashboard stats...');
    try {
      const statsResponse = await authAxios.get('/dashboard/stats');
      console.log('✅ Dashboard stats successful');
      console.log('   Response status:', statsResponse.status);
      console.log('   Data received:', Object.keys(statsResponse.data));
    } catch (error) {
      console.log('❌ Dashboard stats failed');
      console.log('   Status:', error.response?.status);
      console.log('   Message:', error.response?.data?.message || error.message);
    }

    // Test time logs chart endpoint
    console.log('\n3. Testing time logs chart...');
    try {
      const timeLogResponse = await authAxios.get('/dashboard/time-logs/chart');
      console.log('✅ Time logs chart successful');
      console.log('   Response status:', timeLogResponse.status);
      console.log('   Data received:', Object.keys(timeLogResponse.data));
    } catch (error) {
      console.log('❌ Time logs chart failed');
      console.log('   Status:', error.response?.status);
      console.log('   Message:', error.response?.data?.message || error.message);
    }

    // Test recent activities endpoint
    console.log('\n4. Testing recent activities...');
    try {
      const activitiesResponse = await authAxios.get('/dashboard/recent-activities');
      console.log('✅ Recent activities successful');
      console.log('   Response status:', activitiesResponse.status);
      console.log('   Data received:', Object.keys(activitiesResponse.data));
    } catch (error) {
      console.log('❌ Recent activities failed');
      console.log('   Status:', error.response?.status);
      console.log('   Message:', error.response?.data?.message || error.message);
    }

  } catch (error) {
    console.error('🚨 Test failed:', error.message);
    if (error.response) {
      console.log('   Response status:', error.response.status);
      console.log('   Response data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testDashboard(); 