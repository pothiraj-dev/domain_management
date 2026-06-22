const axios = require('axios');

async function testTaskHistoryAPI() {
  try {
    console.log('Testing task history API...\n');

    // First, let's login to get a token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });

    const token = loginResponse.data.token;
    console.log('Login successful, token received');

    // Get tasks first
    const tasksResponse = await axios.get('http://localhost:5000/api/tasks', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Tasks found:', tasksResponse.data.length);
    
    if (tasksResponse.data.length > 0) {
      const taskId = tasksResponse.data[0].id;
      console.log(`Testing history for task ID: ${taskId}`);

      // Test the history endpoint
      const historyResponse = await axios.get(`http://localhost:5000/api/tasks/${taskId}/history`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('History API response:', historyResponse.data);
      console.log('History entries found:', historyResponse.data.length);
      
      if (historyResponse.data.length > 0) {
        console.log('\nFirst history entry:');
        console.log('Action:', historyResponse.data[0].action);
        console.log('User:', historyResponse.data[0].user_name);
        console.log('Details:', historyResponse.data[0].details);
        console.log('Timestamp:', historyResponse.data[0].created_at);
      }
    }

  } catch (error) {
    console.error('Error testing API:', error.response?.data || error.message);
  }
}

testTaskHistoryAPI(); 