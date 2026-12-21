/**
 * AI-to-AI Simulation Test
 *
 * Tests an automatic therapeutic interview
 * between the Therapist BOT and Patient BOT.
 */

require("dotenv").config();

const mongoose = require("mongoose");

const { connectDB } = require("../config/db");
const simulationService = require("../services/simulationService");

const SCENARIO_ID = "6b27b9e0811845409c5d1d4b";
const TEST_TURNS = 3;

/**
 * Executes the simulation test.
 */
async function testSimulation() {
  try {
    await connectDB();

    console.log("Starting AI-to-AI simulation test...");

    const conversation = await simulationService.runSimulation(
      SCENARIO_ID,
      TEST_TURNS,
    );

    console.log("\n===== SIMULATION RESULTS =====");

    console.log("Conversation ID:", conversation._id.toString());
    console.log("Conversation Type:", conversation.conversationType);
    console.log("Status:", conversation.status);
    console.log("Total Messages:", conversation.messages.length);
    console.log("Duration:", conversation.duration, "seconds");

    console.log("\n===== CONVERSATION =====");

    conversation.messages.forEach((message) => {
      const speaker = message.role === "user" ? "Therapist BOT" : "Patient BOT";

      console.log(`\n${speaker}:`);
      console.log(message.content);
    });

    if (
      conversation.conversationType !== "ai_to_ai" ||
      conversation.status !== "completed" ||
      conversation.messages.length !== TEST_TURNS * 2 ||
      !conversation.messages.every(
        (message, index) =>
          message.role === (index % 2 === 0 ? "user" : "assistant"),
      )
    ) {
      throw new Error("Simulation validation failed");
    }

    console.log("\nSimulation test passed successfully!");
  } catch (error) {
    console.error("Simulation test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

testSimulation();
