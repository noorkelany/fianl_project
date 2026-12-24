/**
 * Scenario Page
 *
 * Displays the research scenario and allows
 * the therapist to start a professional conversation.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useResearch from "../../context/useResearch";
import { getActiveScenarios } from "../../services/scenarioService";
import { startConversation } from "../../services/conversationService";
import "../../styles/ScenarioPage.css";

export default function ScenarioPage() {
  const navigate = useNavigate();

  const { participantId, participantToken, setScenarioId, setConversationId } =
    useResearch();

  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  /**
   * Loads the active research scenario.
   */
  useEffect(() => {
    if (!participantId || !participantToken) {
      navigate("/", { replace: true });
      return;
    }

    let cancelled = false;

    async function loadScenario() {
      try {
        const scenarios = await getActiveScenarios();

        if (cancelled) return;

        if (scenarios.length === 0) {
          setError("לא נמצא מקרה טיפולי פעיל.");
          return;
        }

        setScenario(scenarios[0]);
      } catch {
        if (!cancelled) {
          setError("אירעה שגיאה בטעינת המקרה הטיפולי.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadScenario();

    return () => {
      cancelled = true;
    };
  }, [participantId, participantToken, navigate]);

  /**
   * Creates an authenticated research conversation
   * and navigates to the therapist chat page.
   */
  async function handleStartConversation() {
    if (!scenario || !participantId || !participantToken || starting) {
      return;
    }

    setStarting(true);
    setError("");

    try {
      const conversation = await startConversation(
        scenario._id,
        participantToken,
      );

      setScenarioId(scenario._id);
      setConversationId(conversation._id);

      navigate("/chat");
    } catch (error) {
      if (error.response?.status === 401) {
        setError("תוקף ההתחברות פג. יש להתחיל את המחקר מחדש.");
        return;
      }

      setError("אירעה שגיאה בהתחלת השיחה. אנא נסו שוב.");
    } finally {
      setStarting(false);
    }
  }
  return (
    <main className="scenario-page">
      <section className="scenario-card">
        <div className="scenario-progress">
          <p>הכנה לתשאול — שלב 3 מתוך 4</p>

          <div
            className="progress-track"
            role="progressbar"
            aria-label="התקדמות בשלב ההכנה"
            aria-valuenow={3}
            aria-valuemin={0}
            aria-valuemax={4}
          >
            <div className="progress-fill" />
          </div>
        </div>

        <header className="scenario-header">
          <h1>המקרה הטיפולי</h1>
          <p>אנא קראו את המקרה לפני תחילת השיחה.</p>
        </header>

        {loading && (
          <p className="scenario-loading" role="status">
            טוען את המקרה הטיפולי...
          </p>
        )}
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

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <button
          className="primary-button start-chat-button"
          onClick={handleStartConversation}
          disabled={loading || starting || !scenario}
        >
          {starting ? "מכין את הסימולציה..." : "המשך להערכה עצמית מקדימה"}

          {!starting && <span aria-hidden="true">←</span>}
        </button>
      </section>
    </main>
  );
}
