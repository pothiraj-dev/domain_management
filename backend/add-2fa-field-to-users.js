const { pool } = require('./config/database');

async function addTwoFactorFieldToUsers() {
  try {
    console.log('Adding two_factor_enabled field to users table...');
    
    // Check if the column already exists
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'two_factor_enabled'
    `);
    
    if (columns.length === 0) {
      // Add the column
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN two_factor_enabled BOOLEAN DEFAULT FALSE
      `);
      console.log('✅ Added two_factor_enabled field to users table');
    } else {
      console.log('✅ two_factor_enabled field already exists in users table');
    }
    
    // Update existing users to have two_factor_enabled = false
    await pool.query(`
      UPDATE users 
      SET two_factor_enabled = FALSE 
      WHERE two_factor_enabled IS NULL
    `);
    console.log('✅ Updated existing users with default two_factor_enabled value');
    
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await pool.end();
  }
}

addTwoFactorFieldToUsers(); 