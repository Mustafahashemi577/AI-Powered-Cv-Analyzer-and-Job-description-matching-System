import CardMenu from "@/components/common/CardMenu";
import { formatDate } from "@/lib/format";
import { Eye, MapPin, Sparkles, Trash2 } from "lucide-react";
import type { JobSummary } from "../api/jobs.api";

type JobCardProps = {
  job: JobSummary;
  onView: (job: JobSummary) => void;
  onAnalyze: (job: JobSummary) => void;
  onDelete: (job: JobSummary) => void;
};

export default function JobCard({
  job,
  onView,
  onAnalyze,
  onDelete,
}: JobCardProps) {
  const skills = job.requirementsCount;

  return (
    <div className="glass p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{job.title}</p>
          {job.company && (
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {job.company}
            </p>
          )}
        </div>

        <CardMenu
          label="Job actions"
          items={[
            { label: "View", icon: Eye, onSelect: () => onView(job) },
            {
              label: "Analyze",
              icon: Sparkles,
              onSelect: () => onAnalyze(job),
            },
            {
              label: "Delete",
              icon: Trash2,
              onSelect: () => onDelete(job),
              destructive: true,
            },
          ]}
        />
      </div>

      {job.location && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {job.location}
        </p>
      )}

      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Last score</p>
          {/* Filled in when analyses exist */}
          <p className="mt-1 text-3xl">—</p>
        </div>

        <div className="text-right font-mono text-xs text-muted-foreground">
          {skills > 0 && (
            <p>
              {skills} required skill{skills === 1 ? "" : "s"}
            </p>
          )}
          <p className={skills > 0 ? "mt-1" : ""}>
            Added {formatDate(job.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
}
