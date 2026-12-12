/**
 * Admin Model
 *
 * Defines the structure of administrator accounts
 * responsible for managing research data and
 * accessing the Admin Dashboard.
 *
 * Supports secure password storage, account status,
 * and login activity tracking.
 */

const mongoose = require("mongoose");

/**
 * Defines the administrator schema.
 */
const adminSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["admin"],
      default: "admin",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Creates and exports the Admin model.
 */
module.exports = mongoose.model("Admin", adminSchema);
