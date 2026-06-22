const { pool } = require('../config/database');
const { logActivity } = require('../utils/logUtil');

const registrarController = {
  // Get all registrars
  getAllRegistrars: async (req, res) => {
    try {
      const [registrars] = await pool.query('SELECT * FROM registrars ORDER BY name ASC');
      res.json(registrars);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch registrars', details: error.message });
    }
  },

  // Get a single registrar by ID
  getRegistrarById: async (req, res) => {
    try {
      const { id } = req.params;
      const [registrars] = await pool.query('SELECT * FROM registrars WHERE id = ?', [id]);
      if (registrars.length === 0) {
        return res.status(404).json({ error: 'Registrar not found' });
      }
      res.json(registrars[0]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch registrar', details: error.message });
    }
  },

  // Create a new registrar
  createRegistrar: async (req, res) => {
    try {
      const { name, contact_person, email, phone, notes, status } = req.body;
      const { id: userId, name: userName } = req.user;
      console.log('Creating registrar with data:', { name, contact_person, email, phone, notes, status });
      
      if (!name) return res.status(400).json({ error: 'Name is required' });
      
      // Try with status column first, fallback to without status if it doesn't exist
      let result;
      try {
        result = await pool.query(
          'INSERT INTO registrars (name, contact_person, email, phone, notes, status) VALUES (?, ?, ?, ?, ?, ?)',
          [name, contact_person, email, phone, notes, status || 'active']
        );
      } catch (statusError) {
        console.log('Status column not found, trying without status...');
        result = await pool.query(
          'INSERT INTO registrars (name, contact_person, email, phone, notes) VALUES (?, ?, ?, ?, ?)',
          [name, contact_person, email, phone, notes]
        );
      }
      
      console.log('Insert result:', result);
      
      const newRegistrarId = result.insertId;
      await logActivity('registrar', newRegistrarId, 'create', userId, userName, `Registrar "${name}" created.`);
      
      const [registrars] = await pool.query('SELECT * FROM registrars WHERE id = ?', [newRegistrarId]);
      res.status(201).json(registrars[0]);
    } catch (error) {
      console.error('Error creating registrar:', error);
      res.status(500).json({ error: 'Failed to create registrar', details: error.message });
    }
  },

  // Update a registrar
  updateRegistrar: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, contact_person, email, phone, notes, status } = req.body;
      const { id: userId, name: userName } = req.user;
      console.log('Updating registrar with data:', { id, name, contact_person, email, phone, notes, status });

      // Get existing registrar data for comparison
      const [existing] = await pool.query('SELECT * FROM registrars WHERE id = ?', [id]);
      if (existing.length === 0) return res.status(404).json({ error: 'Registrar not found.' });
      const oldRegistrar = existing[0];
      
      const changes = [];
      if (oldRegistrar.name !== name) changes.push({ field: 'Name', old: oldRegistrar.name, new: name });
      if (oldRegistrar.contact_person !== contact_person) changes.push({ field: 'Contact Person', old: oldRegistrar.contact_person, new: contact_person });
      if (oldRegistrar.email !== email) changes.push({ field: 'Email', old: oldRegistrar.email, new: email });
      if (oldRegistrar.phone !== phone) changes.push({ field: 'Phone', old: oldRegistrar.phone, new: phone });
      if (oldRegistrar.notes !== notes) changes.push({ field: 'Notes', old: oldRegistrar.notes, new: notes });

      if (changes.length === 0) {
        const [updatedRegistrar] = await pool.query('SELECT * FROM registrars WHERE id = ?', [id]);
        return res.json(updatedRegistrar[0]);
      }
      
      // Try with status column first, fallback to without status if it doesn't exist
      let result;
      try {
        result = await pool.query(
          'UPDATE registrars SET name = ?, contact_person = ?, email = ?, phone = ?, notes = ?, status = ? WHERE id = ?',
          [name, contact_person, email, phone, notes, status, id]
        );
      } catch (statusError) {
        console.log('Status column not found, trying without status...');
        result = await pool.query(
          'UPDATE registrars SET name = ?, contact_person = ?, email = ?, phone = ?, notes = ? WHERE id = ?',
          [name, contact_person, email, phone, notes, id]
        );
      }
      
      console.log('Update result:', result);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Registrar not found' });
      }

      await logActivity('registrar', id, 'update', userId, userName, JSON.stringify(changes));
      
      const [registrars] = await pool.query('SELECT * FROM registrars WHERE id = ?', [id]);
      res.json(registrars[0]);
    } catch (error) {
      console.error('Error updating registrar:', error);
      res.status(500).json({ error: 'Failed to update registrar', details: error.message });
    }
  },

  // Delete a registrar
  deleteRegistrar: async (req, res) => {
    try {
      const { id } = req.params;
      const { id: userId, name: userName } = req.user;

      const [registrar] = await pool.query('SELECT name FROM registrars WHERE id = ?', [id]);
      if (registrar.length === 0) return res.status(404).json({ message: 'Registrar not found' });
      const registrarName = registrar[0].name;
      
      const [result] = await pool.query('DELETE FROM registrars WHERE id = ?', [id]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Registrar not found' });
      }
      await logActivity('registrar', id, 'delete', userId, userName, `Registrar "${registrarName}" deleted.`);
      res.json({ message: 'Registrar deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete registrar', details: error.message });
    }
  },

  // Get registrar history
  getRegistrarHistory: async (req, res) => {
    try {
      const { id } = req.params;
      const [history] = await pool.query(
        "SELECT * FROM activity_logs WHERE entity_type = 'registrar' AND entity_id = ? ORDER BY created_at DESC",
        [id]
      );
      res.json(history);
    } catch (error) {
      console.error('Error fetching registrar history:', error);
      res.status(500).json({ message: 'Error fetching registrar history' });
    }
  },
};

module.exports = registrarController; 