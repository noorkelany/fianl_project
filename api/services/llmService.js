const OpenAI = require("openai");

/**
 * Initializes the OpenAI client using the API key
 * stored in the environment variables.
 */
const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

/**
 * Sends a request to the OpenAI API and returns
 * the generated text response.
 *
 * @param {string|Array} input - The input sent to the model.
 * @param {string} instructions - Instructions for the model.
 * @returns {Promise<string>} The generated AI response.
 */
async function generateResponse(input, instructions) {

    const response = await client.responses.create({
        model: process.env.OPENAI_MODEL,
        instructions: instructions,
        input: input,
        store: false
    });

    return response.output_text;
}

/**
 * Exports the LLM service functions for use
 * by other application services.
 */
module.exports = { generateResponse };