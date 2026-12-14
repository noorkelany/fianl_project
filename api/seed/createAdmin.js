/**
 * Admin Seed Script
 *
 * Creates an administrator account securely
 * and stores it in the database.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const { connectDB } = require("../config/db");
const Admin = require("../models/Admin");

/**
 * Creates a new administrator account.
 */
async function createAdmin() {
  try {
    const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    // Validate administrator credentials.
    if (!username || username.length < 3) {
      throw new Error("A valid admin username is required");
    }

    if (
      !password ||
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error("Invalid admin password length");
    }

    // Connect to the database.
    await connectDB();

    // Ensure the unique username index exists.
    await Admin.init();

    // Check whether the administrator already exists.
    const existingAdmin = await Admin.findOne({ username });

    if (existingAdmin) {
      console.log("Admin account already exists.");
      return;
    }

    // Hash the administrator password.
    const passwordHash = await bcrypt.hash(password, 12);

    // Create the administrator account.
    const admin = await Admin.create({
      username,
      passwordHash,
      role: "admin",
      isActive: true,
    });

    console.log("Admin account created successfully!");
    console.log("Admin ID:", admin._id.toString());
    console.log("Username:", admin.username);
  } catch (error) {
    console.error("Failed to create admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Database connection closed.");
  }
}

createAdmin();
