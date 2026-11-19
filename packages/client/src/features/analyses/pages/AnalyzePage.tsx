import { Button, buttonVariants } from "@/components/ui/button";
import { useCvs } from "@/features/cvs/hooks/useCvs";
import { useJobs } from "@/features/jobs/hooks/useJobs";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isAxiosError } from "axios";
import { Check, Plus, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useStartAnalysis } from "../hooks/useAnalyses";

type ChoiceCardProps = {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  subtitle: ReactNode;
};

// A card the user can click to choose it
function ChoiceCard({
  selected,
  disabled = false,
  onClick,
  title,
  subtitle,
}: ChoiceCardProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "relative rounded-[14px] border bg-white/70 p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        selected
          ? "border-primary bg-primary/10 ring-1 ring-primary"
          : "border-border hover:bg-white",
      )}
    >
      <span className="block truncate pr-6 font-medium">{title}</span>
      <span className="mt-1 block truncate font-mono text-xs text-muted-foreground">
        {subtitle}
      </span>
      {selected && (
        <Check
          className="absolute right-3 top-3 size-4 text-primary"
          aria-hidden
        />
      )}
    </button>
  );
}

function StepNumber({ number }: { number: number }) {
  return (
    <span className="grid size-7 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
      {number}
    </span>
  );
}

// The message shown when the server refuses to start the analysis
function getStartError(error: unknown) {
  if (isAxiosError<{ message?: string }>(error)) {
    const message = error.response?.data?.message;
    if (error.response?.status === 400 && typeof message === "string") {
      return message;
    }
  }
  return "Could not start the analysis. Please try again.";
}

export default function AnalyzePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // The chosen CV and job. They may come from the address (the "Analyze" menu actions).
  const [cvId, setCvId] = useState(params.get("cvId") ?? "");
  const [jobId, setJobId] = useState(params.get("jobId") ?? "");
  const [message, setMessage] = useState("");

  const { data: cvs, isLoading: loadingCvs } = useCvs({ search: "", type: "" });
  const { data: jobs, isLoading: loadingJobs } = useJobs("");
  const start = useStartAnalysis();

  // Only a CV that has been read can be analyzed
  const canAnalyze =
    !!cvs?.some((cv) => cv.id === cvId && cv.status === "COMPLETED") &&
    !!jobs?.some((job) => job.id === jobId);

  const handleAnalyze = () => {
    setMessage("");
    start.mutate(
      { cvId, jobId },
      {
        onSuccess: (analysis) => navigate(`/analyses/${analysis.id}`),
        onError: (error) => setMessage(getStartError(error)),
      },
    );
  };

  return (
    <div>
      <p className="eyebrow">Analyze</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Analyze CV</h1>
      <p className="mt-1 text-muted-foreground">
        Choose a CV and a job description to calculate compatibility.
      </p>

      {/* Step 1: the CV */}
      <section className="glass mt-6 p-6">
        <div className="flex items-center gap-3">
          <StepNumber number={1} />
          <h2 className="font-semibold">Select CV</h2>
        </div>

        {loadingCvs && (
          <p className="mt-4 text-sm text-muted-foreground">
            Loading your CVs…
          </p>
        )}
        {cvs && cvs.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            You have no CV yet.{" "}
            <Link
              to="/cvs"
              className="font-medium text-primary hover:underline"
            >
              Upload one
            </Link>{" "}
            first.
          </p>
        )}
        {cvs && cvs.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {cvs.map((cv) => (
              <ChoiceCard
                key={cv.id}
                title={cv.fileName}
                selected={cv.id === cvId}
                disabled={cv.status !== "COMPLETED"}
                onClick={() => setCvId(cv.id)}
                subtitle={
                  cv.status === "COMPLETED"
                    ? `${formatDate(cv.createdAt)} · score ${cv.qualityScore ?? "—"}`
                    : cv.status === "PROCESSING"
                      ? "Still being read…"
                      : "Could not be read"
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Step 2: the job */}
      <section className="glass mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StepNumber number={2} />
            <h2 className="font-semibold">Select job</h2>
          </div>
          <Link
            to="/jobs/new"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Plus aria-hidden />
            New job description
          </Link>
        </div>

        {loadingJobs && (
          <p className="mt-4 text-sm text-muted-foreground">
            Loading your job descriptions…
          </p>
        )}
        {jobs && jobs.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            You have no job description yet. Add one with the button above.
          </p>
        )}
        {jobs && jobs.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => (
              <ChoiceCard
                key={job.id}
                title={job.title}
                selected={job.id === jobId}
                onClick={() => setJobId(job.id)}
                subtitle={
                  [job.company, job.location].filter(Boolean).join(" · ") ||
                  "No company or location"
                }
              />
            ))}
          </div>
        )}
      </section>

      {message && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {message}
        </p>
      )}

      <div className="mt-6 flex justify-end">
        <Button
          disabled={!canAnalyze || start.isPending}
          onClick={handleAnalyze}
        >
          <Sparkles aria-hidden />
          {start.isPending ? "Starting…" : "Analyze compatibility"}
        </Button>
      </div>
    </div>
  );
}
