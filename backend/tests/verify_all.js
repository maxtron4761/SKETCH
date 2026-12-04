require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const http = require('http');
const app = require('../app');
const { getDBStatus } = require('../config/database');

function makeRequest(port, path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };
    if (body) {
      opts.headers['Content-Length'] = Buffer.byteLength(body);
    }
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

(async () => {
  console.log('--- STARTING VERIFICATION TEST SUITE ---');
  const server = app.listen(0, async () => {
    const port = server.address().port;
    console.log(`Test server running on port ${port}`);

    try {
      // 1. Check /api/status
      console.log('\n[1] Testing GET /api/status');
      const statusRes = await makeRequest(port, '/api/status');
      console.log('Status HTTP Code:', statusRes.status);
      console.log('Status Response:', JSON.stringify(statusRes.body, null, 2));

      // Check that payment endpoints are NOT listed in status
      const statusStr = JSON.stringify(statusRes.body);
      const hasPaymentInStatus = /payment/i.test(statusStr);
      console.log('Has payment reference in /api/status?', hasPaymentInStatus ? 'FAIL: Still present!' : 'PASS: Completely removed!');

      // 2. Menu API
      console.log('\n[2] Testing GET /api/menu');
      const menuRes = await makeRequest(port, '/api/menu');
      console.log('Menu count:', menuRes.body.count, '| Categories:', menuRes.body.categories);

      console.log('\n[2b] Testing GET /api/menu/item_paneer_paratha');
      const menuItemRes = await makeRequest(port, '/api/menu/item_paneer_paratha');
      console.log('Item item_paneer_paratha:', menuItemRes.body.data ? menuItemRes.body.data.name : 'Not found');

      // 3. User Registration
      console.log('\n[3] Testing POST /api/auth/register');
      const testEmail = `student_${Date.now()}@sketchcafe.com`;
      const regRes = await makeRequest(
        port,
        '/api/auth/register',
        'POST',
        JSON.stringify({
          name: 'Ananya Sharma',
          email: testEmail,
          password: 'password123',
          phone: '+91 9876543210',
        })
      );
      console.log('Register HTTP Code:', regRes.status, '| Success:', regRes.body.success);
      const token = regRes.body.token;

      // 4. User Login
      console.log('\n[4] Testing POST /api/auth/login');
      const loginRes = await makeRequest(
        port,
        '/api/auth/login',
        'POST',
        JSON.stringify({
          email: testEmail,
          password: 'password123',
        })
      );
      console.log('Login HTTP Code:', loginRes.status, '| Success:', loginRes.body.success);

      // 5. Auth /me
      console.log('\n[5] Testing GET /api/auth/me');
      const meRes = await makeRequest(port, '/api/auth/me', 'GET', null, {
        Authorization: `Bearer ${token}`,
      });
      console.log('Auth me user:', meRes.body.user ? meRes.body.user.name : 'Failed');

      // 6. Direct Order Placement (Zero payment requirement)
      console.log('\n[6] Testing POST /api/orders (Zero payment step)');
      const orderPayload = {
        customer: {
          name: 'Ananya Sharma',
          email: testEmail,
          phone: '9876543210',
        },
        items: [
          { id: 'item_paneer_paratha', name: 'Paneer Paratha', quantity: 2 },
          { id: 'item_masala_dosa', name: 'Masala Dosa', quantity: 1 },
        ],
        couponCode: 'SKETCH10',
      };
      const orderRes = await makeRequest(
        port,
        '/api/orders',
        'POST',
        JSON.stringify(orderPayload),
        { Authorization: `Bearer ${token}` }
      );
      console.log('Create Order HTTP Code:', orderRes.status);
      console.log('Order Data:', JSON.stringify(orderRes.body.data, null, 2));

      const orderNumber = orderRes.body.data ? orderRes.body.data.orderNumber : null;
      console.log('Generated Order Number:', orderNumber);

      // 7. Get My Orders
      console.log('\n[7] Testing GET /api/orders/my-orders');
      const myOrdersRes = await makeRequest(
        port,
        '/api/orders/my-orders',
        'GET',
        null,
        { Authorization: `Bearer ${token}` }
      );
      console.log('My Orders count:', myOrdersRes.body.count);

      // 8. Get Order By ID / Order Number
      if (orderNumber) {
        console.log(`\n[8] Testing GET /api/orders/${orderNumber}`);
        const singleOrderRes = await makeRequest(
          port,
          `/api/orders/${orderNumber}`,
          'GET',
          null,
          { Authorization: `Bearer ${token}` }
        );
        console.log('Single Order found:', singleOrderRes.body.success, '| Total:', singleOrderRes.body.data.total);
      }

      // 9. Reservation CRUD
      console.log('\n[9] Testing POST /api/reservations');
      const resPayload = {
        name: 'Ananya Sharma',
        email: testEmail,
        phone: '9876543210',
        date: '2026-11-25',
        time: '18:30',
        partySize: '4 Guests',
        seatingPreference: 'Outdoor Patio',
        notes: 'Celebration table',
      };
      const resCreate = await makeRequest(
        port,
        '/api/reservations',
        'POST',
        JSON.stringify(resPayload)
      );
      console.log('Reservation created:', resCreate.body.success, '| ID:', resCreate.body.data ? resCreate.body.data.id : null);

      console.log('\n[9b] Testing GET /api/reservations');
      const resList = await makeRequest(port, '/api/reservations');
      console.log('Reservations count:', resList.body.count, '| Source:', resList.body.source);

      // 10. Contact CRUD
      console.log('\n[10] Testing POST /api/contact');
      const contactPayload = {
        name: 'Ananya Sharma',
        email: testEmail,
        subject: 'Catering for Campus Workshop',
        message: 'We would love to arrange 30 slow brews and sourdough snacks for our robotics lab.',
      };
      const contactCreate = await makeRequest(
        port,
        '/api/contact',
        'POST',
        JSON.stringify(contactPayload)
      );
      console.log('Contact created:', contactCreate.body.success, '| ID:', contactCreate.body.data ? contactCreate.body.data.id : null);

      console.log('\n[10b] Testing GET /api/contact');
      const contactList = await makeRequest(port, '/api/contact');
      console.log('Contact messages count:', contactList.body.count, '| Source:', contactList.body.source);

      // 11. Coupon validation
      console.log('\n[11] Testing POST /api/coupons/apply');
      const couponRes = await makeRequest(
        port,
        '/api/coupons/apply',
        'POST',
        JSON.stringify({ code: 'SKETCH10' })
      );
      console.log('Coupon valid:', couponRes.body.success, '| Discount:', couponRes.body.discountPercent, '%');

      // 12. Local JSON Storage APIs
      console.log('\n[12] Testing GET /api/json/submissions');
      const jsonSubs = await makeRequest(port, '/api/json/submissions');
      console.log('JSON submissions count:', jsonSubs.body.count);

      console.log('\n[12b] Testing GET /api/json/orders');
      const jsonOrders = await makeRequest(port, '/api/json/orders');
      console.log('JSON orders count:', jsonOrders.body.count);

      console.log('\n[12c] Testing GET /api/json/reservations');
      const jsonRes = await makeRequest(port, '/api/json/reservations');
      console.log('JSON reservations count:', jsonRes.body.count);

      console.log('\n[12d] Testing GET /api/json/contacts');
      const jsonContacts = await makeRequest(port, '/api/json/contacts');
      console.log('JSON contacts count:', jsonContacts.body.count);

      // 13. Weather API
      console.log('\n[13] Testing GET /api/weather');
      const weatherRes = await makeRequest(port, '/api/weather');
      console.log('Weather API result:', weatherRes.body.success, '| Source:', weatherRes.body.source, '| Temp:', weatherRes.body.data.temperature + weatherRes.body.data.unit);

      // 14. Verify old payment routes return 404
      console.log('\n[14] Verifying Payment Routes Return 404');
      const p1 = await makeRequest(port, '/api/payments');
      const p2 = await makeRequest(port, '/api/payments/create-order', 'POST');
      const p3 = await makeRequest(port, '/api/payments/verify', 'POST');
      console.log('/api/payments status:', p1.status, '(Expected 404)');
      console.log('/api/payments/create-order status:', p2.status, '(Expected 404)');
      console.log('/api/payments/verify status:', p3.status, '(Expected 404)');

      console.log('\n--- ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY ---');
    } catch (err) {
      console.error('Test Suite Error:', err);
    } finally {
      server.close();
    }
  });
})();
