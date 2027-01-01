import type { Report } from '@/src/types';
import { formatShortDate } from '@/src/utils/helpers';

export const PdfService = {
  async exportReport(report: Report): Promise<void> {
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 42;
    const width = doc.internal.pageSize.getWidth() - margin * 2;
    let y = 50;

    const addSpace = (needed: number) => {
      if (y + needed > doc.internal.pageSize.getHeight() - 48) {
        doc.addPage();
        y = 50;
      }
    };

    const writeWrapped = (text: string, size = 10.5, bold = false, color: [number, number, number] = [22, 36, 62]) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...color);
      const lines = doc.splitTextToSize(text, width);
      addSpace(lines.length * (size + 4) + 6);
      doc.text(lines, margin, y);
      y += lines.length * (size + 3.5) + 4;
    };

    // Header bar matching navy identity
    doc.setFillColor(22, 36, 62);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 86, 'F');
    doc.setTextColor(246, 240, 228);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('HILO DUDE', margin, 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('A day of speaking — Interview Report', margin + 132, 35);
    doc.setFontSize(11);
    doc.text(`${report.userName} · ${report.goal} · ${formatShortDate(report.createdAt)} · Score: ${report.overallScore}/100`, margin, 62);
    y = 114;

    writeWrapped('Skill Scores (out of 10)', 13, true, [22, 36, 62]);
    const fmtScore = (v: number | null | undefined) => (typeof v === 'number' ? String(v) : 'Not scored');
    const scoreRows = [
      `Grammar: ${fmtScore(report.scores.grammar)}   |   Vocabulary: ${fmtScore(report.scores.vocabulary)}   |   Fluency: ${fmtScore(report.scores.fluency)}`,
      `Clarity: ${fmtScore(report.scores.clarity)}   |   Confidence: ${fmtScore(report.scores.confidence)}   |   Relevance: ${fmtScore(report.scores.relevance)}`,
      `Time Mgmt: ${fmtScore(report.scores.timeManagement)}   |   Depth: ${fmtScore(report.scores.depth)}${report.scores.bodyLanguage !== null ? `   |   Body Language: ${report.scores.bodyLanguage}` : ''}`,
      `Speaking Pace: ${report.wpm} WPM   |   Pauses: ${report.pauses}   |   Avg Words/Answer: ${report.avgAnswerWords}`,
    ];
    scoreRows.forEach((row) => writeWrapped(row, 10, false, [65, 80, 107]));
    y += 8;

    writeWrapped('Coach Summary', 13, true, [22, 36, 62]);
    writeWrapped(report.coachSummary, 10.5, false, [65, 80, 107]);
    if (report.webCoachAdvice) {
      writeWrapped(report.webCoachAdvice, 10, false, [65, 80, 107]);
    }
    y += 8;

    if (report.strengths.length > 0) {
      writeWrapped('Strengths', 12, true, [29, 78, 216]);
      report.strengths.forEach((s) => writeWrapped(`- ${s}`, 10));
      y += 4;
    }
    if (report.weaknesses.length > 0) {
      writeWrapped('Areas to Focus', 12, true, [200, 58, 40]);
      report.weaknesses.forEach((w) => writeWrapped(`- ${w}`, 10));
      y += 4;
    }
    if (report.tips.length > 0) {
      writeWrapped('Next Practice Steps', 12, true, [22, 36, 62]);
      report.tips.forEach((t) => writeWrapped(`- ${t}`, 10));
    }

    doc.save(`HILO-DUDE-Report-${report.id}.pdf`);
  },
};
