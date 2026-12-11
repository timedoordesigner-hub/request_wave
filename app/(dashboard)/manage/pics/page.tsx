import { getPics } from "@/lib/data";
import PicsManager from "@/components/manage/pics-manager";

export const metadata = { title: "PICs | Output Overview" };

export default async function ManagePicsPage() {
  return <PicsManager pics={await getPics()} />;
}
