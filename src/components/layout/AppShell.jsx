import { useState } from 'react';
import { Outlet } from 'react-router';
import Sidebar from './Sidebar';
import useTheme from '../../hooks/useTheme';

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useTheme();

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:p-3 lg:pl-0">
        <header className="lg:hidden flex items-center gap-3 px-4 h-12 border-b border-surface-100 dark:border-surface-800 bg-white dark:bg-surface-950">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1 -ml-1 rounded-md hover:bg-surface-100 dark:hover:bg-surface-800"
          >
            <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
          <span className="text-sm font-semibold text-surface-900 dark:text-white">Insightful</span>
        </header>

        <main className="flex-1 min-h-0 flex flex-col bg-white dark:bg-surface-900 lg:border lg:border-surface-200 lg:dark:border-surface-800 lg:rounded-2xl lg:shadow-sm overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
