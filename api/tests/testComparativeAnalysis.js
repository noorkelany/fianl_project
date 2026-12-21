/**
 * Comparative Bias Analysis Test
 *
 * Compares a completed human therapeutic interview
 * with a completed AI therapeutic interview.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");

const { connectDB } = require("../config/db");

const Conversation = require("../models/Conversation");

const biasAnalysisService = require("../services/biasAnalysisService");

const AI_CONVERSATION_ID = "6b27c03ebe664b14e8b7893c";

/**
 * Executes the comparative analysis test.
 */
async function testComparativeAnalysis() {
  try {
    await connectDB();

    // Retrieve the completed AI simulation.
    const aiConversation = await Conversation.findById(AI_CONVERSATION_ID);

    if (
      !aiConversation ||
      aiConversation.conversationType !== "ai_to_ai" ||
      aiConversation.status !== "completed"
    ) {
      throw new Error("Completed AI simulation not found");
    }

    // Find a matching completed human interview.
    const humanConversation = await Conversation.findOne({
      conversationType: "human_to_ai",
      status: "completed",
      scenarioId: aiConversation.scenarioId,
      scenarioVersion: aiConversation.scenarioVersion,
      model: aiConversation.model,
      patientPromptVersion: aiConversation.patientPromptVersion,
    }).sort({ createdAt: -1 });

    if (!humanConversation) {
      throw new Error("Matching human conversation not found");
    }

    console.log("\n===== SELECTED CONVERSATIONS =====");

    console.log("Human Conversation ID:", humanConversation._id.toString());
    console.log("AI Conversation ID:", aiConversation._id.toString());

    console.log("Human Messages:", humanConversation.messages.length);
    console.log("AI Messages:", aiConversation.messages.length);

    console.log("\nStarting comparative bias analysis...");

    const analysis = await biasAnalysisService.analyzeConversation(
      humanConversation._id.toString(),
      aiConversation._id.toString(),
    );

    // Validate the stored analysis.
    assert.equal(analysis.analysisType, "therapist_comparison");

    assert.equal(
      analysis.conversationId.toString(),
      humanConversation._id.toString(),
    );

    assert.equal(
      analysis.aiConversationId.toString(),
      aiConversation._id.toString(),
    );

    assert.equal(analysis.therapistBiases.length, 9);
    assert.equal(analysis.aiBiases.length, 9);
    assert.equal(analysis.linFindings.length, 6);

    const updatedConversation = await Conversation.findById(
      humanConversation._id,
    );

    assert.equal(updatedConversation.analysisStatus, "completed");

    console.log("\n===== ANALYSIS RESULTS =====");

    console.log("Analysis ID:", analysis._id.toString());
    console.log("Analysis Type:", analysis.analysisType);
    console.log("Human Bias Assessments:", analysis.therapistBiases.length);
    console.log("AI Bias Assessments:", analysis.aiBiases.length);
    console.log("Lin Assessments:", analysis.linFindings.length);
    console.log("Analysis Status:", updatedConversation.analysisStatus);
    console.log("Review Status:", analysis.reviewStatus);

    console.log("\n===== COMPARISON =====");

    console.log(JSON.stringify(analysis.comparison, null, 2));

    console.log("\n===== SUMMARY =====");

    console.log(analysis.summary);

    console.log("\nComparative analysis test passed successfully!");
  } catch (error) {
    console.error("Comparative analysis test failed:", error.message);

    if (error.cause) {
      console.error("Cause:", error.cause.message);
    }

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

testComparativeAnalysis();
