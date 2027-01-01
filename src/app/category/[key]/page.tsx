import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Back, Foot, RankNote } from "@/components/parts";
import { APP_BY_RANK_NAME, appOf, companies, covers } from "@/lib/data";
import { CATEGORY_KEYS, getRankings } from "@/lib/genrank";

export const revalidate = 3600;
export const dynamicParams = false;
type Props = { params: Promise<{ key: string }> };
export const generateStaticParams = () => CATEGORY_KEYS.map((key) => ({ key }));
const find = async (p: Props["params"]) => {
  const { key } = await p;
  return (await getRankings()).find((r) => r.key === key);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await find(params);
  if (!r) return {};
  const title = `AI가 추천하는 ${r.label} 앱들이 같이 맡긴 회사`;
  const description = `GenRank의 ${r.label} 추천 순위에 오른 앱들의 개인정보 처리방침을 겹쳐 봤습니다.`;
  return { title, description, alternates: { canonical: `/category/${r.key}` }, openGraph: { siteName: "같은 건물 쓰는 앱들", title, description, images: [`/og/category-${r.key}.png`] } };
}

export default async function Page({ params }: Props) {
  const r = await find(params);
  if (!r) notFound();
  const hits = r.apps.flatMap((a) => APP_BY_RANK_NAME[a.name] ?? []);
  const ids = [...new Set(hits.map((h) => h.id))];
  const firms = companies
    .map((c) => ({ ...c, mine: c.uses.filter((u) => hits.some((h) => covers(u, h))) }))
    .filter((c) => c.mine.length > 1)
    .sort((a, b) => b.mine.length - a.mine.length || b.uses.length - a.uses.length);
  const count = (hit: { id: string; only?: string }) => companies.filter((c) => c.uses.some((u) => covers(u, hit))).length;
  return (
    <main className="sheet">
      <Back href={`/?apps=${ids.join(",")}`} />
      <h1>AI가 추천하는 {r.label} 앱들이 같이 맡긴 회사</h1>
      <p>
        {firms.length > 0
          ? `문서를 읽은 ${ids.length}개 앱이 함께 맡긴 회사는 ${firms.length}곳입니다.`
          : "이 업종에서는 함께 맡긴 회사를 견줄 만큼 문서를 읽지 못했습니다. 앱 이름을 누르면 다른 업종 앱과 겹치는 회사가 나옵니다."}
      </p>
      <div className="alts">
        <table>
          <caption>{r.label} 추천 순위 <a href={r.url} target="_blank" rel="noreferrer">GenRank 순위 보기</a> <RankNote r={r} /></caption>
          <tbody>
            {r.apps.slice(0, 10).map((a) => {
              const hit = APP_BY_RANK_NAME[a.name];
              return (
                <tr key={a.name}><td>{a.rank}위</td>
                  <th scope="row">{hit ? <Link href={`/app/${hit.id}`}>{a.name}</Link> : a.name}</th>
                  <td className={hit ? "" : "unknown"}>{hit ? `다른 앱과 겹치는 곳 ${count(hit)}` : "아직 견주지 않음"}</td></tr>
              );
            })}
          </tbody>
        </table>
        <p className="unread">추천 순위는 AI가 많이 추천하는 순서이고, 안전한 순서가 아닙니다.</p>
      </div>
      <ul className="firms">
        {firms.map((c) => (
          <li key={c.key}>
            <Link href={`/company/${encodeURIComponent(c.key)}`}>{c.name}</Link>
            <span>{c.kind}</span>
            <span className="row">{c.mine.map((x) => <span key={x.app} className={`plate s-${x.app}`}>{appOf.get(x.app)?.name}</span>)}</span>
          </li>
        ))}
      </ul>
      <Foot />
    </main>
  );
}
