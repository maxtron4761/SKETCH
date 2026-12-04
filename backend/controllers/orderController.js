const Order = require('../models/Order');
const { getDBStatus } = require('../config/database');
const { validateAndCalculateOrder } = require('../config/menuCatalog');
const {
  readRecords,
  appendRecord,
  updateRecordById,
  deleteRecordById,
} = require('../utils/jsonStorage');

const JSON_FILE = 'orders.json';

const generateOrderNumber = () => {
  return `SC-${Math.floor(10000 + Math.random() * 90000)}`;
};

/**
 * Shared helper: Find order across MongoDB Atlas and backend/data/orders.json
 * Uses orderNumber, MongoDB ObjectId (_id), or local JSON ID (id)
 * Resolves the canonical orderNumber for consistent cross-storage operations
 */
const findOrderAcrossStores = async (identifier) => {
  if (!identifier) return null;

  const dbStatus = getDBStatus();
  let mongoOrder = null;
  let jsonOrder = null;

  // 1. Check MongoDB Atlas if connected
  if (dbStatus.connected) {
    try {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(identifier));
      mongoOrder = await Order.findOne({
        $or: [
          { orderNumber: String(identifier) },
          ...(isObjectId ? [{ _id: String(identifier) }] : []),
        ],
      });
    } catch (err) {
      console.warn('MongoDB findOrder notice:', err.message);
    }
  }

  // 2. Check local JSON storage
  const jsonOrders = await readRecords(JSON_FILE);
  jsonOrder =
    jsonOrders.find(
      (o) =>
        String(o.orderNumber) === String(identifier) ||
        String(o.id) === String(identifier) ||
        String(o._id) === String(identifier)
    ) || null;

  // Cross-resolve if found in one store but not the other
  if (mongoOrder && !jsonOrder) {
    jsonOrder = jsonOrders.find((o) => o.orderNumber === mongoOrder.orderNumber) || null;
  }
  if (!mongoOrder && jsonOrder && dbStatus.connected) {
    try {
      mongoOrder = await Order.findOne({ orderNumber: jsonOrder.orderNumber });
    } catch (err) {
      console.warn('MongoDB cross-find notice:', err.message);
    }
  }

  if (!mongoOrder && !jsonOrder) {
    return null;
  }

  const primaryOrder = mongoOrder || jsonOrder;
  const canonicalOrderNumber =
    (mongoOrder && mongoOrder.orderNumber) ||
    (jsonOrder && jsonOrder.orderNumber) ||
    (primaryOrder && primaryOrder.orderNumber);

  return {
    order: primaryOrder,
    mongoOrder,
    jsonOrder,
    orderNumber: canonicalOrderNumber,
  };
};

/**
 * Access Control Helper: Check if user has permission to access or modify this order
 * Staff and administrators can access any order
 * Ordinary customers can only access orders they placed
 */
const canUserAccessOrder = (user, order) => {
  if (!user || !order) return false;
  if (user.role === 'admin' || user.role === 'staff') return true;

  const orderUserId = order.userId ? String(order.userId) : null;
  const currentUserId = user.id ? String(user.id) : null;

  const userIdMatches = currentUserId && orderUserId && orderUserId === currentUserId;
  const userEmailMatches =
    user.email &&
    order.customer &&
    order.customer.email &&
    order.customer.email.toLowerCase() === user.email.toLowerCase();

  return Boolean(userIdMatches || userEmailMatches);
};

/**
 * CREATE: Place a new order
 * POST /api/orders
 * Protected by requireAuth
 */
const createOrder = async (req, res) => {
  try {
    const { customer, items, couponCode } = req.body;

    // req.user is guaranteed by requireAuth
    const userId = req.user.id;
    const userEmail = req.user.email;
    const userName = req.user.name;
    const userPhone = req.user.phone || (customer && customer.phone) || '';

    // Customer info validation
    const customerName = (customer && customer.name) || userName || 'Valued Customer';
    const customerEmail = (customer && customer.email) || userEmail;
    const customerPhone = (customer && customer.phone) || userPhone;

    if (!customerPhone || customerPhone.trim().length < 8) {
      return res.status(400).json({
        success: false,
        message: 'A valid mobile number (at least 8 digits) is required for order updates.',
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order items are required and must not be empty.',
      });
    }

    // Trusted pricing validation through backend catalog
    let calculation;
    try {
      calculation = validateAndCalculateOrder(items, couponCode);
    } catch (valErr) {
      return res.status(400).json({
        success: false,
        message: valErr.message,
      });
    }

    const { verifiedItems, subtotal, discount, tax, total } = calculation;
    const orderNumber = generateOrderNumber();

    const orderData = {
      id: orderNumber, // Use orderNumber as the shared primary identifier in JSON
      orderNumber,
      userId,
      customer: {
        name: customerName.trim(),
        email: customerEmail.trim().toLowerCase(),
        phone: customerPhone.trim(),
      },
      location: 'Sketch Cafe Counter 01, BML Munjal University',
      items: verifiedItems,
      subtotal,
      tax,
      discount,
      couponCode: couponCode ? couponCode.trim().toUpperCase() : '',
      total,
      status: 'Received',
    };

    // 1. Always save in local JSON
    const jsonSaved = await appendRecord(JSON_FILE, orderData);

    // 2. Save in MongoDB Atlas if connected
    let mongoSaved = null;
    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      try {
        mongoSaved = await Order.create({
          ...orderData,
        });
      } catch (mongoErr) {
        console.warn('MongoDB order write notice (saved to JSON):', mongoErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: mongoSaved || jsonSaved,
      storage: {
        jsonFile: true,
        mongoDB: Boolean(mongoSaved),
      },
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while placing order',
      error: error.message,
    });
  }
};

