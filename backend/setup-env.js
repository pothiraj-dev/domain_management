const fs = require('fs');
const path = require('path');

// Environment variables content
const envContent = `# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=domain_management

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_change_this_in_production

# Server Configuration
PORT=5000
NODE_ENV=development

# SMTP Configuration (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
`;

// Create .env file
const envPath = path.join(__dirname, '.env');

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
  console.log('📁 Location:', envPath);
  console.log('');
  console.log('⚠️  IMPORTANT: Please update the following values in .env:');
  console.log('   - DB_PASSWORD: Your MySQL password');
  console.log('   - JWT_SECRET: Change to a secure random string');
  console.log('   - SMTP settings: If you want email functionality');
  console.log('');
  console.log('🚀 You can now start the server with: node start-server.js');
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
} 