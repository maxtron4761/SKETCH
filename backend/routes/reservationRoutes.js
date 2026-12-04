const express = require('express');
const router = express.Router();
const {
  createReservation,
  getAllReservations,
  getReservationById,
  updateReservation,
  deleteReservation,
} = require('../controllers/reservationController');

// CREATE: Book new table
router.post('/', createReservation);

// READ ALL: Get all reservations
router.get('/', getAllReservations);

// READ ONE: Get reservation by ID
router.get('/:id', getReservationById);

// UPDATE: Update reservation by ID
router.put('/:id', updateReservation);

// DELETE: Delete reservation by ID
router.delete('/:id', deleteReservation);

module.exports = router;
