import { cn } from "@/lib/utils";
import { Circle, CircleCheck, LoaderCircle, Sparkles } from "lucide-react";
import type { AnalysisStage } from "../api/analyses.api";

const STEPS: { stage: AnalysisStage; label: string }[] = [
  { stage: "EXTRACTING", label: "Extracting CV information" },
  { stage: "SKILLS", label: "Identifying skills" },
  { stage: "COMPARING", label: "Comparing job requirements" },
  { stage: "RECOMMENDATIONS", label: "Generating recommendations" },
];

export default function ProgressCard({
  stage,
}: {
  stage: AnalysisStage | null;
}) {
  // The position of the step that is running now
  const current = Math.max(
    0,
    STEPS.findIndex((step) => step.stage === stage),
  );
  const percent = ((current + 0.5) / STEPS.length) * 100;

  return (
    <div className="glass mx-auto mt-10 max-w-xl p-8">
      <Sparkles className="size-8 text-primary" aria-hidden />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Analyzing your CV…
      </h1>
      <p className="mt-1 text-muted-foreground">
        This usually takes less than a minute. You can leave this page and come
        back.
      </p>

      <ul className="mt-6 space-y-3">
        {STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;

          return (
            <li
              key={step.stage}
              className={cn(
                "flex items-center gap-3",
                !done && !active && "text-muted-foreground",
              )}
            >
              {done && (
                <CircleCheck className="size-5 text-primary" aria-hidden />
              )}
              {active && (
                <LoaderCircle
                  className="size-5 animate-spin text-primary"
                  aria-hidden
                />
              )}
              {!done && !active && <Circle className="size-5" aria-hidden />}
              {step.label}
            </li>
          );
        })}
      </ul>

      <div className="mt-6 h-1.5 rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-700"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
