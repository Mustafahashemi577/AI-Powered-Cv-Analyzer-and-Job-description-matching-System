import { api } from "@/api/axios";
import type { AnalysisListItem } from "@/features/analyses/api/analyses.api";

export type CategoryScore = {
  category: string;
  percent: number;
};

export type Dashboard = {
  totalCvs: number;
  totalAnalyses: number;
  avgCvScore: number | null;
  avgJobMatch: number | null;
  categoryScores: CategoryScore[];
  recentAnalyses: AnalysisListItem[];
};

export async function getDashboard() {
  const { data } = await api.get<Dashboard>("/dashboard");
  return data;
}
