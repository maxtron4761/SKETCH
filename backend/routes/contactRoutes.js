const express = require('express');
const router = express.Router();
const {
  submitContactMessage,
  getAllContactMessages,
  getContactById,
  updateContactMessage,
  deleteContactMessage,
} = require('../controllers/contactController');

router.post('/', submitContactMessage);
router.get('/', getAllContactMessages);
router.get('/:id', getContactById);
router.put('/:id', updateContactMessage);
router.delete('/:id', deleteContactMessage);

module.exports = router;
