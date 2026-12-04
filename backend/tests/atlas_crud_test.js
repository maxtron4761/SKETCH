/**
 * Isolated Order CRUD Verification Test against MongoDB Atlas and orders.json
 *
 * Safety & Privacy Rules:
 * - Credentials and tokens are NEVER printed or logged.
 * - Existing customer records are preserved without modification.
 * - Test runs only against the temporary test record 'EVALUATION_TEMP_TEST'.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config();

const http = require('http');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDB, getDBStatus } = require('../config/database');
const Order = require('../models/Order');
const { readRecords } = require('../utils/jsonStorage');

const TEST_PORT = 5098;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const JSON_FILE = 'orders.json';
const TEST_CUSTOMER_NAME = 'EVALUATION_TEMP_TEST';

const request = (method, reqPath, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, BASE_URL);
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

const runAtlasOrderCrudTest = async () => {
  console.log('===============================================================');
  console.log('🔍 INSPECTING MONGODB ATLAS CONNECTION & ORDER CRUD OPERATIONS');
  console.log('===============================================================\n');

  // Step 0: Check MongoDB Atlas connection
  console.log('--- [Step 0: Checking MongoDB Atlas Connection] ---');
  const uriConfigured = Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
  console.log(`MongoDB URI configured in environment: ${uriConfigured ? 'YES (configured)' : 'NO (missing or empty)'}`);

  const connected = await connectDB();
  const dbStatus = getDBStatus();

  console.log(`Connection state: ${dbStatus.connected ? 'CONNECTED' : 'DISCONNECTED'} (readyState: ${dbStatus.readyState})`);
  if (dbStatus.connected) {
    console.log(`Database Host: ${dbStatus.host}`);
  } else {
    console.log(`Database Status Notice: ${dbStatus.host}`);
  }

  if (!dbStatus.connected) {
    console.log('\n⚠️  MongoDB Atlas is NOT connected.');
    console.log('Reason: The database connection could not be established.');
    console.log('Rule 9 Enforcement: Halting test. MongoDB Atlas CRUD cannot pass in JSON-only mode.\n');
    return {
      connected: false,
      reason: uriConfigured
        ? 'URI provided but connection timed out or failed to reach MongoDB Atlas (e.g. network/sandbox isolation or invalid credentials).'
        : 'MONGODB_URI is not configured in backend/.env'
    };
  }

  // Start test HTTP server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(TEST_PORT, resolve));
  console.log(`\nTest HTTP server listening on port ${TEST_PORT}\n`);

  let tempOrderNumber = null;

  try {
    // Step 1: Pre-check existing orders to ensure preservation
    const initialJsonOrders = await readRecords(JSON_FILE);
    const initialAtlasCount = await Order.countDocuments();
    console.log(`[Store Baseline] Existing orders in ${JSON_FILE}: ${initialJsonOrders.length}`);
    console.log(`[Store Baseline] Existing orders in MongoDB Atlas: ${initialAtlasCount}\n`);

    // Step 2: Authenticate (Staff/Admin for full lifecycle verification)
    console.log('--- [Authenticating Test Session] ---');
    const loginRes = await request('POST', '/api/auth/login', {
      email: 'admin@sketchcafe.com',
      password: 'sketch123',
    });

    if (loginRes.status !== 200 || !loginRes.body.token) {
      throw new Error(`Authentication failed with status ${loginRes.status}: ${JSON.stringify(loginRes.body)}`);
    }
    const token = loginRes.body.token;
    console.log('✅ Authenticated successfully (JWT token received securely, token withheld)');

    // Step 3: POST /api/orders (Create isolated test record)
    console.log('\n--- [Step 1: POST /api/orders - Create Order] ---');
    const orderPayload = {
      customer: {
        name: TEST_CUSTOMER_NAME,
        email: 'evaluation_test@sketchcafe.local',
        phone: '9998887777',
      },
      items: [
        { id: 'item_paneer_paratha', name: 'Paneer Paratha', quantity: 2 },
        { id: 'item_masala_dosa', name: 'Masala Dosa', quantity: 1 },
      ],
      couponCode: 'SKETCH10',
    };

    const postRes = await request('POST', '/api/orders', orderPayload, token);
    console.log(`POST response status: ${postRes.status}`);
    if (postRes.status !== 201 || !postRes.body.data || !postRes.body.data.orderNumber) {
      throw new Error(`POST /api/orders failed: ${JSON.stringify(postRes.body)}`);
    }

    tempOrderNumber = postRes.body.data.orderNumber;
    console.log(`✅ Temporary order created successfully. Order Number: ${tempOrderNumber}`);
    console.log(`Storage confirmation from response: JSON=${postRes.body.storage?.jsonFile}, MongoDB=${postRes.body.storage?.mongoDB}`);

    // Verify in orders.json
    const jsonOrdersAfterPost = await readRecords(JSON_FILE);
    const inJsonAfterPost = jsonOrdersAfterPost.find((o) => o.orderNumber === tempOrderNumber);
    if (!inJsonAfterPost) {
      throw new Error(`Order ${tempOrderNumber} was NOT found in ${JSON_FILE}`);
    }
    console.log(`✅ Verified: Order exists in ${JSON_FILE} with customer name '${inJsonAfterPost.customer.name}'`);

    // Verify in MongoDB Atlas
    const inAtlasAfterPost = await Order.findOne({ orderNumber: tempOrderNumber });
    if (!inAtlasAfterPost) {
      throw new Error(`Order ${tempOrderNumber} was NOT found in MongoDB Atlas collection`);
    }
    console.log(`✅ Verified: Order exists in MongoDB Atlas [ID: ${inAtlasAfterPost._id}] with customer name '${inAtlasAfterPost.customer.name}'`);

    // Step 4: GET /api/orders/:id (Retrieve isolated test record)
    console.log('\n--- [Step 2: GET /api/orders/:id - Retrieve Order] ---');
    const getRes = await request('GET', `/api/orders/${tempOrderNumber}`, null, token);
    console.log(`GET response status: ${getRes.status}`);
    if (getRes.status !== 200 || !getRes.body.data) {
      throw new Error(`GET /api/orders/${tempOrderNumber} failed: ${JSON.stringify(getRes.body)}`);
    }
    if (getRes.body.data.orderNumber !== tempOrderNumber) {
      throw new Error(`GET returned mismatched orderNumber: expected ${tempOrderNumber}, got ${getRes.body.data.orderNumber}`);
    }
    console.log(`✅ Verified: GET retrieved order ${tempOrderNumber} successfully (Total: ₹${getRes.body.data.total})`);

    // Step 5: PUT /api/orders/:id (Update isolated test record in both stores)
    console.log('\n--- [Step 3: PUT /api/orders/:id - Update Order] ---');
    const updatePayload = {
      status: 'Preparing',
      items: [
        { id: 'item_paneer_paratha', name: 'Paneer Paratha', quantity: 1 },
      ],
      notes: 'Fresh and hot with curd',
    };

    const putRes = await request('PUT', `/api/orders/${tempOrderNumber}`, updatePayload, token);
    console.log(`PUT response status: ${putRes.status}`);
    if (putRes.status !== 200 || !putRes.body.data) {
      throw new Error(`PUT /api/orders/${tempOrderNumber} failed: ${JSON.stringify(putRes.body)}`);
    }
    console.log(`✅ API response confirms update: status='${putRes.body.data.status}', total=₹${putRes.body.data.total}`);

    // Verify update in orders.json
    const jsonOrdersAfterPut = await readRecords(JSON_FILE);
    const inJsonAfterPut = jsonOrdersAfterPut.find((o) => o.orderNumber === tempOrderNumber);
    if (!inJsonAfterPut || inJsonAfterPut.status !== 'Preparing') {
      throw new Error(`Update not reflected in ${JSON_FILE}: expected 'Preparing', found '${inJsonAfterPut?.status}'`);
    }
    console.log(`✅ Verified: Update reflected in ${JSON_FILE} (status: '${inJsonAfterPut.status}', total: ₹${inJsonAfterPut.total})`);

    // Verify update in MongoDB Atlas
    const inAtlasAfterPut = await Order.findOne({ orderNumber: tempOrderNumber });
    if (!inAtlasAfterPut || inAtlasAfterPut.status !== 'Preparing') {
      throw new Error(`Update not reflected in MongoDB Atlas: expected 'Preparing', found '${inAtlasAfterPut?.status}'`);
    }
    console.log(`✅ Verified: Update reflected in MongoDB Atlas (status: '${inAtlasAfterPut.status}', total: ₹${inAtlasAfterPut.total})`);

    // Step 6: DELETE /api/orders/:id (Delete isolated test record from both stores)
    console.log('\n--- [Step 4: DELETE /api/orders/:id - Remove Order] ---');
    const deleteRes = await request('DELETE', `/api/orders/${tempOrderNumber}`, null, token);
    console.log(`DELETE response status: ${deleteRes.status}`);
    if (deleteRes.status !== 200) {
      throw new Error(`DELETE /api/orders/${tempOrderNumber} failed: ${JSON.stringify(deleteRes.body)}`);
    }
    console.log(`✅ API response confirms deletion of ${tempOrderNumber}`);

    // Verify removal from orders.json
    const jsonOrdersAfterDelete = await readRecords(JSON_FILE);
    const inJsonAfterDelete = jsonOrdersAfterDelete.find((o) => o.orderNumber === tempOrderNumber);
    if (inJsonAfterDelete) {
      throw new Error(`Order ${tempOrderNumber} still exists in ${JSON_FILE} after deletion!`);
    }
    console.log(`✅ Verified: Order removed completely from ${JSON_FILE}`);

    // Verify removal from MongoDB Atlas
    const inAtlasAfterDelete = await Order.findOne({ orderNumber: tempOrderNumber });
    if (inAtlasAfterDelete) {
      throw new Error(`Order ${tempOrderNumber} still exists in MongoDB Atlas after deletion!`);
    }
    console.log(`✅ Verified: Order removed completely from MongoDB Atlas`);

    // Step 7: Confirm GET returns 404
    console.log('\n--- [Step 5: Confirm Record No Longer Exists] ---');
    const getDeletedRes = await request('GET', `/api/orders/${tempOrderNumber}`, null, token);
    if (getDeletedRes.status !== 404) {
      throw new Error(`Expected 404 Not Found for deleted order, got ${getDeletedRes.status}`);
    }
    console.log(`✅ Verified: GET /api/orders/${tempOrderNumber} returns 404 Not Found as expected`);

    // Step 8: Verify preservation of all existing customer records
    console.log('\n--- [Step 6: Verify Data Integrity of Pre-existing Customer Records] ---');
    if (jsonOrdersAfterDelete.length !== initialJsonOrders.length) {
      throw new Error(`orders.json record count changed! Initial: ${initialJsonOrders.length}, Current: ${jsonOrdersAfterDelete.length}`);
    }
    const finalAtlasCount = await Order.countDocuments();
    if (finalAtlasCount !== initialAtlasCount) {
      throw new Error(`MongoDB Atlas record count changed! Initial: ${initialAtlasCount}, Current: ${finalAtlasCount}`);
    }
    console.log(`✅ Verified: Pre-existing records count in orders.json preserved (${jsonOrdersAfterDelete.length})`);
    console.log(`✅ Verified: Pre-existing records count in MongoDB Atlas preserved (${finalAtlasCount})`);

    console.log('\n===============================================================');
    console.log('🎉 ALL ATLAS & JSON ORDER CRUD OPERATIONS VERIFIED SUCCESSFULLY');
    console.log('===============================================================\n');

    return { connected: true, success: true };
  } finally {
    // Cleanup safety: Ensure temp order is cleaned up in case of failure
    if (tempOrderNumber) {
      try {
        await Order.findOneAndDelete({ orderNumber: tempOrderNumber });
        const { deleteRecordById } = require('../utils/jsonStorage');
        await deleteRecordById(JSON_FILE, tempOrderNumber);
      } catch (e) {
        // Silent cleanup
      }
    }
    server.close();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

runAtlasOrderCrudTest()
  .then((result) => {
    if (!result.connected) {
      console.log('Test completed with connection notice.');
      process.exit(2);
    }
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ TEST RUN FAILED:', err.message);
    process.exit(1);
  });
