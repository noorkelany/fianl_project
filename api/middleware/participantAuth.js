/**
 * Participant Authentication Middleware
 *
 * Verifies participant JWT tokens and ensures
 * that the participant exists in the database.
 */

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Participant = require("../models/Participant");

/**
 * Authenticates a research participant.
 */
async function participantAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    // Verify that an authentication token was provided.
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    const token = authHeader.slice(7).trim();

    // Verify the participant token.
    const decoded = jwt.verify(token, process.env.PARTICIPANT_JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "therapy-support-api",
      audience: "therapy-support-participant",
    });

    // Verify the token payload.
    if (
      !mongoose.isObjectIdOrHexString(decoded.sub) ||
      typeof decoded.exp !== "number"
    ) {
      return res.status(401).json({
        error: "Invalid token",
      });
    }

    // Verify the participant role.
    if (decoded.role !== "participant") {
      return res.status(403).json({
        error: "Access denied",
      });
    }

    // Verify that the participant exists.
    const participant = await Participant.findById(decoded.sub).select(
      "_id consentAt",
    );

    if (!participant || !participant.consentAt) {
      return res.status(403).json({
        error: "Participant access denied",
      });
    }

    // Attach the authenticated participant to the request.
    req.participant = {
      id: participant._id.toString(),
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        error: "Token expired",
      });
    }

    if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      return res.status(401).json({
        error: "Invalid token",
      });
    }

    console.error("Participant authentication error:", error.name);

    return res.status(500).json({
      error: "Authentication failed",
    });
  }
}

module.exports = participantAuth;
