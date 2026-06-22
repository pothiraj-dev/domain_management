const { pool } = require('../config/database');

// Get all time logs
const getAllTimeLogs = async (req, res) => {
  try {
    console.log('Fetching all time logs...');
    
    const [result] = await pool.query(
      `SELECT tl.*, t.title as task_title, u.name as user_name
       FROM time_logs tl
       LEFT JOIN tasks t ON tl.task_id = t.id
       LEFT JOIN users u ON tl.user_id = u.id
       ORDER BY tl.date DESC, tl.created_at DESC`
    );

    console.log('Database query result:', result);

    // Format the response data
    const timeLogs = result.map(log => ({
      id: log.id,
      task_id: log.task_id,
      task: {
        id: log.task_id,
        title: log.task_title
      },
      user: {
        id: log.user_id,
        name: log.user_name
      },
      hours: parseFloat(log.hours),
      description: log.description || '',
      date: log.date,
      created_at: log.created_at,
      updated_at: log.updated_at
    }));

    console.log('Formatted time logs:', timeLogs);

    res.json(timeLogs);
  } catch (error) {
    console.error('Error in getAllTimeLogs:', error);
    res.status(500).json({ 
      error: true,
      message: 'Error fetching time logs',
      details: error.message 
    });
  }
};

// Create a new time log
const createTimeLog = async (req, res) => {
  try {
    console.log('Creating new time log with data:', req.body);
    console.log('User object:', req.user);
    
    const { task_id, hours, description, date } = req.body;
    // For now, use a default user ID if req.user is not available
    const user_id = req.user?.id || 1; // Default to user ID 1 for testing

    console.log('Using user_id:', user_id);

    // Validate required fields
    if (!task_id || !hours) {
      return res.status(400).json({
        error: true,
        message: 'Task ID and hours are required'
      });
    }

    // Validate hours is a positive number
    const hoursNum = parseFloat(hours);
    if (isNaN(hoursNum) || hoursNum <= 0) {
      return res.status(400).json({
        error: true,
        message: 'Hours must be a positive number'
      });
    }

    // Check if task exists
    const [taskCheck] = await pool.query(
      'SELECT id FROM tasks WHERE id = ?', 
      [task_id]
    );
    
    if (taskCheck.length === 0) {
      return res.status(400).json({
        error: true,
        message: 'Invalid task ID'
      });
    }

    // Check if user exists
    const [userCheck] = await pool.query(
      'SELECT id FROM users WHERE id = ?', 
      [user_id]
    );
    
    if (userCheck.length === 0) {
      return res.status(400).json({
        error: true,
        message: 'Invalid user ID'
      });
    }

    // Insert the time log
    const [result] = await pool.query(
      `INSERT INTO time_logs (task_id, user_id, date, hours, description) 
       VALUES (?, ?, ?, ?, ?)`,
      [task_id, user_id, date || new Date(), hoursNum, description || '']
    );

    console.log('Created time log result:', result);

    // Get the created time log with task and user info
    const [newLog] = await pool.query(
      `SELECT tl.*, t.title as task_title, u.name as user_name
       FROM time_logs tl
       LEFT JOIN tasks t ON tl.task_id = t.id
       LEFT JOIN users u ON tl.user_id = u.id
       WHERE tl.id = ?`,
      [result.insertId]
    );

    console.log('Retrieved new log:', newLog[0]);

    // Format the response
    const response = {
      ...newLog[0],
      task: {
        id: task_id,
        title: newLog[0].task_title
      },
      user: {
        id: user_id,
        name: newLog[0].user_name
      },
      hours: parseFloat(newLog[0].hours),
      description: newLog[0].description,
      date: newLog[0].date
    };

    console.log('Sending response:', response);

    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating time log:', error);
    res.status(500).json({
      error: true,
      message: 'Error creating time log',
      details: error.message
    });
  }
};

// Update a time log
const updateTimeLog = async (req, res) => {
  const { id } = req.params;
  const { task_id, hours, description, date } = req.body;

  try {
    const [result] = await pool.query(
      `UPDATE time_logs 
       SET task_id = ?, hours = ?, description = ?, date = ? 
       WHERE id = ?`,
      [task_id, hours, description, date, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: true,
        message: 'Time log not found'
      });
    }

    // Get the updated time log
    const [updatedLog] = await pool.query(
      'SELECT * FROM time_logs WHERE id = ?',
      [id]
    );

    res.json(updatedLog[0]);
  } catch (error) {
    console.error('Error updating time log:', error);
    res.status(500).json({
      error: true,
      message: 'Error updating time log',
      details: error.message
    });
  }
};

// Delete a time log
const deleteTimeLog = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query('DELETE FROM time_logs WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: true,
        message: 'Time log not found'
      });
    }

    res.json({
      message: 'Time log deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting time log:', error);
    res.status(500).json({
      error: true,
      message: 'Error deleting time log',
      details: error.message
    });
  }
};

module.exports = {
  getAllTimeLogs,
  createTimeLog,
  updateTimeLog,
  deleteTimeLog
}; 