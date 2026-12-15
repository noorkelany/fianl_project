/**
 * Conversation Service
 *
 * Handles authenticated communication with
 * the conversation API.
 */

import api from "./api";

/**
 * Creates the authorization configuration.
 *
 * @param {string} token - Participant JWT token.
 * @returns {Object} Axios request configuration.
 */
function getAuthConfig(token) {
  if (!token) {
    throw new Error("Participant token is required");
  }

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}

/**
 * Starts a new research conversation.
 *
 * @param {string} scenarioId - Scenario ID.
 * @param {string} token - Participant JWT token.
 * @returns {Promise<Object>} Created conversation.
 */
export async function startConversation(scenarioId, token) {
  const response = await api.post(
    "/conversations",
    { scenarioId },
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Retrieves a conversation by ID.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} token - Participant JWT token.
 * @returns {Promise<Object>} Conversation details.
 */
export async function getConversationById(conversationId, token) {
  const response = await api.get(
    `/conversations/${conversationId}`,
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Sends a therapist message and receives an AI response.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} message - Therapist message.
 * @param {string} token - Participant JWT token.
 * @returns {Promise<Object>} AI reply and updated conversation.
 */
export async function sendMessage(conversationId, message, token) {
  const response = await api.post(
    `/conversations/${conversationId}/messages`,
    { message },
    getAuthConfig(token),
  );

  return response.data;
}

/**
 * Completes a research conversation.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} token - Participant JWT token.
 * @returns {Promise<Object>} Completed conversation.
 */
export async function endConversation(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/end`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}
