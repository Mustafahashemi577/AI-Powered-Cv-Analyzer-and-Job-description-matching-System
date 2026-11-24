import StatusBadge from "@/components/common/StatusBadge";
import type { AnalysisListItem } from "@/features/analyses/api/analyses.api";
import { formatDate } from "@/lib/format";
import { Link } from "react-router";

export default function RecentAnalysesCard({
  analyses,
}: {
  analyses: AnalysisListItem[];
}) {
  return (
    <div className="glass p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Recent analyses</p>
        <Link
          to="/history"
          className="text-sm font-medium text-primary hover:underline"
        >
          View all
        </Link>
      </div>

      {analyses.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          You haven&apos;t run an analysis yet. Open Analyze CV to start.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="px-3 py-3 font-medium">CV</th>
                <th className="px-3 py-3 font-medium">Job position</th>
                <th className="px-3 py-3 font-medium">Match</th>
                <th className="px-3 py-3 font-medium">Date</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {analyses.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-3 py-3">
                    <div className="max-w-56 truncate" title={item.cv.fileName}>
                      {item.cv.fileName}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="max-w-56 truncate">
                      {item.jobDescription.title}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    {item.totalScore === null ? "—" : `${item.totalScore}%`}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Link
                      to={`/analyses/${item.id}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
