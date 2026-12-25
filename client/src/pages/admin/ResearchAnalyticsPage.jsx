import {
  LayoutDashboard,
  ClipboardList,
  Star,
  Timer,
  ScanSearch,
  BrainCircuit,
} from "lucide-react";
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

const ASSESSMENT_LABELS = {
  "1.0": {
    q1: "ביטחון בניהול תשאול טיפולי",
    q2: "ניסוח שאלות פתוחות ורלוונטיות",
    q3: "זיהוי צורכי המטופל",
    q4: "זיהוי דרכי פעולה אפשריות",
    q5: "התחשבות בהבדלים אישיים",
    q6: "התמודדות עם מצבים מורכבים",
    q7: "זיהוי נושאים לבירור נוסף",
  },

  "2.0": {
    q1: "ניסוח מחדש של דברי המטופל",
    q2: "שאילת שאלות פתוחות",
    q3: "זיהוי ושיקוף רגשות",
    q4: "מתן זמן ומרחב לביטוי",
    q5: "הצעת דרכי פעולה מתאימות",
    q6: "התאמת התגובה לצורכי המטופל",
    q7: "בחינת מחשבות, רגשות והתנהגות",
    q8: "עידוד שיח מעמיק על קשיים",
    q9: "בחירת דרך להמשך התשאול",
    q10: "גיבוש תמונה של מצבו הטיפולי",
  },
};

const GROUP_LABELS = {
  overall: "כל המשתתפים",
  professional: "מטפלים מקצועיים",
  student: "סטודנטים",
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

      {finding.percentage != null && (
        <div className="analytics-bar-track">
          <div
            className="analytics-bar"
            style={{
              width: `${finding.percentage}%`,
              backgroundColor: color,
            }}
          />
        </div>
      )}

      <div className="finding-count">
        ממצאים אפשריים / ניתנים להערכה:{" "}
        <bdi>
          {finding.potential} / {finding.evaluated}
        </bdi>
      </div>
      <details className="finding-disclosure">
        <summary>פירוט הממצאים</summary>
        <p className="analytics-finding-details">
          ניתנים להערכה: {finding.evaluated}
          {" | "}
          אין מספיק ראיות: {finding.insufficientEvidence}
          {" | "}
          לא רלוונטי: {finding.notApplicable}
          {" | "}
          חסרים: {finding.missing}
        </p>
      </details>
    </div>
  );
}

