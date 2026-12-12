/**
 * Scenario Service
 *
 * Handles the retrieval of active therapeutic
 * case studies for the research study.
 */

const mongoose = require("mongoose");
const Scenario = require("../models/Scenario");

/**
 * Retrieves all active therapeutic scenarios.
 *
 * @returns {Promise<Array>} List of active scenarios.
 */
async function getActiveScenarios() {
  const scenarios = await Scenario.find({
    isActive: true,
  }).sort({ createdAt: 1 });

  return scenarios;
}

/**
 * Retrieves an active scenario by its ID.
 *
 * @param {string} scenarioId - The scenario identifier.
 * @returns {Promise<Object|null>} The requested scenario.
 */
async function getScenarioById(scenarioId) {
  // Validate the scenario identifier.
  if (!mongoose.isObjectIdOrHexString(scenarioId)) {
    return null;
  }

  // Retrieve the requested active scenario.
  const scenario = await Scenario.findOne({
    _id: scenarioId,
    isActive: true,
  });

  return scenario;
}

/**
 * Exports scenario service functions.
 */
module.exports = {
  getActiveScenarios,
  getScenarioById,
};
