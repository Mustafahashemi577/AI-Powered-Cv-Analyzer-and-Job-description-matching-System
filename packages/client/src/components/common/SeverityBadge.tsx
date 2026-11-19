import { cn } from "@/lib/utils";
import { Clock, TriangleAlert } from "lucide-react";

export type SeverityLevel = "HIGH" | "MEDIUM" | "LOW";

const STYLES = {
  HIGH: { className: "bg-sev-high/10 text-sev-high", icon: TriangleAlert },
  MEDIUM: { className: "bg-sev-medium/10 text-sev-medium", icon: Clock },
  LOW: { className: "bg-muted text-muted-foreground", icon: null },
} as const;

type SeverityBadgeProps = {
  level: SeverityLevel;
  label?: string; // replaces the level in the text, e.g. "High importance"
};

export default function SeverityBadge({ level, label }: SeverityBadgeProps) {
  const { className, icon: Icon } = STYLES[level];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
        className,
      )}
    >
      {Icon && <Icon className="size-3.5" aria-hidden />}
      {label ?? level}
    </span>
  );
}
