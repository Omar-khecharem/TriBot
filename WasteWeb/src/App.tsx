import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from './layouts/AppShell';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { DetectionsPage } from './pages/DetectionsPage';
import { ReviewPage } from './pages/ReviewPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OperationsProvider } from './context/OperationsContext';
import { LiveOperationsProvider } from './context/LiveOperationsContext';
import { useAuth } from './context/AuthContext';
import { ToastViewport } from './components/ui/ToastViewport';

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })),
);

const SystemMonitorPage = lazy(() =>
  import('./pages/SystemMonitorPage').then((module) => ({ default: module.SystemMonitorPage })),
);

function PageFallback() {
  return (
    <div className="flex min-h-[420px] items-center justify-center">
      <div className="flex items-center gap-3 text-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em]">Preparing workspace</span>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function LoginRoute() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <OperationsProvider>
                <LiveOperationsProvider>
                  <AppShell />
                </LiveOperationsProvider>
              </OperationsProvider>
            </RequireAuth>
          }
        >
          <Route index element={<OverviewPage />} />
          <Route path="live" element={<Navigate to="/" replace />} />
          <Route path="detections" element={<DetectionsPage />} />
          <Route path="review" element={<ReviewPage />} />
          <Route
            path="analytics"
            element={
              <Suspense fallback={<PageFallback />}>
                <AnalyticsPage />
              </Suspense>
            }
          />
          <Route
            path="system"
            element={
              <Suspense fallback={<PageFallback />}>
                <SystemMonitorPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <ToastViewport />
    </>
  );
}
