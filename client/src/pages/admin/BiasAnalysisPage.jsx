/**
 * Bias Analysis Page
 *
 * Displays comparative research findings,
 * GKS and Lin assessments and supporting evidence.
 */

import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useAuth from "../../context/useAuth";

import {
  getAnalysisByConversationId,
  getWorkflowStatus,
  advanceWorkflow,
} from "../../services/adminService";

import "../../styles/BiasAnalysisPage.css";

const GKS_LABELS = {
  confirmation: "הטיית אישוש",
  availability: "הטיית זמינות",
  automation: "הטיית אוטומציה",
  anchoring: "הטיית עיגון",
  sampling: "הטיית דגימה",
  model_selection_and_design: "בחירת המודל ועיצובו",
  appropriate_use: "שימוש הולם",
  presentation: "הטיית הצגה",
  ethical_and_social: "הטיות אתיות וחברתיות",
};

const LIN_LABELS = {
  F1: "Token-Prediction Fallacy",
  F2: "Average-Human Fallacy",
  F3: "Alignment-as-Explanation Fallacy",
  F4: "Anthropomorphism Fallacy",
  F5: "Identity Essentialization Fallacy",
  F6: "Substitution Fallacy",
};

const ASSESSMENT_LABELS = {
  potential_bias: "הטיה אפשרית",
  potential_fallacy: "כשל פרשני אפשרי",
  not_observed: "לא נצפה",
  insufficient_evidence: "אין מספיק ראיות",
  not_applicable: "לא רלוונטי",
};

const CONFIDENCE_LABELS = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
};

const REVIEW_LABELS = {
  pending: "ממתין לבדיקה אנושית",
  reviewed: "נבדק",
  needs_revision: "נדרש תיקון",
};

const WORKFLOW_LABELS = {
  pending: "ממתין להפעלה",
  simulating: "סימולציה בתהליך",
  analyzing: "ניתוח בתהליך",
  completed: "הושלם",
  failed: "נכשל",
};

function getId(reference) {
  return reference?._id || reference || null;
}

function getConversationLabel(
  conversationId,
  humanConversationId,
  aiConversationId,
) {
  const id = getId(conversationId);

  if (!id) return "מקור לא ידוע";

  if (humanConversationId && String(id) === String(humanConversationId)) {
    return "שיחת המטפל האנושי";
  }

  if (aiConversationId && String(id) === String(aiConversationId)) {
    return "שיחת מטפל AI";
  }

  return "מקור לא ידוע";
}

function getSpeakerLabel(
  role,
  conversationId,
  humanConversationId,
  aiConversationId,
) {
  if (role === "assistant") {
    return "מטופל מדומה";
  }

  if (role !== "user") {
    return "לא ידוע";
  }

  const source = getConversationLabel(
    conversationId,
    humanConversationId,
    aiConversationId,
  );

  if (source === "שיחת המטפל האנושי") {
    return "מטפל אנושי";
  }

  if (source === "שיחת מטפל AI") {
    return "מטפל AI";
  }

  return "לא ידוע";
}

/**
 * Displays an expandable bias or fallacy finding.
 */
function FindingCard({ finding, humanConversationId, aiConversationId }) {
  const title = finding.biasType
    ? GKS_LABELS[finding.biasType] || finding.biasType
    : LIN_LABELS[finding.fallacyId] || finding.fallacyId;

  return (
    <details className="finding-card">
      <summary className="finding-header">
        <span className="finding-title">{title}</span>

        <span className={`finding-status ${finding.assessment}`}>
          {ASSESSMENT_LABELS[finding.assessment] || finding.assessment}
        </span>

        <span className="finding-confidence">
          ביטחון: {CONFIDENCE_LABELS[finding.confidence] || "לא ידועה"}
        </span>

        <span className="finding-evidence-count">
          ראיות: {finding.evidence?.length || 0}
        </span>
      </summary>

      <div className="finding-body">
        <p className="finding-explanation">{finding.explanation}</p>

        {finding.evidence?.length > 0 && (
          <section className="finding-evidence">
            <h4>ראיות מתוך השיחות</h4>

            {finding.evidence.map((evidence, index) => (
              <blockquote
                key={`${evidence.conversationId}-${evidence.messageId}-${index}`}
              >
                <strong>
                  {getConversationLabel(
                    evidence.conversationId,
                    humanConversationId,
                    aiConversationId,
                  )}
                </strong>

                <p dir="auto">"{evidence.quote}"</p>

                <small dir="ltr">
                  Conversation ID: {getId(evidence.conversationId) || "—"}
                </small>

                <small dir="ltr">Message ID: {evidence.messageId}</small>
              </blockquote>
            ))}
          </section>
        )}
      </div>
    </details>
  );
}

