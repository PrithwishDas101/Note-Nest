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
  const [backendChecking, setBackendChecking] = useState(true);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let active = true;
    let retryTimer;
    let timeoutTimer;
    let attempts = 0;

    const checkBackend = async () => {
      if (!active) return;
      setBackendChecking(true);
      const controller = new AbortController();
      timeoutTimer = setTimeout(() => controller.abort(), 12000);

      try {
        const response = await fetch(API_HEALTH_URL, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.ok) {
          if (active) {
            setBackendReady(true);
            setBackendChecking(false);
          }
          return;
        }
      } catch {
        // The API may be waking up or temporarily unavailable.
      } finally {
        clearTimeout(timeoutTimer);
      }

      if (!active) return;
      attempts += 1;
      setBackendReady(false);
      setBackendChecking(false);
      retryTimer = setTimeout(checkBackend, attempts < 4 ? 5000 : 30000);
    };

    checkBackend();

    return () => {
      active = false;
      clearTimeout(retryTimer);
      clearTimeout(timeoutTimer);
    };
  }, [retryToken]);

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
      <BackendWakeOverlay
        visible={!backendReady}
        checking={backendChecking}
        onRetry={() => { setBackendReady(false); setBackendChecking(true); setRetryToken((value) => value + 1); }}
      />
    </div>
  );
};

export default App;
