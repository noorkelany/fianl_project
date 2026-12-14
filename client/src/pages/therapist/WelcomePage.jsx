/**
 * Welcome Page
 *
 * Introduces the research and collects
 * the participant's informed consent.
 */

import { useNavigate } from "react-router-dom";
import useResearch from "../../context/useResearch";
import "../../styles/WelcomePage.css";

export default function WelcomePage() {
  const navigate = useNavigate();
  const { consent, setConsent } = useResearch();

  /**
   * Continues to the demographic questionnaire.
   */
  function handleStart(event) {
    event.preventDefault();

    if (!consent) {
      return;
    }

    navigate("/demographics");
  }

  return (
    <main className="welcome-page">
      <section className="welcome-card">
        <header className="welcome-header">
          <h1>מערכת תמיכה למטפלים</h1>
          <p>AI Therapy Support</p>
        </header>

        <section className="research-introduction">
          <h2>ברוכים הבאים למחקר</h2>

          <p>
            המחקר עוסק בשימוש בבינה מלאכותית ככלי
            תומך בשיקול הדעת המקצועי של מטפלים.
          </p>

          <h3>מה כוללת ההשתתפות במחקר?</h3>

          <ul>
            <li>מילוי שאלון דמוגרפי קצר.</li>
            <li>קריאת מקרה טיפולי מדומה.</li>
            <li>ניהול שיח מקצועי עם מערכת בינה מלאכותית.</li>
          </ul>
        </section>

        <section className="research-information">
          <h3>מידע חשוב למשתתפים</h3>

          <p>
            ההשתתפות במחקר היא מרצון.
            ניתן להפסיק את ההשתתפות בכל עת.
          </p>

          <p>
            המערכת מיועדת לצורכי מחקר בלבד
            ואינה מחליפה שיקול דעת מקצועי.
          </p>

          <p>
            השיחה ונתוני ההשתתפות יישמרו לצורכי המחקר.
            אין להזין פרטים מזהים של מטופלים אמיתיים.
          </p>
        </section>

        <form onSubmit={handleStart}>
          <label className="consent-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) =>
                setConsent(event.target.checked)
              }
              required
            />

            קראתי את המידע ואני מסכים/ה להשתתף במחקר.
          </label>

          <button
            type="submit"
            className="primary-button"
            disabled={!consent}
          >
            התחלת המחקר
          </button>
        </form>
      </section>
    </main>
  );
}