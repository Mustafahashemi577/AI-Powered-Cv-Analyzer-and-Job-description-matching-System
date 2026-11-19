import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Outlet } from "react-router";
import Sidebar from "./Sidebar";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ProtectedRoute already guarantees a user, this keeps TypeScript happy
  if (!user) return null;

  return (
    <div className="min-h-dvh">
      {/* Top bar: only visible on small screens, and not printed */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 py-3 backdrop-blur-xl lg:hidden print:hidden">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu />
        </Button>
        <span className="text-sm font-semibold">AI CV Analyzer</span>
      </header>

      <Sidebar
        user={user}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={logout}
      />

      {/* On large screens, leave room for the fixed sidebar (w-72). Not when printing. */}
      <main className="lg:pl-72 print:pl-0">
        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
