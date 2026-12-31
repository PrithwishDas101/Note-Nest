import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import CreatePage from "./pages/CreatePage.jsx";
import NoteDetailPage from "./pages/NoteDetailPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import BackendWakeOverlay from "./components/BackendWakeOverlay.jsx";
import { API_HEALTH_URL } from "./lib/axios.js";

const App = () => {
  const [backendReady, setBackendReady] = useState(false);

  useEffect(() => {
    let active = true;
    let retryTimer;

    const checkBackend = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        const response = await fetch(API_HEALTH_URL, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (response.ok) {
          if (active) setBackendReady(true);
          return;
        }
      } catch {
        // Render may still be waking the free instance. Keep the app underneath
        // the overlay and retry until the API health endpoint responds.
      }

      if (active) retryTimer = setTimeout(checkBackend, 2200);
    };

    checkBackend();

    return () => {
      active = false;
      clearTimeout(retryTimer);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden scroll-smooth">
      <div data-theme="forest" className="relative z-10 h-full w-full">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/create" element={<CreatePage />} />
            <Route path="/note/:id" element={<NoteDetailPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <BackendWakeOverlay visible={!backendReady} />
    </div>
  );
};

export default App;
