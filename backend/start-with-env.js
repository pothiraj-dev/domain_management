// Set environment variables
process.env.JWT_SECRET = 'your-super-secret-jwt-key-change-this-in-production';
process.env.ENCRYPTION_KEY = 'your-32-character-encryption-key-here';
process.env.DB_HOST = 'localhost';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = '';
process.env.DB_NAME = 'domain_management';
process.env.DB_PORT = '3306';
process.env.PORT = '5000';
process.env.NODE_ENV = 'development';

console.log('🚀 Starting server with environment variables...');
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Set' : 'Not set');
console.log('ENCRYPTION_KEY:', process.env.ENCRYPTION_KEY ? 'Set' : 'Not set');

// Start the server
require('./app.js'); 