import { useNavigate } from 'react-router';
import { useState } from 'react';
import useAuthStore from '../stores/useAuthStore';
import useSessionsStore from '../stores/useSessionsStore';
import useInterviewStore from '../stores/useInterviewStore';

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const sessions = useSessionsStore((s) => s.sessions);
  const deleteSession = useSessionsStore((s) => s.deleteSession);
  const activeSession = useInterviewStore((s) => s.session);
  const [copiedId, setCopiedId] = useState(null);

  const completedSessions = sessions.slice().reverse();
  const totalInterviews = completedSessions.length;
  const totalMessages = completedSessions.reduce(
    (sum, s) => sum + (s.messages?.length || 0),
    0
  );

  function copyParticipantLink(sessionId) {
    const url = `${window.location.origin}/i/${sessionId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(sessionId);
      setTimeout(() => setCopiedId(null), 1800);
    });
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Greeting */}
        <div className="mb-10">
          <h1 className="text-xl font-semibold text-surface-900 dark:text-white tracking-tight">
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </h1>
          <p className="mt-1 text-sm text-surface-400 dark:text-surface-500">
            Your research workspace
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
          <StatCard label="Total Interviews" value={totalInterviews} />
          <StatCard label="Total Messages" value={totalMessages} />
          <StatCard label="Active" value={activeSession?.status === 'active' ? 1 : 0} />
        </div>

        {/* Quick actions */}
        <div className="mb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => navigate('/new')}
              className="text-left p-5 rounded-2xl border border-surface-200 dark:border-surface-700 hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-sm transition-all group"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center group-hover:bg-primary-100 dark:group-hover:bg-primary-900/30 transition-colors">
                  <svg className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </span>
                <h3 className="text-sm font-semibold text-surface-900 dark:text-white">New Interview</h3>
              </div>
              <p className="text-[12px] text-surface-500 dark:text-surface-400">
                Configure a research session and generate a participant link
              </p>
            </button>

            <button
              onClick={() => navigate('/analysis')}
              className="text-left p-5 rounded-2xl border border-surface-200 dark:border-surface-700 hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-sm transition-all group"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center group-hover:bg-primary-100 dark:group-hover:bg-primary-900/30 transition-colors">
                  <svg className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5" />
                  </svg>
                </span>
                <h3 className="text-sm font-semibold text-surface-900 dark:text-white">Cross-Interview Analysis</h3>
              </div>
              <p className="text-[12px] text-surface-500 dark:text-surface-400">
                Detect patterns and themes across multiple interviews
              </p>
            </button>
          </div>
        </div>

        {/* Sessions list */}
        <div>
          <h2 className="text-sm font-semibold text-surface-700 dark:text-surface-300 mb-3">
            Interviews ({completedSessions.length})
          </h2>

          {completedSessions.length === 0 ? (
            <div className="border border-dashed border-surface-200 dark:border-surface-700 rounded-2xl p-8 text-center">
              <p className="text-sm text-surface-500 dark:text-surface-400">
                No interviews yet. Create your first one to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {completedSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 p-4 rounded-xl border border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => navigate(`/summary/${s.id}`)}
                      className="block w-full text-left"
                    >
                      <p className="text-sm font-medium text-surface-900 dark:text-white truncate">
                        {s.config?.researchGoal || 'Untitled interview'}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-surface-400 dark:text-surface-500">
                        <span>{formatDate(s.startedAt)}</span>
                        <span>•</span>
                        <span className="capitalize">{s.config?.interviewType || 'interview'}</span>
                        <span>•</span>
                        <span>{s.messages?.length || 0} messages</span>
                      </div>
                    </button>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => copyParticipantLink(s.id)}
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                      title="Copy participant link"
                    >
                      {copiedId === s.id ? 'Copied!' : 'Copy link'}
                    </button>
                    <button
                      onClick={() => navigate(`/summary/${s.id}`)}
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                    >
                      View
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Delete this interview? This cannot be undone.')) {
                          deleteSession(s.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      title="Delete"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="p-4 rounded-xl border border-surface-200 dark:border-surface-700">
      <p className="text-[11px] font-medium text-surface-400 dark:text-surface-500 uppercase tracking-widest">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-surface-900 dark:text-white tabular-nums">
        {value}
      </p>
    </div>
  );
}
