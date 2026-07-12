import type { CandidateMetrics } from './analytics';
import type { GameProfileId, UserConfig } from './config';
export type Confidence = 'low' | 'medium' | 'medium_high' | 'high';
export interface SensitivityRecommendation {
  decision: 'adjust' | 'keep' | 'insufficient';
  recommendedMultiplierRange: [number, number];
  recommendedMultiplier: number;
  recommendedGameSensitivity: number;
  confidence: Confidence;
  signals: string[];
  abPassed: boolean;
  fatigueDetected: boolean;
}
export interface LabReport {
  schemaVersion: 1 | 2;
  id: string;
  createdAt: string;
  gameProfileId: GameProfileId;
  userConfig: UserConfig;
  candidates: CandidateMetrics[];
  recommendation: SensitivityRecommendation;
  sessionIds: string[];
}
