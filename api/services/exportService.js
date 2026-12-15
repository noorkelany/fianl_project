/**
 * Export Service
 *
 * Retrieves research data and converts it
 * into JSON and CSV formats.
 */

const Participant = require("../models/Participant");
const Conversation = require("../models/Conversation");
const BiasAnalysis = require("../models/BiasAnalysis");
const Scenario = require("../models/Scenario");

/**
 * Retrieves all research data.
 *
 * @returns {Promise<Object>} Research dataset.
 */
async function getResearchData() {
  const [participants, conversations, analyses, scenarios] = await Promise.all([
    Participant.find().lean(),
    Conversation.find().lean(),
    BiasAnalysis.find().lean(),
    Scenario.find().lean(),
  ]);

  return {
    exportedAt: new Date().toISOString(),

    statistics: {
      totalParticipants: participants.length,
      totalConversations: conversations.length,
      totalAnalyses: analyses.length,
      totalScenarios: scenarios.length,
    },

    participants,
    conversations,
    analyses,
    scenarios,
  };
}

/**
 * Exports the complete research dataset as JSON.
 *
 * @returns {Promise<string>} JSON content.
 */
async function exportJSON() {
  const data = await getResearchData();

  return JSON.stringify(data, null, 2);
}

/**
 * Escapes CSV values and prevents spreadsheet
 * formula injection.
 *
 * @param {*} value - Value to convert.
 * @returns {string} Escaped CSV value.
 */
function escapeCSV(value) {
  if (value === null || value === undefined) {
    return '""';
  }

  let text;

  if (value instanceof Date) {
    text = value.toISOString();
  } else if (typeof value === "object") {
    text = JSON.stringify(value);
  } else {
    text = String(value);
  }

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Exports conversation-based research data as CSV.
 *
 * Each row represents one conversation.
 *
 * @returns {Promise<string>} CSV content.
 */
async function exportCSV() {
  const data = await getResearchData();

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

  const headers = [
    "Conversation ID",
    "Participant Code",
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
    "Started At",
    "Ended At",
    "Duration Seconds",
    "Message Count",
    "Conversation Model",
    "Conversation Prompt Version",
    "Messages",
    "Analysis Available",
    "Therapist Potential Bias Count",
    "AI Potential Bias Count",
    "Potential Lin Fallacy Count",
    "Therapist Biases",
    "AI Biases",
    "Lin Findings",
    "Therapist Emphasis",
    "AI Emphasis",
    "Similarities",
    "Differences",
    "Topic Origins",
    "Analysis Summary",
    "Analysis Model",
    "Analysis Prompt Version",
    "Review Status",
    "Analysis Created At",
  ];

  const rows = data.conversations.map((conversation) => {
    const participant = participantsMap.get(String(conversation.participantId));

    const scenario = scenariosMap.get(String(conversation.scenarioId));

    const analysis = analysesMap.get(String(conversation._id));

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
      String(conversation._id),
      participant?.participantCode,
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
      scenario?.version,
      conversation.status,
      conversation.startedAt,
      conversation.endedAt,
      conversation.duration,
      conversation.messages?.length || 0,
      conversation.model,
      conversation.promptVersion,
      conversation.messages,
      Boolean(analysis),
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
      analysis?.summary,
      analysis?.analysisModel,
      analysis?.analysisPromptVersion,
      analysis?.reviewStatus,
      analysis?.createdAt,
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