/**
 * READ ALL: For current authenticated user only
 * GET /api/orders/my-orders
 * Protected by requireAuth
 */
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const userEmail = (req.user.email || '').toLowerCase();
    const dbStatus = getDBStatus();
    let records = [];

    if (dbStatus.connected) {
      try {
        records = await Order.find({
          $or: [{ userId }, { 'customer.email': userEmail }],
        }).sort({ createdAt: -1 });
      } catch (err) {
        console.warn('MongoDB find my-orders notice:', err.message);
      }
    }

    if (!records || records.length === 0) {
      const allOrders = await readRecords(JSON_FILE);
      records = allOrders.filter(
        (o) =>
          String(o.userId) === String(userId) ||
          (o.customer && o.customer.email && o.customer.email.toLowerCase() === userEmail)
      );
      records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      success: true,
      count: records.length,
      orders: records,
      data: records,
    });
  } catch (error) {
    console.error('Error fetching my-orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while retrieving your past orders',
      error: error.message,
    });
  }
};

/**
 * READ ALL: For staff and administrators only
 * GET /api/orders
 * Protected by requireAuth and requireStaffOrAdmin
 */
const getAllOrders = async (req, res) => {
  try {
    // Double check role protection
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'staff')) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Staff or administrator credentials required.',
      });
    }

    const dbStatus = getDBStatus();
    let records = [];

    if (dbStatus.connected) {
      try {
        records = await Order.find().sort({ createdAt: -1 });
      } catch (err) {
        console.warn('MongoDB getAllOrders notice:', err.message);
      }
    }

    if (!records || records.length === 0) {
      records = await readRecords(JSON_FILE);
      records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      success: true,
      count: records.length,
      source: dbStatus.connected && records.length > 0 ? 'MongoDB Atlas' : 'Local JSON File',
      data: records,
    });
  } catch (error) {
    console.error('Error fetching all orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching orders',
      error: error.message,
    });
  }
};

/**
 * READ ONE: Retrieve single order by ID or orderNumber
 * GET /api/orders/:id
 * Protected by requireAuth (Ownership or Staff/Admin role required)
 */
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const target = await findOrderAcrossStores(id);

    if (!target || !target.order) {
      return res.status(404).json({
        success: false,
        message: `Order '${id}' not found`,
      });
    }

    if (!canUserAccessOrder(req.user, target.order)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this order.',
      });
    }

    return res.status(200).json({
      success: true,
      data: target.order,
    });
  } catch (error) {
    console.error('Error fetching order by ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching order',
      error: error.message,
    });
  }
};

/**
 * UPDATE: Update existing order status or verified items
 * PUT /api/orders/:id
 * PATCH /api/orders/:id
 * Protected by requireAuth (Ownership or Staff/Admin role required)
 * Enforces server-side recalculation of trusted pricing fields
 */
