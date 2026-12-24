import { useEffect, useState } from "react";
import { Sun, Moon, Monitor } from "lucide-react";

import "../../styles/ThemeControl.css";

const STORAGE_KEY = "therapy-theme";

const THEMES = [
  {
    value: "light",
    label: "מצב בהיר",
    icon: Sun,
  },
  {
    value: "dark",
    label: "מצב כהה",
    icon: Moon,
  },
  {
    value: "system",
    label: "לפי הגדרות המכשיר",
    icon: Monitor,
  },
];

export default function ThemeControl() {
  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEY);

      return ["light", "dark", "system"].includes(savedTheme)
        ? savedTheme
        : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function applyTheme() {
      const activeTheme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;

      document.documentElement.dataset.theme = activeTheme;
    }

    applyTheme();

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The theme still works without local storage.
    }

    media.addEventListener("change", applyTheme);

    return () => {
      media.removeEventListener("change", applyTheme);
    };
  }, [theme]);

  return (
    <div className="theme-switcher-shell">
      <div className="theme-switcher" role="group" aria-label="מצב תצוגה">
        {THEMES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className={`theme-option ${theme === value ? "active" : ""}`}
            title={label}
            aria-label={label}
            aria-pressed={theme === value}
            onClick={() => setTheme(value)}
          >
            <Icon size={19} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
