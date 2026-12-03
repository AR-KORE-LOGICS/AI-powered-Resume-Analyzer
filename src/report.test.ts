import { describe, expect, it, vi } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { analyzeDemo } from '../server/analysis';
import { buildReport, downloadReport } from './report';

describe('PDF report', () => {
  it('contains the score, skills, and suggestions in a valid PDF', async () => {
    const result = analyzeDemo(
      'Built React and TypeScript applications used by 10000 customers. Led a team and improved delivery by 20 percent.',
      'We need React, TypeScript, SQL, AWS and Docker experience. You will build software and collaborate with engineers across product teams to deliver accessible customer experiences.',
      'sample-resume.pdf'
    );
    const bytes = new Uint8Array(buildReport(result).output('arraybuffer'));
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const task = getDocument({ data: bytes, useSystemFonts: true, disableFontFace: true });
    const pdf = await task.promise;
    try {
      const pages: string[] = [];
      for (let page = 1; page <= pdf.numPages; page++) {
        const content = await (await pdf.getPage(page)).getTextContent();
        pages.push(content.items.map(item => 'str' in item ? item.str : '').join(' '));
      }
      const text = pages.join(' ');
      expect(text).toContain(String(result.score));
      expect(text).toContain('Matching skills');
      expect(text).toContain('Skills to address');
      expect(text).toContain('React');
      expect(text).toContain('AWS');
      expect(text).toContain('Your next moves');
      expect(text).toContain(result.suggestions[0].title);
    } finally { await task.destroy(); }
  });
  it('dispatches a named browser download from the current result', () => {
    const result = analyzeDemo('Built React products for 10000 users and improved speed by 20 percent.', 'We need React and SQL experience to build software products, collaborate with engineers, and support customers across our platform.', 'My Resume.pdf');
    const link = { href: '', download: '', target: '', rel: '', click: vi.fn(), remove: vi.fn() };
    const appendChild = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:test-report');
    vi.stubGlobal('document', { createElement: vi.fn(() => link), body: { appendChild } });
    vi.stubGlobal('window', { setTimeout: vi.fn() });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });
    try {
      downloadReport(result);
      expect(createObjectURL).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }));
      expect(link.download).toBe('My-Resume-analysis.pdf');
      expect(link.href).toBe('blob:test-report');
      expect(link.click).toHaveBeenCalledOnce();
      expect(link.remove).toHaveBeenCalledOnce();
      expect(appendChild).toHaveBeenCalledWith(link);
    } finally { vi.unstubAllGlobals(); }
  });
});
