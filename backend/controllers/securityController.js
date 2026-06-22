const { pool } = require('../config/database');
const { logSecurityEvent, getClientIp } = require('../utils/securityUtils');

// Get security logs with filtering
const getSecurityLogs = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      eventType, 
      userId, 
      success, 
      startDate, 
      endDate,
      ipAddress 
    } = req.query;

    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];

    // Build WHERE conditions
    if (eventType) {
      conditions.push('event_type = ?');
      params.push(eventType);
    }

    if (userId) {
      conditions.push('user_id = ?');
      params.push(userId);
    }

    if (success !== undefined) {
      conditions.push('success = ?');
      params.push(success === 'true');
    }

    if (startDate) {
      conditions.push('created_at >= ?');
      params.push(new Date(startDate));
    }

    if (endDate) {
      conditions.push('created_at <= ?');
      params.push(new Date(endDate));
    }

    if (ipAddress) {
      conditions.push('ip_address LIKE ?');
      params.push(`%${ipAddress}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM security_logs ${whereClause}`,
      params
    );

    const total = countResult[0].total;

    // Get logs with pagination
    const [logs] = await pool.query(
      `SELECT 
        sl.id,
        sl.user_id,
        sl.event_type,
        sl.event_details,
        sl.ip_address,
        sl.user_agent,
        sl.success,
        sl.created_at,
        u.name as user_name,
        u.email as user_email
      FROM security_logs sl
      LEFT JOIN users u ON sl.user_id = u.id
      ${whereClause}
      ORDER BY sl.created_at DESC
      LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // Parse event details JSON
    const formattedLogs = logs.map(log => ({
      ...log,
      event_details: JSON.parse(log.event_details || '{}')
    }));

    res.json({
      logs: formattedLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get security logs error:', error);
    res.status(500).json({ message: 'Failed to get security logs' });
  }
};

// Get security statistics
const getSecurityStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const conditions = [];
    const params = [];

    if (startDate) {
      conditions.push('created_at >= ?');
      params.push(new Date(startDate));
    }

    if (endDate) {
      conditions.push('created_at <= ?');
      params.push(new Date(endDate));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get overall statistics
    const [overallStats] = await pool.query(
      `SELECT 
        COUNT(*) as total_events,
        SUM(CASE WHEN success = TRUE THEN 1 ELSE 0 END) as successful_events,
        SUM(CASE WHEN success = FALSE THEN 1 ELSE 0 END) as failed_events,
        COUNT(DISTINCT user_id) as unique_users,
        COUNT(DISTINCT ip_address) as unique_ips
      FROM security_logs ${whereClause}`,
      params
    );

    // Get event type breakdown
    const [eventTypeStats] = await pool.query(
      `SELECT 
        event_type,
        COUNT(*) as count,
        SUM(CASE WHEN success = TRUE THEN 1 ELSE 0 END) as success_count,
        SUM(CASE WHEN success = FALSE THEN 1 ELSE 0 END) as failure_count
      FROM security_logs ${whereClause}
      GROUP BY event_type
      ORDER BY count DESC`,
      params
    );

    // Get recent failed attempts
    const [recentFailures] = await pool.query(
      `SELECT 
        sl.event_type,
        sl.ip_address,
        sl.created_at,
        u.name as user_name,
        u.email as user_email
      FROM security_logs sl
      LEFT JOIN users u ON sl.user_id = u.id
      WHERE sl.success = FALSE ${conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : ''}
      ORDER BY sl.created_at DESC
      LIMIT 10`,
      params
    );

    // Get top IP addresses
    const [topIPs] = await pool.query(
      `SELECT 
        ip_address,
        COUNT(*) as event_count,
        SUM(CASE WHEN success = FALSE THEN 1 ELSE 0 END) as failure_count
      FROM security_logs ${whereClause}
      WHERE ip_address IS NOT NULL
      GROUP BY ip_address
      ORDER BY failure_count DESC, event_count DESC
      LIMIT 10`,
      params
    );

    res.json({
      overall: overallStats[0],
      eventTypes: eventTypeStats,
      recentFailures,
      topIPs
    });

  } catch (error) {
    console.error('Get security stats error:', error);
    res.status(500).json({ message: 'Failed to get security statistics' });
  }
};

// Get user security summary
const getUserSecuritySummary = async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user's recent security events
    const [userEvents] = await pool.query(
      `SELECT 
        event_type,
        success,
        ip_address,
        created_at
      FROM security_logs
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 20`,
      [userId]
    );

    // Get user's failed login attempts in last 24 hours
    const [recentFailures] = await pool.query(
      `SELECT COUNT(*) as count
      FROM security_logs
      WHERE user_id = ? 
        AND event_type = 'login_failed'
        AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
      [userId]
    );

    // Get user's successful logins in last 7 days
    const [recentLogins] = await pool.query(
      `SELECT 
        ip_address,
        created_at
      FROM security_logs
      WHERE user_id = ? 
        AND event_type = 'login_success'
        AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      ORDER BY created_at DESC`,
      [userId]
    );

    // Get user's 2FA status
    const [twoFactorStatus] = await pool.query(
      'SELECT is_enabled FROM two_factor_auth WHERE user_id = ?',
      [userId]
    );

    // Get user's active API keys
    const [apiKeys] = await pool.query(
      'SELECT COUNT(*) as count FROM api_keys WHERE user_id = ? AND is_active = TRUE',
      [userId]
    );

    res.json({
      recentEvents: userEvents,
      recentFailures: recentFailures[0].count,
      recentLogins,
      twoFactorEnabled: twoFactorStatus.length > 0 && twoFactorStatus[0].is_enabled,
      activeApiKeys: apiKeys[0].count
    });

  } catch (error) {
    console.error('Get user security summary error:', error);
    res.status(500).json({ message: 'Failed to get user security summary' });
  }
};

