import 'dotenv/config';
import express, { type ErrorRequestHandler } from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeDemo, enhanceWithAI } from './analysis';

const app = express();
const port = Number(process.env.PORT) || 3001;
const host = process.env.HOST || '127.0.0.1';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

app.disable('x-powered-by');
app.get('/api/health', (_req, res) => res.json({ ok: true, aiAvailable: Boolean(process.env.OPENAI_API_KEY) }));

app.post('/api/analyze', upload.single('resume'), async (req, res, next) => {
  try {
    const file = req.file;
    const job = typeof req.body.jobDescription === 'string' ? req.body.jobDescription.trim() : '';
    const mode = req.body.mode === 'ai' ? 'ai' : 'demo';
    if (!file) return res.status(400).json({ error: 'Choose a PDF or DOCX resume to continue.' });
    if (job.length < 80) return res.status(400).json({ error: 'Add a job description of at least 80 characters.' });
    if (job.length > 20000) return res.status(400).json({ error: 'The job description is too long (20,000 character limit).' });
    const ext = path.extname(file.originalname).toLowerCase();
    let resume = '';
    if (ext === '.pdf' && file.buffer.subarray(0, 5).toString() === '%PDF-') {
      const loadingTask = getDocument({ data: new Uint8Array(file.buffer), useSystemFonts: true, disableFontFace: true });
      const document = await loadingTask.promise;
      const pages: string[] = [];
      try {
        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
          const page = await document.getPage(pageNumber);
          const content = await page.getTextContent();
          pages.push(content.items.map(item => 'str' in item ? item.str : '').join(' '));
        }
      } finally { await loadingTask.destroy(); }
      resume = pages.join('\n');
    } else if (ext === '.docx' && file.buffer.subarray(0, 2).toString() === 'PK') {
      resume = (await mammoth.extractRawText({ buffer: file.buffer })).value;
    } else {
      return res.status(400).json({ error: 'Only valid PDF and DOCX files are supported.' });
    }
    resume = resume.replace(/\0/g, '').trim();
    if (resume.length < 80) return res.status(422).json({ error: 'We could not extract enough text. Try a text-based PDF or DOCX.' });
    const base = analyzeDemo(resume, job, file.originalname);
    if (mode === 'ai') {
      if (!process.env.OPENAI_API_KEY) return res.status(400).json({ error: 'AI mode is unavailable. Add OPENAI_API_KEY to the server environment, or choose Demo mode.' });
      return res.json(await enhanceWithAI(base, resume, job, process.env.OPENAI_API_KEY));
    }
    return res.json(base);
  } catch (error) { return next(error); }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
app.use(express.static(path.join(root, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'The file is too large. Choose a resume under 8 MB.' });
  if (error instanceof multer.MulterError) return res.status(400).json({ error: 'Upload one PDF or DOCX file.' });
  console.error('Analysis failed:', error instanceof Error ? error.message : error);
  const message = error instanceof Error && error.message.includes('AI service') ? 'The AI service is unavailable right now. Try Demo mode or retry shortly.' :
    error instanceof SyntaxError ? 'The AI response could not be read. Please retry or use Demo mode.' :
    'We could not analyze this file. Check that it is a valid, text-based PDF or DOCX and try again.';
  return res.status(500).json({ error: message });
};
app.use(errorHandler);

app.listen(port, host, () => console.log(`Resume Analyzer API ready at http://${host}:${port}`));
