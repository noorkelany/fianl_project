/**
 * Admin Service
 *
 * Handles administrator authentication,
 * password verification, JWT generation,
 * and login activity tracking.
 */

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Participant = require("../models/Participant");
const Conversation = require("../models/Conversation");
const BiasAnalysis = require("../models/BiasAnalysis");
const researchWorkflowService = require("./researchWorkflowService");
const Questionnaire = require("../models/Questionnaire");
const mongoose = require("mongoose");

/**
 * Authenticates an administrator and generates an access token.
 *
 * @param {string} username - Administrator username.
 * @param {string} password - Administrator password.
 * @returns {Promise<Object>} Authentication result.
 */
async function loginAdmin(username, password) {
  // Validate login credentials.
  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error("Invalid credentials");
  }

  // Find the administrator and include the password hash.
  const admin = await Admin.findOne({
    username: username.trim().toLowerCase(),
  }).select("+passwordHash");

  // Verify that the administrator exists and is active.
  if (!admin || !admin.isActive || admin.role !== "admin") {
    throw new Error("Invalid credentials");
  }

  // Verify the provided password.
  const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);

  if (!isPasswordValid) {
    throw new Error("Invalid credentials");
  }

  // Validate JWT configuration.
  if (!process.env.JWT_SECRET || !process.env.JWT_EXPIRES_IN) {
    throw new Error("JWT configuration is missing");
  }

  // Generate a signed access token.
  const token = jwt.sign(
    {
      role: admin.role,
    },
    process.env.JWT_SECRET,
    {
      subject: admin._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN,
      algorithm: "HS256",
      issuer: "therapy-support-api",
      audience: "therapy-support-admin",
    },
  );

  // Update the last successful login time.
  admin.lastLoginAt = new Date();
  await admin.save();

  // Return authentication data without sensitive information.
  return {
    token,
    admin: {
      id: admin._id.toString(),
      username: admin.username,
      role: admin.role,
      lastLoginAt: admin.lastLoginAt,
    },
  };
}

/**
 * Retrieves participants associated with the new study.
 *
 * @returns {Promise<Array>} List of research participants.
 */
async function getParticipants() {
  // Retrieve participant IDs from human research conversations.
  const participantIds = await Conversation.distinct("participantId", {
    conversationType: "human_to_ai",
    participantId: { $ne: null },
  });

  // Retrieve participants associated with the new study.
  const participants = await Participant.find({
    _id: { $in: participantIds },
  })
    .sort({ createdAt: -1 })
    .lean();

  return participants;
}
/**
 * Retrieves a research participant by ID.
 *
 * @param {string} participantId - Participant ID.
 * @returns {Promise<Object|null>} Participant details.
 */
async function getParticipantById(participantId) {
  // Validate the participant ID.
  if (!mongoose.isObjectIdOrHexString(participantId)) {
    return null;
  }

  // Retrieve the participant from the database.
  const participant = await Participant.findById(participantId).lean();

  return participant;
}

/**
 * Retrieves conversations belonging to the new study.
 */
async function getConversations() {
  const conversations = await Conversation.find({
    conversationType: {
      $in: ["human_to_ai", "ai_to_ai"],
    },
  })
    .select("-messages")
    .populate("participantId", "participantCode profession participantType")
    .populate("scenarioId", "title version")
    .sort({ createdAt: -1 })
    .lean();

  return conversations;
}
/**
 * Retrieves a complete research conversation
 * including questionnaire results.
 */
async function getConversationById(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  const conversation = await Conversation.findById(conversationId)
    .populate("participantId")
    .populate("scenarioId")
    .lean();

  if (!conversation) {
    return null;
  }

  const questionnaire =
    conversation.conversationType === "human_to_ai"
      ? await Questionnaire.findOne({
          conversationId: conversation._id,
          questionnaireType: "UMUX",
        }).lean()
      : null;

  return {
    ...conversation,
    questionnaire,
  };
}
/**
 * Retrieves comparative bias analyses.
 */
async function getAnalyses() {
  const analyses = await BiasAnalysis.find({
    analysisType: "therapist_comparison",
  })
    .select(
      "analysisType conversationId aiConversationId summary analysisModel analysisPromptVersion reviewStatus createdAt updatedAt",
    )
    .populate("conversationId", "participantId scenarioId status")
    .sort({ createdAt: -1 })
    .lean();

  return analyses;
}
/**
 * Retrieves a complete bias analysis by conversation ID.
 *
 * @param {string} conversationId - Conversation ID.
 * @returns {Promise<Object|null>} Bias analysis details.
 */
