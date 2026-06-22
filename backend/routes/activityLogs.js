const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth'); // Correctly import the middleware
const { pool } = require('../config/database');

// GET all activity logs with filtering, pagination, and sorting
const getActivityLogs = async (req, res) => {
  const { page = 1, limit = 50, entity_type, action, user_id, start_date, end_date, sort_by = 'created_at', sort_order = 'desc' } = req.query;
  const offset = (page - 1) * limit;

  let query = 'SELECT * FROM activity_logs WHERE 1=1';
  let countQuery = 'SELECT COUNT(*) as total FROM activity_logs WHERE 1=1';
  const params = [];
  const countParams = [];

  if (entity_type) {
    query += ' AND entity_type = ?';
    countQuery += ' AND entity_type = ?';
    params.push(entity_type);
    countParams.push(entity_type);
  }
  if (action) {
    query += ' AND action = ?';
    countQuery += ' AND action = ?';
    params.push(action);
    countParams.push(action);
  }
  if (user_id) {
    query += ' AND user_id = ?';
    countQuery += ' AND user_id = ?';
    params.push(user_id);
    countParams.push(user_id);
  }
  if (start_date) {
    query += ' AND created_at >= ?';
    countQuery += ' AND created_at >= ?';
    params.push(start_date);
    countParams.push(start_date);
  }
  if (end_date) {
    query += ' AND created_at <= ?';
    countQuery += ' AND created_at <= ?';
    params.push(end_date);
    countParams.push(end_date);
  }

  const validSortColumns = ['created_at', 'user_name', 'action', 'entity_type'];
  const validSortOrders = ['asc', 'desc'];
  const orderBy = validSortColumns.includes(sort_by) ? sort_by : 'created_at';
  const order = validSortOrders.includes(sort_order.toLowerCase()) ? sort_order : 'desc';

  query += ` ORDER BY ${orderBy} ${order} LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  try {
    const [rows] = await pool.query(query, params);
    const [[{ total }]] = await pool.query(countQuery, countParams);

    res.json({
      logs: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Failed to fetch activity logs:', error);
    res.status(500).json({ message: 'Failed to fetch activity logs' });
  }
};

// GET activity log statistics
const getActivityLogStats = async (req, res) => {
    try {
        const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM activity_logs');
        const [actionStats] = await pool.query('SELECT action, COUNT(*) as count FROM activity_logs GROUP BY action');
        const [entityStats] = await pool.query('SELECT entity_type, COUNT(*) as count FROM activity_logs GROUP BY entity_type');
        const [[{ recentActivity }]] = await pool.query("SELECT COUNT(*) as recentActivity FROM activity_logs WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)");

        res.json({
            total,
            actionStats,
            entityStats,
            recentActivity
        });
    } catch (error) {
        console.error('Failed to fetch activity log stats:', error);
        res.status(500).json({ message: 'Failed to fetch activity log stats' });
    }
};

// GET activity logs for a specific entity
const getEntityActivityLogs = async (req, res) => {
    const { entity_type, entity_id } = req.params;
    try {
        const [logs] = await pool.query('SELECT * FROM activity_logs WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC', [entity_type, entity_id]);
        res.json({ logs });
    } catch (error) {
        console.error('Failed to fetch entity activity logs:', error);
        res.status(500).json({ message: 'Failed to fetch entity activity logs' });
    }
};


// Define routes using the correct middleware
router.get('/', authenticateToken, getActivityLogs);
router.get('/stats', authenticateToken, getActivityLogStats);
router.get('/entity/:entity_type/:entity_id', authenticateToken, getEntityActivityLogs);

module.exports = router; 