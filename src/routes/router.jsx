import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import AppShell from '../components/layout/AppShell';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import SetupPage from '../pages/SetupPage';
import InterviewPage from '../pages/InterviewPage';
import SummaryPage from '../pages/SummaryPage';
import AnalysisPage from '../pages/AnalysisPage';
import ParticipantPage from '../pages/ParticipantPage';
import useAuthStore from '../stores/useAuthStore';

function RequireAuth() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}

const router = createBrowserRouter([
  // Participant flow — no auth, no researcher chrome
  { path: '/i/:sessionId', element: <ParticipantPage /> },

  // Researcher auth
  { path: '/login', element: <LoginPage /> },

  // Researcher workspace (requires auth, wrapped in AppShell)
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'new', element: <SetupPage /> },
          { path: 'interview/:sessionId', element: <InterviewPage /> },
          { path: 'summary/:sessionId', element: <SummaryPage /> },
          { path: 'analysis', element: <AnalysisPage /> },
        ],
      },
    ],
  },

  {
    path: '*',
    element: (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-surface-900 dark:text-white mb-2">Page Not Found</h2>
          <p className="text-surface-500">The page you're looking for doesn't exist.</p>
          <a href="/" className="mt-4 inline-block text-sm text-primary-600 hover:underline">
            Go home
          </a>
        </div>
      </div>
    ),
  },
]);

export default router;
