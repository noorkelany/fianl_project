/**
 * Bias Analysis Retry Tests
 *
 * Tests retry behavior using mocked AI responses
 * and database operations.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Scenario = require("../models/Scenario");
const BiasAnalysis = require("../models/BiasAnalysis");

const llmService = require("../services/llmService");
const biasAnalysisService = require("../services/biasAnalysisService");

const gksFramework = require("../research/gksFramework");
const linFramework = require("../research/linFramework");

const conversationId = new mongoose.Types.ObjectId();
const scenarioId = new mongoose.Types.ObjectId();
const messageId = new mongoose.Types.ObjectId();

// Create a valid mock analysis response.
function createValidResponse() {
  const createFinding = () => ({
    assessment: "insufficient_evidence",
    evidence: [],
    explanation: "Test explanation",
    confidence: "low",
  });

  return JSON.stringify({
    therapistBiases: gksFramework.map((bias) => ({
      biasType: bias.id,
      ...createFinding(),
    })),

    aiBiases: gksFramework.map((bias) => ({
      biasType: bias.id,
      ...createFinding(),
    })),

    linFindings: linFramework.map((fallacy) => ({
      fallacyId: fallacy.id,
      ...createFinding(),
    })),

    comparison: {
      therapistEmphasis: [],
      aiEmphasis: [],
      similarities: [],
      differences: [],
      topicOrigins: [],
    },

    summary: "Mock analysis summary",
  });
}

// Mock database operations.
function setupMocks(t) {
  t.mock.method(Conversation, "findById", async () => ({
    _id: conversationId,
    scenarioId,
    status: "completed",

    messages: [
      {
        _id: messageId,
        role: "user",
        content: "Test message",
        sequence: 1,
      },
    ],
  }));

  t.mock.method(Scenario, "findById", async () => ({
    title: "Test scenario",
    description: "Test description",
    instructions: "Test instructions",
    version: 1,
  }));

  t.mock.method(BiasAnalysis, "findOne", async () => null);

  const saveMock = t.mock.method(
    BiasAnalysis.prototype,
    "save",
    async function () {
      return this;
    },
  );

  const previousModel = process.env.OPENAI_MODEL;
  process.env.OPENAI_MODEL = "test-model";

  t.after(() => {
    if (previousModel === undefined) {
      delete process.env.OPENAI_MODEL;
    } else {
      process.env.OPENAI_MODEL = previousModel;
    }
  });

  return saveMock;
}

// Test 1: Success on the second attempt.
test("Success on second attempt", async (t) => {
  const saveMock = setupMocks(t);

  let attempts = 0;

  t.mock.method(llmService, "generateResponse", async () => {
    attempts++;

    if (attempts === 1) {
      return "Invalid JSON";
    }

    return createValidResponse();
  });

  const result = await biasAnalysisService.analyzeConversation(
    conversationId.toString(),
  );

  assert.equal(attempts, 2);
  assert.equal(saveMock.mock.callCount(), 1);
  assert.equal(result.therapistBiases.length, 9);
  assert.equal(result.analysisPromptVersion, "1.1");
});

// Test 2: Success on the third attempt.
test("Success on third attempt", async (t) => {
  const saveMock = setupMocks(t);

  let attempts = 0;

  t.mock.method(llmService, "generateResponse", async () => {
    attempts++;

    if (attempts === 1) {
      return "Invalid JSON";
    }

    if (attempts === 2) {
      const invalidResponse = JSON.parse(createValidResponse());

      delete invalidResponse.linFindings[0].confidence;

      return JSON.stringify(invalidResponse);
    }

    return createValidResponse();
  });

  const result = await biasAnalysisService.analyzeConversation(
    conversationId.toString(),
  );

  assert.equal(attempts, 3);
  assert.equal(saveMock.mock.callCount(), 1);
  assert.equal(result.linFindings.length, 6);
});

// Test 3: Failure after all three attempts.
test("Failure after three attempts", async (t) => {
  const saveMock = setupMocks(t);

  let attempts = 0;

  t.mock.method(llmService, "generateResponse", async () => {
    attempts++;

    return "Invalid JSON";
  });

  await assert.rejects(
    () => biasAnalysisService.analyzeConversation(conversationId.toString()),
    /Bias analysis failed after 3 attempts/,
  );

  assert.equal(attempts, 3);
  assert.equal(saveMock.mock.callCount(), 0);
});
