export interface SkillMatch {
  name: string;
  evidence?: string;
}

export interface Suggestion {
  title: string;
  detail: string;
  priority: 'High impact' | 'Quick win' | 'Polish';
}

export interface AnalysisResult {
  score: number;
  verdict: string;
  summary: string;
  matchedSkills: SkillMatch[];
  missingSkills: SkillMatch[];
  suggestions: Suggestion[];
  metrics: {
    skillsMatch: number;
    roleAlignment: number;
    resumeClarity: number;
  };
  mode: 'demo' | 'ai';
  fileName: string;
  analyzedAt: string;
}
