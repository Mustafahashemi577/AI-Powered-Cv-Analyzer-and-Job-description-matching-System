import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Ellipsis } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type CardMenuItem = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean; // shown in red
};

type CardMenuProps = {
  label: string; // describes the button for screen readers
  items: CardMenuItem[];
};

// The "..." button of a card and the small menu it opens
export default function CardMenu({ label, items }: CardMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // While the menu is open, a click anywhere outside it closes it
  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  return (
    // data-menu-open lets the card know that its menu is open (see the cards)
    <div
      ref={menuRef}
      className="relative"
      data-menu-open={open ? "" : undefined}
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label={label}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <Ellipsis />
      </Button>

      {open && (
        <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl bg-popover p-1 shadow-lg ring-1 ring-border">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted",
                item.destructive && "text-destructive",
              )}
              onClick={() => {
                setOpen(false); // close the menu, then run the action
                item.onSelect();
              }}
            >
              <item.icon className="size-4" aria-hidden /> {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
