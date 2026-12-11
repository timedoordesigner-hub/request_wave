import RecapYearly from "@/components/dashboard/recap-yearly";
import { getBranches, getPics, getRequests, getTeams } from "@/lib/data";
import { getYearlyRecap, recapYears } from "@/lib/yearly-recap";
import { today } from "@/lib/date-utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Recap Yearly | Output Overview" };

export default async function RecapYearlyPage() {
  const [requests, teams, branches, pics] = await Promise.all([getRequests(), getTeams(), getBranches(), getPics()]);
  const years = recapYears(requests, today().getFullYear());
  const recaps = Object.fromEntries(years.map((year) => [year, getYearlyRecap(requests, teams, branches, year, pics)]));
  return <RecapYearly years={years} recaps={recaps} />;
}
