/**
 * Simulation Service
 *
 * Manages automatic therapeutic interviews between
 * an AI therapist and a simulated AI patient.
 */

const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Scenario = require("../models/Scenario");

const therapistBotService = require("./therapistBotService");
const patientBotService = require("./patientBotService");

const PATIENT_PROMPT_VERSION = "1.0";
const THERAPIST_PROMPT_VERSION = "2.0";

const DEFAULT_TURNS = 10;
const MAX_TURNS = 20;

/**
 * Creates an AI simulation, optionally linked
 * to a completed human therapeutic interview.
 */
async function startSimulation(
  scenarioId,
  sourceConversationId = null,
  targetTurns = DEFAULT_TURNS,
) {
  if (!mongoose.isObjectIdOrHexString(scenarioId)) {
    throw new Error("Invalid scenario ID");
  }

  if (
    !Number.isInteger(targetTurns) ||
    targetTurns < 1 ||
    targetTurns > MAX_TURNS
  ) {
    throw new Error("Invalid number of simulation turns");
  }

  const scenario = await Scenario.findOne({
    _id: scenarioId,
    studyVersion: "2.0",
    isActive: true,
  }).select("+patientProfile");

  if (!scenario) {
    throw new Error("Active scenario not found");
  }

  if (!scenario.patientProfile?.trim()) {
    throw new Error("Patient profile is required");
  }

  if (!process.env.OPENAI_MODEL) {
    throw new Error("OPENAI_MODEL is not defined");
  }

  let isTest = true;

  // Validate the source human conversation.
  if (sourceConversationId !== null) {
    if (!mongoose.isObjectIdOrHexString(sourceConversationId)) {
      throw new Error("Invalid source conversation ID");
    }

    const sourceConversation = await Conversation.findOne({
      _id: sourceConversationId,
      conversationType: "human_to_ai",
      status: "completed",
    });

    if (!sourceConversation) {
      throw new Error("Completed human conversation not found");
    }

    if (
      sourceConversation.scenarioId.toString() !== scenario._id.toString() ||
      sourceConversation.scenarioVersion !== scenario.version
    ) {
      throw new Error("Scenario version mismatch");
    }

    if (
      sourceConversation.model !== process.env.OPENAI_MODEL ||
      sourceConversation.patientPromptVersion !== PATIENT_PROMPT_VERSION
    ) {
      throw new Error("Patient configuration mismatch");
    }

    if (
      sourceConversation.messages.length === 0 ||
      sourceConversation.messages.length % 2 !== 0
    ) {
      throw new Error("Invalid source conversation messages");
    }

    // Match the number of human interview turns.
    targetTurns = Math.min(sourceConversation.messages.length / 2, MAX_TURNS);

    // Preserve the research or test classification.
    isTest = sourceConversation.isTest !== false;

    // Resume an existing simulation instead of creating
    // another simulation for the same human interview.
    const existingSimulation = await Conversation.findOne({
      conversationType: "ai_to_ai",
      sourceConversationId,
    });

    if (existingSimulation) {
      return existingSimulation;
    }
  }

  try {
    return await Conversation.create({
      conversationType: "ai_to_ai",

      sourceConversationId,
      targetTurns,
      isTest,

      participantId: null,
      scenarioId: scenario._id,
      scenarioVersion: scenario.version,

      messages: [],
      startedAt: new Date(),

      status: "active",
      workflowStatus: "simulating",
      analysisStatus: "pending",

      model: process.env.OPENAI_MODEL,
      promptVersion: THERAPIST_PROMPT_VERSION,
      patientPromptVersion: PATIENT_PROMPT_VERSION,
      therapistPromptVersion: THERAPIST_PROMPT_VERSION,
    });
  } catch (error) {
    // Handle concurrent simulation creation requests.
    if (error.code === 11000 && sourceConversationId) {
      const existingSimulation = await Conversation.findOne({
        conversationType: "ai_to_ai",
        sourceConversationId,
      });

      if (existingSimulation) {
        return existingSimulation;
      }
    }

    throw error;
  }
}

/**
 * Generates and stores one therapist-patient exchange.
 */
