import { useState } from "react";
import "../../styles/SelfAssessmentPanel.css";

const QUESTIONS = [
  "אני מרגיש/ה בטוח/ה ביכולתי לנהל תשאול טיפולי.",
  "אני מסוגל/ת לנסח שאלות פתוחות ורלוונטיות.",
  "אני מרגיש/ה בטוח/ה ביכולתי לזהות את צורכי המטופל.",
  "אני מסוגל/ת לזהות מספר דרכי פעולה אפשריות.",
  "אני מביא/ה בחשבון את ההבדלים האישיים בין מטופלים.",
  "אני מרגיש/ה בטוח/ה ביכולתי להתמודד עם מצבים טיפוליים מורכבים.",
  "אני מסוגל/ת לזהות נושאים הדורשים בירור נוסף במהלך השיחה.",
];

const SCALE = [
  { value: 1, label: "כלל לא מסכים/ה" },
  { value: 2, label: "לא מסכים/ה" },
  { value: 3, label: "ניטרלי" },
  { value: 4, label: "מסכים/ה" },
  { value: 5, label: "מסכים/ה מאוד" },
];

export default function SelfAssessmentPanel({ phase, busy, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const [questionIndex, setQuestionIndex] = useState(0);

  const isPre = phase === "pre_self_assessment";
  const questionKey = `q${questionIndex + 1}`;
  const isLastQuestion = questionIndex === QUESTIONS.length - 1;

  const allAnswered = QUESTIONS.every((_, index) =>
    Number.isInteger(answers[`q${index + 1}`]),
  );

  function handleAnswer(value) {
    setAnswers((previous) => ({
      ...previous,
      [questionKey]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!busy && isLastQuestion && allAnswered) {
      onSubmit(answers);
    }
  }

  return (
    <section className="self-assessment-panel" dir="rtl">
      {isPre && (
        <span className="assessment-stage">הכנה לתשאול — שלב 4 מתוך 4</span>
      )}
      <h2>{isPre ? "הערכה עצמית לפני התשאול" : "הערכה עצמית לאחר התשאול"}</h2>

      <p>
        אנא ציינו את מידת הסכמתכם עם ההיגד הבא. אין תשובות נכונות או שגויות.
      </p>

      <progress
        value={questionIndex + 1}
        max={QUESTIONS.length}
        aria-label="התקדמות בשאלון"
      />

      <p className="assessment-counter">
        שאלה {questionIndex + 1} מתוך {QUESTIONS.length}
      </p>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={busy}>
          <legend>{QUESTIONS[questionIndex]}</legend>

          <div className="assessment-options">
            {SCALE.map((option) => (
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
              {busy ? "שומר נתונים..." : isPre ? "התחלת התשאול" : "שמירה והמשך"}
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
