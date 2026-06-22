const { pool } = require('../config/database');

const dashboardController = {
  // Get dashboard statistics
  getDashboardStats: async (req, res) => {
    try {
      const { organization, startDate, endDate } = req.query;
      // Build WHERE clauses
      let whereClauses = [];
      let params = [];
      if (organization) {
        whereClauses.push('organization_id = ?');
        params.push(organization);
      }
      if (startDate) {
        whereClauses.push('created_at >= ?');
        params.push(startDate);
      }
      if (endDate) {
        whereClauses.push('created_at <= ?');
        params.push(endDate);
      }
      const where = whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : '';

      // Organizations count (filtered)
      const [orgResult] = await pool.query(
        `SELECT COUNT(*) as count FROM organizations ${organization ? 'WHERE id = ?' : ''}`,
        organization ? [organization] : []
      );
      const organizationsCount = orgResult[0].count;

      // Users count (filtered)
      const [usersResult] = await pool.query(
        `SELECT COUNT(*) as count FROM users ${organization ? 'WHERE organization_id = ?' : ''}`,
        organization ? [organization] : []
      );
      const usersCount = usersResult[0].count;

      // Domains stats (filtered)
      const [domainsResult] = await pool.query(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN expiry_date < CURRENT_DATE THEN 1 ELSE 0 END) as expired,
          SUM(CASE WHEN expiry_date >= CURRENT_DATE AND expiry_date <= CURRENT_DATE + INTERVAL 30 DAY THEN 1 ELSE 0 END) as expiring,
          SUM(CASE WHEN expiry_date > CURRENT_DATE + INTERVAL 30 DAY THEN 1 ELSE 0 END) as active
        FROM domains ${where}`,
        params
      );
      const domainsStats = {
        total: parseInt(domainsResult[0].total) || 0,
        expired: parseInt(domainsResult[0].expired) || 0,
        expiring: parseInt(domainsResult[0].expiring) || 0,
        active: parseInt(domainsResult[0].active) || 0
      };

      // Tasks stats (filtered)
      const [tasksResult] = await pool.query(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
        FROM tasks ${where}`,
        params
      );
      const tasksStats = {
        total: parseInt(tasksResult[0].total) || 0,
        pending: parseInt(tasksResult[0].pending) || 0,
        in_progress: parseInt(tasksResult[0].in_progress) || 0,
        completed: parseInt(tasksResult[0].completed) || 0
      };

      // Time logs stats (filtered)
      const [timeLogsResult] = await pool.query(
        `SELECT 
          COUNT(*) as total,
          SUM(hours) as total_hours
        FROM time_logs ${where}`,
        params
      );
      const timeLogsStats = {
        total: parseInt(timeLogsResult[0].total) || 0,
        total_hours: parseFloat(timeLogsResult[0].total_hours) || 0
      };

      const dashboardStats = {
        organizations: organizationsCount,
        users: usersCount,
        domains: domainsStats,
        tasks: tasksStats,
        timeLogs: timeLogsStats
      };
      res.json(dashboardStats);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  },

  // Get time logs chart data
  getTimeLogsChartData: async (req, res) => {
    try {
      const { organization, startDate, endDate } = req.query;
      let whereClauses = [];
      let params = [];
      if (organization) {
        whereClauses.push('t.organization_id = ?');
        params.push(organization);
      }
      if (startDate) {
        whereClauses.push('tl.date >= ?');
        params.push(startDate);
      }
      if (endDate) {
        whereClauses.push('tl.date <= ?');
        params.push(endDate);
      }
      const where = whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : '';
      const [timeLogsResult] = await pool.query(
        `SELECT 
          DATE(tl.date) as log_date,
          SUM(tl.hours) as total_hours
        FROM time_logs tl
        LEFT JOIN tasks t ON tl.task_id = t.id
        ${where}
        GROUP BY DATE(tl.date)
        ORDER BY log_date`,
        params
      );
      // Prepare chart data
      const labels = [];
      const data = [];
      // Generate last 7 days (or use filtered range)
      let days = 7;
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1);
      }
      for (let i = days - 1; i >= 0; i--) {
        let date = new Date();
        if (startDate && endDate) {
          date = new Date(endDate);
          date.setDate(date.getDate() - i);
        } else {
          date.setDate(date.getDate() - i);
        }
        const dateStr = date.toISOString().split('T')[0];
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        const dayData = timeLogsResult.find(log => log.log_date && log.log_date.toISOString().split('T')[0] === dateStr);
        data.push(dayData ? parseFloat(dayData.total_hours) : 0);
      }
      res.json({ labels, data });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  },

  // Get recent activities
  getRecentActivities: async (req, res) => {
    try {
      const { organization, startDate, endDate } = req.query;
      let whereClauses = [];
      let params = [];
      if (organization) {
        whereClauses.push('t.organization_id = ?');
        params.push(organization);
      }
      if (startDate) {
        whereClauses.push('tl.date >= ?');
        params.push(startDate);
      }
      if (endDate) {
        whereClauses.push('tl.date <= ?');
        params.push(endDate);
      }
      const where = whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : '';
      // Get recent time logs
      const [recentTimeLogs] = await pool.query(
        `SELECT 
          tl.*, t.title as task_title, u.name as user_name
        FROM time_logs tl
        LEFT JOIN tasks t ON tl.task_id = t.id
        LEFT JOIN users u ON tl.user_id = u.id
        ${where}
        ORDER BY tl.created_at DESC
        LIMIT 5`,
        params
      );
      // Get recent tasks
      let taskWhere = '';
      let taskParams = [];
      if (organization) {
        taskWhere = 'WHERE t.organization_id = ?';
        taskParams.push(organization);
      }
      if (startDate) {
        taskWhere += (taskWhere ? ' AND ' : 'WHERE ') + 't.created_at >= ?';
        taskParams.push(startDate);
      }
      if (endDate) {
        taskWhere += (taskWhere ? ' AND ' : 'WHERE ') + 't.created_at <= ?';
        taskParams.push(endDate);
      }
      const [recentTasks] = await pool.query(
        `SELECT 
          t.*, u.name as assigned_to_name
        FROM tasks t
        LEFT JOIN users u ON t.assigned_to = u.id
        ${taskWhere}
        ORDER BY t.created_at DESC
        LIMIT 5`,
        taskParams
      );
      // Get expiring domains
      let domainWhere = '';
      let domainParams = [];
      if (organization) {
        domainWhere = 'WHERE d.organization_id = ?';
        domainParams.push(organization);
      }
      if (startDate) {
        domainWhere += (domainWhere ? ' AND ' : 'WHERE ') + 'd.expiry_date >= ?';
        domainParams.push(startDate);
      }
      if (endDate) {
        domainWhere += (domainWhere ? ' AND ' : 'WHERE ') + 'd.expiry_date <= ?';
        domainParams.push(endDate);
      }
      const [expiringDomains] = await pool.query(
        `SELECT 
          d.*, o.name as organization_name
        FROM domains d
        LEFT JOIN organizations o ON d.organization_id = o.id
        ${domainWhere}
        ORDER BY d.expiry_date ASC
        LIMIT 5`,
        domainParams
      );
      const recentActivities = {
        timeLogs: recentTimeLogs,
        tasks: recentTasks,
        expiringDomains: expiringDomains
      };
      res.json(recentActivities);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }
};

module.exports = dashboardController; 