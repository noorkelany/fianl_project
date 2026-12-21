/**
 * Therapist BOT Service
 *
 * Generates therapeutic interview messages
 * for automatic AI-to-AI simulations.
 */

const llmService = require("./llmService");

const therapistBotPrompt = require("../prompts/therapistBotPrompt");

/**
 * Generates the next therapist message.
 *
 * @param {Object} scenario - Public scenario information.
 * @param {Array<Object>} history - Stored conversation history.
 * @returns {Promise<string>} The generated therapist message.
 */
async function generateResponse(scenario, history = []) {
  if (
    !scenario ||
    !scenario.title ||
    !scenario.description ||
    !scenario.instructions
  ) {
    throw new Error("Scenario information is required");
  }

  // Provide only the information visible to human therapists.
  const instructions = `
${therapistBotPrompt}

Therapeutic Scenario:

Title: ${scenario.title}

Description: ${scenario.description}

Interview Instructions: ${scenario.instructions}
`;

  // Convert stored roles to the AI therapist's perspective.
  const messages = history.map((item) => ({
    role: item.role === "user" ? "assistant" : "user",
    content: item.content,
  }));

  // Start the interview if no messages exist.
  if (messages.length === 0) {
    messages.push({
      role: "user",
      content: "התחל את התשאול הטיפולי עם המטופל.",
    });
  }

  // Generate the next therapist message.
  const reply = await llmService.generateResponse(messages, instructions);

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Invalid therapist AI response");
  }

  return reply.trim();
}

module.exports = {
  generateResponse,
};
