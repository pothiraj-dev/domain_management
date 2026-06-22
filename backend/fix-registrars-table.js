const { pool } = require('./config/database');

const fixRegistrarsTable = async () => {
  try {
    console.log('Checking registrars table structure...');
    
    // Check if status column exists
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'registrars' 
      AND COLUMN_NAME = 'status'
    `);
    
    if (columns.length === 0) {
      console.log('Status column missing. Adding it now...');
      await pool.query(`
        ALTER TABLE registrars 
        ADD COLUMN status VARCHAR(50) NOT NULL DEFAULT 'active'
      `);
      console.log('Status column added successfully!');
    } else {
      console.log('Status column already exists.');
    }
    
    // Check if updated_at column exists
    const [updatedAtColumns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'registrars' 
      AND COLUMN_NAME = 'updated_at'
    `);
    
    if (updatedAtColumns.length === 0) {
      console.log('Updated_at column missing. Adding it now...');
      await pool.query(`
        ALTER TABLE registrars 
        ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      `);
      console.log('Updated_at column added successfully!');
    } else {
      console.log('Updated_at column already exists.');
    }
    
    console.log('Registrars table structure check completed.');
  } catch (error) {
    console.error('Error fixing registrars table:', error);
  } finally {
    pool.end();
  }
};

fixRegistrarsTable(); 