import type { Request } from "@/types/request";
import type { Team } from "@/types/team";
import { branchLabel, type Branch } from "@/types/branch";
import type { Category } from "@/types/category";
import RequestActions from "./request-actions";

export default function RequestCard({
  request,
  categories,
  teams,
  branches = [],
  canManage,
  returnTo,
}: {
  request: Request;
  categories: Category[];
  teams: Team[];
  branches?: Branch[];
  canManage: boolean;
  returnTo: string;
}) {
  const category = categories.find((item) => item.id === request.categoryId);
  const team = teams.find((item) => item.id === request.teamId);
  const requestBranches = request.branchIds.map((id) => branches.find((branch) => branch.id === id)).filter((branch): branch is Branch => Boolean(branch));
  return (
    <article className="surface-panel p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#16a34a]/50 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs tabular-nums text-muted-foreground">{request.notionId || request.requestCode}</p>
          <p className="mt-1 text-[15px] font-medium">{request.title}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="shrink-0 rounded-full bg-[#2563eb]/15 px-2.5 py-1 text-xs font-medium text-[#1d4ed8] dark:text-[#93c5fd]">{category?.name ?? "Uncategorized"}</span>
          <span className="shrink-0 rounded-full bg-[#16a34a]/12 px-2.5 py-1 text-xs font-medium tabular-nums text-[#15803d] dark:text-[#86efac]">{request.outputCount} output{request.outputCount === 1 ? "" : "s"}</span>
          {canManage && (
            <RequestActions requestId={request.id} title={request.title} returnTo={returnTo} />
          )}
        </div>
      </div>
      <dl className="mt-4 border-t border-border pt-4 text-[13px]">
        <div>
          <dt className="text-muted-foreground">Team</dt>
          <dd className="mt-0.5 truncate font-medium">{team?.name ?? "—"}</dd>
        </div>
        {requestBranches.length > 0 && (
          <div className="mt-3">
            <dt className="text-muted-foreground">Branch</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {requestBranches.map((branch) => <span key={branch.id} className="rounded-full bg-[#f59e0b]/15 px-2.5 py-0.5 text-xs font-medium text-[#b45309] dark:text-[#fcd34d]">{branchLabel(branch)}</span>)}
            </dd>
          </div>
        )}
      </dl>
    </article>
  );
}