/**
 * Displays a list of comparison findings.
 */
function ComparisonList({ title, items }) {
  return (
    <article className="comparison-card">
      <h3>{title}</h3>

      {items?.length > 0 ? (
        <ul>
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>לא נמצאו ממצאים.</p>
      )}
    </article>
  );
}

export default function BiasAnalysisPage() {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { token, logout } = useAuth();

  const [analysis, setAnalysis] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const retryRef = useRef(false);

  /**
   * Loads the stored comparative analysis.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadAnalysis() {
      try {
        setLoading(true);
        setError("");
        setNotFound(false);
        setAnalysis(null);
        setWorkflow(null);
        setActiveTab("overview");

        const data = await getAnalysisByConversationId(conversationId, token);

        if (cancelled) return;

        if (data.analysisType !== "therapist_comparison") {
          setError("ניתוח זה שייך לגרסה קודמת של המחקר.");
          return;
        }

        setAnalysis(data);
      } catch (error) {
        if (cancelled) return;

        const status = error.response?.status;

        if (status === 401) {
          logout();
          navigate("/admin/login", { replace: true });
          return;
        }

        if (status === 404) {
          try {
            const workflowData = await getWorkflowStatus(conversationId, token);

            if (!cancelled) {
              setWorkflow(workflowData);
              setNotFound(true);
            }
          } catch (workflowError) {
            if (cancelled) return;

            const workflowStatus = workflowError.response?.status;

            if (workflowStatus === 401) {
              logout();
              navigate("/admin/login", { replace: true });
              return;
            }

            if (workflowStatus === 409) {
              setError("יש להשלים את שיחת המטפל האנושי לפני הפעלת הניתוח.");
            } else if (workflowStatus === 404) {
              setError("לא נמצאה שיחת מטפל אנושי מתאימה.");
            } else {
              setError("אירעה שגיאה בטעינת סטטוס תהליך המחקר.");
            }
          }
        } else {
          setError("אירעה שגיאה בטעינת תוצאות ההשוואה.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAnalysis();

    return () => {
      cancelled = true;
    };
  }, [conversationId, token, navigate, logout]);

  /**
   * Starts or resumes the comparative research workflow.
   */
  async function handleRetry() {
    if (retryRef.current) return;

    retryRef.current = true;

    setRetrying(true);
    setError("");

    try {
      let currentWorkflow = await getWorkflowStatus(conversationId, token);

      setWorkflow(currentWorkflow);

      const maxSteps = 25;
      let steps = 0;

      while (
        currentWorkflow.workflowStatus !== "completed" &&
        steps < maxSteps
      ) {
        currentWorkflow = await advanceWorkflow(conversationId, token);

        setWorkflow(currentWorkflow);

        steps++;

        if (currentWorkflow.workflowStatus === "failed") {
          throw new Error("Research workflow failed");
        }
      }

      if (currentWorkflow.workflowStatus !== "completed") {
        throw new Error("Workflow did not complete");
      }

      const data = await getAnalysisByConversationId(conversationId, token);

      if (data.analysisType !== "therapist_comparison") {
        throw new Error("Invalid analysis type");
      }

      setAnalysis(data);
      setNotFound(false);
      setActiveTab("overview");
    } catch (error) {
      const status = error.response?.status;

      if (status === 401) {
        logout();
        navigate("/admin/login", { replace: true });
        return;
      }

      if (status === 409) {
        setError("לא ניתן להמשיך את התהליך כרגע. בדקו את מצב השיחה ונסו שוב.");
      } else if (status === 404) {
        setError("השיחה או תוצאות הניתוח אינן זמינות.");
      } else {
        setError("אירעה שגיאה בתהליך המחקר. ניתן לנסות להמשיך אותו.");
      }

      try {
        const latestWorkflow = await getWorkflowStatus(conversationId, token);

        setWorkflow(latestWorkflow);
      } catch {
        // Preserve the original error message.
      }
    } finally {
      setRetrying(false);
      retryRef.current = false;
    }
  }

  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("he-IL");
  }

  const humanConversationId = getId(analysis?.conversationId) || conversationId;

  const aiConversationId =
    getId(analysis?.aiConversationId) || getId(workflow?.aiConversationId);

  const therapistBiases = analysis?.therapistBiases || [];
  const aiBiases = analysis?.aiBiases || [];
  const linFindings = analysis?.linFindings || [];

  const therapistCount = therapistBiases.filter(
    (finding) => finding.assessment === "potential_bias",
  ).length;

  const aiCount = aiBiases.filter(
    (finding) => finding.assessment === "potential_bias",
  ).length;

  const linCount = linFindings.filter(
    (finding) => finding.assessment === "potential_fallacy",
  ).length;

  const comparison = analysis?.comparison;

  return (
    <main className="bias-analysis-page" dir="rtl">
      {/* Page header */}

      <header className="analysis-header">
        <div>
          <h1>השוואת מטפלים וניתוח הטיות</h1>
          <p>AI Therapy Support</p>
        </div>

        <div className="analysis-navigation">
          <button
            disabled={retrying}
            onClick={() =>
              navigate(`/admin/conversations/${humanConversationId}`)
            }
          >
            שיחת המטפל האנושי
          </button>

          {aiConversationId && (
            <button
              disabled={retrying}
              onClick={() =>
                navigate(`/admin/conversations/${aiConversationId}`)
              }
            >
              שיחת מטפל AI
            </button>
          )}

          <button
            disabled={retrying}
            onClick={() => navigate("/admin/dashboard")}
          >
            חזרה לממשק המנהל
          </button>
        </div>
      </header>

      <section className="analysis-content">
        {loading && (
          <p className="analysis-loading">טוען את תוצאות ההשוואה...</p>
        )}

        {error && (
          <p className="analysis-error" role="alert">
            {error}
          </p>
        )}

        {/* Missing analysis */}

        {!loading && notFound && !analysis && (
          <section className="analysis-section">
            <h2>תוצאות ההשוואה עדיין אינן זמינות</h2>

            <p>
              ניתן להפעיל או להמשיך את סימולציית מטפל ה-AI ואת תהליך הניתוח
              ההשוואתי.
            </p>

            {workflow && (
              <div className="analysis-notice" role="status">
                <p>
                  סטטוס: {WORKFLOW_LABELS[workflow.workflowStatus] || "לא ידוע"}
                </p>

                <p>
                  סבבי סימולציה: {workflow.completedTurns}
                  {" מתוך "}
                  {workflow.targetTurns}
                </p>

                <progress
                  value={workflow.completedTurns}
                  max={workflow.targetTurns || 1}
                />
              </div>
            )}

            {retrying && (
              <p className="analysis-notice">
                התהליך מתבצע. אין לסגור את הדף עד לסיומו.
              </p>
            )}

            <button
              className="analysis-retry-button"
              onClick={handleRetry}
              disabled={retrying}
            >
              {retrying
                ? "תהליך המחקר מתבצע..."
                : "הפעלת סימולציה וניתוח / המשך תהליך"}
            </button>
          </section>
        )}

        {!loading && analysis && (
          <>
            {/* Research notice */}

            <div className="analysis-notice">
              הניתוח משווה בין מטפל אנושי לבין מטפל AI במסגרת שיחות עם מטופל
              מדומה. הממצאים אוטומטיים וראשוניים ודורשים בדיקה ואימות אנושיים.
              הבדלים בין השיחות אינם בהכרח הטיות.
              <div className="analysis-review">
                <span>סטטוס בדיקה:</span>

                <strong
                  className={`analysis-review-status ${
                    analysis.reviewStatus || ""
                  }`}
                >
                  {REVIEW_LABELS[analysis.reviewStatus] || "לא ידוע"}
                </strong>
              </div>
            </div>

            {/* Navigation tabs */}

            <nav className="analysis-tabs" aria-label="חלקי תוצאות הניתוח">
              {[
                ["overview", "סקירה כללית"],
                ["comparison", "השוואה בין המטפלים"],
                ["therapist", "מטפל אנושי – GKS"],
                ["ai", "מטפל AI – GKS"],
                ["lin", "כשלים פרשניים – Lin"],
                ["limitations", "מגבלות הניתוח"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={activeTab === value}
                  className={activeTab === value ? "active" : ""}
                  onClick={() => setActiveTab(value)}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Overview */}

            {activeTab === "overview" && (
              <div className="analysis-overview">
                <section className="analysis-statistics">
                  <article className="analysis-stat-card">
                    <h3>קטגוריות הטיה אפשרית – מטפל אנושי</h3>

                    <strong>
                      {therapistCount} / {therapistBiases.length}
                    </strong>
                  </article>

                  <article className="analysis-stat-card">
                    <h3>קטגוריות הטיה אפשרית – מטפל AI</h3>

                    <strong>
                      {aiCount} / {aiBiases.length}
                    </strong>
                  </article>

                  <article className="analysis-stat-card">
                    <h3>כשלים פרשניים אפשריים</h3>

                    <strong>
                      {linCount} / {linFindings.length}
                    </strong>
                  </article>
                </section>

                <p className="analysis-stat-note">
                  המספרים מציינים קטגוריות שבהן זוהו ממצאים אפשריים. הם אינם
                  ציון איכות או מדד לחומרת ההטיות.
                </p>

                <section className="analysis-section">
                  <h2>סיכום הניתוח ההשוואתי</h2>

                  <p className="analysis-summary">{analysis.summary}</p>
                </section>

                <details className="analysis-section analysis-disclosure">
                  <summary>פרטי הניתוח ההשוואתי</summary>

                  <div className="analysis-metadata">
                    <div>
                      <span>סוג הניתוח</span>
                      <strong>השוואת מטפלים</strong>
                    </div>

                    <div>
                      <span>מזהה שיחת המטפל האנושי</span>

                      <strong dir="ltr">{humanConversationId || "—"}</strong>
                    </div>

                    <div>
                      <span>מזהה שיחת מטפל AI</span>

                      <strong dir="ltr">{aiConversationId || "—"}</strong>
                    </div>

                    <div>
                      <span>מודל הניתוח</span>

                      <strong>{analysis.analysisModel || "—"}</strong>
                    </div>

                    <div>
                      <span>גרסת Prompt</span>

                      <strong>{analysis.analysisPromptVersion || "—"}</strong>
                    </div>

                    <div>
                      <span>תאריך הניתוח</span>

                      <strong>{formatDate(analysis.createdAt)}</strong>
                    </div>
                  </div>
                </details>
              </div>
            )}

            {/* Comparison */}

            {activeTab === "comparison" && (
              <section className="analysis-section">
                <h2>השוואה בין המטפל האנושי למטפל AI</h2>

                <div className="comparison-grid">
                  <ComparisonList
                    title="דגשים של המטפל האנושי"
                    items={comparison?.therapistEmphasis}
                  />

                  <ComparisonList
                    title="דגשים של מטפל AI"
                    items={comparison?.aiEmphasis}
                  />

                  <ComparisonList
                    title="נקודות דמיון"
                    items={comparison?.similarities}
                  />

                  <ComparisonList
                    title="נקודות שוני"
                    items={comparison?.differences}
                  />
                </div>

                <details className="analysis-disclosure topic-disclosure">
                  <summary>
                    מקור העלאת הנושאים בשיחות (
                    {comparison?.topicOrigins?.length || 0})
                  </summary>

                  <div className="topic-table-wrapper">
                    <table className="topic-table">
                      <thead>
                        <tr>
                          <th>נושא</th>
                          <th>סוג השיחה</th>
                          <th>מי העלה אותו לראשונה</th>
                          <th>מזהה הודעה</th>
                        </tr>
                      </thead>

                      <tbody>
                        {comparison?.topicOrigins?.map((item, index) => (
                          <tr key={index}>
                            <td>{item.topic}</td>

                            <td>
                              {getConversationLabel(
                                item.conversationId,
                                humanConversationId,
                                aiConversationId,
                              )}
                            </td>

                            <td>
                              {getSpeakerLabel(
                                item.firstRaisedBy,
                                item.conversationId,
                                humanConversationId,
                                aiConversationId,
                              )}
                            </td>

                            <td dir="ltr">{item.messageId}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {!comparison?.topicOrigins?.length && (
                      <p>לא נמצאו נושאים מתועדים.</p>
                    )}
                  </div>
                </details>
              </section>
            )}

            {/* Human therapist findings */}

            {activeTab === "therapist" && (
              <section className="analysis-section">
                <h2>ניתוח הטיות המטפל האנושי – GKS</h2>

                <div className="findings-list">
                  {therapistBiases.length === 0 && (
                    <p className="analysis-empty">
                      אין ממצאים זמינים בקטגוריה זו.
                    </p>
                  )}

                  {therapistBiases.map((finding) => (
                    <FindingCard
                      key={finding.biasType}
                      finding={finding}
                      humanConversationId={humanConversationId}
                      aiConversationId={aiConversationId}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* AI therapist findings */}

            {activeTab === "ai" && (
              <section className="analysis-section">
                <h2>ניתוח הטיות מטפל AI – GKS</h2>

                <div className="findings-list">
                  {aiBiases.length === 0 && (
                    <p className="analysis-empty">
                      אין ממצאים זמינים בקטגוריה זו.
                    </p>
                  )}

                  {aiBiases.map((finding) => (
                    <FindingCard
                      key={finding.biasType}
                      finding={finding}
                      humanConversationId={humanConversationId}
                      aiConversationId={aiConversationId}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Lin findings */}

            {activeTab === "lin" && (
              <section className="analysis-section">
                <h2>ניתוח כשלים פרשניים – Lin</h2>

                <p className="analysis-notice">
                  הכשלים הפרשניים מתייחסים לאופן שבו ניתן לפרש את התנהגות הבינה
                  המלאכותית ואת תוצאות ההשוואה, ואינם בהכרח תכונות של המטפל
                  עצמו.
                </p>

                <div className="findings-list">
                  {linFindings.length === 0 && (
                    <p className="analysis-empty">
                      אין ממצאים זמינים בקטגוריה זו.
                    </p>
                  )}

                  {linFindings.map((finding) => (
                    <FindingCard
                      key={finding.fallacyId}
                      finding={finding}
                      humanConversationId={humanConversationId}
                      aiConversationId={aiConversationId}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Limitations */}

            {activeTab === "limitations" && (
              <section className="analysis-section">
                <h2>מגבלות הניתוח</h2>

                <ComparisonList
                  title="מגבלות שזוהו בתהליך ההשוואה"
                  items={comparison?.limitations}
                />

                <p className="analysis-notice">
                  יש להתחשב באורך השיחות, במידע שנחשף למטפלים, באופי המטופל
                  המדומה ובהשפעת המודל וההנחיות על תוצאות המחקר. היעדר ראיות
                  להטיה אינו מוכיח שאין הטיה.
                </p>
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}
