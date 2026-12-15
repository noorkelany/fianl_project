/**
 * Admin Router
 *
 * Defines administrator authentication endpoints
 * and handles login requests.
 */

const express = require("express");
const { rateLimit } = require("express-rate-limit");
const adminService = require("../services/adminService");
const adminAuth = require("../middleware/adminAuth");
const exportService = require("../services/exportService");

const router = express.Router();

/**
 * Limits repeated administrator login attempts.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many login attempts. Please try again later.",
  },
});

/**
 * POST /api/admin/login
 *
 * Authenticates an administrator and returns
 * a signed JWT access token.
 */
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body || {};

    // Validate request data.
    if (
      typeof username !== "string" ||
      !username.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        error: "Username and password are required",
      });
    }

    // Authenticate the administrator.
    const result = await adminService.loginAdmin(username, password);

    // Return the authentication result.
    return res.status(200).json({
      message: "Login successful",
      token: result.token,
      admin: result.admin,
    });
  } catch (error) {
    if (error.message === "Invalid credentials") {
      return res.status(401).json({
        error: "Invalid credentials",
      });
    }

    console.error("Admin login failed:", error.name);

    return res.status(500).json({
      error: "Admin login failed",
    });
  }
});
/**
 * GET /api/admin/me
 *
 * Returns the authenticated administrator's details.
 * Requires a valid administrator access token.
 */
router.get("/me", adminAuth, (req, res) => {
  return res.status(200).json({
    admin: req.admin,
  });
});

/**
 * GET /api/admin/participants
 *
 * Returns all research participants.
 * Requires administrator authentication.
 */
router.get("/participants", adminAuth, async (req, res) => {
  try {
    const participants = await adminService.getParticipants();

    return res.status(200).json({
      count: participants.length,
      participants,
    });
  } catch (error) {
    console.error("Failed to retrieve participants:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve participants",
    });
  }
});

/**
 * GET /api/admin/participants/:participantId
 *
 * Returns a specific research participant.
 * Requires administrator authentication.
 */
router.get("/participants/:participantId", adminAuth, async (req, res) => {
  try {
    const { participantId } = req.params;

    const participant = await adminService.getParticipantById(participantId);

    if (!participant) {
      return res.status(404).json({
        error: "Participant not found",
      });
    }

    return res.status(200).json({
      participant,
    });
  } catch (error) {
    console.error("Failed to retrieve participant:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve participant",
    });
  }
});

/**
 * GET /api/admin/conversations
 *
 * Returns all research conversations.
 * Requires administrator authentication.
 */
router.get("/conversations", adminAuth, async (req, res) => {
  try {
    const conversations = await adminService.getConversations();

    return res.status(200).json({
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Failed to retrieve conversations:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve conversations",
    });
  }
});

/**
 * GET /api/admin/conversations/:conversationId
 *
 * Returns a complete research conversation.
 * Requires administrator authentication.
 */
router.get("/conversations/:conversationId", adminAuth, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await adminService.getConversationById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation not found",
      });
    }

    return res.status(200).json({
      conversation,
    });
  } catch (error) {
    console.error("Failed to retrieve conversation:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve conversation",
    });
  }
});

/**
 * GET /api/admin/analyses
 *
 * Returns all research bias analyses.
 * Requires administrator authentication.
 */
router.get("/analyses", adminAuth, async (req, res) => {
  try {
    const analyses = await adminService.getAnalyses();

    return res.status(200).json({
      count: analyses.length,
      analyses,
    });
  } catch (error) {
    console.error("Failed to retrieve analyses:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve analyses",
    });
  }
});

/**
 * GET /api/admin/analyses/:conversationId
 *
 * Returns the complete bias analysis of a conversation.
 * Requires administrator authentication.
 */
router.get("/analyses/:conversationId", adminAuth, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const analysis =
      await adminService.getAnalysisByConversationId(conversationId);

    if (!analysis) {
      return res.status(404).json({
        error: "Bias analysis not found",
      });
    }

    return res.status(200).json({
      analysis,
    });
  } catch (error) {
    console.error("Failed to retrieve bias analysis:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve bias analysis",
    });
  }
});

/**
 * GET /api/admin/statistics
 *
 * Returns general research statistics
 * for the administrator dashboard.
 * Requires administrator authentication.
 */
router.get("/statistics", adminAuth, async (req, res) => {
  try {
    const statistics = await adminService.getStatistics();

    return res.status(200).json({
      statistics,
    });
  } catch (error) {
    console.error("Failed to retrieve statistics:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve statistics",
    });
  }
});

/**
 * POST /api/admin/analyses/:conversationId/retry
 *
 * Retries bias analysis for a completed conversation.
 * Requires administrator authentication.
 */
router.post("/analyses/:conversationId/retry", adminAuth, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const analysis = await adminService.retryAnalysis(conversationId);

    return res.status(200).json({
      message: "Bias analysis retrieved or generated successfully",
      analysis,
    });
  } catch (error) {
    if (error.message === "Invalid conversation ID") {
      return res.status(400).json({
        error: error.message,
      });
    }

    if (error.message === "Conversation not found") {
      return res.status(404).json({
        error: error.message,
      });
    }

    if (error.message === "Conversation must be completed") {
      return res.status(409).json({
        error: error.message,
      });
    }

    console.error("Bias analysis retry failed:", error.name);

    return res.status(500).json({
      error: "Failed to retry bias analysis",
    });
  }
});
/**
 * GET /api/admin/export/json
 *
 * Exports the complete research dataset as JSON.
 * Requires administrator authentication.
 */
router.get("/export/json", adminAuth, async (req, res) => {
  try {
    const json = await exportService.exportJSON();

    const date = new Date().toISOString().slice(0, 10);

    res.setHeader("Content-Type", "application/json; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="research-data-${date}.json"`,
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(json);
  } catch (error) {
    console.error("JSON export failed:", error.message);

    return res.status(500).json({
      error: "Failed to export research data as JSON",
    });
  }
});

/**
 * GET /api/admin/export/csv
 *
 * Exports conversation-based research data as CSV.
 * Requires administrator authentication.
 */
router.get("/export/csv", adminAuth, async (req, res) => {
  try {
    const csv = await exportService.exportCSV();

    const date = new Date().toISOString().slice(0, 10);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="research-data-${date}.csv"`,
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(csv);
  } catch (error) {
    console.error("CSV export failed:", error.message);

    return res.status(500).json({
      error: "Failed to export research data as CSV",
    });
  }
});

module.exports = router;
