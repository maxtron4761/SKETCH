const express = require('express');
const router = express.Router();
const {
  saveSubmission,
  getSubmissions,
  getSubmissionById,
  deleteSubmission,
  getJsonReservations,
  saveJsonReservation,
  getJsonOrders,
  saveJsonOrder,
  getJsonContacts,
} = require('../controllers/jsonController');
const { requireAuth, requireStaffOrAdmin } = require('../middleware/auth');

// Master submissions.json endpoints (Protected to prevent exposing customer PII)
router.post('/submissions', saveSubmission);
router.get('/submissions', requireAuth, requireStaffOrAdmin, getSubmissions);
router.get('/submissions/:id', requireAuth, requireStaffOrAdmin, getSubmissionById);
router.delete('/submissions/:id', requireAuth, requireStaffOrAdmin, deleteSubmission);

// Specific JSON files endpoints
router.get('/reservations', requireAuth, requireStaffOrAdmin, getJsonReservations);
router.post('/reservations', saveJsonReservation);

router.get('/orders', requireAuth, requireStaffOrAdmin, getJsonOrders);
router.post('/orders', saveJsonOrder);

router.get('/contacts', requireAuth, requireStaffOrAdmin, getJsonContacts);

module.exports = router;
