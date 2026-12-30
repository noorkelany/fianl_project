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
  /**
   * Identifies the interview round of the message.
   */
  round: {
    type: Number,
    enum: [1, 2],
  },

  timestamp: {
    type: Date,
    default: Date.now,
  },
});

/**
 * Stores timing and status information for an interview round.
 */
const roundSchema = new mongoose.Schema(
  {
    roundNumber: {
      type: Number,
      required: true,
      enum: [1, 2],
    },

    startedAt: {
      type: Date,
      default: null,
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
      enum: ["pending", "active", "completed", "abandoned"],
      default: "pending",
    },
  },
  {
    _id: false,
  },
);

/**
 * Stores AI-generated feedback for the human therapist.
 */
const feedbackSchema = new mongoose.Schema(
  {
    strengths: {
      type: [String],
      default: [],
    },

    improvements: {
      type: [String],
      default: [],
    },

    suggestedQuestions: {
      type: [String],
      default: [],
    },

    summary: {
      type: String,
      required: true,
      trim: true,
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

    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

/**
 * Defines a self-assessment answer on a 1–5 scale.
 */
const selfAssessmentAnswer = {
  type: Number,
  required: true,
  min: 1,
  max: 5,
  validate: Number.isInteger,
};

/**
 * Additional questions required in questionnaire version 2.0.
 */
const extendedSelfAssessmentAnswer = {
  ...selfAssessmentAnswer,

  required: function () {
    return this.questionnaireVersion === "2.0";
  },
};

/**
 * Stores pre-interview and post-interview self-assessments.
 */
const selfAssessmentSchema = new mongoose.Schema(
  {
    answers: {
      q1: selfAssessmentAnswer,
      q2: selfAssessmentAnswer,
      q3: selfAssessmentAnswer,
      q4: selfAssessmentAnswer,
      q5: selfAssessmentAnswer,
      q6: selfAssessmentAnswer,
      q7: selfAssessmentAnswer,
      q8: extendedSelfAssessmentAnswer,
      q9: extendedSelfAssessmentAnswer,
      q10: extendedSelfAssessmentAnswer,
    },

    questionnaireVersion: {
      type: String,
      enum: ["1.0", "2.0"],
      default: "1.0",
      required: true,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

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
     * Identifies the research protocol version.
     */
    protocolVersion: {
      type: String,
      enum: ["1.0", "2.0", "3.0"],
      default: "1.0",
      immutable: true,
    },

    /**
     * Identifies the self-assessment questionnaire version
     * assigned to the conversation.
     */
    selfAssessmentVersion: {
      type: String,
      enum: ["1.0", "2.0"],
      immutable: true,
    },

    /**
     * Tracks the current interview round.
     */
    currentRound: {
      type: Number,
      enum: [1, 2],
    },

    /**
     * Tracks the current phase of the interview.
     */
    currentPhase: {
      type: String,
      enum: [
        "pre_self_assessment",
        "scenario_review",
        "round_1",
        "generating_feedback",
        "intermediate_feedback",
        "round_2",
        "self_reflection",
        "post_self_assessment",
        "post_questionnaire",
        "final_feedback",
        "completed",
        "abandoned",
      ],
    },

    /**
     * Stores timing information for both rounds.
     */
    rounds: {
      type: [roundSchema],
      default: undefined,
    },
    /**
     * Stores the self-assessment before the interview.
     */
    preSelfAssessment: {
      type: selfAssessmentSchema,
      default: undefined,
    },

    /**
     * Stores the self-assessment after the interview.
     */
    postSelfAssessment: {
      type: selfAssessmentSchema,
      default: undefined,
    },
    /**
     * Stores the therapist's self-reflection answers.
     */
    selfReflection: {
      strengths: {
        type: String,
        trim: true,
      },

      missingTopics: {
        type: String,
        trim: true,
      },

      plannedImprovements: {
        type: String,
        trim: true,
      },

      submittedAt: {
        type: Date,
      },
    },

    /**
     * Stores feedback generated after the first round.
     */
    intermediateFeedback: {
      type: feedbackSchema,
      default: null,
    },

    /**
     * Stores feedback generated after the second round.
     */
    finalFeedback: {
      type: feedbackSchema,
      default: null,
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
