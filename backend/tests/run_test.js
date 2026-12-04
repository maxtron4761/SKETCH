const http = require('http');
const fetch = require('node-fetch'); // using node-fetch if available, fallback to http

const API_BASE = 'http://localhost:5000';

async function registerUser() {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test User', email: 'test@example.com', phone: '12345678', password: 'test123' }),
  });
  const data = await res.json();
  console.log('Register status', res.status, data);
  return data.token;
}

async function createOrder(token) {
  const orderPayload = {
    customer: { name: 'Test User', email: 'test@example.com', phone: '12345678' },
    items: [{ id: '1', name: 'Coffee', price: 10, quantity: 2 }],
    couponCode: ''
  };
  const res = await fetch(`${API_BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(orderPayload),
  });
  const data = await res.json();
  console.log('Create order status', res.status, data);
}

(async () => {
  try {
    const token = await registerUser();
    if (token) await createOrder(token);
  } catch (e) {
    console.error('Error during test', e);
  }
})();
