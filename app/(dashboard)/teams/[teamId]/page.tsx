import { notFound } from "next/navigation";
import TeamDetailView from "@/components/teams/team-detail-view";
import { getBranches, getCategories, getPics, getRequests, getTeams } from "@/lib/data";
import { getCurrentUser } from "@/lib/permissions";

export default async function TeamDetailPage({
  params,
}: PageProps<"/teams/[teamId]">) {
  const { teamId } = await params;
  const [teams, requests, categories, branches, pics, user] = await Promise.all([
    getTeams(),
    getRequests(),
    getCategories(),
    getBranches(),
    getPics(),
    getCurrentUser(),
  ]);
  const team = teams.find((item) => item.id === teamId);
  if (!team) notFound();
  return (
    <TeamDetailView
      team={team}
      requests={requests.filter((request) => request.status === "done" && request.teamId === teamId)}
      categories={categories}
      branches={branches}
      pics={pics}
      canManage={user?.role === "PM"}
    />
  );
}

export async function generateMetadata({ params }: PageProps<"/teams/[teamId]">) {
  const { teamId } = await params;
  const team = (await getTeams()).find((item) => item.id === teamId);
  return { title: team ? `${team.name} | Output Overview` : "Team | Output Overview" };
}
