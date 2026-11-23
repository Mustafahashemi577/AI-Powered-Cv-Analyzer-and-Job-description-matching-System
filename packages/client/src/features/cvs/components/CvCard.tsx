import CardMenu from "@/components/common/CardMenu";
import StatusBadge from "@/components/common/StatusBadge";
import { formatDate, formatFileSize } from "@/lib/format";
import { Download, Eye, FileText, Sparkles, Trash2 } from "lucide-react";
import type { Cv } from "../api/cvs.api";

type CvCardProps = {
  cv: Cv;
  onView: (cv: Cv) => void;
  onAnalyze: (cv: Cv) => void;
  onDownload: (cv: Cv) => void;
  onDelete: (cv: Cv) => void;
};

export default function CvCard({
  cv,
  onView,
  onAnalyze,
  onDownload,
  onDelete,
}: CvCardProps) {
  const count = cv.analysesCount;
  const analysesLabel =
    count === 0
      ? "No analyses yet"
      : `${count} ${count === 1 ? "analysis" : "analyses"}`;

  return (
    <div className="glass relative p-5 has-[[data-menu-open]]:z-10">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <FileText className="size-5" aria-hidden />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{cv.fileName}</p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {cv.fileType} · {formatFileSize(cv.sizeBytes)} ·{" "}
            {formatDate(cv.createdAt)}
          </p>
        </div>

        <CardMenu
          label="CV actions"
          items={[
            { label: "View", icon: Eye, onSelect: () => onView(cv) },
            { label: "Analyze", icon: Sparkles, onSelect: () => onAnalyze(cv) },
            {
              label: "Download",
              icon: Download,
              onSelect: () => onDownload(cv),
            },
            {
              label: "Delete",
              icon: Trash2,
              onSelect: () => onDelete(cv),
              destructive: true,
            },
          ]}
        />
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">CV score</p>
          <p className="mt-1">
            {cv.qualityScore === null ? (
              <span className="text-3xl">—</span>
            ) : (
              <>
                <span className="text-3xl font-light">{cv.qualityScore}</span>
                <span className="font-mono text-sm text-muted-foreground">
                  /100
                </span>
              </>
            )}
          </p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            {analysesLabel}
          </p>
        </div>

        <StatusBadge status={cv.status} />
      </div>
    </div>
  );
}
