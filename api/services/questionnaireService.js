/**
 * Questionnaire Service
 *
 * Validates UMUX responses, calculates usability
 * scores, and stores research questionnaires.
 */

const Questionnaire = require("../models/Questionnaire");

/**
 * Validates the four UMUX answers.
 */
function validateUMUXAnswers(answers) {
  if (!answers || typeof answers !== "object") {
    throw new Error("Invalid questionnaire answers");
  }

  const { q1, q2, q3, q4 } = answers;

  const values = [q1, q2, q3, q4];

  if (
    !values.every(
      (value) => Number.isInteger(value) && value >= 1 && value <= 7,
    )
  ) {
    throw new Error("Invalid questionnaire answers");
  }

  return { q1, q2, q3, q4 };
}

/**
 * Calculates the UMUX score on a scale of 0–100.
 * Questions 2 and 4 are reverse-scored.
 */
function calculateUMUXScore(answers) {
  const { q1, q2, q3, q4 } = validateUMUXAnswers(answers);

  return ((q1 - 1 + (7 - q2) + (q3 - 1) + (7 - q4)) / 24) * 100;
}

/**
 * Validates additional user experience answers.
 */
function validateExperienceAnswers(experience) {
  if (!experience || typeof experience !== "object") {
    throw new Error("Invalid experience answers");
  }

  const { feedbackUsefulness, patientRealism, suggestions = "" } = experience;

  const ratings = [feedbackUsefulness, patientRealism];

  if (
    !ratings.every(
      (value) => Number.isInteger(value) && value >= 1 && value <= 7,
    )
  ) {
    throw new Error("Invalid experience answers");
  }

  if (typeof suggestions !== "string" || suggestions.length > 2000) {
    throw new Error("Invalid experience answers");
  }

  return {
    feedbackUsefulness,
    patientRealism,
    suggestions: suggestions.trim(),
  };
}

/**
 * Stores the UMUX questionnaire.
 *
 * Must be called for an authorized conversation.
 */
async function saveUMUX(conversation, answers, experience, session) {
  if (
    !["2.0", "3.0"].includes(conversation.protocolVersion) ||
    conversation.status !== "active" ||
    conversation.currentPhase !== "post_questionnaire"
  ) {
    throw new Error("Questionnaire is not available");
  }

  const validatedAnswers = validateUMUXAnswers(answers);
  const validatedExperience = validateExperienceAnswers(experience);
  const score = calculateUMUXScore(validatedAnswers);

  const questionnaire = await Questionnaire.findOneAndUpdate(
    {
      conversationId: conversation._id,
      questionnaireType: "UMUX",
    },
    {
      $setOnInsert: {
        participantId: conversation.participantId,
        conversationId: conversation._id,
        questionnaireType: "UMUX",
        questionnaireVersion: "1.0",
        answers: validatedAnswers,
        experience: validatedExperience,
        score,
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
  validateUMUXAnswers,
  calculateUMUXScore,
  saveUMUX,
};
