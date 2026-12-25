/**
 * Conversation Details Page
 *
 * Displays research conversation metadata, participant information,
 * simulated patient dialogue, and linked research conversations.
 */

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useAuth from "../../context/useAuth";

import {
  getConversationById,
  getWorkflowStatus,
} from "../../services/adminService";

import "../../styles/ConversationDetailsPage.css";

const ASSESSMENT_QUESTIONS = {
  "1.0": [
    "ביטחון בניהול תשאול טיפולי",
    "ניסוח שאלות פתוחות ורלוונטיות",
    "זיהוי צורכי המטופל",
    "זיהוי דרכי פעולה אפשריות",
    "התחשבות בהבדלים אישיים",
    "התמודדות עם מצבים טיפוליים מורכבים",
    "זיהוי נושאים הדורשים בירור נוסף",
  ],

  "2.0": [
    "ניסוח מחדש של דברי המטופל",
    "שאילת שאלות פתוחות",
    "זיהוי ושיקוף רגשות",
    "מתן זמן ומרחב לביטוי",
    "הצעת דרכי פעולה מתאימות",
    "התאמת התגובה לצורכי המטופל",
    "בחינת מחשבות, רגשות והתנהגות",
    "עידוד שיח מעמיק על קשיים",
    "בחירת דרך להמשך התשאול",
    "גיבוש תמונה של מצבו הטיפולי",
  ],
};

