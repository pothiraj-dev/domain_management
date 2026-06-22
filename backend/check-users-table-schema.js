const mysql = require('mysql2/promise');

async function checkUsersTableSchema() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🔍 CHECKING USERS TABLE SCHEMA');
    console.log('==============================\n');

    // Check users table structure
    console.log('1. USERS TABLE COLUMNS:');
    const [columns] = await connection.execute('DESCRIBE users');
    console.log('Columns:', columns.map(c => c.Field));
    console.log('');

    // Check if role_id column exists
    const hasRoleId = columns.some(c => c.Field === 'role_id');
    console.log('Has role_id column:', hasRoleId);

    // Check if role column exists
    const hasRole = columns.some(c => c.Field === 'role');
    console.log('Has role column:', hasRole);

    // Check current users data
    console.log('\n2. CURRENT USERS DATA:');
    const [users] = await connection.execute('SELECT * FROM users LIMIT 5');
    console.log('Users:', users);

    // Check roles table
    console.log('\n3. ROLES TABLE:');
    const [roles] = await connection.execute('SELECT * FROM roles');
    console.log('Roles:', roles);

    console.log('\n4. RECOMMENDED FIX:');
    if (!hasRoleId && hasRole) {
      console.log('✅ Users table has "role" column (string) - this is correct');
      console.log('❌ Code is trying to use "role_id" column (integer) - this needs to be fixed');
      console.log('\nThe issue is in the SQL queries in routes/users.js');
      console.log('They should use "role" column instead of joining with "role_id"');
    } else if (hasRoleId && !hasRole) {
      console.log('✅ Users table has "role_id" column (integer) - this is correct');
      console.log('❌ But the data might not be properly linked');
    } else {
      console.log('❌ Neither "role" nor "role_id" column found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

checkUsersTableSchema(); 