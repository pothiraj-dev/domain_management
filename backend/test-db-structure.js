const { pool } = require('./config/database');

async function testDatabase() {
  try {
    console.log('Testing database connection...');
    
    // Test connection
    const [result] = await pool.query('SELECT 1 as test');
    console.log('Database connection successful:', result);
    
    // Check domains table structure
    console.log('\nChecking domains table structure...');
    const [columns] = await pool.query('DESCRIBE domains');
    console.log('Domains table columns:');
    columns.forEach(col => {
      console.log(`  ${col.Field} - ${col.Type} - ${col.Null} - ${col.Default}`);
    });
    
    // Check if table has any data
    const [count] = await pool.query('SELECT COUNT(*) as count FROM domains');
    console.log('\nCurrent domains count:', count[0].count);
    
    // Test a simple insert
    console.log('\nTesting insert...');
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
    
    const [insertResult] = await pool.query(
      'INSERT INTO domains (domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [testData.domain_name, testData.purchase_date, testData.expiry_date, testData.registrar_id, testData.order_id, testData.invoice_number, testData.auto_renew, testData.status, testData.notes, testData.organization_id]
    );
    
    console.log('Insert successful, ID:', insertResult.insertId);
    
    // Clean up
    await pool.query('DELETE FROM domains WHERE id = ?', [insertResult.insertId]);
    console.log('Test data cleaned up');
    
  } catch (error) {
    console.error('Database test failed:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('Error sql:', error.sql);
  } finally {
    await pool.end();
  }
}

testDatabase(); 