-- Organizations table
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
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Role permissions table
CREATE TABLE IF NOT EXISTS role_permissions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  role_id INT NOT NULL,
  module VARCHAR(50) NOT NULL,
  permission VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_role_module_permission (role_id, module, permission),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

-- Registrars table
CREATE TABLE IF NOT EXISTS registrars (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  notes TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Domains table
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
);

-- Domain notifications table
CREATE TABLE IF NOT EXISTS domain_notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  domain_id INT NOT NULL,
  notification_type ENUM('email', 'in_app') NOT NULL,
  notification_date TIMESTAMP NOT NULL,
  is_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
);

-- Tasks table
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
);

-- Task history table
CREATE TABLE IF NOT EXISTS task_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  task_id INT NOT NULL,
  action VARCHAR(50) NOT NULL,
  user_id INT,
  user_name VARCHAR(255),
  details TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Time logs table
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
);

-- Drop the old activity_log table if it exists
DROP TABLE IF EXISTS activity_log;

-- Activity log table
CREATE TABLE IF NOT EXISTS activity_logs (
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
  INDEX idx_created (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_domains_expiry ON domains(expiry_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_time_logs_date ON time_logs(date);
CREATE INDEX IF NOT EXISTS idx_org_name ON organizations(name);
CREATE INDEX IF NOT EXISTS idx_org_status ON organizations(status);
CREATE INDEX IF NOT EXISTS idx_org_email ON organizations(email);
CREATE INDEX IF NOT EXISTS idx_tasks_organization ON tasks(organization_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_user ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON activity_logs(entity_type, entity_id);

-- Insert default organization
INSERT IGNORE INTO organizations (name) VALUES ('Default Organization');

-- Insert default admin user (password: admin123)
INSERT IGNORE INTO users (name, email, password, role, status)
VALUES (
  'Admin User',
  'admin@domain-system.com',
  '$2a$10$X7UrH5YxX5YxX5YxX5YxX.5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Yx',
  'admin',
  'active'
);

-- Insert default roles
INSERT IGNORE INTO roles (name, description) VALUES 
('admin', 'Full system administrator with all permissions'),
('user', 'Standard user with limited permissions'),
('manager', 'Manager with elevated permissions');

-- Insert default admin permissions
INSERT IGNORE INTO role_permissions (role_id, module, permission) 
SELECT r.id, m.module, p.permission
FROM roles r
CROSS JOIN (
  SELECT 'dashboard' as module UNION ALL
  SELECT 'organizations' UNION ALL
  SELECT 'registrars' UNION ALL
  SELECT 'domains' UNION ALL
  SELECT 'tasks' UNION ALL
  SELECT 'users' UNION ALL
  SELECT 'roles' UNION ALL
  SELECT 'time_logs'
) m
CROSS JOIN (
  SELECT 'read' as permission UNION ALL
  SELECT 'write' UNION ALL
  SELECT 'delete'
) p
WHERE r.name = 'admin';

-- Insert default user permissions (read only for most modules)
INSERT IGNORE INTO role_permissions (role_id, module, permission) 
SELECT r.id, m.module, 'read' as permission
FROM roles r
CROSS JOIN (
  SELECT 'dashboard' as module UNION ALL
  SELECT 'organizations' UNION ALL
  SELECT 'registrars' UNION ALL
  SELECT 'domains' UNION ALL
  SELECT 'tasks' UNION ALL
  SELECT 'time_logs'
) m
WHERE r.name = 'user';

-- Insert manager permissions (read and write for most modules)
INSERT IGNORE INTO role_permissions (role_id, module, permission) 
SELECT r.id, m.module, p.permission
FROM roles r
CROSS JOIN (
  SELECT 'dashboard' as module UNION ALL
  SELECT 'organizations' UNION ALL
  SELECT 'registrars' UNION ALL
  SELECT 'domains' UNION ALL
  SELECT 'tasks' UNION ALL
  SELECT 'time_logs'
) m
CROSS JOIN (
  SELECT 'read' as permission UNION ALL
  SELECT 'write'
) p
WHERE r.name = 'manager'; 

-- SMTP Settings table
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
);

-- Insert default SMTP settings (you can update these with your actual values)
INSERT IGNORE INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) 
VALUES ('smtp.gmail.com', 587, 'your-email@gmail.com', 'your-app-password', 'your-email@gmail.com', 'admin@yourdomain.com'); 