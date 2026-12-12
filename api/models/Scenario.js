/**
 * Scenario Model
 *
 * Defines fictional therapeutic case studies
 * presented to research participants before
 * interacting with the Therapist BOT.
 *
 * Supports consistent research conditions
 * and scenario version tracking.
 */

const mongoose = require("mongoose");

/**
 * Defines the scenario schema.
 */
const scenarioSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    instructions: {
      type: String,
      required: true,
      trim: true,
    },

    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Creates and exports the Scenario model.
 */
module.exports = mongoose.model("Scenario", scenarioSchema);
