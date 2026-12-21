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
const researchWorkflowService = require("./researchWorkflowService");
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
 * Retrieves participants associated with the new study.
 *
 * @returns {Promise<Array>} List of research participants.
 */
async function getParticipants() {
  // Retrieve participant IDs from human research conversations.
  const participantIds = await Conversation.distinct("participantId", {
    conversationType: "human_to_ai",
    participantId: { $ne: null },
  });

  // Retrieve participants associated with the new study.
  const participants = await Participant.find({
    _id: { $in: participantIds },
  })
    .sort({ createdAt: -1 })
    .lean();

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
 * Retrieves conversations belonging to the new study.
 */
async function getConversations() {
  const conversations = await Conversation.find({
    conversationType: {
      $in: ["human_to_ai", "ai_to_ai"],
    },
  })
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
 * Retrieves comparative bias analyses.
 */
async function getAnalyses() {
  const analyses = await BiasAnalysis.find({
    analysisType: "therapist_comparison",
  })
    .select(
      "analysisType conversationId aiConversationId summary analysisModel analysisPromptVersion reviewStatus createdAt updatedAt",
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
 * Retrieves statistics for the new research study.
 *
 * Separates human conversations, AI simulations,
 * comparative analyses, and test data.
 *
 * @returns {Promise<Object>} Research statistics.
 */
async function getStatistics() {
  // Define research conversation filters.
  const conversationFilter = {
    conversationType: {
      $in: ["human_to_ai", "ai_to_ai"],
    },
  };

  const humanFilter = {
    conversationType: "human_to_ai",
  };

  const aiFilter = {
    conversationType: "ai_to_ai",
  };

  const analysisFilter = {
    analysisType: "therapist_comparison",
  };

  // Retrieve research statistics.
  const [
    participants,
    totalConversations,
    humanConversations,
    aiConversations,
    activeConversations,
    completedConversations,
    abandonedConversations,
    completedHumanConversations,
    completedAIConversations,
    testConversations,
    researchConversations,
    totalAnalyses,
    pendingReviews,
    reviewedAnalyses,
    needsRevisionAnalyses,
  ] = await Promise.all([
    getParticipants(),

    Conversation.countDocuments(conversationFilter),

    Conversation.countDocuments(humanFilter),

    Conversation.countDocuments(aiFilter),

    Conversation.countDocuments({
      ...conversationFilter,
      status: "active",
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      status: "completed",
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      status: "abandoned",
    }),

    Conversation.countDocuments({
      ...humanFilter,
      status: "completed",
    }),

    Conversation.countDocuments({
      ...aiFilter,
      status: "completed",
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      isTest: { $ne: false },
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      isTest: false,
    }),

    BiasAnalysis.countDocuments(analysisFilter),

    BiasAnalysis.countDocuments({
      ...analysisFilter,
      reviewStatus: "pending",
    }),

    BiasAnalysis.countDocuments({
      ...analysisFilter,
      reviewStatus: "reviewed",
    }),

    BiasAnalysis.countDocuments({
      ...analysisFilter,
      reviewStatus: "needs_revision",
    }),
  ]);

  // Return structured research statistics.
  return {
    participants: {
      total: participants.length,
    },

    conversations: {
      total: totalConversations,
      human: humanConversations,
      ai: aiConversations,
      active: activeConversations,
      completed: completedConversations,
      abandoned: abandonedConversations,
      completedHuman: completedHumanConversations,
      completedAI: completedAIConversations,
      test: testConversations,
      research: researchConversations,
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
 * Retrieves the current research workflow progress.
 */
async function getWorkflowStatus(conversationId) {
  return await researchWorkflowService.getWorkflowStatus(conversationId);
}

/**
 * Executes the next step of the research workflow.
 */
async function advanceWorkflow(conversationId) {
  return await researchWorkflowService.advanceWorkflow(conversationId);
}

/**
 * Resumes an incomplete research workflow.
 */
async function retryAnalysis(conversationId) {
  return await researchWorkflowService.advanceWorkflow(conversationId);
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
  getWorkflowStatus,
  advanceWorkflow,
  retryAnalysis,
};
