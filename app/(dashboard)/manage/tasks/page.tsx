import TasksManager from "@/components/manage/tasks-manager";
import { getBranches, getCategories, getPics, getRequests, getTeams } from "@/lib/data";

export const metadata = { title: "Tasks | Output Overview" };
export const dynamic = "force-dynamic";

export default async function ManageTasksPage() {
  const [requests, teams, categories, branches, pics] = await Promise.all([
    getRequests({ includeHidden: true }),
    getTeams(),
    getCategories(),
    getBranches(),
    getPics(),
  ]);
  return <TasksManager requests={requests} teams={teams} categories={categories} branches={branches} pics={pics} />;
}
