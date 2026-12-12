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

/**
 * Establishes a connection to the MongoDB database.
 *
 * @returns {Promise<void>}
 * @throws {Error} If the database connection fails.
 */
async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not defined");
  }

  await mongoose.connect(process.env.MONGO_URI);

  console.log("MongoDB connected successfully!");
  console.log("Database:", mongoose.connection.name);
}

/**
 * Exports the database connection function
 * for use by the main application.
 */
module.exports = { connectDB };
