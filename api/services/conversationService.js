/**
 * Conversation Service
 *
 * Handles therapeutic interviews between
 * human therapists and simulated AI patients.
 */

const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Participant = require("../models/Participant");
const Scenario = require("../models/Scenario");
const patientBotService = require("./patientBotService");
const feedbackService = require("./feedbackService");
const questionnaireService = require("./questionnaireService");
const PATIENT_PROMPT_VERSION = "1.0";
const RESEARCH_PROTOCOL_VERSION = "3.0";
const SELF_ASSESSMENT_VERSION = "2.0";

function isTwoRoundResearchProtocol(conversation) {
  return ["2.0", "3.0"].includes(conversation.protocolVersion);
}

const INTERVIEW_PHASES = {
  SCENARIO_REVIEW: "scenario_review",
  ROUND_1: "round_1",
  SELF_REFLECTION: "self_reflection",
  GENERATING_FEEDBACK: "generating_feedback",
  INTERMEDIATE_FEEDBACK: "intermediate_feedback",
  ROUND_2: "round_2",
  POST_QUESTIONNAIRE: "post_questionnaire",
  FINAL_FEEDBACK: "final_feedback",
  COMPLETED: "completed",
  ABANDONED: "abandoned",
  PRE_SELF_ASSESSMENT: "pre_self_assessment",
  POST_SELF_ASSESSMENT: "post_self_assessment",
};

/**
 * Returns the minimum required interview duration in seconds.
 */
function getMinimumDuration() {
  const duration = Number(process.env.MIN_CONVERSATION_DURATION_SECONDS ?? 900);

  if (!Number.isSafeInteger(duration) || duration <= 0) {
    throw new Error("Invalid minimum conversation duration");
  }

  return duration;
}
/**
 * Returns the questionnaire version assigned to the conversation.
 */
function getSelfAssessmentVersion(conversation) {
  return (
    conversation.selfAssessmentVersion ??
    conversation.preSelfAssessment?.questionnaireVersion ??
    "1.0"
  );
}

/**
 * Validates self-assessment answers according to questionnaire version.
 */
function validateSelfAssessmentAnswers(answers, questionnaireVersion) {
  const questionCounts = {
    "1.0": 7,
    "2.0": 10,
  };

  const questionCount = questionCounts[questionnaireVersion];

  if (
    !Number.isInteger(questionCount) ||
    !answers ||
    typeof answers !== "object" ||
    Array.isArray(answers) ||
    Object.keys(answers).length !== questionCount
  ) {
    throw new Error("Invalid self-assessment answers");
  }

  const validatedAnswers = {};

  for (let i = 1; i <= questionCount; i++) {
    const key = `q${i}`;
    const value = answers[key];

    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error("Invalid self-assessment answers");
    }

    validatedAnswers[key] = value;
  }

  return validatedAnswers;
}

/**
 * Saves the PRE questionnaire and starts the first round.
 */
