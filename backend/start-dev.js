const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting backend server in development mode...');
console.log('📝 Rate limiting is DISABLED for development');
console.log('🔄 Server will auto-restart on crashes');
console.log('');

// Check if nodemon is available
const nodemonPath = path.join(__dirname, 'node_modules', '.bin', 'nodemon');
const isWindows = process.platform === 'win32';
const nodemonCmd = isWindows ? 'nodemon.cmd' : 'nodemon';

const server = spawn(nodemonCmd, ['server.js'], {
  stdio: 'inherit',
  shell: true,
  cwd: __dirname
});

server.on('error', (error) => {
  console.error('❌ Failed to start server:', error.message);
  console.log('');
  console.log('💡 Try running: npm install -g nodemon');
  console.log('   Or use: node server.js');
  process.exit(1);
});

server.on('close', (code) => {
  console.log('');
  console.log(`🔚 Server process exited with code ${code}`);
  if (code !== 0) {
    console.log('⚠️  Server crashed or was terminated');
  }
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('');
  console.log('🛑 Shutting down server...');
  server.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('');
  console.log('🛑 Shutting down server...');
  server.kill('SIGTERM');
  process.exit(0);
}); 