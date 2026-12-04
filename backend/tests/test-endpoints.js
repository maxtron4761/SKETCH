/**
 * Automated Test Suite for Sketch Cafe Express Backend APIs
 * Tests all CRUD endpoints, JSON storage persistence, and integrations
 */

const http = require('http');
const app = require('../app');
const { ensureFileExists, readRecords } = require('../utils/jsonStorage');

let server;
const TEST_PORT = 5001;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// Simple helper to send HTTP request
const makeRequest = (method, path, body = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, rawBody: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('\n🧪 ========================================================');
  console.log('🧪   STARTING SKETCH CAFE BACKEND API TEST SUITE        ');
  console.log('🧪 ========================================================\n');

  // Initialize test files
  await ensureFileExists('submissions.json');
  await ensureFileExists('reservations.json');
  await ensureFileExists('orders.json');
  await ensureFileExists('contacts.json');

  server = app.listen(TEST_PORT);
  let passed = 0;
  let failed = 0;

  const test = async (name, fn) => {
    try {
      await fn();
      console.log(`✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ FAIL: ${name} -> ${err.message}`);
      failed++;
    }
  };

  try {
    // 1. Status API
    await test('GET /api/status returns ONLINE', async () => {
      const res = await makeRequest('GET', '/api/status');
      if (res.status !== 200 || res.body.status !== 'ONLINE') {
        throw new Error(`Expected 200 ONLINE, got ${res.status}`);
      }
    });

    // 2. Weather External API
    await test('GET /api/weather returns campus weather data', async () => {
      const res = await makeRequest('GET', '/api/weather');
      if (res.status !== 200 || !res.body.data.temperature) {
        throw new Error(`Expected weather data, got ${res.status}`);
      }
    });

    // 3. Coupons API
    await test('POST /api/coupons/apply applies discount code', async () => {
      const res = await makeRequest('POST', '/api/coupons/apply', { code: 'SKETCH10' });
      if (res.status !== 200 || res.body.discountPercent !== 10) {
        throw new Error(`Expected 10% discount, got ${res.status}`);
      }
    });

    // 4. Reservation CRUD
    let createdReservationId = null;

    await test('POST /api/reservations creates a new reservation (JSON + MongoDB)', async () => {
      const payload = {
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '9876543210',
        date: '2026-11-20',
        time: '08:00 AM',
        partySize: '2 Guests',
        seatingPreference: 'Window side',
        notes: 'Celebrating an anniversary',
      };
      const res = await makeRequest('POST', '/api/reservations', payload);
      if (res.status !== 201 || !res.body.data) {
        throw new Error(`Failed to create reservation: ${JSON.stringify(res.body)}`);
      }
      createdReservationId = res.body.data.id || res.body.data._id;
    });

    await test('GET /api/reservations retrieves all reservations', async () => {
      const res = await makeRequest('GET', '/api/reservations');
      if (res.status !== 200 || !Array.isArray(res.body.data) || res.body.data.length === 0) {
        throw new Error(`Expected array of reservations, got count ${res.body.count}`);
      }
    });

    await test('GET /api/reservations/:id retrieves single reservation by ID', async () => {
      const res = await makeRequest('GET', `/api/reservations/${createdReservationId}`);
      if (res.status !== 200 || !res.body.data) {
        throw new Error(`Failed to retrieve reservation ${createdReservationId}`);
      }
    });

    await test('PUT /api/reservations/:id updates existing reservation', async () => {
      const res = await makeRequest('PUT', `/api/reservations/${createdReservationId}`, {
        partySize: '4 Guests',
        status: 'Confirmed',
      });
      if (res.status !== 200 || res.body.data.partySize !== '4 Guests') {
        throw new Error(`Failed to update reservation: ${JSON.stringify(res.body)}`);
      }
    });

    await test('DELETE /api/reservations/:id deletes reservation', async () => {
      const res = await makeRequest('DELETE', `/api/reservations/${createdReservationId}`);
      if (res.status !== 200) {
        throw new Error(`Failed to delete reservation: ${res.status}`);
      }
    });

    // 5. Order CRUD
    let createdOrderId = null;
    let authHeader = {};

    await test('Authenticate for Order Operations', async () => {
      const loginRes = await makeRequest('POST', '/api/auth/login', {
        email: 'admin@sketchcafe.com',
        password: 'sketch123',
      });
      if (loginRes.status !== 200 || !loginRes.body.token) {
        throw new Error('Failed to login demo admin for tests');
      }
      authHeader = { Authorization: `Bearer ${loginRes.body.token}` };
    });

    await test('POST /api/orders places a new customer order', async () => {
      const payload = {
        customer: {
          firstName: 'Gautam',
          lastName: 'Gupta',
          email: 'gautam@example.com',
          phone: '9812345678',
        },
        pickupTime: 'ASAP (15–20 mins)',
        items: [
          { name: 'Paneer Paratha', price: 52, quantity: 2 },
          { name: 'Masala Dosa', price: 63, quantity: 1 },
        ],
        couponCode: 'SKETCH10',
      };
      const res = await makeRequest('POST', '/api/orders', payload, authHeader);
      if (res.status !== 201 || !res.body.data) {
        throw new Error(`Failed to place order: ${JSON.stringify(res.body)}`);
      }
      createdOrderId = res.body.data.orderNumber || res.body.data.id || res.body.data._id;
    });

    await test('GET /api/orders retrieves all customer orders (Staff/Admin)', async () => {
      const res = await makeRequest('GET', '/api/orders', null, authHeader);
      if (res.status !== 200 || !Array.isArray(res.body.data)) {
        throw new Error(`Expected array of orders, got ${res.status}`);
      }
    });

    await test('GET /api/orders/:id retrieves single order by ID or orderNumber', async () => {
      const res = await makeRequest('GET', `/api/orders/${createdOrderId}`, null, authHeader);
      if (res.status !== 200 || !res.body.data) {
        throw new Error(`Failed to retrieve order ${createdOrderId}`);
      }
    });

    await test('PUT /api/orders/:id updates order status', async () => {
      const res = await makeRequest('PUT', `/api/orders/${createdOrderId}`, {
        status: 'Preparing',
      }, authHeader);
      if (res.status !== 200) {
        throw new Error(`Failed to update order status: ${res.status}`);
      }
    });

    // Clean up temporary order created during test-endpoints.js
    await test('DELETE /api/orders/:id removes test order', async () => {
      const res = await makeRequest('DELETE', `/api/orders/${createdOrderId}`, null, authHeader);
      if (res.status !== 200) {
        throw new Error(`Failed to delete order: ${res.status}`);
      }
    });

    // 6. JSON Direct Storage Endpoints
    await test('POST /api/json/submissions saves generic submission to submissions.json', async () => {
      const res = await makeRequest('POST', '/api/json/submissions', {
        type: 'test-feedback',
        rating: 5,
        comment: 'Exceptional slow brew!',
      });
      if (res.status !== 201 || !res.body.data) {
        throw new Error(`Failed to save to submissions.json: ${res.status}`);
      }
    });

    await test('GET /api/json/submissions fetches all records from submissions.json', async () => {
      const res = await makeRequest('GET', '/api/json/submissions', null, authHeader);
      if (res.status !== 200 || !Array.isArray(res.body.data) || res.body.data.length === 0) {
        throw new Error(`Expected submissions data, got count ${res.body.count}`);
      }
    });

    // 7. Contact Message Endpoints
    await test('POST /api/contact submits customer inquiry', async () => {
      const res = await makeRequest('POST', '/api/contact', {
        name: 'Rohan Mehra',
        email: 'rohan@example.com',
        subject: 'Catering query',
        message: 'Do you cater for university campus events?',
      });
      if (res.status !== 201) {
        throw new Error(`Failed to submit contact: ${res.status}`);
      }
    });

    // 8. Auth Endpoints
    await test('POST /api/auth/register creates user account', async () => {
      const res = await makeRequest('POST', '/api/auth/register', {
        name: 'Dev Student',
        email: `student_${Date.now()}@bmu.edu.in`,
        password: 'password123',
      });
      if (res.status !== 201 || !res.body.token) {
        throw new Error(`Failed to register user: ${JSON.stringify(res.body)}`);
      }
    });

  } finally {
    server.close();
  }

  console.log('\n========================================================');
  console.log(`📊 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
};

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  if (server) server.close();
  process.exit(1);
});
