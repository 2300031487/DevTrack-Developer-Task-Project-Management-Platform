const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the configured MONGO_URI.
 * Supports both local MongoDB instances and MongoDB Atlas clusters.
 */
const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not defined.');
  }

  const conn = await mongoose.connect(uri);
  return conn;
};

module.exports = connectDB;
