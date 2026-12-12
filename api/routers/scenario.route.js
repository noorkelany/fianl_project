/**
 * Scenario Router
 *
 * Provides API endpoints for retrieving active
 * therapeutic case studies for the research study.
 */

const express = require("express");
const scenarioService = require("../services/scenarioService");

const router = express.Router();

/**
 * GET /api/scenarios
 *
 * Retrieves all active therapeutic scenarios.
 */
router.get("/", async (req, res) => {
  try {
    const scenarios = await scenarioService.getActiveScenarios();

    return res.status(200).json({
      scenarios,
    });
  } catch (error) {
    console.error("Scenario retrieval error:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve scenarios",
    });
  }
});

/**
 * GET /api/scenarios/:scenarioId
 *
 * Retrieves a specific active therapeutic scenario.
 */
router.get("/:scenarioId", async (req, res) => {
  try {
    const { scenarioId } = req.params;

    const scenario = await scenarioService.getScenarioById(scenarioId);

    if (!scenario) {
      return res.status(404).json({
        error: "Scenario not found",
      });
    }

    return res.status(200).json({
      scenario,
    });
  } catch (error) {
    console.error("Scenario retrieval error:", error.name);

    return res.status(500).json({
      error: "Failed to retrieve scenario",
    });
  }
});

/**
 * Exports the scenario router.
 */
module.exports = router;
