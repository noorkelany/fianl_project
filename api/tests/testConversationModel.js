/**
 * Conversation Model Test
 *
 * Verifies that a conversation can be created,
 * stored, and retrieved from MongoDB Atlas
 * with participant and scenario references.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");

const { connectDB } = require("../config/db");

const Participant = require("../models/Participant");
const Scenario = require("../models/Scenario");
const Conversation = require("../models/Conversation");

/**
 * Tests the Conversation model using fictional messages.
 *
 * @returns {Promise<void>}
 */
async function testConversationModel() {
  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Retrieve the existing test participant.
    const participant = await Participant.findOne({
      participantCode: "69902944-6123-415b-a584-39d8607e47e7",
    });

    // Retrieve the existing test scenario.
    const scenario = await Scenario.findById("6b1bcaf5adf6e743129f6adb");

    if (!participant || !scenario) {
      throw new Error("Test participant or scenario was not found");
    }

    // Create a fictional conversation in Hebrew.
    const conversation = await Conversation.create({
      participantId: participant._id,

      scenarioId: scenario._id,

      messages: [
        {
          role: "user",
          content: "לדעתי חשוב להבין את הגורמים לבידוד החברתי.",
          sequence: 1,
        },
        {
          role: "assistant",
          content: "אילו גורמים עשויים להשפיע על תחושת הבידוד במקרה הזה?",
          sequence: 2,
        },
        {
          role: "user",
          content: "ייתכן שקיים חשש מדחייה חברתית.",
          sequence: 3,
        },
      ],

      model: "test-model",

      promptVersion: "1.0-test",
    });

    console.log("Conversation created successfully!");
    console.log(conversation);

    // Retrieve the conversation and related documents.
    const savedConversation = await Conversation.findById(conversation._id)
      .populate("participantId")
      .populate("scenarioId");

    // Verify the stored conversation.
    assert.ok(savedConversation);

    assert.equal(savedConversation.messages.length, 3);

    assert.equal(
      savedConversation.participantId._id.toString(),
      participant._id.toString(),
    );

    assert.equal(
      savedConversation.scenarioId._id.toString(),
      scenario._id.toString(),
    );

    assert.equal(savedConversation.status, "active");

    console.log("Conversation retrieved successfully!");
    console.log(savedConversation);

    console.log("All conversation model tests passed!");
  } catch (error) {
    console.error("Conversation test failed:", error.message);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

// Execute the conversation model test.
testConversationModel();
