import { useState } from "react";
import SelfAssessmentPanel from "./SelfAssessmentPanel";

/**
 * UEQ-S questionnaire.
 * Official Hebrew version.
 * Schrepp et al. (2017).
 */
const UEQS_QUESTIONS = [
  {
    key: "q1",
    negative: "מכשילות",
    positive: "תומכות",
  },
  {
    key: "q2",
    negative: "מסובכים",
    positive: "קלים",
  },
  {
    key: "q3",
    negative: "לא יעיל",
    positive: "יעיל",
  },
  {
    key: "q4",
    negative: "מבלבלים",
    positive: "ברורים",
  },
  {
    key: "q5",
    negative: "משעממים",
    positive: "מלהיבים",
  },
  {
    key: "q6",
    negative: "לא מעניינים",
    positive: "מעניינים",
  },
  {
    key: "q7",
    negative: "שגרתיים",
    positive: "פורצי דרך",
  },
  {
    key: "q8",
    negative: "רגילים",
    positive: "בחזית החדשנות",
  },
];

/**
 * Displays AI-generated feedback.
 */
function FeedbackCard({ feedback }) {
  if (!feedback) return null;

  const sections = [
    {
      title: "חוזקות",
      items: feedback.strengths,
    },
    {
      title: "נקודות לשיפור",
      items: feedback.improvements,
    },
    {
      title: "שאלות מומלצות",
      items: feedback.suggestedQuestions,
    },
  ];

  return (
    <div className="research-feedback">
      <p className="feedback-summary">{feedback.summary}</p>

      {sections.map((section) => (
        <section className="feedback-card" key={section.title}>
          <h3>{section.title}</h3>

          <ul>
            {(section.items || []).map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Manages the research phases outside
 * the therapeutic interview rounds.
 */
export default function ResearchPhasePanel({ conversation, busy, onAction }) {
  // Self-reflection answers.
  const [reflection, setReflection] = useState({
    strengths: "",
    missingTopics: "",
    plannedImprovements: "",
  });

  // UEQ-S questionnaire answers.
  const [answers, setAnswers] = useState({});

  const phase = conversation.currentPhase;

  // Count valid questionnaire answers.
  const answeredCount = UEQS_QUESTIONS.filter(({ key }) => {
    const value = answers[key];

    return Number.isInteger(value) && value >= 1 && value <= 7;
  }).length;

  const allAnswered = answeredCount === UEQS_QUESTIONS.length;

  /**
   * PRE and POST self-assessment phases.
   */
  if (phase === "pre_self_assessment" || phase === "post_self_assessment") {
    return (
      <SelfAssessmentPanel
        key={phase}
        phase={phase}
        busy={busy}
        questionnaireVersion={
          conversation.selfAssessmentVersion ??
          conversation.preSelfAssessment?.questionnaireVersion ??
          "1.0"
        }
        onSubmit={(answers) =>
          onAction(
            phase === "pre_self_assessment"
              ? "preSelfAssessment"
              : "postSelfAssessment",
            answers,
          )
        }
      />
    );
  }

  /**
   * Self-reflection phase.
   */
  if (phase === "self_reflection") {
    const fields = [
      {
        key: "strengths",
        label: "מה לדעתך עשית היטב במהלך שני הסבבים?",
      },
      {
        key: "missingTopics",
        label: "אילו נושאים עדיין דורשים בירור מעמיק יותר?",
      },
      {
        key: "plannedImprovements",
        label: "מה היית רוצה לשפר בתשאולים עתידיים?",
      },
    ];

    return (
      <section className="research-phase-panel">
        <h2>רפלקציה עצמית</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onAction("reflection", reflection);
          }}
        >
          {fields.map((field) => (
            <label key={field.key} className="reflection-field">
              {field.label}

              <textarea
                required
                maxLength={2000}
                rows={4}
                disabled={busy}
                value={reflection[field.key]}
                onChange={(event) =>
                  setReflection((previous) => ({
                    ...previous,
                    [field.key]: event.target.value,
                  }))
                }
              />
            </label>
          ))}

          <button
            type="submit"
            className="phase-button"
            disabled={
              busy || !Object.values(reflection).every((value) => value.trim())
            }
          >
            שמירה והמשך
          </button>
        </form>
      </section>
    );
  }

  /**
   * Intermediate feedback generation.
   */
  if (phase === "generating_feedback") {
    return (
      <section className="research-phase-panel">
        <h2>משוב על הסבב הראשון</h2>

        <button
          className="phase-button"
          disabled={busy}
          onClick={() => onAction("intermediateFeedback")}
        >
          {busy ? "מנתח את השיחה..." : "קבלת משוב"}
        </button>
      </section>
    );
  }

  /**
   * Intermediate feedback display.
   */
  if (phase === "intermediate_feedback") {
    return (
      <section className="research-phase-panel">
        <h2>משוב ביניים</h2>

        <FeedbackCard feedback={conversation.intermediateFeedback} />

        <button
          className="phase-button"
          disabled={busy}
          onClick={() => onAction("startRoundTwo")}
        >
          המשך לסבב השני
        </button>
      </section>
    );
  }

  /**
   * UEQ-S user experience questionnaire.
   */
  if (phase === "post_questionnaire") {
    return (
      <section className="research-phase-panel ueqs-panel" dir="rtl">
        {/* Questionnaire header */}
        <header className="ueqs-header">
          <h2>שאלון חוויית משתמש – UEQ-S</h2>

          <p>
            בכל שורה בחרו את הנקודה הקרובה ביותר לתיאור שמתאים לחוויית השימוש
            שלכם במערכת. הנקודה האמצעית מייצגת עמדה ניטרלית.
          </p>
        </header>

        {/* Questionnaire progress */}
        <div className="ueqs-progress">
          <progress
            value={answeredCount}
            max={UEQS_QUESTIONS.length}
            aria-label="התקדמות בשאלון"
          />

          <p aria-live="polite">
            נענו {answeredCount} מתוך {UEQS_QUESTIONS.length} שאלות
          </p>
        </div>

        {/* Questionnaire form */}
        <form
          onSubmit={(event) => {
            event.preventDefault();

            if (!busy && allAnswered) {
              onAction("questionnaire", { answers });
            }
          }}
        >
          <div className="ueqs-questions">
            {UEQS_QUESTIONS.map(({ key, negative, positive }, index) => (
              <fieldset key={key} className="ueqs-question" disabled={busy}>
                <legend className="ueqs-question-number">
                  שאלה {index + 1}
                </legend>

                {/* Negative to positive scale */}
                <div className="ueqs-scale-row" dir="ltr">
                  <span className="ueqs-label ueqs-negative" dir="rtl">
                    {negative}
                  </span>

                  {/* Seven response options */}
                  <div className="ueqs-scale-options">
                    {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                      <label
                        key={value}
                        className={
                          answers[key] === value
                            ? "ueqs-option selected"
                            : "ueqs-option"
                        }
                      >
                        <span className="ueqs-option-number">{value}</span>
                        <input
                          type="radio"
                          name={key}
                          value={value}
                          required
                          checked={answers[key] === value}
                          aria-label={`${negative} עד ${positive}, ${value} מתוך 7`}
                          onChange={() =>
                            setAnswers((previous) => ({
                              ...previous,
                              [key]: value,
                            }))
                          }
                        />

                        <span className="ueqs-circle" aria-hidden="true" />
                      </label>
                    ))}
                  </div>

                  <span className="ueqs-label ueqs-positive" dir="rtl">
                    {positive}
                  </span>
                </div>
              </fieldset>
            ))}
          </div>

          {/* Submit questionnaire */}
          <div className="ueqs-actions">
            <button
              type="submit"
              className="phase-button"
              disabled={busy || !allAnswered}
            >
              {busy ? "שומר נתונים..." : "שליחת השאלון"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  /**
   * Final feedback phase.
   */
  if (phase === "final_feedback") {
    return (
      <section className="research-phase-panel">
        <h2>משוב מסכם</h2>

        {conversation.finalFeedback?.generatedAt ? (
          <>
            <FeedbackCard feedback={conversation.finalFeedback} />

            <button
              className="phase-button"
              disabled={busy}
              onClick={() => onAction("finish")}
            >
              סיום המחקר
            </button>
          </>
        ) : (
          <button
            className="phase-button"
            disabled={busy}
            onClick={() => onAction("finalFeedback")}
          >
            {busy ? "מייצר משוב..." : "קבלת משוב סופי"}
          </button>
        )}
      </section>
    );
  }

  return null;
}
