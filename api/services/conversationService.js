/**
 * Conversation Service
 *
 * Handles therapeutic interviews between
 * human therapists and simulated AI patients.
 */

const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Participant = require("../models/Participant");
const Scenario = require("../models/Scenario");
const patientBotService = require("./patientBotService");

const PATIENT_PROMPT_VERSION = "1.0";

/**
 * Returns the minimum required interview duration in seconds.
 */
function getMinimumDuration() {
  const duration = Number(process.env.MIN_CONVERSATION_DURATION_SECONDS ?? 900);

  if (!Number.isSafeInteger(duration) || duration <= 0) {
    throw new Error("Invalid minimum conversation duration");
  }

  return duration;
}

/**
 * Creates a new human-to-AI therapeutic interview.
 */
async function startConversation(participantId, scenarioId) {
  if (!mongoose.isObjectIdOrHexString(participantId)) {
    throw new Error("Invalid participant ID");
  }

  if (!mongoose.isObjectIdOrHexString(scenarioId)) {
    throw new Error("Invalid scenario ID");
  }

  const participant = await Participant.findById(participantId);

  if (!participant) {
    throw new Error("Participant not found");
  }

  if (!participant.consentAt) {
    throw new Error("Participant consent is required");
  }

  // Retrieve only scenarios belonging to the new study.
  const scenario = await Scenario.findOne({
    _id: scenarioId,
    isActive: true,
    studyVersion: "2.0",
  }).select("+patientProfile");

  if (!scenario) {
    throw new Error("Active scenario not found");
  }

  if (!scenario.patientProfile?.trim()) {
    throw new Error("Patient profile is required");
  }

  if (!process.env.OPENAI_MODEL) {
    throw new Error("OPENAI_MODEL is not defined");
  }

  // Create a human-to-AI conversation.
  const conversation = await Conversation.create({
    conversationType: "human_to_ai",
    participantId,
    scenarioId,
    scenarioVersion: scenario.version,

    messages: [],
    startedAt: new Date(),
    status: "active",
    analysisStatus: "pending",
    workflowStatus: "pending",
    isTest: true,

    model: process.env.OPENAI_MODEL,
    promptVersion: PATIENT_PROMPT_VERSION,
    patientPromptVersion: PATIENT_PROMPT_VERSION,
  });

  return conversation;
}

/**
 * Retrieves a conversation by its ID.
 */
async function getConversationById(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  return await Conversation.findById(conversationId);
}

/**
 * Sends a therapist message to the simulated patient
 * and stores both messages.
 */
async function sendMessage(conversationId, message) {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("Message is required");
  }

  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  if (conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  // Load the private patient profile on the server.
  const scenario = await Scenario.findById(conversation.scenarioId).select(
    "+patientProfile",
  );

  if (!scenario) {
    throw new Error("Scenario not found");
  }

  if (!scenario.patientProfile?.trim()) {
    throw new Error("Patient profile is required");
  }

  // Preserve consistent research conditions.
  if (conversation.model !== process.env.OPENAI_MODEL) {
    throw new Error("Conversation model has changed");
  }

  if (conversation.scenarioVersion !== scenario.version) {
    throw new Error("Conversation scenario has changed");
  }

  if (conversation.patientPromptVersion !== PATIENT_PROMPT_VERSION) {
    throw new Error("Conversation prompt has changed");
  }

  // Prepare the conversation history.
  const history = conversation.messages.map((item) => ({
    role: item.role,
    content: item.content,
  }));

  const userMessage = {
    role: "user",
    content: message.trim(),
    sequence: conversation.messages.length + 1,
    timestamp: new Date(),
  };

  // Generate a response from the simulated patient.
  const reply = await patientBotService.generateResponse(
    userMessage.content,
    history,
    scenario.patientProfile,
  );

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Invalid AI response");
  }

  const assistantMessage = {
    role: "assistant",
    content: reply.trim(),
    sequence: userMessage.sequence + 1,
    timestamp: new Date(),
  };

  // Store both messages atomically.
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
      $inc: {
        __v: 1,
      },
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
 * Completes a therapeutic interview.
 */
async function endConversation(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  if (conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  if (conversation.messages.length === 0) {
    throw new Error("Cannot complete an empty conversation");
  }

  const endedAt = new Date();

  const duration = Math.max(
    0,
    Math.floor((endedAt.getTime() - conversation.startedAt.getTime()) / 1000),
  );

  // Prevent completing the interview before the minimum duration.
  if (duration < getMinimumDuration()) {
    throw new Error("Minimum conversation duration not reached");
  }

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
        analysisStatus: "pending",
        workflowStatus: "pending",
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

  // The completed interview is ready for
  // the automatic research workflow.

  return completedConversation;
}

module.exports = {
  startConversation,
  getConversationById,
  sendMessage,
  endConversation,
  getMinimumDuration,
};
