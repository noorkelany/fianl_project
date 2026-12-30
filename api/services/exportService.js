/**
 * Export Service
 *
 * Retrieves research data from the new study
 * and converts it into JSON and CSV formats.
 */

const mongoose = require("mongoose");
const Participant = require("../models/Participant");
const Conversation = require("../models/Conversation");
const BiasAnalysis = require("../models/BiasAnalysis");
const Scenario = require("../models/Scenario");
const Questionnaire = require("../models/Questionnaire");
/**
 * Retrieves data belonging to the new research study.
 *
 * @param {boolean} includeTestData - Include test conversations.
 * @returns {Promise<Object>} Research dataset.
 */
async function getResearchData(includeTestData = false) {
  // Include only conversations from the new study.
  const conversationFilter = {
    conversationType: {
      $in: ["human_to_ai", "ai_to_ai"],
    },
  };

  // Exclude test data by default.
  if (!includeTestData) {
    conversationFilter.isTest = false;
  }

  const conversations = await Conversation.find(conversationFilter)
    .sort({ createdAt: 1 })
    .lean();

  // Retrieve IDs associated with the exported conversations.
  const conversationIds = conversations.map((conversation) => conversation._id);

  const participantIds = conversations
    .filter(
      (conversation) =>
        conversation.conversationType === "human_to_ai" &&
        conversation.participantId,
    )
    .map((conversation) => conversation.participantId);

  const scenarioIds = conversations.map(
    (conversation) => conversation.scenarioId,
  );

  // Retrieve related participants, analyses, and scenarios.
  const [participants, analyses, scenarios, questionnaires] = await Promise.all(
    [
      Participant.find({
        _id: { $in: participantIds },
      }).lean(),

      BiasAnalysis.find({
        analysisType: "therapist_comparison",
        conversationId: { $in: conversationIds },
        aiConversationId: { $in: conversationIds },
      }).lean(),

      Scenario.find({
        _id: { $in: scenarioIds },
        studyVersion: "2.0",
      })
        .select("-patientProfile")
        .lean(),

      Questionnaire.find({
        conversationId: { $in: conversationIds },
        questionnaireType: "UEQ-S",
      }).lean(),
    ],
  );

  // Separate human conversations and AI simulations.
  const humanConversations = conversations.filter(
    (conversation) => conversation.conversationType === "human_to_ai",
  );

  const aiConversations = conversations.filter(
    (conversation) => conversation.conversationType === "ai_to_ai",
  );

  const testConversations = conversations.filter(
    (conversation) => conversation.isTest !== false,
  );

  const researchConversations = conversations.filter(
    (conversation) => conversation.isTest === false,
  );

  return {
    exportedAt: new Date().toISOString(),
    studyVersion: "2.0",
    includesTestData: includeTestData,

    statistics: {
      totalParticipants: participants.length,
      totalConversations: conversations.length,
      totalHumanConversations: humanConversations.length,
      totalAIConversations: aiConversations.length,
      totalTestConversations: testConversations.length,
      totalResearchConversations: researchConversations.length,
      totalAnalyses: analyses.length,
      totalScenarios: scenarios.length,
      totalQuestionnaires: questionnaires.length,
      completedHumanConversations: humanConversations.filter(
        (conversation) => conversation.status === "completed",
      ).length,

      completedAIConversations: aiConversations.filter(
        (conversation) => conversation.status === "completed",
      ).length,

      pendingReviews: analyses.filter(
        (analysis) => analysis.reviewStatus === "pending",
      ).length,
    },

    participants,
    conversations,
    analyses,
    scenarios,
    questionnaires,
  };
}

/**
 * Exports the research dataset as JSON.
 *
 * @param {boolean} includeTestData - Include test data.
 * @returns {Promise<string>} JSON content.
 */
async function exportJSON(includeTestData = false) {
  const data = await getResearchData(includeTestData);

  return JSON.stringify(data, null, 2);
}

