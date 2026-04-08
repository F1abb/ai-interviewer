function downloadMarkdown(content, filename) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportNotionMarkdown(session, analysis) {
  const date = session.date || new Date().toISOString().split('T')[0];
  const lines = [];

  // Title
  lines.push(`# UX Research Interview Report`);
  lines.push('');

  // Metadata block
  lines.push(`**Research Goal:** ${session.researchGoal || 'N/A'}`);
  lines.push(`**Persona:** ${session.persona || 'N/A'}`);
  lines.push(`**Interview Type:** ${session.interviewType || 'N/A'}`);
  lines.push(`**Date:** ${date}`);
  lines.push('');

  // Key Themes
  if (analysis.themes && analysis.themes.length > 0) {
    lines.push('## Key Themes');
    lines.push('');
    lines.push('| Theme | Description | Frequency |');
    lines.push('| --- | --- | --- |');
    analysis.themes.forEach((t) => {
      const theme = (t.theme || t.name || '').replace(/\|/g, '\\|');
      const desc = (t.description || '').replace(/\|/g, '\\|');
      const freq = t.frequency != null ? String(t.frequency) : '';
      lines.push(`| ${theme} | ${desc} | ${freq} |`);
    });
    lines.push('');
  }

  // Notable Quotes
  if (analysis.quotes && analysis.quotes.length > 0) {
    lines.push('## Notable Quotes');
    lines.push('');
    analysis.quotes.forEach((q) => {
      const quote = q.quote || q.text || '';
      const tag = q.tag ? ` — *${q.tag}*` : '';
      const context = q.context ? ` (${q.context})` : '';
      lines.push(`> ${quote}${tag}${context}`);
      lines.push('');
    });
  }

  // Actionable Insights
  if (analysis.insights && analysis.insights.length > 0) {
    lines.push('## Actionable Insights');
    lines.push('');
    lines.push('| Insight | Priority | Confidence |');
    lines.push('| --- | --- | --- |');
    analysis.insights.forEach((i) => {
      const insight = (i.insight || i.text || '').replace(/\|/g, '\\|');
      const priority = (i.priority || '').replace(/\|/g, '\\|');
      const confidence = (i.confidence || '').replace(/\|/g, '\\|');
      lines.push(`| ${insight} | ${priority} | ${confidence} |`);
    });
    lines.push('');
  }

  // UX Recommendations
  if (analysis.recommendations && analysis.recommendations.length > 0) {
    lines.push('## UX Recommendations');
    lines.push('');
    analysis.recommendations.forEach((rec, idx) => {
      const text = typeof rec === 'string' ? rec : rec.text || rec.recommendation || '';
      lines.push(`${idx + 1}. ${text}`);
    });
    lines.push('');
  }

  // Proto Persona
  if (analysis.protoPersona) {
    const persona = analysis.protoPersona;
    lines.push('## Proto Persona');
    lines.push('');

    if (persona.goals && persona.goals.length > 0) {
      lines.push('**Goals:**');
      persona.goals.forEach((g) => {
        lines.push(`- ${typeof g === 'string' ? g : g.text || ''}`);
      });
      lines.push('');
    }

    if (persona.frustrations && persona.frustrations.length > 0) {
      lines.push('**Frustrations:**');
      persona.frustrations.forEach((f) => {
        lines.push(`- ${typeof f === 'string' ? f : f.text || ''}`);
      });
      lines.push('');
    }

    if (persona.behaviors && persona.behaviors.length > 0) {
      lines.push('**Behaviors:**');
      persona.behaviors.forEach((b) => {
        lines.push(`- ${typeof b === 'string' ? b : b.text || ''}`);
      });
      lines.push('');
    }
  }

  // Full Transcript
  if (session.transcript && session.transcript.length > 0) {
    lines.push('## Full Transcript');
    lines.push('');
    session.transcript.forEach((entry) => {
      const role = entry.role || entry.speaker || 'Unknown';
      const message = entry.message || entry.text || '';
      const prefix = role === 'interviewer' || role === 'Q' ? '**Q:**' : '**A:**';
      lines.push(`${prefix} ${message}`);
      lines.push('');
    });
  }

  const content = lines.join('\n');
  const filename = `ux-research-report-${date}.md`;
  downloadMarkdown(content, filename);
  return filename;
}
