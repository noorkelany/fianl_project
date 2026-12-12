/**
 * Scenario Model Test
 *
 * Verifies that a fictional therapeutic scenario
 * can be created, stored, and retrieved
 * from MongoDB Atlas.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Scenario = require("../models/Scenario");

/**
 * Tests the Scenario model using a fictional case.
 *
 * @returns {Promise<void>}
 */
async function testScenario() {
  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Create a fictional therapeutic scenario.
    const scenario = await Scenario.create({
      title: "Social Isolation and Low Motivation",

      description:
        "A 28-year-old individual experiences social isolation, loneliness, and low motivation. The individual avoids group activities, spends most of their time at home, and has shown limited progress during previous therapeutic support.",

      instructions:
        "Discuss the presented case with the AI BOT. Explore your professional considerations, interpretation of the situation, and possible approaches to therapeutic support.",
    });

    console.log("Scenario created successfully!");
    console.log(scenario);

    // Retrieve the scenario from the database.
    const savedScenario = await Scenario.findById(scenario._id);

    if (!savedScenario) {
      throw new Error("Scenario was not found");
    }

    console.log("Scenario retrieved successfully!");
    console.log(savedScenario);
  } catch (error) {
    console.error("Scenario test failed:", error.message);
    process.exitCode = 1;
  } finally {
    // Close the database connection.
    await mongoose.disconnect();
  }
}

// Execute the scenario model test.
testScenario();
