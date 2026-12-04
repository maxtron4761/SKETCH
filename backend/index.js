const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config(); // Fallback to root cwd if present
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/database');
const { ensureFileExists } = require('./utils/jsonStorage');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Initialize local JSON files for Evaluation 2
    await ensureFileExists('submissions.json');
    await ensureFileExists('reservations.json');
    await ensureFileExists('orders.json');
    await ensureFileExists('contacts.json');
    await ensureFileExists('users.json');

    // 2. Connect to MongoDB Atlas for Evaluation 3 (graceful fallback if credentials pending)
    await connectDB();

    // 3. Start HTTP server
    const server = http.createServer(app);

    server.listen(PORT, () => {
      console.log('====================================================');
      console.log('   ☕  SKETCH CAFE BACKEND SERVER IS RUNNING  ☕    ');
      console.log('====================================================');
      console.log(`📡 Local Server URL:     http://localhost:${PORT}`);
      console.log(`🌐 System Status API:    http://localhost:${PORT}/api/status`);
      console.log(`📄 Local JSON Storage:   backend/data/*.json (Active)`);
      console.log(`🍃 MongoDB Atlas Status: ${process.env.MONGODB_URI ? 'Configured' : 'Awaiting credentials in .env'}`);
      console.log('====================================================\n');
    });

    // Handle unexpected errors gracefully
    process.on('unhandledRejection', (err) => {
      console.error('Unhandled Rejection:', err.message);
    });

    process.on('uncaughtException', (err) => {
      console.error('Uncaught Exception:', err.message);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
