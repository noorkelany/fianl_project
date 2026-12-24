/**
 * Admin Dashboard Page
 *
 * Displays research statistics, participants,
 * conversations, and bias analysis results.
 */
import {
  LayoutDashboard,
  Users,
  MessagesSquare,
  ScanSearch,
  FileDown,
  ChartColumn,
} from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../context/useAuth";

import {
  getStatistics,
  getParticipants,
  getConversations,
  getAnalyses,
  getWorkflowStatus,
  advanceWorkflow,
  exportJSON,
  exportCSV,
} from "../../services/adminService";
import "../../styles/AdminDashboardPage.css";

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { admin, token, logout } = useAuth();

  const [statistics, setStatistics] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [analyses, setAnalyses] = useState([]);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [typeFilter, setTypeFilter] = useState("all");

  const [runningWorkflowId, setRunningWorkflowId] = useState(null);
  const [workflowProgress, setWorkflowProgress] = useState(null);
  const [workflowError, setWorkflowError] = useState("");
  const workflowRunningRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [exporting, setExporting] = useState(false);
  const [includeTestData, setIncludeTestData] = useState(false);
  const [exportError, setExportError] = useState("");
  /**
   * Loads all research dashboard data.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [
          statisticsData,
          participantsData,
          conversationsData,
          analysesData,
        ] = await Promise.all([
          getStatistics(token),
          getParticipants(token),
          getConversations(token),
          getAnalyses(token),
        ]);

        if (cancelled) return;

        setStatistics(statisticsData);
        setParticipants(participantsData);
        setConversations(conversationsData);
        setAnalyses(analysesData);
      } catch (error) {
        if (cancelled) return;

        if (error.response?.status === 401) {
          logout();
          navigate("/admin/login", { replace: true });
          return;
        }

        setError("אירעה שגיאה בטעינת נתוני המחקר.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [token, navigate, logout]);

  /**
   * Logs the administrator out.
   */
  function handleLogout() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  /**
   * Formats a date for display.
   */
  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("he-IL");
  }

  /**
   * Formats conversation duration.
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
   * Translates analysis review status.
   */
  function getReviewLabel(status) {
    const labels = {
      pending: "ממתין לבדיקה",
      reviewed: "נבדק",
      needs_revision: "נדרש תיקון",
    };

    return labels[status] || status;
  }

  /**
   * Finds an analysis associated with a conversation.
   */
  function findAnalysis(conversationId) {
    return analyses.find((analysis) => {
      const id = analysis.conversationId?._id || analysis.conversationId;

      return String(id) === String(conversationId);
    });
  }

  /**
   * Filters conversations by search and status.
   */
  const filteredConversations = conversations.filter((conversation) => {
    const query = search.trim().toLowerCase();

    const searchableText = [
      conversation._id,
      conversation.participantId?.participantCode,
      conversation.participantId?.profession,
      conversation.scenarioId?.title,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(query);

    const matchesStatus =
      statusFilter === "all" || conversation.status === statusFilter;

    const matchesType =
      typeFilter === "all" || conversation.conversationType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  /**
   * Filters participants by search.
   */
  const filteredParticipants = participants.filter((participant) => {
    const query = search.trim().toLowerCase();

    return [
      participant.participantCode,
      participant.profession,
      participant.education,
      participant.gender,
      participant.ageRange,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  function changeTab(tab) {
    setActiveTab(tab);
    setSearch("");
    setStatusFilter("all");
    setTypeFilter("all");
  }
  /**
   * Runs the simulation and comparative analysis sequentially.
   *
   * @param {string} conversationId - Human conversation ID.
   */
  async function handleRunWorkflow(conversationId) {
    if (workflowRunningRef.current) return;

    workflowRunningRef.current = true;

    setRunningWorkflowId(conversationId);
    setWorkflowProgress(null);
    setWorkflowError("");

    try {
      // Retrieve the current workflow status.
      let workflow = await getWorkflowStatus(conversationId, token);

      setWorkflowProgress(workflow);

      // Limit the number of workflow requests.
      const maxSteps = 25;
      let steps = 0;

      // Execute each workflow step sequentially.
      while (workflow.workflowStatus !== "completed" && steps < maxSteps) {
        workflow = await advanceWorkflow(conversationId, token);

        setWorkflowProgress(workflow);
        steps++;

        if (workflow.workflowStatus === "failed") {
          throw new Error("Research workflow failed");
        }
      }

      // Verify that the workflow completed successfully.
      if (workflow.workflowStatus !== "completed") {
        throw new Error("Workflow did not complete");
      }

      // Refresh dashboard data.
      const [statisticsData, conversationsData, analysesData] =
        await Promise.all([
          getStatistics(token),
          getConversations(token),
          getAnalyses(token),
        ]);

      setStatistics(statisticsData);
      setConversations(conversationsData);
      setAnalyses(analysesData);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        navigate("/admin/login", { replace: true });
        return;
      }

      setWorkflowError(
        "אירעה שגיאה במהלך הסימולציה או עדכון התוצאות. ניתן לנסות להמשיך את התהליך.",
      );
    } finally {
      workflowRunningRef.current = false;
      setRunningWorkflowId(null);
    }
  }
  /**
   * Downloads research data in the selected format.
   */
  async function handleExport(format) {
    if (exporting) return;

    setExporting(true);
    setExportError("");

    try {
      const blob =
        format === "json"
          ? await exportJSON(token, includeTestData)
          : await exportCSV(token, includeTestData);
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      const date = new Date().toISOString().slice(0, 10);

      link.href = url;
      const filePrefix = includeTestData
        ? "research-data-with-tests"
        : "research-data";

      link.download = `${filePrefix}-${date}.${format}`;

      document.body.appendChild(link);

      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        navigate("/admin/login", { replace: true });
        return;
      }

      setExportError("אירעה שגיאה בייצוא נתוני המחקר.");
    } finally {
      setExporting(false);
    }
  }
  return (
    <main className="admin-dashboard" dir="rtl">
      {/* Dashboard header */}

      <header className="dashboard-header">
        <div>
          <h1>ממשק מנהל המחקר</h1>
          <p>AI Therapy Support</p>
        </div>

        <div className="dashboard-admin">
          <button className="dashboard-logout" onClick={handleLogout}>
            התנתקות
          </button>
        </div>
      </header>

      <div className="dashboard-layout">
        {/* Sidebar navigation */}

        <aside className="dashboard-sidebar">
          <nav aria-label="תפריט מנהל המחקר">
            {[
              {
                id: "overview",
                label: "סקירה כללית",
                Icon: LayoutDashboard,
              },
              {
                id: "participants",
                label: "משתתפים",
                Icon: Users,
              },
              {
                id: "conversations",
                label: "שיחות המחקר",
                Icon: MessagesSquare,
              },
              {
                id: "analyses",
                label: "ניתוחי הטיות",
                Icon: ScanSearch,
              },
              {
                id: "export",
                label: "ייצוא נתונים",
                Icon: FileDown,
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sidebar-button ${
                  activeTab === item.id ? "active" : ""
                }`}
                aria-pressed={activeTab === item.id}
                disabled={runningWorkflowId !== null}
                onClick={() => changeTab(item.id)}
              >
                <item.Icon size={19} aria-hidden="true" />
                {item.label}
              </button>
            ))}

            <button
              type="button"
              className="sidebar-button"
              disabled={runningWorkflowId !== null}
              onClick={() => navigate("/admin/analytics")}
            >
              <ChartColumn size={19} aria-hidden="true" />
              ניתוח תוצאות המחקר
            </button>
          </nav>
        </aside>

        {/* Main dashboard content */}

        <section className="dashboard-content">
          {loading && (
            <p className="dashboard-loading">טוען את נתוני המחקר...</p>
          )}

          {error && (
            <p className="dashboard-error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && statistics && (
            <>
              {/* Overview section */}

              {activeTab === "overview" && (
                <section className="dashboard-overview">
                  <h2>סקירה כללית</h2>

                  <p className="dashboard-notice">
                    הנתונים כוללים שיחות מחקר ושיחות בדיקה.
                  </p>

                  <div className="dashboard-statistics">
                    {[
                      {
                        label: "משתתפים במחקר",
                        value: statistics.participants.total,
                      },
                      {
                        label: "שיחות אנושיות שהושלמו",
                        value: statistics.conversations.completedHuman,
                      },
                      {
                        label: "ניתוחים השוואתיים",
                        value: statistics.analyses.total,
                      },
                      {
                        label: "ממתינים לבדיקה אנושית",
                        value: statistics.analyses.pendingReviews,
                      },
                    ].map((item) => (
                      <article className="stat-card" key={item.label}>
                        <h3>{item.label}</h3>
                        <strong>{item.value}</strong>
                      </article>
                    ))}
                  </div>

                  <details className="dashboard-extra-statistics">
                    <summary>סטטיסטיקות נוספות</summary>

                    <div className="dashboard-statistics">
                      {[
                        ["כלל השיחות", statistics.conversations.total],
                        [
                          "שיחות מטפלים אנושיים",
                          statistics.conversations.human,
                        ],
                        ["סימולציות AI", statistics.conversations.ai],
                        [
                          "סימולציות שהושלמו",
                          statistics.conversations.completedAI,
                        ],
                        ["שיחות פעילות", statistics.conversations.active],
                        ["שיחות שננטשו", statistics.conversations.abandoned],
                        ["שיחות בדיקה", statistics.conversations.test],
                        ["שיחות מחקר", statistics.conversations.research],
                      ].map(([label, value]) => (
                        <article className="stat-card" key={label}>
                          <h3>{label}</h3>
                          <strong>{value}</strong>
                        </article>
                      ))}
                    </div>
                  </details>
                </section>
              )}

              {/* Research data export */}

              {activeTab === "export" && (
                <section className="dashboard-export">
                  <div>
                    <h2>ייצוא נתוני המחקר</h2>

                    <p>הורדת נתוני המחקר לצורך ניתוח ועיבוד.</p>

                    <label className="export-test-option">
                      <input
                        type="checkbox"
                        checked={includeTestData}
                        disabled={exporting}
                        onChange={(event) =>
                          setIncludeTestData(event.target.checked)
                        }
                      />

                      <span>כלול נתוני בדיקה</span>
                    </label>

                    {includeTestData && (
                      <p className="export-test-warning">
                        הקובץ המיוצא יכלול גם נתוני בדיקה.
                      </p>
                    )}
                  </div>

                  <div className="dashboard-export-buttons">
                    <button
                      onClick={() => handleExport("csv")}
                      disabled={exporting}
                    >
                      {exporting ? "מייצא נתונים..." : "ייצוא CSV"}
                    </button>

                    <button
                      onClick={() => handleExport("json")}
                      disabled={exporting}
                    >
                      {exporting ? "מייצא נתונים..." : "ייצוא JSON"}
                    </button>
                  </div>

                  {exportError && (
                    <p className="dashboard-error" role="alert">
                      {exportError}
                    </p>
                  )}
                </section>
              )}

              {/* Conversations section */}

              {activeTab === "conversations" && (
                <section className="dashboard-panel">
                  <h2>שיחות המחקר</h2>

                  {runningWorkflowId !== null && (
                    <div className="dashboard-notice" role="status">
                      <strong>תהליך המחקר מתבצע...</strong>

                      {workflowProgress && (
                        <>
                          <p>
                            סטטוס:{" "}
                            {getWorkflowLabel(workflowProgress.workflowStatus)}
                          </p>

                          <p>
                            סבבי סימולציה: {workflowProgress.completedTurns}
                            {" מתוך "}
                            {workflowProgress.targetTurns}
                          </p>

                          <progress
                            value={workflowProgress.completedTurns}
                            max={workflowProgress.targetTurns || 1}
                          />
                        </>
                      )}

                      <p>אין לסגור את הדף עד לסיום התהליך.</p>
                    </div>
                  )}

                  {workflowError && (
                    <p className="dashboard-error" role="alert">
                      {workflowError}
                    </p>
                  )}

                  {runningWorkflowId === null &&
                    !workflowError &&
                    workflowProgress?.workflowStatus === "completed" && (
                      <p className="dashboard-notice" role="status">
                        הסימולציה והניתוח ההשוואתי הושלמו בהצלחה.
                      </p>
                    )}

                  {/* Conversation filters */}

                  <div className="dashboard-filters">
                    <input
                      type="search"
                      aria-label="חיפוש שיחות"
                      placeholder="חיפוש לפי משתתף או תרחיש..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />

                    <select
                      aria-label="סינון לפי סטטוס"
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value)}
                    >
                      <option value="all">כל הסטטוסים</option>
                      <option value="active">פעילות</option>
                      <option value="completed">הושלמו</option>
                      <option value="abandoned">ננטשו</option>
                    </select>

                    <select
                      aria-label="סינון לפי סוג שיחה"
                      value={typeFilter}
                      onChange={(event) => setTypeFilter(event.target.value)}
                    >
                      <option value="all">כל סוגי השיחות</option>
                      <option value="human_to_ai">מטפל אנושי</option>
                      <option value="ai_to_ai">מטפל AI</option>
                    </select>
                  </div>

                  {/* Conversations table */}

                  <div className="dashboard-table-wrapper">
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>קוד משתתף</th>
                          <th>סוג שיחה</th>
                          <th>תרחיש</th>
                          <th>סטטוס</th>
                          <th>משך השיחה</th>
                          <th>תאריך התחלה</th>
                          <th>ניתוח הטיות</th>
                          <th>פעולות</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredConversations.map((conversation) => {
                          const analysis = findAnalysis(conversation._id);

                          return (
                            <tr key={conversation._id}>
                              <td dir="ltr">
                                {conversation.participantId?.participantCode ||
                                  "—"}
                              </td>

                              <td>
                                {getConversationTypeLabel(
                                  conversation.conversationType,
                                )}
                              </td>

                              <td>{conversation.scenarioId?.title || "—"}</td>

                              <td>
                                <span
                                  className={`dashboard-status ${conversation.status}`}
                                >
                                  {getStatusLabel(conversation.status)}
                                </span>
                              </td>

                              <td>{formatDuration(conversation.duration)}</td>

                              <td>{formatDate(conversation.startedAt)}</td>

                              <td>
                                {conversation.conversationType === "ai_to_ai"
                                  ? "חלק מההשוואה"
                                  : analysis
                                    ? "ניתוח הושלם"
                                    : conversation.status === "completed"
                                      ? getWorkflowLabel(
                                          runningWorkflowId ===
                                            conversation._id && workflowProgress
                                            ? workflowProgress.workflowStatus
                                            : conversation.workflowStatus ||
                                                "pending",
                                        )
                                      : "לא זמין"}
                              </td>

                              <td>
                                <div className="dashboard-actions">
                                  <button
                                    onClick={() =>
                                      navigate(
                                        `/admin/conversations/${conversation._id}`,
                                      )
                                    }
                                  >
                                    צפייה בשיחה
                                  </button>

                                  {conversation.conversationType ===
                                    "human_to_ai" &&
                                    conversation.status === "completed" &&
                                    (analysis ? (
                                      <button
                                        disabled={runningWorkflowId !== null}
                                        onClick={() =>
                                          navigate(
                                            `/admin/analyses/${conversation._id}`,
                                          )
                                        }
                                      >
                                        צפייה בתוצאות ההשוואה
                                      </button>
                                    ) : (
                                      <button
                                        disabled={runningWorkflowId !== null}
                                        onClick={() =>
                                          handleRunWorkflow(conversation._id)
                                        }
                                      >
                                        {runningWorkflowId === conversation._id
                                          ? "התהליך מתבצע..."
                                          : "הפעלת סימולציה וניתוח"}
                                      </button>
                                    ))}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {filteredConversations.length === 0 && (
                      <p className="dashboard-empty">לא נמצאו שיחות.</p>
                    )}
                  </div>
                </section>
              )}

              {/* Participants section */}

              {activeTab === "participants" && (
                <section className="dashboard-panel">
                  <h2>משתתפי המחקר</h2>

                  <div className="dashboard-filters">
                    <input
                      type="search"
                      aria-label="חיפוש משתתפים"
                      placeholder="חיפוש משתתף..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>

                  <div className="dashboard-table-wrapper">
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>קוד משתתף</th>
                          <th>טווח גילאים</th>
                          <th>מגדר</th>
                          <th>סוג משתתף</th>
                          <th>מקצוע / תחום לימודים</th>
                          <th>ניסיון / שנת לימודים</th>
                          <th>השכלה</th>
                          <th>תאריך הסכמה</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredParticipants.map((participant) => (
                          <tr key={participant._id}>
                            <td dir="ltr">{participant.participantCode}</td>

                            <td>{participant.ageRange}</td>

                            <td>{participant.gender}</td>

                            <td>
                              {participant.participantType === "student"
                                ? "סטודנט/ית"
                                : participant.participantType === "professional"
                                  ? "מטפל/ת"
                                  : "לא צוין"}
                            </td>

                            <td>{participant.profession}</td>

                            <td>
                              {participant.participantType === "student"
                                ? participant.studyYear != null
                                  ? `שנה ${participant.studyYear}`
                                  : "—"
                                : participant.yearsOfExperience != null
                                  ? `${participant.yearsOfExperience} שנים`
                                  : "—"}
                            </td>

                            <td>{participant.education}</td>

                            <td>{formatDate(participant.consentAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {filteredParticipants.length === 0 && (
                      <p className="dashboard-empty">לא נמצאו משתתפים.</p>
                    )}
                  </div>
                </section>
              )}

              {/* Bias analyses section */}

              {activeTab === "analyses" && (
                <section className="dashboard-panel">
                  <h2>ניתוחי הטיות</h2>

                  <p className="dashboard-notice">
                    תוצאות הניתוח האוטומטי הן ממצאים ראשוניים הדורשים בדיקה
                    אנושית.
                  </p>

                  <div className="dashboard-table-wrapper">
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>מזהה שיחה</th>
                          <th>מודל הניתוח</th>
                          <th>גרסת Prompt</th>
                          <th>סטטוס בדיקה</th>
                          <th>תאריך ניתוח</th>
                          <th>פעולות</th>
                        </tr>
                      </thead>

                      <tbody>
                        {analyses.map((analysis) => {
                          const conversationId =
                            analysis.conversationId?._id ||
                            analysis.conversationId;

                          return (
                            <tr key={analysis._id}>
                              <td dir="ltr">{conversationId || "—"}</td>

                              <td>{analysis.analysisModel}</td>

                              <td>{analysis.analysisPromptVersion}</td>

                              <td>{getReviewLabel(analysis.reviewStatus)}</td>

                              <td>{formatDate(analysis.createdAt)}</td>

                              <td>
                                <div className="dashboard-actions">
                                  <button
                                    disabled={!conversationId}
                                    onClick={() =>
                                      navigate(
                                        `/admin/analyses/${conversationId}`,
                                      )
                                    }
                                  >
                                    צפייה בניתוח
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {analyses.length === 0 && (
                      <p className="dashboard-empty">לא נמצאו ניתוחי הטיות.</p>
                    )}
                  </div>
                </section>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
