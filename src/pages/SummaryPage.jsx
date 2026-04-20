import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import useSessionsStore from '../stores/useSessionsStore';
import useSettingsStore from '../stores/useSettingsStore';
import { initGemini } from '../services/gemini';
import { analyzeSingleInterview } from '../services/analyzer';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { TAG_CATEGORIES, PRIORITY_COLORS } from '../utils/constants';
import { getTagInfo } from '../services/tagger';
import { exportInterviewPdf } from '../utils/exportPdf';
import { exportTranscriptCsv, exportInsightsCsv } from '../utils/exportCsv';

function ConfidenceBar({ value }) {
 const percent = Math.round((value ?? 0) * 100);
 return (
 <div className="flex items-center gap-2 mt-1">
 <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
 <div
 className="h-full rounded-full bg-primary transition-all"
 style={{ width: `${percent}%` }}
 />
 </div>
 <span className="text-xs font-medium text-muted-foreground tabular-nums">
 {percent}%
 </span>
 </div>
 );
}

function SectionHeading({ children }) {
  return (
    <h2 className="text-sm font-semibold text-foreground mb-3">
      {children}
    </h2>
  );
}

function ExpandableQuotes({ quotes }) {
 const [open, setOpen] = useState(false);
 if (!quotes || quotes.length === 0) return null;

 return (
 <div className="mt-3">
 <button
 onClick={() => setOpen(!open)}
 className="text-xs font-medium text-primary hover:underline focus:outline-none"
 >
 {open ? 'Hide' : 'Show'} {quotes.length} supporting quote{quotes.length !== 1 ? 's' : ''}
 </button>
 {open && (
 <ul className="mt-2 space-y-1.5">
 {quotes.map((q, i) => (
 <li
 key={i}
 className="text-sm italic text-muted-foreground border-l-2 border-primary/40 pl-3"
 >
 &ldquo;{q}&rdquo;
 </li>
 ))}
 </ul>
 )}
 </div>
 );
}

function LoadingSkeleton() {
 return (
 <div className="max-w-5xl mx-auto p-6">
 <div className="flex flex-col items-center justify-center gap-4 py-24">
 <Spinner size="lg" />
 <h2 className="text-lg font-semibold text-foreground">
 Analyzing interview...
 </h2>
 <p className="text-sm text-muted-foreground text-center max-w-md">
 The AI is reviewing the transcript, identifying themes, extracting insights, and building recommendations. This may take a minute.
 </p>
 </div>
 <div className="space-y-4 mt-8">
 {[...Array(4)].map((_, i) => (
 <div key={i} className="animate-pulse">
 <div className="h-4 bg-muted rounded w-1/3 mb-3" />
 <div className="h-32 bg-muted rounded-xl" />
 </div>
 ))}
 </div>
 </div>
 );
}

