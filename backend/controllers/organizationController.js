const { pool } = require('../config/database');
const { logActivity } = require('../utils/logUtil');

const organizationController = {
  getAllOrganizations: async (req, res) => {
    try {
      const [organizations] = await pool.query('SELECT * FROM organizations ORDER BY created_at DESC');
      res.json(organizations);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      res.status(500).json({ message: 'Error fetching organizations' });
    }
  },

  getOrganizationById: async (req, res) => {
    try {
      const [organizations] = await pool.query('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
      if (organizations.length === 0) {
        return res.status(404).json({ message: 'Organization not found' });
      }
      res.json(organizations[0]);
    } catch (error) {
      console.error('Error fetching organization:', error);
      res.status(500).json({ message: 'Error fetching organization' });
    }
  },

  createOrganization: async (req, res) => {
    try {
      const { name, contact_person, email, phone, status, description } = req.body;
      const { id: userId, name: userName } = req.user;

      const [nameDuplicates] = await pool.query('SELECT id FROM organizations WHERE LOWER(name) = LOWER(?)', [name]);
      if (nameDuplicates.length > 0) return res.status(400).json({ message: 'Organization name already exists.' });

      const [emailDuplicates] = await pool.query('SELECT id FROM organizations WHERE LOWER(email) = LOWER(?)', [email]);
      if (emailDuplicates.length > 0) return res.status(400).json({ message: 'Email address already exists.' });
      
      const [result] = await pool.query(
        'INSERT INTO organizations (name, contact_person, email, phone, status, description) VALUES (?, ?, ?, ?, ?, ?)',
        [name, contact_person, email, phone, status || 'active', description]
      );
      const newOrgId = result.insertId;
      await logActivity('organization', newOrgId, 'create', userId, userName, `Organization "${name}" created.`);
      
      const [newOrganization] = await pool.query('SELECT * FROM organizations WHERE id = ?', [newOrgId]);
      res.status(201).json(newOrganization[0]);
    } catch (error) {
      console.error('Error creating organization:', error);
      res.status(500).json({ message: 'Error creating organization' });
    }
  },

  updateOrganization: async (req, res) => {
    try {
      const { name, contact_person, email, phone, status, description } = req.body;
      const { id } = req.params;
      const { id: userId, name: userName } = req.user;

      const [existing] = await pool.query('SELECT * FROM organizations WHERE id = ?', [id]);
      if (existing.length === 0) return res.status(404).json({ message: 'Organization not found.' });
      const oldOrg = existing[0];
      
      const changes = [];
      if (oldOrg.name !== name) changes.push({ field: 'Name', old: oldOrg.name, new: name });
      if (oldOrg.contact_person !== contact_person) changes.push({ field: 'Contact Person', old: oldOrg.contact_person, new: contact_person });
      if (oldOrg.email !== email) changes.push({ field: 'Email', old: oldOrg.email, new: email });
      if (oldOrg.phone !== phone) changes.push({ field: 'Phone', old: oldOrg.phone, new: phone });
      if (oldOrg.status !== status) changes.push({ field: 'Status', old: oldOrg.status, new: status });
      if (oldOrg.description !== description) changes.push({ field: 'Description', old: oldOrg.description, new: description });

      if (changes.length === 0) {
        const [updatedOrganization] = await pool.query('SELECT * FROM organizations WHERE id = ?', [id]);
        return res.json(updatedOrganization[0]);
      }

      await pool.query(
        'UPDATE organizations SET name = ?, contact_person = ?, email = ?, phone = ?, status = ?, description = ? WHERE id = ?',
        [name, contact_person, email, phone, status, description, id]
      );

      await logActivity('organization', id, 'update', userId, userName, JSON.stringify(changes));
      
      const [updatedOrganization] = await pool.query('SELECT * FROM organizations WHERE id = ?', [id]);
      res.json(updatedOrganization[0]);
    } catch (error) {
      console.error('Error updating organization:', error);
      res.status(500).json({ message: 'Error updating organization' });
    }
  },

  deleteOrganization: async (req, res) => {
    try {
        const { id } = req.params;
        const { id: userId, name: userName } = req.user;

        const [org] = await pool.query('SELECT name FROM organizations WHERE id = ?', [id]);
        if (org.length === 0) return res.status(404).json({ message: 'Organization not found' });
        const orgName = org[0].name;
        
        const [result] = await pool.query('DELETE FROM organizations WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Organization not found' });
        }
        await logActivity('organization', id, 'delete', userId, userName, `Organization "${orgName}" deleted.`);
        res.json({ message: 'Organization deleted successfully' });
    } catch (error) {
        console.error('Error deleting organization:', error);
        res.status(500).json({ message: 'Error deleting organization' });
    }
  },
  
  getOrganizationStats: async (req, res) => {
    try {
      const [domains] = await pool.query('SELECT COUNT(*) as total_domains FROM domains WHERE organization_id = ?', [req.params.id]);
      res.json({ domains: domains[0] });
    } catch (error) {
      console.error('Get organization stats error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  },

  getOrganizationHistory: async (req, res) => {
    try {
      const { id } = req.params;
      const [history] = await pool.query(
        "SELECT * FROM activity_logs WHERE entity_type = 'organization' AND entity_id = ? ORDER BY created_at DESC",
        [id]
      );
      res.json(history);
    } catch (error) {
      console.error('Error fetching organization history:', error);
      res.status(500).json({ message: 'Error fetching organization history' });
    }
  },
};

module.exports = organizationController; 