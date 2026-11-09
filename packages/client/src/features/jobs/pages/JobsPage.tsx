import ConfirmDialog from "@/components/common/ConfirmDialog";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/useDebounce";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { JobSummary } from "../api/jobs.api";
import JobCard from "../components/JobCard";
import { useDeleteJob, useJobs } from "../hooks/useJobs";

export default function JobsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState(""); // error text for the user
  // The job the user is about to delete. While it is set, the dialog is open.
  const [jobToDelete, setJobToDelete] = useState<JobSummary | null>(null);

  // The search is sent 300 ms after the user stops typing
  const debouncedSearch = useDebounce(search);

  const { data: jobs, isLoading, isError } = useJobs(debouncedSearch);
  const remove = useDeleteJob();

  // The user confirmed in the dialog: delete the job
  const confirmDelete = () => {
    if (!jobToDelete) return;

    setMessage("");
    remove.mutate(jobToDelete.id, {
      onSuccess: () => setJobToDelete(null),
      onError: () => {
        setJobToDelete(null);
        setMessage("Could not delete the job description. Please try again.");
      },
    });
  };

  return (
    <div>
      {/* Title and add button */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Targets</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Job Descriptions
          </h1>
          <p className="mt-1 text-muted-foreground">
            Roles you want to compare your CV against.
          </p>
        </div>

        <Link to="/jobs/new" className={buttonVariants()}>
          <Plus aria-hidden />
          Add job description
        </Link>
      </div>

      {/* Search */}
      <div className="relative mt-6">
        <Search
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          className="pl-9"
          placeholder="Search title or company"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {message && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {message}
        </p>
      )}

      {/* The jobs */}
      {isLoading && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Loading your job descriptions…
        </p>
      )}
      {isError && (
        <p className="mt-10 text-center text-sm text-destructive">
          Could not load your job descriptions. Please refresh the page.
        </p>
      )}
      {jobs && jobs.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          {debouncedSearch
            ? "No job descriptions match your search."
            : "You haven't added a job description yet. Click Add job description to start."}
        </p>
      )}
      {jobs && jobs.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onView={(item) => navigate(`/jobs/${item.id}`)}
              onAnalyze={(item) => navigate(`/analyze?jobId=${item.id}`)}
              onDelete={setJobToDelete}
            />
          ))}
        </div>
      )}

      {/* Asks for confirmation before deleting */}
      <ConfirmDialog
        open={jobToDelete !== null}
        title="Delete this job description?"
        description={`${jobToDelete?.title ?? "This job description"} will be removed from your list. This cannot be undone.`}
        isLoading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setJobToDelete(null)}
      />
    </div>
  );
}
