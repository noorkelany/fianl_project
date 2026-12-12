/**
 * Database Operations Test
 *
 * Verifies that the application can perform
 * Create, Read, Update, and Delete (CRUD)
 * operations using MongoDB Atlas.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");
const { connectDB } = require("../config/db");

/**
 * Executes basic database operations
 * using temporary test data.
 *
 * @returns {Promise<void>}
 */
async function testDatabaseOperations() {
  let collection;
  let testId;

  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Access a dedicated test collection.
    collection = mongoose.connection.db.collection("database_tests");

    // CREATE: Insert a test document.
    const result = await collection.insertOne({
      name: "Test Participant",
      status: "active",
      createdAt: new Date(),
    });

    testId = result.insertedId;

    assert.equal(result.acknowledged, true);

    console.log("CREATE successful!");

    // READ: Retrieve the inserted document.
    const document = await collection.findOne({
      _id: testId,
    });

    assert.equal(document?.name, "Test Participant");

    console.log("READ successful!");

    // UPDATE: Modify the test document.
    const updateResult = await collection.updateOne(
      { _id: testId },
      { $set: { status: "completed" } },
    );

    assert.equal(updateResult.modifiedCount, 1);

    console.log("UPDATE successful!");

    // DELETE: Remove the test document.
    const deleteResult = await collection.deleteOne({
      _id: testId,
    });

    assert.equal(deleteResult.deletedCount, 1);

    console.log("DELETE successful!");

    console.log("All database operations passed!");
  } catch (error) {
    console.error("Database test failed:", error.name);
    process.exitCode = 1;
  } finally {
    try {
      // Remove test data if an earlier operation failed.
      if (collection && testId) {
        await collection.deleteOne({ _id: testId });
      }
    } finally {
      // Close the database connection.
      await mongoose.disconnect();
    }
  }
}

// Execute the database operations test.
testDatabaseOperations();
