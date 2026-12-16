/**
 * Application Entry Point
 *
 * Initializes React, routing, and global context providers.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";

import ResearchProvider from "./context/ResearchProvider";
import AuthProvider from "./context/AuthProvider";

import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <ResearchProvider>
          <App />
        </ResearchProvider>
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
);
