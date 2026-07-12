export type Locale = 'zh' | 'en';

export interface LocalizedText {
  zh: string;
  en: string;
}

export interface OSApp {
  id: 'about' | 'work' | 'lab' | 'toolkit' | 'resume' | 'ask' | 'contact';
  name: string;
  icon: string;
  accent: string;
  dockOrder: number;
  mobileMode: 'sheet' | 'page';
}

export interface CaseSection {
  eyebrow: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  bullets?: LocalizedText[];
}

export interface ProjectCase {
  slug: string;
  index: string;
  title: LocalizedText;
  shortTitle: LocalizedText;
  category: LocalizedText;
  period: string;
  role: LocalizedText;
  oneLiner: LocalizedText;
  userProblem: LocalizedText;
  productJudgment: LocalizedText;
  aiSolution: LocalizedText;
  validation: LocalizedText;
  tags: string[];
  accent: string;
  signal: LocalizedText;
  sections: CaseSection[];
}

export interface GuidedAnswer {
  id: string;
  question: LocalizedText;
  keywords: { zh: string[]; en: string[] };
  answer: LocalizedText;
  projectSlug?: string;
}
