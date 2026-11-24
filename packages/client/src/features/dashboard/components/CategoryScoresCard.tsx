import type { CategoryScore } from "../api/dashboard.api";

// The names shown for the category codes sent by the server
const CATEGORY_LABELS: Record<string, string> = {
  SKILLS: "Skills",
  EXPERIENCE: "Experience",
  EDUCATION: "Education",
  PROJECTS: "Projects",
  CERTIFICATIONS: "Certifications",
  LANGUAGES: "Languages",
  CV_QUALITY: "CV quality",
  EXTRAS: "Job-specific extras",
};

export default function CategoryScoresCard({
  scores,
}: {
  scores: CategoryScore[];
}) {
  return (
    <div className="glass p-6">
      <p className="eyebrow">Score by category</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Your average result in each category across completed analyses.
      </p>

      {scores.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Run your first analysis to see your average score in each category.
        </p>
      ) : (
        <div className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2">
          {scores.map((score) => (
            <div key={score.category}>
              <div className="flex items-baseline justify-between text-sm">
                <span>{CATEGORY_LABELS[score.category] ?? score.category}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {score.percent}%
                </span>
              </div>
              {/* The grey track, and the teal bar inside it */}
              <div className="mt-2 h-2 rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-primary"
                  style={{ width: `${score.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
