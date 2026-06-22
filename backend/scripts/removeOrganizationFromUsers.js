const { pool } = require('../config/database');

async function removeOrganizationFromUsers() {
  const connection = await pool.getConnection();
  try {
    console.log('Starting migration: Removing organization_id from users table...');

    // Check if organization_id column exists
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'organization_id'
    `);

    if (columns.length > 0) {
      // Remove foreign key constraint if it exists
      try {
        await connection.query(`
          ALTER TABLE users 
          DROP FOREIGN KEY users_ibfk_1
        `);
        console.log('Removed foreign key constraint');
      } catch (error) {
        console.log('No foreign key constraint found or already removed');
      }

      // Remove organization_id column
      await connection.query(`
        ALTER TABLE users 
        DROP COLUMN organization_id
      `);
      console.log('Removed organization_id column');
    } else {
      console.log('organization_id column does not exist');
    }

    console.log('Migration completed successfully');
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    connection.release();
  }
}

// Run the migration
removeOrganizationFromUsers()
  .then(() => {
    console.log('Migration script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration script failed:', error);
    process.exit(1);
  }); 