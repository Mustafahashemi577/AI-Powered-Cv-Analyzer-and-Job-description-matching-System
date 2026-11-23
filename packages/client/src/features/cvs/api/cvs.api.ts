import { api } from "@/api/axios";
import type { ProcessingStatus } from "@/components/common/StatusBadge";

export type Cv = {
  id: string;
  fileName: string;
  fileType: "PDF" | "DOCX";
  sizeBytes: number;
  status: ProcessingStatus;
  qualityScore: number | null; // empty until the CV has been scored
  analysesCount: number; // finished analyses of this CV
  createdAt: string;
};

export type CvFilters = {
  search: string;
  type: "" | "PDF" | "DOCX"; // "" means all types
};

export async function listCvs(filters: CvFilters) {
  const { data } = await api.get<Cv[]>("/cvs", {
    // Empty values are left out of the request
    params: {
      search: filters.search || undefined,
      type: filters.type || undefined,
    },
  });
  return data;
}

// Files are sent as a form. The server expects the field to be named "file".
export async function uploadCv(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<Cv>("/cvs", formData);
  return data;
}

// A temporary link (valid 5 minutes) to open the CV file
export async function getCvLink(id: string) {
  const { data } = await api.get<{ url: string }>(`/cvs/${id}/link`);
  return data.url;
}

// A temporary link that makes the browser save the file under its original name
export async function getCvDownloadLink(id: string) {
  const { data } = await api.get<{ url: string }>(`/cvs/${id}/download-link`);
  return data.url;
}

export async function deleteCv(id: string) {
  await api.delete(`/cvs/${id}`);
}
