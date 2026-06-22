const { pool } = require('./config/database');

async function debugSmtpSave() {
  try {
    console.log('🔍 Debugging SMTP save functionality...\n');
    
    // Test 1: Check current table structure
    console.log('1. Checking table structure...');
    const [columns] = await pool.query('DESCRIBE smtp_settings');
    console.log('Table columns:');
    columns.forEach(col => {
      console.log(`   ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });
    
    // Test 2: Check current data
    console.log('\n2. Checking current data...');
    const [currentData] = await pool.query('SELECT * FROM smtp_settings ORDER BY id DESC');
    console.log(`Found ${currentData.length} records:`);
    currentData.forEach((record, index) => {
      console.log(`   Record ${index + 1}: ID=${record.id}, Server=${record.smtp_server}, Active=${record.is_active}`);
    });
    
    // Test 3: Simulate save operation
    console.log('\n3. Testing save operation...');
    
    // First, deactivate all existing settings
    await pool.query('UPDATE smtp_settings SET is_active = FALSE');
    console.log('   ✅ Deactivated existing settings');
    
    // Insert new test settings
    const testData = {
      smtp_server: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_username: 'test@gmail.com',
      smtp_password: 'test-password',
      from_email: 'test@gmail.com',
      to_email: 'admin@test.com'
    };
    
    const [insertResult] = await pool.query(
      'INSERT INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) VALUES (?, ?, ?, ?, ?, ?)',
      [testData.smtp_server, testData.smtp_port, testData.smtp_username, testData.smtp_password, testData.from_email, testData.to_email]
    );
    
    console.log(`   ✅ Inserted new record with ID: ${insertResult.insertId}`);
    
    // Test 4: Verify the save
    console.log('\n4. Verifying save...');
    const [newData] = await pool.query('SELECT * FROM smtp_settings WHERE id = ?', [insertResult.insertId]);
    if (newData.length > 0) {
      console.log('   ✅ New record found:');
      console.log(`      Server: ${newData[0].smtp_server}`);
      console.log(`      Port: ${newData[0].smtp_port}`);
      console.log(`      Username: ${newData[0].smtp_username}`);
      console.log(`      From Email: ${newData[0].from_email}`);
      console.log(`      To Email: ${newData[0].to_email}`);
      console.log(`      Active: ${newData[0].is_active}`);
    } else {
      console.log('   ❌ New record not found');
    }
    
    // Test 5: Check active settings
    console.log('\n5. Checking active settings...');
    const [activeSettings] = await pool.query('SELECT * FROM smtp_settings WHERE is_active = TRUE');
    console.log(`Found ${activeSettings.length} active settings`);
    
    // Test 6: Test the controller function directly
    console.log('\n6. Testing controller function...');
    const { saveSmtpSettings } = require('./controllers/smtpController');
    
    // Mock request and response objects
    const mockReq = {
      body: {
        smtp_server: 'smtp.outlook.com',
        smtp_port: 587,
        smtp_username: 'controller-test@outlook.com',
        smtp_password: 'controller-password',
        from_email: 'controller-test@outlook.com',
        to_email: 'admin@controller.com'
      }
    };
    
    const mockRes = {
      json: (data) => {
        console.log('   ✅ Controller response:', data);
      },
      status: (code) => {
        console.log(`   📊 Status code: ${code}`);
        return mockRes;
      }
    };
    
    try {
      await saveSmtpSettings(mockReq, mockRes);
    } catch (error) {
      console.log('   ❌ Controller error:', error.message);
    }
    
    console.log('\n🎉 Debug completed!');
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  } finally {
    process.exit(0);
  }
}

debugSmtpSave(); 