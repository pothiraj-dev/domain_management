const { pool } = require('./config/database');

async function testTaskHistory() {
  try {
    console.log('Testing task history functionality...\n');

    // Check if tasks exist
    const [tasks] = await pool.query('SELECT id, title FROM tasks LIMIT 3');
    console.log('Tasks in database:', tasks);

    // Check if activity_logs exist for tasks
    const [activityLogs] = await pool.query(`
      SELECT entity_id, action, user_name, details, created_at
      FROM activity_logs 
      WHERE entity_type = 'task' 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    console.log('\nActivity logs for tasks:', activityLogs);

    // Test the history query for a specific task
    if (tasks.length > 0) {
      const taskId = tasks[0].id;
      console.log(`\nTesting history for task ID: ${taskId}`);
      
      const [history] = await pool.query(`
        SELECT h.*, u.name as user_name
        FROM activity_logs h
        LEFT JOIN users u ON h.user_id = u.id
        WHERE h.entity_type = 'task' AND h.entity_id = ?
        ORDER BY h.created_at DESC
      `, [taskId]);
      
      console.log('History result:', history);
      
      if (history.length > 0) {
        console.log('\nFirst history entry details:');
        console.log('Action:', history[0].action);
        console.log('User:', history[0].user_name);
        console.log('Details:', history[0].details);
        console.log('Timestamp:', history[0].created_at);
      }
    }

  } catch (error) {
    console.error('Error testing task history:', error);
  } finally {
    await pool.end();
  }
}

testTaskHistory(); 