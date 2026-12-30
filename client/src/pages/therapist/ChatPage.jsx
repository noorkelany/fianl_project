/**
 * Chat Page
 *
 * Manages the two-round therapeutic interview
 * and all research participation phases.
 */

import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

import useResearch from "../../context/useResearch";
import ResearchPhasePanel from "./ResearchPhasePanel";
import { ScenarioReview } from "./ScenarioPage";
import "../../styles/ChatPage.css";

import {
  getConversationById,
  sendMessage,
  completeFirstRound,
  submitSelfReflection,
  generateIntermediateFeedback,
  startSecondRound,
  completeSecondRound,
  submitPostQuestionnaire,
  generateFinalFeedback,
  abandonConversation,
  endConversation,
  startFirstRound,
  submitPreSelfAssessment,
  submitPostSelfAssessment,
} from "../../services/conversationService";

import { getScenarioById } from "../../services/scenarioService";

export default function ChatPage() {
  const navigate = useNavigate();

  const { conversationId, scenarioId, participantToken, resetResearch } =
    useResearch();

  const [conversation, setConversation] = useState(null);
  const [scenario, setScenario] = useState(null);
  const [scenarioOpen, setScenarioOpen] = useState(true);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");

  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [minimumDuration, setMinimumDuration] = useState(900);
  const [clockOffset, setClockOffset] = useState(0);

  const messagesEndRef = useRef(null);
  const operationRef = useRef(false);
  const leavingRef = useRef(false);

  const messages = conversation?.messages || [];
  const phase = conversation?.currentPhase;
  const currentRound = conversation?.currentRound;
  const isTwoRound = ["2.0", "3.0"].includes(conversation?.protocolVersion);
  const isInterview =
    conversation?.status === "active" &&
    (!isTwoRound || phase === "round_1" || phase === "round_2");

  const activeRound = conversation?.rounds?.find(
    (round) => round.roundNumber === currentRound,
  );

  const roundStartedAt = isTwoRound
    ? activeRound?.startedAt
    : conversation?.startedAt;

  const hasRoundMessages = messages.some(
    (item) =>
      item.role === "user" && (!isTwoRound || item.round === currentRound),
  );

  /**
   * Loads the current conversation and scenario.
   */
  useEffect(() => {
    if (!conversationId || !scenarioId || !participantToken) {
      navigate("/", { replace: true });
      return;
    }

    let cancelled = false;

    async function loadChat() {
      try {
        const [conversationData, scenarioData] = await Promise.all([
          getConversationById(conversationId, participantToken),
          getScenarioById(scenarioId),
        ]);

        if (cancelled) return;

        setConversation(conversationData);
        setScenario(scenarioData);

        setMinimumDuration(conversationData.minimumDurationSeconds ?? 900);

        const serverTime = new Date(conversationData.serverTime).getTime();

        if (Number.isFinite(serverTime)) {
          setClockOffset(serverTime - Date.now());
        }

        setScenarioOpen(conversationData.messages.length === 0);
      } catch (error) {
        if (!cancelled) {
          setError(
            error.response?.status === 401
              ? "תוקף ההתחברות פג."
              : "אירעה שגיאה בטעינת השיחה.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadChat();

    return () => {
      cancelled = true;
    };
  }, [conversationId, scenarioId, participantToken, navigate]);

  /**
   * Redirects completed or abandoned conversations.
   */
  useEffect(() => {
    if (conversation?.status === "completed") {
      navigate("/completion", { replace: true });
    }

    if (conversation?.status === "abandoned") {
      resetResearch();
      navigate("/", { replace: true });
    }
  }, [conversation?.status, navigate, resetResearch]);
  /**
   * Updates the timer for the current interview round.
   */
  useEffect(() => {
    if (!isInterview || !roundStartedAt) {
      setRemainingSeconds(null);
      return;
    }

    const deadline =
      new Date(roundStartedAt).getTime() + minimumDuration * 1000;

    function updateTimer() {
      const serverNow = Date.now() + clockOffset;

      setRemainingSeconds(
        Math.max(0, Math.ceil((deadline - serverNow) / 1000)),
      );
    }

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [isInterview, roundStartedAt, minimumDuration, clockOffset]);

  /**
   * Scrolls to the latest interview message.
   */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, busy, phase]);

  function formatTimer(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(
      2,
      "0",
    )}`;
  }

  /**
   * Executes research actions.
   */
  async function handleAction(action, payload) {
    if (operationRef.current || leavingRef.current || loading) {
      return;
    }

    operationRef.current = true;
    setBusy(action);
    setError("");

    try {
      let updatedConversation;

      switch (action) {
        case "send": {
          const result = await sendMessage(
            conversationId,
            payload,
            participantToken,
          );

          updatedConversation = result.conversation;
          setMessage("");

          if (messages.length === 0) {
            setScenarioOpen(false);
          }

          break;
        }

        case "completeRound":
          updatedConversation = !isTwoRound
            ? await endConversation(conversationId, participantToken)
            : currentRound === 1
              ? await completeFirstRound(conversationId, participantToken)
              : await completeSecondRound(conversationId, participantToken);
          break;
        case "startFirstRound":
          updatedConversation = await startFirstRound(
            conversationId,
            participantToken,
          );

          setScenarioOpen(false);
          break;
        case "preSelfAssessment":
          updatedConversation = await submitPreSelfAssessment(
            conversationId,
            payload,
            participantToken,
          );
          break;

        case "postSelfAssessment":
          updatedConversation = await submitPostSelfAssessment(
            conversationId,
            payload,
            participantToken,
          );
          break;
        case "reflection":
          updatedConversation = await submitSelfReflection(
            conversationId,
            payload,
            participantToken,
          );
          break;

        case "intermediateFeedback":
          updatedConversation = await generateIntermediateFeedback(
            conversationId,
            participantToken,
          );
          break;

        case "startRoundTwo":
          updatedConversation = await startSecondRound(
            conversationId,
            participantToken,
          );
          break;

        case "questionnaire": {
          const result = await submitPostQuestionnaire(
            conversationId,
            payload.answers,
            payload.experience,
            participantToken,
          );

          updatedConversation = result.conversation;
          break;
        }

        case "finalFeedback":
          updatedConversation = await generateFinalFeedback(
            conversationId,
            participantToken,
          );
          break;

        case "finish":
          updatedConversation = await endConversation(
            conversationId,
            participantToken,
          );
          break;

        default:
          return;
      }

      // Do not overwrite a newer conversation state.
      setConversation((previous) => {
        if (previous && previous.__v > updatedConversation.__v) {
          return previous;
        }

        return updatedConversation;
      });
    } catch (error) {
      if (error.response?.status === 401) {
        setError("תוקף ההתחברות פג.");
      } else if (error.response?.status === 429) {
        setError("שירות הבינה המלאכותית אינו זמין כרגע. נסו שוב בהמשך.");
      } else {
        setError("הפעולה נכשלה. אנא נסו שוב.");

        // Restore the current server state after a failed request.
        try {
          const latest = await getConversationById(
            conversationId,
            participantToken,
          );

          setConversation((previous) =>
            previous?.__v > latest.__v ? previous : latest,
          );
        } catch {
          // Keep the current state if recovery fails.
        }
      }
    } finally {
      setBusy("");
      operationRef.current = false;
    }
  }

  /**
   * Allows participants to withdraw from the research.
   */
  async function handleAbandon() {
    if (leavingRef.current || !conversation) return;

    const confirmed = window.confirm("האם ברצונכם להפסיק את ההשתתפות במחקר?");

    if (!confirmed) return;

    leavingRef.current = true;
    setLeaving(true);
    setError("");

    try {
      let updated;

      try {
        updated = await abandonConversation(conversationId, participantToken);
      } catch (error) {
        if (
          error.response?.data?.error !== "Conversation changed. Please retry"
        ) {
          throw error;
        }

        updated = await abandonConversation(conversationId, participantToken);
      }

      setConversation(updated);
    } catch (error) {
      setError("לא הצלחנו לסיים את ההשתתפות. ניתן לנסות שוב או לצאת מהדף.");
    } finally {
      leavingRef.current = false;
      setLeaving(false);
    }
  }

  function handleSendMessage(event) {
    event.preventDefault();

    if (!message.trim() || !isInterview || !scenario) return;

    handleAction("send", message.trim());
  }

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

  /**
   * Displays the therapeutic scenario after the PRE
   * questionnaire and before the first interview round.
   */
  if (phase === "scenario_review" && conversation?.status === "active") {
    return (
      <ScenarioReview
        scenario={scenario}
        starting={!!busy || leaving}
        error={error}
        onStart={() => handleAction("startFirstRound")}
        onLeave={handleAbandon}
      />
    );
  }
  return (
    <main className="chat-page" dir="rtl">
      <section className="chat-container">
        <header className="chat-header">
          <div className="chat-brand">
            <span className="chat-logo" aria-hidden="true">
              AI
            </span>

            <div>
              <h1>AI Therapy Support</h1>

              <p>
                {isInterview && isTwoRound
                  ? `סבב ${currentRound} מתוך 2`
                  : "תהליך המחקר הטיפולי"}
              </p>
            </div>
          </div>
        </header>

        {loading && <p className="chat-loading">טוען את השיחה...</p>}

        {isInterview && remainingSeconds !== null && (
          <section className="chat-timer">
            <div className="timer-content">
              <div>
                <p>
                  {remainingSeconds === 0
                    ? "משך התשאול המומלץ הושג"
                    : "הזמן שנותר למשך התשאול המומלץ"}
                </p>

                <small>ניתן לסיים את הסבב גם לפני תום הזמן.</small>
              </div>

              <strong className="chat-timer-value" dir="ltr">
                {formatTimer(remainingSeconds)}
              </strong>
            </div>

            {minimumDuration > 0 && (
              <progress
                className="timer-progress"
                max={minimumDuration}
                value={Math.min(
                  minimumDuration,
                  Math.max(0, minimumDuration - remainingSeconds),
                )}
                aria-label="התקדמות במשך התשאול המומלץ"
              />
            )}
          </section>
        )}

        {isInterview && scenario && (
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

        {isInterview && (
          <>
            <section
              className="chat-messages"
              aria-label="היסטוריית השיחה"
              aria-live="polite"
            >
              {messages.length === 0 && (
                <p className="chat-empty">התחילו את התשאול עם המטופל המדומה.</p>
              )}

              {messages.map((item, index) => (
                <div
                  className="chat-message-row"
                  key={item._id || item.sequence}
                >
                  {isTwoRound &&
                    (index === 0 ||
                      messages[index - 1].round !== item.round) && (
                      <div className="round-divider">סבב {item.round}</div>
                    )}

                  <article
                    className={`chat-message ${
                      item.role === "user" ? "therapist-message" : "ai-message"
                    }`}
                  >
                    <span className="message-author">
                      {item.role === "user" ? "המטפל/ת" : "מטופל מדומה"}
                    </span>

                    <p>{item.content}</p>
                  </article>
                </div>
              ))}

              {busy === "send" && (
                <div className="ai-typing">המטופל מקליד...</div>
              )}

              <div ref={messagesEndRef} />
            </section>

            <form className="chat-input-form" onSubmit={handleSendMessage}>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="כתבו את ההודעה למטופל..."
                aria-label="הודעה למטופל המדומה"
                rows={3}
                disabled={!!busy || leaving || !scenario}
              />

              <button
                type="submit"
                className="send-message-button"
                disabled={!message.trim() || !!busy || leaving || !scenario}
              >
                {busy === "send" ? "שולח..." : "שליחה"}
              </button>
            </form>

            <button
              className="end-conversation-button"
              disabled={!!busy || leaving || !hasRoundMessages}
              onClick={() => {
                if (window.confirm("האם לסיים את התשאול הנוכחי?")) {
                  handleAction("completeRound");
                }
              }}
            >
              {isTwoRound ? `סיום סבב ${currentRound}` : "סיום השיחה"}
            </button>
          </>
        )}

        {!loading && conversation?.status === "active" && !isInterview && (
          <ResearchPhasePanel
            key={conversation._id}
            conversation={conversation}
            busy={!!busy || leaving}
            onAction={handleAction}
          />
        )}

        {error && (
          <p className="chat-error" role="alert">
            {error}
          </p>
        )}

        <p className="chat-notice">
          המערכת מיועדת לצורכי מחקר בלבד. אין להזין פרטים מזהים של מטופלים
          אמיתיים.
        </p>

        {isTwoRound && conversation?.status === "active" && (
          <button
            className="abandon-research-button"
            disabled={leaving}
            onClick={handleAbandon}
          >
            {leaving ? "מסיים השתתפות..." : "פרישה מהמחקר"}
          </button>
        )}
      </section>
    </main>
  );
}
