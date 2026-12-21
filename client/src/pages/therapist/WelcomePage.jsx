/**
 * Welcome Page
 *
 * Introduces the simulated patient research
 * and collects the participant's informed consent.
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
    <main className="welcome-page" dir="rtl">
      <section className="welcome-card">
        <header className="welcome-header">
          <h1>מערכת סימולציה לתשאול טיפולי</h1>
          <p>AI Therapy Simulation</p>
        </header>

        <section className="research-introduction">
          <h2>ברוכים הבאים למחקר</h2>

          <p>
            המחקר עוסק בשימוש בבינה מלאכותית ליצירת סימולציות של שיחות טיפוליות,
            במטרה לתרגל מיומנויות תשאול טיפולי ולבחון הבדלים בין דרכי התשאול של
            מטפלים אנושיים ומטפלים מבוססי בינה מלאכותית.
          </p>

          <h3>מה כוללת ההשתתפות במחקר?</h3>

          <ul>
            <li>מילוי שאלון דמוגרפי קצר.</li>

            <li>קריאת תיאור מקרה טיפולי מדומה.</li>

            <li>ניהול שיחה טיפולית עם מטופל מדומה המבוסס על בינה מלאכותית.</li>

            <li>סיום השיחה לאחר השלמת התשאול הטיפולי.</li>
          </ul>

          <p>
            במהלך השיחה אתם מתבקשים לפעול בתפקיד המטפל ולנהל את התשאול בהתאם
            לשיקול דעתכם המקצועי.
          </p>
        </section>

        <section className="research-information">
          <h3>מידע חשוב למשתתפים</h3>

          <p>ההשתתפות במחקר היא מרצון. ניתן להפסיק את ההשתתפות בכל עת.</p>

          <p>המטופל במערכת הוא דמות מדומה ואינו מטופל אמיתי.</p>

          <p>
            המערכת מיועדת לצורכי מחקר ותרגול בלבד ואינה מיועדת למתן טיפול רפואי
            או נפשי בפועל.
          </p>

          <p>
            תוכן השיחה והנתונים הדמוגרפיים יישמרו לצורכי המחקר וניתוח השוואתי,
            הכולל שימוש בכלי בינה מלאכותית.
          </p>

          <p>
            אין להזין שמות, פרטים מזהים או מידע רפואי אישי של מטופלים אמיתיים.
          </p>
        </section>

        <form onSubmit={handleStart}>
          <label className="consent-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              required
            />
            קראתי את המידע ואני מסכים/ה להשתתף במחקר.
          </label>

          <button type="submit" className="primary-button" disabled={!consent}>
            התחלת המחקר
          </button>
        </form>
      </section>
    </main>
  );
}
