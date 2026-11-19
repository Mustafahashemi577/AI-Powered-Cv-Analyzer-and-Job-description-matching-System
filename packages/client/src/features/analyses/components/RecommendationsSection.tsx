import SeverityBadge from "@/components/common/SeverityBadge";
import type { AnalysisRecommendation } from "../api/analyses.api";

const CATEGORY_LABELS: Record<string, string> = {
  EXPERIENCE: "Experience",
  SKILLS: "Skills",
  EDUCATION: "Education",
  PROJECTS: "Projects",
  JOB_MATCHING: "Job matching",
  FORMATTING: "Formatting",
};

export default function RecommendationsSection({
  recommendations,
}: {
  recommendations: AnalysisRecommendation[];
}) {
  if (recommendations.length === 0) return null;

  return (
    <section className="glass p-6">
      <p className="eyebrow">AI recommendations</p>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {recommendations.map((item, index) => (
          <article
            key={`${index}-${item.title}`}
            className="glass-inner flex flex-col p-5"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <SeverityBadge level={item.severity} />
            </div>

            <p className="eyebrow mt-4">
              {CATEGORY_LABELS[item.category] ?? item.category}
            </p>
            <h3 className="mt-1 font-semibold">{item.title}</h3>
            {item.problem && (
              <p className="mt-2 text-sm text-muted-foreground">
                {item.problem}
              </p>
            )}
            {item.suggestion && (
              <p className="mt-3 rounded-xl bg-primary/5 p-3 text-sm ring-1 ring-primary/10">
                <span className="font-semibold">Recommendation:</span>{" "}
                {item.suggestion}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
