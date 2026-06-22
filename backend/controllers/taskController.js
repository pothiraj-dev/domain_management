const { pool } = require('../config/database');

const taskController = {
  // Get all tasks
  getAllTasks: async (req, res) => {
    try {
      const query = `
        SELECT t.*, u.name as assigned_user_name
        FROM tasks t 
        LEFT JOIN users u ON t.assigned_to = u.id 
        ORDER BY t.created_at DESC
      `;
      const [tasks] = await pool.query(query);
      res.json(tasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
      });
    }
  },

  // Create a new task
  createTask: async (req, res) => {
    const { title, description, status, priority, due_date, assigned_to } = req.body;
    
    console.log('Creating task with data:', req.body);
    
    // Validate required fields
    if (!title) {
      return res.status(400).json({ 
        error: 'Title is required' 
      });
    }

    if (!due_date) {
      return res.status(400).json({
        error: 'Due date is required'
      });
    }

    try {
      // Check if assigned_to column exists
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = 'tasks' 
        AND COLUMN_NAME = 'assigned_to'
      `);

      // If assigned_to is provided and column exists, verify the user exists
      if (assigned_to && columns.length > 0) {
        const [users] = await pool.query('SELECT id FROM users WHERE id = ?', [assigned_to]);
        if (users.length === 0) {
          return res.status(400).json({ error: 'Assigned user does not exist' });
        }
      }

      // Format the date to YYYY-MM-DD
      const formattedDueDate = new Date(due_date).toISOString().split('T')[0];

      // Prepare the query based on whether assigned_to column exists
      let query, params;
      if (columns.length > 0) {
        query = `
          INSERT INTO tasks (title, description, status, priority, due_date, assigned_to) 
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        params = [title, description, status || 'pending', priority || 'medium', formattedDueDate, assigned_to || null];
      } else {
        query = `
          INSERT INTO tasks (title, description, status, priority, due_date) 
          VALUES (?, ?, ?, ?, ?)
        `;
        params = [title, description, status || 'pending', priority || 'medium', formattedDueDate];
      }

      const [result] = await pool.query(query, params);
      console.log('Task created with ID:', result.insertId);

      // Get user name for logging
      const [userInfo] = await pool.query('SELECT name FROM users WHERE id = ?', [req.user?.userId]);

      // Log activity
      await pool.query(
        'INSERT INTO activity_logs (entity_type, entity_id, action, user_id, user_name, details) VALUES (?, ?, ?, ?, ?, ?)',
        ['task', result.insertId, 'create', req.user?.userId, userInfo[0]?.name || 'Unknown', JSON.stringify({ title, description, status: status || 'pending', priority: priority || 'medium', due_date: formattedDueDate, assigned_to: assigned_to || null })]
      );

      // Fetch the created task
      const [newTask] = await pool.query('SELECT * FROM tasks WHERE id = ?', [result.insertId]);
      console.log('Created task:', newTask[0]);
      res.status(201).json(newTask[0]);
    } catch (error) {
      console.error('Error creating task:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
      });
    }
  },

  // Update a task
  updateTask: async (req, res) => {
    const { id } = req.params;
    const { title, description, status, priority, due_date, assigned_to } = req.body;

    console.log('Updating task:', { id, ...req.body });

    // Validate required fields
    if (!title) {
      return res.status(400).json({ 
        error: 'Title is required' 
      });
    }

    if (!due_date) {
      return res.status(400).json({
        error: 'Due date is required'
      });
    }

    try {
      // Get the old task data BEFORE updating for comparison
      const [oldTaskRows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
      if (oldTaskRows.length === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }
      const oldTask = oldTaskRows[0];

      // Check if assigned_to column exists
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = 'tasks' 
        AND COLUMN_NAME = 'assigned_to'
      `);

      // If assigned_to is provided and column exists, verify the user exists
      if (assigned_to && columns.length > 0) {
        const [users] = await pool.query('SELECT id FROM users WHERE id = ?', [assigned_to]);
        if (users.length === 0) {
          return res.status(400).json({ error: 'Assigned user does not exist' });
        }
      }

      // Format the date to YYYY-MM-DD
      const formattedDueDate = new Date(due_date).toISOString().split('T')[0];

      // Prepare the query based on whether assigned_to column exists
      let query, params;
      if (columns.length > 0) {
        query = `
          UPDATE tasks 
          SET title = ?, description = ?, 
              status = ?, priority = ?, due_date = ?, 
              assigned_to = ?,
              updated_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `;
        params = [title, description, status, priority, formattedDueDate, assigned_to || null, id];
      } else {
        query = `
          UPDATE tasks 
          SET title = ?, description = ?, 
              status = ?, priority = ?, due_date = ?, 
              updated_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `;
        params = [title, description, status, priority, formattedDueDate, id];
      }

      const [result] = await pool.query(query, params);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // Compare fields and log only the changes
      const changes = [];
      
      // Compare title
      if (oldTask.title !== title) {
        changes.push({ field: 'title', old: oldTask.title, new: title });
      }
      
      // Compare description
      if (oldTask.description !== description) {
        changes.push({ field: 'description', old: oldTask.description, new: description });
      }
      
      // Compare status
      if (oldTask.status !== status) {
        changes.push({ field: 'status', old: oldTask.status, new: status });
      }
      
      // Compare priority
      if (oldTask.priority !== priority) {
        changes.push({ field: 'priority', old: oldTask.priority, new: priority });
      }
      
      // Compare due_date (handle date formatting)
      const oldDueDate = oldTask.due_date ? (oldTask.due_date instanceof Date ? oldTask.due_date.toISOString().split('T')[0] : oldTask.due_date) : null;
      if (oldDueDate !== formattedDueDate) {
        changes.push({ field: 'due_date', old: oldDueDate, new: formattedDueDate });
      }
      
      // Compare assigned_to
      if (oldTask.assigned_to !== (assigned_to || null)) {
        changes.push({ field: 'assigned_to', old: oldTask.assigned_to, new: assigned_to || null });
      }

      // Log activity only if there are changes
      if (changes.length > 0) {
        console.log('Logging changes:', changes);
        await pool.query(
          'INSERT INTO activity_logs (entity_type, entity_id, action, user_id, user_name, details) VALUES (?, ?, ?, ?, ?, ?)',
          ['task', id, 'update', req.user?.userId, req.user?.name, JSON.stringify(changes)]
        );
      }

      const [updatedTask] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
      console.log('Updated task:', updatedTask[0]);
      res.json(updatedTask[0]);
    } catch (error) {
      console.error('Error updating task:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
      });
    }
  },

  // Delete a task
  deleteTask: async (req, res) => {
    const { id } = req.params;
    try {
      // Get task details before deletion for logging
      const [taskToDelete] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
      
      const [result] = await pool.query('DELETE FROM tasks WHERE id = ?', [id]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // Log activity
      if (taskToDelete[0]) {
        await pool.query(
          'INSERT INTO activity_logs (entity_type, entity_id, action, user_id, user_name, details) VALUES (?, ?, ?, ?, ?, ?)',
          ['task', id, 'delete', req.user?.userId, req.user?.name, JSON.stringify({ title: taskToDelete[0].title, description: taskToDelete[0].description, status: taskToDelete[0].status, priority: taskToDelete[0].priority, due_date: taskToDelete[0].due_date, assigned_to: taskToDelete[0].assigned_to })]
        );
      }

      res.json({ message: 'Task deleted successfully' });
    } catch (error) {
      console.error('Error deleting task:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
      });
    }
  },

  // Get task history
  getTaskHistory: async (req, res) => {
    const { id } = req.params;
    try {
      const query = `
        SELECT h.*, u.name as user_name
        FROM activity_logs h
        LEFT JOIN users u ON h.user_id = u.id
        WHERE h.entity_type = 'task' AND h.entity_id = ?
        ORDER BY h.created_at DESC
      `;
      const [history] = await pool.query(query, [id]);
      res.json(history);
    } catch (error) {
      console.error('Error fetching task history:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
      });
    }
  }
};

module.exports = taskController; 