import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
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
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["analyses", "list"] }),
  });
}

export function useAnalysis(id: string | undefined) {
  return useQuery({
    queryKey: ["analyses", "detail", id],
    queryFn: () => getAnalysis(id ?? ""),
    enabled: id !== undefined,
    refetchInterval: (query) =>
      query.state.data?.status === "PROCESSING" ? 1500 : false,
  });
}

export function useAnalyses(filters: AnalysisFilters) {
  return useQuery({
    queryKey: ["analyses", "list", filters],
    queryFn: () => listAnalyses(filters),
    placeholderData: keepPreviousData,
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
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["analyses", "list"] }),
  });
}
