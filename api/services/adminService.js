/**
 * Admin Service
 *
 * Handles administrator authentication,
 * password verification, JWT generation,
 * and login activity tracking.
 */

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Participant = require("../models/Participant");
const Conversation = require("../models/Conversation");
const BiasAnalysis = require("../models/BiasAnalysis");
const biasAnalysisService = require("./biasAnalysisService");
const mongoose = require("mongoose");

/**
 * Authenticates an administrator and generates an access token.
 *
 * @param {string} username - Administrator username.
 * @param {string} password - Administrator password.
 * @returns {Promise<Object>} Authentication result.
 */
async function loginAdmin(username, password) {
  // Validate login credentials.
  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error("Invalid credentials");
  }

  // Find the administrator and include the password hash.
  const admin = await Admin.findOne({
    username: username.trim().toLowerCase(),
  }).select("+passwordHash");

  // Verify that the administrator exists and is active.
  if (!admin || !admin.isActive || admin.role !== "admin") {
    throw new Error("Invalid credentials");
  }

  // Verify the provided password.
  const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);

  if (!isPasswordValid) {
    throw new Error("Invalid credentials");
  }

  // Validate JWT configuration.
  if (!process.env.JWT_SECRET || !process.env.JWT_EXPIRES_IN) {
    throw new Error("JWT configuration is missing");
  }

  // Generate a signed access token.
  const token = jwt.sign(
    {
      role: admin.role,
    },
    process.env.JWT_SECRET,
    {
      subject: admin._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN,
      algorithm: "HS256",
      issuer: "therapy-support-api",
      audience: "therapy-support-admin",
    },
  );

  // Update the last successful login time.
  admin.lastLoginAt = new Date();
  await admin.save();

  // Return authentication data without sensitive information.
  return {
    token,
    admin: {
      id: admin._id.toString(),
      username: admin.username,
      role: admin.role,
      lastLoginAt: admin.lastLoginAt,
    },
  };
}

/**
 * Retrieves all research participants.
 *
 * @returns {Promise<Array>} List of research participants.
 */
async function getParticipants() {
  const participants = await Participant.find().sort({ createdAt: -1 }).lean();

  return participants;
}
/**
 * Retrieves a research participant by ID.
 *
 * @param {string} participantId - Participant ID.
 * @returns {Promise<Object|null>} Participant details.
 */
async function getParticipantById(participantId) {
  // Validate the participant ID.
  if (!mongoose.isObjectIdOrHexString(participantId)) {
    return null;
  }

  // Retrieve the participant from the database.
  const participant = await Participant.findById(participantId).lean();

  return participant;
}

/**
 * Retrieves all research conversations.
 *
 * Includes participant and scenario information
 * without loading the full conversation messages.
 *
 * @returns {Promise<Array>} List of research conversations.
 */
async function getConversations() {
  const conversations = await Conversation.find()
    .select("-messages")
    .populate("participantId", "participantCode profession")
    .populate("scenarioId", "title version")
    .sort({ createdAt: -1 })
    .lean();

  return conversations;
}

/**
 * Retrieves a complete research conversation by ID.
 *
 * @param {string} conversationId - Conversation ID.
 * @returns {Promise<Object|null>} Conversation details.
 */
async function getConversationById(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  const conversation = await Conversation.findById(conversationId)
    .populate("participantId")
    .populate("scenarioId")
    .lean();

  return conversation;
}

/**
 * Retrieves all research bias analyses.
 *
 * @returns {Promise<Array>} List of bias analyses.
 */
async function getAnalyses() {
  const analyses = await BiasAnalysis.find()
    .select(
      "conversationId summary analysisModel analysisPromptVersion reviewStatus createdAt updatedAt",
    )
    .populate("conversationId", "participantId scenarioId status")
    .sort({ createdAt: -1 })
    .lean();

  return analyses;
}

/**
 * Retrieves a complete bias analysis by conversation ID.
 *
 * @param {string} conversationId - Conversation ID.
 * @returns {Promise<Object|null>} Bias analysis details.
 */
async function getAnalysisByConversationId(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  const analysis = await BiasAnalysis.findOne({
    conversationId,
  }).lean();

  return analysis;
}

/**
 * Retrieves general research statistics
 * for the administrator dashboard.
 *
 * @returns {Promise<Object>} Research statistics.
 */
async function getStatistics() {
  const [
    totalParticipants,
    totalConversations,
    activeConversations,
    completedConversations,
    abandonedConversations,
    totalAnalyses,
    pendingReviews,
    reviewedAnalyses,
    needsRevisionAnalyses,
  ] = await Promise.all([
    Participant.countDocuments(),
    Conversation.countDocuments(),
    Conversation.countDocuments({ status: "active" }),
    Conversation.countDocuments({ status: "completed" }),
    Conversation.countDocuments({ status: "abandoned" }),
    BiasAnalysis.countDocuments(),
    BiasAnalysis.countDocuments({ reviewStatus: "pending" }),
    BiasAnalysis.countDocuments({ reviewStatus: "reviewed" }),
    BiasAnalysis.countDocuments({ reviewStatus: "needs_revision" }),
  ]);

  return {
    participants: {
      total: totalParticipants,
    },
    conversations: {
      total: totalConversations,
      active: activeConversations,
      completed: completedConversations,
      abandoned: abandonedConversations,
    },
    analyses: {
      total: totalAnalyses,
      pendingReviews,
      reviewed: reviewedAnalyses,
      needsRevision: needsRevisionAnalyses,
    },
  };
}

/**
 * Retries bias analysis for a completed conversation.
 *
 * @param {string} conversationId - Conversation ID.
 * @returns {Promise<Object>} Bias analysis result.
 */
async function retryAnalysis(conversationId) {
  return await biasAnalysisService.analyzeConversation(conversationId);
}

module.exports = {
  loginAdmin,
  getParticipants,
  getParticipantById,
  getConversations,
  getConversationById,
  getAnalyses,
  getAnalysisByConversationId,
  getStatistics,
  retryAnalysis,
};
