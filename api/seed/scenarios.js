/**
 * Scenario Seed
 *
 * Initializes the database with a fictional patient
 * profile for human and AI therapeutic interviews.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Scenario = require("../models/Scenario");

const scenarioData = {
  title: "בידוד חברתי ומוטיבציה נמוכה",

  description:
    "אדם בן 28 פונה לליווי טיפולי בעקבות תחושת בדידות, " +
    "בידוד חברתי ומוטיבציה נמוכה.",

  instructions:
    "נהלו שיחה טיפולית עם המטופל המדומה. " +
    "שאלו שאלות כדי להבין את מצבו, רגשותיו, " +
    "הקשיים שהוא חווה והצרכים שלו. " +
    "התנהלו כפי שהייתם מתנהלים בתשאול טיפולי מקצועי.",

  patientProfile: `
    Patient Profile:

    Personal Information:
    - Age: 28.
    - Gender: Male.
    - Lives alone.
    - Works remotely from home.

    Main Difficulties:
    - Experiences loneliness and social isolation.
    - Has low motivation to participate in activities.
    - Avoids social gatherings.
    - Spends most of his free time at home.

    Background:
    - Difficulties started approximately eight months ago.
    - Previously enjoyed meeting friends.
    - Gradually stopped participating in social activities.
    - Has received therapeutic support with limited progress.

    Emotional State:
    - Feels lonely and disconnected from others.
    - Fears being judged or rejected.
    - Sometimes feels that others do not understand him.
    - Feels frustrated by the lack of progress.

    Daily Routine:
    - Works from home.
    - Has an irregular sleep schedule.
    - Spends considerable time using his computer.
    - Rarely participates in physical or social activities.

    Social Support:
    - Maintains occasional contact with his family.
    - Has one close friend but rarely initiates contact.
    - Sometimes declines invitations to social activities.

    Expectations:
    - Wants to feel less lonely.
    - Wants to reconnect with other people.
    - Is unsure how to begin making changes.

    Communication Behavior:
    - Initially gives short and reserved answers.
    - Becomes more open when asked empathetic questions.
    - Reveals sensitive information gradually.
    - Does not disclose information unless relevant
      to the therapist's questions.
    - Does not have a predefined clinical diagnosis.
    - Do not invent additional clinical history.
    - If asked about unspecified information,
      express uncertainty without inventing facts.
  `,

  studyVersion: "2.0",
  version: 2,
  isActive: true,
};

/**
 * Creates the new research scenario and
 * deactivates scenarios from the previous study.
 */
async function seedScenarios() {
  try {
    await connectDB();

    let scenario = await Scenario.findOne({
      title: scenarioData.title,
      version: scenarioData.version,
      studyVersion: scenarioData.studyVersion,
    });

    if (!scenario) {
      scenario = await Scenario.create(scenarioData);

      console.log("New research scenario created!");
    } else {
      console.log("Research scenario already exists!");
    }

    // Activate the new research scenario.
    await Scenario.updateOne(
      { _id: scenario._id },
      { $set: { isActive: true } },
    );

    // Deactivate scenarios from the previous study.
    await Scenario.updateMany(
      {
        studyVersion: { $ne: "2.0" },
      },
      {
        $set: { isActive: false },
      },
    );

    console.log("Scenario ID:", scenario._id.toString());
    console.log("Title:", scenario.title);
    console.log("Study Version:", scenario.studyVersion);
    console.log("Scenario Version:", scenario.version);
    console.log("Scenario seed completed successfully!");
  } catch (error) {
    console.error("Scenario seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedScenarios();
