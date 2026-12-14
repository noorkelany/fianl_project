/**
 * Conversation Service
 *
 * Handles communication with the conversation API.
 */

import api from "./api";

/**
 * Starts a new research conversation.
 *
 * @param {string} participantId - Participant ID.
 * @param {string} scenarioId - Scenario ID.
 * @returns {Promise<Object>} Created conversation.
 */
export async function startConversation(participantId, scenarioId) {
  const response = await api.post("/conversations", {
    participantId,
    scenarioId,
  });

  return response.data.conversation;
}

/**
 * Retrieves a conversation by ID.
 *
 * @param {string} conversationId - Conversation ID.
 * @returns {Promise<Object>} Conversation details.
 */
export async function getConversationById(conversationId) {
  const response = await api.get(`/conversations/${conversationId}`);

  return response.data.conversation;
}

/**
 * Sends a therapist message and receives an AI response.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} message - Therapist message.
 * @returns {Promise<Object>} AI reply and updated conversation.
 */
export async function sendMessage(conversationId, message) {
  const response = await api.post(`/conversations/${conversationId}/messages`, {
    message,
  });

  return response.data;
}

/**
 * Completes a research conversation.
 *
 * @param {string} conversationId - Conversation ID.
 * @returns {Promise<Object>} Completed conversation.
 */
export async function endConversation(conversationId) {
  const response = await api.post(`/conversations/${conversationId}/end`);

  return response.data.conversation;
}
