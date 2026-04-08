import Papa from 'papaparse';

function downloadCsv(data, filename) {
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTranscriptCsv(session) {
  const rows = (session.transcript || []).map((entry) => ({
    timestamp: entry.timestamp || '',
    role: entry.role || entry.speaker || '',
    message: entry.message || entry.text || '',
    tags: Array.isArray(entry.tags) ? entry.tags.join(', ') : entry.tags || '',
  }));

  const date = new Date().toISOString().split('T')[0];
  downloadCsv(rows, `transcript-${date}.csv`);
}

export function exportInsightsCsv(insights) {
  const rows = (insights || []).map((i) => ({
    insight: i.insight || i.text || '',
    priority: i.priority || '',
    confidence: i.confidence || '',
    evidence: i.evidence || '',
  }));

  const date = new Date().toISOString().split('T')[0];
  downloadCsv(rows, `insights-${date}.csv`);
}

export function exportThemesCsv(themes) {
  const rows = (themes || []).map((t) => ({
    theme: t.theme || t.name || '',
    description: t.description || '',
    frequency: t.frequency != null ? String(t.frequency) : '',
    quotes: Array.isArray(t.quotes) ? t.quotes.join(' | ') : t.quotes || '',
  }));

  const date = new Date().toISOString().split('T')[0];
  downloadCsv(rows, `themes-${date}.csv`);
}

export function exportQuestionBankCsv(questions) {
  const rows = (questions || []).map((q) => ({
    question: q.question || q.text || '',
    category: q.category || '',
    source: q.source || '',
  }));

  const date = new Date().toISOString().split('T')[0];
  downloadCsv(rows, `question-bank-${date}.csv`);
}
