import { api } from "@/api/axios";
import type { ProcessingStatus } from "@/components/common/StatusBadge";

export type AnalysisStage =
  | "EXTRACTING"
  | "SKILLS"
  | "COMPARING"
  | "RECOMMENDATIONS";

export type Band = "STRONG" | "GOOD" | "PARTIAL" | "WEAK";

export type AnalysisCategory = {
  category: string;
  weight: number; // the points this category could give
  points: number; // the points it gave
  percent: number; // points as a share of weight, from 0 to 100
  level: number | null; // 0 to 4, only for categories rated by the model
  reason: string | null;
  evidence: string | null;
};

export type AnalysisSkill = {
  skill: string;
  importance: "MUST_HAVE" | "NICE_TO_HAVE";
  result: "EXACT" | "RELATED" | "MISSING";
  note: string | null;
};

export type AnalysisRecommendation = {
  severity: "HIGH" | "MEDIUM" | "LOW";
  category: string;
  title: string;
  problem: string | null;
  suggestion: string | null;
};

export type Analysis = {
  id: string;
  status: ProcessingStatus;
  stage: AnalysisStage | null; // the step running now, empty when finished
  totalScore: number | null;
  band: Band | null;
  warning: string | null;
  summary: string | null;
  strengths: string[];
  improvements: string[];
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
  cv: { id: string; fileName: string };
  jobDescription: { id: string; title: string; company: string | null };
  categories: AnalysisCategory[];
  skills: AnalysisSkill[];
  recommendations: AnalysisRecommendation[];
};

// The server answers at once and keeps working in the background
export async function startAnalysis(payload: { cvId: string; jobId: string }) {
  const { data } = await api.post<{ id: string }>("/analyses", payload);
  return data;
}

export async function getAnalysis(id: string) {
  const { data } = await api.get<Analysis>(`/analyses/${id}`);
  return data;
}
