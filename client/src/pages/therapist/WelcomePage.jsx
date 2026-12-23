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
            במטרה לתרגל מיומנויות תשאול, לבחון את השימוש במשוב מבוסס בינה
            מלאכותית ולהשוות בין דרכי התשאול של מטפלים אנושיים ומטפלי AI.
          </p>

          <h3>מה כוללת ההשתתפות במחקר?</h3>

          <ol>
            <li>מילוי שאלון דמוגרפי קצר.</li>

            <li>קריאת תיאור מקרה טיפולי מדומה.</li>

            <li>ניהול סבב תשאול ראשון עם המטופל המדומה.</li>

            <li>קבלת משוב והמלצות מבוססי AI להמשך התשאול.</li>

            <li>המשך השיחה עם אותו מטופל בסבב השני.</li>

            <li>מילוי רפלקציה עצמית על ההתנסות.</li>

            <li>מילוי שאלון קצר להערכת חוויית השימוש במערכת.</li>

            <li>קבלת משוב מסכם על שני סבבי התשאול.</li>
          </ol>

          <p>
            במהלך השיחה אתם מתבקשים לפעול בתפקיד המטפל ולנהל את התשאול בהתאם
            לשיקול דעתכם המקצועי.
          </p>

          <p>
            בכל סבב יוצג טיימר לניהול זמן השיחה. ניתן לסיים את הסבב לפני תום
            הזמן המומלץ או להפסיק את ההשתתפות במחקר בכל עת.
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
            תוכן השיחות, הנתונים הדמוגרפיים, תשובות השאלונים, הרפלקציה העצמית
            והמשובים יישמרו לצורכי המחקר והניתוח ההשוואתי, הכולל שימוש בכלי בינה
            מלאכותית.
          </p>

          <p>
            המשובים המתקבלים במערכת מיועדים ללמידה ולתרגול בלבד ואינם מהווים
            הערכה מקצועית מוסמכת או תחליף להדרכה קלינית.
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
