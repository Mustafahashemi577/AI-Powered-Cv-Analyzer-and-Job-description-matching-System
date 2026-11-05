import { BarChart3 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-5 py-4">
      <div className="my-auto flex w-full flex-col items-center">
        <Link to="/" className="flex items-center space-x-2">
          <span className="grid size-9 place-items-center rounded-[10px] bg-primary/10 ring-1 ring-primary/20">
            <BarChart3 className="size-4 text-primary" aria-hidden />
          </span>
          <span className="text-lg font-semibold">AI CV Analyzer</span>
        </Link>

        <div className="glass mt-6 w-full max-w-lg p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
