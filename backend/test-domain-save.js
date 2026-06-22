const { pool } = require('./config/database');

async function testDomainSave() {
  try {
    console.log('=== TESTING DOMAIN SAVE ===');
    
    // Check table structure
    const [columns] = await pool.query('DESCRIBE domains');
    console.log('\nDomains table columns:');
    columns.forEach(col => {
      console.log(`  ${col.Field} - ${col.Type} - ${col.Null}`);
    });
    
    // Test data that matches what the frontend sends
    const testData = {
      domain_name: 'test-domain.com',
      purchase_date: '2024-01-01',
      expiry_date: '2025-01-01',
      registrar_id: null,
      order_id: null,
      invoice_number: null,
      auto_renew: false,
      status: 'active',
      notes: null,
      organization_id: null
    };
    
    console.log('\nTest data:', testData);
    
    // Test insert
    console.log('\nTesting insert...');
    const [result] = await pool.query(
      'INSERT INTO domains (domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [testData.domain_name, testData.purchase_date, testData.expiry_date, testData.registrar_id, testData.order_id, testData.invoice_number, testData.auto_renew, testData.status, testData.notes, testData.organization_id]
    );
    
    console.log('Insert successful! ID:', result.insertId);
    
    // Verify the inserted data
    const [inserted] = await pool.query('SELECT * FROM domains WHERE id = ?', [result.insertId]);
    console.log('\nInserted domain:', inserted[0]);
    
    // Clean up
    await pool.query('DELETE FROM domains WHERE id = ?', [result.insertId]);
    console.log('\nTest data cleaned up');
    
    console.log('\n=== DOMAIN SAVE TEST PASSED ===');
    
  } catch (error) {
    console.error('\n=== DOMAIN SAVE TEST FAILED ===');
    console.error('Error:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('Error sql:', error.sql);
  } finally {
    await pool.end();
  }
}

testDomainSave(); 