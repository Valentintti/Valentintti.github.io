import type { CandidateMetrics } from '../types/analytics';
export interface CoachInput {
  candidate: CandidateMetrics;
}
export interface CoachOutput {
  title: string;
  summary: string;
  drills: string[];
}
export interface CoachProvider {
  generateSummary(input: CoachInput): Promise<CoachOutput>;
}
