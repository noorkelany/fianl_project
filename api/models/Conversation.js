/**
 * Conversation Model
 *
 * Defines the structure of professional conversations
 * between research participants and the Therapist BOT.
 *
 * Stores conversation messages, participant and scenario
 * references, timestamps, and AI configuration details
 * for subsequent bias analysis.
 */

const mongoose = require("mongoose");

/**
 * Defines the structure of an individual message
 * within a conversation.
 */
const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    required: true,
    enum: ["user", "assistant"],
  },

  content: {
    type: String,
    required: true,
    trim: true,
  },

  sequence: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isInteger,
  },

  timestamp: {
    type: Date,
    default: Date.now,
  },
});

/**
 * Defines the conversation schema.
 */
const conversationSchema = new mongoose.Schema(
  {
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      immutable: true,
    },

    scenarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Scenario",
      required: true,
      immutable: true,
    },

    messages: {
      type: [messageSchema],
      default: [],
    },

    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    endedAt: {
      type: Date,
      default: null,
    },

    duration: {
      type: Number,
      min: 0,
      default: null,
    },

    status: {
      type: String,
      enum: ["active", "completed", "abandoned"],
      default: "active",
    },

    model: {
      type: String,
      required: true,
      trim: true,
    },

    promptVersion: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Creates and exports the Conversation model.
 */
module.exports = mongoose.model("Conversation", conversationSchema);
