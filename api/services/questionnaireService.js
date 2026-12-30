/**
 * Questionnaire Service
 *
 * Validates UEQ-S responses, calculates user
 * experience scores, and stores the questionnaire.
 */

const Questionnaire = require("../models/Questionnaire");

/**
 * Defines the eight UEQ-S questionnaire items.
 */
const UEQS_KEYS = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"];

/**
 * Validates all eight UEQ-S answers.
 */
function validateUEQSAnswers(answers) {
  if (
    !answers ||
    typeof answers !== "object" ||
    Array.isArray(answers) ||
    Object.keys(answers).length !== UEQS_KEYS.length
  ) {
    throw new Error("Invalid questionnaire answers");
  }

  const validatedAnswers = {};

  for (const key of UEQS_KEYS) {
    const value = answers[key];

    if (
      !Object.hasOwn(answers, key) ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > 7
    ) {
      throw new Error("Invalid questionnaire answers");
    }

    validatedAnswers[key] = value;
  }

  return validatedAnswers;
}

/**
 * Calculates the arithmetic mean.
 */
function calculateMean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Calculates UEQ-S scores according to
 * Schrepp et al. (2017).
 *
 * Raw answers: 1 to 7.
 * Converted scores: -3 to +3.
 *
 * Items 1-4: Pragmatic Quality.
 * Items 5-8: Hedonic Quality.
 * Items 1-8: Overall User Experience.
 */
function calculateUEQSScores(answers) {
  const validatedAnswers = validateUEQSAnswers(answers);

  // Convert answers from 1–7 to -3–+3.
  const convertedAnswers = UEQS_KEYS.map((key) => validatedAnswers[key] - 4);

  // Calculate Pragmatic Quality.
  const pragmaticQuality = calculateMean(convertedAnswers.slice(0, 4));

  // Calculate Hedonic Quality.
  const hedonicQuality = calculateMean(convertedAnswers.slice(4, 8));

  // Calculate Overall User Experience.
  const overallScore = calculateMean(convertedAnswers);

  return {
    pragmaticQuality,
    hedonicQuality,
    overallScore,
  };
}

/**
 * Stores the UEQ-S questionnaire.
 *
 * Must be called for an authorized conversation.
 */
async function saveUEQS(conversation, answers, session) {
  if (
    !["2.0", "3.0"].includes(conversation.protocolVersion) ||
    conversation.status !== "active" ||
    conversation.currentPhase !== "post_questionnaire"
  ) {
    throw new Error("Questionnaire is not available");
  }

  // Validate questionnaire answers.
  const validatedAnswers = validateUEQSAnswers(answers);

  // Calculate the three UEQ-S scores.
  const scores = calculateUEQSScores(validatedAnswers);

  // Store the questionnaire and prevent duplicates.
  const questionnaire = await Questionnaire.findOneAndUpdate(
    {
      conversationId: conversation._id,
      questionnaireType: "UEQ-S",
    },
    {
      $setOnInsert: {
        participantId: conversation.participantId,
        conversationId: conversation._id,
        questionnaireType: "UEQ-S",
        questionnaireVersion: "1.0",
        answers: validatedAnswers,
        scores,
        submittedAt: new Date(),
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      session,
    },
  );

  return questionnaire;
}

module.exports = {
  validateUEQSAnswers,
  calculateUEQSScores,
  saveUEQS,
};