// Get security alerts (failed attempts, suspicious activity)
const getSecurityAlerts = async (req, res) => {
  try {
    const { hours = 24 } = req.query;

    // Get failed login attempts in last N hours
    const [failedLogins] = await pool.query(
      `SELECT 
        sl.ip_address,
        COUNT(*) as attempt_count,
        MAX(sl.created_at) as last_attempt,
        u.name as user_name,
        u.email as user_email
      FROM security_logs sl
      LEFT JOIN users u ON sl.user_id = u.id
      WHERE sl.event_type = 'login_failed'
        AND sl.created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
      GROUP BY sl.ip_address, sl.user_id
      HAVING attempt_count >= 3
      ORDER BY attempt_count DESC`,
      [parseInt(hours)]
    );

    // Get suspicious IP addresses (multiple failed attempts from same IP)
    const [suspiciousIPs] = await pool.query(
      `SELECT 
        ip_address,
        COUNT(*) as total_failures,
        COUNT(DISTINCT user_id) as affected_users,
        MAX(created_at) as last_attempt
      FROM security_logs
      WHERE success = FALSE
        AND created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
      GROUP BY ip_address
      HAVING total_failures >= 5
      ORDER BY total_failures DESC`,
      [parseInt(hours)]
    );

    // Get unusual activity (new IP addresses for existing users)
    const [unusualActivity] = await pool.query(
      `SELECT 
        sl.user_id,
        sl.ip_address,
        sl.created_at,
        u.name as user_name,
        u.email as user_email
      FROM security_logs sl
      JOIN users u ON sl.user_id = u.id
      WHERE sl.event_type = 'login_success'
        AND sl.created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
        AND sl.ip_address NOT IN (
          SELECT DISTINCT ip_address 
          FROM security_logs 
          WHERE user_id = sl.user_id 
            AND created_at < DATE_SUB(NOW(), INTERVAL ? HOUR)
            AND ip_address IS NOT NULL
        )
      ORDER BY sl.created_at DESC`,
      [parseInt(hours), parseInt(hours)]
    );

    res.json({
      failedLogins,
      suspiciousIPs,
      unusualActivity,
      alertPeriod: `${hours} hours`
    });

  } catch (error) {
    console.error('Get security alerts error:', error);
    res.status(500).json({ message: 'Failed to get security alerts' });
  }
};

// Export security logs
const exportSecurityLogs = async (req, res) => {
  try {
    const { format = 'json', startDate, endDate } = req.query;

    const conditions = [];
    const params = [];

    if (startDate) {
      conditions.push('created_at >= ?');
      params.push(new Date(startDate));
    }

    if (endDate) {
      conditions.push('created_at <= ?');
      params.push(new Date(endDate));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [logs] = await pool.query(
      `SELECT 
        sl.id,
        sl.user_id,
        sl.event_type,
        sl.event_details,
        sl.ip_address,
        sl.user_agent,
        sl.success,
        sl.created_at,
        u.name as user_name,
        u.email as user_email
      FROM security_logs sl
      LEFT JOIN users u ON sl.user_id = u.id
      ${whereClause}
      ORDER BY sl.created_at DESC`,
      params
    );

    // Parse event details
    const formattedLogs = logs.map(log => ({
      ...log,
      event_details: JSON.parse(log.event_details || '{}')
    }));

    if (format === 'csv') {
      // Convert to CSV
      const csvHeaders = ['ID', 'User ID', 'User Name', 'User Email', 'Event Type', 'IP Address', 'Success', 'Created At'];
      const csvRows = formattedLogs.map(log => [
        log.id,
        log.user_id,
        log.user_name,
        log.user_email,
        log.event_type,
        log.ip_address,
        log.success ? 'Yes' : 'No',
        log.created_at
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field || ''}"`).join(','))
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="security_logs.csv"');
      res.send(csvContent);
    } else {
      // JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="security_logs.json"');
      res.json(formattedLogs);
    }

  } catch (error) {
    console.error('Export security logs error:', error);
    res.status(500).json({ message: 'Failed to export security logs' });
  }
};

module.exports = {
  getSecurityLogs,
  getSecurityStats,
  getUserSecuritySummary,
  getSecurityAlerts,
  exportSecurityLogs
}; 