async function getAnalysisByConversationId(conversationId) {
  if (!mongoose.isObjectIdOrHexString(conversationId)) {
    return null;
  }

  const analysis = await BiasAnalysis.findOne({
    conversationId,
  }).lean();

  return analysis;
}
/**
 * Retrieves statistics for the new research study.
 *
 * Separates human conversations, AI simulations,
 * comparative analyses, and test data.
 *
 * @returns {Promise<Object>} Research statistics.
 */
async function getStatistics() {
  // Define research conversation filters.
  const conversationFilter = {
    conversationType: {
      $in: ["human_to_ai", "ai_to_ai"],
    },
  };

  const humanFilter = {
    conversationType: "human_to_ai",
  };

  const aiFilter = {
    conversationType: "ai_to_ai",
  };

  const analysisFilter = {
    analysisType: "therapist_comparison",
  };

  // Retrieve research statistics.
  const [
    participants,
    totalConversations,
    humanConversations,
    aiConversations,
    activeConversations,
    completedConversations,
    abandonedConversations,
    completedHumanConversations,
    completedAIConversations,
    testConversations,
    researchConversations,
    totalAnalyses,
    pendingReviews,
    reviewedAnalyses,
    needsRevisionAnalyses,
  ] = await Promise.all([
    getParticipants(),

    Conversation.countDocuments(conversationFilter),

    Conversation.countDocuments(humanFilter),

    Conversation.countDocuments(aiFilter),

    Conversation.countDocuments({
      ...conversationFilter,
      status: "active",
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      status: "completed",
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      status: "abandoned",
    }),

    Conversation.countDocuments({
      ...humanFilter,
      status: "completed",
    }),

    Conversation.countDocuments({
      ...aiFilter,
      status: "completed",
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      isTest: { $ne: false },
    }),

    Conversation.countDocuments({
      ...conversationFilter,
      isTest: false,
    }),

    BiasAnalysis.countDocuments(analysisFilter),

    BiasAnalysis.countDocuments({
      ...analysisFilter,
      reviewStatus: "pending",
    }),

    BiasAnalysis.countDocuments({
      ...analysisFilter,
      reviewStatus: "reviewed",
    }),

    BiasAnalysis.countDocuments({
      ...analysisFilter,
      reviewStatus: "needs_revision",
    }),
  ]);

  // Return structured research statistics.
  return {
    participants: {
      total: participants.length,
    },

    conversations: {
      total: totalConversations,
      human: humanConversations,
      ai: aiConversations,
      active: activeConversations,
      completed: completedConversations,
      abandoned: abandonedConversations,
      completedHuman: completedHumanConversations,
      completedAI: completedAIConversations,
      test: testConversations,
      research: researchConversations,
    },

    analyses: {
      total: totalAnalyses,
      pendingReviews,
      reviewed: reviewedAnalyses,
      needsRevision: needsRevisionAnalyses,
    },
  };
}

/**
 * Retrieves the current research workflow progress.
 */
async function getWorkflowStatus(conversationId) {
  return await researchWorkflowService.getWorkflowStatus(conversationId);
}

/**
 * Executes the next step of the research workflow.
 */
async function advanceWorkflow(conversationId) {
  return await researchWorkflowService.advanceWorkflow(conversationId);
}

/**
 * Resumes an incomplete research workflow.
 */
async function retryAnalysis(conversationId) {
  return await researchWorkflowService.advanceWorkflow(conversationId);
}

/**
 * Summarizes categorical research findings.
 */
function summarizeFinding(analyses, field, key, category, potentialAssessment) {
  const result = {
    potential: 0,
    notObserved: 0,
    insufficientEvidence: 0,
    notApplicable: 0,
    missing: 0,
  };

  for (const analysis of analyses) {
    const matches = (analysis[field] || []).filter(
      (item) => item[key] === category,
    );

    if (matches.length !== 1) {
      result.missing++;
      continue;
    }

    const finding = matches[0];

    switch (finding.assessment) {
      case potentialAssessment:
        result.potential++;
        break;

      case "not_observed":
        result.notObserved++;
        break;

      case "insufficient_evidence":
        result.insufficientEvidence++;
        break;

      case "not_applicable":
        result.notApplicable++;
        break;

      default:
        result.missing++;
    }
  }

  const evaluated = result.potential + result.notObserved;

  return {
    ...result,
    evaluated,
    percentage:
      evaluated > 0
        ? Number(((result.potential / evaluated) * 100).toFixed(2))
        : null,
  };
}

