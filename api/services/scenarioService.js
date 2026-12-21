/**
 * Scenario Service
 *
 * Handles the retrieval of active therapeutic
 * scenarios for the current research study.
 */

const mongoose = require("mongoose");
const Scenario = require("../models/Scenario");

const STUDY_VERSION = "2.0";

/**
 * Retrieves all active scenarios
 * belonging to the current study version.
 *
 * @returns {Promise<Array>} List of active scenarios.
 */
async function getActiveScenarios() {
  const scenarios = await Scenario.find({
    isActive: true,
    studyVersion: STUDY_VERSION,
  })
    .select("-patientProfile")
    .sort({ createdAt: 1 });

  return scenarios;
}

/**
 * Retrieves an active scenario by its ID
 * without exposing the hidden patient profile.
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
    studyVersion: STUDY_VERSION,
  }).select("-patientProfile");

  return scenario;
}

/**
 * Exports scenario service functions.
 */
module.exports = {
  getActiveScenarios,
  getScenarioById,
};
