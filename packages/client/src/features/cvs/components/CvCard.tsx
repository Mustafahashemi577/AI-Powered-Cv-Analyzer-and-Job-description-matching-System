import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatDate, formatFileSize } from "@/lib/format";
import { Ellipsis, Eye, FileText, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Cv } from "../api/cvs.api";

type CvCardProps = {
  cv: Cv;
  onView: (cv: Cv) => void;
  onDelete: (cv: Cv) => void;
};

const menuItemClass =
  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted";

export default function CvCard({ cv, onView, onDelete }: CvCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // While the menu is open, a click anywhere outside it closes it
  useEffect(() => {
    if (!menuOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [menuOpen]);

  return (
    <div className="glass p-5">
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

        {/* The "..." menu */}
        <div ref={menuRef} className="relative">
          <Button
            variant="ghost"
            size="icon"
            aria-label="CV actions"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Ellipsis />
          </Button>

          {menuOpen && (
            <div className="absolute right-0 z-20 mt-1 w-40 rounded-xl bg-popover p-1 shadow-lg ring-1 ring-border">
              <button
                type="button"
                className={menuItemClass}
                onClick={() => {
                  setMenuOpen(false);
                  onView(cv);
                }}
              >
                <Eye className="size-4" aria-hidden /> View
              </button>
              <button
                type="button"
                className={`${menuItemClass} text-destructive`}
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(cv);
                }}
              >
                <Trash2 className="size-4" aria-hidden /> Delete
              </button>
            </div>
          )}
        </div>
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
        </div>

        <StatusBadge status={cv.status} />
      </div>
    </div>
  );
}
