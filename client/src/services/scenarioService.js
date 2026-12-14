/**
 * Scenario Service
 *
 * Handles communication with the scenario API.
 */

import api from "./api";

/**
 * Retrieves all active research scenarios.
 *
 * @returns {Promise<Array>} List of active scenarios.
 */
export async function getActiveScenarios() {
  const response = await api.get("/scenarios");

  return response.data.scenarios;
}

/**
 * Retrieves a specific scenario by ID.
 *
 * @param {string} scenarioId - Scenario ID.
 * @returns {Promise<Object>} Scenario details.
 */
export async function getScenarioById(scenarioId) {
  const response = await api.get(`/scenarios/${scenarioId}`);

  return response.data.scenario;
}