/**
 * Retrieves aggregated research analytics.
 */
async function getResearchAnalytics(includeTestData = false) {
  const filter = {
    conversationType: "human_to_ai",
    protocolVersion: "3.0",
    ...(includeTestData ? {} : { isTest: false }),
  };

  const conversations = await Conversation.find(filter)
    .select(
      "participantId status rounds selfAssessmentVersion preSelfAssessment postSelfAssessment",
    )
    .lean();

  const completed = conversations.filter((item) => item.status === "completed");

  const participantIds = [
    ...new Set(
      conversations
        .filter((item) => item.participantId)
        .map((item) => item.participantId.toString()),
    ),
  ];

  const participants = await Participant.find({
    _id: { $in: participantIds },
  })
    .select("participantType")
    .lean();

  const participantTypes = new Map(
    participants.map((participant) => [
      participant._id.toString(),
      participant.participantType,
    ]),
  );

  function getParticipantType(conversation) {
    const type = participantTypes.get(conversation.participantId?.toString());

    return ["professional", "student"].includes(type) ? type : "unknown";
  }

  const participantGroups = {
    professional: participants.filter(
      (item) => item.participantType === "professional",
    ).length,

    student: participants.filter((item) => item.participantType === "student")
      .length,

    unknown:
      participantIds.length -
      participants.filter((item) =>
        ["professional", "student"].includes(item.participantType),
      ).length,
  };

  const questionnaires = await Questionnaire.find({
    conversationId: {
      $in: completed.map((item) => item._id),
    },
    questionnaireType: "UMUX",
  }).lean();

  function average(values) {
    const valid = values.filter(Number.isFinite);

    if (valid.length === 0) return null;

    return Number(
      (valid.reduce((sum, value) => sum + value, 0) / valid.length).toFixed(2),
    );
  }

  function summarizeSelfAssessment(items, questionnaireVersion) {
    const questionCount = questionnaireVersion === "2.0" ? 10 : 7;

    const questionKeys = Array.from(
      { length: questionCount },
      (_, index) => `q${index + 1}`,
    );

    function isValidAssessment(assessment) {
      return Boolean(
        assessment?.submittedAt &&
        (assessment.questionnaireVersion ?? "1.0") === questionnaireVersion &&
        Object.keys(assessment.answers ?? {}).length === questionCount &&
        questionKeys.every((key) => {
          const value = assessment.answers?.[key];

          return Number.isInteger(value) && value >= 1 && value <= 5;
        }),
      );
    }

    function assessmentMean(assessment) {
      return (
        questionKeys.reduce((sum, key) => sum + assessment.answers[key], 0) /
        questionKeys.length
      );
    }

    const paired = items.filter(
      (item) =>
        item.status === "completed" &&
        isValidAssessment(item.preSelfAssessment) &&
        isValidAssessment(item.postSelfAssessment),
    );

    return {
      questionnaireVersion,
      questionCount,

      preSubmitted: items.filter((item) =>
        isValidAssessment(item.preSelfAssessment),
      ).length,

      postSubmitted: items.filter((item) =>
        isValidAssessment(item.postSelfAssessment),
      ).length,

      pairedCount: paired.length,

      averagePre: average(
        paired.map((item) => assessmentMean(item.preSelfAssessment)),
      ),

      averagePost: average(
        paired.map((item) => assessmentMean(item.postSelfAssessment)),
      ),

      averageChange: average(
        paired.map(
          (item) =>
            assessmentMean(item.postSelfAssessment) -
            assessmentMean(item.preSelfAssessment),
        ),
      ),

      questions: questionKeys.map((key) => ({
        question: key,

        averagePre: average(
          paired.map((item) => item.preSelfAssessment.answers[key]),
        ),

        averagePost: average(
          paired.map((item) => item.postSelfAssessment.answers[key]),
        ),

        averageChange: average(
          paired.map(
            (item) =>
              item.postSelfAssessment.answers[key] -
              item.preSelfAssessment.answers[key],
          ),
        ),
      })),
    };
  }

  /**
   * Identifies the self-assessment questionnaire version.
   */
  function getAssessmentVersion(item) {
    return (
      item.selfAssessmentVersion ??
      item.preSelfAssessment?.questionnaireVersion ??
      item.postSelfAssessment?.questionnaireVersion ??
      "1.0"
    );
  }

  /**
   * Calculates research results separately for each
   * self-assessment questionnaire version.
   */
  const selfAssessmentByVersion = {};

  for (const version of ["1.0", "2.0"]) {
    const versionConversations = conversations.filter(
      (item) => getAssessmentVersion(item) === version,
    );

    selfAssessmentByVersion[version] = {
      overall: summarizeSelfAssessment(versionConversations, version),

      professional: summarizeSelfAssessment(
        versionConversations.filter(
          (item) => getParticipantType(item) === "professional",
        ),
        version,
      ),

      student: summarizeSelfAssessment(
        versionConversations.filter(
          (item) => getParticipantType(item) === "student",
        ),
        version,
      ),
    };
  }

  // Maintains compatibility with the existing frontend.
  const selfAssessment = selfAssessmentByVersion["1.0"];

  const analyses = await BiasAnalysis.find({
    analysisType: "therapist_comparison",
    conversationId: {
      $in: completed.map((item) => item._id),
    },
  })
    .select("therapistBiases aiBiases linFindings reviewStatus")
    .lean();

  // Exclude analyses that require revision.
  const usableAnalyses = analyses.filter(
    (item) => item.reviewStatus !== "needs_revision",
  );

  const gksCategories = [
    "confirmation",
    "availability",
    "automation",
    "anchoring",
    "sampling",
    "model_selection_and_design",
    "appropriate_use",
    "presentation",
    "ethical_and_social",
  ];

  const linCategories = ["F1", "F2", "F3", "F4", "F5", "F6"];

  const gks = gksCategories.map((category) => ({
    category,

    human: summarizeFinding(
      usableAnalyses,
      "therapistBiases",
      "biasType",
      category,
      "potential_bias",
    ),

    ai: summarizeFinding(
      usableAnalyses,
      "aiBiases",
      "biasType",
      category,
      "potential_bias",
    ),
  }));

  const lin = linCategories.map((category) => ({
    category,

    ...summarizeFinding(
      usableAnalyses,
      "linFindings",
      "fallacyId",
      category,
      "potential_fallacy",
    ),
  }));

  const rounds = [1, 2].map((roundNumber) => {
    const roundData = completed
      .flatMap((item) => item.rounds || [])
      .filter(
        (round) =>
          round.roundNumber === roundNumber && round.status === "completed",
      );

    return {
      roundNumber,
      count: roundData.length,
      averageDuration: average(roundData.map((round) => round.duration)),
    };
  });

  return {
    participants: new Set(
      conversations
        .filter((item) => item.participantId)
        .map((item) => item.participantId.toString()),
    ).size,

    conversations: {
      total: conversations.length,
      completed: completed.length,
      active: conversations.filter((item) => item.status === "active").length,
      abandoned: conversations.filter((item) => item.status === "abandoned")
        .length,
    },

    questionnaires: {
      total: questionnaires.length,
      averageUMUX: average(questionnaires.map((item) => item.score)),
      averageFeedbackUsefulness: average(
        questionnaires.map((item) => item.experience?.feedbackUsefulness),
      ),
      averagePatientRealism: average(
        questionnaires.map((item) => item.experience?.patientRealism),
      ),
      suggestions: questionnaires
        .filter((item) => item.experience?.suggestions?.trim())
        .map((item) => ({
          conversationId: item.conversationId,
          text: item.experience.suggestions,
        })),
    },

    rounds,
    participantGroups,
    selfAssessment,
    selfAssessmentByVersion,

    biasAnalysis: {
      total: analyses.length,

      reviewed: analyses.filter((item) => item.reviewStatus === "reviewed")
        .length,

      pending: analyses.filter((item) => item.reviewStatus === "pending")
        .length,

      needsRevision: analyses.filter(
        (item) => item.reviewStatus === "needs_revision",
      ).length,

      gks,
      lin,
    },
  };
}

module.exports = {
  loginAdmin,
  getParticipants,
  getParticipantById,
  getConversations,
  getConversationById,
  getAnalyses,
  getAnalysisByConversationId,
  getStatistics,
  getWorkflowStatus,
  advanceWorkflow,
  retryAnalysis,
  getResearchAnalytics,
};
