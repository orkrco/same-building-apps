import Link from "next/link";
import { Foot } from "@/components/parts";
import { Street } from "@/components/Street";
import { apps, companies } from "@/lib/data";
import { getAnswers } from "@/lib/answers";
import { firstPicks, getRankings, placesOf } from "@/lib/genrank";

export const revalidate = 3600;
export const maxDuration = 60;

export default async function Page() {
  const rankings = await getRankings();
  const answers = await getAnswers(rankings.find((r) => r.weekStart)?.weekStart);
  return (
    <main>
      <Street rankings={rankings} places={placesOf(rankings)} first={firstPicks(rankings)} answers={answers} />
      <nav className="index" aria-label="모두 보기">
        <h2>업종마다 보기</h2>
        <p>{rankings.map((r) => <Link key={r.key} href={`/category/${r.key}`}>{r.label}</Link>)}</p>
        <h2>앱마다 보기</h2>
        <p>{apps.map((a) => <Link key={a.id} href={`/app/${a.id}`}>{a.name}</Link>)}</p>
        <h2>맡긴 회사마다 보기</h2>
        <p>{companies.map((c) => <Link key={c.key} href={`/company/${encodeURIComponent(c.key)}`}>{c.name}</Link>)}</p>
      </nav>
      <Foot />
    </main>
  );
}
