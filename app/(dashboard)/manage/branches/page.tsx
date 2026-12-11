import { getBranches } from "@/lib/data";
import BranchesManager from "@/components/manage/branches-manager";

export default async function ManageBranchesPage() {
  const branches = await getBranches();
  return <BranchesManager branches={branches} />;
}

export const metadata = { title: "Branches | Output Overview" };
