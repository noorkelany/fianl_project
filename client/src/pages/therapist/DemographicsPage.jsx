/**
 * Demographics Page
 *
 * Collects participant demographic information
 * and registers the participant in the research system.
 */

import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";

import useResearch from "../../context/useResearch";
import { createParticipant } from "../../services/participantService";

import "../../styles/DemographicsPage.css";

export default function DemographicsPage() {
  const navigate = useNavigate();

  const {
    consent,
    participantId,
    setParticipantId,
    setParticipantCode,
    setParticipantToken,
  } = useResearch();

  const [formData, setFormData] = useState({
    ageRange: "",
    gender: "",
    profession: "",
    yearsOfExperience: "",
    education: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * Updates a demographic form field.
   */
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setError("");
  }

  /**
   * Registers the participant and continues to the scenario.
   */
  async function handleSubmit(event) {
    event.preventDefault();

    if (!consent || isLoading || participantId) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const result = await createParticipant({
        ...formData,
        yearsOfExperience: Number(formData.yearsOfExperience),
        consent: true,
      });

      // Verify that the server returned an authentication token.
      if (!result.token) {
        throw new Error("Participant token is missing");
      }

      // Store participant session information.
      setParticipantId(result.participantId);
      setParticipantCode(result.participantCode);
      setParticipantToken(result.token);

      navigate("/scenario", { replace: true });
    } catch {
      setError("אירעה שגיאה בשמירת הנתונים. אנא נסו שוב.");
    } finally {
      setIsLoading(false);
    }
  }

  // Prevent access without research consent.
  if (!consent) {
    return <Navigate to="/" replace />;
  }

  // Prevent duplicate registration within the current session.
  if (participantId) {
    return <Navigate to="/scenario" replace />;
  }

  return (
    <main className="demographics-page">
      <section className="demographics-card">
        <header className="demographics-header">
          <span>שלב 2 מתוך 4</span>

          <div className="research-progress">
            <div className="research-progress-fill" />
          </div>

          <h1>שאלון דמוגרפי</h1>

          <p>אנא מלאו את הפרטים הבאים לצורך המחקר.</p>
        </header>

        <form className="demographics-form" onSubmit={handleSubmit}>
          <fieldset disabled={isLoading}>
            <div className="form-group">
              <label htmlFor="ageRange">טווח גילאים</label>

              <select
                id="ageRange"
                name="ageRange"
                value={formData.ageRange}
                onChange={handleChange}
                required
              >
                <option value="">נא לבחור</option>
                <option value="18-29">18–29</option>
                <option value="30-39">30–39</option>
                <option value="40-49">40–49</option>
                <option value="50-59">50–59</option>
                <option value="60+">60 ומעלה</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="gender">מגדר</label>

              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                required
              >
                <option value="">נא לבחור</option>
                <option value="Male">גבר</option>
                <option value="Female">אישה</option>
                <option value="Other">אחר</option>
                <option value="Prefer not to say">מעדיף/ה שלא לציין</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="profession">מקצוע</label>

              <select
                id="profession"
                name="profession"
                value={formData.profession}
                onChange={handleChange}
                required
              >
                <option value="">נא לבחור</option>
                <option value="Psychologist">פסיכולוג/ית</option>
                <option value="Social Worker">עובד/ת סוציאלי/ת</option>
                <option value="Psychiatrist">פסיכיאטר/ית</option>
                <option value="Psychotherapist">פסיכותרפיסט/ית</option>
                <option value="Occupational Therapist">מרפא/ה בעיסוק</option>
                <option value="Other">אחר</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="yearsOfExperience">שנות ניסיון מקצועי</label>

              <input
                id="yearsOfExperience"
                name="yearsOfExperience"
                type="number"
                min="0"
                max="80"
                step="1"
                value={formData.yearsOfExperience}
                onChange={handleChange}
                placeholder="מספר שנות ניסיון"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="education">רמת השכלה</label>

              <select
                id="education"
                name="education"
                value={formData.education}
                onChange={handleChange}
                required
              >
                <option value="">נא לבחור</option>
                <option value="Bachelor's degree">תואר ראשון</option>
                <option value="Master's degree">תואר שני</option>
                <option value="Doctorate">דוקטורט</option>
                <option value="Other">אחר</option>
              </select>
            </div>
          </fieldset>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="primary-button" disabled={isLoading}>
            {isLoading ? "שומר נתונים..." : "המשך למקרה הטיפולי"}
          </button>
        </form>
      </section>
    </main>
  );
}
