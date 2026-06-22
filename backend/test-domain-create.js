const { pool } = require('./config/database');

async function testDomainCreation() {
  try {
    console.log('=== TESTING DOMAIN CREATION ===');
    
    // Test data
    const testData = {
      domain_name: 'test-domain-direct.com',
      purchase_date: '2024-01-01',
      expiry_date: '2025-01-01',
      registrar_id: 2,
      order_id: 'TEST-123',
      invoice_number: 'INV-123',
      auto_renew: false,
      status: 'active',
      notes: 'Test domain created directly',
      organization_id: 1
    };
    
    console.log('Test data:', testData);
    
    // Test the exact query that the controller uses
    console.log('\nExecuting INSERT query...');
    const [result] = await pool.query(
      'INSERT INTO domains (domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [testData.domain_name, testData.purchase_date, testData.expiry_date, testData.registrar_id, testData.order_id, testData.invoice_number, testData.auto_renew, testData.status, testData.notes, testData.organization_id]
    );
    
    console.log('Insert successful! ID:', result.insertId);
    
    // Test fetching the created domain
    const [newDomain] = await pool.query('SELECT * FROM domains WHERE id = ?', [result.insertId]);
    console.log('Created domain:', newDomain[0]);
    
    // Clean up
    await pool.query('DELETE FROM domains WHERE id = ?', [result.insertId]);
    console.log('Test domain cleaned up');
    
    console.log('\n=== DOMAIN CREATION TEST PASSED ===');
    
  } catch (error) {
    console.error('\n=== DOMAIN CREATION TEST FAILED ===');
    console.error('Error:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('Error sql:', error.sql);
  } finally {
    await pool.end();
  }
}

testDomainCreation(); 