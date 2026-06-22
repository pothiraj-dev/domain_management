const { pool } = require('../config/database');

const reportController = {
  // Get organizations report
  getOrganizationsReport: async (req, res) => {
    try {
      console.log('Generating organizations report...');

      const [organizations] = await pool.query(`
        SELECT 
          o.*,
          COUNT(DISTINCT d.id) as domain_count,
          COUNT(DISTINCT t.id) as task_count,
          COUNT(DISTINCT u.id) as user_count
        FROM organizations o
        LEFT JOIN domains d ON o.id = d.organization_id
        LEFT JOIN tasks t ON o.id = t.organization_id
        LEFT JOIN users u ON u.organization_id = o.id
        GROUP BY o.id
        ORDER BY o.created_at DESC
      `);

      const reportData = {
        title: 'Organizations Report',
        generatedAt: new Date().toISOString(),
        totalOrganizations: organizations.length,
        data: organizations.map(org => ({
          id: org.id,
          name: org.name,
          contact_person: org.contact_person || 'N/A',
          email: org.email || 'N/A',
          phone: org.phone || 'N/A',
          status: org.status,
          description: org.description || 'N/A',
          domain_count: parseInt(org.domain_count),
          task_count: parseInt(org.task_count),
          user_count: parseInt(org.user_count),
          created_at: org.created_at,
          updated_at: org.updated_at
        }))
      };

      console.log('Organizations report generated successfully');
      res.json(reportData);
    } catch (error) {
      console.error('Error generating organizations report:', error);
      res.status(500).json({
        error: 'Internal server error',
        details: error.message
      });
    }
  },

  // Get domains report
  getDomainsReport: async (req, res) => {
    try {
      console.log('Generating domains report...');

      const [domains] = await pool.query(`
        SELECT 
          d.*,
          o.name as organization_name,
          o.contact_person as org_contact,
          o.email as org_email
        FROM domains d
        LEFT JOIN organizations o ON d.organization_id = o.id
        ORDER BY d.expiry_date ASC
      `);

      // Calculate domain statistics
      const totalDomains = domains.length;
      const activeDomains = domains.filter(d => d.status === 'active').length;
      const expiredDomains = domains.filter(d => d.status === 'expired').length;
      const expiringDomains = domains.filter(d => d.status === 'expiring').length;

      const reportData = {
        title: 'Domains Report',
        generatedAt: new Date().toISOString(),
        statistics: {
          total: totalDomains,
          active: activeDomains,
          expired: expiredDomains,
          expiring: expiringDomains
        },
        data: domains.map(domain => ({
          id: domain.id,
          domain_name: domain.domain_name,
          organization: domain.organization_name || 'N/A',
          registrar: domain.registrar || 'N/A',
          purchase_date: domain.purchase_date,
          expiry_date: domain.expiry_date,
          status: domain.status,
          auto_renew: domain.auto_renew ? 'Yes' : 'No',
          notes: domain.notes || 'N/A',
          days_until_expiry: domain.expiry_date ? 
            Math.ceil((new Date(domain.expiry_date) - new Date()) / (1000 * 60 * 60 * 24)) : null
        }))
      };

      console.log('Domains report generated successfully');
      res.json(reportData);
    } catch (error) {
      console.error('Error generating domains report:', error);
      res.status(500).json({
        error: 'Internal server error',
        details: error.message
      });
    }
  },

  // Get tasks report
  getTasksReport: async (req, res) => {
    try {
      console.log('Generating tasks report...');

      const [tasks] = await pool.query(`
        SELECT 
          t.*,
          o.name as organization_name,
          u.name as assigned_to_name,
          d.domain_name
        FROM tasks t
        LEFT JOIN organizations o ON t.organization_id = o.id
        LEFT JOIN users u ON t.assigned_to = u.id
        LEFT JOIN domains d ON t.domain_id = d.id
        ORDER BY t.created_at DESC
      `);

      // Calculate task statistics
      const totalTasks = tasks.length;
      const pendingTasks = tasks.filter(t => t.status === 'pending').length;
      const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
      const completedTasks = tasks.filter(t => t.status === 'completed').length;

      const reportData = {
        title: 'Tasks Report',
        generatedAt: new Date().toISOString(),
        statistics: {
          total: totalTasks,
          pending: pendingTasks,
          in_progress: inProgressTasks,
          completed: completedTasks
        },
        data: tasks.map(task => ({
          id: task.id,
          title: task.title,
          description: task.description || 'N/A',
          organization: task.organization_name || 'N/A',
          domain: task.domain_name || 'N/A',
          status: task.status,
          priority: task.priority,
          assigned_to: task.assigned_to_name || 'Unassigned',
          due_date: task.due_date,
          created_at: task.created_at,
          updated_at: task.updated_at
        }))
      };

      console.log('Tasks report generated successfully');
      res.json(reportData);
    } catch (error) {
      console.error('Error generating tasks report:', error);
      res.status(500).json({
        error: 'Internal server error',
        details: error.message
      });
    }
  },

  // Get comprehensive report (all data)
  getComprehensiveReport: async (req, res) => {
    try {
      console.log('Generating comprehensive report...');

      // Get all data
      const [organizations] = await pool.query('SELECT * FROM organizations ORDER BY created_at DESC');
      const [domains] = await pool.query(`
        SELECT d.*, o.name as organization_name 
        FROM domains d 
        LEFT JOIN organizations o ON d.organization_id = o.id 
        ORDER BY d.expiry_date ASC
      `);
      const [tasks] = await pool.query(`
        SELECT t.*, o.name as organization_name, u.name as assigned_to_name 
        FROM tasks t 
        LEFT JOIN organizations o ON t.organization_id = o.id 
        LEFT JOIN users u ON t.assigned_to = u.id 
        ORDER BY t.created_at DESC
      `);
      const [timeLogs] = await pool.query(`
        SELECT tl.*, t.title as task_title, u.name as user_name, o.name as organization_name 
        FROM time_logs tl 
        LEFT JOIN tasks t ON tl.task_id = t.id 
        LEFT JOIN users u ON tl.user_id = u.id 
        LEFT JOIN organizations o ON t.organization_id = o.id 
        ORDER BY tl.date DESC
      `);

      const comprehensiveReport = {
        title: 'Comprehensive System Report',
        generatedAt: new Date().toISOString(),
        summary: {
          totalOrganizations: organizations.length,
          totalDomains: domains.length,
          totalTasks: tasks.length,
          totalTimeLogs: timeLogs.length,
          totalHours: timeLogs.reduce((sum, log) => sum + parseFloat(log.hours || 0), 0)
        },
        organizations: organizations,
        domains: domains,
        tasks: tasks,
        timeLogs: timeLogs
      };

      console.log('Comprehensive report generated successfully');
      res.json(comprehensiveReport);
    } catch (error) {
      console.error('Error generating comprehensive report:', error);
      res.status(500).json({
        error: 'Internal server error',
        details: error.message
      });
    }
  }
};

module.exports = reportController; 