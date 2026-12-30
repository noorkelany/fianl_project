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
    ["Invalid experience answers", 400],
    // Two-round research protocol errors.
    ["Invalid research protocol", 409],
    ["Messages are not allowed in the current phase", 409],
    ["First round is not active", 409],
    ["Invalid first round", 409],
    ["First round has no messages", 400],
    ["Self-reflection is not available", 409],
    ["Invalid self-reflection answers", 400],
    ["Self-reflection is required", 409],
    ["Feedback generation is not available", 409],
    ["Invalid feedback response", 502],
    ["Invalid feedback structure", 502],
    ["Invalid feedback summary", 502],
    ["Second round is not available", 409],
    ["Intermediate feedback is required", 409],
    ["Invalid interview rounds", 409],
    ["Second round is not active", 409],
    ["Invalid second round", 409],
    ["Second round has no messages", 400],
    ["Research process is not complete", 409],
    ["Both interview rounds must be completed", 409],
    ["Invalid questionnaire answers", 400],
    ["Invalid self-assessment answers", 400],
    ["Self-assessment questionnaire version mismatch", 409],
    ["Pre self-assessment is not available", 409],
    ["Post self-assessment is not available", 409],
    ["Pre self-assessment is required", 409],
    ["Questionnaire is not available", 409],
  ]);

  const status = errorStatuses.get(error.message);

  if (status) {
    return res.status(status).json({
      error: error.message,
    });
  }

  // Handle AI provider rate limits.
  if (error.status === 429) {
    return res.status(429).json({
      error: "AI service is temporarily unavailable. Please retry later.",
    });
  }

  // Handle invalid AI-generated feedback.
  if (
    error instanceof SyntaxError ||
    error.message?.startsWith("Invalid feedback field:")
  ) {
    return res.status(502).json({
      error: "Invalid feedback response. Please retry.",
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
 * POST /api/conversations/:conversationId/rounds/1/complete
 *
 * Completes the first interview round.
 */
router.post(
  "/:conversationId/rounds/1/complete",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.completeFirstRound(conversationId);

      return res.status(200).json({
        message: "First round completed successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/self-reflection
 *
 * Stores the therapist's self-reflection answers.
 */
router.post(
  "/:conversationId/self-reflection",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation = await conversationService.submitSelfReflection(
        conversationId,
        req.body || {},
      );

      return res.status(200).json({
        message: "Self-reflection saved successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/feedback/intermediate
 *
 * Generates and stores intermediate AI feedback.
 */
router.post(
  "/:conversationId/feedback/intermediate",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.generateIntermediateFeedback(conversationId);

      return res.status(200).json({
        message: "Intermediate feedback generated successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/rounds/2/start
 *
 * Starts the second interview round.
 */
router.post(
  "/:conversationId/rounds/2/start",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.startSecondRound(conversationId);

      return res.status(200).json({
        message: "Second round started successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/rounds/2/complete
 *
 * Completes the second interview round.
 */
router.post(
  "/:conversationId/rounds/2/complete",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.completeSecondRound(conversationId);

      return res.status(200).json({
        message: "Second round completed successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/questionnaire
 *
 * Stores the completed UMUX questionnaire.
 */
router.post(
  "/:conversationId/questionnaire",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { answers, experience } = req.body || {};

      const result = await conversationService.submitPostQuestionnaire(
        conversationId,
        answers,
        experience,
      );

      return res.status(200).json({
        message: "Questionnaire submitted successfully",
        questionnaire: result.questionnaire,
        conversation: result.conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/feedback/final
 *
 * Generates and stores final AI feedback.
 */
router.post(
  "/:conversationId/feedback/final",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.generateFinalFeedback(conversationId);

      return res.status(200).json({
        message: "Final feedback generated successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/abandon
 *
 * Allows the participant to leave the research
 * at any active interview phase.
 */
router.post(
  "/:conversationId/abandon",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      const conversation =
        await conversationService.abandonConversation(conversationId);

      return res.status(200).json({
        message: "Research participation ended",
        conversation,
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
 * POST /api/conversations/:conversationId/self-assessment/pre
 *
 *  * Stores the PRE questionnaire before scenario review.
 */
router.post(
  "/:conversationId/self-assessment/pre",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { answers } = req.body || {};

      const conversation = await conversationService.submitPreSelfAssessment(
        conversationId,
        answers,
      );

      return res.status(200).json({
        message: "Pre self-assessment saved successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/rounds/1/start
 *
 * Starts the first interview round after
 * reviewing the therapeutic scenario.
 */
router.post(
  "/:conversationId/rounds/1/start",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const conversation = await conversationService.startFirstRound(
        req.params.conversationId,
      );

      return res.status(200).json({
        message: "First interview round started successfully",
        conversation,
      });
    } catch (error) {
      return handleError(error, res);
    }
  },
);

/**
 * POST /api/conversations/:conversationId/self-assessment/post
 *
 * Stores the POST questionnaire.
 */
router.post(
  "/:conversationId/self-assessment/post",
  verifyConversationOwnership,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { answers } = req.body || {};

      const conversation = await conversationService.submitPostSelfAssessment(
        conversationId,
        answers,
      );

      return res.status(200).json({
        message: "Post self-assessment saved successfully",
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
