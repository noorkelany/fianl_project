import { useState } from "react";
import "../../styles/SelfAssessmentPanel.css";

/**
 * Original questionnaire – version 1.0.
 */
const QUESTIONS_V1 = [
  "אני מרגיש/ה בטוח/ה ביכולתי לנהל תשאול טיפולי.",
  "אני מסוגל/ת לנסח שאלות פתוחות ורלוונטיות.",
  "אני מרגיש/ה בטוח/ה ביכולתי לזהות את צורכי המטופל.",
  "אני מסוגל/ת לזהות מספר דרכי פעולה אפשריות.",
  "אני מביא/ה בחשבון את ההבדלים האישיים בין מטופלים.",
  "אני מרגיש/ה בטוח/ה ביכולתי להתמודד עם מצבים טיפוליים מורכבים.",
  "אני מסוגל/ת לזהות נושאים הדורשים בירור נוסף במהלך השיחה.",
];

/**
 * Adapted CASES questionnaire – version 2.0.
 * Based on Lent et al. (2003) and Applebaum et al. (2024).
 */
const QUESTIONS_V2 = [
  "עד כמה את/ה בטוח/ה ביכולתך לנסח מחדש את דברי המטופל באופן ברור ומדויק?",

  "עד כמה את/ה בטוח/ה ביכולתך לשאול שאלות פתוחות המעודדות את המטופל לשתף ולהרחיב?",

  "עד כמה את/ה בטוח/ה ביכולתך לזהות ולשקף את רגשות המטופל?",

  "עד כמה את/ה בטוח/ה ביכולתך לאפשר למטופל זמן ומרחב לבטא את מחשבותיו ורגשותיו?",

  "עד כמה את/ה בטוח/ה ביכולתך להציע למטופל דרכי פעולה המתאימות למצבו?",

  "עד כמה את/ה בטוח/ה ביכולתך להתאים את תגובתך לצורכי המטופל במהלך השיחה?",

  "עד כמה את/ה בטוח/ה ביכולתך לסייע למטופל לבחון את מחשבותיו, רגשותיו והתנהגותו?",

  "עד כמה את/ה בטוח/ה ביכולתך לעודד את המטופל לדבר לעומק על הקשיים שהוא חווה?",

  "עד כמה את/ה בטוח/ה ביכולתך להחליט כיצד להמשיך את התשאול בהתאם לתשובות המטופל?",

  "עד כמה את/ה בטוח/ה ביכולתך לגבש תמונה ברורה של מצבו הטיפולי של המטופל?",
];

const SCALE_V1 = [
  { value: 1, label: "כלל לא מסכים/ה" },
  { value: 2, label: "לא מסכים/ה" },
  { value: 3, label: "ניטרלי" },
  { value: 4, label: "מסכים/ה" },
  { value: 5, label: "מסכים/ה מאוד" },
];

const SCALE_V2 = [
  { value: 1, label: "כלל לא בטוח/ה" },
  { value: 2, label: "לא בטוח/ה" },
  { value: 3, label: "בטוח/ה במידה בינונית" },
  { value: 4, label: "בטוח/ה" },
  { value: 5, label: "בטוח/ה מאוד" },
];

export default function SelfAssessmentPanel({
  phase,
  busy,
  onSubmit,
  questionnaireVersion = "1.0",
}) {
  const [answers, setAnswers] = useState({});
  const [questionIndex, setQuestionIndex] = useState(0);

  // Select the questionnaire according to the conversation version.
  const isVersion2 = questionnaireVersion === "2.0";

  const questions = isVersion2 ? QUESTIONS_V2 : QUESTIONS_V1;
  const scale = isVersion2 ? SCALE_V2 : SCALE_V1;

  const isPre = phase === "pre_self_assessment";
  const questionKey = `q${questionIndex + 1}`;
  const isLastQuestion = questionIndex === questions.length - 1;

  const allAnswered = questions.every((_, index) => {
    const value = answers[`q${index + 1}`];

    return Number.isInteger(value) && value >= 1 && value <= 5;
  });

  /**
   * Stores the selected answer.
   */
  function handleAnswer(value) {
    setAnswers((previous) => ({
      ...previous,
      [questionKey]: value,
    }));
  }

  /**
   * Submits the completed questionnaire.
   */
  function handleSubmit(event) {
    event.preventDefault();

    if (!busy && isLastQuestion && allAnswered) {
      onSubmit(answers);
    }
  }

  return (
    <section className="self-assessment-panel" dir="rtl">
      {isPre && (
        <span className="assessment-stage">הכנה לתשאול — שלב 3 מתוך 4</span>
      )}

      <h2>{isPre ? "הערכה עצמית לפני התשאול" : "הערכה עצמית לאחר התשאול"}</h2>

      <p>
        {isVersion2
          ? "אנא דרגו את מידת הביטחון שלכם ביכולתכם לבצע את הפעולה הבאה. אין תשובות נכונות או שגויות."
          : "אנא ציינו את מידת הסכמתכם עם ההיגד הבא. אין תשובות נכונות או שגויות."}
      </p>

      <progress
        value={questionIndex + 1}
        max={questions.length}
        aria-label="התקדמות בשאלון"
      />

      <p className="assessment-counter">
        שאלה {questionIndex + 1} מתוך {questions.length}
      </p>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={busy}>
          <legend>{questions[questionIndex]}</legend>

          <div className="assessment-options">
            {scale.map((option) => (
              <label
                key={option.value}
                className={`assessment-option ${
                  answers[questionKey] === option.value ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name={questionKey}
                  value={option.value}
                  checked={answers[questionKey] === option.value}
                  onChange={() => handleAnswer(option.value)}
                />

                <strong>{option.value}</strong>
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="assessment-actions">
          <button
            type="button"
            disabled={questionIndex === 0 || busy}
            onClick={() => setQuestionIndex((index) => index - 1)}
          >
            הקודם
          </button>

          {isLastQuestion ? (
            <button type="submit" disabled={!allAnswered || busy}>
              {busy
                ? "שומר נתונים..."
                : isPre
                  ? "שמירה והמשך למקרה הטיפולי"
                  : "שמירה והמשך"}{" "}
            </button>
          ) : (
            <button
              type="button"
              disabled={!answers[questionKey] || busy}
              onClick={() => setQuestionIndex((index) => index + 1)}
            >
              הבא
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
