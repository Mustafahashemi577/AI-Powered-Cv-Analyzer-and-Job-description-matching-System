import { buttonVariants } from "@/components/ui/button";
import { BarChart3 } from "lucide-react";
import { Link } from "react-router";

const Navbar = () => {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center space-x-2">
          <span className="grid size-8 place-items-center rounded-[8px] bg-primary/10 ring-1 ring-primary/20">
            <BarChart3 className="size-4 text-primary" aria-hidden />
          </span>
          <span className="font-semibold">AI Analyzer</span>
        </Link>
        <div className="space-x-2">
          <Link to="/login" className={buttonVariants({ variant: "ghost" })}>
            Log in
          </Link>
          <Link to="/signup" className={buttonVariants()}>
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
