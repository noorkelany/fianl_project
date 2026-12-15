/**
 * Conversation Service
 *
 * Handles the creation, management, and storage
 * of professional conversations between therapists
 * and the AI BOT.
 */

const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Participant = require("../models/Participant");
const Scenario = require("../models/Scenario");
const therapistBotService = require("./therapistBotService");
const biasAnalysisService = require("./biasAnalysisService");
/**
 * Creates a new conversation for a research participant.
 *
 * @param {string} participantId - The participant identifier.
 * @param {string} scenarioId - The therapeutic scenario identifier.
 * @returns {Promise<Object>} The newly created conversation.
 */
async function startConversation(participantId, scenarioId) {
  // Validate the participant identifier.
  if (!mongoose.isObjectIdOrHexString(participantId)) {
    throw new Error("Invalid participant ID");
  }

  // Validate the scenario identifier.
  if (!mongoose.isObjectIdOrHexString(scenarioId)) {
    throw new Error("Invalid scenario ID");
  }

  // Verify that the participant exists.
  const participant = await Participant.findById(participantId);

  if (!participant) {
    throw new Error("Participant not found");
  }

  // Verify that the participant has provided consent.
  if (!participant.consentAt) {
    throw new Error("Participant consent is required");
  }

  // Verify that the scenario exists and is active.
  const scenario = await Scenario.findOne({
    _id: scenarioId,
    isActive: true,
  });

  if (!scenario) {
    throw new Error("Active scenario not found");
  }

  // Verify that the AI model is configured.
  if (!process.env.OPENAI_MODEL) {
    throw new Error("OPENAI_MODEL is not defined");
  }

  // Create and store a new conversation.
  const conversation = await Conversation.create({
    participantId,
    scenarioId,
    messages: [],
    startedAt: new Date(),
    status: "active",
    model: process.env.OPENAI_MODEL,
    promptVersion: "1.2",
  });

  return conversation;
}
/**
 * Retrieves an existing conversation by its ID.
 *
 * @param {string} conversationId - The conversation identifier.
 * @returns {Promise<Object|null>} The requested conversation.
 */
async function getConversationById(conversationId) {
  // Validate the conversation identifier.
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  // Retrieve the conversation from the database.
  const conversation = await Conversation.findById(conversationId);

  return conversation;
}

/**
 * Sends a therapist message to the AI BOT and stores
 * both messages in the conversation.
 *
 * @param {string} conversationId - The conversation identifier.
 * @param {string} message - The therapist's message.
 * @returns {Promise<Object>} The updated conversation and AI reply.
 */
async function sendMessage(conversationId, message) {
  // Validate the message.
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("Message is required");
  }

  // Retrieve the conversation.
  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  // Verify that the conversation is still active.
  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  // Retrieve the therapeutic scenario.
  const scenario = await Scenario.findById(conversation.scenarioId);

  if (!scenario) {
    throw new Error("Scenario not found");
  }

  // Verify that the configured AI model has not changed.
  if (conversation.model !== process.env.OPENAI_MODEL) {
    throw new Error("Conversation model has changed");
  }

  // Prepare the scenario context.
  const scenarioContext = {
    role: "user",
    content:
      `מקרה טיפולי: ${scenario.title}\n` +
      `תיאור המקרה: ${scenario.description}\n` +
      `הנחיות: ${scenario.instructions}`,
  };

  // Prepare the conversation history.
  const history = [
    scenarioContext,
    ...conversation.messages.map((item) => ({
      role: item.role,
      content: item.content,
    })),
  ];

  const userMessage = {
    role: "user",
    content: message.trim(),
    sequence: conversation.messages.length + 1,
    timestamp: new Date(),
  };

  // Generate the AI response.
  const reply = await therapistBotService.generateResponse(
    userMessage.content,
    history,
  );

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Invalid AI response");
  }

  // Prepare the AI message.
  const assistantMessage = {
    role: "assistant",
    content: reply.trim(),
    sequence: userMessage.sequence + 1,
    timestamp: new Date(),
  };

  // Store both messages only if the conversation has not changed.
  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      __v: conversation.__v,
    },
    {
      $push: {
        messages: {
          $each: [userMessage, assistantMessage],
        },
      },
      $inc: { __v: 1 },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedConversation) {
    throw new Error("Conversation changed. Please retry");
  }

  return {
    conversation: updatedConversation,
    reply: assistantMessage.content,
  };
}

/**
 * Runs automatic bias analysis in the background.
 *
 * @param {string} conversationId - The completed conversation ID.
 */
async function runBackgroundBiasAnalysis(conversationId) {
  try {
    console.log("Starting automatic bias analysis...");

    const analysis =
      await biasAnalysisService.analyzeConversation(conversationId);

    console.log("Automatic bias analysis completed successfully!");
    console.log("Analysis ID:", analysis._id.toString());
  } catch (error) {
    console.error("Automatic bias analysis failed:", error.message);
  }
}

/**
 * Completes an active conversation and calculates
 * its total duration in seconds.
 *
 * @param {string} conversationId - The conversation identifier.
 * @returns {Promise<Object>} The completed conversation.
 */
async function endConversation(conversationId) {
  // Retrieve the conversation.
  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  // Verify that the conversation is active.
  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  // Verify that the conversation contains messages.
  if (conversation.messages.length === 0) {
    throw new Error("Cannot complete an empty conversation");
  }

  // Record the conversation end time.
  const endedAt = new Date();

  // Calculate the conversation duration in seconds.
  const duration = Math.max(
    0,
    Math.floor((endedAt.getTime() - conversation.startedAt.getTime()) / 1000),
  );

  // Complete the conversation if it has not changed.
  const completedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      __v: conversation.__v,
    },
    {
      $set: {
        endedAt,
        duration,
        status: "completed",
      },
      $inc: {
        __v: 1,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!completedConversation) {
    throw new Error("Conversation changed. Please retry");
  }

  // Start automatic bias analysis without blocking the response.
  void runBackgroundBiasAnalysis(completedConversation._id.toString());

  return completedConversation;
}
/**
 * Exports conversation service functions.
 */
module.exports = {
  startConversation,
  getConversationById,
  sendMessage,
  endConversation,
};
