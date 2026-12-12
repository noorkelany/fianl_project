/**
 * MongoDB Connection Test
 *
 * Verifies that the application can successfully
 * connect to the MongoDB Atlas cloud database.
 */

require("dotenv").config();

const mongoose = require("mongoose");

/**
 * Tests the MongoDB connection.
 */
async function testMongoDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    // Verify that the database responds.
    await mongoose.connection.db.command({ ping: 1 });

    console.log("MongoDB connection successful!");
    console.log("Database:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);
  } catch (error) {
    console.error("MongoDB connection failed:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    // Close the connection after completing the test.
    await mongoose.disconnect();
  }
}

testMongoDB();
