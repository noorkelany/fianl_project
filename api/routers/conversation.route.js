/**
 * Conversation Router
 *
 * Provides protected API endpoints for creating,
 * retrieving, managing, and completing research conversations.
 */

const express = require("express");
const conversationService = require("../services/conversationService");
const participantAuth = require("../middleware/participantAuth");

const router = express.Router();

// Protect all conversation endpoints.
router.use(participantAuth);

/**
 * Handles conversation service errors.
 */
function handleError(error, res) {
  const errorStatuses = new Map([
    ["Invalid participant ID", 400],
    ["Invalid scenario ID", 400],
    ["Participant consent is required", 403],
    ["Participant not found", 404],
    ["Active scenario not found", 404],
    ["Conversation not found", 404],
    ["Scenario not found", 404],
    ["Message is required", 400],
    ["Conversation is not active", 409],
    ["Cannot complete an empty conversation", 400],
    ["Conversation changed. Please retry", 409],
    ["Conversation model has changed", 409],
    ["Invalid AI response", 502],
    ["Conversation scenario has changed", 409],
    ["Conversation prompt has changed", 409],
    ["Minimum conversation duration not reached", 409],
  ]);

  const status = errorStatuses.get(error.message);

  if (status) {
    return res.status(status).json({
      error: error.message,
    });
  }

  console.error("Conversation service error:", error.name);

  return res.status(500).json({
    error: "Conversation operation failed",
  });
}

/**
 * Verifies that the conversation belongs to
 * the authenticated participant.
 */
async function verifyConversationOwnership(req, res, next) {
  try {
    const { conversationId } = req.params;

    const conversation =
      await conversationService.getConversationById(conversationId);

    // Prevent access to missing or unauthorized conversations.
    if (
      !conversation ||
      conversation.conversationType !== "human_to_ai" ||
      conversation.participantId?.toString() !== req.participant.id
    ) {
      return res.status(404).json({
        error: "Conversation not found",
      });
    }

    req.conversation = conversation;

    next();
  } catch (error) {
    return handleError(error, res);
  }
}

/**
 * POST /api/conversations
 *
 * Creates a new research conversation for
 * the authenticated participant.
 */
router.post("/", async (req, res) => {
  try {
    const { scenarioId } = req.body || {};

    // Use the authenticated participant ID.
    const participantId = req.participant.id;

    const conversation = await conversationService.startConversation(
      participantId,
      scenarioId,
    );

    return res.status(201).json({
      message: "Conversation created successfully",
      conversation,
    });
  } catch (error) {
    return handleError(error, res);
  }
});

/**
 * GET /api/conversations/:conversationId
 *
 * Retrieves a conversation owned by the participant.
 */
router.get(
  "/:conversationId",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      return res.status(200).json({
        conversation: {
          ...req.conversation.toObject(),
          minimumDurationSeconds: conversationService.getMinimumDuration(),
          serverTime: new Date().toISOString(),
        },
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/messages
 *
 * Sends a message to the AI BOT and stores the response.
 */
router.post(
  "/:conversationId/messages",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { message } = req.body || {};

      const result = await conversationService.sendMessage(
        conversationId,
        message,
      );

      return res.status(200).json({
        reply: result.reply,
        conversation: result.conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/end
 *
 * Completes an active research conversation.
 */
router.post(
  "/:conversationId/end",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.endConversation(conversationId);

      return res.status(200).json({
        message: "Conversation completed successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * Exports the conversation router.
 */
module.exports = router;
