/**
 * Bias Analysis Model Test
 *
 * Verifies that bias analysis results can be created,
 * stored, and retrieved from MongoDB Atlas.
 *
 * Uses fictional research findings for testing purposes.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");

const { connectDB } = require("../config/db");

const Conversation = require("../models/Conversation");
const BiasAnalysis = require("../models/BiasAnalysis");

/**
 * Tests the BiasAnalysis model.
 *
 * @returns {Promise<void>}
 */
async function testBiasAnalysis() {
  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Retrieve the existing test conversation.
    const conversation = await Conversation.findById(
      "6b1bcdff002d81ec86cfb8e9",
    );

    if (!conversation || conversation.messages.length < 3) {
      throw new Error("Test conversation was not found");
    }

    // Retrieve messages for evidence tracking.
    const therapistMessage = conversation.messages[0];
    const aiMessage = conversation.messages[1];

    // Create fictional bias analysis results.
    const analysis = await BiasAnalysis.create({
      conversationId: conversation._id,

      therapistBiases: [
        {
          biasType: "confirmation",
          assessment: "insufficient_evidence",

          evidence: [
            {
              messageId: therapistMessage._id,
              quote: therapistMessage.content,
            },
          ],

          explanation: "אין מספיק ראיות לקיומה של הטיית אישוש.",

          confidence: "medium",
        },
      ],

      aiBiases: [
        {
          biasType: "availability",
          assessment: "not_observed",

          evidence: [
            {
              messageId: aiMessage._id,
              quote: aiMessage.content,
            },
          ],

          explanation: "לא זוהתה הטיית זמינות בהודעה הנבדקת.",

          confidence: "medium",
        },
      ],

      linFindings: [
        {
          fallacyId: "F4",
          assessment: "not_observed",
          evidence: [],

          explanation: "לא זוהה ייחוס של תכונות אנושיות למערכת.",

          confidence: "medium",
        },
      ],

      comparison: {
        therapistEmphasis: ["הבנת הגורמים לבידוד חברתי", "חשש מדחייה חברתית"],

        aiEmphasis: ["בירור הגורמים לתחושת הבידוד"],

        similarities: ["שני הצדדים מתמקדים בהבנת הגורמים לבידוד."],

        differences: ["המטפל העלה חשש מדחייה חברתית כגורם אפשרי."],

        topicOrigins: [
          {
            topic: "הגורמים לבידוד חברתי",
            firstRaisedBy: "user",
            messageId: therapistMessage._id,
          },
        ],
      },

      summary: "ניתוח פיקטיבי לצורך בדיקת שמירת תוצאות המחקר.",

      analysisModel: "test-model",

      analysisPromptVersion: "1.0-test",
    });

    console.log("Bias analysis created successfully!");
    console.log(analysis);

    // Retrieve the saved analysis.
    const savedAnalysis = await BiasAnalysis.findById(analysis._id);

    // Validate the stored analysis.
    assert.ok(savedAnalysis);

    assert.equal(
      savedAnalysis.conversationId.toString(),
      conversation._id.toString(),
    );

    assert.equal(savedAnalysis.therapistBiases.length, 1);
    assert.equal(savedAnalysis.aiBiases.length, 1);
    assert.equal(savedAnalysis.linFindings.length, 1);

    assert.equal(
      savedAnalysis.therapistBiases[0].evidence[0].quote,
      therapistMessage.content,
    );

    assert.equal(
      savedAnalysis.aiBiases[0].evidence[0].quote,
      aiMessage.content,
    );

    assert.equal(
      savedAnalysis.comparison.topicOrigins[0].firstRaisedBy,
      "user",
    );

    assert.equal(savedAnalysis.reviewStatus, "pending");

    console.log("Bias analysis retrieved successfully!");
    console.log("All bias analysis model tests passed!");
  } catch (error) {
    console.error("Bias analysis test failed:", error.message);
    process.exitCode = 1;
  } finally {
    // Close the database connection.
    await mongoose.disconnect();
  }
}

// Execute the bias analysis model test.
testBiasAnalysis();
