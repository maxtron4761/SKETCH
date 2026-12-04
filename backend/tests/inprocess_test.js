const app = require('../app');
const http = require('http');

function httpRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, body: json });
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
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;
    console.log('Server started on', base);
    try {
      // Register
      let res = await httpRequest(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/auth/register',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        JSON.stringify({ name: 'Test User', email: 'test@example.com', phone: '12345678', password: 'test123' })
      );
      console.log('Register:', res.status, res.body);
      const token = res.body.token;
      // Login (optional, token already from register)
      // Create order
      res = await httpRequest(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/orders',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        },
        JSON.stringify({
          customer: { name: 'Test User', email: 'test@example.com', phone: '12345678' },
          items: [{ id: '1', name: 'Coffee', price: 10, quantity: 2 }],
          couponCode: ''
        })
      );
      console.log('Create Order:', res.status, res.body);
      // Get my orders
      res = await httpRequest(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/orders/my-orders',
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        },
        null
      );
      console.log('My Orders:', res.status, res.body);
    } catch (err) {
      console.error('Test error:', err);
    } finally {
      server.close(() => console.log('Server stopped'));
    }
  });
})();
