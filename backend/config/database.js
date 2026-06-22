const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'domain_management',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test database connection
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Database connection established successfully');
    
    // Create database if it doesn't exist
    await connection.query('CREATE DATABASE IF NOT EXISTS domain_management');
    await connection.query('USE domain_management');
    
    // Handle organizations table creation with tablespace error handling
    try {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS organizations (
          id INT PRIMARY KEY AUTO_INCREMENT,
          name VARCHAR(255) NOT NULL,
          contact_person VARCHAR(255),
          email VARCHAR(255),
          phone VARCHAR(50),
          status ENUM('active', 'inactive') DEFAULT 'active',
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
    } catch (error) {
      if (error.code === 'ER_TABLESPACE_EXISTS') {
        console.log('Tablespace error detected, attempting to fix...');
        try {
          // Try to drop the table first
          await connection.query('DROP TABLE IF EXISTS organizations');
          console.log('Dropped existing organizations table');
          
          // Recreate the table
          await connection.query(`
            CREATE TABLE organizations (
              id INT PRIMARY KEY AUTO_INCREMENT,
              name VARCHAR(255) NOT NULL,
              contact_person VARCHAR(255),
              email VARCHAR(255),
              phone VARCHAR(50),
              status ENUM('active', 'inactive') DEFAULT 'active',
              description TEXT,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
          `);
          console.log('Successfully recreated organizations table');
        } catch (dropError) {
          console.error('Error dropping/recreating organizations table:', dropError.message);
          throw dropError;
        }
      } else {
        throw error;
      }
    }

    // Add indexes if they don't exist (MySQL compatible syntax)
    try {
      const [indexCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.statistics 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'organizations' 
        AND index_name = 'idx_org_name'
      `);
      
      if (indexCheck[0].count === 0) {
        await connection.query('CREATE INDEX idx_org_name ON organizations(name)');
      }
    } catch (error) {
      console.log('Index idx_org_name already exists or could not be created:', error.message);
    }

    try {
      const [indexCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.statistics 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'organizations' 
        AND index_name = 'idx_org_status'
      `);
      
      if (indexCheck[0].count === 0) {
        await connection.query('CREATE INDEX idx_org_status ON organizations(status)');
      }
    } catch (error) {
      console.log('Index idx_org_status already exists or could not be created:', error.message);
    }

    try {
      const [indexCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.statistics 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'organizations' 
        AND index_name = 'idx_org_email'
      `);
      
      if (indexCheck[0].count === 0) {
        await connection.query('CREATE INDEX idx_org_email ON organizations(email)');
      }
    } catch (error) {
      console.log('Index idx_org_email already exists or could not be created:', error.message);
    }

    // Add constraints if they don't exist (MySQL compatible syntax)
    try {
      const [constraintCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.table_constraints 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'organizations' 
        AND constraint_name = 'unique_org_email'
      `);
      
      if (constraintCheck[0].count === 0) {
        await connection.query('ALTER TABLE organizations ADD CONSTRAINT unique_org_email UNIQUE (email)');
      }
    } catch (error) {
      console.log('Constraint unique_org_email already exists or could not be added:', error.message);
    }

    try {
      const [constraintCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.table_constraints 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'organizations' 
        AND constraint_name = 'check_org_status'
      `);
      
      if (constraintCheck[0].count === 0) {
        await connection.query('ALTER TABLE organizations ADD CONSTRAINT check_org_status CHECK (status IN ("active", "inactive"))');
      }
    } catch (error) {
      console.log('Constraint check_org_status already exists or could not be added:', error.message);
    }

    // Create users table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'user') DEFAULT 'user',
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create registrars table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS registrars (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        contact_person VARCHAR(255),
        email VARCHAR(255),
        phone VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create domains table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS domains (
        id INT PRIMARY KEY AUTO_INCREMENT,
        domain_name VARCHAR(255) NOT NULL,
        purchase_date DATE NOT NULL,
        expiry_date DATE NOT NULL,
        registrar_id INT,
        order_id VARCHAR(255),
        registration_period INT,
        auto_renew BOOLEAN DEFAULT false,
        dns_servers TEXT,
        nameservers TEXT,
        status ENUM('active', 'expired', 'pending', 'expiring') DEFAULT 'active',
        notes TEXT,
        organization_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
        FOREIGN KEY (registrar_id) REFERENCES registrars(id) ON DELETE SET NULL
      )
    `);

    // Add order_id column if it doesn't exist
    try {
      const [columnCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.columns 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'domains' 
        AND column_name = 'order_id'
      `);
      
      if (columnCheck[0].count === 0) {
        await connection.query(`
          ALTER TABLE domains 
          ADD COLUMN order_id VARCHAR(255)
        `);
        console.log('Added order_id column to domains table');
      } else {
        console.log('order_id column already exists in domains table');
      }
    } catch (error) {
      console.log('Note: order_id column might already exist or could not be added:', error.message);
    }

    // Create domain notifications table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS domain_notifications (
        id INT PRIMARY KEY AUTO_INCREMENT,
        domain_id INT NOT NULL,
        notification_type ENUM('email', 'in_app') NOT NULL,
        notification_date TIMESTAMP NOT NULL,
        is_sent BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
      )
    `);

    // Create tasks table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        organization_id INT,
        status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending',
        priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
        due_date DATE,
        assigned_to INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
        FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    // Add assigned_to column if it doesn't exist
    try {
      const [columnCheck] = await connection.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.columns 
        WHERE table_schema = 'domain_management' 
        AND table_name = 'tasks' 
        AND column_name = 'assigned_to'
      `);
      
      if (columnCheck[0].count === 0) {
        await connection.query(`
          ALTER TABLE tasks 
          ADD COLUMN assigned_to INT
        `);
        console.log('Added assigned_to column to tasks table');
        
        // Add foreign key constraint
        try {
          await connection.query(`
            ALTER TABLE tasks 
            ADD FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
          `);
          console.log('Added foreign key constraint for assigned_to column');
        } catch (fkError) {
          console.log('Foreign key constraint might already exist:', fkError.message);
        }
      } else {
        console.log('assigned_to column already exists in tasks table');
      }
    } catch (error) {
      console.log('Note: assigned_to column or constraint might already exist or could not be added:', error.message);
    }

    // Create time_logs table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS time_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        task_id INT,
        user_id INT,
        hours DECIMAL(5,2) NOT NULL,
        date DATE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create activity_log table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_log (
        id INT PRIMARY KEY AUTO_INCREMENT,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INT NOT NULL,
        action VARCHAR(50) NOT NULL,
        user_id INT,
        user_name VARCHAR(255),
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_entity (entity_type, entity_id),
        INDEX idx_user (user_id),
        INDEX idx_created (created_at)
      )
    `);

    // Create smtp_settings table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS smtp_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        smtp_server VARCHAR(255) NOT NULL,
        smtp_port INT NOT NULL,
        smtp_username VARCHAR(255) NOT NULL,
        smtp_password VARCHAR(255) NOT NULL,
        from_email VARCHAR(255) NOT NULL,
        to_email VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create refresh_tokens table for session management
    await connection.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        token VARCHAR(500) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        is_revoked BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_token (user_id, token),
        INDEX idx_expires (expires_at)
      )
    `);

    // Create two_factor_auth table for 2FA
    await connection.query(`
      CREATE TABLE IF NOT EXISTS two_factor_auth (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL UNIQUE,
        secret VARCHAR(255) NOT NULL,
        is_enabled BOOLEAN DEFAULT FALSE,
        backup_codes JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create api_keys table for external integrations
    await connection.query(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        key_hash VARCHAR(255) NOT NULL,
        user_id INT,
        permissions JSON,
        is_active BOOLEAN DEFAULT TRUE,
        last_used TIMESTAMP NULL,
        expires_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_key_hash (key_hash),
        INDEX idx_user_id (user_id)
      )
    `);

    // Create security_logs table for monitoring
    await connection.query(`
      CREATE TABLE IF NOT EXISTS security_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        event_type VARCHAR(100) NOT NULL,
        event_details JSON,
        ip_address VARCHAR(45),
        user_agent TEXT,
        success BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_user_event (user_id, event_type),
        INDEX idx_event_type (event_type),
        INDEX idx_created_at (created_at),
        INDEX idx_success (success)
      )
    `);

    // Create roles table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create role_permissions table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        role_id INT NOT NULL,
        module VARCHAR(100) NOT NULL,
        permission VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        UNIQUE KEY unique_role_module_permission (role_id, module, permission),
        INDEX idx_role_id (role_id),
        INDEX idx_module (module),
        INDEX idx_permission (permission)
      )
    `);

    // Insert default roles if they don't exist
    const [existingRoles] = await connection.query('SELECT COUNT(*) as count FROM roles');
    if (existingRoles[0].count === 0) {
      console.log('Creating default roles...');
      
      // Insert admin role
      const [adminRole] = await connection.query(
        'INSERT INTO roles (name, description) VALUES (?, ?)',
        ['admin', 'Administrator with full access to all features']
      );
      
      // Insert user role
      const [userRole] = await connection.query(
        'INSERT INTO roles (name, description) VALUES (?, ?)',
        ['user', 'Regular user with limited access']
      );
      
      // Insert default permissions for admin role
      const adminPermissions = [
        ['users', 'create'], ['users', 'read'], ['users', 'update'], ['users', 'delete'],
        ['organizations', 'create'], ['organizations', 'read'], ['organizations', 'update'], ['organizations', 'delete'],
        ['domains', 'create'], ['domains', 'read'], ['domains', 'update'], ['domains', 'delete'],
        ['tasks', 'create'], ['tasks', 'read'], ['tasks', 'update'], ['tasks', 'delete'],
        ['reports', 'create'], ['reports', 'read'], ['reports', 'update'], ['reports', 'delete'],
        ['roles', 'create'], ['roles', 'read'], ['roles', 'update'], ['roles', 'delete'],
        ['settings', 'create'], ['settings', 'read'], ['settings', 'update'], ['settings', 'delete']
      ];
      
      for (const [module, permission] of adminPermissions) {
        await connection.query(
          'INSERT INTO role_permissions (role_id, module, permission) VALUES (?, ?, ?)',
          [adminRole.insertId, module, permission]
        );
      }
      
      // Insert default permissions for user role
      const userPermissions = [
        ['organizations', 'read'],
        ['domains', 'read'],
        ['tasks', 'read'], ['tasks', 'update'],
        ['reports', 'read']
      ];
      
      for (const [module, permission] of userPermissions) {
        await connection.query(
          'INSERT INTO role_permissions (role_id, module, permission) VALUES (?, ?, ?)',
          [userRole.insertId, module, permission]
        );
      }
      
      console.log('Default roles and permissions created successfully');
    }

    // Check if admin user exists
    const [adminUsers] = await connection.query(
      'SELECT id FROM users WHERE email = ?',
      ['admin@domain-system.com']
    );

    // Create admin user only if it doesn't exist
    if (adminUsers.length === 0) {
      console.log('Creating admin user...');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(
        'INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
        ['Admin User', 'admin@domain-system.com', hashedPassword, 'admin', 'active']
      );
      console.log('Admin user created successfully');
    } else {
      console.log('Admin user already exists');
    }

    connection.release();
  } catch (error) {
    console.error('Error connecting to the database:', error);
    process.exit(1);
  }
};

// Initialize database on startup
testConnection().catch(console.error);

module.exports = {
  pool,
  testConnection
}; 