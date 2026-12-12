require("dotenv").config();

const llmService = require("../services/llmService");

/**
 * Tests the connection to the OpenAI API.
 */
async function testOpenAI() {
    try {
        const response = await llmService.generateResponse(
            "Hello, are you working?",
            "Respond with one short sentence."
        );

        console.log("OpenAI connection successful!");
        console.log("Model:", process.env.OPENAI_MODEL);
        console.log("Response:", response);

    } catch (error) {
        console.error("OpenAI connection failed.");
        console.error("Status:", error.status);
        console.error("Code:", error.code);
        console.error("Message:", error.message);
    }
}

testOpenAI();