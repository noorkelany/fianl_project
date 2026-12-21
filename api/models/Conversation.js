/**
 * Conversation Model
 *
 * Stores therapeutic interviews conducted by
 * human therapists or AI therapists with
 * simulated AI patients.
 */

const mongoose = require("mongoose");

/**
 * Defines an individual conversation message.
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
    conversationType: {
      type: String,
      enum: ["legacy", "human_to_ai", "ai_to_ai"],
      default: "legacy",
      immutable: true,
    },
    /**
     * Links an AI simulation to its human interview.
     */
    sourceConversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
      immutable: true,
    },

    /**
     * Defines the planned number of simulation turns.
     */
    targetTurns: {
      type: Number,
      min: 1,
      max: 20,
      validate: {
        validator: Number.isInteger,
        message: "Target turns must be an integer",
      },
    },

    /**
     * Tracks the automatic research workflow.
     */
    workflowStatus: {
      type: String,
      enum: ["pending", "simulating", "analyzing", "completed", "failed"],
      default: "pending",
    },

    /**
     * Identifies test conversations.
     */
    isTest: {
      type: Boolean,
      default: true,
      immutable: true,
    },

    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Participant",
      required: function () {
        return this.conversationType !== "ai_to_ai";
      },
      default: null,
      immutable: true,
    },

    scenarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Scenario",
      required: true,
      immutable: true,
    },

    scenarioVersion: {
      type: Number,
      min: 1,
      validate: Number.isInteger,
      required: function () {
        return this.conversationType !== "legacy";
      },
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

    analysisStatus: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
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

    patientPromptVersion: {
      type: String,
      trim: true,
      required: function () {
        return this.conversationType !== "legacy";
      },
    },

    therapistPromptVersion: {
      type: String,
      trim: true,
      required: function () {
        return this.conversationType === "ai_to_ai";
      },
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Prevents duplicate AI simulations for the same
 * human therapeutic interview.
 */
conversationSchema.index(
  { sourceConversationId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      conversationType: "ai_to_ai",
      sourceConversationId: {
        $type: "objectId",
      },
    },
  },
);

module.exports = mongoose.model("Conversation", conversationSchema);
