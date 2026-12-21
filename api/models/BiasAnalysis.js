/**
 * Bias Analysis Model
 *
 * Stores research findings extracted from professional
 * conversations between therapists and the AI BOT.
 *
 * Supports the GKS bias taxonomy and Lin fallacy framework,
 * evidence tracking, comparative analysis, and human review.
 */

const mongoose = require("mongoose");

/**
 * GKS bias types described in the research article.
 */
const GKS_BIAS_TYPES = [
  "confirmation",
  "availability",
  "automation",
  "anchoring",
  "sampling",
  "model_selection_and_design",
  "appropriate_use",
  "presentation",
  "ethical_and_social",
];

/**
 * Defines evidence associated with a research finding.
 */
const evidenceSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Conversation",
  },

  messageId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },

  quote: {
    type: String,
    required: true,
    trim: true,
  },
});

/**
 * Defines an individual GKS bias assessment.
 */
const biasFindingSchema = new mongoose.Schema({
  biasType: {
    type: String,
    enum: GKS_BIAS_TYPES,
    required: true,
  },

  assessment: {
    type: String,
    enum: [
      "potential_bias",
      "not_observed",
      "insufficient_evidence",
      "not_applicable",
    ],
    required: true,
  },

  evidence: {
    type: [evidenceSchema],
    default: [],
  },

  explanation: {
    type: String,
    required: true,
    trim: true,
  },

  confidence: {
    type: String,
    enum: ["low", "medium", "high"],
    required: true,
  },
});

/**
 * Defines an assessment based on Lin's framework.
 */
const linFindingSchema = new mongoose.Schema({
  fallacyId: {
    type: String,
    enum: ["F1", "F2", "F3", "F4", "F5", "F6"],
    required: true,
  },

  assessment: {
    type: String,
    enum: [
      "potential_fallacy",
      "not_observed",
      "insufficient_evidence",
      "not_applicable",
    ],
    required: true,
  },

  evidence: {
    type: [evidenceSchema],
    default: [],
  },

  explanation: {
    type: String,
    required: true,
    trim: true,
  },

  confidence: {
    type: String,
    enum: ["low", "medium", "high"],
    required: true,
  },
});

/**
 * Defines the comparative analysis of the conversation.
 */
const comparisonSchema = new mongoose.Schema({
  therapistEmphasis: {
    type: [String],
    default: [],
  },

  aiEmphasis: {
    type: [String],
    default: [],
  },

  similarities: {
    type: [String],
    default: [],
  },

  differences: {
    type: [String],
    default: [],
  },

  limitations: {
    type: [String],
    default: [],
  },

  topicOrigins: {
    type: [
      {
        topic: {
          type: String,
          required: true,
        },

        conversationId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Conversation",
        },

        firstRaisedBy: {
          type: String,
          enum: ["user", "assistant"],
          required: true,
        },

        messageId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
        },
      },
    ],
    default: [],
  },
});

/**
 * Defines the complete bias analysis schema.
 */
const biasAnalysisSchema = new mongoose.Schema(
  {
    analysisType: {
      type: String,
      enum: ["legacy", "therapist_comparison"],
      default: "legacy",
      immutable: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      immutable: true,
      unique: true,
    },
    aiConversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: function () {
        return this.analysisType === "therapist_comparison";
      },
      immutable: true,
    },

    therapistBiases: {
      type: [biasFindingSchema],
      default: [],
    },

    aiBiases: {
      type: [biasFindingSchema],
      default: [],
    },

    linFindings: {
      type: [linFindingSchema],
      default: [],
    },

    comparison: {
      type: comparisonSchema,
      required: true,
    },

    summary: {
      type: String,
      required: true,
      trim: true,
    },

    analysisModel: {
      type: String,
      required: true,
      trim: true,
    },

    analysisPromptVersion: {
      type: String,
      required: true,
      trim: true,
    },

    reviewStatus: {
      type: String,
      enum: ["pending", "reviewed", "needs_revision"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Creates and exports the BiasAnalysis model.
 */
module.exports = mongoose.model("BiasAnalysis", biasAnalysisSchema);
