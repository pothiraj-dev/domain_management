const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testDomainAPI() {
  try {
    console.log('=== TESTING DOMAIN API ===');
    
    // Test data
    const testDomain = {
      domain_name: 'test-domain-api.com',
      purchase_date: '2024-01-01',
      expiry_date: '2025-01-01',
      registrar_id: null,
      order_id: 'TEST-ORDER-123',
      invoice_number: null,
      auto_renew: false,
      status: 'active',
      notes: 'Test domain from API',
      organization_id: 1
    };
    
    console.log('Test domain data:', testDomain);
    
    // Test POST /domains
    console.log('\nTesting POST /domains...');
    const createResponse = await axios.post(`${API_BASE}/domains`, testDomain, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE' // You'll need to get a real token
      }
    });
    
    console.log('Create response:', createResponse.data);
    
    const domainId = createResponse.data.id;
    
    // Test GET /domains
    console.log('\nTesting GET /domains...');
    const getResponse = await axios.get(`${API_BASE}/domains`);
    console.log('Get all domains response length:', getResponse.data.length);
    
    // Test GET /domains/:id
    console.log('\nTesting GET /domains/:id...');
    const getByIdResponse = await axios.get(`${API_BASE}/domains/${domainId}`);
    console.log('Get by ID response:', getByIdResponse.data);
    
    // Test PUT /domains/:id
    console.log('\nTesting PUT /domains/:id...');
    const updateData = { ...testDomain, notes: 'Updated test domain' };
    const updateResponse = await axios.put(`${API_BASE}/domains/${domainId}`, updateData, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'
      }
    });
    console.log('Update response:', updateResponse.data);
    
    // Test DELETE /domains/:id
    console.log('\nTesting DELETE /domains/:id...');
    const deleteResponse = await axios.delete(`${API_BASE}/domains/${domainId}`, {
      headers: {
        'Authorization': 'Bearer YOUR_TOKEN_HERE'
      }
    });
    console.log('Delete response:', deleteResponse.data);
    
    console.log('\n=== DOMAIN API TEST COMPLETED ===');
    
  } catch (error) {
    console.error('\n=== DOMAIN API TEST FAILED ===');
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Note: This test requires authentication
console.log('Note: This test requires a valid authentication token.');
console.log('Please update the Authorization header with a real token.');
console.log('You can get a token by logging in through the frontend.');

// Uncomment the line below to run the test
// testDomainAPI(); 