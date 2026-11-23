import { api } from "@/api/axios";

// What a job card shows
export type JobSummary = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  requirementsCount: number; // how many required skills the user entered
  lastScore: number | null; // total score of the newest finished analysis
  createdAt: string;
};

// One job with everything, for the View page
export type JobDetail = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  description: string;
  requiredSkills: string[];
  createdAt: string;
};

export type CreateJobPayload = {
  title: string;
  company?: string;
  location?: string;
  description: string;
  requiredSkills: string[];
};

export async function listJobs(search: string) {
  const { data } = await api.get<JobSummary[]>("/jobs", {
    // An empty search is left out of the request
    params: { search: search || undefined },
  });
  return data;
}

export async function getJob(id: string) {
  const { data } = await api.get<JobDetail>(`/jobs/${id}`);
  return data;
}

export async function createJob(payload: CreateJobPayload) {
  const { data } = await api.post<JobSummary>("/jobs", payload);
  return data;
}

export async function deleteJob(id: string) {
  await api.delete(`/jobs/${id}`);
}
