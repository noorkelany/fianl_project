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
 * Handles research workflow errors.
 */
function handleWorkflowError(error, res) {
  const errorStatuses = new Map([
    ["Invalid conversation ID", 400],
    ["Invalid source conversation ID", 400],
    ["Human conversation not found", 404],
    ["Completed human conversation not found", 404],
    ["Active scenario not found", 404],
    ["Conversation must be completed", 409],
    ["Scenario version mismatch", 409],
    ["Patient configuration mismatch", 409],
    ["Conversation changed. Please retry", 409],
    ["Analysis is already processing", 409],
    ["Invalid simulation status", 409],
    ["Active simulation not found", 409],
    ["Simulation has unfinished turns", 409],
    ["Maximum simulation turns reached", 409],
    ["Conversation model has changed", 409],
    ["Conversation scenario has changed", 409],
    ["Conversation prompt has changed", 409],
  ]);

  const status = errorStatuses.get(error.message);

  if (status) {
    return res.status(status).json({
      error: error.message,
    });
  }

  console.error("Research workflow failed:", error.name);

  return res.status(500).json({
    error: "Research workflow operation failed",
  });
}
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
 * GET /api/admin/workflows/:conversationId
 *
 * Returns the current research workflow progress.
 * Requires administrator authentication.
 */
router.get("/workflows/:conversationId", adminAuth, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const workflow = await adminService.getWorkflowStatus(conversationId);

    return res.status(200).json({
      workflow,
    });
  } catch (error) {
    return handleWorkflowError(error, res);
  }
});

/**
 * POST /api/admin/workflows/:conversationId/advance
 *
 * Executes the next step of the research workflow.
 * Requires administrator authentication.
 */
router.post(
  "/workflows/:conversationId/advance",
  adminAuth,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const workflow = await adminService.advanceWorkflow(conversationId);

      return res.status(200).json({
        message: "Workflow advanced successfully",
        workflow,
      });
    } catch (error) {
      return handleWorkflowError(error, res);
    }
  },
);

/**
 * POST /api/admin/analyses/:conversationId/retry
 *
 * Resumes an incomplete research workflow.
 * Requires administrator authentication.
 */
router.post("/analyses/:conversationId/retry", adminAuth, async (req, res) => {
  try {
    const { conversationId } = req.params;

    const workflow = await adminService.retryAnalysis(conversationId);

    return res.status(200).json({
      message: "Workflow resumed successfully",
      workflow,
    });
  } catch (error) {
    return handleWorkflowError(error, res);
  }
});

/**
 * GET /api/admin/export/json
 *
 * Exports the research dataset as JSON.
 * Test data is excluded by default.
 * Requires administrator authentication.
 */
router.get("/export/json", adminAuth, async (req, res) => {
  try {
    const includeTestData = req.query.includeTestData === "true";

    const json = await exportService.exportJSON(includeTestData);

    const date = new Date().toISOString().slice(0, 10);

    const filePrefix = includeTestData
      ? "research-data-with-tests"
      : "research-data";

    res.setHeader("Content-Type", "application/json; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filePrefix}-${date}.json"`,
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(json);
  } catch (error) {
    console.error("JSON export failed:", error.name);

    return res.status(500).json({
      error: "Failed to export research data as JSON",
    });
  }
});

/**
 * GET /api/admin/export/csv
 *
 * Exports conversation-based research data as CSV.
 * Test data is excluded by default.
 * Requires administrator authentication.
 */
router.get("/export/csv", adminAuth, async (req, res) => {
  try {
    const includeTestData = req.query.includeTestData === "true";

    const csv = await exportService.exportCSV(includeTestData);

    const date = new Date().toISOString().slice(0, 10);

    const filePrefix = includeTestData
      ? "research-data-with-tests"
      : "research-data";

    res.setHeader("Content-Type", "text/csv; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filePrefix}-${date}.csv"`,
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(csv);
  } catch (error) {
    console.error("CSV export failed:", error.name);

    return res.status(500).json({
      error: "Failed to export research data as CSV",
    });
  }
});
/**
 * GET /api/admin/analytics
 *
 * Returns aggregated research analytics.
 * Test data is excluded by default.
 * Requires administrator authentication.
 */
router.get("/analytics", adminAuth, async (req, res) => {
  try {
    const includeTestData = req.query.includeTestData === "true";

    const analytics = await adminService.getResearchAnalytics(includeTestData);

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).json({
      analytics,
    });
  } catch (error) {
    console.error("Failed to retrieve analytics:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve research analytics",
    });
  }
});

module.exports = router;
