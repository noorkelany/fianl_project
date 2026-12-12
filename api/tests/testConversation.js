/**
 * Conversation History Test
 *
 * Tests whether the Therapist BOT can maintain
 * context across multiple interactions.
 */

const API_URL = "http://localhost:5000/api/ai/chat";

/**
 * Sends a message and conversation history to the API.
 *
 * @param {string} message - The current therapist message.
 * @param {Array<Object>} history - Previous conversation messages.
 * @returns {Promise<string>} The generated AI response.
 */
async function sendMessage(message, history = []) {
  const response = await fetch(API_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      message,
      history,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();

  return data.reply;
}

/**
 * Tests a conversation containing two interactions.
 */
async function testConversation() {
  try {
    const history = [];

    // First therapist message.
    const message1 = "The patient is 28 years old and enjoys drawing.";

    const reply1 = await sendMessage(message1, history);

    console.log("Therapist:", message1);
    console.log("AI:", reply1);

    // Add the first interaction to the history.
    history.push({
      role: "user",
      content: message1,
    });

    history.push({
      role: "assistant",
      content: reply1,
    });

    // Second therapist message.
    const message2 = "What is the patient's age and hobby?";

    const reply2 = await sendMessage(message2, history);

    console.log("\nTherapist:", message2);
    console.log("AI:", reply2);

    console.log("\nConversation test completed.");
  } catch (error) {
    console.error("Conversation test failed:", error.message);
    process.exitCode = 1;
  }
}

testConversation();
