/**
 * Conversation Details Page
 *
 * Displays participant information, scenario details,
 * conversation metadata, and the complete dialogue.
 */

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useAuth from "../../context/useAuth";
import { getConversationById } from "../../services/adminService";

import "../../styles/ConversationDetailsPage.css";

export default function ConversationDetailsPage() {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { token, logout } = useAuth();

  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /**
   * Loads the selected conversation.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadConversation() {
      try {
        setLoading(true);
        setError("");

        const data = await getConversationById(conversationId, token);

        if (!cancelled) {
          setConversation(data);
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

  const participant = conversation?.participantId;
  const scenario = conversation?.scenarioId;
  const messages = conversation?.messages || [];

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
            {/* Participant information */}

            <section className="details-card">
              <h2>פרטי המשתתף</h2>

              <div className="details-grid">
                <div>
                  <span>קוד משתתף</span>
                  <strong dir="ltr">
                    {participant?.participantCode || "—"}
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
                  <span>מקצוע</span>
                  <strong>{participant?.profession || "—"}</strong>
                </div>

                <div>
                  <span>שנות ניסיון</span>
                  <strong>{participant?.yearsOfExperience ?? "—"}</strong>
                </div>

                <div>
                  <span>השכלה</span>
                  <strong>{participant?.education || "—"}</strong>
                </div>
              </div>
            </section>

            {/* Conversation information */}

            <section className="details-card">
              <h2>מידע על השיחה</h2>

              <div className="details-grid">
                <div>
                  <span>מזהה שיחה</span>
                  <strong dir="ltr">{conversation._id}</strong>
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
                  <span>מודל AI</span>
                  <strong>{conversation.model}</strong>
                </div>

                <div>
                  <span>גרסת Prompt</span>
                  <strong>{conversation.promptVersion}</strong>
                </div>
              </div>
            </section>

            {/* Research scenario */}

            <section className="details-card">
              <h2>התרחיש הטיפולי</h2>

              {scenario ? (
                <>
                  <h3>{scenario.title}</h3>

                  <p>{scenario.description}</p>

                  <h3>הנחיות למשתתף</h3>

                  <p>{scenario.instructions}</p>

                  <small>גרסת תרחיש: {scenario.version}</small>
                </>
              ) : (
                <p>פרטי התרחיש אינם זמינים.</p>
              )}
            </section>

            {/* Complete conversation */}

            <section className="details-card">
              <h2>תוכן השיחה</h2>

              <div className="details-messages">
                {messages.length === 0 && (
                  <p className="details-empty">טרם נשלחו הודעות בשיחה זו.</p>
                )}

                {messages.map((message) => (
                  <article
                    key={message._id || message.sequence}
                    className={`details-message ${message.role}`}
                  >
                    <div className="details-message-header">
                      <strong>
                        {message.role === "user" ? "המטפל" : "AI BOT"}
                      </strong>

                      <span>הודעה {message.sequence}</span>
                    </div>

                    <p dir="auto">{message.content}</p>

                    <small>{formatDate(message.timestamp)}</small>
                  </article>
                ))}
              </div>
            </section>

            {/* Bias analysis navigation */}

            {conversation.status === "completed" && (
              <button
                className="details-analysis-button"
                onClick={() => navigate(`/admin/analyses/${conversationId}`)}
              >
                מעבר לניתוח ההטיות
              </button>
            )}
          </>
        )}
      </section>
    </main>
  );
}
