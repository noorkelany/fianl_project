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

/**
 * Completes the first interview round.
 */
export async function completeFirstRound(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/rounds/1/complete`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Submits the therapist's self-reflection.
 */
export async function submitSelfReflection(conversationId, answers, token) {
  const response = await api.post(
    `/conversations/${conversationId}/self-reflection`,
    answers,
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Generates intermediate feedback.
 */
export async function generateIntermediateFeedback(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/feedback/intermediate`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Starts the second interview round.
 */
export async function startSecondRound(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/rounds/2/start`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Completes the second interview round.
 */
export async function completeSecondRound(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/rounds/2/complete`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Submits the UMUX usability questionnaire.
 */
export async function submitPostQuestionnaire(
  conversationId,
  answers,
  experience,
  token,
) {
  const response = await api.post(
    `/conversations/${conversationId}/questionnaire`,
    { answers, experience },
    getAuthConfig(token),
  );

  return response.data;
}

/**
 * Generates final interview feedback.
 */
export async function generateFinalFeedback(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/feedback/final`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Allows the participant to leave the research.
 */
export async function abandonConversation(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/abandon`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Submits the PRE self-assessment questionnaire.
 */
export async function submitPreSelfAssessment(conversationId, answers, token) {
  const response = await api.post(
    `/conversations/${conversationId}/self-assessment/pre`,
    { answers },
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Submits the POST self-assessment questionnaire.
 */
export async function submitPostSelfAssessment(conversationId, answers, token) {
  const response = await api.post(
    `/conversations/${conversationId}/self-assessment/post`,
    { answers },
    getAuthConfig(token),
  );

  return response.data.conversation;
}

/**
 * Starts the first interview round after
 * reviewing the therapeutic scenario.
 */
export async function startFirstRound(conversationId, token) {
  const response = await api.post(
    `/conversations/${conversationId}/rounds/1/start`,
    {},
    getAuthConfig(token),
  );

  return response.data.conversation;
}
