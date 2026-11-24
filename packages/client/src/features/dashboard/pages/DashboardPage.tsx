import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  ChartColumn,
  FileText,
  Gauge,
  Sparkles,
  Target,
  Upload,
} from "lucide-react";
import { Link } from "react-router";
import CategoryScoresCard from "../components/CategoryScoresCard";
import RecentAnalysesCard from "../components/RecentAnalysesCard";
import StatCard from "../components/StatCard";
import { useDashboard } from "../hooks/useDashboard";

// "Good morning", "Good afternoon" or "Good evening", from the time on the user's computer
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// A score as text, or a dash when there is no data yet
const asPercent = (value: number | null) =>
  value === null ? "—" : `${value}%`;

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useDashboard();

  const name = user?.firstName ?? "";

  return (
    <div>
      {/* Title */}
      <p className="eyebrow">Dashboard</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        {getGreeting()}
        {name && `, ${name}`}
      </h1>
      <p className="mt-1 text-muted-foreground">
        Here is an overview of your CV performance and recent analyses.
      </p>

      {isLoading && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Loading your dashboard…
        </p>
      )}
      {isError && (
        <p className="mt-10 text-center text-sm text-destructive">
          Could not load your dashboard. Please refresh the page.
        </p>
      )}

      {data && (
        <>
          {/* The four numbers */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total CVs"
              value={String(data.totalCvs)}
              icon={FileText}
            />
            <StatCard
              label="Analyses"
              value={String(data.totalAnalyses)}
              icon={ChartColumn}
            />
            <StatCard
              label="Avg CV score"
              value={asPercent(data.avgCvScore)}
              icon={Gauge}
            />
            <StatCard
              label="Avg job match"
              value={asPercent(data.avgJobMatch)}
              icon={Target}
            />
          </div>

          {/* Next step */}
          <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-primary/10 p-6 ring-1 ring-primary/15 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow">Next step</p>
              <p className="mt-2 text-lg font-medium">
                Analyze your CV against a job
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Get a compatibility score, skill gaps and tailored
                recommendations.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/cvs"
                className={buttonVariants({ variant: "outline" })}
              >
                <Upload aria-hidden />
                Upload CV
              </Link>
              {/* Nothing to analyze until the user has a CV */}
              {data.totalCvs > 0 && (
                <Link to="/analyze" className={buttonVariants()}>
                  <Sparkles aria-hidden />
                  Analyze existing CV
                </Link>
              )}
            </div>
          </div>

          <div className="mt-6">
            <CategoryScoresCard scores={data.categoryScores} />
          </div>

          <div className="mt-6">
            <RecentAnalysesCard analyses={data.recentAnalyses} />
          </div>
        </>
      )}
    </div>
  );
}
