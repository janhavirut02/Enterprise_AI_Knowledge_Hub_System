import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation
} from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import UploadDocument from "./pages/UploadDocument";
import DocumentRepository from "./pages/DocumentRepository";
import VoiceSearch from "./pages/VoiceSearch";
import AIChat from "./pages/AIChat";
import DocumentSummary from "./pages/DocumentSummary";
import SemanticSearch from "./pages/SemanticSearch";
import Analytics from "./pages/Analytics";
import ManageEmployees from "./pages/ManageEmployees";


function AppContent() {

  const location = useLocation();

  // Hide Navbar on Login page
  const hideNavbar = location.pathname === "/login";

  return (
    <>
      {!hideNavbar && <Navbar />}

      <Routes>

        {/* Open website → Login page */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Login Page */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Upload Document */}
       <Route
          path="/upload"
          element={
            <ProtectedRoute allowedRoles={["Admin"]}>
              <UploadDocument />
            </ProtectedRoute>
          }
        />

        {/* Document Repository */}
        <Route
          path="/documents"
          element={
            <ProtectedRoute>
              <DocumentRepository />
            </ProtectedRoute>
          }
        />

        {/* Voice Search */}
        <Route
          path="/voice"
          element={
            <ProtectedRoute>
              <VoiceSearch />
            </ProtectedRoute>
          }
        />

        {/* AI Chatbot */}
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <AIChat />
            </ProtectedRoute>
          }
        />

        {/* AI Document Summary */}
        <Route
          path="/summary"
          element={
            <ProtectedRoute>
              <DocumentSummary />
            </ProtectedRoute>
          }
        />

        {/* Semantic Search */}
        <Route
          path="/semantic-search"
          element={
            <ProtectedRoute>
              <SemanticSearch />
            </ProtectedRoute>
          }
        />

        {/* Analytics */}
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          }
        />

        {/* Manage Employees */}
        <Route
          path="/manage-employees"
          element={
            <ProtectedRoute allowedRoles={["Admin"]}>
              <ManageEmployees />
            </ProtectedRoute>
          }
        />

      </Routes>
    </>
  );
}


function App() {

  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}


export default App;