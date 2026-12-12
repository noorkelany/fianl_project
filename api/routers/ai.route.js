const express = require("express");

const therapistBotService = require("../services/therapistBotService");

const router = express.Router();

router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body || {};

    // Validate the incoming message.
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required",
      });
    }
    // Validate the conversation history.
    if (!Array.isArray(history)) {
      return res.status(400).json({
        error: "History must be an array",
      });
    }

    // Validate each message in the conversation history.
    const isValidHistory = history.every(
      (item) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.trim().length > 0,
    );

    if (!isValidHistory) {
      return res.status(400).json({
        error: "Invalid conversation history",
      });
    }

    const reply = await therapistBotService.generateResponse(
      message.trim(),
      history,
    );

    // Return the BOT response to the client.
    return res.status(200).json({
      reply,
    });
  } catch (error) {
    console.error("Therapist BOT service error:", error.name);

    return res.status(500).json({
      error: "Failed to generate BOT response",
    });
  }
});

/**
 * Exports the AI router using the CommonJS module system.
 * Allows other modules, such as app.js, to import and use
 * the router responsible for handling professional
 * interactions between therapists and the AI BOT.
 *
 * This supports a modular architecture by separating AI-related
 * routes from the main server configuration, improving code
 * organization, maintainability, and scalability.
 */
module.exports = router;
