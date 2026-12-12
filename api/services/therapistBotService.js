/**
 * Therapist BOT Service
 *
 * Responsible for managing the business logic of
 * professional interactions between human therapists
 * and the AI BOT.
 *
 * The service supports professional discussions about
 * therapeutic case studies for research purposes.
 *
  * This service integrates with OpenAI through
 * the LLM service and uses a predefined system prompt.
 *
 * This service supports conversation history
 * to maintain context across multiple interactions.
 *
 * Future extensions include persistent conversation
 * storage and additional safety mechanisms.
 */

const llmService = require("./llmService");

const therapistBotPrompt = require(
    "../prompts/therapistBotPrompt"
);

/**
 * Generates a response to a therapist's message.
 *
 * @param {string} message - The therapist's current message.
  * @param {Array<Object>} history - Previous conversation messages.
* @returns {Promise<string>} The generated AI response.
 */
async function generateResponse(message, history = []) {

    const messages = [
        ...history,
        {
            role: "user",
            content: message
        }
    ];
       const reply = await llmService.generateResponse(
        messages,
        therapistBotPrompt
    );

    return reply;
}

/**
 * Exports the service functions for use by other modules.
 */
module.exports = { generateResponse };