export default function SummaryPage() {
 const { sessionId } = useParams();
 const navigate = useNavigate();
 const { apiKey, provider } = useSettingsStore();
 const session = useSessionsStore.getState().getSession(sessionId);

 const [analysis, setAnalysis] = useState(null);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState(null);

 useEffect(() => {
 if (!session) {
 setLoading(false);
 return;
 }

 let cancelled = false;

 async function run() {
 try {
 initGemini(apiKey, provider);
 const result = await analyzeSingleInterview(session);
 if (!cancelled) {
 setAnalysis(result);
 setLoading(false);
 }
 } catch (err) {
 if (!cancelled) {
 setError(err.message || 'Analysis failed');
 setLoading(false);
 }
 }
 }

 run();
 return () => { cancelled = true; };
 }, [session, apiKey]);

 if (!session) {
 return (
 <div className="flex-1 overflow-y-auto">
 <div className="max-w-5xl mx-auto p-6 flex flex-col items-center justify-center py-24 gap-4">
 <h1 className="text-xl font-bold text-foreground">
 Interview not found
 </h1>
 <p className="text-sm text-muted-foreground">
 The session you are looking for does not exist or has been deleted.
 </p>
 <Button variant="secondary" onClick={() => navigate('/')}>
 Back to Home
 </Button>
 </div>
 </div>
 );
 }

 if (loading) return <div className="flex-1 overflow-y-auto"><LoadingSkeleton /></div>;

 if (error) {
 return (
 <div className="flex-1 overflow-y-auto">
 <div className="max-w-5xl mx-auto p-6 flex flex-col items-center justify-center py-24 gap-4">
 <h1 className="text-xl font-bold text-destructive">
 Analysis Error
 </h1>
 <p className="text-sm text-muted-foreground">{error}</p>
 <Button variant="secondary" onClick={() => navigate('/')}>
 Back to Home
 </Button>
 </div>
 </div>
 );
 }

 // If JSON parsing failed, show raw output
 if (analysis?.raw) {
 return (
 <div className="flex-1 overflow-y-auto">
 <div className="max-w-5xl mx-auto p-6">
 <div className="mb-6">
 <h1 className="text-2xl font-bold text-foreground">
 Interview Summary
 </h1>
 <p className="mt-1 text-sm text-amber-500">
 The AI returned unstructured output. Showing raw analysis below.
 </p>
 </div>
 <Card>
 <pre className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">
 {analysis.raw}
 </pre>
 </Card>
 <div className="mt-6">
 <Button variant="secondary" onClick={() => navigate('/')}>
 Back to Home
 </Button>
 </div>
 </div>
 </div>
 );
 }

 const {
 themes = [],
 quotes = [],
 insights = [],
 recommendations = [],
 persona,
 journeySnippets = [],
 } = analysis || {};

 const sessionDate = session.startedAt
 ? new Date(session.startedAt).toLocaleDateString('en-US', {
 year: 'numeric',
 month: 'long',
 day: 'numeric',
 })
 : 'Unknown date';

  return (
    <div className="flex-1 overflow-y-auto animate-fade-in">
      <div className="max-w-5xl mx-auto px-6 py-10 pb-16 space-y-10">
        {/* ── Header ── */}
        <div>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-xs text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 transition-colors"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to dashboard
          </button>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            Interview Summary
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <span>{sessionDate}</span>
            {session.config?.interviewType && (
              <>
                <span>•</span>
                <span className="capitalize">{session.config.interviewType}</span>
              </>
            )}
            {session.config?.researchGoal && (
              <>
                <span>•</span>
                <span className="truncate max-w-md">{session.config.researchGoal}</span>
              </>
            )}
          </div>
        </div>

 {/* ── Research Notes (auto-captured during interview) ── */}
 {session.notes && session.notes.length > 0 && (
 <section>
 <SectionHeading>Research Notes</SectionHeading>
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 {/* Key Quotes */}
 <Card>
 <h3 className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-3">
 Key Quotes ({session.notes.filter((n) => n.type === 'quote').length})
 </h3>
 <div className="space-y-2">
 {session.notes.filter((n) => n.type === 'quote').map((n) => (
 <p key={n.id} className="text-sm text-foreground border-l-2 border-purple-500 pl-3 italic">
 "{n.text}"
 </p>
 ))}
 {session.notes.filter((n) => n.type === 'quote').length === 0 && (
 <p className="text-xs text-muted-foreground italic">No quotes captured</p>
 )}
 </div>
 </Card>

 {/* Observations */}
 <Card>
 <h3 className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-3">
 Observations ({session.notes.filter((n) => n.type === 'observation').length})
 </h3>
 <div className="space-y-2">
 {session.notes.filter((n) => n.type === 'observation').map((n) => (
 <p key={n.id} className="text-sm text-foreground border-l-2 border-teal-500 pl-3">
 {n.text}
 </p>
 ))}
 {session.notes.filter((n) => n.type === 'observation').length === 0 && (
 <p className="text-xs text-muted-foreground italic">No observations captured</p>
 )}
 </div>
 </Card>

 {/* Insights */}
 <Card>
 <h3 className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-3">
 Insights ({session.notes.filter((n) => n.type === 'insight').length})
 </h3>
 <div className="space-y-2">
 {session.notes.filter((n) => n.type === 'insight').map((n) => (
 <p key={n.id} className="text-sm text-foreground border-l-2 border-amber-500 pl-3">
 {n.text}
 </p>
 ))}
 {session.notes.filter((n) => n.type === 'insight').length === 0 && (
 <p className="text-xs text-muted-foreground italic">No insights captured</p>
 )}
 </div>
 </Card>
 </div>
 </section>
 )}

 {/* ── Key Themes ── */}
 {themes.length > 0 && (
 <section>
 <SectionHeading>Key Themes</SectionHeading>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {themes.map((theme) => (
 <Card key={theme.id || theme.label}>
 <div className="flex items-start justify-between gap-2">
 <h3 className="font-semibold text-foreground">
 {theme.label}
 </h3>
 {theme.frequency != null && (
 <Badge variant="bg-primary/15 text-primary">
 {theme.frequency}x
 </Badge>
 )}
 </div>
 <p className="mt-1 text-sm text-muted-foreground">
 {theme.description}
 </p>
 <ExpandableQuotes quotes={theme.quotes} />
 </Card>
 ))}
 </div>
 </section>
 )}

 {/* ── Notable Quotes ── */}
 {quotes.length > 0 && (
 <section>
 <SectionHeading>Notable Quotes</SectionHeading>
 <div className="space-y-3">
 {quotes.map((q, i) => {
 const tagInfo = getTagInfo(q.tag);
 return (
 <Card key={i}>
 <div className="flex items-start gap-3">
 <div className="flex-1">
 <p className="italic text-foreground">
 &ldquo;{q.text}&rdquo;
 </p>
 {q.context && (
 <p className="mt-1.5 text-xs text-muted-foreground">
 {q.context}
 </p>
 )}
 </div>
 <Badge variant={tagInfo.color} className="shrink-0">
 {tagInfo.label}
 </Badge>
 </div>
 </Card>
 );
 })}
 </div>
 </section>
 )}

 {/* ── Actionable Insights ── */}
 {insights.length > 0 && (
 <section>
 <SectionHeading>Actionable Insights</SectionHeading>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {insights.map((ins, i) => {
 const priorityKey = (ins.priority || '').toLowerCase();
 const priorityClass = PRIORITY_COLORS[priorityKey] || PRIORITY_COLORS.medium;
 return (
 <Card key={i}>
 <div className="flex items-start justify-between gap-2 mb-2">
 <p className="text-sm font-medium text-foreground">
 {ins.text}
 </p>
 <Badge variant={priorityClass} className="shrink-0 capitalize">
 {ins.priority}
 </Badge>
 </div>
 <ConfidenceBar value={ins.confidence} />
 {ins.evidence && (
 <p className="mt-2 text-xs text-muted-foreground">
 {ins.evidence}
 </p>
 )}
 </Card>
 );
 })}
 </div>
 </section>
 )}

 {/* ── UX Recommendations ── */}
 {recommendations.length > 0 && (
 <section>
 <SectionHeading>UX Recommendations</SectionHeading>
 <div className="space-y-3">
 {recommendations.map((rec, i) => {
 const priorityKey = (rec.priority || '').toLowerCase();
 const priorityClass = PRIORITY_COLORS[priorityKey] || PRIORITY_COLORS.medium;
 return (
 <Card key={i}>
 <div className="flex items-start gap-3">
 <span className="shrink-0 flex items-center justify-center h-7 w-7 rounded-full bg-muted text-sm font-bold text-foreground">
 {i + 1}
 </span>
 <div className="flex-1">
 <div className="flex items-start justify-between gap-2">
 <p className="text-sm font-medium text-foreground">
 {rec.text}
 </p>
 <Badge variant={priorityClass} className="shrink-0 capitalize">
 {rec.priority}
 </Badge>
 </div>
 {rec.rationale && (
 <p className="mt-1.5 text-xs text-muted-foreground">
 {rec.rationale}
 </p>
 )}
 </div>
 </div>
 </Card>
 );
 })}
 </div>
 </section>
 )}

 {/* ── Proto Persona ── */}
 {persona && (
 <section>
 <SectionHeading>Proto Persona</SectionHeading>
 <Card>
 {persona.name && (
 <h3 className="text-lg font-semibold text-foreground">
 {persona.name}
 </h3>
 )}
 {persona.description && (
 <p className="mt-1 text-sm text-muted-foreground mb-5">
 {persona.description}
 </p>
 )}
 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
 {/* Goals */}
 <div>
 <h4 className="text-sm font-semibold text-green-700 dark:text-green-400 mb-2">
 Goals
 </h4>
 <ul className="space-y-1.5">
 {(persona.goals || []).map((g, i) => (
 <li key={i} className="text-sm text-foreground flex items-start gap-1.5">
 <span className="text-green-500 mt-0.5 shrink-0">&bull;</span>
 {g}
 </li>
 ))}
 </ul>
 </div>
 {/* Frustrations */}
 <div>
 <h4 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
 Frustrations
 </h4>
 <ul className="space-y-1.5">
 {(persona.frustrations || []).map((f, i) => (
 <li key={i} className="text-sm text-foreground flex items-start gap-1.5">
 <span className="text-red-500 mt-0.5 shrink-0">&bull;</span>
 {f}
 </li>
 ))}
 </ul>
 </div>
 {/* Behaviors */}
 <div>
 <h4 className="text-sm font-semibold text-primary mb-2">
 Behaviors
 </h4>
 <ul className="space-y-1.5">
 {(persona.behaviors || []).map((b, i) => (
 <li key={i} className="text-sm text-foreground flex items-start gap-1.5">
 <span className="text-primary mt-0.5 shrink-0">&bull;</span>
 {b}
 </li>
 ))}
 </ul>
 </div>
 </div>
 </Card>
 </section>
 )}

 {/* ── Journey Snippets ── */}
 {journeySnippets.length > 0 && (
 <section>
 <SectionHeading>Journey Snippets</SectionHeading>
 <div className="overflow-x-auto pb-2">
 <div className="flex items-stretch gap-0 min-w-max">
 {journeySnippets.map((step, i) => (
 <div key={i} className="flex items-stretch">
 <Card className="w-56 shrink-0 flex flex-col justify-between">
 <div>
 <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
 Step {i + 1}
 </p>
 <p className="text-sm font-medium text-foreground">
 {step.step}
 </p>
 </div>
 <div className="mt-3 pt-3 border-t space-y-1.5">
 <p className="text-xs text-muted-foreground">
 <span className="font-medium text-purple-600 dark:text-purple-400">Feeling:</span>{' '}
 {step.feeling}
 </p>
 <p className="text-xs text-muted-foreground">
 <span className="font-medium text-destructive">Issue:</span>{' '}
 {step.issue}
 </p>
 </div>
 </Card>
 {i < journeySnippets.length - 1 && (
 <div className="flex items-center px-2 text-muted-foreground/50 text-xl">
 &rarr;
 </div>
 )}
 </div>
 ))}
 </div>
 </div>
 </section>
 )}

 {/* ── Export ── */}
 <section>
 <SectionHeading>Export</SectionHeading>
 <div className="flex flex-wrap gap-3">
 <Button variant="secondary" onClick={() => exportInterviewPdf(session, analysis)}>
 Export PDF
 </Button>
 <Button variant="secondary" onClick={() => { exportTranscriptCsv(session); if (analysis?.insights) exportInsightsCsv(analysis.insights); }}>
 Export CSV
 </Button>
 </div>
 </section>
 </div>
 </div>
 );
}
