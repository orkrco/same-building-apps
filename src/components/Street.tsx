"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { appOf, apps, byApps } from "@/lib/data";
import type { CategoryRanking, Places } from "@/lib/genrank";
import { Alternatives, Uses } from "./parts";

const MAX_BUILDINGS = 14;

export function Street({ rankings, places, first }: { rankings: CategoryRanking[]; places: Places; first: string[] }) {
  const [on, setOn] = useState<string[]>(first);
  const [touched, setTouched] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState("");

  // 간판 순서도 GenRank 순위가 정한다.
  const signs = useMemo(
    () => [...apps].sort((a, b) => (places[a.id]?.rank ?? 99) - (places[b.id]?.rank ?? 99)),
    [places]
  );
  const buildings = useMemo(() => byApps(on), [on]);
  const current = buildings.find((b) => b.key === picked) ?? buildings[0];

  // 받은 주소(?apps=coupang,skt&company=...)로 열면 그 사람이 켠 간판을 그대로 켠다.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const ids = (q.get("apps") ?? "").split(",").filter((id) => appOf.has(id));
    if (ids.length > 0) { setOn([...new Set(ids)]); setTouched(true); }
    if (q.get("company")) setPicked(q.get("company"));
  }, []);

  // 켠 간판을 주소에 남겨, 새로 고치거나 보내도 같은 거리가 열린다.
  useEffect(() => {
    if (touched) history.replaceState(null, "", on.length ? `/?apps=${on.join(",")}` : "/");
  }, [on, touched]);
  function toggle(id: string) {
    setTouched(true);
    setOn((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); setCopied(what); return; }
    catch { /* 메신저 안 브라우저처럼 막힌 곳은 아래 방법으로 */ }
    const box = document.createElement("textarea");
    box.value = text;
    box.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    setCopied(ok ? what : "막힘");
  }
  async function share() {
    const url = `${location.origin}/?apps=${on.join(",")}${current ? `&company=${encodeURIComponent(current.key)}` : ""}`;
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); } catch { /* 사용자가 닫음 */ } }
    else copy(url, "주소");
  }
  const ask = current ? `${current.name}에서 사고가 있었다는 소식을 봤습니다. 이 회사에 맡긴 제 정보도 들어갔는지, 들어갔다면 어떤 항목인지 알려 주세요.` : "";

  return (
    <>
      <header className="top">
        <h1>같은 건물 쓰는 앱들</h1>
        <p className="lead">내 정보를 같이 맡긴 회사를 찾아 줍니다.</p>
        <p>{touched ? "켠 앱들이 함께 일을 맡긴 회사가 건물로 섭니다. 간판이 높이 쌓일수록 내 앱이 많이 모인 회사입니다." : "지금은 업종마다 AI가 먼저 추천하는 앱을 켜 두었습니다. 내가 쓰는 앱으로 바꿔 보세요."}</p>
        <div className="picker" role="group" aria-label="내가 쓰는 앱">
          {signs.map((a) => (
            <button key={a.id} type="button" className={`sign s-${a.id}`} aria-pressed={on.includes(a.id)} onClick={() => toggle(a.id)}>
              {places[a.id] && <small>{places[a.id].label} {places[a.id].rank}위</small>}
              {a.name}
            </button>
          ))}
          <button type="button" className="clear" disabled={on.length === 0} onClick={() => { setTouched(true); setOn([]); }}>모두 끄기</button>
        </div>
        <p className="hint">
          숫자는 AI 추천 순위입니다. <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank</a>, {rankings[0].week}{rankings.every((r) => r.live) ? "" : " 저장본"}
        </p>
      </header>

      <section className="scene" aria-label="함께 맡긴 회사들">
        <p className="verdict" aria-live="polite">
          {current ? (
            <>
              {touched ? "켠 앱" : "AI가 먼저 추천하는 앱"} {on.length}개 {current.mine.length === on.length ? "모두" : `중 ${current.mine.length}개`}가{" "}
              <strong>{current.name}</strong>에 {current.kind} 일을 맡겼습니다.
            </>
          ) : on.length < 2 ? (
            "앱을 두 개 이상 켜면 건물이 섭니다."
          ) : (
            "켠 앱들이 함께 맡긴 회사를 찾지 못했습니다. 다른 앱도 켜 보세요."
          )}
        </p>
        <div className="street" tabIndex={0} role="group" aria-label="회사 건물, 옆으로 밀어서 더 보기">
          {buildings.slice(0, MAX_BUILDINGS).map((b) => (
            <button key={b.key} type="button" className="building" aria-pressed={b.key === current?.key} onClick={() => setPicked(b.key)}
              aria-label={`${b.name}, ${b.kind}, 내 앱 ${b.mine.length}개`}>
              <span className="stack">
                {[...b.mine].sort((x, y) => on.indexOf(y.app) - on.indexOf(x.app)).map((u) => (
                  <span key={u.app} className={`plate s-${u.app}`}>{appOf.get(u.app)?.name}</span>
                ))}
              </span>
              <span className="door"><b>{b.name.replace(/(.{4,})코리아$/, "$1\u200b코리아")}</b><small>{b.kind}</small></span>
            </button>
          ))}
        </div>
        <p className="count">
          {buildings.length > 0 && `함께 맡긴 회사 ${buildings.length}곳`}
          {buildings.length > MAX_BUILDINGS && ` 가운데 간판이 많은 ${MAX_BUILDINGS}곳`}
        </p>
      </section>

      {current && (
        <section className="detail">
          <h2>{current.name}에서 사고 소식이 들리면, 이 앱 {current.mine.length}개를 확인하세요</h2>
          <Uses uses={current.mine} places={places} />
          <h3>확인하는 순서</h3>
          <ol className="steps">
            <li>앱 공지에서 {current.name} 이름과 사고 날짜를 찾습니다.</li>
            <li>
              내 정보가 들어갔는지 앱 고객센터에 묻습니다.
              <span className="ask">{ask}</span>
              <button type="button" className="do" onClick={() => copy(ask, "질문")}>{copied === "질문" ? "복사했습니다" : "물어볼 말 복사"}</button>
            </li>
            <li>먼저 걸려 온 전화에는 정보를 말하지 말고, 끊은 뒤 앱에 적힌 번호로 다시 겁니다.</li>
          </ol>
          <button type="button" className="do" onClick={share}>{copied === "주소" ? "주소를 복사했습니다" : "내가 켠 거리 보내기"}</button>
          {copied === "막힘" && <p className="unread" role="status">복사하지 못했습니다. 글을 길게 눌러 직접 복사해 주세요.</p>}
          <Alternatives company={current} mine={current.mine.map((u) => u.app)} rankings={rankings} />
          <p className="back"><Link href={`/company/${encodeURIComponent(current.key)}`}>{current.name}에 맡긴 앱 모두 보기</Link></p>
        </section>
      )}
    </>
  );
}
