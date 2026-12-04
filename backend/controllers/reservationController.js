const Reservation = require('../models/Reservation');
const { getDBStatus } = require('../config/database');
const {
  readRecords,
  appendRecord,
  findRecordById,
  updateRecordById,
  deleteRecordById,
} = require('../utils/jsonStorage');

const JSON_FILE = 'reservations.json';

/**
 * CREATE: New table reservation
 * POST /api/reservations
 */
const createReservation = async (req, res) => {
  try {
    const { name, email, phone, date, time, partySize, seatingPreference, notes, userId } = req.body;

    // Validation
    if (!email || !date || !time || !partySize) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: email, date, time, and party size.',
      });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const reservationData = {
      userId: userId || (req.user ? req.user._id : null),
      name: name ? name.trim() : 'Guest',
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      date,
      time,
      partySize,
      seatingPreference: seatingPreference || 'Indoor',
      notes: notes ? notes.trim() : '',
      status: 'Confirmed',
    };

    // 1. Always persist to local JSON file
    const jsonSaved = await appendRecord(JSON_FILE, reservationData);

    // 2. Persist to MongoDB Atlas if connected
    let mongoSaved = null;
    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      try {
        mongoSaved = await Reservation.create({
          ...reservationData,
          _id: jsonSaved.id.startsWith('rec_') ? undefined : jsonSaved.id,
        });
      } catch (mongoErr) {
        console.error('MongoDB reservation write error (saved to JSON successfully):', mongoErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Table reservation confirmed successfully!',
      data: mongoSaved || jsonSaved,
      storage: {
        jsonFile: true,
        mongoDB: Boolean(mongoSaved),
      },
    });
  } catch (error) {
    console.error('Error creating reservation:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while booking reservation',
      error: error.message,
    });
  }
};

/**
 * READ ALL: Retrieve all reservations
 * GET /api/reservations
 */
const getAllReservations = async (req, res) => {
  try {
    const dbStatus = getDBStatus();
    let records = [];

    if (dbStatus.connected) {
      records = await Reservation.find().sort({ createdAt: -1 });
    } else {
      records = await readRecords(JSON_FILE);
      // Sort newest first
      records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      success: true,
      count: records.length,
      source: dbStatus.connected ? 'MongoDB Atlas' : 'Local JSON File',
      data: records,
    });
  } catch (error) {
    console.error('Error fetching reservations:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching reservations',
      error: error.message,
    });
  }
};

/**
 * READ ONE: Retrieve single reservation by ID
 * GET /api/reservations/:id
 */
const getReservationById = async (req, res) => {
  try {
    const { id } = req.params;
    const dbStatus = getDBStatus();
    let record = null;

    if (dbStatus.connected) {
      try {
        record = await Reservation.findById(id);
      } catch (e) {
        // ID might be custom JSON ID
        record = null;
      }
    }

    if (!record) {
      record = await findRecordById(JSON_FILE, id);
    }

    if (!record) {
      return res.status(404).json({
        success: false,
        message: `Reservation with ID '${id}' not found`,
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error('Error fetching reservation by ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching reservation',
      error: error.message,
    });
  }
};

/**
 * UPDATE: Update existing reservation by ID
 * PUT /api/reservations/:id
 */
const updateReservation = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const dbStatus = getDBStatus();

    // 1. Update in JSON file
    const updatedJson = await updateRecordById(JSON_FILE, id, updateData);

    // 2. Update in MongoDB if connected
    let updatedMongo = null;
    if (dbStatus.connected) {
      try {
        updatedMongo = await Reservation.findByIdAndUpdate(id, updateData, {
          new: true,
          runValidators: true,
        });
      } catch (mongoErr) {
        console.warn('MongoDB update notice:', mongoErr.message);
      }
    }

    if (!updatedJson && !updatedMongo) {
      return res.status(404).json({
        success: false,
        message: `Reservation with ID '${id}' not found to update`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Reservation updated successfully',
      data: updatedMongo || updatedJson,
    });
  } catch (error) {
    console.error('Error updating reservation:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating reservation',
      error: error.message,
    });
  }
};

/**
 * DELETE: Remove reservation by ID
 * DELETE /api/reservations/:id
 */
const deleteReservation = async (req, res) => {
  try {
    const { id } = req.params;
    const dbStatus = getDBStatus();

    // 1. Delete from JSON file
    const deletedJson = await deleteRecordById(JSON_FILE, id);

    // 2. Delete from MongoDB if connected
    let deletedMongo = null;
    if (dbStatus.connected) {
      try {
        deletedMongo = await Reservation.findByIdAndDelete(id);
      } catch (mongoErr) {
        console.warn('MongoDB delete notice:', mongoErr.message);
      }
    }

    if (!deletedJson && !deletedMongo) {
      return res.status(404).json({
        success: false,
        message: `Reservation with ID '${id}' not found to delete`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Reservation with ID '${id}' deleted successfully`,
      data: deletedMongo || deletedJson,
    });
  } catch (error) {
    console.error('Error deleting reservation:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting reservation',
      error: error.message,
    });
  }
};

module.exports = {
  createReservation,
  getAllReservations,
  getReservationById,
  updateReservation,
  deleteReservation,
};
