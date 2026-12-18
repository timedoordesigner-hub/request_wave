import RevealShow, { type RevealSlide } from "@/components/dashboard/reveal-show";
import { getBranches, getPics, getRequests, getTeams } from "@/lib/data";
import { getYearlyRecap } from "@/lib/yearly-recap";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reveal | Output Overview" };

export default async function RevealPage() {
  const [requests, teams, branches, pics] = await Promise.all([getRequests(), getTeams(), getBranches(), getPics()]);
  // Keep this reveal on the event year. Rankings use exactly the same recap rules and data.
  const year = "2026";
  const recap = getYearlyRecap(requests, teams, branches, year, pics);
  const slides: RevealSlide[] = [
    { id: "team", label: "Top Team", title: "Team dengan request terbanyak", unit: "output", entries: recap.teams.slice(0, 3) },
    { id: "branch", label: "Top Branch", title: "Branch dengan request terbanyak", unit: "output", entries: recap.branches.slice(0, 3) },
    { id: "pic", label: "Top PIC", title: "PIC dengan request terbanyak", unit: "task", entries: recap.pics.slice(0, 3) },
  ];
  return <RevealShow key={year} slides={slides} year={year} />;
}
