/**
 * Research Workflow Service
 *
 * Coordinates AI simulations and comparative
 * bias analysis for completed human interviews.
 */

const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const BiasAnalysis = require("../models/BiasAnalysis");

const simulationService = require("./simulationService");
const biasAnalysisService = require("./biasAnalysisService");

/**
 * Retrieves a completed human therapeutic interview.
 */
async function getHumanConversation(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    throw new Error("Invalid conversation ID");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    conversationType: "human_to_ai",
  });

  if (!conversation) {
    throw new Error("Human conversation not found");
  }

  if (conversation.status !== "completed") {
    throw new Error("Conversation must be completed");
  }

  return conversation;
}

/**
 * Updates the research workflow status.
 */
async function updateWorkflowStatus(conversationId, status) {
  await Conversation.updateOne(
    {
      _id: conversationId,
      workflowStatus: { $ne: "completed" },
    },
    {
      $set: {
        workflowStatus: status,
      },
    },
  );
}

/**
 * Retrieves the current research workflow progress.
 */
async function getWorkflowStatus(conversationId) {
  const humanConversation = await getHumanConversation(conversationId);

  const analysis = await BiasAnalysis.findOne({
    conversationId: humanConversation._id,
    analysisType: "therapist_comparison",
  });

  const simulation = analysis
    ? await Conversation.findById(analysis.aiConversationId)
    : await Conversation.findOne({
        conversationType: "ai_to_ai",
        sourceConversationId: humanConversation._id,
      });

  return {
    conversationId: humanConversation._id,
    aiConversationId: simulation?._id ?? null,

    workflowStatus: analysis ? "completed" : humanConversation.workflowStatus,

    analysisStatus: humanConversation.analysisStatus,

    completedTurns: simulation ? simulation.messages.length / 2 : 0,

    targetTurns:
      simulation?.targetTurns ??
      Math.min(humanConversation.messages.length / 2, 20),

    analysisId: analysis?._id ?? null,

    isTest: humanConversation.isTest !== false,
  };
}

/**
 * Executes one step of the research workflow.
 *
 * Each request performs a limited operation
 * to support serverless deployment.
 */
async function advanceWorkflow(conversationId) {
  const humanConversation = await getHumanConversation(conversationId);

  // Reuse an existing comparative analysis.
  const existingAnalysis = await BiasAnalysis.findOne({
    conversationId: humanConversation._id,
    analysisType: "therapist_comparison",
  });

  if (existingAnalysis) {
    await updateWorkflowStatus(humanConversation._id, "completed");

    return await getWorkflowStatus(conversationId);
  }

  try {
    // Find the simulation linked to the human interview.
    let simulation = await Conversation.findOne({
      conversationType: "ai_to_ai",
      sourceConversationId: humanConversation._id,
    });

    // Step 1: Create the simulation.
    if (!simulation) {
      simulation = await simulationService.startSimulation(
        humanConversation.scenarioId.toString(),
        humanConversation._id.toString(),
      );

      await updateWorkflowStatus(humanConversation._id, "simulating");

      return await getWorkflowStatus(conversationId);
    }

    // Step 2: Generate the next simulation turn.
    if (simulation.status === "active") {
      await updateWorkflowStatus(humanConversation._id, "simulating");

      if (simulation.messages.length < simulation.targetTurns * 2) {
        await simulationService.runSimulationTurn(simulation._id.toString());

        return await getWorkflowStatus(conversationId);
      }

      // Step 3: Complete the simulation.
      await simulationService.completeSimulation(simulation._id.toString());

      await updateWorkflowStatus(humanConversation._id, "analyzing");

      return await getWorkflowStatus(conversationId);
    }

    // Step 4: Perform comparative bias analysis.
    if (simulation.status === "completed") {
      await updateWorkflowStatus(humanConversation._id, "analyzing");

      await biasAnalysisService.analyzeConversation(
        humanConversation._id.toString(),
        simulation._id.toString(),
      );

      await updateWorkflowStatus(humanConversation._id, "completed");

      return await getWorkflowStatus(conversationId);
    }

    throw new Error("Invalid simulation status");
  } catch (error) {
    await updateWorkflowStatus(humanConversation._id, "failed");

    throw error;
  }
}

module.exports = {
  getWorkflowStatus,
  advanceWorkflow,
};
