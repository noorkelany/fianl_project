/**
 * Bias Analysis Page
 *
 * Displays automated GKS and Lin analysis,
 * supporting evidence, and comparative findings.
 */

import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useAuth from "../../context/useAuth";

import {
  getAnalysisByConversationId,
  retryAnalysis,
} from "../../services/adminService";

import "../../styles/BiasAnalysisPage.css";

// GKS bias labels.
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

// Lin fallacy labels.
const LIN_LABELS = {
  F1: "Token-Prediction Fallacy",
  F2: "Average-Human Fallacy",
  F3: "Alignment-as-Explanation Fallacy",
  F4: "Anthropomorphism Fallacy",
  F5: "Identity Essentialization Fallacy",
  F6: "Substitution Fallacy",
};

// Assessment labels.
const ASSESSMENT_LABELS = {
  potential_bias: "הטיה אפשרית",
  potential_fallacy: "כשל פרשני אפשרי",
  not_observed: "לא נצפה",
  insufficient_evidence: "אין מספיק ראיות",
  not_applicable: "לא רלוונטי",
};

// Confidence labels.
const CONFIDENCE_LABELS = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
};

// Review status labels.
const REVIEW_LABELS = {
  pending: "ממתין לבדיקה אנושית",
  reviewed: "נבדק",
  needs_revision: "נדרש תיקון",
};

/**
 * Displays an individual bias or fallacy finding.
 */
