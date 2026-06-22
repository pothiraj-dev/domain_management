const { pool } = require('./config/database');

async function initializeSmtpTable() {
  try {
    console.log('Initializing SMTP settings table...');
    
    // Create SMTP settings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS smtp_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        smtp_server VARCHAR(255) NOT NULL,
        smtp_port INT NOT NULL,
        smtp_username VARCHAR(255) NOT NULL,
        smtp_password VARCHAR(255) NOT NULL,
        from_email VARCHAR(255) NOT NULL,
        to_email VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('SMTP settings table created/verified');
    
    // Check if there are any existing settings
    const [existingSettings] = await pool.query('SELECT COUNT(*) as count FROM smtp_settings WHERE is_active = TRUE');
    
    if (existingSettings[0].count === 0) {
      // Insert default SMTP settings (you can update these with your actual values)
      await pool.query(`
        INSERT INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) 
        VALUES ('smtp.gmail.com', 587, 'your-email@gmail.com', 'your-app-password', 'your-email@gmail.com', 'admin@yourdomain.com')
      `);
      console.log('Default SMTP settings inserted');
    } else {
      console.log('SMTP settings already exist, skipping default insertion');
    }
    
    console.log('SMTP table initialization completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('SMTP table initialization failed:', error);
    process.exit(1);
  }
}

initializeSmtpTable(); 