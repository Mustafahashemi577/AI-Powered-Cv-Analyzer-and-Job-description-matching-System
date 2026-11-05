import {
  Briefcase,
  FileText,
  History,
  LayoutDashboard,
  Lightbulb,
  Settings,
  Sparkles,
  User as UserIcon,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export const workspaceNav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/cvs", label: "My CVs", icon: FileText },
  { to: "/jobs", label: "Job Descriptions", icon: Briefcase },
  { to: "/analyze", label: "Analyze CV", icon: Sparkles },
  { to: "/history", label: "Analysis History", icon: History },
  { to: "/recommendations", label: "Recommendations", icon: Lightbulb },
];

export const accountNav: NavItem[] = [
  { to: "/profile", label: "Profile", icon: UserIcon },
  { to: "/settings", label: "Settings", icon: Settings },
];
