/**
 * Admin Login Page
 *
 * Allows authorized administrators to
 * access the research management interface.
 */

import { useState, useRef } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import useAuth from "../../context/useAuth";
import "../../styles/AdminLoginPage.css";

export default function AdminLoginPage() {
  const navigate = useNavigate();

  const { login, isAuthenticated } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loginRef = useRef(false);

  /**
   * Handles administrator authentication.
   */
  async function handleLogin(event) {
    event.preventDefault();

    if (loginRef.current) return;

    setError("");

    if (!username.trim() || !password) {
      setError("יש להזין שם משתמש וסיסמה.");
      return;
    }

    loginRef.current = true;
    setLoading(true);

    try {
      await login(username.trim(), password);

      navigate("/admin/dashboard", {
        replace: true,
      });
    } catch (error) {
      const status = error.response?.status;

      if (status === 401) {
        setError("שם המשתמש או הסיסמה שגויים.");
      } else if (status === 429) {
        setError("בוצעו יותר מדי ניסיונות התחברות. אנא נסו שוב מאוחר יותר.");
      } else {
        setError("אירעה שגיאה בהתחברות למערכת. אנא נסו שוב.");
      }
    } finally {
      setLoading(false);
      loginRef.current = false;
    }
  }

  /**
   * Redirects authenticated administrators.
   */
  if (isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <main className="admin-login-page" dir="rtl">
      <section className="admin-login-card">
        <header className="admin-login-header">
          <h1>AI Therapy Support</h1>
          <h2>ממשק מנהל המחקר</h2>

          <p>התחברו כדי לצפות בנתוני המחקר ובתוצאות ניתוח ההטיות.</p>
        </header>

        <form className="admin-login-form" onSubmit={handleLogin}>
          {/* Username */}

          <div className="admin-form-group">
            <label htmlFor="username">שם משתמש</label>

            <input
              id="username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="הזינו שם משתמש"
              autoComplete="username"
              disabled={loading}
              required
            />
          </div>

          {/* Password */}

          <div className="admin-form-group">
            <label htmlFor="password">סיסמה</label>

            <div className="admin-password-field">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="הזינו סיסמה"
                autoComplete="current-password"
                disabled={loading}
                required
              />

              <button
                type="button"
                className="toggle-password-button"
                onClick={() => setShowPassword((previous) => !previous)}
                disabled={loading}
              >
                {showPassword ? "הסתרה" : "הצגה"}
              </button>
            </div>
          </div>

          {/* Error message */}

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          {/* Login button */}

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading || !username.trim() || !password}
          >
            {loading ? "מתחבר למערכת..." : "התחברות"}
          </button>
        </form>

        <footer className="admin-login-footer">
          הגישה למערכת מיועדת למנהלי מחקר מורשים בלבד.
        </footer>
      </section>
    </main>
  );
}
