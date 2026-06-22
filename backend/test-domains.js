const { pool } = require('./config/database');

const testDomains = async () => {
  try {
    console.log('Testing domains table...');
    
    // Check table structure
    const [columns] = await pool.query('DESCRIBE domains');
    console.log('Domains table columns:');
    columns.forEach(col => {
      console.log(`${col.Field} - ${col.Type} - ${col.Null} - ${col.Default}`);
    });
    
    // Test a simple insert
    console.log('\nTesting insert...');
    const testData = {
      domain_name: 'test.com',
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
    
    const [result] = await pool.query(
      'INSERT INTO domains (domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [testData.domain_name, testData.purchase_date, testData.expiry_date, testData.registrar_id, testData.order_id, testData.invoice_number, testData.auto_renew, testData.status, testData.notes, testData.organization_id]
    );
    
    console.log('Insert successful, ID:', result.insertId);
    
    // Clean up test data
    await pool.query('DELETE FROM domains WHERE id = ?', [result.insertId]);
    console.log('Test data cleaned up');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    pool.end();
  }
};

testDomains(); 