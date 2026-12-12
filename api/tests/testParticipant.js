/**
 * Participant Model Test
 *
 * Verifies that a research participant can be
 * created, stored, and retrieved from MongoDB Atlas.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Participant = require("../models/Participant");

/**
 * Tests the Participant model using fictional data.
 *
 * @returns {Promise<void>}
 */
async function testParticipant() {
  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Create a fictional research participant.
    const participant = await Participant.create({
      ageRange: "30-39",
      gender: "Female",
      profession: "Psychologist",
      yearsOfExperience: 5,
      education: "Master's degree",
      consentAt: new Date(),
    });

    console.log("Participant created successfully!");
    console.log(participant);

    // Retrieve the participant from the database.
    const savedParticipant = await Participant.findById(participant._id);

    if (!savedParticipant) {
      throw new Error("Participant was not found");
    }

    console.log("Participant retrieved successfully!");
    console.log(savedParticipant);
  } catch (error) {
    console.error("Participant test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

// Execute the participant model test.
testParticipant();