async function runSimulationTurn(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    throw new Error("Invalid conversation ID");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    conversationType: "ai_to_ai",
    status: "active",
  });

  if (!conversation) {
    throw new Error("Active simulation not found");
  }

  const targetTurns = conversation.targetTurns ?? MAX_TURNS;

  if (conversation.messages.length >= targetTurns * 2) {
    throw new Error("Maximum simulation turns reached");
  }

  const scenario = await Scenario.findById(conversation.scenarioId).select(
    "+patientProfile",
  );

  if (!scenario || !scenario.patientProfile?.trim()) {
    throw new Error("Patient scenario not found");
  }

  // Preserve consistent research conditions.
  if (conversation.scenarioVersion !== scenario.version) {
    throw new Error("Conversation scenario has changed");
  }

  if (conversation.model !== process.env.OPENAI_MODEL) {
    throw new Error("Conversation model has changed");
  }

  if (
    conversation.patientPromptVersion !== PATIENT_PROMPT_VERSION ||
    conversation.therapistPromptVersion !== THERAPIST_PROMPT_VERSION
  ) {
    throw new Error("Conversation prompt has changed");
  }

  // Prepare the conversation history.
  const history = conversation.messages.map((item) => ({
    role: item.role,
    content: item.content,
  }));

  // Provide only public information to the therapist.
  const publicScenario = {
    title: scenario.title,
    description: scenario.description,
    instructions: scenario.instructions,
  };

  // Generate the therapist's next message.
  const question = await therapistBotService.generateResponse(
    publicScenario,
    history,
  );

  const therapistMessage = {
    role: "user",
    content: question,
    sequence: conversation.messages.length + 1,
    timestamp: new Date(),
  };

  // Generate the simulated patient's response.
  const reply = await patientBotService.generateResponse(
    question,
    history,
    scenario.patientProfile,
  );

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Invalid patient AI response");
  }

  const patientMessage = {
    role: "assistant",
    content: reply.trim(),
    sequence: therapistMessage.sequence + 1,
    timestamp: new Date(),
  };

  // Store both messages atomically.
  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      __v: conversation.__v,
    },
    {
      $push: {
        messages: {
          $each: [therapistMessage, patientMessage],
        },
      },
      $inc: { __v: 1 },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedConversation) {
    throw new Error("Conversation changed. Please retry");
  }

  return updatedConversation;
}

/**
 * Completes an AI-to-AI simulation.
 */
async function completeSimulation(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    throw new Error("Invalid conversation ID");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    conversationType: "ai_to_ai",
    status: "active",
  });

  if (!conversation) {
    throw new Error("Active simulation not found");
  }

  if (conversation.messages.length === 0) {
    throw new Error("Cannot complete an empty simulation");
  }

  // Verify that all planned simulation turns are completed.
  if (
    conversation.targetTurns != null &&
    conversation.messages.length !== conversation.targetTurns * 2
  ) {
    throw new Error("Simulation has unfinished turns");
  }

  const endedAt = new Date();

  const duration = Math.max(
    0,
    Math.floor((endedAt.getTime() - conversation.startedAt.getTime()) / 1000),
  );

  const completedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      __v: conversation.__v,
    },
    {
      $set: {
        endedAt,
        duration,
        status: "completed",
        analysisStatus: "pending",
        workflowStatus: "completed",
      },
      $inc: { __v: 1 },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!completedConversation) {
    throw new Error("Conversation changed. Please retry");
  }

  return completedConversation;
}

/**
 * Runs or resumes an automatic therapeutic simulation.
 *
 * Intended for local testing.
 */
async function runSimulation(
  scenarioId,
  turns = DEFAULT_TURNS,
  sourceConversationId = null,
) {
  const conversation = await startSimulation(
    scenarioId,
    sourceConversationId,
    turns,
  );

  console.log("Simulation ID:", conversation._id);

  // Return an already completed simulation.
  if (conversation.status === "completed") {
    console.log("Simulation already completed");
    return conversation;
  }

  if (conversation.status !== "active") {
    throw new Error("Simulation is not active");
  }

  const targetTurns = conversation.targetTurns ?? turns;

  const completedTurns = conversation.messages.length / 2;

  // Continue from the last completed turn.
  for (let i = completedTurns; i < targetTurns; i++) {
    console.log(`Simulation turn ${i + 1}/${targetTurns}`);

    await runSimulationTurn(conversation._id.toString());
  }

  const completedConversation = await completeSimulation(
    conversation._id.toString(),
  );

  console.log("Simulation completed successfully!");

  return completedConversation;
}

module.exports = {
  startSimulation,
  runSimulationTurn,
  completeSimulation,
  runSimulation,
};
