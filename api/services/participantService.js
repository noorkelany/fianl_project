/**
 * Participant Service
 *
 * Handles participant registration and demographic
 * data storage for the research study.
 */

const Participant = require("../models/Participant");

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
 * Exports participant service functions.
 */
module.exports = {
  createParticipant,
};
