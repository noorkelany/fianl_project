/**
 * Completion Page
 *
 * Displays a confirmation message after
 * the research conversation has ended.
 */

import { useNavigate } from "react-router-dom";
import useResearch from "../../context/useResearch";
import "../../styles/CompletionPage.css";

export default function CompletionPage() {
  const navigate = useNavigate();

  const { participantCode, resetResearch } = useResearch();

  /**
   * Clears the research session and returns
   * to the welcome page.
   */
  function handleReturnHome() {
    resetResearch();
    navigate("/", { replace: true });
  }

  return (
    <main className="completion-page" dir="rtl">
      <section className="completion-card">
        <div className="completion-icon" aria-hidden="true">
          ✓
        </div>
        <h1>תודה על השתתפותכם במחקר!</h1>

        <p className="completion-description">
          השיחה המקצועית הסתיימה בהצלחה. אנו מודים לכם על הזמן שהקדשתם ועל
          תרומתכם למחקר.
        </p>

        <section className="completion-information">
          <h2>השתתפותכם במחקר הסתיימה</h2>

          <p>הנתונים שנאספו במהלך השיחה נשמרו לצורך המחקר.</p>
        </section>

        {participantCode && (
          <section className="participant-code">
            <p>קוד המשתתף שלכם</p>

            <strong dir="ltr">{participantCode}</strong>
          </section>
        )}

        <button
          className="primary-button completion-button"
          onClick={handleReturnHome}
        >
          חזרה לדף הראשי
        </button>
      </section>
    </main>
  );
}
