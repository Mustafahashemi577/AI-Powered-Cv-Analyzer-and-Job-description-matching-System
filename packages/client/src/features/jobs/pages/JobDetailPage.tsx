import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { ArrowLeft, MapPin, Sparkles } from "lucide-react";
import { Link, useParams } from "react-router";
import SkillChip from "../components/SkillChip";
import { useJob } from "../hooks/useJobs";

export default function JobDetailPage() {
  const { id } = useParams();
  const { data: job, isLoading, isError } = useJob(id);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to job descriptions
      </Link>

      {isLoading && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Loading…
        </p>
      )}
      {isError && (
        <p className="mt-10 text-center text-sm text-destructive">
          Could not load this job description. It may have been deleted.
        </p>
      )}

      {job && (
        <>
          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Job description</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                {job.title}
              </h1>
              {job.company && (
                <p className="mt-1 text-muted-foreground">{job.company}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {job.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4" aria-hidden />
                    {job.location}
                  </span>
                )}
                <span className="font-mono text-xs">
                  Added {formatDate(job.createdAt)}
                </span>
              </div>
            </div>

            <Link to={`/analyze?jobId=${job.id}`} className={buttonVariants()}>
              <Sparkles aria-hidden />
              Analyze
            </Link>
          </div>

          {job.requiredSkills.length > 0 && (
            <div className="mt-6">
              <p className="eyebrow">Required skills</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.requiredSkills.map((skill) => (
                  <SkillChip key={skill} label={skill} />
                ))}
              </div>
            </div>
          )}

          <div className="glass mt-6 p-6 sm:p-8">
            {/* whitespace-pre-wrap keeps the line breaks of the pasted text */}
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {job.description}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