function SelfAssessmentResults({ versions }) {
  const [selectedGroup, setSelectedGroup] = useState("overall");

  const [selectedVersion, setSelectedVersion] = useState(() =>
    versions?.["2.0"] ? "2.0" : "1.0",
  );

  const data = versions?.[selectedVersion];

  const selected = data?.[selectedGroup];

  const labels = ASSESSMENT_LABELS[selectedVersion];

  if (!data || !selected) return null;

  function formatValue(value) {
    return Number.isFinite(value) ? value.toFixed(2) : "אין נתונים";
  }

  function formatChange(value) {
    return Number.isFinite(value)
      ? `${value > 0 ? "+" : ""}${value.toFixed(2)}`
      : "אין נתונים";
  }

  return (
    <section className="analytics-panel">
      <h2>השוואת הערכה עצמית – PRE / POST</h2>
      <label className="assessment-group-filter">
        גרסת השאלון:
        <select
          value={selectedVersion}
          onChange={(event) => setSelectedVersion(event.target.value)}
        >
          <option value="1.0" disabled={!versions?.["1.0"]}>
            גרסה 1.0 — שאלון קודם (7 שאלות)
          </option>

          <option value="2.0" disabled={!versions?.["2.0"]}>
            גרסה 2.0 — שאלון מותאם מחקר (10 שאלות)
          </option>
        </select>
      </label>

      <p className="analytics-warning">
        תוצאות גרסאות השאלון מוצגות בנפרד ואינן משולבות בחישוב.
      </p>

      <p>
        ממוצעי תשובות בסולם 1–5, על בסיס שיחות שהושלמו וכוללות את שני השאלונים.
      </p>

      <div className="assessment-table-wrapper">
        <table className="assessment-results-table assessment-summary-table">
          <thead>
            <tr>
              <th scope="col">קבוצה</th>
              <th scope="col">זוגות שאלונים</th>
              <th scope="col">PRE</th>
              <th scope="col">POST</th>
              <th scope="col">שינוי</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(GROUP_LABELS).map(([key, label]) => {
              const group = data[key];
              if (!group) return null;

              return (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  <td>{group.pairedCount}</td>
                  {[
                    {
                      key: "pre",
                      value: group.averagePre,
                      color: "var(--chart-pre)",
                    },
                    {
                      key: "post",
                      value: group.averagePost,
                      color: "var(--primary-color)",
                    },
                  ].map((item) => (
                    <td className="assessment-score-cell" key={item.key}>
                      <strong dir="ltr">{formatValue(item.value)}</strong>
                      {Number.isFinite(item.value) && (
                        <div className="analytics-bar-track" aria-hidden="true">
                          <div
                            className="analytics-bar"
                            style={{
                              width: `${(item.value / 5) * 100}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      )}
                    </td>
                  ))}
                  <td dir="ltr">{formatChange(group.averageChange)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <details className="analytics-disclosure">
        <summary>פירוט ההשוואה לפי {selected.questions.length} השאלות</summary>
        <label className="assessment-group-filter">
          קבוצת משתתפים:
          <select
            value={selectedGroup}
            onChange={(event) => setSelectedGroup(event.target.value)}
          >
            {Object.entries(GROUP_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <p>מספר שיחות בהשוואה: {selected.pairedCount}</p>

        <div className="assessment-table-wrapper">
          <table className="assessment-results-table">
            <thead>
              <tr>
                <th>מדד</th>
                <th>PRE</th>
                <th>POST</th>
                <th>שינוי</th>
              </tr>
            </thead>

            <tbody>
              {selected.questions.map((item) => (
                <tr key={item.question}>
                  <td>{labels[item.question] ?? item.question}</td>
                  <td>{formatValue(item.averagePre)}</td>
                  <td>{formatValue(item.averagePost)}</td>
                  <td dir="ltr">{formatChange(item.averageChange)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="analytics-warning">
        התוצאות משקפות הערכה עצמית של המשתתפים ואינן מדד אובייקטיבי ליכולת
        טיפולית.
      </p>
    </section>
  );
}

export default function ResearchAnalyticsPage() {
  const navigate = useNavigate();
  const { token, logout } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");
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
          color: "var(--primary-color)",
        },
        {
          label: "שיחות פעילות",
          value: analytics.conversations.active,
          color: "var(--accent-color)",
        },
        {
          label: "שיחות שננטשו",
          value: analytics.conversations.abandoned,
          color: "var(--error-color)",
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

      <div className="analytics-layout">
        {/* Analytics navigation */}

        <aside className="analytics-sidebar">
          <nav aria-label="קטגוריות ניתוח המחקר">
            {[
              {
                id: "overview",
                label: "סקירה כללית",
                Icon: LayoutDashboard,
              },
              {
                id: "assessment",
                label: "הערכה עצמית PRE/POST",
                Icon: ClipboardList,
              },
              {
                id: "experience",
                label: "חוויית השימוש",
                Icon: Star,
              },
              {
                id: "rounds",
                label: "סבבי התשאול",
                Icon: Timer,
              },
              {
                id: "gks",
                label: "הטיות GKS",
                Icon: ScanSearch,
              },
              {
                id: "lin",
                label: "כשלים Lin",
                Icon: BrainCircuit,
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`analytics-nav-button ${
                  activeSection === item.id ? "active" : ""
                }`}
                aria-pressed={activeSection === item.id}
                onClick={() => setActiveSection(item.id)}
              >
                <item.Icon size={19} aria-hidden="true" />
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Analytics content */}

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

          {loading && (
            <p className="analytics-loading" role="status">
              טוען את תוצאות המחקר...
            </p>
          )}

          {error && (
            <p className="analytics-error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && analytics && (
            <>
              {/* Overview */}

              {activeSection === "overview" && (
                <>
                  <section className="analytics-panel">
                    <h2>סקירה כללית</h2>

                    <div className="analytics-grid">
                      {[
                        ["משתתפים", analytics.participants],
                        ["סה״כ שיחות", analytics.conversations.total],
                        ["שיחות שהושלמו", analytics.conversations.completed],
                        [
                          "שאלונים שנשלחו בשיחות שהושלמו",
                          analytics.questionnaires.total,
                        ],
                      ].map(([label, value]) => (
                        <article className="analytics-stat" key={label}>
                          <h3>{label}</h3>
                          <strong>{value}</strong>
                        </article>
                      ))}
                    </div>
                  </section>

                  <div className="analytics-overview-row">
                    {analytics.participantGroups && (
                      <section className="analytics-panel">
                        <h2>התפלגות המשתתפים במחקר</h2>

                        <div className="analytics-grid">
                          <article className="analytics-stat">
                            <h3>מטפלים מקצועיים</h3>
                            <strong>
                              {analytics.participantGroups.professional}
                            </strong>
                          </article>

                          <article className="analytics-stat">
                            <h3>סטודנטים</h3>
                            <strong>
                              {analytics.participantGroups.student}
                            </strong>
                          </article>

                          {analytics.participantGroups.unknown > 0 && (
                            <article className="analytics-stat">
                              <h3>סוג משתתף לא מוגדר</h3>
                              <strong>
                                {analytics.participantGroups.unknown}
                              </strong>
                            </article>
                          )}
                        </div>
                      </section>
                    )}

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
                                    ? (item.value /
                                        analytics.conversations.total) *
                                      100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </section>
                  </div>
                </>
              )}

              {/* PRE / POST self-assessment */}

              {activeSection === "assessment" && (
                <SelfAssessmentResults
                  versions={
                    analytics.selfAssessmentByVersion ?? {
                      "1.0": analytics.selfAssessment,
                    }
                  }
                />
              )}

              {/* User experience and UMUX */}

              {activeSection === "experience" && (
                <>
                  <section className="analytics-panel">
                    <h2>תוצאות שאלוני חוויית השימוש</h2>

                    <div className="analytics-grid">
                      <article className="analytics-stat">
                        <h3>ממוצע UMUX</h3>

                        <strong>
                          {formatScore(
                            analytics.questionnaires.averageUMUX,
                            100,
                          )}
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
                    <h2>הצעות המשתתפים לשיפור המערכת</h2>

                    <p>
                      מספר הצעות:{" "}
                      {analytics.questionnaires.suggestions?.length ?? 0}
                    </p>

                    {analytics.questionnaires.suggestions?.length > 0 ? (
                      analytics.questionnaires.suggestions.map((item) => (
                        <article
                          className="analytics-bias-card"
                          key={item.conversationId}
                        >
                          <p>{item.text}</p>

                          <button
                            className="analytics-button"
                            onClick={() =>
                              navigate(
                                `/admin/conversations/${item.conversationId}`,
                              )
                            }
                          >
                            צפייה בפרטי השיחה
                          </button>
                        </article>
                      ))
                    ) : (
                      <p>טרם התקבלו הצעות לשיפור.</p>
                    )}
                  </section>
                </>
              )}

              {/* Interview rounds */}

              {activeSection === "rounds" && (
                <section className="analytics-panel">
                  <h2>השוואת משך סבבי התשאול</h2>

                  {analytics.rounds.map((round) => (
                    <div
                      className="analytics-chart-row"
                      key={round.roundNumber}
                    >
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
                              ((round.averageDuration || 0) /
                                maxRoundDuration) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </section>
              )}

              {/* Bias analysis summary */}

              {["gks", "lin"].includes(activeSection) &&
                analytics.biasAnalysis && (
                  <section className="analytics-panel analytics-review-panel">
                    <h2>ניתוחי הטיות במחקר</h2>

                    <div className="analytics-grid">
                      {[
                        ["סה״כ ניתוחים", analytics.biasAnalysis.total],
                        ["נבדקו", analytics.biasAnalysis.reviewed],
                        ["ממתינים לבדיקה", analytics.biasAnalysis.pending],
                        ["דורשים תיקון", analytics.biasAnalysis.needsRevision],
                      ].map(([label, value]) => (
                        <article className="analytics-stat" key={label}>
                          <h3>{label}</h3>
                          <strong>{value}</strong>
                        </article>
                      ))}
                    </div>

                    <p className="analytics-warning">
                      הממצאים עשויים לכלול ניתוחים אוטומטיים שטרם אומתו בבדיקה
                      אנושית.
                    </p>
                  </section>
                )}

              {/* GKS bias comparison */}

              {activeSection === "gks" && analytics.biasAnalysis && (
                <section className="analytics-panel">
                  <h2>השוואת הטיות – GKS</h2>

                  <p>שיעור הממצאים האפשריים מתוך המקרים שניתן היה להעריך.</p>

                  {analytics.biasAnalysis.gks.map((item) => (
                    <article className="analytics-bias-row" key={item.category}>
                      <h3>{GKS_LABELS[item.category]}</h3>

                      <FindingBar
                        label="מטפל אנושי"
                        finding={item.human}
                        color="var(--primary-color)"
                      />

                      <FindingBar
                        label="מטפל AI"
                        finding={item.ai}
                        color="var(--accent-color)"
                      />
                    </article>
                  ))}
                </section>
              )}

              {/* Lin fallacies */}

              {activeSection === "lin" && analytics.biasAnalysis && (
                <section className="analytics-panel">
                  <h2>ניתוח כשלים פרשניים – Lin</h2>

                  {analytics.biasAnalysis.lin.map((item) => (
                    <article
                      className="analytics-bias-row lin-row"
                      key={item.category}
                    >
                      <h3 dir="ltr">
                        {item.category} – {LIN_LABELS[item.category]}
                      </h3>

                      <FindingBar
                        label="כשל פרשני אפשרי"
                        finding={item}
                        color="var(--primary-color)"
                      />
                    </article>
                  ))}
                </section>
              )}

              {/* Missing analysis data */}

              {["gks", "lin"].includes(activeSection) &&
                !analytics.biasAnalysis && (
                  <section className="analytics-panel">
                    <p>אין נתוני ניתוח הטיות זמינים.</p>
                  </section>
                )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
