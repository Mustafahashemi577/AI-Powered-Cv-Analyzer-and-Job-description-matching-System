import type { AnalysisCategory } from "../api/analyses.api";

const LABELS: Record<string, string> = {
  SKILLS: "Skills",
  EXPERIENCE: "Experience",
  EDUCATION: "Education",
  PROJECTS: "Projects & achievements",
  CERTIFICATIONS: "Certifications & courses",
  LANGUAGES: "Languages",
  CV_QUALITY: "CV quality",
  EXTRAS: "Extras",
};

// One bar per category that applied to this job
export default function CategoryBars({
  categories,
}: {
  categories: AnalysisCategory[];
}) {
  return (
    <div className="space-y-5">
      {categories.map((item) => (
        <div key={item.category}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">
              {LABELS[item.category] ?? item.category}
            </span>
            <span className="font-mono">{item.percent}%</span>
          </div>

          <div className="mt-1.5 h-2 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${item.percent}%` }}
            />
          </div>

          <p className="mt-1.5 text-xs text-muted-foreground">
            {item.points.toFixed(1)} of {item.weight.toFixed(1)} points.{" "}
            {item.reason}
          </p>
          {item.evidence && (
            <p className="mt-0.5 text-xs italic text-muted-foreground">
              “{item.evidence}”
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
