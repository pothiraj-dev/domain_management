const mysql = require('mysql2/promise');
const { pool } = require('../config/database');

// Get all roles with user count
const getAllRoles = async (req, res) => {
  let connection;
  
  try {
    connection = await pool.getConnection();
    
    const [roles] = await connection.execute(`
      SELECT 
        r.id,
        r.name,
        r.description,
        r.is_active,
        r.created_at,
        r.updated_at,
        COUNT(DISTINCT ur.user_id) as user_count
      FROM roles r
      LEFT JOIN user_roles ur ON r.id = ur.role_id
      GROUP BY r.id
      ORDER BY r.name
    `);

    res.json(roles);
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get role by ID with permissions
const getRoleById = async (req, res) => {
  let connection;
  
  try {
    const { id } = req.params;
    connection = await pool.getConnection();
    
    // Get role details
    const [roles] = await connection.execute(`
      SELECT * FROM roles WHERE id = ?
    `, [id]);

    if (roles.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // Get role permissions (without JOIN to permissions table)
    const [permissions] = await connection.execute(`
      SELECT 
        rp.id,
        rp.module,
        rp.action,
        rp.is_enabled,
        CONCAT(rp.module, ' - ', rp.action) as permission_name,
        CONCAT('Permission to ', rp.action, ' ', rp.module) as permission_description
      FROM role_permissions rp
      WHERE rp.role_id = ?
      ORDER BY rp.module, rp.action
    `, [id]);

    const role = roles[0];
    role.permissions = permissions;

    res.json(role);
  } catch (error) {
    console.error('Error fetching role:', error);
    res.status(500).json({ error: 'Failed to fetch role' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Create new role
const createRole = async (req, res) => {
  let connection;
  
  try {
    const { name, description, permissions } = req.body;
    connection = await pool.getConnection();
    
    // Validate required fields
    if (!name) {
      return res.status(400).json({ error: 'Role name is required' });
    }

    // Check if role name already exists
    const [existing] = await connection.execute(`
      SELECT id FROM roles WHERE name = ?
    `, [name]);

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Role name already exists' });
    }

    // Insert new role
    const [result] = await connection.execute(`
      INSERT INTO roles (name, description, is_active) VALUES (?, ?, TRUE)
    `, [name, description]);

    const roleId = result.insertId;

    // Insert default permissions if provided
    if (permissions && Array.isArray(permissions)) {
      for (const permission of permissions) {
        await connection.execute(`
          INSERT INTO role_permissions (role_id, module, action, is_enabled) 
          VALUES (?, ?, ?, ?)
        `, [roleId, permission.module, permission.action, permission.is_enabled || false]);
      }
    }

    res.status(201).json({ 
      id: roleId, 
      name, 
      description, 
      message: 'Role created successfully' 
    });
  } catch (error) {
    console.error('Error creating role:', error);
    res.status(500).json({ error: 'Failed to create role' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Update role
const updateRole = async (req, res) => {
  let connection;
  
  try {
    const { id } = req.params;
    const { name, description, is_active, permissions } = req.body;
    connection = await pool.getConnection();
    
    // Check if role exists
    const [existing] = await connection.execute(`
      SELECT id FROM roles WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // Check if name is being changed and if it already exists
    if (name) {
      const [nameExists] = await connection.execute(`
        SELECT id FROM roles WHERE name = ? AND id != ?
      `, [name, id]);

      if (nameExists.length > 0) {
        return res.status(400).json({ error: 'Role name already exists' });
      }
    }

    // Update role
    await connection.execute(`
      UPDATE roles 
      SET name = COALESCE(?, name), 
          description = COALESCE(?, description), 
          is_active = COALESCE(?, is_active),
          updated_at = NOW()
      WHERE id = ?
    `, [name, description, is_active, id]);

    // Update permissions if provided
    if (permissions && Array.isArray(permissions)) {
      // Delete existing permissions
      await connection.execute(`
        DELETE FROM role_permissions WHERE role_id = ?
      `, [id]);

      // Insert new permissions
      for (const permission of permissions) {
        await connection.execute(`
          INSERT INTO role_permissions (role_id, module, action, is_enabled) 
          VALUES (?, ?, ?, ?)
        `, [id, permission.module, permission.action, permission.is_enabled || false]);
      }
    }

    res.json({ message: 'Role updated successfully' });
  } catch (error) {
    console.error('Error updating role:', error);
    res.status(500).json({ error: 'Failed to update role' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Delete role
const deleteRole = async (req, res) => {
  let connection;
  
  try {
    const { id } = req.params;
    connection = await pool.getConnection();
    
    // Check if role exists
    const [existing] = await connection.execute(`
      SELECT id FROM roles WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // Check if role is assigned to any users
    const [userRoles] = await connection.execute(`
      SELECT COUNT(*) as count FROM user_roles WHERE role_id = ?
    `, [id]);

    if (userRoles[0].count > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete role that is assigned to users. Please reassign users first.' 
      });
    }

    // Delete role permissions first
    await connection.execute(`
      DELETE FROM role_permissions WHERE role_id = ?
    `, [id]);

    // Delete role
    await connection.execute(`
      DELETE FROM roles WHERE id = ?
    `, [id]);

    res.json({ message: 'Role deleted successfully' });
  } catch (error) {
    console.error('Error deleting role:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Update role permissions
const updateRolePermissions = async (req, res) => {
  let connection;
  
  try {
    const { id } = req.params;
    const { permissions } = req.body;
    connection = await pool.getConnection();
    
    // Check if role exists
    const [existing] = await connection.execute(`
      SELECT id FROM roles WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // Delete existing permissions for this role
    await connection.execute(`
      DELETE FROM role_permissions WHERE role_id = ?
    `, [id]);

    // Insert new permissions
    if (permissions && Array.isArray(permissions)) {
      for (const permission of permissions) {
        await connection.execute(`
          INSERT INTO role_permissions (role_id, module, action, is_enabled) 
          VALUES (?, ?, ?, ?)
        `, [id, permission.module, permission.action, permission.is_enabled || false]);
      }
    }

    res.json({ message: 'Role permissions updated successfully' });
  } catch (error) {
    console.error('Error updating role permissions:', error);
    res.status(500).json({ error: 'Failed to update role permissions' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get all available modules and actions
const getModulesAndActions = async (req, res) => {
  try {
    // Define the modules and actions that your application supports
    const modules = [
      { name: 'dashboard', label: 'Dashboard' },
      { name: 'organizations', label: 'Organizations' },
      { name: 'registrars', label: 'Registrars' },
      { name: 'domains', label: 'Domains' },
      { name: 'users', label: 'Users' },
      { name: 'roles', label: 'Roles' },
      { name: 'activity_logs', label: 'Activity Logs' },
      { name: 'chat', label: 'Chat' },
      { name: 'settings', label: 'Settings' }
    ];
    
    const actions = [
      { name: 'view', label: 'View', icon: 'VisibilityIcon' },
      { name: 'add', label: 'Add New', icon: 'AddIcon' },
      { name: 'edit', label: 'Edit', icon: 'EditIcon' },
      { name: 'delete', label: 'Delete', icon: 'DeleteIcon' },
      { name: 'export', label: 'Export', icon: 'FileDownloadIcon' },
      { name: 'email', label: 'Email', icon: 'EmailIcon' },
      { name: 'history', label: 'History', icon: 'HistoryIcon' },
      { name: 'manage', label: 'Manage', icon: 'AdminPanelSettingsIcon' }
    ];
    
    res.json({ modules, actions });
  } catch (error) {
    console.error('Error fetching modules and actions:', error);
    res.status(500).json({ error: 'Failed to fetch modules and actions' });
  }
};

// Get all available permissions
const getAllPermissions = async (req, res) => {
  let connection;
  
  try {
    connection = await pool.getConnection();
    
    // Get unique permissions from role_permissions table
    const [permissions] = await connection.execute(`
      SELECT DISTINCT
        module,
        action,
        CONCAT(module, ' - ', action) as name,
        CONCAT('Permission to ', action, ' ', module) as description
      FROM role_permissions 
      ORDER BY module, action
    `);

    res.json(permissions);
  } catch (error) {
    console.error('Error fetching permissions:', error);
    res.status(500).json({ error: 'Failed to fetch permissions' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

module.exports = {
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getAllPermissions,
  getModulesAndActions,
  updateRolePermissions
}; 