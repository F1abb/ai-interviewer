import { useState } from 'react';
import useSessionsStore from '../stores/useSessionsStore';
import useSettingsStore from '../stores/useSettingsStore';
import useAnalysisStore from '../stores/useAnalysisStore';
import { initGemini } from '../services/gemini';
import { analyzeMultipleInterviews } from '../services/analyzer';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { TAG_CATEGORIES, PRIORITY_COLORS } from '../utils/constants';
import { getTagInfo } from '../services/tagger';
import { exportAnalysisPdf } from '../utils/exportPdf';
import { exportInsightsCsv, exportThemesCsv, exportQuestionBankCsv } from '../utils/exportCsv';

/* ── Shared helpers ── */

function SectionHeading({ children }) {
  return (
    <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
      {children}
    </h2>
  );
}

function ConfidenceBar({ value }) {
  const percent = Math.round((value ?? 0) * 100);
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        <div
          className="h-full rounded-full bg-blue-500 dark:bg-blue-400 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-xs font-medium text-gray-500 dark:text-gray-400 tabular-nums">
        {percent}%
      </span>
    </div>
  );
}

function ExpandableQuotes({ quotes }) {
  const [open, setOpen] = useState(false);
  if (!quotes || quotes.length === 0) return null;

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline focus:outline-none"
      >
        {open ? 'Hide' : 'Show'} {quotes.length} supporting quote{quotes.length !== 1 ? 's' : ''}
      </button>
      {open && (
        <ul className="mt-2 space-y-1.5">
          {quotes.map((q, i) => (
            <li
              key={i}
              className="text-sm italic text-gray-600 dark:text-gray-400 border-l-2 border-blue-300 dark:border-blue-600 pl-3"
            >
              &ldquo;{q}&rdquo;
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SessionBadges({ sessionIds, allSessions }) {
  if (!sessionIds || sessionIds.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {sessionIds.map((id) => {
        const idx = allSessions.findIndex((s) => s.id === id);
        return (
          <Badge
            key={id}
            variant="bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
          >
            #{idx + 1}
          </Badge>
        );
      })}
    </div>
  );
}

/* ── Tag Editor ── */

function TagEditor({ sessions }) {
  // Collect all tags across sessions with frequency
  const tagMap = {};
  sessions.forEach((s) => {
    (s.messages || []).forEach((m) => {
      if (m.metadata?.tags) {
        m.metadata.tags.forEach((t) => {
          tagMap[t] = (tagMap[t] || 0) + 1;
        });
      }
    });
  });

  const [tags, setTags] = useState(
    Object.entries(tagMap).map(([name, count]) => ({ name, count, selected: false }))
  );
  const [editingIdx, setEditingIdx] = useState(null);
  const [editValue, setEditValue] = useState('');

  const selectedCount = tags.filter((t) => t.selected).length;

  function toggleSelect(idx) {
    setTags((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, selected: !t.selected } : t))
    );
  }

  function startEdit(idx) {
    setEditingIdx(idx);
    setEditValue(tags[idx].name);
  }

  function commitEdit() {
    if (editingIdx == null) return;
    setTags((prev) =>
      prev.map((t, i) =>
        i === editingIdx ? { ...t, name: editValue.trim() || t.name } : t
      )
    );
    setEditingIdx(null);
    setEditValue('');
  }

  function mergeTags() {
    const selected = tags.filter((t) => t.selected);
    if (selected.length < 2) return;
    const mergedName = selected[0].name;
    const mergedCount = selected.reduce((sum, t) => sum + t.count, 0);
    setTags((prev) => {
      const remaining = prev.filter((t) => !t.selected);
      return [{ name: mergedName, count: mergedCount, selected: false }, ...remaining];
    });
  }

  function deleteSelected() {
    setTags((prev) => prev.filter((t) => !t.selected));
  }

  if (tags.length === 0) {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400">
        No tags found across selected sessions.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {selectedCount >= 2 && (
          <Button size="sm" variant="primary" onClick={mergeTags}>
            Merge Selected ({selectedCount})
          </Button>
        )}
        {selectedCount >= 1 && (
          <Button size="sm" variant="danger" onClick={deleteSelected}>
            Delete Selected
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag, idx) => {
          const info = getTagInfo(tag.name);
          const isEditing = editingIdx === idx;
          return (
            <div
              key={idx}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors cursor-pointer ${
                tag.selected
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-400'
                  : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800'
              }`}
              onClick={() => {
                if (!isEditing) toggleSelect(idx);
              }}
            >
              <input
                type="checkbox"
                checked={tag.selected}
                onChange={() => toggleSelect(idx)}
                className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                onClick={(e) => e.stopPropagation()}
              />
              {isEditing ? (
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEdit();
                    if (e.key === 'Escape') setEditingIdx(null);
                  }}
                  autoFocus
                  className="bg-transparent border-b border-blue-400 outline-none text-sm w-24 text-gray-900 dark:text-gray-100"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span
                  className="text-gray-800 dark:text-gray-200"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startEdit(idx);
                  }}
                  title="Double-click to rename"
                >
                  {info.label}
                </span>
              )}
              <Badge variant={info.color}>{tag.count}</Badge>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500">
        Click to select, double-click a name to rename, select 2+ to merge.
      </p>
    </div>
  );
}

/* ── Main Page ── */

export default function AnalysisPage() {
  const sessions = useSessionsStore((s) => s.sessions);
  const { apiKey, provider } = useSettingsStore();

  const selectedSessionIds = useAnalysisStore((s) => s.selectedSessionIds);
  const setSelectedSessions = useAnalysisStore((s) => s.setSelectedSessions);
  const isProcessing = useAnalysisStore((s) => s.isProcessing);
  const setProcessing = useAnalysisStore((s) => s.setProcessing);
  const setAnalysisResults = useAnalysisStore((s) => s.setAnalysisResults);

  const themes = useAnalysisStore((s) => s.themes);
  const insights = useAnalysisStore((s) => s.insights);
  const outliers = useAnalysisStore((s) => s.outliers);
  const gaps = useAnalysisStore((s) => s.gaps);
  const recommendations = useAnalysisStore((s) => s.recommendations);
  const persona = useAnalysisStore((s) => s.persona);
  const journeySnippets = useAnalysisStore((s) => s.journeySnippets);
  const questionBank = useAnalysisStore((s) => s.questionBank);
  const followUpQuestions = useAnalysisStore((s) => s.followUpQuestions);

  const [error, setError] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const completedSessions = sessions.filter(
    (s) => s.messages && s.messages.length > 0
  );
  const selectedSessions = completedSessions.filter((s) =>
    selectedSessionIds.includes(s.id)
  );
  const hasResults =
    themes.length > 0 ||
    insights.length > 0 ||
    outliers.length > 0 ||
    gaps.length > 0 ||
    recommendations.length > 0 ||
    persona ||
    journeySnippets.length > 0 ||
    questionBank.length > 0 ||
    followUpQuestions.length > 0;

  function toggleSession(id) {
    const next = selectedSessionIds.includes(id)
      ? selectedSessionIds.filter((sid) => sid !== id)
      : [...selectedSessionIds, id];
    setSelectedSessions(next);
  }

  function toggleAll() {
    if (selectedSessionIds.length === completedSessions.length) {
      setSelectedSessions([]);
    } else {
      setSelectedSessions(completedSessions.map((s) => s.id));
    }
  }

  async function runAnalysis() {
    if (selectedSessions.length < 2) return;
    setError(null);
    setProcessing(true);
    try {
      initGemini(apiKey, provider);
      const result = await analyzeMultipleInterviews(selectedSessions);
      setAnalysisResults(result);
    } catch (err) {
      setError(err.message || 'Analysis failed. Please try again.');
      setProcessing(false);
    }
  }

  function copyToClipboard(text, idx) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    });
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'Unknown date';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* ── Empty state: no sessions ── */
  if (completedSessions.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-6 flex flex-col items-center justify-center py-24 gap-4">
        <div className="h-16 w-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-2">
          <svg className="h-8 w-8 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          No completed interviews yet
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-md">
          Start an interview to begin analyzing. Once you have completed at least two interviews, you can run cross-interview analysis here.
        </p>
      </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
    <div className="max-w-6xl mx-auto p-6 pb-12 space-y-10">
      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Cross-Interview Analysis
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-2xl">
          Select multiple completed interviews to discover cross-cutting themes, shared insights, outliers, and generate composite research artifacts.
        </p>
      </div>

      {/* ── Interview Selector ── */}
      <section>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Select Interviews
            </h3>
            <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={
                  completedSessions.length > 0 &&
                  selectedSessionIds.length === completedSessions.length
                }
                onChange={toggleAll}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              Select All
            </label>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {completedSessions.map((s, i) => (
              <label
                key={s.id}
                className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                  selectedSessionIds.includes(s.id)
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-400'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedSessionIds.includes(s.id)}
                  onChange={() => toggleSession(s.id)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {s.config?.researchGoal || `Interview #${i + 1}`}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    <span>{formatDate(s.startedAt)}</span>
                    <span className="text-gray-300 dark:text-gray-600">|</span>
                    <span>{(s.messages || []).length} messages</span>
                    {s.config?.interviewType && (
                      <>
                        <span className="text-gray-300 dark:text-gray-600">|</span>
                        <span className="capitalize">{s.config.interviewType}</span>
                      </>
                    )}
                  </div>
                </div>
              </label>
            ))}
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {selectedSessionIds.length} of {completedSessions.length} selected
              {selectedSessionIds.length < 2 && selectedSessionIds.length > 0 && (
                <span className="text-amber-600 dark:text-amber-400 ml-2">
                  -- Select at least 2 interviews
                </span>
              )}
            </p>
            <Button
              onClick={runAnalysis}
              disabled={selectedSessionIds.length < 2 || isProcessing}
              loading={isProcessing}
            >
              Run Analysis
            </Button>
          </div>
        </Card>
      </section>

      {/* ── Error ── */}
      {error && (
        <Card className="border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20">
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </Card>
      )}

      {/* ── Processing state ── */}
      {isProcessing && (
        <div className="flex flex-col items-center justify-center gap-4 py-16">
          <Spinner size="lg" />
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
            Analyzing {selectedSessions.length} interviews...
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-md">
            Cross-referencing themes, extracting shared insights, and building composite artifacts. This may take a moment.
          </p>
          <div className="space-y-3 mt-6 w-full max-w-lg">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
                <div className="h-20 bg-gray-100 dark:bg-gray-800 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty state: no analysis yet ── */}
      {!isProcessing && !hasResults && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="h-14 w-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
            <svg className="h-7 w-7 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300">
            No analysis yet
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm">
            Select at least two completed interviews above and click &ldquo;Run Analysis&rdquo; to discover patterns across your research.
          </p>
        </div>
      )}

      {/* ── Analysis Results ── */}
      {!isProcessing && hasResults && (
        <>
          {/* ── Cross-cutting Themes ── */}
          {themes.length > 0 && (
            <section>
              <SectionHeading>Cross-cutting Themes</SectionHeading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {themes.map((theme, i) => (
                  <Card key={theme.id || theme.label || i}>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                        {theme.label}
                      </h3>
                      {theme.frequency != null && (
                        <Badge variant="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          {theme.frequency}x
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {theme.description}
                    </p>
                    <SessionBadges sessionIds={theme.sessionIds} allSessions={selectedSessions} />
                    <ExpandableQuotes quotes={theme.quotes} />
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* ── Key Insights ── */}
          {insights.length > 0 && (
            <section>
              <SectionHeading>Key Insights</SectionHeading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {insights.map((ins, i) => {
                  const priorityKey = (ins.priority || '').toLowerCase();
                  const priorityClass = PRIORITY_COLORS[priorityKey] || PRIORITY_COLORS.medium;
                  return (
                    <Card key={i}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {ins.text}
                        </p>
                        <Badge variant={priorityClass} className="shrink-0 capitalize">
                          {ins.priority}
                        </Badge>
                      </div>
                      <ConfidenceBar value={ins.confidence} />
                      {ins.evidence && (
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {ins.evidence}
                        </p>
                      )}
                      <SessionBadges sessionIds={ins.sessionIds} allSessions={selectedSessions} />
                    </Card>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Outliers & Unique Findings ── */}
          {outliers.length > 0 && (
            <section>
              <SectionHeading>Outliers &amp; Unique Findings</SectionHeading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {outliers.map((item, i) => (
                  <Card
                    key={i}
                    className="border-amber-300 dark:border-amber-600 bg-amber-50/50 dark:bg-amber-900/10"
                  >
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {item.finding}
                    </p>
                    {item.sessionId && (
                      <div className="mt-2">
                        <SessionBadges
                          sessionIds={[item.sessionId]}
                          allSessions={selectedSessions}
                        />
                      </div>
                    )}
                    {item.significance && (
                      <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                        {item.significance}
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* ── Research Gaps ── */}
          {gaps.length > 0 && (
            <section>
              <SectionHeading>Research Gaps</SectionHeading>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {gaps.map((gap, i) => (
                  <div
                    key={i}
                    className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 p-6 bg-white dark:bg-gray-800"
                  >
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {gap.topic}
                    </p>
                    {gap.suggestion && (
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        <span className="font-medium text-gray-700 dark:text-gray-300">Follow-up:</span>{' '}
                        {gap.suggestion}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── Follow-up Questions ── */}
          {followUpQuestions.length > 0 && (
            <section>
              <SectionHeading>Follow-up Questions</SectionHeading>
              <Card>
                <ol className="space-y-4">
                  {followUpQuestions.map((fq, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="shrink-0 flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 dark:bg-blue-900/30 text-xs font-bold text-blue-700 dark:text-blue-400">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {typeof fq === 'string' ? fq : fq.question}
                        </p>
                        {fq.rationale && (
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {fq.rationale}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            </section>
          )}

          {/* ── Reusable Question Bank ── */}
          {questionBank.length > 0 && (
            <section>
              <SectionHeading>Reusable Question Bank</SectionHeading>
              <div className="space-y-6">
                {(() => {
                  const grouped = {};
                  questionBank.forEach((q) => {
                    const cat = q.category || 'General';
                    if (!grouped[cat]) grouped[cat] = [];
                    grouped[cat].push(q);
                  });
                  return Object.entries(grouped).map(([category, questions]) => (
                    <div key={category}>
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-2">
                        {category}
                      </h4>
                      <div className="space-y-2">
                        {questions.map((q, qi) => {
                          const globalIdx = questionBank.indexOf(q);
                          return (
                            <div
                              key={qi}
                              className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-gray-900 dark:text-gray-100">
                                  {q.question || q.text || q}
                                </p>
                                {q.source && (
                                  <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                                    Source: {q.source}
                                  </p>
                                )}
                              </div>
                              <button
                                onClick={() =>
                                  copyToClipboard(q.question || q.text || q, globalIdx)
                                }
                                className="shrink-0 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline focus:outline-none"
                              >
                                {copiedIdx === globalIdx ? 'Copied!' : 'Copy'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </section>
          )}

          {/* ── Tag Editor ── */}
          <section>
            <SectionHeading>Tag Editor</SectionHeading>
            <Card>
              <TagEditor sessions={selectedSessions} />
            </Card>
          </section>

          {/* ── Proto Persona (Composite) ── */}
          {persona && (
            <section>
              <SectionHeading>Proto Persona (Composite)</SectionHeading>
              <Card>
                {persona.name && (
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {persona.name}
                  </h3>
                )}
                {persona.description && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 mb-5">
                    {persona.description}
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <h4 className="text-sm font-semibold text-green-700 dark:text-green-400 mb-2">
                      Goals
                    </h4>
                    <ul className="space-y-1.5">
                      {(persona.goals || []).map((g, i) => (
                        <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1.5">
                          <span className="text-green-500 mt-0.5 shrink-0">&bull;</span>
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
                      Frustrations
                    </h4>
                    <ul className="space-y-1.5">
                      {(persona.frustrations || []).map((f, i) => (
                        <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1.5">
                          <span className="text-red-500 mt-0.5 shrink-0">&bull;</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-400 mb-2">
                      Behaviors
                    </h4>
                    <ul className="space-y-1.5">
                      {(persona.behaviors || []).map((b, i) => (
                        <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1.5">
                          <span className="text-blue-500 mt-0.5 shrink-0">&bull;</span>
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
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1">
                            Step {i + 1}
                          </p>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {step.step}
                          </p>
                        </div>
                        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-1.5">
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            <span className="font-medium text-purple-600 dark:text-purple-400">Feeling:</span>{' '}
                            {step.feeling}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            <span className="font-medium text-red-600 dark:text-red-400">Issue:</span>{' '}
                            {step.issue}
                          </p>
                        </div>
                      </Card>
                      {i < journeySnippets.length - 1 && (
                        <div className="flex items-center px-2 text-gray-300 dark:text-gray-600 text-xl">
                          &rarr;
                        </div>
                      )}
                    </div>
                  ))}
                </div>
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
                        <span className="shrink-0 flex items-center justify-center h-7 w-7 rounded-full bg-gray-100 dark:bg-gray-700 text-sm font-bold text-gray-700 dark:text-gray-300">
                          {i + 1}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {rec.text}
                            </p>
                            <Badge variant={priorityClass} className="shrink-0 capitalize">
                              {rec.priority}
                            </Badge>
                          </div>
                          {rec.rationale && (
                            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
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

          {/* ── Export Panel ── */}
          <section>
            <SectionHeading>Export</SectionHeading>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => { const s = sessions.filter(s => selectedSessionIds.includes(s.id)); exportAnalysisPdf({ themes, insights, outliers, gaps, recommendations, persona, journeySnippets, followUpQuestions, questionBank }, s); }}>
                Export PDF
              </Button>
              <Button variant="secondary" onClick={() => { if (themes.length) exportThemesCsv(themes); if (insights.length) exportInsightsCsv(insights); if (questionBank.length) exportQuestionBankCsv(questionBank); }}>
                Export CSV
              </Button>
            </div>
          </section>
        </>
      )}
    </div>
    </div>
  );
}
