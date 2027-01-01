import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Back, Foot } from "@/components/parts";
import { appOf, apps, companies } from "@/lib/data";
import { getRankings, placesOf } from "@/lib/genrank";

export const revalidate = 3600;
export const dynamicParams = false;
type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => apps.map((a) => ({ id: a.id }));
const shared = (id: string) =>
  companies.filter((c) => c.uses.some((u) => u.app === id)).sort((a, b) => b.uses.length - a.uses.length);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = appOf.get((await params).id);
  if (!a) return {};
  const list = shared(a.id);
  const title = `${a.name}, 다른 앱과 같이 맡긴 회사 ${list.length}곳`;
  const description = `${a.name}의 개인정보 처리방침에 나오는 회사 가운데 다른 앱 문서에도 나오는 곳입니다. ${list.slice(0, 4).map((c) => c.name).join(", ")} 등.`;
  return { title, description, alternates: { canonical: `/app/${a.id}` }, openGraph: { siteName: "같은 건물 쓰는 앱들", title, description, images: [`/og/app-${a.id}.png`] } };
}

export default async function Page({ params }: Props) {
  const a = appOf.get((await params).id);
  if (!a) notFound();
  const rankings = await getRankings();
  const place = placesOf(rankings)[a.id];
  const r = rankings.find((x) => x.key === place?.key);
  const list = shared(a.id);
  return (
    <main className="sheet">
      <Back href={`/?apps=${a.id}`} />
      <h1>{a.name}, 다른 앱과 같이 맡긴 회사 {list.length}곳</h1>
      <p>
        {place && r && <>AI가 추천하는 <Link href={`/category/${r.key}`}>{r.label}</Link> 순위에서 {place.rank}위입니다(<a href={r.url} target="_blank" rel="noreferrer">GenRank</a>, {r.week}{r.live ? "" : " 저장본"}). </>}
        <a href={a.url} target="_blank" rel="noreferrer">{a.name} 문서 원문</a>
      </p>
      <ul className="firms">
        {list.map((c) => {
          const u = c.uses.find((x) => x.app === a.id)!;
          return (
            <li key={c.key}>
              <Link href={`/company/${encodeURIComponent(c.key)}`}>{c.name}</Link>
              <span>{u.work}{u.only && ` (${u.only}에 해당)`}</span>
              <span className="row">{c.uses.filter((x) => x.app !== a.id).map((x) => <span key={x.app} className={`plate s-${x.app}`}>{appOf.get(x.app)?.name}</span>)}</span>
            </li>
          );
        })}
      </ul>
      <Foot />
    </main>
  );
}
