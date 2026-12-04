const mongoose = require('mongoose');

let isConnected = false;

// Register connection lifecycle event listeners
mongoose.connection.on('connected', () => {
  isConnected = true;
  console.log(`✅ MongoDB Atlas Connection Active [Host: ${mongoose.connection.host}]`);
});

mongoose.connection.on('error', (err) => {
  isConnected = false;
  console.error(`❌ MongoDB Atlas Connection Error: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('⚠️  MongoDB Atlas Disconnected. Local JSON fallback storage remains active.');
});

mongoose.connection.on('reconnected', () => {
  isConnected = true;
  console.log('🔄 MongoDB Atlas Reconnected successfully.');
});

const connectDB = async () => {
  const uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';

  if (!uri || uri.includes('<password>') || uri.includes('YOUR_MONGODB_URI') || uri.includes('your_mongodb')) {
    console.warn('\n⚠️  MongoDB Atlas URI is not configured yet in backend/.env');
    console.warn('ℹ️  Operating in LOCAL JSON FALLBACK mode.');
    console.warn('ℹ️  To connect MongoDB Atlas, update MONGODB_URI in backend/.env\n');
    isConnected = false;
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout quickly if unreachable instead of hanging
    });
    isConnected = true;
    console.log(`\n✅ MongoDB Atlas Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`\n❌ MongoDB Atlas Connection Error: ${error.message}`);
    console.warn('ℹ️  Falling back to LOCAL JSON storage mode. The server remains fully operational.\n');
    isConnected = false;
    return false;
  }
};

const getDBStatus = () => {
  const ready = mongoose.connection.readyState;
  return {
    connected: ready === 1,
    readyState: ready, // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    host: ready === 1 ? (mongoose.connection.host || 'MongoDB Atlas') : 'Not connected (Local JSON Mode Active)',
  };
};

module.exports = { connectDB, getDBStatus };
