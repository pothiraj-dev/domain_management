try {
  console.log('Testing activity log controller import...');
  
  const controller = require('./controllers/activityLogController');
  console.log('✅ Controller imported successfully');
  console.log('Available functions:', Object.keys(controller));
  
  // Check if functions are actually functions
  console.log('getActivityLogs is function:', typeof controller.getActivityLogs === 'function');
  console.log('getEntityActivityLogs is function:', typeof controller.getEntityActivityLogs === 'function');
  console.log('getActivityLogStats is function:', typeof controller.getActivityLogStats === 'function');
  
} catch (error) {
  console.error('❌ Error importing controller:', error.message);
  console.error('Stack trace:', error.stack);
} 