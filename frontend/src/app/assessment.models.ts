export interface UserProfile {
  currentRole: string;
  experience: number | string;
  marketLocation: string;
  industry?: string;
  skills: string[];
  projects: string[];
  interests: string[];
  careerGoal: string;
  weeklyLearningHours: number;
}

export interface CurrentAssessment {
  summary?: string;
  careerPosition?: string;
  keyObservations?: string[];
}

export interface SkillStrength {
  skill?: string;
  relevance?: string;
  importance?: string;
}

export interface AutomationExposureItem {
  workArea?: string;
  exposure?: string;
  reason?: string;
  recommendedAction?: string;
}

export interface TransferableSkill {
  skill?: string;
  potentialApplications?: string[];
}

export interface FutureCareerPath {
  role?: string;
  fit?: string;
  requiredSkills?: string[];
  timeHorizon?: string;
  confidence?: string;
}

export interface SkillGap {
  skill?: string;
  importance?: string;
  reason?: string;
}

export interface LearningPriority {
  skill?: string;
  priority?: string;
  reason?: string;
}

export interface RoadmapPhase {
  period?: string;
  focus?: string;
  topics?: string[];
  practicalProject?: string;
}

export interface MarketEvidence {
  evidenceAvailable?: boolean;
  limitations?: string;
}

export interface MonthlySalaryRange {
  low?: number | null;
  average?: number | null;
  high?: number | null;
}

export interface SalaryOutlook {
  currencyCode?: string;
  targetRole?: string;
  learningTimeframe?: string;
  currentProfile?: MonthlySalaryRange;
  afterLearning?: MonthlySalaryRange;
  confidence?: string;
  basis?: string;
  caveats?: string[];
}

export interface ConfidenceAndUncertainty {
  overallConfidence?: string;
  assumptions?: string[];
  uncertainties?: string[];
}

export interface AssessmentData {
  currentAssessment?: CurrentAssessment;
  skillStrengths?: SkillStrength[];
  automationExposure?: AutomationExposureItem[];
  transferableSkills?: TransferableSkill[];
  futureCareerPaths?: FutureCareerPath[];
  skillGaps?: SkillGap[];
  learningPriorities?: LearningPriority[];
  '12MonthRoadmap'?: RoadmapPhase[];
  marketEvidence?: MarketEvidence;
  salaryOutlook?: SalaryOutlook;
  confidenceAndUncertainty?: ConfidenceAndUncertainty;
}

export type LevelTone = 'high' | 'medium' | 'low' | 'neutral';
export type ReportTab = 'all' | 'skills' | 'paths' | 'roadmap' | 'evidence';
