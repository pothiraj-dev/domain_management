const { pool } = require('./config/database');

async function fixDomainsTable() {
  try {
    console.log('🔧 Fixing domains table...');
    
    // Check if invoice_number column exists
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'domains' 
      AND COLUMN_NAME = 'invoice_number'
    `);
    
    if (columns.length === 0) {
      console.log('📝 Adding invoice_number column to domains table...');
      await pool.query(`
        ALTER TABLE domains 
        ADD COLUMN invoice_number VARCHAR(255) NULL
      `);
      console.log('✅ invoice_number column added successfully');
    } else {
      console.log('✅ invoice_number column already exists');
    }
    
    // Check if order_id column exists
    const [orderColumns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'domains' 
      AND COLUMN_NAME = 'order_id'
    `);
    
    if (orderColumns.length === 0) {
      console.log('📝 Adding order_id column to domains table...');
      await pool.query(`
        ALTER TABLE domains 
        ADD COLUMN order_id VARCHAR(255) NULL
      `);
      console.log('✅ order_id column added successfully');
    } else {
      console.log('✅ order_id column already exists');
    }
    
    console.log('🎉 Domains table fixed successfully!');
    
  } catch (error) {
    console.error('❌ Error fixing domains table:', error);
  } finally {
    await pool.end();
  }
}

fixDomainsTable(); 