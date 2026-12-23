/**
 * Feedback Service
 *
 * Generates personalized intermediate feedback
 * for human therapists.
 */

const llmService = require("./llmService");
const feedbackPrompt = require("../prompts/feedbackPrompt");

const FEEDBACK_PROMPT_VERSION = "2.0";
const finalFeedbackPrompt = require("../prompts/finalFeedbackPrompt");

const FINAL_FEEDBACK_PROMPT_VERSION = "1.0";
/**
 * Parses the AI-generated JSON response.
 */
function parseFeedback(response) {
  if (typeof response !== "string" || !response.trim()) {
    throw new Error("Invalid feedback response");
  }

  const cleanedResponse = response
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleanedResponse);
}

/**
 * Validates the generated feedback structure.
 */
function validateFeedback(feedback) {
  if (!feedback || typeof feedback !== "object") {
    throw new Error("Invalid feedback structure");
  }

  const arrayFields = ["strengths", "improvements", "suggestedQuestions"];

  for (const field of arrayFields) {
    if (
      !Array.isArray(feedback[field]) ||
      feedback[field].length > 3 ||
      !feedback[field].every(
        (item) =>
          typeof item === "string" &&
          item.trim().length > 0 &&
          item.length <= 2000,
      )
    ) {
      throw new Error(`Invalid feedback field: ${field}`);
    }
  }

  if (
    typeof feedback.summary !== "string" ||
    !feedback.summary.trim() ||
    feedback.summary.length > 3000
  ) {
    throw new Error("Invalid feedback summary");
  }
}

/**
 * Generates personalized feedback based
 * exclusively on the first interview round.
 */
async function generateIntermediateFeedback(conversation) {
  if (!conversation) {
    throw new Error("Conversation is required");
  }

  if (!process.env.OPENAI_MODEL) {
    throw new Error("OPENAI_MODEL is not defined");
  }

  // Extract only the first-round interview messages.
  const firstRoundMessages = conversation.messages
    .filter((message) => message.round === 1)
    .map((message) => ({
      speaker:
        message.role === "user" ? "Human therapist" : "Simulated patient",
      content: message.content,
      sequence: message.sequence,
    }));

  if (
    !firstRoundMessages.some((message) => message.speaker === "Human therapist")
  ) {
    throw new Error("First round has no messages");
  }

  // Prepare the feedback input without exposing
  // the private patient profile.
  const feedbackInput = {
    interview: firstRoundMessages,
  };

  const input = [
    {
      role: "user",
      content: JSON.stringify(feedbackInput),
    },
  ];

  // Generate personalized feedback.
  const response = await llmService.generateResponse(input, feedbackPrompt);

  const feedback = parseFeedback(response);

  validateFeedback(feedback);

  return {
    strengths: feedback.strengths.map((item) => item.trim()),

    improvements: feedback.improvements.map((item) => item.trim()),

    suggestedQuestions: feedback.suggestedQuestions.map((item) => item.trim()),

    summary: feedback.summary.trim(),

    model: process.env.OPENAI_MODEL,
    promptVersion: FEEDBACK_PROMPT_VERSION,
    generatedAt: new Date(),
  };
}

/**
 * Generates final feedback by comparing
 * both therapeutic interview rounds.
 */
async function generateFinalFeedback(conversation) {
  if (!conversation) {
    throw new Error("Conversation is required");
  }

  if (!process.env.OPENAI_MODEL) {
    throw new Error("OPENAI_MODEL is not defined");
  }

  if (!conversation.intermediateFeedback?.generatedAt) {
    throw new Error("Intermediate feedback is required");
  }

  function getRoundMessages(round) {
    return conversation.messages
      .filter((message) => message.round === round)
      .map((message) => ({
        speaker:
          message.role === "user" ? "Human therapist" : "Simulated patient",
        content: message.content,
        sequence: message.sequence,
      }));
  }

  const firstRound = getRoundMessages(1);
  const secondRound = getRoundMessages(2);

  if (!firstRound.some((message) => message.speaker === "Human therapist")) {
    throw new Error("First round has no messages");
  }

  if (!secondRound.some((message) => message.speaker === "Human therapist")) {
    throw new Error("Second round has no messages");
  }

  const feedbackInput = {
    firstRound,

    intermediateFeedback: {
      strengths: conversation.intermediateFeedback.strengths,
      improvements: conversation.intermediateFeedback.improvements,
      suggestedQuestions: conversation.intermediateFeedback.suggestedQuestions,
      summary: conversation.intermediateFeedback.summary,
    },

    secondRound,
  };

  const input = [
    {
      role: "user",
      content: JSON.stringify(feedbackInput),
    },
  ];

  const response = await llmService.generateResponse(
    input,
    finalFeedbackPrompt,
  );

  const feedback = parseFeedback(response);

  validateFeedback(feedback);

  return {
    strengths: feedback.strengths.map((item) => item.trim()),
    improvements: feedback.improvements.map((item) => item.trim()),
    suggestedQuestions: feedback.suggestedQuestions.map((item) => item.trim()),
    summary: feedback.summary.trim(),
    model: process.env.OPENAI_MODEL,
    promptVersion: FINAL_FEEDBACK_PROMPT_VERSION,
    generatedAt: new Date(),
  };
}

module.exports = {
  generateIntermediateFeedback,
  generateFinalFeedback,
};