async function submitPreSelfAssessment(conversationId, answers) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (
    conversation.protocolVersion !== "3.0" ||
    conversation.status !== "active" ||
    conversation.currentPhase !== INTERVIEW_PHASES.PRE_SELF_ASSESSMENT
  ) {
    throw new Error("Pre self-assessment is not available");
  }

  const questionnaireVersion = getSelfAssessmentVersion(conversation);

  const validatedAnswers = validateSelfAssessmentAnswers(
    answers,
    questionnaireVersion,
  );
  const now = new Date();

  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentPhase: INTERVIEW_PHASES.PRE_SELF_ASSESSMENT,
      __v: conversation.__v,
      rounds: {
        $elemMatch: {
          roundNumber: 1,
          status: "pending",
        },
      },
    },
    {
      $set: {
        preSelfAssessment: {
          answers: validatedAnswers,
          questionnaireVersion,
          submittedAt: now,
        },

        currentPhase: INTERVIEW_PHASES.SCENARIO_REVIEW,
      },

      $inc: {
        __v: 1,
      },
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
 * Starts the first interview round after
 * the participant reviews the therapeutic scenario.
 */
async function startFirstRound(conversationId) {
  const updated = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      conversationType: "human_to_ai",
      status: "active",
      currentPhase: INTERVIEW_PHASES.SCENARIO_REVIEW,
      "preSelfAssessment.submittedAt": { $ne: null },

      rounds: {
        $elemMatch: {
          roundNumber: 1,
          status: "pending",
        },
      },
    },
    {
      $set: {
        currentRound: 1,
        currentPhase: INTERVIEW_PHASES.ROUND_1,
        "rounds.$.startedAt": new Date(),
        "rounds.$.status": "active",
      },

      $inc: {
        __v: 1,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updated) {
    throw new Error("Conversation changed. Please retry");
  }

  return updated;
}

/**
 * Saves the POST questionnaire after self-reflection.
 */
async function submitPostSelfAssessment(conversationId, answers) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (
    conversation.protocolVersion !== "3.0" ||
    conversation.status !== "active" ||
    conversation.currentPhase !== INTERVIEW_PHASES.POST_SELF_ASSESSMENT
  ) {
    throw new Error("Post self-assessment is not available");
  }

  if (!conversation.preSelfAssessment?.submittedAt) {
    throw new Error("Pre self-assessment is required");
  }

  if (!conversation.selfReflection?.submittedAt) {
    throw new Error("Self-reflection is required");
  }

  const questionnaireVersion = getSelfAssessmentVersion(conversation);

  if (
    (conversation.preSelfAssessment.questionnaireVersion ?? "1.0") !==
    questionnaireVersion
  ) {
    throw new Error("Self-assessment questionnaire version mismatch");
  }

  const validatedAnswers = validateSelfAssessmentAnswers(
    answers,
    questionnaireVersion,
  );

  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentPhase: INTERVIEW_PHASES.POST_SELF_ASSESSMENT,
      __v: conversation.__v,
    },
    {
      $set: {
        postSelfAssessment: {
          answers: validatedAnswers,
          questionnaireVersion,
          submittedAt: new Date(),
        },

        currentPhase: INTERVIEW_PHASES.POST_QUESTIONNAIRE,
      },

      $inc: {
        __v: 1,
      },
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
 * Creates a new human-to-AI therapeutic interview.
 */
async function startConversation(participantId, scenarioId) {
  if (!mongoose.isObjectIdOrHexString(participantId)) {
    throw new Error("Invalid participant ID");
  }

  if (!mongoose.isObjectIdOrHexString(scenarioId)) {
    throw new Error("Invalid scenario ID");
  }

  const participant = await Participant.findById(participantId);

  if (!participant) {
    throw new Error("Participant not found");
  }

  if (!participant.consentAt) {
    throw new Error("Participant consent is required");
  }

  // Retrieve only scenarios belonging to the new study.
  const scenario = await Scenario.findOne({
    _id: scenarioId,
    isActive: true,
    studyVersion: "2.0",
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

  // Initialize the interview start time.
  const startedAt = new Date();

  // Create a two-round human-to-AI conversation.
  const conversation = await Conversation.create({
    conversationType: "human_to_ai",
    protocolVersion: RESEARCH_PROTOCOL_VERSION,
    selfAssessmentVersion: SELF_ASSESSMENT_VERSION,

    participantId,
    scenarioId,
    scenarioVersion: scenario.version,

    currentRound: 1,
    currentPhase: INTERVIEW_PHASES.PRE_SELF_ASSESSMENT,

    rounds: [
      {
        roundNumber: 1,
        startedAt: null,
        status: "pending",
      },
      {
        roundNumber: 2,
        startedAt: null,
        status: "pending",
      },
    ],

    messages: [],
    startedAt,
    status: "active",
    analysisStatus: "pending",
    workflowStatus: "pending",
    isTest: process.env.RESEARCH_DATA_MODE !== "research",

    model: process.env.OPENAI_MODEL,
    promptVersion: PATIENT_PROMPT_VERSION,
    patientPromptVersion: PATIENT_PROMPT_VERSION,
  });

  return conversation;
}

/**
 * Retrieves a conversation by its ID.
 */
async function getConversationById(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  return await Conversation.findById(conversationId);
}

/**
 * Sends a therapist message to the simulated patient
 * and stores both messages.
 */
async function sendMessage(conversationId, message) {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("Message is required");
  }

  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  if (conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }
  const isTwoRoundProtocol =
    conversation.protocolVersion === RESEARCH_PROTOCOL_VERSION;

  // Allow messages only during active interview rounds.
  if (isTwoRoundProtocol) {
    const isFirstRound =
      conversation.currentPhase === INTERVIEW_PHASES.ROUND_1 &&
      conversation.currentRound === 1;

    const isSecondRound =
      conversation.currentPhase === INTERVIEW_PHASES.ROUND_2 &&
      conversation.currentRound === 2;

    const activeRound = conversation.rounds?.find(
      (round) => round.roundNumber === conversation.currentRound,
    );

    if ((!isFirstRound && !isSecondRound) || activeRound?.status !== "active") {
      throw new Error("Messages are not allowed in the current phase");
    }
  }

  // Load the private patient profile on the server.
  const scenario = await Scenario.findById(conversation.scenarioId).select(
    "+patientProfile",
  );

  if (!scenario) {
    throw new Error("Scenario not found");
  }

  if (!scenario.patientProfile?.trim()) {
    throw new Error("Patient profile is required");
  }

  // Preserve consistent research conditions.
  if (conversation.model !== process.env.OPENAI_MODEL) {
    throw new Error("Conversation model has changed");
  }

  if (conversation.scenarioVersion !== scenario.version) {
    throw new Error("Conversation scenario has changed");
  }

  if (conversation.patientPromptVersion !== PATIENT_PROMPT_VERSION) {
    throw new Error("Conversation prompt has changed");
  }

  // Prepare the conversation history.
  const history = conversation.messages.map((item) => ({
    role: item.role,
    content: item.content,
  }));

  const userMessage = {
    role: "user",
    content: message.trim(),
    sequence: conversation.messages.length + 1,

    ...(isTwoRoundProtocol && {
      round: conversation.currentRound,
    }),

    timestamp: new Date(),
  };

  // Generate a response from the simulated patient.
  const reply = await patientBotService.generateResponse(
    userMessage.content,
    history,
    scenario.patientProfile,
  );

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Invalid AI response");
  }

  const assistantMessage = {
    role: "assistant",
    content: reply.trim(),
    sequence: userMessage.sequence + 1,

    ...(isTwoRoundProtocol && {
      round: conversation.currentRound,
    }),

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
          $each: [userMessage, assistantMessage],
        },
      },
      $inc: {
        __v: 1,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedConversation) {
    throw new Error("Conversation changed. Please retry");
  }

  return {
    conversation: updatedConversation,
    reply: assistantMessage.content,
  };
}
/**
 * Completes the first interview round and moves
 * the therapist to the self-reflection phase.
 */
