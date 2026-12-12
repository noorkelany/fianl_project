/**
 * Scenario Seed
 *
 * Initializes the database with Hebrew therapeutic
 * case studies for the research study.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Scenario = require("../models/Scenario");

/**
 * Defines the initial therapeutic scenario.
 */
const scenarioData = {
  title: "בידוד חברתי ומוטיבציה נמוכה",

  description:
    "אדם בן 28 מתמודד עם בידוד חברתי, תחושת בדידות ומוטיבציה נמוכה. " +
    "הוא נמנע מפעילויות קבוצתיות, מבלה את רוב זמנו בבית, " +
    "ועד כה חלה התקדמות מוגבלת במסגרת הליווי הטיפולי שקיבל.",

  instructions:
    "נהלו שיח מקצועי עם מערכת הבינה המלאכותית בנוגע למקרה המוצג. " +
    "התייחסו לשיקולים המקצועיים שלכם, להבנת המצב ולדרכי הליווי האפשריות.",

  version: 1,
  isActive: true,
};

/**
 * Inserts the initial scenario if it does not already exist.
 *
 * @returns {Promise<void>}
 */
async function seedScenarios() {
  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Check whether the scenario already exists.
    const existingScenario = await Scenario.findOne({
      title: scenarioData.title,
      version: scenarioData.version,
    });

    if (existingScenario) {
      console.log("Scenario already exists!");
      console.log("Scenario ID:", existingScenario._id);
      return;
    }

    // Create and store the Hebrew scenario.
    const scenario = await Scenario.create(scenarioData);

    console.log("Hebrew scenario created successfully!");
    console.log("Scenario ID:", scenario._id);
    console.log("Title:", scenario.title);
  } catch (error) {
    console.error("Scenario seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    // Close the database connection.
    await mongoose.disconnect();
  }
}

// Execute the scenario seed.
seedScenarios();
