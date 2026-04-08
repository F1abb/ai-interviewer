import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function downloadPdf(doc, filename) {
  doc.save(filename);
}

export function exportInterviewPdf(session, analysis) {
  const doc = new jsPDF();
  const date = new Date().toISOString().split('T')[0];
  let y = 20;

  // Title
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Insightful — Interview Report', 14, y);
  y += 12;

  // Metadata
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const metadata = [
    ['Research Goal', session.researchGoal || 'N/A'],
    ['Persona', session.persona || 'N/A'],
    ['Interview Type', session.interviewType || 'N/A'],
    ['Date', session.date || date],
  ];
  autoTable(doc, {
    startY: y,
    head: [['Field', 'Value']],
    body: metadata,
    theme: 'grid',
    headStyles: { fillColor: [66, 66, 66] },
    margin: { left: 14 },
  });
  y = doc.lastAutoTable.finalY + 10;

  // Key Themes
  if (analysis.themes && analysis.themes.length > 0) {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Key Themes', 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Theme', 'Description', 'Frequency']],
      body: analysis.themes.map((t) => [
        t.theme || t.name || '',
        t.description || '',
        t.frequency != null ? String(t.frequency) : '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [41, 128, 185] },
      margin: { left: 14 },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Notable Quotes
  if (analysis.quotes && analysis.quotes.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Notable Quotes', 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Quote', 'Tag', 'Context']],
      body: analysis.quotes.map((q) => [
        q.quote || q.text || '',
        q.tag || '',
        q.context || '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [142, 68, 173] },
      margin: { left: 14 },
      columnStyles: { 0: { cellWidth: 80 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Actionable Insights
  if (analysis.insights && analysis.insights.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Actionable Insights', 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Insight', 'Priority', 'Confidence']],
      body: analysis.insights.map((i) => [
        i.insight || i.text || '',
        i.priority || '',
        i.confidence || '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [39, 174, 96] },
      margin: { left: 14 },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // UX Recommendations
  if (analysis.recommendations && analysis.recommendations.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('UX Recommendations', 14, y);
    y += 8;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    analysis.recommendations.forEach((rec, idx) => {
      const text = `${idx + 1}. ${typeof rec === 'string' ? rec : rec.text || rec.recommendation || ''}`;
      const lines = doc.splitTextToSize(text, 180);
      if (y + lines.length * 6 > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, 14, y);
      y += lines.length * 6 + 2;
    });
    y += 6;
  }

  // Proto Persona
  if (analysis.protoPersona) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Proto Persona', 14, y);
    y += 8;

    const persona = analysis.protoPersona;
    doc.setFontSize(11);

    const personaSections = [
      { label: 'Goals', items: persona.goals },
      { label: 'Frustrations', items: persona.frustrations },
      { label: 'Behaviors', items: persona.behaviors },
    ];

    personaSections.forEach(({ label, items }) => {
      if (items && items.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.text(`${label}:`, 14, y);
        y += 6;
        doc.setFont('helvetica', 'normal');
        items.forEach((item) => {
          const text = `  • ${typeof item === 'string' ? item : item.text || ''}`;
          const lines = doc.splitTextToSize(text, 175);
          if (y + lines.length * 6 > 280) {
            doc.addPage();
            y = 20;
          }
          doc.text(lines, 16, y);
          y += lines.length * 6 + 1;
        });
        y += 4;
      }
    });
  }

  // Full Transcript
  if (session.transcript && session.transcript.length > 0) {
    doc.addPage();
    y = 20;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Full Transcript', 14, y);
    y += 8;

    doc.setFontSize(10);
    session.transcript.forEach((entry) => {
      const role = entry.role || entry.speaker || 'Unknown';
      const message = entry.message || entry.text || '';
      const prefix = role === 'interviewer' || role === 'Q' ? 'Q: ' : 'A: ';
      const text = `${prefix}${message}`;
      const lines = doc.splitTextToSize(text, 180);

      if (y + lines.length * 5 > 280) {
        doc.addPage();
        y = 20;
      }

      doc.setFont('helvetica', role === 'interviewer' || role === 'Q' ? 'bold' : 'normal');
      doc.text(lines, 14, y);
      y += lines.length * 5 + 3;
    });
  }

  const filename = `ux-research-report-${date}.pdf`;
  downloadPdf(doc, filename);
  return filename;
}

export function exportAnalysisPdf(analysisResults, sessions) {
  const doc = new jsPDF();
  const date = new Date().toISOString().split('T')[0];
  let y = 20;

  // Title
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Insightful — Analysis Report', 14, y);
  y += 10;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${date}`, 14, y);
  doc.text(`Sessions Analyzed: ${sessions ? sessions.length : 0}`, 14, y + 6);
  y += 18;

  // Session overview
  if (sessions && sessions.length > 0) {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Sessions Overview', 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['#', 'Persona', 'Type', 'Date']],
      body: sessions.map((s, idx) => [
        String(idx + 1),
        s.persona || 'N/A',
        s.interviewType || 'N/A',
        s.date || 'N/A',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [52, 73, 94] },
      margin: { left: 14 },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Cross-session themes
  if (analysisResults.themes && analysisResults.themes.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Cross-Session Themes', 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Theme', 'Description', 'Frequency']],
      body: analysisResults.themes.map((t) => [
        t.theme || t.name || '',
        t.description || '',
        t.frequency != null ? String(t.frequency) : '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [41, 128, 185] },
      margin: { left: 14 },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Aggregated insights
  if (analysisResults.insights && analysisResults.insights.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Aggregated Insights', 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Insight', 'Priority', 'Confidence']],
      body: analysisResults.insights.map((i) => [
        i.insight || i.text || '',
        i.priority || '',
        i.confidence || '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [39, 174, 96] },
      margin: { left: 14 },
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Recommendations
  if (analysisResults.recommendations && analysisResults.recommendations.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Recommendations', 14, y);
    y += 8;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    analysisResults.recommendations.forEach((rec, idx) => {
      const text = `${idx + 1}. ${typeof rec === 'string' ? rec : rec.text || rec.recommendation || ''}`;
      const lines = doc.splitTextToSize(text, 180);
      if (y + lines.length * 6 > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, 14, y);
      y += lines.length * 6 + 2;
    });
  }

  const filename = `ux-analysis-report-${date}.pdf`;
  downloadPdf(doc, filename);
  return filename;
}
