import { createBrowserRouter } from 'react-router';
import AppShell from '../components/layout/AppShell';
import SetupPage from '../pages/SetupPage';
import InterviewPage from '../pages/InterviewPage';
import SummaryPage from '../pages/SummaryPage';
import AnalysisPage from '../pages/AnalysisPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <SetupPage /> },
      { path: 'interview/:sessionId', element: <InterviewPage /> },
      { path: 'summary/:sessionId', element: <SummaryPage /> },
      { path: 'analysis', element: <AnalysisPage /> },
      {
        path: '*',
        element: (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-surface-900 dark:text-white mb-2">Page Not Found</h2>
              <p className="text-surface-500">The page you're looking for doesn't exist.</p>
            </div>
          </div>
        ),
      },
    ],
  },
]);

export default router;
