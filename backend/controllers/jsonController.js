const {
  readRecords,
  appendRecord,
  findRecordById,
  deleteRecordById,
  updateRecordById,
} = require('../utils/jsonStorage');

/**
 * Save any submission directly into submissions.json
 * POST /api/json/submissions
 */
const saveSubmission = async (req, res) => {
  try {
    const payload = req.body;

    if (!payload || Object.keys(payload).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body cannot be empty.',
      });
    }

    const savedRecord = await appendRecord('submissions.json', {
      ...payload,
      source: 'JSON API Direct Submission',
    });

    return res.status(201).json({
      success: true,
      message: 'Data successfully appended to local submissions.json',
      data: savedRecord,
    });
  } catch (error) {
    console.error('Error saving to JSON file:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to write data to local JSON file',
      error: error.message,
    });
  }
};

/**
 * Fetch all records from submissions.json
 * GET /api/json/submissions
 */
const getSubmissions = async (req, res) => {
  try {
    const records = await readRecords('submissions.json');
    return res.status(200).json({
      success: true,
      count: records.length,
      file: 'data/submissions.json',
      data: records,
    });
  } catch (error) {
    console.error('Error reading JSON file:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to read data from local JSON file',
      error: error.message,
    });
  }
};

/**
 * Fetch single submission by ID
 * GET /api/json/submissions/:id
 */
const getSubmissionById = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await findRecordById('submissions.json', id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: `Submission with ID '${id}' not found in local JSON file.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error('Error reading submission by ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to read submission from JSON file',
      error: error.message,
    });
  }
};

/**
 * Delete a submission from submissions.json by ID
 * DELETE /api/json/submissions/:id
 */
const deleteSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await deleteRecordById('submissions.json', id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: `Submission with ID '${id}' not found in local JSON file.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Submission with ID '${id}' successfully deleted from local JSON file.`,
      data: deleted,
    });
  } catch (error) {
    console.error('Error deleting submission:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete submission from JSON file',
      error: error.message,
    });
  }
};

/**
 * Get reservations from reservations.json
 * GET /api/json/reservations
 */
const getJsonReservations = async (req, res) => {
  try {
    const records = await readRecords('reservations.json');
    return res.status(200).json({
      success: true,
      count: records.length,
      file: 'data/reservations.json',
      data: records,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to read reservations from JSON file',
      error: error.message,
    });
  }
};

/**
 * Save reservation to reservations.json
 * POST /api/json/reservations
 */
const saveJsonReservation = async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.email || !payload.date || !payload.time) {
      return res.status(400).json({
        success: false,
        message: 'Missing required reservation fields (email, date, time).',
      });
    }

    const saved = await appendRecord('reservations.json', payload);
    return res.status(201).json({
      success: true,
      message: 'Reservation saved to reservations.json',
      data: saved,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save reservation to JSON file',
      error: error.message,
    });
  }
};

/**
 * Get orders from orders.json
 * GET /api/json/orders
 */
const getJsonOrders = async (req, res) => {
  try {
    const records = await readRecords('orders.json');
    return res.status(200).json({
      success: true,
      count: records.length,
      file: 'data/orders.json',
      data: records,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to read orders from JSON file',
      error: error.message,
    });
  }
};

/**
 * Save order to orders.json
 * POST /api/json/orders
 */
const saveJsonOrder = async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.items || !payload.customer) {
      return res.status(400).json({
        success: false,
        message: 'Missing required order fields (customer, items).',
      });
    }

    const saved = await appendRecord('orders.json', payload);
    return res.status(201).json({
      success: true,
      message: 'Order saved to orders.json',
      data: saved,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save order to JSON file',
      error: error.message,
    });
  }
};

/**
 * Get contacts from contacts.json
 * GET /api/json/contacts
 */
const getJsonContacts = async (req, res) => {
  try {
    const records = await readRecords('contacts.json');
    return res.status(200).json({
      success: true,
      count: records.length,
      file: 'data/contacts.json',
      data: records,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to read contacts from JSON file',
      error: error.message,
    });
  }
};

module.exports = {
  saveSubmission,
  getSubmissions,
  getSubmissionById,
  deleteSubmission,
  getJsonReservations,
  saveJsonReservation,
  getJsonOrders,
  saveJsonOrder,
  getJsonContacts,
};
