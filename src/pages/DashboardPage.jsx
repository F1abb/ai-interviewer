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
      <div className="max-w-5xl mx-auto px-6 py-10 animate-fade-in">
        {/* Greeting */}
        <div className="mb-10">
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your research workspace
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10 stagger-children">
          <StatCard label="Total Interviews" value={totalInterviews} />
          <StatCard label="Total Messages" value={totalMessages} />
          <StatCard label="Active" value={activeSession?.status === 'active' ? 1 : 0} />
        </div>

        {/* Quick actions */}
        <div className="mb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => navigate('/new')}
              className="text-left p-5 rounded-2xl bg-muted/40 hover:bg-muted transition-all duration-300 group"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="w-9 h-9 rounded-xl bg-background flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <svg className="w-[18px] h-[18px] text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </span>
                <h3 className="text-sm font-semibold text-foreground">New Interview</h3>
              </div>
              <p className="text-[12px] text-muted-foreground">
                Configure a research session and generate a participant link
              </p>
            </button>

            <button
              onClick={() => navigate('/analysis')}
              className="text-left p-5 rounded-2xl bg-muted/40 hover:bg-muted transition-all duration-300 group"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="w-9 h-9 rounded-xl bg-background flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <svg className="w-[18px] h-[18px] text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                  </svg>
                </span>
                <h3 className="text-sm font-semibold text-foreground">Cross-Interview Analysis</h3>
              </div>
              <p className="text-[12px] text-muted-foreground">
                Detect patterns and themes across multiple interviews
              </p>
            </button>
          </div>
        </div>

        {/* Sessions list */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">
            Interviews ({completedSessions.length})
          </h2>

          {completedSessions.length === 0 ? (
            <div className="rounded-2xl bg-muted/40 p-10 text-center">
              <p className="text-sm text-muted-foreground">
                No interviews yet. Create your first one to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-1 stagger-children">
              {completedSessions.map((s) => (
                <div
                  key={s.id}
                  className="group flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-muted/60 transition-all duration-200"
                >
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => navigate(`/summary/${s.id}`)}
                      className="block w-full text-left"
                    >
                      <p className="text-sm font-medium text-foreground truncate">
                        {s.config?.researchGoal || 'Untitled interview'}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{formatDate(s.startedAt)}</span>
                        <span>•</span>
                        <span className="capitalize">{s.config?.interviewType || 'interview'}</span>
                        <span>•</span>
                        <span>{s.messages?.length || 0} messages</span>
                      </div>
                    </button>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <button
                      onClick={() => copyParticipantLink(s.id)}
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
                      title="Copy participant link"
                    >
                      {copiedId === s.id ? 'Copied!' : 'Copy link'}
                    </button>
                    <button
                      onClick={() => navigate(`/summary/${s.id}`)}
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
                    >
                      View
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Delete this interview? This cannot be undone.')) {
                          deleteSession(s.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive transition-colors"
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
    <div className="p-5 rounded-2xl bg-muted/40 hover:bg-muted transition-colors duration-300">
      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest">
        {label}
      </p>
      <p className="mt-2 text-3xl font-semibold text-foreground tabular-nums tracking-tight">
        {value}
      </p>
    </div>
  );
}
