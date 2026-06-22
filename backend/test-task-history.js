const { pool } = require('./config/database');

async function testTaskHistory() {
  try {
    console.log('Testing task history functionality...\n');

    // Check if tasks exist
    const [tasks] = await pool.query('SELECT id, title FROM tasks LIMIT 5');
    console.log('Tasks in database:', tasks);

    // Check if activity_logs exist for tasks
    const [activityLogs] = await pool.query(`
      SELECT * FROM activity_logs 
      WHERE entity_type = 'task' 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    console.log('\nActivity logs for tasks:', activityLogs);

    // Test the history query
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
    }

    // Check table structure
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'activity_logs'
    `);
    console.log('\nActivity_logs table structure:', columns);

  } catch (error) {
    console.error('Error testing task history:', error);
  } finally {
    await pool.end();
  }
}

testTaskHistory(); 