const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const target = await findOrderAcrossStores(id);

    if (!target || !target.order) {
      return res.status(404).json({
        success: false,
        message: `Order '${id}' not found to update`,
      });
    }

    // Ownership / Role Check
    if (!canUserAccessOrder(req.user, target.order)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to modify this order.',
      });
    }

    const isStaffOrAdmin = req.user.role === 'admin' || req.user.role === 'staff';
    const updatePayload = {};
    const allowedStatuses = ['Received', 'Preparing', 'Ready for Pickup', 'Completed', 'Cancelled'];

    // 1. Status Update Validation
    if (req.body.status !== undefined) {
      const newStatus = req.body.status;
      if (!allowedStatuses.includes(newStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid order status '${newStatus}'. Allowed: ${allowedStatuses.join(', ')}`,
        });
      }

      // Customer restrictions: can only cancel an order that is currently 'Received'
      if (!isStaffOrAdmin) {
        if (newStatus !== 'Cancelled') {
          return res.status(403).json({
            success: false,
            message: 'Customers are only permitted to cancel pending orders.',
          });
        }
        if (target.order.status !== 'Received') {
          return res.status(400).json({
            success: false,
            message: `Order cannot be cancelled because it is already '${target.order.status}'.`,
          });
        }
      }

      updatePayload.status = newStatus;
    }

    // 2. Server-side Recalculation & Validation of Items and Pricing
    // Never accept client-submitted total, subtotal, tax, or discount directly
    if (req.body.items !== undefined) {
      if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Order items must be a non-empty array.',
        });
      }

      const couponToUse =
        req.body.couponCode !== undefined
          ? req.body.couponCode
          : target.order.couponCode || '';

      let calculation;
      try {
        calculation = validateAndCalculateOrder(req.body.items, couponToUse);
      } catch (valErr) {
        return res.status(400).json({
          success: false,
          message: valErr.message,
        });
      }

      updatePayload.items = calculation.verifiedItems;
      updatePayload.subtotal = calculation.subtotal;
      updatePayload.discount = calculation.discount;
      updatePayload.tax = calculation.tax;
      updatePayload.total = calculation.total;
      updatePayload.couponCode = couponToUse ? couponToUse.trim().toUpperCase() : '';
    } else if (req.body.couponCode !== undefined) {
      // Re-evaluate coupon on existing items
      const existingItems = target.order.items || [];
      if (existingItems.length > 0) {
        try {
          const calculation = validateAndCalculateOrder(existingItems, req.body.couponCode);
          updatePayload.subtotal = calculation.subtotal;
          updatePayload.discount = calculation.discount;
          updatePayload.tax = calculation.tax;
          updatePayload.total = calculation.total;
          updatePayload.couponCode = req.body.couponCode ? req.body.couponCode.trim().toUpperCase() : '';
        } catch (couponErr) {
          return res.status(400).json({
            success: false,
            message: couponErr.message,
          });
        }
      }
    }

    // 3. Customer Info Updates
    if (req.body.customer && typeof req.body.customer === 'object') {
      const cust = req.body.customer;
      const updatedCustomer = {
        name: cust.name ? cust.name.trim() : (target.order.customer && target.order.customer.name) || '',
        email: cust.email ? cust.email.trim().toLowerCase() : (target.order.customer && target.order.customer.email) || '',
        phone: cust.phone ? cust.phone.trim() : (target.order.customer && target.order.customer.phone) || '',
      };

      if (cust.phone && cust.phone.trim().length < 8) {
        return res.status(400).json({
          success: false,
          message: 'A valid customer phone number must be at least 8 digits.',
        });
      }
      updatePayload.customer = updatedCustomer;
    }

    // 4. Pickup metadata updates
    if (req.body.pickupTime !== undefined) updatePayload.pickupTime = String(req.body.pickupTime).trim();
    if (req.body.pickupLocation !== undefined) updatePayload.pickupLocation = String(req.body.pickupLocation).trim();
    if (req.body.notes !== undefined) updatePayload.notes = String(req.body.notes).trim();

    if (Object.keys(updatePayload).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid update fields provided.',
      });
    }

    // Always synchronize both storage systems using the canonical orderNumber
    const canonicalOrderNumber = target.orderNumber;
    const dbStatus = getDBStatus();

    // 1. Update in JSON storage (automatically syncs submissions.json)
    const updatedJson = await updateRecordById(JSON_FILE, canonicalOrderNumber, updatePayload);

    // 2. Update in MongoDB Atlas if connected
    let updatedMongo = null;
    if (dbStatus.connected) {
      try {
        updatedMongo = await Order.findOneAndUpdate(
          { orderNumber: canonicalOrderNumber },
          updatePayload,
          { new: true, runValidators: true }
        );
      } catch (mongoErr) {
        console.warn('MongoDB update notice:', mongoErr.message);
      }
    }

    if (!updatedJson && !updatedMongo) {
      return res.status(404).json({
        success: false,
        message: `Order '${canonicalOrderNumber}' could not be updated in storage.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Order updated successfully',
      data: updatedMongo || updatedJson,
    });
  } catch (error) {
    console.error('Error updating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating order',
      error: error.message,
    });
  }
};

/**
 * DELETE: Remove order by ID or orderNumber
 * DELETE /api/orders/:id
 * Protected by requireAuth (Ownership or Staff/Admin role required)
 */
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const target = await findOrderAcrossStores(id);

    if (!target || !target.order) {
      return res.status(404).json({
        success: false,
        message: `Order '${id}' not found to delete`,
      });
    }

    // Ownership / Role Check
    if (!canUserAccessOrder(req.user, target.order)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to delete this order.',
      });
    }

    const canonicalOrderNumber = target.orderNumber;
    const dbStatus = getDBStatus();

    // 1. Delete from local JSON (automatically cleans submissions.json)
    const deletedJson = await deleteRecordById(JSON_FILE, canonicalOrderNumber);

    // 2. Delete from MongoDB Atlas if connected
    let deletedMongo = null;
    if (dbStatus.connected) {
      try {
        deletedMongo = await Order.findOneAndDelete({ orderNumber: canonicalOrderNumber });
      } catch (mongoErr) {
        console.warn('MongoDB delete notice:', mongoErr.message);
      }
    }

    if (!deletedJson && !deletedMongo) {
      return res.status(404).json({
        success: false,
        message: `Order '${canonicalOrderNumber}' could not be deleted from storage.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Order '${canonicalOrderNumber}' deleted successfully`,
      data: deletedMongo || deletedJson,
    });
  } catch (error) {
    console.error('Error deleting order:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting order',
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
};
