import { useMutation, useQuery } from "@tanstack/react-query";
import { getAnalysis, startAnalysis } from "../api/analyses.api";

export function useStartAnalysis() {
  return useMutation({ mutationFn: startAnalysis });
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
