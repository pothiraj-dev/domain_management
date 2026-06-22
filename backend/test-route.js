console.log('Testing route import...');

try {
  const route = require('./routes/activityLogs');
  console.log('Route imported successfully');
  console.log('Route type:', typeof route);
} catch (error) {
  console.error('Error importing route:', error.message);
} 