const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { calculateDomainStatus } = require('../utils/domainUtils');
const { authenticateToken } = require('../middleware/auth');
const { 
  requireRead, 
  requireCreate, 
  requireUpdate, 
  requireDelete,
  requireExport,
  requireEmail,
  requireHistory 
} = require('../middleware/permissions');

// Helper function to check for duplicate domain name or invoice number
const checkDuplicateDomain = async (domainName, invoiceNumber, excludeId = null) => {
  try {
    const connection = await pool.getConnection();
    try {
      // Check for duplicate domain name
      let domainQuery = 'SELECT id, domain_name FROM domains WHERE domain_name = ?';
      let domainParams = [domainName];
      
      if (excludeId) {
        domainQuery += ' AND id != ?';
        domainParams.push(excludeId);
      }
      
      const [domainDuplicates] = await connection.query(domainQuery, domainParams);

      // Check for duplicate invoice number
      let invoiceQuery = 'SELECT id, invoice_number FROM domains WHERE invoice_number = ?';
      let invoiceParams = [invoiceNumber];
      
      if (excludeId) {
        invoiceQuery += ' AND id != ?';
        invoiceParams.push(excludeId);
      }
      
      const [invoiceDuplicates] = await connection.query(invoiceQuery, invoiceParams);

      return {
        domainDuplicates,
        invoiceDuplicates
      };
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error checking duplicate domain:', error);
    throw error;
  }
};

// Get all domains
router.get('/', authenticateToken, requireRead('domains'), async (req, res) => {
  try {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(`
        SELECT d.*, o.name as organization_name 
        FROM domains d 
        LEFT JOIN organizations o ON d.organization_id = o.id
        ORDER BY d.created_at DESC
      `);
      res.json(rows);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching domains:', error);
    res.status(500).json({ message: 'Error fetching domains' });
  }
});

// Get domain by ID
router.get('/:id', authenticateToken, requireRead('domains'), async (req, res) => {
  try {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(`
        SELECT d.*, o.name as organization_name 
        FROM domains d 
        LEFT JOIN organizations o ON d.organization_id = o.id 
        WHERE d.id = ?
      `, [req.params.id]);

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Domain not found' });
      }

      res.json(rows[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fetching domain:', error);
    res.status(500).json({ message: 'Error fetching domain' });
  }
});

// Create new domain
router.post('/', authenticateToken, requireCreate('domains'), async (req, res) => {
  try {
    const {
      domain_name,
      registrar,
      invoice_number,
      purchase_date,
      expiry_date,
      organization_id,
      notes
    } = req.body;

    // Validate required fields
    if (!domain_name || !registrar || !invoice_number || !purchase_date || !expiry_date || !organization_id) {
      return res.status(400).json({ 
        message: 'All fields are required',
        details: {
          domain_name: !domain_name ? 'Domain name is required' : null,
          registrar: !registrar ? 'Registrar is required' : null,
          invoice_number: !invoice_number ? 'Invoice number is required' : null,
          purchase_date: !purchase_date ? 'Purchase date is required' : null,
          expiry_date: !expiry_date ? 'Expiry date is required' : null,
          organization_id: !organization_id ? 'Organization is required' : null
        }
      });
    }

    // Validate dates
    const purchaseDate = new Date(purchase_date);
    const expiryDate = new Date(expiry_date);
    
    if (isNaN(purchaseDate.getTime()) || isNaN(expiryDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    if (expiryDate < purchaseDate) {
      return res.status(400).json({ message: 'Expiry date cannot be before purchase date' });
    }

    // Check for duplicates
    const duplicates = await checkDuplicateDomain(domain_name, invoice_number);
    if (duplicates.domainDuplicates.length > 0 || duplicates.invoiceDuplicates.length > 0) {
      const errors = {};
      if (duplicates.domainDuplicates.length > 0) {
        errors.domain_name = 'This domain name is already registered';
      }
      if (duplicates.invoiceDuplicates.length > 0) {
        errors.invoice_number = 'This invoice number is already registered';
      }
      return res.status(400).json({ message: 'Duplicate entry found', details: errors });
    }

    const connection = await pool.getConnection();
    try {
      // Calculate initial status
      const status = calculateDomainStatus(expiry_date);

      const [result] = await connection.query(`
        INSERT INTO domains (
          domain_name, registrar, invoice_number, 
          purchase_date, expiry_date, status, 
          organization_id, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        domain_name, registrar, invoice_number,
        purchase_date, expiry_date, status,
        organization_id, notes || null
      ]);

      const [newDomain] = await connection.query(`
        SELECT d.*, o.name as organization_name 
        FROM domains d 
        LEFT JOIN organizations o ON d.organization_id = o.id 
        WHERE d.id = ?
      `, [result.insertId]);

      res.status(201).json(newDomain[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error creating domain:', error);
    res.status(500).json({ message: 'Error creating domain' });
  }
});

// Update domain
router.put('/:id', authenticateToken, requireUpdate('domains'), async (req, res) => {
  try {
    const {
      domain_name,
      registrar,
      invoice_number,
      purchase_date,
      expiry_date,
      organization_id,
      notes
    } = req.body;

    // Validate required fields
    if (!domain_name || !registrar || !invoice_number || !purchase_date || !expiry_date || !organization_id) {
      return res.status(400).json({ 
        message: 'All fields are required',
        details: {
          domain_name: !domain_name ? 'Domain name is required' : null,
          registrar: !registrar ? 'Registrar is required' : null,
          invoice_number: !invoice_number ? 'Invoice number is required' : null,
          purchase_date: !purchase_date ? 'Purchase date is required' : null,
          expiry_date: !expiry_date ? 'Expiry date is required' : null,
          organization_id: !organization_id ? 'Organization is required' : null
        }
      });
    }

    // Validate dates
    const purchaseDate = new Date(purchase_date);
    const expiryDate = new Date(expiry_date);
    
    if (isNaN(purchaseDate.getTime()) || isNaN(expiryDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    if (expiryDate < purchaseDate) {
      return res.status(400).json({ message: 'Expiry date cannot be before purchase date' });
    }

    const connection = await pool.getConnection();
    try {
      // First check if the domain exists
      const [existingDomain] = await connection.query(
        'SELECT id FROM domains WHERE id = ?',
        [req.params.id]
      );

      if (existingDomain.length === 0) {
        return res.status(404).json({ message: 'Domain not found' });
      }

      // Check for duplicates excluding current domain
      const { domainDuplicates, invoiceDuplicates } = await checkDuplicateDomain(domain_name, invoice_number, req.params.id);
      
      const errors = {};
      if (domainDuplicates.length > 0) {
        errors.domain_name = 'This domain name is already registered';
      }
      if (invoiceDuplicates.length > 0) {
        errors.invoice_number = 'This invoice number is already registered';
      }

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ message: 'Duplicate entry found', details: errors });
      }

      // Calculate new status
      const status = calculateDomainStatus(expiry_date);

      // Update the domain
      await connection.query(`
        UPDATE domains 
        SET domain_name = ?, registrar = ?, invoice_number = ?,
            purchase_date = ?, expiry_date = ?, status = ?,
            organization_id = ?, notes = ?
        WHERE id = ?
      `, [
        domain_name, registrar, invoice_number,
        purchase_date, expiry_date, status,
        organization_id, notes || null,
        req.params.id
      ]);

      // Get the updated domain with organization name
      const [updatedDomain] = await connection.query(`
        SELECT d.*, o.name as organization_name 
        FROM domains d 
        LEFT JOIN organizations o ON d.organization_id = o.id 
        WHERE d.id = ?
      `, [req.params.id]);

      res.json(updatedDomain[0]);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error updating domain:', error);
    res.status(500).json({ message: 'Error updating domain' });
  }
});

// Delete domain
router.delete('/:id', authenticateToken, requireDelete('domains'), async (req, res) => {
  try {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.query('DELETE FROM domains WHERE id = ?', [req.params.id]);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Domain not found' });
      }

      res.json({ message: 'Domain deleted successfully' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error deleting domain:', error);
    res.status(500).json({ message: 'Error deleting domain' });
  }
});

module.exports = router; 