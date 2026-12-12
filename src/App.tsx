import { useState, useCallback } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import IntroScreen from "@/components/IntroScreen";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import InboxPage from "./pages/InboxPage";
import SentPage from "./pages/SentPage";
import ComposePage from "./pages/ComposePage";
import KeysPage from "./pages/KeysPage";
import SecurityPage from "./pages/SecurityPage";
import SimulationPage from "./pages/SimulationPage";
import TimelinePage from "./pages/TimelinePage";
import DraftsPage from "./pages/DraftsPage";
import ThreatEnginePage from "./pages/ThreatEnginePage";
import ProfilePage from "./pages/ProfilePage";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const [introComplete, setIntroComplete] = useState(false);
  const handleIntroComplete = useCallback(() => setIntroComplete(true), []);

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      {!introComplete && <IntroScreen onComplete={handleIntroComplete} />}
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/auth" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Dashboard />}>
              <Route index element={<InboxPage />} />
              <Route path="sent" element={<SentPage />} />
              <Route path="compose" element={<ComposePage />} />
              <Route path="drafts" element={<DraftsPage />} />
              <Route path="keys" element={<KeysPage />} />
              <Route path="security" element={<SecurityPage />} />
              
              <Route path="simulation" element={<SimulationPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="timeline" element={<TimelinePage />} />
              <Route path="threats" element={<ThreatEnginePage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
