import { useState } from "react";
import SelfAssessmentPanel from "./SelfAssessmentPanel";

const UMUX_QUESTIONS = [
  "יכולות המערכת עונות על הדרישות שלי.",
  "השימוש במערכת הוא חוויה מתסכלת.",
  "המערכת קלה לשימוש.",
  "אני נדרש/ת להשקיע זמן רב מדי בתיקון דברים במערכת.",
];

function FeedbackCard({ feedback }) {
  if (!feedback) return null;

  const sections = [
    { title: "חוזקות", items: feedback.strengths },
    { title: "נקודות לשיפור", items: feedback.improvements },
    { title: "שאלות מומלצות", items: feedback.suggestedQuestions },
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

export default function ResearchPhasePanel({ conversation, busy, onAction }) {
  const [reflection, setReflection] = useState({
    strengths: "",
    missingTopics: "",
    plannedImprovements: "",
  });

  const [answers, setAnswers] = useState({});
  const [experience, setExperience] = useState({
    feedbackUsefulness: null,
    patientRealism: null,
    suggestions: "",
  });
  const [questionIndex, setQuestionIndex] = useState(0);

  const phase = conversation.currentPhase;
  const questionKey = `q${questionIndex + 1}`;
  const answeredCount = Object.keys(answers).length;

  // PRE and POST self-assessment phases.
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
  // Self-reflection phase.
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

  // Intermediate feedback generation.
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

  // Intermediate feedback display.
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

  // UMUX questionnaire.
  if (phase === "post_questionnaire") {
    const experienceQuestions = [
      "באיזו מידה המלצות ה-AI סייעו לך לדייק את התשאול בסבב השני?",
      "באיזו מידה השיחה עם המטופל המדומה הרגישה מציאותית?",
      "מה היית מציע/ה לשפר במערכת?",
    ];

    const isUMUX = questionIndex < 4;
    const isOpenQuestion = questionIndex === 6;

    const experienceKey =
      questionIndex === 4 ? "feedbackUsefulness" : "patientRealism";

    const selectedValue = isUMUX
      ? answers[questionKey]
      : experience[experienceKey];

    return (
      <section className="research-phase-panel">
        <h2>
          {isUMUX
            ? "שאלון חוויית שימוש – UMUX"
            : "שאלות נוספות על חוויית השימוש"}
        </h2>

        <progress value={questionIndex + 1} max={7} />

        <p>שאלה {questionIndex + 1} מתוך 7</p>

        <h3>
          {isUMUX
            ? UMUX_QUESTIONS[questionIndex]
            : experienceQuestions[questionIndex - 4]}
        </h3>

        {isOpenQuestion ? (
          <label className="reflection-field">
            תשובה חופשית (לא חובה)
            <textarea
              rows={5}
              maxLength={2000}
              disabled={busy}
              value={experience.suggestions}
              placeholder="כתבו את ההצעות שלכם כאן..."
              onChange={(event) =>
                setExperience((previous) => ({
                  ...previous,
                  suggestions: event.target.value,
                }))
              }
            />
          </label>
        ) : (
          <>
            <div className="questionnaire-scale">
              {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={busy}
                  aria-pressed={selectedValue === value}
                  className={
                    selectedValue === value
                      ? "scale-button selected"
                      : "scale-button"
                  }
                  onClick={() => {
                    if (isUMUX) {
                      setAnswers((previous) => ({
                        ...previous,
                        [questionKey]: value,
                      }));
                    } else {
                      setExperience((previous) => ({
                        ...previous,
                        [experienceKey]: value,
                      }));
                    }
                  }}
                >
                  {value}
                </button>
              ))}
            </div>

            <div className="scale-labels">
              <span>{isUMUX ? "כלל לא מסכים/ה" : "כלל לא"}</span>

              <span>{isUMUX ? "מסכים/ה מאוד" : "במידה רבה מאוד"}</span>
            </div>
          </>
        )}

        <div className="questionnaire-navigation">
          <button
            className="phase-button"
            disabled={busy || questionIndex === 0}
            onClick={() => setQuestionIndex((previous) => previous - 1)}
          >
            הקודם
          </button>

          {questionIndex < 6 ? (
            <button
              className="phase-button"
              disabled={busy || !selectedValue}
              onClick={() => setQuestionIndex((previous) => previous + 1)}
            >
              הבא
            </button>
          ) : (
            <button
              className="phase-button"
              disabled={
                busy ||
                answeredCount !== 4 ||
                !experience.feedbackUsefulness ||
                !experience.patientRealism
              }
              onClick={() =>
                onAction("questionnaire", {
                  answers,
                  experience,
                })
              }
            >
              {busy ? "שומר..." : "שליחת השאלון"}
            </button>
          )}
        </div>
      </section>
    );
  }

  // Final feedback phase.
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
