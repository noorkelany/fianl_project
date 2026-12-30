/**
 * Scenario Page
 *
 * Prepares the research conversation before
 * the PRE self-assessment questionnaire.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import useResearch from "../../context/useResearch";
import { getActiveScenarios } from "../../services/scenarioService";
import { startConversation } from "../../services/conversationService";

import "../../styles/ScenarioPage.css";

export default function ScenarioPage() {
  const navigate = useNavigate();

  const {
    participantId,
    participantToken,
    conversationId,
    setScenarioId,
    setConversationId,
  } = useResearch();

  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  /**
   * Prepares the conversation without displaying
   * the therapeutic scenario.
   */
  useEffect(() => {
    if (!participantId || !participantToken) {
      navigate("/", { replace: true });
      return;
    }

    // Continue an existing research conversation.
    if (conversationId) {
      navigate("/chat", { replace: true });
      return;
    }

    let cancelled = false;

    async function prepareConversation() {
      try {
        const scenarios = await getActiveScenarios();

        if (cancelled) return;

        if (scenarios.length === 0) {
          setError("לא נמצא מקרה טיפולי פעיל.");
          return;
        }

        const scenario = scenarios[0];

        const conversation = await startConversation(
          scenario._id,
          participantToken,
        );

        if (cancelled) return;

        setScenarioId(scenario._id);
        setConversationId(conversation._id);
      } catch (error) {
        if (cancelled) return;

        if (error.response?.status === 401) {
          setError("תוקף ההתחברות פג. יש להתחיל את המחקר מחדש.");
          return;
        }

        setError("אירעה שגיאה בהכנת השאלון.");
      }
    }

    prepareConversation();

    return () => {
      cancelled = true;
    };
  }, [
    participantId,
    participantToken,
    conversationId,
    setScenarioId,
    setConversationId,
    navigate,
    attempt,
  ]);

  return (
    <main className="scenario-page" dir="rtl">
      {error ? (
        <section className="scenario-card">
          <p className="error-message" role="alert">
            {error}
          </p>

          <button
            className="primary-button"
            onClick={() => {
              setError("");
              setAttempt((previous) => previous + 1);
            }}
          >
            נסו שוב
          </button>
        </section>
      ) : (
        <p className="scenario-loading" role="status">
          מכין את שאלון ההערכה העצמית...
        </p>
      )}
    </main>
  );
}

/**
 * Displays the therapeutic scenario after
 * completing the PRE self-assessment.
 */
export function ScenarioReview({
  scenario,
  starting,
  error,
  onStart,
  onLeave,
}) {
  return (
    <main className="scenario-page" dir="rtl">
      <section className="scenario-card">
        {/* Research progress */}
        <div className="scenario-progress">
          <p>הכנה לתשאול — שלב 4 מתוך 4</p>

          <div
            className="progress-track"
            role="progressbar"
            aria-label="התקדמות בשלב ההכנה"
            aria-valuenow={4}
            aria-valuemin={0}
            aria-valuemax={4}
          >
            <div className="progress-fill" />
          </div>
        </div>

        {/* Scenario header */}
        <header className="scenario-header">
          <h1>המקרה הטיפולי</h1>

          <p>
            קראו את המקרה בקצב שלכם. הטיימר יתחיל רק בלחיצה על ״התחלת השיחה״.
          </p>
        </header>

        {/* Scenario information */}
        {scenario && (
          <>
            <section className="scenario-description">
              <h2>{scenario.title}</h2>
              <p>{scenario.description}</p>
            </section>

            <section className="scenario-instructions">
              <h2>הנחיות למשתתפים</h2>
              <p>{scenario.instructions}</p>
            </section>
          </>
        )}

        {/* Error message */}
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        {/* Start the first interview round */}
        <button
          className="primary-button start-chat-button"
          onClick={onStart}
          disabled={starting || !scenario}
        >
          {starting ? "מתחיל את השיחה..." : "התחלת השיחה"}

          {!starting && <span aria-hidden="true">←</span>}
        </button>

        {/* Research withdrawal */}
        <button
          className="abandon-research-button"
          disabled={starting}
          onClick={onLeave}
        >
          פרישה מהמחקר
        </button>
      </section>
    </main>
  );
}
