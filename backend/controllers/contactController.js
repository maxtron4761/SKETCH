const Contact = require('../models/Contact');
const { getDBStatus } = require('../config/database');
const {
  readRecords,
  appendRecord,
  findRecordById,
  updateRecordById,
  deleteRecordById,
} = require('../utils/jsonStorage');

const JSON_FILE = 'contacts.json';

/**
 * CREATE: Send a contact / inquiry message
 * POST /api/contact
 */
const submitContactMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and message are required fields.',
      });
    }

    const contactData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject ? subject.trim() : 'General Inquiry',
      message: message.trim(),
    };

    // 1. Save in local JSON
    const jsonSaved = await appendRecord(JSON_FILE, contactData);

    // 2. Save in MongoDB if connected
    let mongoSaved = null;
    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      try {
        mongoSaved = await Contact.create({
          ...contactData,
          _id: jsonSaved.id.startsWith('rec_') ? undefined : jsonSaved.id,
        });
      } catch (err) {
        console.warn('MongoDB contact write notice:', err.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! The Sketch Cafe team has received your message.',
      data: mongoSaved || jsonSaved,
      storage: {
        jsonFile: true,
        mongoDB: Boolean(mongoSaved),
      },
    });
  } catch (error) {
    console.error('Error submitting contact message:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while submitting your inquiry',
      error: error.message,
    });
  }
};

/**
 * READ ALL: Get all contact messages
 * GET /api/contact
 */
const getAllContactMessages = async (req, res) => {
  try {
    const dbStatus = getDBStatus();
    let records = [];

    if (dbStatus.connected) {
      records = await Contact.find().sort({ createdAt: -1 });
    } else {
      records = await readRecords(JSON_FILE);
      records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      success: true,
      count: records.length,
      source: dbStatus.connected ? 'MongoDB Atlas' : 'Local JSON File',
      data: records,
    });
  } catch (error) {
    console.error('Error fetching contact messages:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching messages',
      error: error.message,
    });
  }
};

/**
 * READ ONE: Get single contact message by ID
 * GET /api/contact/:id
 */
const getContactById = async (req, res) => {
  try {
    const { id } = req.params;
    const dbStatus = getDBStatus();
    let record = null;

    if (dbStatus.connected) {
      try {
        record = await Contact.findById(id);
      } catch (e) {
        record = null;
      }
    }

    if (!record) {
      record = await findRecordById(JSON_FILE, id);
    }

    if (!record) {
      return res.status(404).json({
        success: false,
        message: `Contact message with ID '${id}' not found`,
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error('Error fetching contact message by ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching contact message',
      error: error.message,
    });
  }
};

/**
 * UPDATE: Update contact message status/details
 * PUT /api/contact/:id
 */
const updateContactMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const dbStatus = getDBStatus();

    const updatedJson = await updateRecordById(JSON_FILE, id, updateData);
    let updatedMongo = null;
    if (dbStatus.connected) {
      try {
        updatedMongo = await Contact.findByIdAndUpdate(id, updateData, {
          new: true,
          runValidators: true,
        });
      } catch (err) {}
    }

    if (!updatedJson && !updatedMongo) {
      return res.status(404).json({
        success: false,
        message: `Contact message with ID '${id}' not found to update`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Contact message updated successfully',
      data: updatedMongo || updatedJson,
    });
  } catch (error) {
    console.error('Error updating contact message:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating contact message',
      error: error.message,
    });
  }
};

/**
 * DELETE: Delete contact message
 * DELETE /api/contact/:id
 */
const deleteContactMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const dbStatus = getDBStatus();

    const deletedJson = await deleteRecordById(JSON_FILE, id);
    let deletedMongo = null;
    if (dbStatus.connected) {
      try {
        deletedMongo = await Contact.findByIdAndDelete(id);
      } catch (err) {}
    }

    if (!deletedJson && !deletedMongo) {
      return res.status(404).json({
        success: false,
        message: `Contact message '${id}' not found`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Contact message deleted successfully',
      data: deletedMongo || deletedJson,
    });
  } catch (error) {
    console.error('Error deleting contact message:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting message',
      error: error.message,
    });
  }
};

module.exports = {
  submitContactMessage,
  getAllContactMessages,
  getContactById,
  updateContactMessage,
  deleteContactMessage,
};
