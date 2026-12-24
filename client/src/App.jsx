/**
 * Application Routes
 *
 * Defines therapist and administrator routes.
 */

import { Routes, Route, Navigate } from "react-router-dom";

// Therapist pages.

import WelcomePage from "./pages/therapist/WelcomePage";
import DemographicsPage from "./pages/therapist/DemographicsPage";
import ScenarioPage from "./pages/therapist/ScenarioPage";
import ChatPage from "./pages/therapist/ChatPage";
import CompletionPage from "./pages/therapist/CompletionPage";
import ThemeControl from "./components/common/ThemeControl";
// Administrator pages.
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import ConversationDetailsPage from "./pages/admin/ConversationDetailsPage";
import BiasAnalysisPage from "./pages/admin/BiasAnalysisPage";
import ResearchAnalyticsPage from "./pages/admin/ResearchAnalyticsPage";
// Protected routes.
import ProtectedRoute from "./components/admin/ProtectedRoute";

export default function App() {
  return (
    <>
      <ThemeControl />
      <Routes>
        {/* Therapist routes */}
        <Route path="/" element={<WelcomePage />} />

        <Route path="/demographics" element={<DemographicsPage />} />

        <Route path="/scenario" element={<ScenarioPage />} />

        <Route path="/chat" element={<ChatPage />} />

        <Route path="/completion" element={<CompletionPage />} />

        {/* Administrator login */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected administrator routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/conversations/:conversationId"
          element={
            <ProtectedRoute>
              <ConversationDetailsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/analyses/:conversationId"
          element={
            <ProtectedRoute>
              <BiasAnalysisPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute>
              <ResearchAnalyticsPage />
            </ProtectedRoute>
          }
        />
        {/* Default administrator route */}
        <Route
          path="/admin"
          element={<Navigate to="/admin/dashboard" replace />}
        />

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
