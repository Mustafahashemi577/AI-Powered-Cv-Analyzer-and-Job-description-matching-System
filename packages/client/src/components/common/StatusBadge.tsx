import { cn } from "@/lib/utils";
import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";

export type ProcessingStatus = "PROCESSING" | "COMPLETED" | "FAILED";

const styles = {
  COMPLETED: { className: "bg-primary/10 text-primary", icon: CircleCheck },
  PROCESSING: {
    className: "bg-sev-medium/10 text-sev-medium",
    icon: LoaderCircle,
  },
  FAILED: { className: "bg-sev-high/10 text-sev-high", icon: CircleX },
} as const;

export default function StatusBadge({ status }: { status: ProcessingStatus }) {
  const { className, icon: Icon } = styles[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
        className,
      )}
    >
      <Icon
        className={cn("size-3.5", status === "PROCESSING" && "animate-spin")}
        aria-hidden
      />
      {status}
    </span>
  );
}
