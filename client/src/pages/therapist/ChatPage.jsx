/**
 * Chat Page
 *
 * Manages the therapeutic interview between
 * a human therapist and a simulated AI patient.
 */
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import useResearch from "../../context/useResearch";
import "../../styles/ChatPage.css";

import {
  getConversationById,
  sendMessage,
  endConversation,
} from "../../services/conversationService";

import { getScenarioById } from "../../services/scenarioService";

export default function ChatPage() {
  const navigate = useNavigate();
  const { conversationId, scenarioId, participantToken } = useResearch();

  const [scenarioOpen, setScenarioOpen] = useState(true);
  const [scenario, setScenario] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [timerDeadline, setTimerDeadline] = useState(null);

  const canEndConversation = remainingSeconds === 0;

  const messagesEndRef = useRef(null);
  const operationRef = useRef(false);

  /**
   * Loads the conversation and its research scenario.
   */
  useEffect(() => {
    if (!conversationId || !scenarioId || !participantToken) {
      navigate("/", { replace: true });
      return;
    }

    let cancelled = false;

    async function loadChat() {
      try {
        const [conversation, scenarioData] = await Promise.all([
          getConversationById(conversationId, participantToken),
          getScenarioById(scenarioId),
        ]);

        if (cancelled) return;

        if (conversation.status === "completed") {
          navigate("/completion", { replace: true });
          return;
        }

        if (conversation.status !== "active") {
          setError("השיחה אינה פעילה.");
          return;
        }

        setMessages(conversation.messages);
        setScenario(scenarioData);
        // Calculate the remaining time using the server clock.
        const startedAt = new Date(conversation.startedAt).getTime();
        const serverTime = new Date(conversation.serverTime).getTime();

        const minimumDuration = conversation.minimumDurationSeconds * 1000;

        const remainingTime = Math.max(
          0,
          startedAt + minimumDuration - serverTime,
        );

        setTimerDeadline(Date.now() + remainingTime);
        setRemainingSeconds(Math.ceil(remainingTime / 1000));
      } catch (error) {
        if (cancelled) return;

        if (error.response?.status === 401) {
          setError("תוקף ההתחברות פג. יש להתחיל את המחקר מחדש.");
          return;
        }

        setError("אירעה שגיאה בטעינת השיחה.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadChat();

    return () => {
      cancelled = true;
    };
  }, [conversationId, scenarioId, participantToken, navigate]);

  /**
   * Automatically scrolls to the latest message.
   */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, sending]);

  /**
   * Updates the remaining interview time every second.
   */
  useEffect(() => {
    if (timerDeadline === null || completed) {
      return;
    }

    function updateTimer() {
      const remaining = Math.max(
        0,
        Math.ceil((timerDeadline - Date.now()) / 1000),
      );

      setRemainingSeconds(remaining);
    }

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [timerDeadline, completed]);

  /**
   * Formats seconds as MM:SS.
   */
  function formatTimer(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(
      2,
      "0",
    )}`;
  }
  /**
   * Sends a therapist message to the backend
   * and updates the conversation history.
   */
  async function handleSendMessage(event) {
    event.preventDefault();

    const content = message.trim();

    if (!content || operationRef.current || loading || !scenario || completed) {
      return;
    }

    operationRef.current = true;
    setSending(true);
    setError("");

    try {
      const result = await sendMessage(
        conversationId,
        content,
        participantToken,
      );

      setMessages(result.conversation.messages);
      setMessage("");

      // Collapse the scenario after the first successful exchange.
      if (messages.length === 0) {
        setScenarioOpen(false);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        setError("תוקף ההתחברות פג. יש להתחיל את המחקר מחדש.");
        return;
      }

      setError("שליחת ההודעה נכשלה. אנא נסו שוב.");
    } finally {
      setSending(false);
      operationRef.current = false;
    }
  }

  /**
   * Completes the therapeutic interview
   * and navigates to the completion page.
   */
  async function handleEndConversation() {
    if (operationRef.current || loading || completed || messages.length === 0) {
      return;
    }

    if (!canEndConversation) {
      window.alert("ניתן לסיים את השיחה לאחר 15 דקות לפחות.");
      return;
    }

    if (messages.length === 0) {
      window.alert("יש לשלוח לפחות הודעה אחת.");
      return;
    }

    const confirmed = window.confirm("האם אתם בטוחים שברצונכם לסיים את השיחה?");

    if (!confirmed) return;

    operationRef.current = true;
    setEnding(true);
    setError("");

    try {
      await endConversation(conversationId, participantToken);

      setCompleted(true);
      navigate("/completion", { replace: true });
    } catch (error) {
      if (
        error.response?.data?.error ===
        "Minimum conversation duration not reached"
      ) {
        setError("טרם חלף משך התשאול המינימלי.");
        return;
      }
      if (error.response?.status === 401) {
        setError("תוקף ההתחברות פג. יש להתחיל את המחקר מחדש.");
        return;
      }

      setError("אירעה שגיאה בסיום השיחה. אנא נסו שוב.");
    } finally {
      setEnding(false);
      operationRef.current = false;
    }
  }

  /**
   * Sends a message using Enter.
   * Shift + Enter creates a new line.
   */
  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSendMessage(event);
    }
  }

  return (
    <main className="chat-page" dir="rtl">
      <section className="chat-container">
        {/* Chat header */}

        <header className="chat-header">
          <h1>AI Therapy Support</h1>
          <p>שלב 4 מתוך 4 – תשאול טיפולי</p>
        </header>

        {remainingSeconds !== null && (
          <section
            className={`chat-timer ${
              canEndConversation ? "chat-timer-completed" : ""
            }`}
          >
            <p>
              {canEndConversation
                ? "משך התשאול המומלץ הושג"
                : "הזמן שנותר למשך התשאול המומלץ"}
            </p>

            <strong className="chat-timer-value" dir="ltr">
              {formatTimer(remainingSeconds)}
            </strong>

            <small>ניתן לסיים את השיחה בכל עת או להמשיך בתשאול.</small>
          </section>
        )}
        {/* Research scenario */}

        {scenario && (
          <details
            className="chat-scenario"
            open={scenarioOpen}
            onToggle={(event) => setScenarioOpen(event.currentTarget.open)}
          >
            <summary>המקרה הטיפולי</summary>

            <h3>{scenario.title}</h3>
            <p>{scenario.description}</p>
            <p>{scenario.instructions}</p>
          </details>
        )}

        {/* Conversation messages */}

        <section
          className="chat-messages"
          aria-label="היסטוריית השיחה"
          aria-live="polite"
        >
          {loading && <p className="chat-loading">טוען את השיחה...</p>}

          {!loading && scenario && messages.length === 0 && (
            <div className="chat-empty">
              <h2>תחילת התשאול הטיפולי</h2>

              <p>
                לפניכם מטופל מדומה. התחילו את השיחה באמצעות שאלות שיעזרו לכם
                להבין את מצבו, רגשותיו והקשיים שהוא חווה.
              </p>
            </div>
          )}

          {messages.map((item) => (
            <article
              key={item._id || item.sequence}
              className={`chat-message ${
                item.role === "user" ? "therapist-message" : "ai-message"
              }`}
            >
              <span className="message-author">
                {item.role === "user" ? "המטפל/ת" : "מטופל מדומה"}
              </span>

              <p>{item.content}</p>
            </article>
          ))}

          <div ref={messagesEndRef}></div>
        </section>

        {/* Error message */}

        {error && (
          <p className="chat-error" role="alert">
            {error}
          </p>
        )}

        {/* Message input */}

        <form className="chat-input-form" onSubmit={handleSendMessage}>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="כתבו את ההודעה למטופל כאן..."
            aria-label="הודעה למטופל המדומה"
            rows={3}
            disabled={loading || sending || ending || !scenario || completed}
          />

          <button
            type="submit"
            className="send-message-button"
            disabled={
              !message.trim() ||
              loading ||
              sending ||
              ending ||
              !scenario ||
              completed
            }
          >
            {sending ? "שולח..." : "שליחה"}
          </button>
        </form>

        {/* Research notice */}

        <p className="chat-notice">
          המערכת מיועדת לצורכי מחקר בלבד. אין להזין פרטים מזהים של מטופלים
          אמיתיים.
        </p>

        {/* End conversation */}

        <button
          type="button"
          className="end-conversation-button"
          onClick={handleEndConversation}
          disabled={
            loading || sending || ending || completed || messages.length === 0
          }
        >
          {ending ? "מסיים את השיחה..." : "סיום השיחה"}
        </button>
      </section>
    </main>
  );
}
