const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { validateUser, validateUserCreation, validateId } = require('../middleware/validation');
const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');
const { requireRead } = require('../middleware/permissions');

// Get all users
router.get('/', authenticateToken, requireRead('users'), async (req, res) => {
  try {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(`
        SELECT u.*, u.role as role_name 
        FROM users u 
        ORDER BY u.created_at DESC
      `);
      res.json(rows);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, requireRead('users'), async (req, res) => {
  try {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(`
        SELECT u.*, u.role as role_name 
        FROM users u 
        WHERE u.id = ?
      `, [req.params.id]);

      if (rows.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(rows[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Error fetching user' });
  }
});

// Get user permissions
router.get('/:id/permissions', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;
    const connection = await pool.getConnection();
    
    try {
      // Get user's role
      const [userRows] = await connection.query(
        'SELECT role FROM users WHERE id = ?',
        [userId]
      );

      if (userRows.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      const userRole = userRows[0].role;

      // Get permissions for the user's role
      const [permissionRows] = await connection.query(`
        SELECT rp.module, rp.action as permission 
        FROM role_permissions rp 
        JOIN roles r ON rp.role_id = r.id 
        WHERE r.name = ? AND rp.is_enabled = 1
      `, [userRole]);

      // Group permissions by module
      const permissions = {};
      permissionRows.forEach(row => {
        if (!permissions[row.module]) {
          permissions[row.module] = [];
        }
        permissions[row.module].push(row.permission);
      });

      res.json(permissions);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching user permissions:', error);
    res.status(500).json({ message: 'Error fetching user permissions' });
  }
});

// Create new user
router.post('/', authenticateToken, requireRead('users'), async (req, res) => {
  try {
    const { name, email, password, role, status = 'active' } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const connection = await pool.getConnection();
    try {
      // Check if email already exists
      const [existingUsers] = await connection.query(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (existingUsers.length > 0) {
        return res.status(400).json({ message: 'Email already exists' });
      }

      // Hash password
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash(password, 10);

      const [result] = await connection.query(`
        INSERT INTO users (name, email, password, role, status) 
        VALUES (?, ?, ?, ?, ?)
      `, [name, email, hashedPassword, role, status]);

      const [newUser] = await connection.query(`
        SELECT u.*, u.role as role_name 
        FROM users u 
        WHERE u.id = ?
      `, [result.insertId]);

      res.status(201).json(newUser[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Error creating user' });
  }
});

// Update user
router.put('/:id', authenticateToken, requireRead('users'), async (req, res) => {
  try {
    const { name, email, role, status } = req.body;
    const userId = req.params.id;

    const connection = await pool.getConnection();
    try {
      // Check if user exists
      const [existingUsers] = await connection.query(
        'SELECT id FROM users WHERE id = ?',
        [userId]
      );

      if (existingUsers.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Check if email already exists (excluding current user)
      if (email) {
        const [emailCheck] = await connection.query(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [email, userId]
        );

        if (emailCheck.length > 0) {
          return res.status(400).json({ message: 'Email already exists' });
        }
      }

      // Build update query
      const updateFields = [];
      const updateValues = [];

      if (name) {
        updateFields.push('name = ?');
        updateValues.push(name);
      }
      if (email) {
        updateFields.push('email = ?');
        updateValues.push(email);
      }
      if (role) {
        updateFields.push('role = ?');
        updateValues.push(role);
      }
      if (status) {
        updateFields.push('status = ?');
        updateValues.push(status);
      }

      if (updateFields.length === 0) {
        return res.status(400).json({ message: 'No fields to update' });
      }

      updateValues.push(userId);

      await connection.query(`
        UPDATE users SET ${updateFields.join(', ')} WHERE id = ?
      `, updateValues);

      const [updatedUser] = await connection.query(`
        SELECT u.*, u.role as role_name 
        FROM users u 
        WHERE u.id = ?
      `, [userId]);

      res.json(updatedUser[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ message: 'Error updating user' });
  }
});

// Delete user
router.delete('/:id', authenticateToken, requireRead('users'), async (req, res) => {
  try {
    const userId = req.params.id;

    const connection = await pool.getConnection();
    try {
      // Check if user exists
      const [existingUsers] = await connection.query(
        'SELECT id FROM users WHERE id = ?',
        [userId]
      );
      
      if (existingUsers.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      await connection.query('DELETE FROM users WHERE id = ?', [userId]);
      res.json({ message: 'User deleted successfully' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Error deleting user' });
  }
});

module.exports = router; 