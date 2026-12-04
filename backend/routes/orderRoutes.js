const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
} = require('../controllers/orderController');
const { requireAuth, requireStaffOrAdmin } = require('../middleware/auth');

// CREATE: Place order (Authentication Strictly Required)
router.post('/', requireAuth, createOrder);

// READ: Past orders belonging only to authenticated user
router.get('/my-orders', requireAuth, getMyOrders);

// READ ALL: All orders for staff portal / manager (Staff/Admin Authorization Strictly Required)
router.get('/', requireAuth, requireStaffOrAdmin, getAllOrders);

// READ ONE: Get specific order by ID or orderNumber (Authorization Protected)
router.get('/:id', requireAuth, getOrderById);

// UPDATE: Update order by ID or orderNumber (Auth & Ownership/Role Protected)
router.put('/:id', requireAuth, updateOrder);
router.patch('/:id', requireAuth, updateOrder);

// DELETE: Delete order by ID or orderNumber (Auth & Ownership/Role Protected)
router.delete('/:id', requireAuth, deleteOrder);

module.exports = router;
