/**
 * Application Entry Point
 *
 * Initializes React, routing, and global context providers.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import ResearchProvider from "./context/ResearchProvider";
import AuthProvider from "./context/AuthProvider";

import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ResearchProvider>
          <App />
        </ResearchProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);