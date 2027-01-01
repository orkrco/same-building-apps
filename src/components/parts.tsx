import Link from "next/link";
import { APP_BY_RANK_NAME, appOf, apps, checkedAt, type Company, type Use } from "@/lib/data";
import type { CategoryRanking, Places } from "@/lib/genrank";

export function Uses({ uses, places }: { uses: Use[]; places: Places }) {
  return (
    <ul className="uses">
      {uses.map((u) => {
        const a = appOf.get(u.app);
        const p = places[u.app];
        return (
          <li key={u.app}>
            <span className={`plate s-${u.app}`}>{a?.name}</span>
            <span className="work">
              {u.work}
              {u.only && <em> ({u.only}에 해당)</em>}
            </span>
            <span className="links">
              <a href={a?.url} target="_blank" rel="noreferrer">{a?.name} 문서 보기</a>
              {p && <small>{p.label} AI 추천 {p.rank}위</small>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function RankNote({ r }: { r: CategoryRanking }) {
  return <small>{r.week}{r.live ? "" : " 저장본"}</small>;
}

/** 같은 업종의 다른 추천 앱도 이 회사에 맡기는지. 견줄 앱이 하나뿐인 업종은 보여 주지 않는다. */
export function Alternatives({ company, mine, rankings }: { company: Company; mine: string[]; rankings: CategoryRanking[] }) {
  const tables = rankings
    .map((r) => {
      const rows = r.apps.flatMap((a) => {
        if (a.name === company.name) return [{ ...a, id: "", cls: "yes", text: "바로 이 회사" }];
        const hit = APP_BY_RANK_NAME[a.name];
        if (!hit) return [];
        const use = company.uses.find((u) => u.app === hit.id);
        if (!use) return [{ ...a, id: hit.id, cls: "no", text: "직접 맡긴 목록에 없음" }];
        if (use.only && use.only !== hit.only) return [{ ...a, id: hit.id, cls: "unknown", text: "일부 서비스만 맡김" }];
        return [{ ...a, id: hit.id, cls: "yes", text: "여기에도 맡김" }];
      });
      const unread = r.apps.slice(0, 5).filter((a) => a.name !== company.name && !APP_BY_RANK_NAME[a.name]).map((a) => a.name);
      return { r, rows, unread };
    })
    .filter(({ rows }) => rows.length > 1 && rows.some((x) => mine.includes(x.id)));
  if (tables.length === 0) return null;
  return (
    <div className="alts">
      <h3>다른 앱으로 바꾸면 달라질까요?</h3>
      <p>AI가 많이 추천하는 같은 업종의 앱들도 {company.name}에 일을 맡기는지 견줬습니다. 추천 순위는 안전한 순서가 아닙니다.</p>
      {tables.map(({ r, rows, unread }) => (
        <div key={r.key}>
          <table>
            <caption>
              {r.label} <a href={r.url} target="_blank" rel="noreferrer">GenRank 순위 보기</a> <RankNote r={r} />
            </caption>
            <tbody>
              {rows.map((a) => (
                <tr key={a.name}><td>{a.rank}위</td><th scope="row">{a.name}</th><td className={a.cls}>{a.text}</td></tr>
              ))}
            </tbody>
          </table>
          {unread.length > 0 && <p className="unread">상위 5위 안에서 문서를 아직 못 읽은 앱: {unread.join(", ")}</p>}
        </div>
      ))}
    </div>
  );
}

export function Foot() {
  return (
    <footer>
      <p>일을 맡겼다는 사실만으로 정보가 새는 것은 아닙니다. 앱 회사는 법에 따라 맡긴 곳을 공개하고, 이 화면은 그 목록을 앱끼리 겹쳐 본 것입니다. 한 회사에 사고가 나도 모든 앱이 피해를 입는 것은 아닙니다.</p>
      <p>앱 {apps.length}개의 개인정보 처리방침을 {checkedAt}에 확인했습니다. 앱이 직접 맡긴 곳만 셌고, 그 회사가 다시 맡긴 곳은 뺐습니다. 토스와 이동통신 3사는 맡긴 곳이 아주 많아 다른 앱 문서에도 나오는 이름 위주로 옮겼습니다. 문서에서 옮겨 적은 목록이라 빠진 곳이 있을 수 있으니, 중요한 결정은 앱 문서 원문으로 확인하세요.</p>
      <p>AI 답은 GenRank가 모은 원문을 낱말로 셌습니다. 앱 이름은 GenRank가 답에서 뽑은 이름으로 세고, 내 정보를 다른 회사에 맡긴다는 말이 한 문장에 있으면 &lsquo;맡기는 곳을 말한 답&rsquo;으로 셌습니다.</p>
      <p>AI 답과 앱 추천 순위 출처: <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a></p>
    </footer>
  );
}

export function Back({ href = "/" }: { href?: string }) {
  return <p className="back"><Link href={href}>내 앱으로 해 보기</Link></p>;
}
