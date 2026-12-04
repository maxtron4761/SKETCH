const request = require('supertest');
const app = require('../app');

(async () => {
  try {
    const res = await request(app)
      .post('/api/orders')
      .send({
        customer: { name: 'Test User', email: 'test@example.com', phone: '12345678' },
        items: [{ id: '1', name: 'Coffee', price: 10, quantity: 2 }],
        couponCode: ''
      })
      .set('Accept', 'application/json');
    console.log('Status:', res.statusCode);
    console.log('Body:', JSON.stringify(res.body, null, 2));
  } catch (err) {
    console.error('Test error:', err);
  }
})();
