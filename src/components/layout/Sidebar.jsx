import { NavLink, useNavigate } from 'react-router';
import ThemeToggle from './ThemeToggle';
import useSessionsStore from '../../stores/useSessionsStore';
import useInterviewStore from '../../stores/useInterviewStore';
import useAuthStore from '../../stores/useAuthStore';

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const sessions = useSessionsStore((s) => s.sessions);
  const deleteSession = useSessionsStore((s) => s.deleteSession);
  const activeSession = useInterviewStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  function handleDelete(e, sessionId) {
    e.preventDefault();
    e.stopPropagation();
    deleteSession(sessionId);
    if (window.location.pathname.includes(sessionId)) {
      navigate('/dashboard');
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-surface-50 dark:bg-surface-950 flex flex-col transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="px-5 pt-5 pb-4">
          <h1 className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-primary-600 flex items-center justify-center shadow-sm">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-surface-900 dark:text-white">
              Insightful
            </span>
          </h1>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
          <NavItem to="/dashboard" onClose={onClose} label="Dashboard" icon={
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          } />

          <NavItem to="/new" onClose={onClose} label="New Interview" icon={
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          } />

          <NavItem to="/analysis" onClose={onClose} label="Analysis" icon={
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
          } />

          {activeSession && activeSession.status === 'active' && (
            <NavItem to={`/interview/${activeSession.id}`} onClose={onClose} label="Active Interview" icon={
              <span className="w-[18px] h-[18px] flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </span>
            } />
          )}

          {sessions.length > 0 && (
            <div className="pt-5 mt-3">
              <p className="px-3 text-[11px] font-medium text-surface-400 dark:text-surface-500 uppercase tracking-widest mb-2">
                Recent
              </p>
              <div className="space-y-0.5">
                {sessions.slice().reverse().slice(0, 6).map((s) => (
                  <div key={s.id} className="group relative">
                    <NavLink
                      to={`/summary/${s.id}`}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 pr-8 rounded-lg text-[13px] transition-colors ${
                          isActive
                            ? 'bg-white dark:bg-surface-800 text-surface-900 dark:text-white shadow-sm border border-surface-200 dark:border-surface-700'
                            : 'text-surface-500 dark:text-surface-500 hover:text-surface-900 hover:bg-white/60 dark:hover:text-white dark:hover:bg-surface-800/60'
                        }`
                      }
                    >
                      <svg className="w-3.5 h-3.5 flex-shrink-0 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                      <span className="truncate">{s.config?.researchGoal?.slice(0, 26) || 'Interview'}</span>
                    </NavLink>
                    <button
                      onClick={(e) => handleDelete(e, s.id)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 rounded text-surface-400 hover:text-red-500 dark:hover:text-red-400 transition-all"
                      title="Delete interview"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* Footer */}
        <div className="p-3 space-y-2">
          {user && (
            <div className="flex items-center justify-between px-2 py-2 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 shadow-sm">
              <div className="flex items-center gap-2 min-w-0 px-1">
                <span className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
                  {(user.name || user.email).charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-surface-900 dark:text-white truncate">
                    {user.name}
                  </p>
                  <p className="text-[10px] text-surface-400 dark:text-surface-500 truncate">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex-shrink-0 p-1.5 rounded-md text-surface-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                title="Sign out"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          )}
          <div className="px-2">
            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}

function NavItem({ to, label, icon, onClose }) {
  return (
    <NavLink
      to={to}
      onClick={onClose}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
          isActive
            ? 'bg-white dark:bg-surface-800 text-surface-900 dark:text-white shadow-sm border border-surface-200 dark:border-surface-700'
            : 'text-surface-500 dark:text-surface-400 hover:text-surface-900 hover:bg-white/60 dark:hover:text-white dark:hover:bg-surface-800/60'
        }`
      }
    >
      <span className="flex-shrink-0">{icon}</span>
      <span>{label}</span>
    </NavLink>
  );
}
