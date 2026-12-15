/**
 * Participant Service
 *
 * Handles participant registration, demographic
 * data storage, and participant authentication.
 */

const Participant = require("../models/Participant");
const jwt = require("jsonwebtoken");

/**
 * Creates a new research participant.
 *
 * @param {Object} participantData - Participant demographic data.
 * @returns {Promise<Object>} The newly created participant.
 */
async function createParticipant(participantData) {
  const {
    ageRange,
    gender,
    profession,
    yearsOfExperience,
    education,
    consent,
  } = participantData;

  // Verify that the participant agreed to join the study.
  if (consent !== true) {
    throw new Error("Participant consent is required");
  }

  // Create and store the participant.
  const participant = await Participant.create({
    ageRange,
    gender,
    profession,
    yearsOfExperience,
    education,
    consentAt: new Date(),
  });

  return participant;
}

/**
 * Generates an authentication token for a participant.
 *
 * @param {Object} participant - Research participant.
 * @returns {string} Signed JWT token.
 */
function generateParticipantToken(participant) {
  const secret = process.env.PARTICIPANT_JWT_SECRET;
  const expiresIn = process.env.PARTICIPANT_JWT_EXPIRES_IN;

  if (!secret || !expiresIn) {
    throw new Error("Participant JWT configuration is missing");
  }

  return jwt.sign(
    {
      role: "participant",
    },
    secret,
    {
      subject: participant._id.toString(),
      expiresIn,
      algorithm: "HS256",
      issuer: "therapy-support-api",
      audience: "therapy-support-participant",
    },
  );
}

/**
 * Exports participant service functions.
 */
module.exports = {
  createParticipant,
  generateParticipantToken,
};