function FindingCard({ finding }) {
  const title = finding.biasType
    ? GKS_LABELS[finding.biasType]
    : LIN_LABELS[finding.fallacyId];

  return (
    <article className="finding-card">
      <div className="finding-header">
        <h3>{title}</h3>

        <span className={`finding-status ${finding.assessment}`}>
          {ASSESSMENT_LABELS[finding.assessment]}
        </span>
      </div>

      <p className="finding-explanation">{finding.explanation}</p>

      <p className="finding-confidence">
        רמת ביטחון בניתוח: {CONFIDENCE_LABELS[finding.confidence]}
      </p>

      {finding.evidence?.length > 0 && (
        <section className="finding-evidence">
          <h4>ראיות מתוך השיחה</h4>

          {finding.evidence.map((evidence, index) => (
            <blockquote key={`${evidence.messageId}-${index}`}>
              <p dir="auto">"{evidence.quote}"</p>

              <small dir="ltr">Message ID: {evidence.messageId}</small>
            </blockquote>
          ))}
        </section>
      )}
    </article>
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
  const [activeTab, setActiveTab] = useState("comparison");

  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const retryRef = useRef(false);

  /**
   * Loads the stored bias analysis.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadAnalysis() {
      try {
        setLoading(true);
        setError("");
        setNotFound(false);
        setAnalysis(null);

        const data = await getAnalysisByConversationId(conversationId, token);

        if (!cancelled) {
          setAnalysis(data);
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
          setNotFound(true);
        } else {
          setError("אירעה שגיאה בטעינת ניתוח ההטיות.");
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
   * Retries analysis generation when no result exists.
   */
  async function handleRetry() {
    if (retryRef.current) return;

    retryRef.current = true;
    setRetrying(true);
    setError("");

    try {
      const data = await retryAnalysis(conversationId, token);

      setAnalysis(data);
      setNotFound(false);
    } catch (error) {
      const status = error.response?.status;

      if (status === 401) {
        logout();
        navigate("/admin/login", { replace: true });
        return;
      }

      if (status === 409) {
        setError("ניתן לנתח רק שיחות שהושלמו.");
      } else if (status === 404) {
        setError("השיחה המבוקשת לא נמצאה.");
      } else {
        setError("יצירת הניתוח נכשלה. אנא נסו שוב.");
      }
    } finally {
      setRetrying(false);
      retryRef.current = false;
    }
  }

  /**
   * Formats a date for display.
   */
  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("he-IL");
  }

  // Count potential findings.
  const therapistCount =
    analysis?.therapistBiases?.filter(
      (finding) => finding.assessment === "potential_bias",
    ).length || 0;

  const aiCount =
    analysis?.aiBiases?.filter(
      (finding) => finding.assessment === "potential_bias",
    ).length || 0;

  const linCount =
    analysis?.linFindings?.filter(
      (finding) => finding.assessment === "potential_fallacy",
    ).length || 0;

  const comparison = analysis?.comparison;

  return (
    <main className="bias-analysis-page" dir="rtl">
      {/* Page header */}

      <header className="analysis-header">
        <div>
          <h1>ניתוח הטיות במחקר</h1>
          <p>AI Therapy Support</p>
        </div>

        <div className="analysis-navigation">
          <button
            onClick={() => navigate(`/admin/conversations/${conversationId}`)}
          >
            חזרה לשיחה
          </button>

          <button onClick={() => navigate("/admin/dashboard")}>
            חזרה לממשק המנהל
          </button>
        </div>
      </header>

      <section className="analysis-content">
        {loading && (
          <p className="analysis-loading">טוען את תוצאות ניתוח ההטיות...</p>
        )}

        {error && (
          <p className="analysis-error" role="alert">
            {error}
          </p>
        )}

        {/* Missing analysis */}

        {!loading && notFound && (
          <section className="analysis-section">
            <h2>ניתוח ההטיות עדיין אינו זמין</h2>

            <p>
              לא נמצא ניתוח שמור עבור שיחה זו. ניתן לנסות להפעיל את תהליך הניתוח
              מחדש.
            </p>

            <button
              className="analysis-retry-button"
              onClick={handleRetry}
              disabled={retrying}
            >
              {retrying ? "מתבצע ניתוח אוטומטי..." : "הפעלת ניתוח מחדש"}
            </button>
          </section>
        )}

        {!loading && analysis && (
          <>
            {/* Research notice */}

            <div className="analysis-notice">
              הניתוח מבוסס על בינה מלאכותית ומציג ממצאים אפשריים בלבד. הממצאים
              דורשים בדיקה ואימות אנושיים.
            </div>

            {/* Findings statistics */}

            <section className="analysis-statistics">
              <article className="analysis-stat-card">
                <h3>הטיות אפשריות אצל המטפל</h3>
                <strong>{therapistCount} / 9</strong>
              </article>

              <article className="analysis-stat-card">
                <h3>הטיות אפשריות אצל AI</h3>
                <strong>{aiCount} / 9</strong>
              </article>

              <article className="analysis-stat-card">
                <h3>כשלים פרשניים אפשריים</h3>
                <strong>{linCount} / 6</strong>
              </article>
            </section>

            {/* Analysis metadata */}

            <section className="analysis-section">
              <h2>פרטי הניתוח</h2>

              <div className="analysis-metadata">
                <div>
                  <span>מודל הניתוח</span>
                  <strong>{analysis.analysisModel}</strong>
                </div>

                <div>
                  <span>גרסת Prompt</span>
                  <strong>{analysis.analysisPromptVersion}</strong>
                </div>

                <div>
                  <span>תאריך הניתוח</span>
                  <strong>{formatDate(analysis.createdAt)}</strong>
                </div>

                <div>
                  <span>סטטוס בדיקה</span>
                  <strong>{REVIEW_LABELS[analysis.reviewStatus]}</strong>
                </div>
              </div>
            </section>

            {/* Analysis summary */}

            <section className="analysis-section">
              <h2>סיכום הניתוח</h2>

              <p className="analysis-summary">{analysis.summary}</p>
            </section>

            {/* Analysis tabs */}

            <nav className="analysis-tabs">
              {[
                ["comparison", "השוואה בין המטפל ל-AI"],
                ["therapist", "הטיות המטפל – GKS"],
                ["ai", "הטיות AI – GKS"],
                ["lin", "כשלים פרשניים – Lin"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={activeTab === value ? "active" : ""}
                  onClick={() => setActiveTab(value)}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Comparative findings */}

            {activeTab === "comparison" && (
              <section className="analysis-section">
                <h2>השוואה בין המטפל לבין AI</h2>

                <div className="comparison-grid">
                  <ComparisonList
                    title="דגשים של המטפל"
                    items={comparison?.therapistEmphasis}
                  />

                  <ComparisonList
                    title="דגשים של AI"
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

                <h2 className="topic-origins-title">
                  מקור העלאת הנושאים בשיחה
                </h2>

                <div className="topic-table-wrapper">
                  <table className="topic-table">
                    <thead>
                      <tr>
                        <th>נושא</th>
                        <th>מי העלה אותו לראשונה</th>
                        <th>מזהה הודעה</th>
                      </tr>
                    </thead>

                    <tbody>
                      {comparison?.topicOrigins?.map((item, index) => (
                        <tr key={index}>
                          <td>{item.topic}</td>

                          <td>
                            {item.firstRaisedBy === "user" ? "המטפל" : "AI BOT"}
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
              </section>
            )}

            {/* Therapist GKS findings */}

            {activeTab === "therapist" && (
              <section className="analysis-section">
                <h2>ניתוח הטיות המטפל – GKS</h2>

                <div className="findings-list">
                  {analysis.therapistBiases.map((finding) => (
                    <FindingCard key={finding.biasType} finding={finding} />
                  ))}
                </div>
              </section>
            )}

            {/* AI GKS findings */}

            {activeTab === "ai" && (
              <section className="analysis-section">
                <h2>ניתוח הטיות AI – GKS</h2>

                <div className="findings-list">
                  {analysis.aiBiases.map((finding) => (
                    <FindingCard key={finding.biasType} finding={finding} />
                  ))}
                </div>
              </section>
            )}

            {/* Lin findings */}

            {activeTab === "lin" && (
              <section className="analysis-section">
                <h2>ניתוח כשלים פרשניים – Lin</h2>

                <div className="findings-list">
                  {analysis.linFindings.map((finding) => (
                    <FindingCard key={finding.fallacyId} finding={finding} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}
