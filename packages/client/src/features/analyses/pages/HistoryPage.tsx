import ConfirmDialog from "@/components/common/ConfirmDialog";
import StatusBadge from "@/components/common/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate } from "@/lib/format";
import { Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { AnalysisFilters, AnalysisListItem } from "../api/analyses.api";
import { useAnalyses, useDeleteAnalysis } from "../hooks/useAnalyses";

// The same look for the three filter dropdowns
const selectClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default function HistoryPage() {
  const [search, setSearch] = useState("");
  const [days, setDays] = useState<AnalysisFilters["days"]>("");
  const [score, setScore] = useState<AnalysisFilters["score"]>("");
  const [status, setStatus] = useState<AnalysisFilters["status"]>("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState(""); // error text for the user
  // The analysis the user is about to delete. While it is set, the dialog is open.
  const [analysisToDelete, setAnalysisToDelete] =
    useState<AnalysisListItem | null>(null);

  // The search is sent 300 ms after the user stops typing
  const debouncedSearch = useDebounce(search);
  const hasFilters =
    debouncedSearch !== "" || days !== "" || score !== "" || status !== "";

  const { data, isLoading, isError } = useAnalyses({
    search: debouncedSearch,
    days,
    score,
    status,
    page,
  });
  const remove = useDeleteAnalysis();

  const items = data?.items ?? [];

  // The user confirmed in the dialog: delete the analysis
  const confirmDelete = () => {
    if (!analysisToDelete) return;

    setMessage("");
    remove.mutate(analysisToDelete.id, {
      onSuccess: () => {
        // If it was the only row on this page, go back one page
        if (items.length === 1 && page > 1) setPage(page - 1);
        setAnalysisToDelete(null);
      },
      onError: () => {
        setAnalysisToDelete(null);
        setMessage("Could not delete the analysis. Please try again.");
      },
    });
  };

  return (
    <div>
      {/* Title */}
      <p className="eyebrow">History</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Analysis History
      </h1>
      <p className="mt-1 text-muted-foreground">
        Every comparison you&apos;ve run.
      </p>

      {/* Search and filters. Each change goes back to page 1. */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            className="pl-9"
            placeholder="Job title"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          aria-label="Filter by date"
          value={days}
          onChange={(event) => {
            setDays(event.target.value as AnalysisFilters["days"]);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">Any date</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>

        <select
          aria-label="Filter by score"
          value={score}
          onChange={(event) => {
            setScore(event.target.value as AnalysisFilters["score"]);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">Any score</option>
          <option value="STRONG">Strong (80 to 100)</option>
          <option value="GOOD">Good (60 to 79)</option>
          <option value="PARTIAL">Partial (40 to 59)</option>
          <option value="WEAK">Weak (below 40)</option>
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as AnalysisFilters["status"]);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">Any status</option>
          <option value="PROCESSING">Processing</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {message && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {message}
        </p>
      )}

      {isLoading && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Loading your analyses…
        </p>
      )}
      {isError && (
        <p className="mt-10 text-center text-sm text-destructive">
          Could not load your analyses. Please refresh the page.
        </p>
      )}
      {data && items.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "No analyses match your filters."
            : "You haven't run an analysis yet. Open Analyze CV to start."}
        </p>
      )}

      {/* The table */}
      {data && items.length > 0 && (
        <div className="glass mt-6 rounded-2xl p-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">CV</th>
                  <th className="px-3 py-3 font-medium">Job</th>
                  <th className="px-3 py-3 font-medium">Compatibility</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-3 font-mono text-xs">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <div
                        className="max-w-56 truncate"
                        title={item.cv.fileName}
                      >
                        {item.cv.fileName}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="max-w-56 truncate">
                        {item.jobDescription.title}
                      </div>
                      {item.jobDescription.company && (
                        <div className="max-w-56 truncate text-xs text-muted-foreground">
                          {item.jobDescription.company}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {item.totalScore === null ? "—" : `${item.totalScore}%`}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/analyses/${item.id}`}
                          className={buttonVariants({
                            variant: "ghost",
                            size: "sm",
                          })}
                        >
                          View
                        </Link>
                        {/* A running analysis cannot be deleted */}
                        {item.status !== "PROCESSING" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setAnalysisToDelete(item)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pages */}
          <div className="mt-4 flex items-center justify-between px-3">
            <p className="font-mono text-xs text-muted-foreground">
              Page {data.page} of {data.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Asks for confirmation before deleting */}
      <ConfirmDialog
        open={analysisToDelete !== null}
        title="Delete this analysis?"
        description={`The analysis of ${analysisToDelete?.cv.fileName ?? "this CV"} for ${analysisToDelete?.jobDescription.title ?? "this job"} and all its results will be deleted permanently. This cannot be undone.`}
        isLoading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setAnalysisToDelete(null)}
      />
    </div>
  );
}
