import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { CvFilters } from "../api/cvs.api";
import { deleteCv, listCvs, uploadCv } from "../api/cvs.api";

// The CV list. It is fetched again whenever the filters change.
export function useCvs(filters: CvFilters) {
  return useQuery({
    queryKey: ["cvs", filters],
    queryFn: () => listCvs(filters),
    // While new results load, keep showing the old ones (no flicker)
    placeholderData: keepPreviousData,
  });
}

export function useUploadCv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadCv,
    // The list is outdated now: load it again
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cvs"] }),
  });
}

export function useDeleteCv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCv,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cvs"] }),
  });
}
