/**
 * Patient BOT Service
 *
 * Generates simulated patient responses during
 * therapeutic interviews.
 */

const llmService = require("./llmService");
const patientBotPrompt = require("../prompts/patientBotPrompt");

/**
 * Generates a simulated patient response.
 *
 * @param {string} message - Therapist message.
 * @param {Array} history - Conversation history.
 * @param {string} patientProfile - Fictional patient profile.
 * @returns {Promise<string>} Patient response.
 */
async function generateResponse(message, history = [], patientProfile) {
  if (typeof patientProfile !== "string" || !patientProfile.trim()) {
    throw new Error("Patient profile is required");
  }

  const instructions = `
${patientBotPrompt}

Fixed Patient Profile:

${patientProfile}
`;

  const messages = [
    ...history,
    {
      role: "user",
      content: message,
    },
  ];

  return await llmService.generateResponse(messages, instructions);
}

module.exports = {
  generateResponse,
};
