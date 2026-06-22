const mysql = require('mysql2/promise');

async function addInvoiceColumn() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🔧 Adding invoice_number column to domains table...');
    
    await connection.execute(`
      ALTER TABLE domains 
      ADD COLUMN invoice_number VARCHAR(255) NULL
    `);
    
    console.log('✅ invoice_number column added successfully!');
    
    // Verify the column was added
    const [columns] = await connection.execute('DESCRIBE domains');
    const hasInvoiceColumn = columns.some(col => col.Field === 'invoice_number');
    
    if (hasInvoiceColumn) {
      console.log('✅ Column verified - domains table is now ready!');
    } else {
      console.log('❌ Column not found - something went wrong');
    }
    
  } catch (error) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('✅ invoice_number column already exists');
    } else {
      console.error('❌ Error adding column:', error.message);
    }
  } finally {
    await connection.end();
  }
}

addInvoiceColumn(); 