/**
 * Database Configuration
 *
 * Responsible for establishing a connection
 * between the application and MongoDB Atlas.
 *
 * This module centralizes database connection
 * logic to support a modular architecture.
 */

const mongoose = require("mongoose");

let connectionPromise = null;

async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not defined");
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI).finally(() => {
      connectionPromise = null;
    });
  }

  await connectionPromise;

  console.log("MongoDB connected successfully!");
  console.log("Database:", mongoose.connection.name);
}

module.exports = { connectDB };
