/**
 * Welcome Page
 *
 * Introduces the research process and collects
 * the participant's informed consent.
 */

import { useNavigate } from "react-router-dom";
import useResearch from "../../context/useResearch";
import "../../styles/WelcomePage.css";

const RESEARCH_STEPS = [
  {
    title: "פרטי רקע",
    description: "מילוי שאלון דמוגרפי קצר.",
  },
  {
    title: "הערכה עצמית מקדימה",
    description: "מילוי שאלון קצר להערכת מיומנויות התשאול.",
  },
  {
    title: "היכרות עם המקרה וסבב תשאול ראשון",
    description: "קריאת המקרה הטיפולי וניהול שיחה עם המטופל המדומה.",
  },
  {
    title: "משוב ביניים וסבב שני",
    description: "קבלת המלצות מבוססות AI והמשך התשאול.",
  },
  {
    title: "רפלקציה והערכה עצמית",
    description: "בחינת ההתנסות ומילוי שאלון הערכה עצמית חוזר.",
  },
  {
    title: "סיום המחקר",
    description: "מילוי שאלון חוויית שימוש וקבלת משוב מסכם.",
  },
];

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
      <div className="welcome-container">
        <header className="welcome-header">
          <div className="welcome-logo" aria-hidden="true">
            AI
          </div>

          <div className="welcome-brand">
            <span dir="ltr">AI Therapy Support</span>

            <h1>מערכת סימולציה לתשאול טיפולי</h1>
          </div>
        </header>

        <div className="welcome-grid">
          {/* Research introduction */}

          <section className="research-introduction">
            <h2>ברוכים הבאים למחקר</h2>

            <p>
              המחקר עוסק בשימוש בבינה מלאכותית ליצירת סימולציות של שיחות
              טיפוליות, לתרגול מיומנויות תשאול, לבחינת משוב מבוסס AI ולהשוואה
              בין דרכי התשאול של מטפלים אנושיים ומטפלי AI.
            </p>

            <p>המחקר מיועד למטפלים, לאנשי מקצוע ולסטודנטים מהתחום הטיפולי.</p>

            <h3>תהליך ההשתתפות במחקר</h3>

            <ol className="research-steps">
              {RESEARCH_STEPS.map((step, index) => (
                <li className="research-step" key={step.title}>
                  <span className="step-number">{index + 1}</span>

                  <div className="step-content">
                    <h4>{step.title}</h4>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="research-timing">
              <p>
                במהלך השיחה אתם מתבקשים לפעול בתפקיד המטפל בהתאם לשיקול דעתכם
                המקצועי.
              </p>

              <p>
                בכל סבב יוצג טיימר. ניתן לסיים את הסבב לפני תום הזמן המומלץ או
                להפסיק את ההשתתפות בכל עת.
              </p>
            </div>
          </section>

          {/* Research information and consent */}

          <section className="research-information">
            <h2>מידע חשוב למשתתפים</h2>

            <p className="information-description">
              אנא קראו את המידע הבא לפני תחילת המחקר.
            </p>

            <ul className="information-list">
              <li>ההשתתפות במחקר היא מרצון. ניתן להפסיק את ההשתתפות בכל עת.</li>

              <li>המטופל במערכת הוא דמות מדומה ואינו מטופל אמיתי.</li>

              <li>
                המערכת מיועדת לצורכי מחקר ותרגול בלבד ואינה מיועדת למתן טיפול
                רפואי או נפשי בפועל.
              </li>

              <li>
                תוכן השיחות, הנתונים הדמוגרפיים, תשובות השאלונים, הרפלקציה
                העצמית והמשובים יישמרו לצורכי המחקר והניתוח ההשוואתי, הכולל
                שימוש בכלי בינה מלאכותית.
              </li>

              <li>
                המשובים מיועדים ללמידה ולתרגול בלבד ואינם מהווים הערכה מקצועית
                מוסמכת או תחליף להדרכה קלינית.
              </li>

              <li>
                אין להזין שמות, פרטים מזהים או מידע רפואי אישי של מטופלים
                אמיתיים.
              </li>
            </ul>

            <form className="welcome-consent-form" onSubmit={handleStart}>
              <label className="consent-label">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  required
                />

                <span>קראתי את המידע ואני מסכים/ה להשתתף במחקר.</span>
              </label>

              <button
                type="submit"
                className="primary-button welcome-start-button"
                disabled={!consent}
              >
                התחלת המחקר
                <span aria-hidden="true">←</span>
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
