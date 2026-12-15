/**
 * Chat Page
 *
 * Manages the professional dialogue between
 * the therapist and the AI support system.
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
   * Completes the conversation and triggers
   * automatic bias analysis through the backend.
   */
  async function handleEndConversation() {
    if (operationRef.current || loading || completed || messages.length === 0) {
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
          <p>שלב 4 מתוך 4 – שיח מקצועי</p>
        </header>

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
              <h2>תחילת השיחה המקצועית</h2>

              <p>
                ניתן להתחיל את השיחה באמצעות כתיבת הודעה בנוגע למקרה הטיפולי
                המוצג.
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
                {item.role === "user" ? "המטפל/ת" : "AI BOT"}
              </span>

              <p>{item.content}</p>
            </article>
          ))}

          {sending && (
            <div className="ai-typing">
              מערכת הבינה המלאכותית מכינה תשובה...
            </div>
          )}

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
            placeholder="כתבו את ההודעה שלכם כאן..."
            aria-label="הודעה למערכת"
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
