import { Button, buttonVariants } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import AnalysisResults from "../components/AnalysisResults";
import ProgressCard from "../components/ProgressCard";
import { useAnalysis, useStartAnalysis } from "../hooks/useAnalyses";

export default function AnalysisPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: analysis, isLoading, isError } = useAnalysis(id);
  const start = useStartAnalysis();

  // Runs the same CV and job again, as a new analysis
  const analyzeAgain = () => {
    if (!analysis) return;
    start.mutate(
      { cvId: analysis.cv.id, jobId: analysis.jobDescription.id },
      { onSuccess: (created) => navigate(`/analyses/${created.id}`) },
    );
  };

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        to="/analyze"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground print:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to Analyze
      </Link>

      {isLoading && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Loading…
        </p>
      )}
      {isError && (
        <p className="mt-10 text-center text-sm text-destructive">
          Could not load this analysis. It may have been deleted.
        </p>
      )}

      {/* Running: the progress steps */}
      {analysis?.status === "PROCESSING" && (
        <ProgressCard stage={analysis.stage} />
      )}

      {/* Failed */}
      {analysis?.status === "FAILED" && (
        <div className="glass mx-auto mt-10 max-w-xl p-8">
          <h1 className="text-2xl font-semibold tracking-tight">
            The analysis failed
          </h1>
          <p className="mt-2 text-muted-foreground">
            {analysis.errorMessage ?? "Something went wrong. Please try again."}
          </p>
          <div className="mt-6 flex gap-3">
            <Button onClick={analyzeAgain} disabled={start.isPending}>
              {start.isPending ? "Starting…" : "Try again"}
            </Button>
            <Link
              to="/analyze"
              className={buttonVariants({ variant: "outline" })}
            >
              Choose another CV or job
            </Link>
          </div>
        </div>
      )}

      {/* Finished: the full result */}
      {analysis?.status === "COMPLETED" && (
        <AnalysisResults
          analysis={analysis}
          onReanalyze={analyzeAgain}
          isStarting={start.isPending}
        />
      )}
    </div>
  );
}
