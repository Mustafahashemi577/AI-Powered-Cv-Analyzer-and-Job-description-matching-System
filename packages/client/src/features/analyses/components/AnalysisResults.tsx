import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Download, RefreshCw, TriangleAlert } from "lucide-react";
import type { Analysis, Band } from "../api/analyses.api";
import CategoryBars from "./CategoryBars";
import InsightsSection from "./InsightsSection";
import RecommendationsSection from "./RecommendationsSection";
import ScoreRing from "./ScoreRing";
import SkillsSection from "./SkillsSection";

const BAND_LABELS: Record<Band, string> = {
  STRONG: "Strong match",
  GOOD: "Good match",
  PARTIAL: "Partial match",
  WEAK: "Weak match",
};

const BAND_STYLES: Record<Band, string> = {
  STRONG: "bg-primary/10 text-primary",
  GOOD: "bg-primary/10 text-primary",
  PARTIAL: "bg-sev-medium/10 text-sev-medium",
  WEAK: "bg-sev-high/10 text-sev-high",
};

type AnalysisResultsProps = {
  analysis: Analysis;
  onReanalyze: () => void;
  isStarting: boolean;
};

export default function AnalysisResults({
  analysis,
  onReanalyze,
  isStarting,
}: AnalysisResultsProps) {
  const { jobDescription } = analysis;

  return (
    <div className="mt-6">
      {/* Title and actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">
            CV analysis · {formatDate(analysis.createdAt)}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {jobDescription.title}
            {jobDescription.company ? ` @ ${jobDescription.company}` : ""}
          </h1>
          <p className="mt-1 text-muted-foreground">{analysis.cv.fileName}</p>
        </div>

        {/* These buttons are not printed */}
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <StatusBadge status={analysis.status} />
          <Button variant="ghost" onClick={onReanalyze} disabled={isStarting}>
            <RefreshCw aria-hidden />
            {isStarting ? "Starting…" : "Re-analyze"}
          </Button>
          {/* The print dialog lets you choose "Save as PDF" */}
          <Button onClick={() => window.print()}>
            <Download aria-hidden />
            Download report
          </Button>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {/* The score and the categories */}
        <section className="glass grid gap-8 p-6 sm:p-8 lg:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-4">
            <ScoreRing score={analysis.totalScore ?? 0} />
            {analysis.band && (
              <span
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-xs",
                  BAND_STYLES[analysis.band],
                )}
              >
                {BAND_LABELS[analysis.band]}
              </span>
            )}
          </div>

          <div>
            <CategoryBars categories={analysis.categories} />
            {analysis.warning && (
              <p className="mt-6 flex items-start gap-2 rounded-xl bg-sev-medium/10 p-3 text-sm text-sev-medium">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {analysis.warning}
              </p>
            )}
          </div>
        </section>

        <SkillsSection skills={analysis.skills} />

        <InsightsSection
          strengths={analysis.strengths}
          improvements={analysis.improvements}
        />

        <RecommendationsSection recommendations={analysis.recommendations} />

        {analysis.summary && (
          <section className="glass bg-primary/5 p-6">
            <p className="eyebrow">Overall assessment</p>
            <p className="mt-3 max-w-3xl leading-relaxed">{analysis.summary}</p>
          </section>
        )}
      </div>
    </div>
  );
}
