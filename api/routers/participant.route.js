/**
 * Participant Router
 *
 * Provides API endpoints for participant registration,
 * demographic data collection, and authentication.
 */

const express = require("express");
const participantService = require("../services/participantService");

const router = express.Router();

/**
 * POST /api/participants
 *
 * Registers a new participant in the research study
 * and returns an authentication token.
 */
router.post("/", async (req, res) => {
  try {
    const participantData = req.body;

    // Validate the request body.
    if (
      !participantData ||
      typeof participantData !== "object" ||
      Array.isArray(participantData)
    ) {
      return res.status(400).json({
        error: "Participant data is required",
      });
    }

    // Validate participant consent.
    if (participantData.consent !== true) {
      return res.status(400).json({
        error: "Participant consent is required",
      });
    }

    // Create a new participant.
    const participant =
      await participantService.createParticipant(participantData);

    // Generate a participant authentication token.
    const token = participantService.generateParticipantToken(participant);

    return res.status(201).json({
      message: "Participant created successfully",
      participantId: participant._id,
      participantCode: participant.participantCode,
      token,
      participantType: participant.participantType,
    });
  } catch (error) {
    const validationErrors = [
      "Invalid participant type",
      "Invalid years of experience",
      "Invalid study year",
      "Participant consent is required",
    ];

    if (validationErrors.includes(error.message)) {
      return res.status(400).json({
        error: error.message,
      });
    }
    // Handle Mongoose validation errors.
    if (error.name === "ValidationError") {
      return res.status(400).json({
        error: "Invalid participant data",
      });
    }

    console.error("Participant creation error:", error.name);

    return res.status(500).json({
      error: "Failed to create participant",
    });
  }
});

/**
 * Exports the participant router.
 */
module.exports = router;
