import { describe, expect, it, vi } from 'vitest';
import { analyzeDemo, enhanceWithAI } from './analysis';

const job = 'We seek a React and TypeScript developer with SQL experience. You will build user interfaces, collaborate with the team, and deliver accessible web products for customers.';
const resume = 'Frontend developer. Built React and TypeScript products for 40,000 users. Improved page speed by 25%. Led a team to deliver accessible interfaces. Experienced with SQL and customer research.';

describe('demo analysis', () => {
  it('identifies supported skills and returns a bounded score', () => {
    const result = analyzeDemo(resume, job, 'resume.pdf');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.matchedSkills.map(s => s.name)).toEqual(expect.arrayContaining(['React', 'TypeScript', 'SQL']));
    expect(result.missingSkills.map(s => s.name)).not.toContain('React');
    expect(result.suggestions.length).toBeGreaterThanOrEqual(3);
  });
  it('flags missing requirements without claiming experience', () => {
    const result = analyzeDemo('Developed websites and improved conversion by 15%.', job, 'resume.docx');
    expect(result.missingSkills.map(s => s.name)).toContain('React');
    expect(result.matchedSkills.map(s => s.name)).not.toContain('React');
  });
  it('adds AI feedback while preserving the calculated score', async () => {
    const base = analyzeDemo(resume, job, 'resume.pdf');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ output: [{ content: [{ text: JSON.stringify({ summary: 'Your strongest evidence fits the role.', suggestions: [{ title: 'Show scope', detail: 'Add a concrete outcome to the React project.', priority: 'Quick win' }] }) }] }] }), { status: 200 }));
    try {
      const result = await enhanceWithAI(base, resume, job, 'test-key');
      expect(result.mode).toBe('ai');
      expect(result.score).toBe(base.score);
      expect(result.suggestions[0].title).toBe('Show scope');
      expect(fetchMock).toHaveBeenCalledWith('https://api.openai.com/v1/responses', expect.objectContaining({ method: 'POST' }));
      expect(JSON.parse(fetchMock.mock.calls[0][1]!.body as string).store).toBe(false);
    } finally { fetchMock.mockRestore(); }
  });
});
