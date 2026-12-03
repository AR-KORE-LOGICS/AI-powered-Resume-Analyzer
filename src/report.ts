import { jsPDF } from 'jspdf';
import type { AnalysisResult, SkillMatch, Suggestion } from './types';

const ink = '#202A3B';
const muted = '#68758A';
const violet = '#6258D8';
const pageWidth = 595.28;
const pageHeight = 841.89;
const left = 48;
const right = pageWidth - left;
const contentWidth = right - left;

// The standard PDF fonts cover Latin text. Replace unsupported punctuation
// so user-provided descriptions remain readable in common PDF viewers.
function printable(value: string): string {
  return value.normalize('NFKD').replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/[\u2022]/g, '-').replace(/[^\x20-\x7E\n]/g, '').trim();
}

export function buildReport(result: AnalysisResult): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  let y = 0;

  const newPage = () => {
    doc.addPage();
    doc.setFillColor('#F8F9FC'); doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setFillColor(violet); doc.roundedRect(left, 39, 22, 22, 6, 6, 'F');
    doc.setDrawColor('#FFFFFF'); doc.setLineWidth(2); doc.roundedRect(left + 6, 45, 10, 10, 3, 3, 'S');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(ink); doc.text('forma.', left + 31, 56);
    doc.setFontSize(9); doc.setTextColor(muted); doc.text('RESUME INTELLIGENCE REPORT', right, 54, { align: 'right' });
    doc.setDrawColor('#E5E8F0'); doc.line(left, 75, right, 75);
    y = 100;
  };
  const ensure = (height: number) => { if (y + height > pageHeight - 75) newPage(); };
  const section = (label: string, title: string) => {
    ensure(57);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(violet); doc.text(label.toUpperCase(), left, y);
    y += 22;
    doc.setFontSize(17); doc.setTextColor(ink); doc.text(title, left, y);
    y += 22;
  };
  const paragraph = (value: string, size = 10, lineHeight = 15) => {
    const lines = doc.splitTextToSize(printable(value), contentWidth) as string[];
    for (const line of lines) { ensure(lineHeight); doc.setFont('helvetica', 'normal'); doc.setFontSize(size); doc.setTextColor(muted); doc.text(line, left, y); y += lineHeight; }
  };

  // Cover band and score card.
  doc.setFillColor('#302B67'); doc.rect(0, 0, pageWidth, 193, 'F');
  doc.setFillColor('#B7AEFF'); doc.roundedRect(left, 40, 24, 24, 7, 7, 'F');
  doc.setDrawColor('#302B67'); doc.setLineWidth(2.5); doc.roundedRect(left + 6, 46, 12, 12, 4, 4, 'S');
  doc.setTextColor('#FFFFFF'); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('forma.', left + 34, 59);
  doc.setTextColor('#B8B1E7'); doc.setFontSize(9); doc.text('RESUME INTELLIGENCE', left, 98);
  doc.setTextColor('#FFFFFF'); doc.setFontSize(27); doc.text('Your resume, decoded.', left, 132);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor('#D7D3F2'); doc.text('A clearer view of your fit for the role.', left, 153);
  doc.setFillColor('#FFFFFF'); doc.roundedRect(left, 174, contentWidth, 120, 14, 14, 'F');
  doc.setDrawColor('#E7E7F2'); doc.roundedRect(left, 174, contentWidth, 120, 14, 14, 'S');
  doc.setFillColor('#F0EEFF'); doc.circle(111, 234, 42, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(35); doc.setTextColor(violet); doc.text(String(result.score), 111, 238, { align: 'center' });
  doc.setFontSize(8); doc.setTextColor(muted); doc.text('/ 100', 111, 254, { align: 'center' });
  doc.setFontSize(9); doc.setTextColor(violet); doc.text('OVERALL COMPATIBILITY', 177, 207);
  doc.setFontSize(20); doc.setTextColor(ink); doc.text(printable(result.verdict), 177, 235);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(muted);
  doc.text(`${result.mode === 'demo' ? 'Demo analysis' : 'AI enhanced'}  |  ${new Date(result.analyzedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 177, 258);
  y = 329;

  section('The overview', 'What your results mean');
  paragraph(result.summary);
  y += 23;

  ensure(99);
  doc.setFillColor('#F1F0FC'); doc.roundedRect(left, y, contentWidth, 76, 10, 10, 'F');
  const metrics = [
    ['SKILLS MATCH', result.metrics.skillsMatch],
    ['ROLE ALIGNMENT', result.metrics.roleAlignment],
    ['RESUME CLARITY', result.metrics.resumeClarity]
  ] as const;
  metrics.forEach(([name, value], index) => {
    const x = left + 19 + index * 165;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor('#75709C'); doc.text(name, x, y + 26);
    doc.setFontSize(20); doc.setTextColor(ink); doc.text(`${value}%`, x, y + 55);
  });
  y += 113;

  const renderSkills = (label: string, title: string, items: SkillMatch[], fill: string, textColor: string, empty: string) => {
    section(label, title);
    if (!items.length) { paragraph(empty); y += 14; return; }
    let x = left;
    for (const item of items) {
      const name = printable(item.name);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
      const width = Math.min(contentWidth, doc.getTextWidth(name) + 27);
      if (x + width > right) { x = left; y += 29; }
      ensure(33);
      doc.setFillColor(fill); doc.roundedRect(x, y - 13, width, 24, 7, 7, 'F');
      doc.setTextColor(textColor); doc.text(name, x + 13, y + 3);
      x += width + 8;
    }
    y += 45;
  };
  renderSkills('Your strengths', `Matching skills (${result.matchedSkills.length})`, result.matchedSkills, '#E7F6EE', '#27885F', 'No explicit skill matches were found in this job description.');
  renderSkills('Opportunities', `Skills to address (${result.missingSkills.length})`, result.missingSkills, '#FFF1E1', '#B67431', 'No missing skills were found in this job description.');

  section('Action plan', 'Your next moves');
  result.suggestions.forEach((suggestion: Suggestion, index) => {
    const title = printable(suggestion.title);
    const detail = printable(suggestion.detail);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    const titleLines = doc.splitTextToSize(title, contentWidth - 78) as string[];
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const lines = doc.splitTextToSize(detail, contentWidth - 78) as string[];
    const height = 48 + (titleLines.length - 1) * 14 + lines.length * 14;
    ensure(height + 10);
    doc.setFillColor('#FFFFFF'); doc.setDrawColor('#E8EAF1');
    doc.roundedRect(left, y - 16, contentWidth, height, 9, 9, 'FD');
    doc.setFillColor('#F0EEFF'); doc.roundedRect(left + 15, y, 24, 24, 7, 7, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(violet); doc.text(String(index + 1), left + 27, y + 16, { align: 'center' });
    doc.setTextColor(ink); doc.setFontSize(11);
    titleLines.forEach((line, lineIndex) => doc.text(line, left + 51, y + 10 + lineIndex * 14));
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(muted);
    lines.forEach((line, lineIndex) => doc.text(line, left + 51, y + 30 + (titleLines.length - 1) * 14 + lineIndex * 14));
    y += height + 3;
  });

  ensure(33);
  y += 9;
  doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(muted);
  doc.text('Only claim skills and experience you can genuinely support.', left, y);

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setDrawColor('#E5E8F0'); doc.line(left, pageHeight - 51, right, pageHeight - 51);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor('#929BAC');
    const source = printable(result.fileName);
    doc.text(source.length > 52 ? `${source.slice(0, 49)}...` : source, left, pageHeight - 34);
    doc.text(`Forma  |  Page ${page} of ${totalPages}`, right, pageHeight - 34, { align: 'right' });
  }
  return doc;
}

export function downloadReport(result: AnalysisResult): void {
  const stem = result.fileName.replace(/\.(pdf|docx)$/i, '').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'resume';
  const blob = buildReport(result).output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${stem}-analysis.pdf`;
  link.target = '_blank';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
