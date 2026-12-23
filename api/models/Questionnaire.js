/**
 * Questionnaire Model
 *
 * Stores participant responses and usability
 * scores for the UMUX questionnaire.
 */

const mongoose = require("mongoose");

/**
 * Defines a validated questionnaire answer.
 */
const answerField = {
  type: Number,
  required: true,
  min: 1,
  max: 7,
  validate: {
    validator: Number.isInteger,
    message: "Answer must be an integer",
  },
};

/**
 * Stores additional user experience responses.
 */
const experienceSchema = new mongoose.Schema(
  {
    feedbackUsefulness: answerField,

    patientRealism: answerField,

    suggestions: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
  },
  {
    _id: false,
  },
);

const questionnaireSchema = new mongoose.Schema(
  {
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      immutable: true,
    },

    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      immutable: true,
    },

    questionnaireType: {
      type: String,
      enum: ["UMUX"],
      default: "UMUX",
      immutable: true,
    },

    questionnaireVersion: {
      type: String,
      default: "1.0",
      immutable: true,
    },

    answers: {
      q1: answerField,
      q2: answerField,
      q3: answerField,
      q4: answerField,
    },

    experience: {
      type: experienceSchema,
      default: undefined,
    },

    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Prevents duplicate questionnaire submissions.
 */
questionnaireSchema.index(
  {
    conversationId: 1,
    questionnaireType: 1,
  },
  {
    unique: true,
  },
);

module.exports = mongoose.model("Questionnaire", questionnaireSchema);
