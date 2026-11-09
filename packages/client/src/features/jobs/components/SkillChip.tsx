import { X } from "lucide-react";

type SkillChipProps = {
  label: string;
  onRemove?: () => void; // when given, the chip shows a remove button
};

export default function SkillChip({ label, onRemove }: SkillChipProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
      {label}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="rounded-full p-0.5 hover:bg-primary/20"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </span>
  );
}
