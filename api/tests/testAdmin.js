/**
 * Admin Model Test
 *
 * Verifies administrator creation, secure password hashing,
 * password verification, and database retrieval.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const { connectDB } = require("../config/db");
const Admin = require("../models/Admin");

/**
 * Tests the Admin model and password verification.
 *
 * @returns {Promise<void>}
 */
async function testAdmin() {
  let adminId;

  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Generate temporary test credentials.
    const username = `test_admin_${randomUUID()}`;
    const password = randomUUID();

    // Hash the password.
    const passwordHash = await bcrypt.hash(password, 12);

    assert.notEqual(passwordHash, password);

    console.log("Password hashed successfully!");

    // Create a test administrator.
    const admin = await Admin.create({
      username,
      passwordHash,
    });

    adminId = admin._id;

    console.log("Admin created successfully!");

    // Retrieve the administrator without the password hash.
    const savedAdmin = await Admin.findById(adminId);

    assert.ok(savedAdmin);
    assert.equal(savedAdmin.username, username);
    assert.equal(savedAdmin.role, "admin");
    assert.equal(savedAdmin.isActive, true);
    assert.equal(savedAdmin.lastLoginAt, null);
    assert.equal(savedAdmin.passwordHash, undefined);

    console.log("Admin retrieved successfully!");
    console.log("Password hash is hidden by default!");

    // Explicitly retrieve the password hash.
    const adminWithPassword =
      await Admin.findById(adminId).select("+passwordHash");

    assert.ok(adminWithPassword.passwordHash);

    // Verify the correct password.
    const correctPassword = await bcrypt.compare(
      password,
      adminWithPassword.passwordHash,
    );

    assert.equal(correctPassword, true);

    console.log("Correct password accepted!");

    // Verify an incorrect password.
    const incorrectPassword = await bcrypt.compare(
      "incorrect-password",
      adminWithPassword.passwordHash,
    );

    assert.equal(incorrectPassword, false);

    console.log("Incorrect password rejected!");

    console.log("All admin model tests passed!");
  } catch (error) {
    console.error("Admin test failed:", error.message);
    process.exitCode = 1;
  } finally {
    try {
      // Remove the temporary administrator.
      if (adminId) {
        await Admin.deleteOne({ _id: adminId });
        console.log("Test admin removed successfully!");
      }
    } finally {
      // Close the database connection.
      await mongoose.disconnect();
    }
  }
}

// Execute the administrator model test.
testAdmin();
