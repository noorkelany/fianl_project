/**
 * Participant Model
 *
 * Defines the structure of research participants
 * who interact with the Therapist BOT.
 *
 * Stores demographic information and an anonymous
 * participant identifier for research purposes.
 */

const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

/**
 * Defines the participant schema.
 */
const participantSchema = new mongoose.Schema(
  {
    participantCode: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      default: () => randomUUID(),
    },

    ageRange: {
      type: String,
      required: true,
      trim: true,
    },

    gender: {
      type: String,
      required: true,
      trim: true,
    },

    profession: {
      type: String,
      required: true,
      trim: true,
    },

    yearsOfExperience: {
      type: Number,
      required: true,
      min: 0,
    },

    education: {
      type: String,
      required: true,
      trim: true,
    },

    consentAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Creates and exports the Participant model.
 */
module.exports = mongoose.model("Participant", participantSchema);
