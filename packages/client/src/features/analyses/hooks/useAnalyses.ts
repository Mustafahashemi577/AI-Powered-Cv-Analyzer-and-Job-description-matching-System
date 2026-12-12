import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import type { AnalysisFilters } from "../api/analyses.api";
import {
  deleteAnalysis,
  getAnalysis,
  listAnalyses,
  startAnalysis,
} from "../api/analyses.api";

export function useStartAnalysis() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startAnalysis,
    // The history has a new row now: load it again the next time it is shown
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["analyses", "list"] }),
  });
}

export function useAnalysis(id: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["analyses", "detail", id],
    queryFn: () => getAnalysis(id ?? ""),
    enabled: id !== undefined,
    refetchInterval: (query) =>
      query.state.data?.status === "PROCESSING" ? 3000 : false,
  });

  // When the result is ready, the counters on the CV and job cards
  // and the history list are outdated: load them again next time
  const status = query.data?.status;
  useEffect(() => {
    if (status === "COMPLETED") {
      queryClient.invalidateQueries({ queryKey: ["cvs"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["analyses", "list"] });
    }
  }, [status, queryClient]);

  return query;
}

// The history table. It is fetched again whenever a filter or the page changes.
export function useAnalyses(filters: AnalysisFilters) {
  return useQuery({
    queryKey: ["analyses", "list", filters],
    queryFn: () => listAnalyses(filters),
    // While new results load, keep showing the old ones (no flicker)
    placeholderData: keepPreviousData,
    // While an analysis is still running, check again every 3 seconds
    refetchInterval: (query) =>
      query.state.data?.items.some((item) => item.status === "PROCESSING")
        ? 3000
        : false,
  });
}

export function useDeleteAnalysis() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAnalysis,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analyses", "list"] });
      // The counters on the CV and job cards changed too
      queryClient.invalidateQueries({ queryKey: ["cvs"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}
