import { CircleAlert, CircleCheck } from "lucide-react";

type InsightsSectionProps = {
  strengths: string[];
  improvements: string[];
};

export default function InsightsSection({
  strengths,
  improvements,
}: InsightsSectionProps) {
  if (strengths.length === 0 && improvements.length === 0) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="glass p-6">
        <p className="eyebrow">What your CV does well</p>
        <ul className="mt-4 space-y-3">
          {strengths.map((text, index) => (
            <li
              key={`${index}-${text}`}
              className="flex items-start gap-3 text-sm"
            >
              <CircleCheck
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden
              />
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="glass p-6">
        <p className="eyebrow">Areas to improve</p>
        <ul className="mt-4 space-y-3">
          {improvements.map((text, index) => (
            <li
              key={`${index}-${text}`}
              className="flex items-start gap-3 text-sm"
            >
              <CircleAlert
                className="mt-0.5 size-5 shrink-0 text-sev-medium"
                aria-hidden
              />
              {text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
