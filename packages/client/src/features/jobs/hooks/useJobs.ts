import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { createJob, deleteJob, getJob, listJobs } from "../api/jobs.api";

// The job list. It is fetched again whenever the search text changes.
export function useJobs(search: string) {
  return useQuery({
    queryKey: ["jobs", "list", search],
    queryFn: () => listJobs(search),
    // While new results load, keep showing the old ones (no flicker)
    placeholderData: keepPreviousData,
  });
}

// One job, for the View page
export function useJob(id: string | undefined) {
  return useQuery({
    queryKey: ["jobs", "detail", id],
    queryFn: () => getJob(id ?? ""),
    enabled: id !== undefined,
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createJob,
    // The list is outdated now: load it again
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteJob,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });
}
