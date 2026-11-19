import SeverityBadge from "@/components/common/SeverityBadge";
import { CircleCheck } from "lucide-react";
import type { AnalysisSkill } from "../api/analyses.api";

export default function SkillsSection({ skills }: { skills: AnalysisSkill[] }) {
  const matched = skills.filter((skill) => skill.result === "EXACT");
  const gaps = skills.filter((skill) => skill.result !== "EXACT");

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="glass p-6">
        <p className="eyebrow">Matched skills · {matched.length}</p>
        {matched.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            None of the skills of this job were found in the CV.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {matched.map((skill) => (
              <span
                key={skill.skill}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm text-primary"
              >
                <CircleCheck className="size-4" aria-hidden />
                {skill.skill}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="glass p-6">
        <p className="eyebrow">Skill gaps · {gaps.length}</p>
        {gaps.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No gaps: the CV has every skill of this job.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {gaps.map((skill) => (
              <div key={skill.skill} className="glass-inner p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge
                      level={
                        skill.importance === "MUST_HAVE" ? "HIGH" : "MEDIUM"
                      }
                      label={
                        skill.importance === "MUST_HAVE"
                          ? "High importance"
                          : "Medium importance"
                      }
                    />
                    <span className="font-medium">{skill.skill}</span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {skill.result === "RELATED"
                      ? "Weakly represented"
                      : "Not detected"}
                  </span>
                </div>
                {skill.note && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {skill.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
