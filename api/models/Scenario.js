/**
 * Scenario Model
 *
 * Defines fictional therapeutic scenarios and
 * patient profiles for research simulations.
 */

const mongoose = require("mongoose");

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

    patientProfile: {
      type: String,
      trim: true,
      select: false,
      required: function () {
        return this.studyVersion === "2.0";
      },
    },

    studyVersion: {
      type: String,
      enum: ["1.0", "2.0"],
      default: "1.0",
      immutable: true,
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

module.exports = mongoose.model("Scenario", scenarioSchema);