function escapeCSV(value) {
  if (value === null || value === undefined) {
    return '""';
  }

  let text;

  // Convert MongoDB ObjectIds to plain strings.
  if (value instanceof mongoose.Types.ObjectId) {
    text = value.toString();
  } else if (value instanceof Date) {
    text = value.toISOString();
  } else if (typeof value === "object") {
    text = JSON.stringify(value);
  } else {
    text = String(value);
  }

  // Prevent spreadsheet formula injection.
  if (typeof value !== "number" && /^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}
const SELF_ASSESSMENT_VERSIONS = ["1.0", "2.0"];

const SELF_ASSESSMENT_KEYS = {
  "1.0": Array.from({ length: 7 }, (_, index) => `q${index + 1}`),

  "2.0": Array.from({ length: 10 }, (_, index) => `q${index + 1}`),
};

function getAssessmentVersion(assessment) {
  return assessment ? (assessment.questionnaireVersion ?? "1.0") : null;
}

function getAssessmentValues(assessment, version) {
  const keys = SELF_ASSESSMENT_KEYS[version];

  return keys.map((key) => {
    if (getAssessmentVersion(assessment) !== version) {
      return null;
    }

    const value = assessment?.answers?.[key];

    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
  });
}

function getAssessmentAverage(assessment) {
  const version = getAssessmentVersion(assessment);

  if (!assessment?.submittedAt || !SELF_ASSESSMENT_VERSIONS.includes(version)) {
    return null;
  }

  const values = getAssessmentValues(assessment, version);

  if (
    values.includes(null) ||
    Object.keys(assessment.answers ?? {}).length !== values.length
  ) {
    return null;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Exports conversation-based research data as CSV.
 *
 * Each row represents one conversation.
 * Comparative findings are included only in human rows
 * to prevent duplicate analysis results.
 *
 * @param {boolean} includeTestData - Include test data.
 * @returns {Promise<string>} CSV content.
 */
async function exportCSV(includeTestData = false) {
  const data = await getResearchData(includeTestData);

  // Create lookup maps for related documents.
  const participantsMap = new Map(
    data.participants.map((participant) => [
      String(participant._id),
      participant,
    ]),
  );

  const scenariosMap = new Map(
    data.scenarios.map((scenario) => [String(scenario._id), scenario]),
  );

  const analysesMap = new Map(
    data.analyses.map((analysis) => [
      String(analysis.conversationId),
      analysis,
    ]),
  );

  const aiAnalysesMap = new Map(
    data.analyses.map((analysis) => [
      String(analysis.aiConversationId),
      analysis,
    ]),
  );

  const simulationsMap = new Map(
    data.conversations
      .filter(
        (conversation) =>
          conversation.conversationType === "ai_to_ai" &&
          conversation.sourceConversationId,
      )
      .map((conversation) => [
        String(conversation.sourceConversationId),
        conversation,
      ]),
  );
  const questionnairesMap = new Map(
    data.questionnaires.map((item) => [String(item.conversationId), item]),
  );
  const headers = [
    "Conversation ID",
    "Conversation Type",
    "Is Test Data",
    "Source Human Conversation ID",
    "Linked AI Conversation ID",
    "Participant Code",
    "Participant Type",
    "Study Year",
    "Age Range",
    "Gender",
    "Profession",
    "Years of Experience",
    "Education",
    "Consent At",
    "Scenario ID",
    "Scenario Title",
    "Scenario Description",
    "Scenario Instructions",
    "Scenario Version",
    "Conversation Status",
    "Workflow Status",
    "Started At",
    "Ended At",
    "Duration Seconds",
    "Target Turns",
    "Message Count",
    "Therapist Message Count",
    "Patient Message Count",
    "Conversation Model",
    "Conversation Prompt Version",
    "Patient Prompt Version",
    "Therapist Prompt Version",
    "Messages",
    "Analysis Available",
    "Analysis ID",
    "Analysis Type",
    "Human Potential Bias Count",
    "AI Potential Bias Count",
    "Potential Lin Fallacy Count",
    "Human Therapist Biases",
    "AI Therapist Biases",
    "Lin Findings",
    "Human Therapist Emphasis",
    "AI Therapist Emphasis",
    "Similarities",
    "Differences",
    "Topic Origins",
    "Analysis Limitations",
    "Analysis Summary",
    "Analysis Model",
    "Analysis Prompt Version",
    "Review Status",
    "Analysis Created At",
    "Research Protocol Version",
    "Current Phase",

    "Round 1 Status",
    "Round 1 Started At",
    "Round 1 Ended At",
    "Round 1 Duration Seconds",
    "Round 1 Message Count",

    "Round 2 Status",
    "Round 2 Started At",
    "Round 2 Ended At",
    "Round 2 Duration Seconds",
    "Round 2 Message Count",

    "Intermediate Feedback",
    "Final Feedback",

    "Reflection Strengths",
    "Reflection Missing Topics",
    "Reflection Planned Improvements",
    "Reflection Submitted At",

    "Questionnaire Version",

    "UEQ-S Q1",
    "UEQ-S Q2",
    "UEQ-S Q3",
    "UEQ-S Q4",
    "UEQ-S Q5",
    "UEQ-S Q6",
    "UEQ-S Q7",
    "UEQ-S Q8",

    "UEQ-S Pragmatic Quality",
    "UEQ-S Hedonic Quality",
    "UEQ-S Overall Score",

    "Questionnaire Submitted At",
    "Self Assessment Version",
    "PRE Assessment Version",
    "PRE Submitted At",
    "POST Assessment Version",
    "POST Submitted At",
    "Valid Assessment Pair",

    ...SELF_ASSESSMENT_VERSIONS.flatMap((version) => {
      const keys = SELF_ASSESSMENT_KEYS[version];

      return [
        ...keys.map((key) => `PRE V${version} ${key.toUpperCase()}`),

        `PRE V${version} Average`,

        ...keys.map((key) => `POST V${version} ${key.toUpperCase()}`),

        `POST V${version} Average`,

        ...keys.map((key) => `Change V${version} ${key.toUpperCase()}`),

        `V${version} Average Change`,
      ];
    }),
  ];

  const rows = data.conversations.map((conversation) => {
    const conversationId = String(conversation._id);

    const isHuman = conversation.conversationType === "human_to_ai";

    const preAssessment = isHuman ? conversation.preSelfAssessment : null;

    const postAssessment = isHuman ? conversation.postSelfAssessment : null;

    const preVersion = getAssessmentVersion(preAssessment);
    const postVersion = getAssessmentVersion(postAssessment);

    const assessmentVersion = isHuman
      ? (conversation.selfAssessmentVersion ?? preVersion ?? postVersion)
      : null;

    const preAverage = getAssessmentAverage(preAssessment);
    const postAverage = getAssessmentAverage(postAssessment);

    const validPair =
      isHuman &&
      conversation.protocolVersion === "3.0" &&
      conversation.status === "completed" &&
      preVersion === postVersion &&
      preVersion === assessmentVersion &&
      preAverage !== null &&
      postAverage !== null;

    const participant = participantsMap.get(String(conversation.participantId));

    const scenario = scenariosMap.get(String(conversation.scenarioId));

    // Find the analysis associated with either conversation.
    const linkedAnalysis = isHuman
      ? analysesMap.get(conversationId)
      : aiAnalysesMap.get(conversationId);

    // Include full analysis findings only in the human row.
    const analysis = isHuman ? linkedAnalysis : null;

    const linkedSimulation = simulationsMap.get(conversationId);

    const sourceHumanConversationId = isHuman
      ? conversationId
      : linkedAnalysis?.conversationId || conversation.sourceConversationId;

    const linkedAIConversationId = isHuman
      ? linkedAnalysis?.aiConversationId || linkedSimulation?._id
      : conversationId;

    const messages = conversation.messages || [];
    const questionnaire = isHuman
      ? questionnairesMap.get(conversationId)
      : null;

    const round1 = conversation.rounds?.find(
      (round) => round.roundNumber === 1,
    );

    const round2 = conversation.rounds?.find(
      (round) => round.roundNumber === 2,
    );

    const therapistMessageCount = messages.filter(
      (message) => message.role === "user",
    ).length;

    const patientMessageCount = messages.filter(
      (message) => message.role === "assistant",
    ).length;

    const therapistBiasCount = analysis?.therapistBiases?.filter(
      (finding) => finding.assessment === "potential_bias",
    ).length;

    const aiBiasCount = analysis?.aiBiases?.filter(
      (finding) => finding.assessment === "potential_bias",
    ).length;

    const linFallacyCount = analysis?.linFindings?.filter(
      (finding) => finding.assessment === "potential_fallacy",
    ).length;

    return [
      conversationId,
      conversation.conversationType,
      conversation.isTest !== false,
      sourceHumanConversationId,
      linkedAIConversationId,
      participant?.participantCode,
      participant?.participantType,
      participant?.studyYear,
      participant?.ageRange,
      participant?.gender,
      participant?.profession,
      participant?.yearsOfExperience,
      participant?.education,
      participant?.consentAt,
      String(conversation.scenarioId),
      scenario?.title,
      scenario?.description,
      scenario?.instructions,
      conversation.scenarioVersion,
      conversation.status,
      conversation.workflowStatus,
      conversation.startedAt,
      conversation.endedAt,
      conversation.duration,
      conversation.targetTurns,
      messages.length,
      therapistMessageCount,
      patientMessageCount,
      conversation.model,
      conversation.promptVersion,
      conversation.patientPromptVersion,
      conversation.therapistPromptVersion,
      messages,
      Boolean(linkedAnalysis),
      linkedAnalysis?._id,
      linkedAnalysis?.analysisType,
      therapistBiasCount,
      aiBiasCount,
      linFallacyCount,
      analysis?.therapistBiases,
      analysis?.aiBiases,
      analysis?.linFindings,
      analysis?.comparison?.therapistEmphasis,
      analysis?.comparison?.aiEmphasis,
      analysis?.comparison?.similarities,
      analysis?.comparison?.differences,
      analysis?.comparison?.topicOrigins,
      analysis?.comparison?.limitations,
      analysis?.summary,
      analysis?.analysisModel,
      analysis?.analysisPromptVersion,
      analysis?.reviewStatus,
      analysis?.createdAt,
      conversation.protocolVersion,
      conversation.currentPhase,

      round1?.status,
      round1?.startedAt,
      round1?.endedAt,
      round1?.duration,
      round1 ? messages.filter((message) => message.round === 1).length : null,

      round2?.status,
      round2?.startedAt,
      round2?.endedAt,
      round2?.duration,
      round2 ? messages.filter((message) => message.round === 2).length : null,

      conversation.intermediateFeedback,
      conversation.finalFeedback,

      conversation.selfReflection?.strengths,
      conversation.selfReflection?.missingTopics,
      conversation.selfReflection?.plannedImprovements,
      conversation.selfReflection?.submittedAt,

      questionnaire?.questionnaireVersion,

      questionnaire?.answers?.q1,
      questionnaire?.answers?.q2,
      questionnaire?.answers?.q3,
      questionnaire?.answers?.q4,
      questionnaire?.answers?.q5,
      questionnaire?.answers?.q6,
      questionnaire?.answers?.q7,
      questionnaire?.answers?.q8,

      questionnaire?.scores?.pragmaticQuality,
      questionnaire?.scores?.hedonicQuality,
      questionnaire?.scores?.overallScore,

      questionnaire?.submittedAt,

      assessmentVersion,

      preVersion,
      preAssessment?.submittedAt,

      postVersion,
      postAssessment?.submittedAt,

      isHuman ? validPair : null,
      ...SELF_ASSESSMENT_VERSIONS.flatMap((version) => {
        const keys = SELF_ASSESSMENT_KEYS[version];

        const preValues = getAssessmentValues(preAssessment, version);

        const postValues = getAssessmentValues(postAssessment, version);

        const validVersionPair = validPair && assessmentVersion === version;

        return [
          ...preValues,

          preVersion === version && preAverage !== null
            ? Number(preAverage.toFixed(2))
            : null,

          ...postValues,

          postVersion === version && postAverage !== null
            ? Number(postAverage.toFixed(2))
            : null,

          ...keys.map((key, index) =>
            validVersionPair ? postValues[index] - preValues[index] : null,
          ),

          validVersionPair
            ? Number((postAverage - preAverage).toFixed(2))
            : null,
        ];
      }),
    ];
  });

  const csvContent = [
    headers.map(escapeCSV).join(","),

    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\r\n");

  // UTF-8 BOM for Hebrew compatibility in Excel.
  return "\uFEFF" + csvContent;
}

module.exports = {
  getResearchData,
  exportJSON,
  exportCSV,
};
