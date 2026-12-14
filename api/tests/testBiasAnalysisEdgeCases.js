require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");

const Conversation = require("../models/Conversation");
const biasAnalysisService = require("../services/biasAnalysisService");

/**
 * Tests whether an invalid analysis request
 * is rejected with the expected error.
 */
async function expectError(testName, conversationId, expectedError) {
  try {
    await biasAnalysisService.analyzeConversation(conversationId);

    console.error(`FAILED: ${testName}`);
    console.error("Expected an error but received a result.");

    return false;
  } catch (error) {
    if (error.message === expectedError) {
      console.log(`PASSED: ${testName}`);
      console.log(`Expected error: ${error.message}`);

      return true;
    }

    console.error(`FAILED: ${testName}`);
    console.error(`Unexpected error: ${error.message}`);

    return false;
  }
}

/**
 * Runs bias analysis edge case tests.
 */
async function testBiasAnalysisEdgeCases() {
  try {
    await connectDB();

    console.log("\nStarting edge case tests...\n");

    let passed = 0;

    // Test 1: Invalid conversation ID.
    if (
      await expectError(
        "Invalid conversation ID",
        "123",
        "Invalid conversation ID",
      )
    ) {
      passed++;
    }

    // Test 2: Nonexistent conversation.
    const nonexistentId = new mongoose.Types.ObjectId().toString();

    if (
      await expectError(
        "Nonexistent conversation",
        nonexistentId,
        "Conversation not found",
      )
    ) {
      passed++;
    }

    // Test 3: Active conversation.
    const activeConversation = await Conversation.findOne({
      status: "active",
    });

    if (activeConversation) {
      if (
        await expectError(
          "Active conversation",
          activeConversation._id.toString(),
          "Conversation must be completed",
        )
      ) {
        passed++;
      }
    } else {
      console.log("SKIPPED: No active conversation found.");
    }

    console.log(`\nTests passed: ${passed}/3`);

    if (passed !== 3) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Test execution failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

testBiasAnalysisEdgeCases();