async function completeFirstRound(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  if (
    conversation.currentRound !== 1 ||
    conversation.currentPhase !== INTERVIEW_PHASES.ROUND_1
  ) {
    throw new Error("First round is not active");
  }

  const firstRound = conversation.rounds.find(
    (round) => round.roundNumber === 1,
  );

  if (!firstRound?.startedAt || firstRound.status !== "active") {
    throw new Error("Invalid first round");
  }

  const hasMessages = conversation.messages.some(
    (message) => message.round === 1 && message.role === "user",
  );

  if (!hasMessages) {
    throw new Error("First round has no messages");
  }

  const endedAt = new Date();

  const duration = Math.max(
    0,
    Math.floor((endedAt.getTime() - firstRound.startedAt.getTime()) / 1000),
  );

  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentRound: 1,
      currentPhase: INTERVIEW_PHASES.ROUND_1,
      __v: conversation.__v,
    },
    {
      $set: {
        "rounds.$[round].endedAt": endedAt,
        "rounds.$[round].duration": duration,
        "rounds.$[round].status": "completed",

        currentPhase: INTERVIEW_PHASES.GENERATING_FEEDBACK,
      },

      $inc: {
        __v: 1,
      },
    },
    {
      arrayFilters: [
        {
          "round.roundNumber": 1,
          "round.status": "active",
        },
      ],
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
 * Stores the therapist's self-reflection answers
 * before generating intermediate AI feedback.
 */
async function submitSelfReflection(conversationId, answers) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  if (conversation.currentPhase !== INTERVIEW_PHASES.SELF_REFLECTION) {
    throw new Error("Self-reflection is not available");
  }

  // Validate the reflection answers.
  const fields = ["strengths", "missingTopics", "plannedImprovements"];

  for (const field of fields) {
    if (
      typeof answers?.[field] !== "string" ||
      !answers[field].trim() ||
      answers[field].length > 2000
    ) {
      throw new Error("Invalid self-reflection answers");
    }
  }

  // Store the therapist's reflection.
  const selfReflection = {
    strengths: answers.strengths.trim(),
    missingTopics: answers.missingTopics.trim(),
    plannedImprovements: answers.plannedImprovements.trim(),
    submittedAt: new Date(),
  };

  // Save the reflection and advance to the feedback phase.
  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentRound: 2,
      currentPhase: INTERVIEW_PHASES.SELF_REFLECTION,
      __v: conversation.__v,
    },
    {
      $set: {
        selfReflection,
        currentPhase:
          conversation.protocolVersion === "3.0"
            ? INTERVIEW_PHASES.POST_SELF_ASSESSMENT
            : INTERVIEW_PHASES.POST_QUESTIONNAIRE,
      },
      $inc: {
        __v: 1,
      },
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
 * Generates and stores personalized intermediate feedback
 * after the therapist completes the self-reflection.
 */
async function generateIntermediateFeedback(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  // Return existing feedback instead of generating it again.
  if (
    conversation.currentPhase === INTERVIEW_PHASES.INTERMEDIATE_FEEDBACK &&
    conversation.intermediateFeedback
  ) {
    return conversation;
  }

  if (
    conversation.currentPhase !== INTERVIEW_PHASES.GENERATING_FEEDBACK ||
    conversation.currentRound !== 1
  ) {
    throw new Error("Feedback generation is not available");
  }

  // Generate feedback based on the first interview round.
  const feedback =
    await feedbackService.generateIntermediateFeedback(conversation);

  // Store the feedback and advance to the feedback display phase.
  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentRound: 1,
      currentPhase: INTERVIEW_PHASES.GENERATING_FEEDBACK,
      __v: conversation.__v,
    },
    {
      $set: {
        intermediateFeedback: feedback,
        currentPhase: INTERVIEW_PHASES.INTERMEDIATE_FEEDBACK,
      },
      $inc: {
        __v: 1,
      },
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
 * Starts the second interview round while preserving
 * the complete conversation history.
 */
async function startSecondRound(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  if (
    conversation.currentRound !== 1 ||
    conversation.currentPhase !== INTERVIEW_PHASES.INTERMEDIATE_FEEDBACK
  ) {
    throw new Error("Second round is not available");
  }

  if (!conversation.intermediateFeedback?.generatedAt) {
    throw new Error("Intermediate feedback is required");
  }

  const firstRound = conversation.rounds?.find(
    (round) => round.roundNumber === 1,
  );

  const secondRound = conversation.rounds?.find(
    (round) => round.roundNumber === 2,
  );

  if (firstRound?.status !== "completed" || secondRound?.status !== "pending") {
    throw new Error("Invalid interview rounds");
  }

  const startedAt = new Date();

  // Activate the second round without creating a new conversation.
  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentRound: 1,
      currentPhase: INTERVIEW_PHASES.INTERMEDIATE_FEEDBACK,
      __v: conversation.__v,
    },
    {
      $set: {
        currentRound: 2,
        currentPhase: INTERVIEW_PHASES.ROUND_2,

        "rounds.$[round].startedAt": startedAt,
        "rounds.$[round].status": "active",
      },
      $inc: {
        __v: 1,
      },
    },
    {
      arrayFilters: [
        {
          "round.roundNumber": 2,
          "round.status": "pending",
        },
      ],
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
 * Completes the second interview round and moves
 * the therapist to the post-questionnaire phase.
 */
async function completeSecondRound(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  if (
    conversation.currentRound !== 2 ||
    conversation.currentPhase !== INTERVIEW_PHASES.ROUND_2
  ) {
    throw new Error("Second round is not active");
  }

  const secondRound = conversation.rounds?.find(
    (round) => round.roundNumber === 2,
  );

  if (!secondRound?.startedAt || secondRound.status !== "active") {
    throw new Error("Invalid second round");
  }

  const hasMessages = conversation.messages.some(
    (message) => message.round === 2 && message.role === "user",
  );

  if (!hasMessages) {
    throw new Error("Second round has no messages");
  }

  const endedAt = new Date();

  const duration = Math.max(
    0,
    Math.floor((endedAt.getTime() - secondRound.startedAt.getTime()) / 1000),
  );

  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentRound: 2,
      currentPhase: INTERVIEW_PHASES.ROUND_2,
      __v: conversation.__v,
    },
    {
      $set: {
        "rounds.$[round].endedAt": endedAt,
        "rounds.$[round].duration": duration,
        "rounds.$[round].status": "completed",

        currentPhase: INTERVIEW_PHASES.SELF_REFLECTION,
      },
      $inc: {
        __v: 1,
      },
    },
    {
      arrayFilters: [
        {
          "round.roundNumber": 2,
          "round.status": "active",
        },
      ],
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
 * Allows the therapist to leave the research
 * at any active phase without restrictions.
 */
async function abandonConversation(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  // Allow repeated requests without changing saved data.
  if (conversation.status === "abandoned") {
    return conversation;
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  const endedAt = new Date();

  const duration = Math.max(
    0,
    Math.floor((endedAt.getTime() - conversation.startedAt.getTime()) / 1000),
  );

  // Preserve completed rounds and close any active round.
  const rounds = conversation.rounds.map((round) => {
    const roundData = round.toObject();

    if (round.status === "active") {
      return {
        ...roundData,
        status: "abandoned",
        endedAt,
        duration: round.startedAt
          ? Math.max(
              0,
              Math.floor(
                (endedAt.getTime() - round.startedAt.getTime()) / 1000,
              ),
            )
          : null,
      };
    }

    return roundData;
  });

  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      __v: conversation.__v,
    },
    {
      $set: {
        rounds,
        endedAt,
        duration,
        status: "abandoned",
        currentPhase: INTERVIEW_PHASES.ABANDONED,
      },
      $inc: {
        __v: 1,
      },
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
 * Completes a therapeutic interview.
 */
async function endConversation(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  if (conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  // Prevent premature completion of the two-round protocol.
  if (conversation.protocolVersion === RESEARCH_PROTOCOL_VERSION) {
    if (
      conversation.currentPhase !== INTERVIEW_PHASES.FINAL_FEEDBACK ||
      !conversation.finalFeedback?.generatedAt
    ) {
      throw new Error("Research process is not complete");
    }

    const bothRoundsCompleted = [1, 2].every((roundNumber) =>
      conversation.rounds?.some(
        (round) =>
          round.roundNumber === roundNumber && round.status === "completed",
      ),
    );

    if (!bothRoundsCompleted) {
      throw new Error("Both interview rounds must be completed");
    }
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
        ...(conversation.protocolVersion === RESEARCH_PROTOCOL_VERSION && {
          currentPhase: INTERVIEW_PHASES.COMPLETED,
        }),
        analysisStatus: "pending",
        workflowStatus: "pending",
      },
      $inc: {
        __v: 1,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!completedConversation) {
    throw new Error("Conversation changed. Please retry");
  }

  // The completed interview is ready for
  // the automatic research workflow.

  return completedConversation;
}

/**
 * Stores the UMUX questionnaire and advances
 * the research process to the final feedback phase.
 */ async function submitPostQuestionnaire(
  conversationId,
  answers,
  experience,
) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    throw new Error("Conversation not found");
  }

  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const conversation =
        await Conversation.findById(conversationId).session(session);

      if (!conversation || conversation.conversationType !== "human_to_ai") {
        throw new Error("Conversation not found");
      }

      if (conversation.status !== "active") {
        throw new Error("Conversation is not active");
      }

      if (!isTwoRoundResearchProtocol(conversation)) {
        throw new Error("Invalid research protocol");
      }

      if (conversation.currentPhase !== "post_questionnaire") {
        throw new Error("Questionnaire is not available");
      }

      const bothRoundsCompleted = [1, 2].every((roundNumber) =>
        conversation.rounds?.some(
          (round) =>
            round.roundNumber === roundNumber && round.status === "completed",
        ),
      );

      if (!bothRoundsCompleted) {
        throw new Error("Both interview rounds must be completed");
      }

      const questionnaire = await questionnaireService.saveUMUX(
        conversation,
        answers,
        experience,
        session,
      );

      const updatedConversation = await Conversation.findOneAndUpdate(
        {
          _id: conversation._id,
          status: "active",
          currentPhase: "post_questionnaire",
          __v: conversation.__v,
        },
        {
          $set: {
            currentPhase: "final_feedback",
          },
          $inc: {
            __v: 1,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        },
      );

      if (!updatedConversation) {
        throw new Error("Conversation changed. Please retry");
      }

      result = {
        conversation: updatedConversation,
        questionnaire,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

/**
 * Generates and stores final feedback
 * based on both interview rounds.
 */
async function generateFinalFeedback(conversationId) {
  const conversation = await getConversationById(conversationId);

  if (!conversation || conversation.conversationType !== "human_to_ai") {
    throw new Error("Conversation not found");
  }

  if (conversation.protocolVersion !== RESEARCH_PROTOCOL_VERSION) {
    throw new Error("Invalid research protocol");
  }

  if (conversation.status !== "active") {
    throw new Error("Conversation is not active");
  }

  if (conversation.currentPhase !== INTERVIEW_PHASES.FINAL_FEEDBACK) {
    throw new Error("Feedback generation is not available");
  }

  // Return existing feedback without generating it again.
  if (conversation.finalFeedback?.generatedAt) {
    return conversation;
  }

  const bothRoundsCompleted = [1, 2].every((roundNumber) =>
    conversation.rounds?.some(
      (round) =>
        round.roundNumber === roundNumber && round.status === "completed",
    ),
  );

  if (!bothRoundsCompleted) {
    throw new Error("Both interview rounds must be completed");
  }

  // Generate final feedback.
  const feedback = await feedbackService.generateFinalFeedback(conversation);

  // Store the generated feedback.
  const updatedConversation = await Conversation.findOneAndUpdate(
    {
      _id: conversation._id,
      status: "active",
      currentPhase: INTERVIEW_PHASES.FINAL_FEEDBACK,
      __v: conversation.__v,
    },
    {
      $set: {
        finalFeedback: feedback,
      },
      $inc: {
        __v: 1,
      },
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

module.exports = {
  startConversation,
  getConversationById,
  sendMessage,
  completeFirstRound,
  submitSelfReflection,
  generateIntermediateFeedback,
  startSecondRound,
  completeSecondRound,
  abandonConversation,
  endConversation,
  getMinimumDuration,
  submitPostQuestionnaire,
  generateFinalFeedback,
  startFirstRound,
  submitPreSelfAssessment,
  submitPostSelfAssessment,
};
