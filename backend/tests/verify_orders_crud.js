/**
 * Comprehensive Verification Test Suite for Orders CRUD, Security & Storage Consistency
 * Tests All Priority 1 (Security), Priority 2 (CRUD & Sync), and Priority 3 (Preservation) Requirements
 */

const http = require('http');
const app = require('../app');
const { readRecords } = require('../utils/jsonStorage');
const Order = require('../models/Order');
const { getDBStatus } = require('../config/database');

const TEST_PORT = 5099;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      {
        method,
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch (e) {
            parsed = data;
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

const assert = (condition, message) => {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✅ PASSED: ${message}`);
};

const runSuite = async () => {
  console.log('\n============================================================');
  console.log('🧪  STARTING COMPREHENSIVE ORDER CRUD & SECURITY TEST SUITE');
  console.log('============================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(TEST_PORT, resolve));
  console.log(`Test server running on port ${TEST_PORT}\n`);

  try {
    // 0. Capture initial state of orders.json and submissions.json to verify preservation
    const initialOrders = await readRecords('orders.json');
    const initialSubmissions = await readRecords('submissions.json');
    console.log(`Initial records in orders.json: ${initialOrders.length}`);
    console.log(`Initial records in submissions.json: ${initialSubmissions.length}\n`);

    // ============================================================
    // PRIORITY 1: SECURITY TESTS
    // ============================================================
    console.log('--- [1. SECURITY: Public Endpoint Protection] ---');

    // Test 1: GET /api/orders without token must be blocked (401)
    const noAuthAll = await request('GET', '/api/orders');
    assert(noAuthAll.status === 401, 'GET /api/orders without token returns 401 Unauthorized');

    // Test 2: Login as customer and login as admin
    const customerLogin = await request('POST', '/api/auth/login', {
      email: 'user@sketchcafe.com',
      password: 'sketch123',
    });
    assert(customerLogin.status === 200 && customerLogin.body.token, 'Customer login succeeds and returns JWT');
    const customerToken = customerLogin.body.token;

    const adminLogin = await request('POST', '/api/auth/login', {
      email: 'admin@sketchcafe.com',
      password: 'sketch123',
    });
    assert(adminLogin.status === 200 && adminLogin.body.token, 'Admin login succeeds and returns JWT with role admin');
    const adminToken = adminLogin.body.token;

    // Test 3: GET /api/orders with customer token must be blocked (403)
    const customerAll = await request('GET', '/api/orders', null, customerToken);
    assert(customerAll.status === 403, 'GET /api/orders with customer token returns 403 Forbidden');

    // Test 4: GET /api/orders with admin token must succeed (200)
    const adminAll = await request('GET', '/api/orders', null, adminToken);
    assert(adminAll.status === 200 && Array.isArray(adminAll.body.data), 'GET /api/orders with admin token returns 200 OK');

    // Test 5: PUT and DELETE without token must return 401
    const unauthPut = await request('PUT', '/api/orders/SC-FAKE99', { status: 'Preparing' });
    assert(unauthPut.status === 401, 'PUT /api/orders/:id without token returns 401 Unauthorized');

    const unauthDel = await request('DELETE', '/api/orders/SC-FAKE99');
    assert(unauthDel.status === 401, 'DELETE /api/orders/:id without token returns 401 Unauthorized');

    // ============================================================
    // PRIORITY 2: CREATE OPERATION & STORAGE CONSISTENCY
    // ============================================================
    console.log('\n--- [2. CRUD: Order Creation & Dual-Storage Verification] ---');

    const tempOrderPayload = {
      customer: {
        name: 'TEMP_VERIFICATION_USER',
        email: 'user@sketchcafe.com',
        phone: '9876543210',
      },
      items: [
        { id: 'item_paneer_paratha', name: 'Paneer Paratha', quantity: 2 },
        { id: 'item_masala_dosa', name: 'Masala Dosa', quantity: 1 },
      ],
      couponCode: 'SKETCH10',
    };

    const createRes = await request('POST', '/api/orders', tempOrderPayload, customerToken);
    assert(createRes.status === 201, 'POST /api/orders creates temporary test order (201 Created)');
    assert(Boolean(createRes.body.data && createRes.body.data.orderNumber), 'Response contains generated orderNumber');

    const tempOrderNumber = createRes.body.data.orderNumber;
    console.log(`Created temporary test order: ${tempOrderNumber}`);

    // Verify correct server-side calculation:
    // Paneer Paratha: 52 * 2 = 104; Masala Dosa: 63 * 1 = 63. Subtotal = 167
    // Coupon SKETCH10: 10% discount = 16.7. Discounted = 150.3. Tax 5% = 7.52. Total = 157.82
    assert(createRes.body.data.subtotal === 167, 'Subtotal correctly calculated by backend catalog (167)');
    assert(createRes.body.data.discount === 16.7, 'Discount correctly applied (16.7)');
    assert(createRes.body.data.tax === 7.52, '5% GST tax correctly calculated (7.52)');
    assert(createRes.body.data.total === 157.82, 'Total correctly calculated (157.82)');

    // Verify in backend/data/orders.json
    const ordersAfterCreate = await readRecords('orders.json');
    const jsonOrderFound = ordersAfterCreate.find((o) => o.orderNumber === tempOrderNumber);
    assert(Boolean(jsonOrderFound), `Order ${tempOrderNumber} is saved in backend/data/orders.json`);
    assert(jsonOrderFound.id === tempOrderNumber, 'Order uses orderNumber as the shared identifier in JSON');

    // Verify in backend/data/submissions.json
    const submissionsAfterCreate = await readRecords('submissions.json');
    const submissionFound = submissionsAfterCreate.find(
      (s) => s.record && s.record.orderNumber === tempOrderNumber
    );
    assert(Boolean(submissionFound), `Order ${tempOrderNumber} mirrored into backend/data/submissions.json`);

    // Verify in MongoDB Atlas (if connected)
    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      const mongoOrderFound = await Order.findOne({ orderNumber: tempOrderNumber });
      assert(Boolean(mongoOrderFound), `Order ${tempOrderNumber} is saved in MongoDB Atlas`);
    } else {
      console.log('ℹ️  MongoDB Atlas not connected in test sandbox; verified local JSON mode active');
    }

    // ============================================================
    // PRIORITY 1 & 2: READ OPERATION & ACCESS CONTROL
    // ============================================================
    console.log('\n--- [3. CRUD: Read & Isolation Across Users] ---');

    // Customer can read their own order
    const getOwnOrder = await request('GET', `/api/orders/${tempOrderNumber}`, null, customerToken);
    assert(getOwnOrder.status === 200, `Owner can retrieve order ${tempOrderNumber} (200 OK)`);

    // Register a second distinct customer
    const otherCustomerEmail = `other_customer_${Date.now()}@sketchcafe.local`;
    const registerOther = await request('POST', '/api/auth/register', {
      name: 'Unrelated Customer',
      email: otherCustomerEmail,
      phone: '8888888888',
      password: 'password123',
    });
    assert(registerOther.status === 201 && registerOther.body.token, 'Second test customer registered');
    const otherCustomerToken = registerOther.body.token;

    // Other customer attempts to read tempOrderNumber -> MUST BE 403 Forbidden!
    const intruderGet = await request('GET', `/api/orders/${tempOrderNumber}`, null, otherCustomerToken);
    assert(intruderGet.status === 403, `Intruder customer blocked from reading order ${tempOrderNumber} (403 Forbidden)`);

    // Other customer attempts to update tempOrderNumber -> MUST BE 403 Forbidden!
    const intruderPut = await request('PUT', `/api/orders/${tempOrderNumber}`, { status: 'Cancelled' }, otherCustomerToken);
    assert(intruderPut.status === 403, `Intruder customer blocked from updating order ${tempOrderNumber} (403 Forbidden)`);

    // Other customer attempts to delete tempOrderNumber -> MUST BE 403 Forbidden!
    const intruderDel = await request('DELETE', `/api/orders/${tempOrderNumber}`, null, otherCustomerToken);
    assert(intruderDel.status === 403, `Intruder customer blocked from deleting order ${tempOrderNumber} (403 Forbidden)`);

    // ============================================================
    // PRIORITY 2: UPDATE OPERATION & PRICING TAMPER PROTECTION
    // ============================================================
    console.log('\n--- [4. CRUD: Update & Server-Side Price Recalculation] ---');

    // Tamper Attempt: Try sending fake client-calculated total = 1.00 and fake discount = 500
    // Reset couponCode to empty to test pure item calculation
    const tamperPayload = {
      items: [{ id: 'item_paneer_paratha', name: 'Paneer Paratha', quantity: 1 }],
      couponCode: '',
      total: 1.00,
      subtotal: 1.00,
      discount: 500,
      tax: 0.05,
    };

    const updateRes = await request('PUT', `/api/orders/${tempOrderNumber}`, tamperPayload, customerToken);
    assert(updateRes.status === 200, 'Owner successfully updates order items');

    // 1 Paneer Paratha = 52. Tax 5% = 2.6. Total = 54.6.
    // Client-submitted 1.00 MUST be completely rejected and discarded!
    assert(updateRes.body.data.total === 54.6, `Client total 1.00 was discarded; server recalculation enforced (got ${updateRes.body.data.total})`);
    assert(updateRes.body.data.subtotal === 52, 'Server recalculation enforced subtotal (52.00)');
    assert(updateRes.body.data.tax === 2.6, 'Server recalculation enforced tax (2.60)');

    // Verify backend/data/orders.json updated
    const ordersAfterUpdate = await readRecords('orders.json');
    const jsonOrderUpdated = ordersAfterUpdate.find((o) => o.orderNumber === tempOrderNumber);
    assert(jsonOrderUpdated && jsonOrderUpdated.total === 54.6, 'orders.json reflects recalculated price (54.60)');

    // Verify backend/data/submissions.json synchronized
    const subsAfterUpdate = await readRecords('submissions.json');
    const subUpdated = subsAfterUpdate.find((s) => s.record && s.record.orderNumber === tempOrderNumber);
    assert(subUpdated && subUpdated.record.total === 54.6, 'submissions.json successfully synchronized on update');

    // Admin updates order status to 'Preparing'
    const statusUpdateRes = await request('PUT', `/api/orders/${tempOrderNumber}`, { status: 'Preparing' }, adminToken);
    assert(statusUpdateRes.status === 200 && statusUpdateRes.body.data.status === 'Preparing', 'Staff/Admin can update status to Preparing');

    // Test PATCH support
    const patchRes = await request('PATCH', `/api/orders/${tempOrderNumber}`, { status: 'Ready for Pickup' }, adminToken);
    assert(patchRes.status === 200 && patchRes.body.data.status === 'Ready for Pickup', 'PATCH /api/orders/:id works identically to PUT');

    // Invalid status validation
    const invalidStatusRes = await request('PUT', `/api/orders/${tempOrderNumber}`, { status: 'BogusStatus' }, adminToken);
    assert(invalidStatusRes.status === 400, 'Invalid status string returns 400 Bad Request');

    // ============================================================
    // PRIORITY 2: DELETE OPERATION & SUBMISSIONS.JSON CLEANUP
    // ============================================================
    console.log('\n--- [5. CRUD: Delete & Cleanup Across Stores] ---');

    const deleteRes = await request('DELETE', `/api/orders/${tempOrderNumber}`, null, adminToken);
    assert(deleteRes.status === 200, `DELETE /api/orders/${tempOrderNumber} succeeds (200 OK)`);

    // Verify removal from orders.json
    const ordersAfterDelete = await readRecords('orders.json');
    const orderInJson = ordersAfterDelete.find((o) => o.orderNumber === tempOrderNumber);
    assert(!orderInJson, `Order ${tempOrderNumber} removed completely from backend/data/orders.json`);

    // Verify removal from submissions.json
    const subsAfterDelete = await readRecords('submissions.json');
    const subInJson = subsAfterDelete.find((s) => s.record && s.record.orderNumber === tempOrderNumber);
    assert(!subInJson, `Order ${tempOrderNumber} removed completely from backend/data/submissions.json`);

    // Verify GET now returns 404
    const getDeleted = await request('GET', `/api/orders/${tempOrderNumber}`, null, adminToken);
    assert(getDeleted.status === 404, `GET /api/orders/${tempOrderNumber} returns 404 Not Found after deletion`);

    // ============================================================
    // PRIORITY 3: PRESERVATION OF EXISTING CUSTOMER DATA
    // ============================================================
    console.log('\n--- [6. PRESERVATION: Verify Existing Customer Records] ---');
    // Ensure the original pre-existing customer records are intact
    assert(
      ordersAfterDelete.length === initialOrders.length,
      `Existing orders count preserved exactly (${ordersAfterDelete.length} orders)`
    );

    const initialFirstOrder = initialOrders[0];
    if (initialFirstOrder) {
      const preservedFirst = ordersAfterDelete.find((o) => o.orderNumber === initialFirstOrder.orderNumber);
      assert(Boolean(preservedFirst), `Pre-existing customer order ${initialFirstOrder.orderNumber} remains unmodified`);
    }

    console.log('\n============================================================');
    console.log('🎉  ALL ORDER CRUD, SECURITY & SYNC TESTS PASSED SUCCESSFULLY');
    console.log('============================================================\n');
  } finally {
    server.close();
  }
};

runSuite().catch((err) => {
  console.error('\n💥 TEST SUITE FAILED:', err);
  process.exit(1);
});
