import { Button } from "@/components/ui/button";
import type { User } from "@/features/auth/api/auth.api";
import { BarChart3, LogOut, X } from "lucide-react";
import { Link, NavLink } from "react-router";
import { accountNav, workspaceNav, type NavItem } from "./navItems";

type SidebarProps = {
  user: User;
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
};

function NavSection({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  onNavigate: () => void;
}) {
  return (
    <div>
      <p className="eyebrow px-3 pb-2">{title}</p>
      <nav className="flex flex-col gap-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-sidebar-accent font-medium text-foreground ring-1 ring-border"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`
            }
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

// Profile picture, or the user's initials until they upload one
function Avatar({ user }: { user: User }) {
  if (user.imageUrl) {
    return (
      <img
        src={user.imageUrl}
        alt=""
        className="size-10 shrink-0 rounded-full object-cover"
      />
    );
  }

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;

  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-medium uppercase text-primary">
      {initials}
    </span>
  );
}

export default function Sidebar({
  user,
  open,
  onClose,
  onLogout,
}: SidebarProps) {
  return (
    <>
      {/* Dark background behind the sidebar on small screens. Click it to close. */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-foreground/30 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col gap-6 border-r border-sidebar-border bg-sidebar p-3 backdrop-blur-xl transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-2 pt-2">
          <Link to="/dashboard" className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-[10px] bg-primary/10 ring-1 ring-primary/20">
              <BarChart3 className="size-4 text-primary" aria-hidden />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold">AI CV Analyzer</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                cv intelligence
              </span>
            </span>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>

        {/* Menu */}
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto">
          <NavSection
            title="Workspace"
            items={workspaceNav}
            onNavigate={onClose}
          />
          <NavSection title="Account" items={accountNav} onNavigate={onClose} />
        </div>

        {/* Logged-in user and logout */}
        <div className="glass-inner flex items-center gap-3 p-3">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {user.email}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Log out"
            onClick={onLogout}
          >
            <LogOut />
          </Button>
        </div>
      </aside>
    </>
  );
}
