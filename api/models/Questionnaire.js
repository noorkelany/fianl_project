/**
 * Questionnaire Model
 *
 * Stores participant responses and scores
 * for the UEQ-S questionnaire.
 */

const mongoose = require("mongoose");

/**
 * Defines a validated UEQ-S answer.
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
 * Defines a UEQ-S score between -3 and +3.
 */
const scoreField = {
  type: Number,
  required: true,
  min: -3,
  max: 3,
};

/**
 * Defines the questionnaire schema.
 */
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
      enum: ["UEQ-S"],
      required: true,
      immutable: true,
    },

    questionnaireVersion: {
      type: String,
      default: "1.0",
      immutable: true,
    },

    /**
     * Eight UEQ-S questionnaire answers.
     */
    answers: {
      q1: answerField,
      q2: answerField,
      q3: answerField,
      q4: answerField,
      q5: answerField,
      q6: answerField,
      q7: answerField,
      q8: answerField,
    },

    /**
     * Calculated UEQ-S scores.
     */
    scores: {
      pragmaticQuality: scoreField,
      hedonicQuality: scoreField,
      overallScore: scoreField,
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
