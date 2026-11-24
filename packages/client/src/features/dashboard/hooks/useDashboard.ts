import { useQuery } from "@tanstack/react-query";
import { getDashboard } from "../api/dashboard.api";

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.data?.recentAnalyses.some(
        (item) => item.status === "PROCESSING",
      )
        ? 3000
        : false,
  });
}
