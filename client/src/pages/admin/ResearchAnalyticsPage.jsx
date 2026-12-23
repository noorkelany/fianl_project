import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../context/useAuth";
import { getResearchAnalytics } from "../../services/adminService";

import "../../styles/ResearchAnalyticsPage.css";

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

function FindingBar({ label, finding, color }) {
  return (
    <div className="analytics-chart-row">
      <div className="analytics-chart-label">
        <span>{label}</span>

        <strong>
          {finding.percentage == null
            ? "אין מספיק נתונים"
            : `${finding.percentage}%`}
        </strong>
      </div>

      <div className="analytics-bar-track">
        <div
          className="analytics-bar"
          style={{
            width: `${finding.percentage ?? 0}%`,
            backgroundColor: color,
          }}
        />
      </div>

      <p className="analytics-finding-details">
        ממצאים אפשריים: {finding.potential}
        {" | "}
        ניתנים להערכה: {finding.evaluated}
        {" | "}
        אין מספיק ראיות: {finding.insufficientEvidence}
        {" | "}
        לא רלוונטי: {finding.notApplicable}
        {" | "}
        חסרים: {finding.missing}
      </p>
    </div>
  );
}

export default function ResearchAnalyticsPage() {
  const navigate = useNavigate();
  const { token, logout } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [includeTestData, setIncludeTestData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const data = await getResearchAnalytics(token, includeTestData);

        if (!cancelled) {
          setAnalytics(data);
        }
      } catch (error) {
        if (cancelled) return;

        if (error.response?.status === 401) {
          logout();
          navigate("/admin/login", { replace: true });
          return;
        }

        setError("אירעה שגיאה בטעינת תוצאות המחקר.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, [token, includeTestData, navigate, logout]);

  function formatScore(value, maximum) {
    return value == null ? (
      "אין נתונים"
    ) : (
      <bdi dir="ltr">
        {value} / {maximum}
      </bdi>
    );
  }

  function formatDuration(seconds) {
    return seconds == null ? "אין נתונים" : `${(seconds / 60).toFixed(2)} דקות`;
  }

  const statuses = analytics
    ? [
        {
          label: "שיחות שהושלמו",
          value: analytics.conversations.completed,
          color: "#26756e",
        },
        {
          label: "שיחות פעילות",
          value: analytics.conversations.active,
          color: "#dca64b",
        },
        {
          label: "שיחות שננטשו",
          value: analytics.conversations.abandoned,
          color: "#ce7373",
        },
      ]
    : [];

  const maxRoundDuration = Math.max(
    1,
    ...(analytics?.rounds || []).map((round) => round.averageDuration || 0),
  );

  return (
    <main className="analytics-page" dir="rtl">
      <header className="analytics-header">
        <div>
          <h1>ניתוח תוצאות המחקר</h1>
          <p>Research Analytics</p>
        </div>

        <button
          className="analytics-button"
          onClick={() => navigate("/admin/dashboard")}
        >
          חזרה לממשק המנהל
        </button>
      </header>

      <div className="analytics-content">
        <section className="analytics-filter">
          <label>
            <input
              type="checkbox"
              checked={includeTestData}
              onChange={(event) => setIncludeTestData(event.target.checked)}
            />
            כלול נתוני בדיקה
          </label>

          {includeTestData && (
            <p className="analytics-warning">
              התוצאות כוללות נתוני בדיקה ואינן מייצגות בהכרח את המחקר בפועל.
            </p>
          )}
        </section>

        {!loading && !error && analytics?.biasAnalysis && (
          <>
            <section className="analytics-panel">
              <h2>ניתוחי הטיות במחקר</h2>

              <div className="analytics-grid">
                <article className="analytics-stat">
                  <h3>סה״כ ניתוחים</h3>
                  <strong>{analytics.biasAnalysis.total}</strong>
                </article>

                <article className="analytics-stat">
                  <h3>נבדקו</h3>
                  <strong>{analytics.biasAnalysis.reviewed}</strong>
                </article>

                <article className="analytics-stat">
                  <h3>ממתינים לבדיקה</h3>
                  <strong>{analytics.biasAnalysis.pending}</strong>
                </article>

                <article className="analytics-stat">
                  <h3>דורשים תיקון</h3>
                  <strong>{analytics.biasAnalysis.needsRevision}</strong>
                </article>
              </div>

              <p className="analytics-warning">
                הממצאים עשויים לכלול ניתוחים אוטומטיים שטרם אומתו בבדיקה אנושית.
              </p>
            </section>

            <section className="analytics-panel">
              <h2>השוואת הטיות – GKS</h2>

              <p>שיעור הממצאים האפשריים מתוך המקרים שניתן היה להעריך.</p>

              {analytics.biasAnalysis.gks.map((item) => (
                <article className="analytics-bias-card" key={item.category}>
                  <h3>{GKS_LABELS[item.category]}</h3>

                  <FindingBar
                    label="מטפל אנושי"
                    finding={item.human}
                    color="#26756e"
                  />

                  <FindingBar
                    label="מטפל AI"
                    finding={item.ai}
                    color="#6688bd"
                  />
                </article>
              ))}
            </section>

            <section className="analytics-panel">
              <h2>ניתוח כשלים פרשניים – Lin</h2>

              {analytics.biasAnalysis.lin.map((item) => (
                <article className="analytics-bias-card" key={item.category}>
                  <h3 dir="ltr">
                    {item.category} – {LIN_LABELS[item.category]}
                  </h3>

                  <FindingBar
                    label="כשל פרשני אפשרי"
                    finding={item}
                    color="#9073b2"
                  />
                </article>
              ))}
            </section>
          </>
        )}
        {loading && <p>טוען את תוצאות המחקר...</p>}

        {error && (
          <p className="analytics-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && analytics && (
          <>
            <section className="analytics-grid">
              <article className="analytics-stat">
                <h3>משתתפים</h3>
                <strong>{analytics.participants}</strong>
              </article>

              <article className="analytics-stat">
                <h3>סה״כ שיחות</h3>
                <strong>{analytics.conversations.total}</strong>
              </article>

              <article className="analytics-stat">
                <h3>שיחות שהושלמו</h3>
                <strong>{analytics.conversations.completed}</strong>
              </article>

              <article className="analytics-stat">
                <h3>שאלונים שנשלחו בשיחות שהושלמו</h3>
                <strong>{analytics.questionnaires.total}</strong>
              </article>
            </section>

            <section className="analytics-panel">
              <h2>סטטוס שיחות המחקר</h2>

              {statuses.map((item) => (
                <div className="analytics-chart-row" key={item.label}>
                  <div className="analytics-chart-label">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>

                  <div className="analytics-bar-track">
                    <div
                      className="analytics-bar"
                      style={{
                        backgroundColor: item.color,
                        width: `${
                          analytics.conversations.total
                            ? (item.value / analytics.conversations.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>

            <section className="analytics-panel">
              <h2>תוצאות שאלוני חוויית השימוש</h2>

              <div className="analytics-grid">
                <article className="analytics-stat">
                  <h3>ממוצע UMUX</h3>
                  <strong>
                    {formatScore(analytics.questionnaires.averageUMUX, 100)}
                  </strong>
                </article>

                <article className="analytics-stat">
                  <h3>שימושיות משוב הביניים</h3>
                  <strong>
                    {formatScore(
                      analytics.questionnaires.averageFeedbackUsefulness,
                      7,
                    )}
                  </strong>
                </article>

                <article className="analytics-stat">
                  <h3>מציאותיות המטופל המדומה</h3>
                  <strong>
                    {formatScore(
                      analytics.questionnaires.averagePatientRealism,
                      7,
                    )}
                  </strong>
                </article>
              </div>
            </section>

            <section className="analytics-panel">
              <h2>השוואת משך סבבי התשאול</h2>

              {analytics.rounds.map((round) => (
                <div className="analytics-chart-row" key={round.roundNumber}>
                  <div className="analytics-chart-label">
                    <span>
                      סבב {round.roundNumber}
                      {" — "}
                      {round.count} סבבים שנמדדו
                    </span>

                    <strong>{formatDuration(round.averageDuration)}</strong>
                  </div>

                  <div className="analytics-bar-track">
                    <div
                      className="analytics-bar"
                      style={{
                        width: `${
                          ((round.averageDuration || 0) / maxRoundDuration) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
