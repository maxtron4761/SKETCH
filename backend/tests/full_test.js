const request = require('supertest');
const app = require('../app');

(async () => {
  try {
    // Register user
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', phone: '12345678', password: 'test123' })
      .set('Accept', 'application/json');
    console.log('Register:', registerRes.statusCode, registerRes.body);
    const token = registerRes.body.token;
    if (!token) {
      console.error('No token received, aborting');
      return;
    }
    // Create order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customer: { name: 'Test User', email: 'test@example.com', phone: '12345678' },
        items: [{ id: '1', name: 'Coffee', price: 10, quantity: 2 }],
        couponCode: ''
      })
      .set('Accept', 'application/json');
    console.log('Create Order:', orderRes.statusCode, orderRes.body);
    // Fetch my orders
    const myOrdersRes = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${token}`);
    console.log('My Orders:', myOrdersRes.statusCode, myOrdersRes.body);
  } catch (err) {
    console.error('Test error:', err);
  }
})();
