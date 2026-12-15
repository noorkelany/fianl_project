/**
 * Admin Dashboard Page
 *
 * Displays research statistics, participants,
 * conversations, and bias analysis results.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../context/useAuth";

import {
  getStatistics,
  getParticipants,
  getConversations,
  getAnalyses,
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

  const [activeTab, setActiveTab] = useState("conversations");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [exporting, setExporting] = useState(false);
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

    return matchesSearch && matchesStatus;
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

  /**
   * Changes the displayed dashboard section.
   */
  function changeTab(tab) {
    setActiveTab(tab);
    setSearch("");
    setStatusFilter("all");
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
        format === "json" ? await exportJSON(token) : await exportCSV(token);

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      const date = new Date().toISOString().slice(0, 10);

      link.href = url;
      link.download = `research-data-${date}.${format}`;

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
          <span>שלום, {admin?.username}</span>

          <button className="dashboard-logout" onClick={handleLogout}>
            התנתקות
          </button>
        </div>
      </header>

      <section className="dashboard-content">
        {loading && <p className="dashboard-loading">טוען את נתוני המחקר...</p>}

        {error && (
          <p className="dashboard-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && statistics && (
          <>
            {/* Research statistics */}

            <section className="dashboard-statistics">
              <article className="stat-card">
                <h3>משתתפים</h3>
                <strong>{statistics.participants.total}</strong>
              </article>

              <article className="stat-card">
                <h3>כלל השיחות</h3>
                <strong>{statistics.conversations.total}</strong>
              </article>

              <article className="stat-card">
                <h3>שיחות שהושלמו</h3>
                <strong>{statistics.conversations.completed}</strong>
              </article>

              <article className="stat-card">
                <h3>שיחות פעילות</h3>
                <strong>{statistics.conversations.active}</strong>
              </article>

              <article className="stat-card">
                <h3>ניתוחי הטיות</h3>
                <strong>{statistics.analyses.total}</strong>
              </article>

              <article className="stat-card">
                <h3>ניתוחים הממתינים לבדיקה</h3>
                <strong>{statistics.analyses.pendingReviews}</strong>
              </article>
            </section>
            {/* Research data export */}

            <section className="dashboard-export">
              <div>
                <h2>ייצוא נתוני המחקר</h2>

                <p>הורדת כלל נתוני המחקר לצורך ניתוח ועיבוד.</p>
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

            {/* Navigation tabs */}

            <nav className="dashboard-tabs">
              <button
                className={activeTab === "conversations" ? "active" : ""}
                onClick={() => changeTab("conversations")}
              >
                שיחות המחקר
              </button>

              <button
                className={activeTab === "participants" ? "active" : ""}
                onClick={() => changeTab("participants")}
              >
                משתתפים
              </button>

              <button
                className={activeTab === "analyses" ? "active" : ""}
                onClick={() => changeTab("analyses")}
              >
                ניתוחי הטיות
              </button>
            </nav>

            {/* Conversations section */}

            {activeTab === "conversations" && (
              <section className="dashboard-panel">
                <h2>שיחות המחקר</h2>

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
                </div>

                <div className="dashboard-table-wrapper">
                  <table className="dashboard-table">
                    <thead>
                      <tr>
                        <th>קוד משתתף</th>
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
                              {analysis
                                ? "קיים"
                                : conversation.status === "completed"
                                  ? "טרם זמין"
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

                                {conversation.status === "completed" && (
                                  <button
                                    onClick={() =>
                                      navigate(
                                        `/admin/analyses/${conversation._id}`,
                                      )
                                    }
                                  >
                                    ניתוח הטיות
                                  </button>
                                )}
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
                        <th>מקצוע</th>
                        <th>שנות ניסיון</th>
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
                          <td>{participant.profession}</td>
                          <td>{participant.yearsOfExperience}</td>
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
    </main>
  );
}
