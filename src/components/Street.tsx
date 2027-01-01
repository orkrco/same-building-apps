"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { APP_BY_RANK_NAME, appOf, apps, byApps } from "@/lib/data";
import type { Answers } from "@/lib/answers";
import type { CategoryRanking, Places } from "@/lib/genrank";
import { Alternatives, RankNote, Uses } from "./parts";

const MAX_BUILDINGS = 14;
const KEEP = "my-street"; // 켠 간판은 이 기기에만 저장한다
/** 받침에 맞는 조사. 영어로 끝나는 이름은 읽는 소리로 정한다. */
const LATIN_END: Record<string, boolean> = { KREAM: true, KT: false };
function closed(name: string) {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 ? c % 28 > 0 : Boolean(LATIN_END[name]);
}
const eul = (name: string) => (closed(name) ? "을" : "를");
const i_ga = (name: string) => (closed(name) ? "이" : "가");

export function Street({ rankings, places, first, answers }: { answers: Answers; rankings: CategoryRanking[]; places: Places; first: string[] }) {
  const [on, setOn] = useState<string[]>(first);
  const [touched, setTouched] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [want, setWant] = useState<string | null>(null);
  const [out, setOut] = useState(false);
  const [news, setNews] = useState("");

  // 간판 순서도 GenRank 순위가 정한다.
  const signs = useMemo(
    () => [...apps].sort((a, b) => (places[a.id]?.rank ?? 99) - (places[b.id]?.rank ?? 99)),
    [places]
  );
  // 깔까 하는 앱: 아직 켜지 않은 앱 가운데 AI가 가장 먼저 추천하는 앱부터
  const rest = signs.filter((a) => !on.includes(a.id));
  const add = on.length ? (rest.find((a) => a.id === want) ?? rest[0]) : undefined;
  const addId = add?.id;
  const buildings = useMemo(() => {
    if (!addId) return byApps(on);
    const joins = (b: { mine: { app: string }[] }) => b.mine.some((u) => u.app === addId);
    return byApps([...on, addId]).sort((a, b) => Number(joins(b)) - Number(joins(a)));
  }, [on, addId]);
  const joined = addId ? buildings.filter((b) => b.mine.some((u) => u.app === addId)) : [];
  const current = buildings.find((b) => b.key === picked) ?? buildings[0];
  const dark = out && !!current;
  const hit = new Set(dark ? current.mine.map((u) => u.app) : []);
  const mineCount = current ? current.mine.filter((u) => u.app !== addId).length : 0;
  const said = addId ? answers.apps[addId] : undefined;
  // 같은 업종에서 AI가 추천하는 앱끼리, 깔면 겹치는 회사 수를 견준다.
  const field = addId && places[addId] ? rankings.find((x) => x.key === places[addId].key) : undefined;
  const overlap = (id: string) => byApps([...new Set([...on, id])]).filter((b) => b.mine.some((u) => u.app === id)).length;

  // 받은 주소(?apps=coupang,skt&company=...)로 열면 그 사람이 켠 간판을 그대로 켠다.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const ids = (q.get("apps") ?? "").split(",").filter((id) => appOf.has(id));
    if (q.get("company")) setPicked(q.get("company"));
    if (q.get("add")) setWant(q.get("add"));
    const top = Object.fromEntries(rankings.map((x) => [x.label, x.apps[0]?.name ?? ""]));
    let kept: { on?: string[]; week?: string; top?: Record<string, string> } = {};
    try { kept = JSON.parse(localStorage.getItem(KEEP) ?? "{}"); } catch { /* 저장을 막은 브라우저 */ }
    const mine = (kept.on ?? []).filter((id) => appOf.has(id));
    if (ids.length > 0) { setOn([...new Set(ids)]); setTouched(true); }
    else if (mine.length > 0) {
      setOn(mine); setTouched(true);
      if (kept.week && kept.week !== rankings[0].week) {
        const moved = Object.entries(top).filter(([k, v]) => kept.top?.[k] && kept.top[k] !== v);
        setNews(moved.length ? `지난번과 달라진 AI 추천 1위: ${moved.map(([k, v]) => `${k} ${v}`).join(", ")}` : "지난번 뒤로 AI 추천 1위는 그대로입니다.");
      }
    }
  }, [rankings]);

  // 켠 간판을 주소에 남겨, 새로 고치거나 보내도 같은 거리가 열린다.
  useEffect(() => {
    if (!touched) return;
    history.replaceState(null, "", on.length ? `/?apps=${on.join(",")}${want ? `&add=${want}` : ""}` : "/");
    const top = Object.fromEntries(rankings.map((x) => [x.label, x.apps[0]?.name ?? ""]));
    try { localStorage.setItem(KEEP, JSON.stringify({ on, week: rankings[0].week, top })); } catch { /* 저장을 막은 브라우저 */ }
  }, [on, want, touched, rankings]);
  function toggle(id: string) {
    setTouched(true); setOut(false); setPicked(null);
    setOn((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function consider(id: string) { setWant(id); setTouched(true); setOut(false); setPicked(null); }
  function press(key: string) { setOut(!(out && current?.key === key)); setPicked(key); }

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
    const url = `${location.origin}/?apps=${on.join(",")}${current ? `&company=${encodeURIComponent(current.key)}` : ""}${addId ? `&add=${addId}` : ""}`;
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); } catch { /* 사용자가 닫음 */ } }
    else copy(url, "주소");
  }
  const ask = current ? `${current.name}에서 사고가 있었다는 소식을 봤습니다. 이 회사에 맡긴 제 정보도 들어갔는지, 들어갔다면 어떤 항목인지 알려 주세요.` : "";

  const n = current ? current.mine.length : 0;
  return (
    <>
      <div className={dark ? "town dark" : "town"}>
      <header className="top">
        <h1>같은 건물 쓰는 앱들</h1>
        <p className="lead">AI가 추천한 앱, 깔기 전에 내 정보가 모이는 곳부터 봅니다.</p>
        <p className="fact">
          AI가 이 앱들을 말한 답 {answers.all.n}편 중 가격·할인을 말한 답은 {answers.all.price}편, <b>내 정보를 어디에 맡기는지 말한 답은 {answers.all.entrust}편</b>입니다.
        </p>
        {news && <p className="news" role="status">{news}</p>}
        <h2 className="ask-for">지금 쓰는 앱</h2>
        <div className="picker" role="group" aria-label="지금 쓰는 앱">
          {signs.map((a) => (
            <button key={a.id} type="button" className={`sign s-${a.id}${hit.has(a.id) ? " off" : ""}`} aria-pressed={on.includes(a.id)} onClick={() => toggle(a.id)}>
              {places[a.id] && <small>{places[a.id].label} {places[a.id].rank}위</small>}
              {a.name}
            </button>
          ))}
          <button type="button" className="clear" disabled={on.length === 0} onClick={() => { setTouched(true); setOut(false); setOn([]); }}>모두 끄기</button>
        </div>
        <p className="hint">
          숫자는 AI 추천 순위입니다. <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank</a>, {rankings[0].week}{rankings.every((r) => r.live) ? "" : " 저장본"}
        </p>
        {add && (
          <>
            <h2 className="ask-for">깔까 하는 앱</h2>
            <div className="wants" role="group" aria-label="깔까 하는 앱">
              {rest.map((a) => (
                <button key={a.id} type="button" className={`want s-${a.id}`} aria-pressed={a.id === addId} onClick={() => consider(a.id)}>{a.name}</button>
              ))}
            </div>
          </>
        )}
      </header>

      <section className="scene" aria-label="함께 맡긴 회사들">
        <p className="verdict" aria-live="polite">
          {dark ? (
            <><strong>{current.name}</strong>에 불이 꺼지면 간판 {n}개가 같이 꺼집니다.</>
          ) : add && joined.length > 0 ? (
            <>{add.name}{eul(add.name)} 깔면, 내 앱 일을 이미 맡은 회사 <strong>{joined.length}곳</strong>에 간판이 하나씩 더 붙습니다.</>
          ) : add ? (
            <>{add.name}{eul(add.name)} 깔아도, 지금 쓰는 앱과 함께 맡긴 회사는 없습니다.</>
          ) : current ? (
            <>지금 쓰는 앱 {on.length}개 중 {n}개가 <strong>{current.name}</strong>에 일을 맡겼습니다.</>
          ) : (
            "지금 쓰는 앱을 하나 이상 켜 보세요."
          )}
        </p>
        <div className="street" tabIndex={0} role="group" aria-label="회사 건물, 옆으로 밀어서 더 보기">
          {buildings.slice(0, MAX_BUILDINGS).map((b, i) => (
            <button key={b.key} type="button" className="building" aria-pressed={dark && b.key === current?.key} onClick={() => press(b.key)}
              aria-label={`${b.name}, ${b.kind}, 앱 ${b.mine.length}개. 누르면 불이 꺼집니다`}>
              <span className="stack">
                {[...b.mine].sort((x, y) => Number(y.app === addId) - Number(x.app === addId) || on.indexOf(y.app) - on.indexOf(x.app)).map((u) => (
                  <span key={u.app} className={`plate s-${u.app}${u.app === addId ? " new" : ""}${hit.has(u.app) ? " off" : ""}`}
                    style={{ "--d": `${Math.abs(i - buildings.findIndex((x) => x.key === current?.key)) * 90}ms` } as CSSProperties}>{appOf.get(u.app)?.name}</span>
                ))}
              </span>
              <span className="door"><b>{b.name.replace(/(.{4,})코리아$/, "$1\u200b코리아")}</b><small>{b.kind}</small></span>
            </button>
          ))}
        </div>
        <p className="count">
          {dark ? <button type="button" onClick={() => setOut(false)}>불 다시 켜기</button> : buildings.length > 0 && "건물을 누르면 그 회사의 불이 꺼집니다"}
        </p>
      </section>
      </div>

      {add && !dark && (
        <section className="detail choose">
          <h2>{field ? `같은 ${field.label} 앱 가운데 덜 겹치는 쪽은?` : `${add.name}, 깔까요?`}</h2>
          {field && (
            <table className="versus">
              <caption>지금 쓰는 앱과 함께 맡긴 회사 수 <a href={field.url} target="_blank" rel="noreferrer">GenRank {field.label} 순위 보기</a> <RankNote r={field} /></caption>
              <tbody>
                {field.apps.slice(0, 10).flatMap((a) => {
                  const h = APP_BY_RANK_NAME[a.name];
                  if (!h) return a.rank <= 5 ? [<tr key={a.name}><td>{a.rank}위</td><th scope="row">{a.name}</th><td className="unknown">아직 견주지 않음</td></tr>] : [];
                  if (h.only) return [];
                  return [<tr key={a.name} className={h.id === addId ? "now" : ""}><td>{a.rank}위</td><th scope="row">{a.name}</th>
                    <td>{on.includes(h.id) ? "지금 쓰는 앱" : <button type="button" onClick={() => consider(h.id)}>{overlap(h.id)}곳</button>}</td></tr>];
                })}
              </tbody>
            </table>
          )}
          {said && said.n > 0 && (
            <div className="said">
              <p>{add.name}{i_ga(add.name)} 나온 AI 답 {said.n}편 중 가격·할인 {said.price}편, 정보를 맡기는 곳 {said.entrust}편. <small>{answers.week}</small></p>
              <details>
                <summary>어떤 질문이었는지 보기</summary>
                <ul>{said.asks.map((q) => <li key={q.slug}><a href={`https://www.genrank.com/ko-kr/q/${q.slug}`} target="_blank" rel="noreferrer">{q.text}</a></li>)}</ul>
              </details>
            </div>
          )}
          <p className="unread">겹치는 곳이 많다고 위험한 앱은 아닙니다. 한 회사에 사고가 났을 때 같이 확인할 앱이 늘어난다는 뜻입니다.</p>
          <p className="acts">
            <button type="button" className="do" onClick={() => toggle(add.id)}>{add.name} 깔기로 함</button>
            <button type="button" className="do line" onClick={share}>{copied === "주소" ? "주소를 복사했습니다" : "이 거리 보내기"}</button>
          </p>
          <p className="unread">켠 앱은 이 기기에만 저장합니다. 다음 주에 다시 열면 바뀐 AI 추천부터 알려 줍니다.</p>
        </section>
      )}

      {current && (
        <section className="detail">
          <h2>{current.name}에서 사고 소식이 들리면, {addId && n > mineCount ? `쓰는 앱 ${mineCount}개와 ${add?.name}${eul(add?.name ?? "")}` : `이 앱 ${n}개를`} 확인하세요</h2>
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
          {!add && <button type="button" className="do" onClick={share}>{copied === "주소" ? "주소를 복사했습니다" : "이 거리 보내기"}</button>}
          {copied === "막힘" && <p className="unread" role="status">복사하지 못했습니다. 글을 길게 눌러 직접 복사해 주세요.</p>}
          <Alternatives company={current} mine={current.mine.map((u) => u.app)} rankings={rankings} />
          <p className="back"><Link href={`/company/${encodeURIComponent(current.key)}`}>{current.name}에 맡긴 앱 모두 보기</Link></p>
        </section>
      )}
    </>
  );
}
