/**
 * Admin Service
 *
 * Handles communication with the administrator API,
 * including authentication and research data retrieval.
 */

import api from "./api";

/**
 * Creates authorization headers for protected requests.
 *
 * @param {string} token - Administrator access token.
 * @returns {Object} Axios request configuration.
 */
function getAuthConfig(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}

/**
 * Authenticates an administrator.
 *
 * @param {string} username - Administrator username.
 * @param {string} password - Administrator password.
 * @returns {Promise<Object>} Authentication result.
 */
export async function loginAdmin(username, password) {
  const response = await api.post("/admin/login", {
    username,
    password,
  });

  return response.data;
}

/**
 * Retrieves the authenticated administrator.
 *
 * @param {string} token - Administrator access token.
 * @returns {Promise<Object>} Administrator details.
 */
export async function getCurrentAdmin(token) {
  const response = await api.get("/admin/me", getAuthConfig(token));

  return response.data.admin;
}

/**
 * Retrieves all research participants.
 *
 * @param {string} token - Administrator access token.
 * @returns {Promise<Array>} Research participants.
 */
export async function getParticipants(token) {
  const response = await api.get("/admin/participants", getAuthConfig(token));

  return response.data.participants;
}

/**
 * Retrieves a specific research participant.
 *
 * @param {string} participantId - Participant ID.
 * @param {string} token - Administrator access token.
 * @returns {Promise<Object>} Participant details.
 */
export async function getParticipantById(participantId, token) {
  const response = await api.get(
    `/admin/participants/${participantId}`,
    getAuthConfig(token),
  );

  return response.data.participant;
}

/**
 * Retrieves all research conversations.
 *
 * @param {string} token - Administrator access token.
 * @returns {Promise<Array>} Research conversations.
 */
export async function getConversations(token) {
  const response = await api.get("/admin/conversations", getAuthConfig(token));

  return response.data.conversations;
}

/**
 * Retrieves a complete research conversation.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} token - Administrator access token.
 * @returns {Promise<Object>} Conversation details.
 */
export async function getConversationById(conversationId, token) {
  const response = await api.get(
    `/admin/conversations/${conversationId}`,
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Retrieves all research bias analyses.
 *
 * @param {string} token - Administrator access token.
 * @returns {Promise<Array>} Bias analyses.
 */
export async function getAnalyses(token) {
  const response = await api.get("/admin/analyses", getAuthConfig(token));

  return response.data.analyses;
}

/**
 * Retrieves a bias analysis by conversation ID.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} token - Administrator access token.
 * @returns {Promise<Object>} Bias analysis details.
 */
export async function getAnalysisByConversationId(conversationId, token) {
  const response = await api.get(
    `/admin/analyses/${conversationId}`,
    getAuthConfig(token),
  );

  return response.data.analysis;
}

/**
 * Retrieves general research statistics.
 *
 * @param {string} token - Administrator access token.
 * @returns {Promise<Object>} Research statistics.
 */
export async function getStatistics(token) {
  const response = await api.get("/admin/statistics", getAuthConfig(token));

  return response.data.statistics;
}

/**
 * Retries bias analysis for a completed conversation.
 *
 * @param {string} conversationId - Conversation ID.
 * @param {string} token - Administrator access token.
 * @returns {Promise<Object>} Bias analysis result.
 */
export async function retryAnalysis(conversationId, token) {
  const response = await api.post(
    `/admin/analyses/${conversationId}/retry`,
    {},
    getAuthConfig(token),
  );

  return response.data.analysis;
}

/**
 * Downloads research data in JSON format.
 */
export async function exportJSON(token) {
  const response = await api.get("/admin/export/json", {
    ...getAuthConfig(token),
    responseType: "blob",
  });

  return response.data;
}

/**
 * Downloads research data in CSV format.
 */
export async function exportCSV(token) {
  const response = await api.get("/admin/export/csv", {
    ...getAuthConfig(token),
    responseType: "blob",
  });

  return response.data;
}