export default function ConversationDetailsPage() {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { token, logout } = useAuth();

  const [conversation, setConversation] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [workflowError, setWorkflowError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  /**
   * Loads the selected conversation and its research workflow.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadConversation() {
      try {
        setLoading(true);
        setActiveTab("overview");
        setError("");
        setConversation(null);
        setWorkflow(null);
        setWorkflowError("");

        const data = await getConversationById(conversationId, token);

        if (cancelled) return;

        setConversation(data);

        // Determine the human conversation associated with the workflow.
        let humanConversationId = null;

        if (
          data.conversationType === "human_to_ai" &&
          data.status === "completed"
        ) {
          humanConversationId = data._id;
        } else if (data.conversationType === "ai_to_ai") {
          humanConversationId =
            data.sourceConversationId?._id || data.sourceConversationId;
        }

        // Retrieve the linked simulation and analysis status.
        if (humanConversationId) {
          try {
            const workflowData = await getWorkflowStatus(
              humanConversationId,
              token,
            );

            if (!cancelled) {
              setWorkflow(workflowData);
            }
          } catch (workflowError) {
            if (workflowError.response?.status === 401) {
              throw workflowError;
            }

            if (!cancelled) {
              setWorkflowError("לא ניתן לטעון את פרטי ההשוואה המשויכת לשיחה.");
            }
          }
        }
      } catch (error) {
        if (cancelled) return;

        const status = error.response?.status;

        if (status === 401) {
          logout();
          navigate("/admin/login", { replace: true });
          return;
        }

        if (status === 404) {
          setError("השיחה המבוקשת לא נמצאה.");
        } else {
          setError("אירעה שגיאה בטעינת פרטי השיחה.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadConversation();

    return () => {
      cancelled = true;
    };
  }, [conversationId, token, navigate, logout]);

  /**
   * Formats a date for display.
   */
  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("he-IL");
  }

  /**
   * Formats conversation duration in minutes and seconds.
   */
  function formatDuration(seconds) {
    if (seconds === null || seconds === undefined) {
      return "—";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes} דקות ו-${remainingSeconds} שניות`;
  }

  /**
   * Translates conversation status.
   */
  function getStatusLabel(status) {
    const labels = {
      active: "פעילה",
      completed: "הושלמה",
      abandoned: "ננטשה",
    };

    return labels[status] || status;
  }

  /**
   * Translates conversation type.
   */
  function getConversationTypeLabel(type) {
    const labels = {
      human_to_ai: "מטפל אנושי מול מטופל AI",
      ai_to_ai: "מטפל AI מול מטופל AI",
      legacy: "שיחה מגרסה קודמת",
    };

    return labels[type] || "לא ידוע";
  }

  /**
   * Translates research workflow status.
   */
  function getWorkflowLabel(status) {
    const labels = {
      pending: "ממתין להפעלה",
      simulating: "סימולציה בתהליך",
      analyzing: "ניתוח בתהליך",
      completed: "הושלם",
      failed: "נכשל",
    };

    return labels[status] || "לא ידוע";
  }

  /**
   * Returns the speaker label according to the conversation type.
   */
  function getSpeakerLabel(role) {
    if (conversation?.conversationType === "legacy") {
      return role === "user" ? "המטפל" : "AI BOT";
    }

    if (role === "assistant") {
      return "מטופל מדומה";
    }

    return conversation?.conversationType === "ai_to_ai"
      ? "מטפל AI"
      : "מטפל אנושי";
  }

  const participant = conversation?.participantId;
  const scenario = conversation?.scenarioId;
  const messages = conversation?.messages || [];
  const rounds = conversation?.rounds || [];
  const questionnaire = conversation?.questionnaire;
  const reflection = conversation?.selfReflection;
  const preAssessment = conversation?.preSelfAssessment;
  const postAssessment = conversation?.postSelfAssessment;
  const assessmentVersion =
    conversation?.selfAssessmentVersion ??
    preAssessment?.questionnaireVersion ??
    postAssessment?.questionnaireVersion ??
    "1.0";

  const assessmentQuestions = ASSESSMENT_QUESTIONS[assessmentVersion] ?? [];

  const preVersion = preAssessment?.questionnaireVersion ?? "1.0";
  const postVersion = postAssessment?.questionnaireVersion ?? "1.0";

  const versionMismatch =
    (preAssessment && preVersion !== assessmentVersion) ||
    (postAssessment && postVersion !== assessmentVersion);
  const isHumanConversation = conversation?.conversationType === "human_to_ai";

  const isAIConversation = conversation?.conversationType === "ai_to_ai";

  const humanConversationId = isHumanConversation
    ? conversation?._id
    : conversation?.sourceConversationId?._id ||
      conversation?.sourceConversationId;

  const aiConversationId = workflow?.aiConversationId;

  const hasAssessment =
    isHumanConversation &&
    (conversation?.protocolVersion === "3.0" ||
      preAssessment ||
      postAssessment);

  const hasFeedback =
    conversation?.intermediateFeedback?.generatedAt ||
    conversation?.finalFeedback?.generatedAt ||
    reflection?.submittedAt;

  const detailTabs = [
    { id: "overview", label: "סקירה כללית" },
    { id: "dialogue", label: "תוכן השיחה" },
    ...(isHumanConversation
      ? [
          { id: "assessment", label: "הערכה עצמית" },
          { id: "feedback", label: "משובים ורפלקציה" },
          { id: "experience", label: "חוויית השימוש" },
        ]
      : []),
  ];

  return (
    <main className="conversation-details-page" dir="rtl">
      {/* Page header */}

      <header className="details-header">
        <div>
          <h1>פרטי שיחת המחקר</h1>
          <p>AI Therapy Support</p>
        </div>

        <button
          className="details-back-button"
          onClick={() => navigate("/admin/dashboard")}
        >
          חזרה לממשק המנהל
        </button>
      </header>

      <section className="details-content">
        {loading && <p className="details-loading">טוען את פרטי השיחה...</p>}

        {error && (
          <p className="details-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && conversation && (
          <>
            <div className="details-toolbar">
              <nav className="details-tabs" aria-label="חלקי פרטי השיחה">
                {detailTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={activeTab === tab.id ? "active" : ""}
                    aria-pressed={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
              {/* Comparative bias analysis navigation */}

              {workflow?.workflowStatus === "completed" &&
                workflow?.analysisId &&
                humanConversationId && (
                  <button
                    className="details-analysis-button"
                    onClick={() =>
                      navigate(`/admin/analyses/${humanConversationId}`)
                    }
                  >
                    מעבר לתוצאות ההשוואה וניתוח ההטיות
                  </button>
                )}
            </div>

            {activeTab === "overview" && (
              <div className="details-pane details-overview">
                {/* Conversation information */}

                <section className="details-card details-metadata-card">
                  <h2>מידע על השיחה</h2>

                  <div className="details-grid">
                    <div>
                      <span>מזהה שיחה</span>
                      <strong dir="ltr">{conversation._id}</strong>
                    </div>

                    <div>
                      <span>סוג שיחה</span>
                      <strong>
                        {getConversationTypeLabel(
                          conversation.conversationType,
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>סוג נתונים</span>
                      <strong>
                        {conversation.isTest === false
                          ? "נתוני מחקר"
                          : "נתוני בדיקה"}
                      </strong>
                    </div>

                    <div>
                      <span>סטטוס</span>
                      <strong>{getStatusLabel(conversation.status)}</strong>
                    </div>

                    <div>
                      <span>זמן התחלה</span>
                      <strong>{formatDate(conversation.startedAt)}</strong>
                    </div>

                    <div>
                      <span>זמן סיום</span>
                      <strong>{formatDate(conversation.endedAt)}</strong>
                    </div>

                    <div>
                      <span>משך השיחה</span>
                      <strong>{formatDuration(conversation.duration)}</strong>
                    </div>

                    <div>
                      <span>מספר הודעות</span>
                      <strong>{messages.length}</strong>
                    </div>

                    <div>
                      <span>מספר הודעות המטפל</span>
                      <strong>
                        {
                          messages.filter((message) => message.role === "user")
                            .length
                        }
                      </strong>
                    </div>

                    <div>
                      <span>מספר תשובות המטופל</span>
                      <strong>
                        {
                          messages.filter(
                            (message) => message.role === "assistant",
                          ).length
                        }
                      </strong>
                    </div>

                    <div>
                      <span>מודל AI</span>
                      <strong>{conversation.model || "—"}</strong>
                    </div>

                    <div>
                      <span>גרסת Prompt המטופל</span>
                      <strong>
                        {conversation.patientPromptVersion || "—"}
                      </strong>
                    </div>

                    {isAIConversation && (
                      <div>
                        <span>גרסת Prompt המטפל</span>
                        <strong>
                          {conversation.therapistPromptVersion || "—"}
                        </strong>
                      </div>
                    )}
                  </div>
                </section>

                {/* Participant information */}

                {isHumanConversation && (
                  <section className="details-card details-participant-card">
                    <h2>פרטי המשתתף</h2>

                    <div className="details-grid">
                      <div>
                        <span>קוד משתתף</span>
                        <strong dir="ltr">
                          {participant?.participantCode || "—"}
                        </strong>
                      </div>

                      <div>
                        <span>סוג המשתתף</span>

                        <strong>
                          {participant?.participantType === "student"
                            ? "סטודנט/ית"
                            : participant?.participantType === "professional"
                              ? "מטפל/ת מקצועי/ת"
                              : "לא מוגדר"}
                        </strong>
                      </div>

                      <div>
                        <span>טווח גילאים</span>
                        <strong>{participant?.ageRange || "—"}</strong>
                      </div>

                      <div>
                        <span>מגדר</span>
                        <strong>{participant?.gender || "—"}</strong>
                      </div>

                      <div>
                        <span>
                          {participant?.participantType === "student"
                            ? "תחום לימודים"
                            : "מקצוע"}
                        </span>
                        <strong>{participant?.profession || "—"}</strong>
                      </div>

                      <div>
                        <span>
                          {participant?.participantType === "student"
                            ? "שנת לימודים"
                            : "שנות ניסיון"}
                        </span>

                        <strong>
                          {participant?.participantType === "student"
                            ? (participant?.studyYear ?? "—")
                            : (participant?.yearsOfExperience ?? "—")}
                        </strong>
                      </div>

                      <div>
                        <span>השכלה</span>
                        <strong>{participant?.education || "—"}</strong>
                      </div>
                    </div>
                  </section>
                )}

                {/* AI simulation information */}

                {isAIConversation && (
                  <section className="details-card details-participant-card">
                    <h2>סימולציית מטפל AI</h2>

                    <p>
                      שיחה זו נוצרה באמצעות סימולציה בין מטפל המבוסס על בינה
                      מלאכותית לבין מטופל מדומה.
                    </p>

                    <p>השיחה אינה מייצגת משתתף אנושי במחקר.</p>
                  </section>
                )}

                {/* Research scenario */}

                <section className="details-card details-scenario-card">
                  <h2>התרחיש הטיפולי</h2>

                  {scenario ? (
                    <>
                      <h3>{scenario.title}</h3>

                      <p>{scenario.description}</p>

                      <h3>הנחיות לתשאול</h3>

                      <p>{scenario.instructions}</p>

                      <small>
                        גרסת תרחיש:{" "}
                        {conversation.scenarioVersion ??
                          scenario.version ??
                          "—"}
                      </small>
                    </>
                  ) : (
                    <p>פרטי התרחיש אינם זמינים.</p>
                  )}
                </section>

                {/* Linked research conversations */}

                {(isHumanConversation || isAIConversation) && (
                  <section className="details-card details-comparison-card">
                    <h2>השוואת שיחות המחקר</h2>

                    {workflowError && (
                      <p className="details-error" role="alert">
                        {workflowError}
                      </p>
                    )}

                    {workflow && (
                      <div className="details-grid">
                        <div>
                          <span>סטטוס התהליך</span>
                          <strong>
                            {getWorkflowLabel(workflow.workflowStatus)}
                          </strong>
                        </div>

                        <div>
                          <span>סבבי סימולציה</span>
                          <strong>
                            {workflow.completedTurns} מתוך{" "}
                            {workflow.targetTurns}
                          </strong>
                        </div>
                      </div>
                    )}

                    {isHumanConversation && aiConversationId && (
                      <button
                        className="details-analysis-button"
                        onClick={() =>
                          navigate(`/admin/conversations/${aiConversationId}`)
                        }
                      >
                        צפייה בשיחת מטפל AI
                      </button>
                    )}

                    {isAIConversation && humanConversationId && (
                      <button
                        className="details-analysis-button"
                        onClick={() =>
                          navigate(
                            `/admin/conversations/${humanConversationId}`,
                          )
                        }
                      >
                        צפייה בשיחת המטפל האנושי
                      </button>
                    )}

                    {isHumanConversation &&
                      !aiConversationId &&
                      !workflowError && (
                        <p>
                          {conversation.status === "completed"
                            ? "טרם נוצרה סימולציית AI. ניתן להפעיל אותה מממשק המנהל."
                            : "יש להשלים את השיחה לפני הפעלת הסימולציה."}
                        </p>
                      )}

                    {isAIConversation && !humanConversationId && (
                      <p>לא משויכת לשיחה זו שיחת מטפל אנושי.</p>
                    )}
                  </section>
                )}
              </div>
            )}

            {activeTab === "dialogue" && (
              <div className="details-pane">
                {/* Interview rounds */}

                {isHumanConversation && rounds.length > 0 && (
                  <section className="details-card">
                    <h2>סבבי התשאול</h2>

                    <div className="details-rounds-grid">
                      {rounds.map((round) => (
                        <div
                          className="details-round-card"
                          key={round.roundNumber}
                        >
                          <h3>סבב {round.roundNumber}</h3>

                          <p>
                            סטטוס:{" "}
                            {round.status === "pending"
                              ? "טרם התחיל"
                              : getStatusLabel(round.status)}
                          </p>

                          <p>התחלה: {formatDate(round.startedAt)}</p>

                          <p>סיום: {formatDate(round.endedAt)}</p>

                          <p>משך: {formatDuration(round.duration)}</p>

                          <p>
                            מספר הודעות:{" "}
                            {
                              messages.filter(
                                (message) =>
                                  message.round === round.roundNumber,
                              ).length
                            }
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Complete conversation */}

                <section className="details-card">
                  <h2>תוכן השיחה</h2>

                  <div className="details-messages">
                    {messages.length === 0 && (
                      <p className="details-empty">
                        טרם נשלחו הודעות בשיחה זו.
                      </p>
                    )}

                    {messages.map((message) => (
                      <article
                        key={message._id || message.sequence}
                        className={`details-message ${message.role}`}
                      >
                        <div className="details-message-header">
                          <strong>{getSpeakerLabel(message.role)}</strong>
                          <span>
                            {message.round && `סבב ${message.round} | `}
                            הודעה {message.sequence}
                          </span>{" "}
                        </div>

                        <p dir="auto">{message.content}</p>

                        <small>{formatDate(message.timestamp)}</small>
                      </article>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === "assessment" && (
              <div className="details-pane">
                {/* PRE and POST self-assessments */}

                {isHumanConversation &&
                  (conversation.protocolVersion === "3.0" ||
                    preAssessment ||
                    postAssessment) && (
                    <section className="details-card">
                      <h2>הערכה עצמית – PRE / POST</h2>

                      <p>
                        תשובות המשתתף בסולם 1–5 | גרסת שאלון:{" "}
                        {assessmentVersion}
                      </p>

                      {versionMismatch && (
                        <p role="alert">
                          גרסאות השאלונים אינן תואמות. לא ניתן לבצע השוואה
                          ביניהן.
                        </p>
                      )}

                      {assessmentQuestions.length === 0 && (
                        <p role="alert">גרסת שאלון לא מוכרת.</p>
                      )}
                      <div className="details-assessment-wrapper">
                        <table className="details-assessment-table">
                          <thead>
                            <tr>
                              <th>מדד</th>
                              <th>PRE</th>
                              <th>POST</th>
                              <th>שינוי</th>
                            </tr>
                          </thead>
                          <tbody>
                            {assessmentQuestions.map((question, index) => {
                              const key = `q${index + 1}`;

                              const pre =
                                preVersion === assessmentVersion
                                  ? preAssessment?.answers?.[key]
                                  : undefined;

                              const post =
                                postVersion === assessmentVersion
                                  ? postAssessment?.answers?.[key]
                                  : undefined;

                              const hasBoth =
                                !versionMismatch &&
                                Number.isInteger(pre) &&
                                Number.isInteger(post) &&
                                pre >= 1 &&
                                pre <= 5 &&
                                post >= 1 &&
                                post <= 5;

                              const change = hasBoth ? post - pre : null;

                              return (
                                <tr key={key}>
                                  <td>{question}</td>
                                  <td>{pre ?? "—"}</td>
                                  <td>{post ?? "—"}</td>

                                  <td dir="ltr">
                                    {change === null
                                      ? "—"
                                      : `${change > 0 ? "+" : ""}${change}`}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <p>
                        מועד מילוי PRE: {formatDate(preAssessment?.submittedAt)}
                      </p>

                      <p>
                        מועד מילוי POST:{" "}
                        {formatDate(postAssessment?.submittedAt)}
                      </p>

                      <small>הנתונים משקפים את הערכתו העצמית של המשתתף.</small>
                    </section>
                  )}
                {!hasAssessment && (
                  <p className="details-card details-empty">
                    לא קיימת הערכה עצמית בשיחה זו.
                  </p>
                )}
              </div>
            )}

            {activeTab === "feedback" && (
              <div className="details-pane">
                {/* Intermediate and final feedback */}

                {isHumanConversation &&
                  [
                    {
                      title: "משוב ביניים",
                      feedback: conversation.intermediateFeedback,
                    },
                    {
                      title: "משוב סופי והשוואה בין הסבבים",
                      feedback: conversation.finalFeedback,
                    },
                  ].map(({ title, feedback }) =>
                    feedback?.generatedAt ? (
                      <section className="details-card" key={title}>
                        <h2>{title}</h2>

                        <p className="details-feedback-summary">
                          {feedback.summary}
                        </p>

                        {[
                          { label: "חוזקות", items: feedback.strengths },
                          {
                            label: "נקודות לשיפור",
                            items: feedback.improvements,
                          },
                          {
                            label: "שאלות מומלצות",
                            items: feedback.suggestedQuestions,
                          },
                        ].map(({ label, items }) => (
                          <div className="details-feedback-group" key={label}>
                            <h3>{label}</h3>

                            <ul>
                              {(items || []).map((item, index) => (
                                <li key={index}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        ))}

                        <small>
                          מודל: {feedback.model} | גרסת Prompt:{" "}
                          {feedback.promptVersion}
                        </small>
                      </section>
                    ) : null,
                  )}

                {/* Self-reflection */}

                {isHumanConversation && reflection?.submittedAt && (
                  <section className="details-card">
                    <h2>רפלקציה עצמית</h2>

                    <h3>חוזקות</h3>
                    <p>{reflection.strengths}</p>

                    <h3>נושאים הדורשים בירור נוסף</h3>
                    <p>{reflection.missingTopics}</p>

                    <h3>שיפורים מתוכננים</h3>
                    <p>{reflection.plannedImprovements}</p>

                    <small>
                      מועד מילוי: {formatDate(reflection.submittedAt)}
                    </small>
                  </section>
                )}
                {!hasFeedback && (
                  <p className="details-card details-empty">
                    טרם נשמרו משובים או רפלקציה בשיחה זו.
                  </p>
                )}
              </div>
            )}

            {activeTab === "experience" && (
              <div className="details-pane">
                {/* UMUX questionnaire */}

                {isHumanConversation && questionnaire && (
                  <section className="details-card">
                    <h2>שאלון חוויית השימוש</h2>

                    <div className="details-umux-score">
                      <span>ציון UMUX</span>
                      <strong>
                        {Number.isFinite(questionnaire.score)
                          ? questionnaire.score.toFixed(1)
                          : "—"}{" "}
                        / 100
                      </strong>
                    </div>

                    <div className="details-grid">
                      {[1, 2, 3, 4].map((number) => (
                        <div key={number}>
                          <span>סעיף UMUX {number}</span>
                          <strong>
                            {questionnaire.answers?.[`q${number}`] ?? "—"} / 7
                          </strong>
                        </div>
                      ))}
                    </div>

                    {questionnaire.experience && (
                      <>
                        <h3>הערכה נוספת של חוויית המשתמש</h3>

                        <div className="details-grid">
                          <div>
                            <span>תרומת משוב ה-AI</span>
                            <strong>
                              {questionnaire.experience.feedbackUsefulness ??
                                "—"}{" "}
                              / 7
                            </strong>
                          </div>

                          <div>
                            <span>מציאותיות המטופל המדומה</span>
                            <strong>
                              {questionnaire.experience.patientRealism ?? "—"} /
                              7
                            </strong>
                          </div>
                        </div>

                        <h3>הצעות לשיפור</h3>

                        <p className="details-feedback-summary">
                          {questionnaire.experience.suggestions ||
                            "לא נכתבו הצעות לשיפור."}
                        </p>
                      </>
                    )}

                    <small>
                      מועד מילוי: {formatDate(questionnaire.submittedAt)}
                    </small>
                  </section>
                )}
                {!questionnaire && (
                  <p className="details-card details-empty">
                    טרם נשמר שאלון חוויית שימוש בשיחה זו.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
