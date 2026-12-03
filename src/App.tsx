import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, CircleCheck, Clock3, Download, FileText, LockKeyhole, RotateCcw, ShieldCheck, Sparkles, UploadCloud, WandSparkles, X, Zap } from 'lucide-react';
import type { AnalysisResult, Suggestion } from './types';

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const allowed = ['pdf', 'docx'];

function Logo() {
  return <div className="logo-lockup"><div className="logo-mark"><span /></div><span>forma<span className="logo-dot">.</span></span></div>;
}

function ScoreRing({ score }: { score: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDisplay(score); return; }
    const started = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const t = Math.min(1, (now - started) / 1200);
      setDisplay(Math.round(score * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [score]);
  return <div className="score-ring" style={{ '--score': `${display}%` } as React.CSSProperties} aria-label={`Compatibility score ${score} out of 100`} role="img">
    <div className="score-inner"><span className="score-number">{display}</span><span className="score-total">/ 100</span></div>
  </div>;
}

function MetricBar({ label, value }: { label: string; value: number }) {
  return <div className="metric"><div className="metric-top"><span>{label}</span><strong>{value}%</strong></div><div className="metric-track"><div className="metric-fill" style={{ width: `${value}%` }} /></div></div>;
}

function SuggestionCard({ suggestion, index }: { suggestion: Suggestion; index: number }) {
  const [open, setOpen] = useState(index === 0);
  return <div className={`suggestion ${open ? 'suggestion-open' : ''}`}>
    <button className="suggestion-button" onClick={() => setOpen(!open)} aria-expanded={open}>
      <span className="suggestion-icon"><Sparkles size={17} strokeWidth={1.8} /></span>
      <span className="suggestion-heading"><strong>{suggestion.title}</strong><small>{suggestion.priority}</small></span>
      <ChevronDown size={18} className="suggestion-chevron" />
    </button>
    {open && <p className="suggestion-detail">{suggestion.detail}</p>}
  </div>;
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<'demo' | 'ai'>('demo');
  const [aiAvailable, setAiAvailable] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [activeSkillTab, setActiveSkillTab] = useState<'matched' | 'missing'>('matched');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetch('/api/health').then(r => r.json()).then(data => setAiAvailable(Boolean(data.aiAvailable))).catch(() => undefined); }, []);

  const selectFile = (next?: File) => {
    if (!next) return;
    const ext = next.name.split('.').pop()?.toLowerCase();
    if (!ext || !allowed.includes(ext)) { setError('Please choose a PDF or DOCX file.'); return; }
    if (next.size > MAX_FILE_SIZE) { setError('Your resume must be smaller than 8 MB.'); return; }
    setFile(next); setError('');
  };
  const onDrop = (event: DragEvent) => { event.preventDefault(); setIsDragging(false); selectFile(event.dataTransfer.files[0]); };
  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => selectFile(event.target.files?.[0]);

  const analyze = async () => {
    if (!file) return setError('Upload your resume to continue.');
    if (description.trim().length < 80) return setError('Please add a job description of at least 80 characters.');
    setLoading(true); setError('');
    const data = new FormData();
    data.append('resume', file); data.append('jobDescription', description.trim()); data.append('mode', mode);
    try {
      const response = await fetch('/api/analyze', { method: 'POST', body: data });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Analysis failed. Please try again.');
      setResult(payload as AnalysisResult);
      setActiveSkillTab('matched');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.'); }
    finally { setLoading(false); }
  };
  const reset = () => { setResult(null); setFile(null); setDescription(''); setError(''); if (inputRef.current) inputRef.current.value = ''; window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const download = async () => {
    if (!result || downloading) return;
    setDownloading(true); setDownloadError('');
    try { const { downloadReport } = await import('./report'); downloadReport(result); }
    catch { setDownloadError('Could not create the report. Please try again.'); }
    finally { setDownloading(false); }
  };

  return <div className="app-shell">
    <header className="site-header"><div className="header-content"><Logo /><div className="header-right"><span className="header-caption">A clearer path to your next role</span><span className="header-divider" /><span className="header-status"><span /> Ready when you are</span></div></div></header>
    {!result ? <>
      <main className="home-main">
        <section className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> YOUR CAREER, MORE CLEARLY</div><h1>Make your next<br />move <em>count.</em></h1><p className="hero-description">See how your resume stacks up against the role you want—and exactly where to make it stronger.</p>
          <div className="hero-benefits"><div><span><Check size={17} /></span>Understand your fit</div><div><span><Check size={17} /></span>Spot missing skills</div><div><span><Check size={17} /></span>Get actionable guidance</div></div>
          <div className="hero-footnote"><div className="footnote-avatars"><span>J</span><span>A</span><span>M</span></div><p>Built for people ready<br />for what’s next.</p></div>
        </section>
        <section className="form-panel" aria-label="Analyze your resume"><div className="panel-head"><div><div className="panel-kicker"><Sparkles size={15} /> RESUME INTELLIGENCE</div><h2>Start your analysis</h2><p>Two quick steps to a more confident application.</p></div><span className="panel-head-icon"><WandSparkles size={21} /></span></div>
          <div className="form-content"><div className="field-label"><span className="step-number">01</span><div><strong>Your resume</strong><small>PDF or DOCX, up to 8 MB</small></div></div>
            <input type="file" ref={inputRef} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={onFileChange} className="sr-only" aria-label="Upload resume" />
            <div className={`upload-zone ${isDragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`} onDragOver={e => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={onDrop} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}>
              {file ? <><div className="upload-icon file-icon"><FileText size={23} /></div><div className="upload-copy"><strong>{file.name}</strong><span>{(file.size / 1024).toFixed(0)} KB · Click to replace</span></div><button className="remove-file" aria-label="Remove file" onClick={e => { e.stopPropagation(); setFile(null); if (inputRef.current) inputRef.current.value = ''; }}><X size={16} /></button></> : <><div className="upload-icon"><UploadCloud size={24} strokeWidth={1.7} /></div><div className="upload-copy"><strong>Drop your resume here, or <u>browse files</u></strong><span>We’ll read it securely and never store the file.</span></div></>}
            </div>
            <div className="form-separator" />
            <div className="field-label"><span className="step-number">02</span><div><strong>Job description</strong><small>Paste the role you’re applying for</small></div></div>
            <textarea value={description} onChange={e => { setDescription(e.target.value); if (error) setError(''); }} placeholder="Paste the job description here. Include responsibilities, requirements, and preferred qualifications for the best results…" maxLength={20000} aria-label="Job description" />
            <div className="text-count">{description.length.toLocaleString()} / 20,000</div>
            <div className="mode-row"><div><strong>Analysis mode</strong><span>Choose how we generate insights</span></div><div className="mode-toggle" role="group" aria-label="Analysis mode"><button className={mode === 'demo' ? 'selected' : ''} onClick={() => setMode('demo')} type="button">Demo</button><button className={mode === 'ai' ? 'selected' : ''} onClick={() => setMode('ai')} type="button">AI {aiAvailable && <span className="ai-ready" />}</button></div></div>
            <p className="mode-note">{mode === 'demo' ? 'Demo mode uses local matching rules. No API key needed.' : aiAvailable ? 'AI mode adds personalized feedback using OpenAI.' : 'AI mode requires OPENAI_API_KEY on the server.'}</p>
            {error && <div className="error-banner" role="alert">{error}</div>}
            <button className="primary-button" onClick={analyze} disabled={loading} type="button">{loading ? <><span className="spinner" /> Analyzing your resume…</> : <>Analyze my resume <ArrowUpRight size={19} /></>}</button>
            <div className="privacy-note"><LockKeyhole size={14} /> Your documents are processed in memory and not saved.</div>
          </div></section>
      </main>
      <section className="how-it-works"><div className="how-inner"><div className="how-title"><span>THE PROCESS</span><h2>Clarity in three steps.</h2></div><div className="how-steps"><div><span className="how-icon"><FileText size={21} /></span><strong>Upload your resume</strong><p>Start with a PDF or Word document.</p></div><div><span className="how-icon"><Zap size={21} /></span><strong>Compare to a role</strong><p>We find the signals that matter.</p></div><div><span className="how-icon"><CircleCheck size={21} /></span><strong>Make your move</strong><p>Leave with a practical plan.</p></div></div></div></section>
    </> : <main className="results-main"><div className="results-top"><button className="back-button" onClick={reset}><ArrowLeft size={17} /> New analysis</button><div className="results-meta"><Clock3 size={15} /> Analyzed just now <span /> {result.mode === 'demo' ? 'Demo analysis' : 'AI enhanced'}</div></div><div className="results-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR ANALYSIS</div><h1>Your resume, <em>decoded.</em></h1><p>Here’s how your experience connects to this opportunity.</p></div><div className="results-actions"><button className="download-button" onClick={download} disabled={downloading}><Download size={17} /> {downloading ? 'Preparing PDF…' : 'Download PDF report'}</button><button className="outline-button" onClick={reset}><RotateCcw size={17} /> Analyze another</button></div></div>{downloadError && <div className="error-banner" role="alert">{downloadError}</div>}
      <div className="results-grid"><section className="score-card"><div className="card-topline"><span>OVERALL COMPATIBILITY</span><span className="card-sparkle"><Sparkles size={17} /></span></div><div className="score-content"><ScoreRing score={result.score} /><div className="score-text"><span className="verdict-pill"><span /> {result.verdict}</span><h2>{result.score >= 80 ? 'You’re well aligned.' : result.score >= 60 ? 'A strong starting point.' : 'Your story can be stronger.'}</h2><p>{result.summary}</p></div></div><div className="score-bottom"><FileText size={16} /><span>{result.fileName}</span><span className="score-mode">{result.mode === 'demo' ? 'Demo mode' : 'AI enhanced'}</span></div></section>
        <section className="metrics-card"><div className="card-topline"><span>AT A GLANCE</span><span className="metrics-mark">↗</span></div><h3>Where you stand</h3><p>Three signals that shape your match.</p><div className="metrics-list"><MetricBar label="Skills match" value={result.metrics.skillsMatch} /><MetricBar label="Role alignment" value={result.metrics.roleAlignment} /><MetricBar label="Resume clarity" value={result.metrics.resumeClarity} /></div><div className="metrics-foot">Scores are guidance, not a hiring prediction.</div></section>
        <section className="skills-card"><div className="card-topline"><span>SKILL BREAKDOWN</span><span className="card-sparkle"><Check size={17} /></span></div><h3>The details matter.</h3><div className="skill-tabs" role="tablist"><button role="tab" aria-selected={activeSkillTab === 'matched'} className={activeSkillTab === 'matched' ? 'active' : ''} onClick={() => setActiveSkillTab('matched')}>Matched <span>{result.matchedSkills.length}</span></button><button role="tab" aria-selected={activeSkillTab === 'missing'} className={activeSkillTab === 'missing' ? 'active' : ''} onClick={() => setActiveSkillTab('missing')}>To address <span>{result.missingSkills.length}</span></button></div><div className="skill-list">{(activeSkillTab === 'matched' ? result.matchedSkills : result.missingSkills).length ? (activeSkillTab === 'matched' ? result.matchedSkills : result.missingSkills).map(skill => <div className="skill-item" key={skill.name}><span className={activeSkillTab === 'matched' ? 'skill-symbol matched' : 'skill-symbol missing'}>{activeSkillTab === 'matched' ? <Check size={15} /> : '+'}</span><div><strong>{skill.name}</strong>{skill.evidence && <small>{skill.evidence}</small>}</div></div>) : <div className="empty-skills">{activeSkillTab === 'matched' ? 'No explicit skill matches found yet. Try a more detailed job description.' : 'No missing skills found in this job description.'}</div>}</div></section>
        <section className="suggestions-card"><div className="card-topline"><span>YOUR NEXT MOVES</span><span className="card-sparkle"><WandSparkles size={17} /></span></div><h3>Make it even better.</h3><p>Focused improvements for this application.</p><div className="suggestions-list">{result.suggestions.map((s, i) => <SuggestionCard key={`${s.title}-${i}`} suggestion={s} index={i} />)}</div><div className="suggestions-foot"><ShieldCheck size={16} /> Only claim skills and experience you can genuinely support.</div></section></div>
      <div className="results-cta"><div><span>READY FOR THE NEXT ROLE?</span><h2>Keep the momentum going.</h2><p>Every application is a chance to tell your story better.</p></div><button onClick={reset}>Analyze another resume <ArrowUpRight size={18} /></button></div>
    </main>}
    <footer className="site-footer"><div><Logo /><span>Thoughtful tools for meaningful moves.</span></div><span>© {new Date().getFullYear()} Forma · Built with your privacy in mind</span></footer>
  </div>;
}

export default App;
