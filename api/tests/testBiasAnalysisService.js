require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");

const BiasAnalysis = require("../models/BiasAnalysis");
const biasAnalysisService = require("../services/biasAnalysisService");

/**
 * Tests the automatic bias analysis service
 * using an existing completed conversation.
 */
async function testBiasAnalysisService() {
  try {
    await connectDB();

    // Ensure that the unique index exists.
    await BiasAnalysis.init();

    const conversationId = "6b1fd17bf6ef2f5699eebf58";

    console.log("Starting bias analysis...");

    const analysis =
      await biasAnalysisService.analyzeConversation(conversationId);

    console.log("Bias analysis completed successfully!");

    console.log("Analysis ID:", analysis._id);

    console.log("Therapist assessments:", analysis.therapistBiases.length);

    console.log("AI assessments:", analysis.aiBiases.length);

    console.log("Lin assessments:", analysis.linFindings.length);

    console.log("Review status:", analysis.reviewStatus);

    console.log(JSON.stringify(analysis, null, 2));
  } catch (error) {
    console.error("Bias analysis test failed:");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

testBiasAnalysisService();
