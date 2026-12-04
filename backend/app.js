const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { getDBStatus } = require('./config/database');

// Import routes
const reservationRoutes = require('./routes/reservationRoutes');
const orderRoutes = require('./routes/orderRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const menuRoutes = require('./routes/menuRoutes');
const contactRoutes = require('./routes/contactRoutes');
const jsonRoutes = require('./routes/jsonRoutes');
const couponRoutes = require('./routes/couponRoutes');
const weatherRoutes = require('./routes/weatherRoutes');

const app = express();

// Middleware
app.use(
  cors({
    origin: '*', // Allow all origins for seamless development and live server testing
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HTTP request logging in console
app.use(morgan('dev'));

// Serve existing frontend files statically
const frontendPath = path.join(__dirname, '..', 'SKETCH');
app.use(express.static(frontendPath));

// Health / Diagnostic status endpoint
app.get('/api/status', (req, res) => {
  const dbStatus = getDBStatus();
  return res.status(200).json({
    status: 'ONLINE',
    project: 'Sketch Cafe — Artisanal Dining & Slow Brews',
    environment: process.env.NODE_ENV || 'development',
    serverTime: new Date().toISOString(),
    database: {
      provider: 'MongoDB Atlas',
      connected: dbStatus.connected,
      readyState: dbStatus.readyState,
      host: dbStatus.host || 'Not connected (Local JSON Mode Active)',
    },
    localStorage: {
      enabled: true,
      dataDirectory: 'backend/data/',
      activeFiles: [
        'submissions.json',
        'reservations.json',
        'orders.json',
        'contacts.json',
        'users.json',
      ],
    },
    apis: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        me: 'GET /api/auth/me',
      },
      profile: {
        getProfile: 'GET /api/users/profile',
        updateProfile: 'PUT /api/users/profile',
      },
      menu: {
        getMenu: 'GET /api/menu',
      },
      orders: {
        createOrder: 'POST /api/orders (Auth Required)',
        myOrders: 'GET /api/orders/my-orders (Auth Required)',
        getOrder: 'GET /api/orders/:id (Auth & Ownership Required)',
        allOrders: 'GET /api/orders (Staff/Admin Auth Strictly Required)',
        updateOrder: 'PUT /api/orders/:id (Auth & Ownership Required)',
        deleteOrder: 'DELETE /api/orders/:id (Auth & Ownership Required)',
      },
      reservations: '/api/reservations',
      contact: '/api/contact',
      jsonStore: '/api/json/submissions',
      coupons: '/api/coupons/apply',
      weather: '/api/weather',
    },
  });
});

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/json', jsonRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/weather', weatherRoutes);

// 404 Handler for undefined API routes
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API Route ${req.originalUrl} not found on this server.`,
  });
});

// Fallback to frontend index.html for browser routes
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Centralized error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'An internal server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

module.exports = app;
