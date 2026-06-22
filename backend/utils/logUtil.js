const { pool } = require('../config/database');

const logActivity = async (entity_type, entity_id, action, user_id, user_name, details) => {
  try {
    const [result] = await pool.query(
      `INSERT INTO activity_logs (entity_type, entity_id, action, user_id, user_name, details) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [entity_type, entity_id, action, user_id, user_name, details || null]
    );
    console.log(`Activity logged successfully: Insert ID ${result.insertId}`); // DEBUG
  } catch (error) {
    console.error('CRITICAL: Failed to log activity.', {
      error: error.message,
      sql: error.sql,
      values: [entity_type, entity_id, action, user_id, user_name, details]
    });
  }
};

module.exports = { logActivity }; 