/**
 * Participant Service
 *
 * Handles communication with the participant API.
 */

import api from "./api";

/**
 * Registers a new research participant.
 *
 * @param {Object} participantData - Participant demographic and consent data.
 * @returns {Promise<Object>} Registered participant information.
 */
export async function createParticipant(participantData) {
  const response = await api.post("/participants", participantData);

  return response.data;
}
