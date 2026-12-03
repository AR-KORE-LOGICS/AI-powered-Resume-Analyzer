# Forma — Resume Analyzer

A responsive React, TypeScript, and Tailwind CSS app that compares a PDF or DOCX resume with a job description. It shows a compatibility score, skill matches, gaps, and practical suggestions, and lets users download a designed PDF report. **Demo mode works without an API key.** Optional AI mode uses OpenAI for tailored written feedback.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- Optional: an OpenAI API key for AI mode

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed. Open the Vite URL printed in the terminal (normally `http://127.0.0.1:5173`). The API runs at `http://127.0.0.1:3001` and Vite proxies `/api` to it.

To try the app immediately, upload `examples/demo-resume.pdf` and paste the contents of `examples/demo-job-description.txt` into the job description field. Both are fictional samples.

Leave `OPENAI_API_KEY` empty for Demo mode. To enable AI mode, set it only in `.env` on the server:

```dotenv
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o-mini
PORT=3001
HOST=127.0.0.1
```

The browser never receives the key. AI mode sends extracted resume text and the job description to the OpenAI Responses API. The request uses `store: false`; review your provider's data policies before enabling it for real applicants. Demo mode processes content locally on the server and makes no AI API call.

After an analysis, select **Download PDF report** on the results page. The browser generates the PDF from the current result; it includes the score, summary, matching and missing skills, and improvement suggestions. No report is saved on the server. Dashboard entrance and progress animations respect the system's reduced motion preference.

## Build and run

```bash
npm run build
npm start
```

The Express server serves the built site and API on port 3001. For deployment, use a Node.js host, set `OPENAI_API_KEY` as a server secret if desired, run `npm ci && npm run build`, then `npm start`. Put HTTPS and your host's normal reverse proxy in front of the app. Set `PORT` to your host's assigned port and `HOST=0.0.0.0` if the platform requires network binding. If you change the API port during local development, update the proxy target in `vite.config.ts`.

## Validation

```bash
npm test
npm run build
```

The API accepts one PDF or DOCX up to 8 MB and a job description between 80 and 20,000 characters. It checks file signatures, extracts text in memory with `pdfjs-dist` or `mammoth`, and rejects image-only or unreadable files. Uploaded files and extracted text are not written to disk or a database. The client holds results in memory until refresh or a new analysis.

The compatibility score is a **heuristic**, not a hiring prediction. Demo mode weights identified skill matches (65%), role language overlap (20%), and evidence of clear, quantified achievements (15%). AI mode keeps this reproducible score and asks the model only for summary and improvement suggestions. Users should verify every suggestion and never add unsupported experience.

## Project structure

- `src/` — React dashboard and styles
- `server/index.ts` — upload, extraction, validation, API, and production static serving
- `server/analysis.ts` — demo scoring and optional AI feedback
- `src/report.ts` — client-side PDF report generation
- `.env.example` — server environment template
