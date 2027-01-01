import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alternatives, Back, Foot, Uses } from "@/components/parts";
import { appOf, companies } from "@/lib/data";
import { getRankings, placesOf } from "@/lib/genrank";

export const revalidate = 3600;
export const dynamicParams = false;
type Props = { params: Promise<{ key: string }> };
export const generateStaticParams = () => companies.map((c) => ({ key: c.key }));
const find = async (p: Props["params"]) => {
  const key = decodeURIComponent((await p).key);
  return companies.find((c) => c.key === key);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  if (!c) return {};
  const names = c.uses.map((u) => appOf.get(u.app)?.name).join(", ");
  const title = `${c.name}에 ${c.kind} 일을 맡긴 앱 ${c.uses.length}개`;
  const description = `${names}의 개인정보 처리방침에 함께 나오는 회사입니다. 사고 소식이 들리면 어느 앱을 확인할지 보여 줍니다.`;
  const images = [`/og/company-${companies.indexOf(c)}.png`];
  return { title, description, alternates: { canonical: `/company/${encodeURIComponent(c.key)}` }, openGraph: { siteName: "같은 건물 쓰는 앱들", title, description, images } };
}

export default async function Page({ params }: Props) {
  const c = await find(params);
  if (!c) notFound();
  const rankings = await getRankings();
  const same = companies.filter((x) => x.kind === c.kind && x.key !== c.key);
  return (
    <main className="sheet">
      <Back href={`/?apps=${c.uses.map((u) => u.app).join(",")}&company=${encodeURIComponent(c.key)}`} />
      <h1>{c.name}에 {c.kind} 일을 맡긴 앱 {c.uses.length}개</h1>
      <p>이 회사에서 사고 소식이 들리면 아래 앱의 공지부터 확인하세요. 무엇을 맡겼는지는 앱마다 다릅니다.</p>
      <Uses uses={c.uses} places={placesOf(rankings)} />
      <Alternatives company={c} mine={c.uses.map((u) => u.app)} rankings={rankings} />
      {same.length > 0 && (
        <nav className="index"><h2>{c.kind} 일을 맡는 다른 회사</h2>
          <p>{same.map((x) => <Link key={x.key} href={`/company/${encodeURIComponent(x.key)}`}>{x.name}</Link>)}</p></nav>
      )}
      <Foot />
    </main>
  );
}
