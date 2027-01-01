// node scripts/og.mjs <켜 둔 앱 주소> — 쪽마다 미리보기 그림(1200x630)을 public/og에 만든다. 자료를 고친 뒤 다시 돌린다.
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const base = process.argv[2] ?? "http://localhost:3000";
const data = JSON.parse(fs.readFileSync("src/data/entrust.json", "utf8"));
const name = Object.fromEntries(data.apps.map((a) => [a.id, a.name]));
const browser = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find(fs.existsSync);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
const proc = spawn(browser, ["--headless=new", "--remote-debugging-port=9378", "--user-data-dir=" + profile, "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tab;
for (let i = 0; i < 40 && !tab; i++) { await sleep(250); try { tab = (await (await fetch("http://127.0.0.1:9378/json")).json()).find((x) => x.type === "page"); } catch {} }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); wait.delete(d.id); };
const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
await cmd("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await cmd("Page.navigate", { url: base + "/" }); await sleep(2500);
await js(`document.head.insertAdjacentHTML("beforeend", "<style>body{margin:0;width:1200px;height:630px;overflow:hidden;background:linear-gradient(#cfdfe2 570px,#2f3938 0)}.og{display:grid;grid-template-columns:600px 1fr;height:570px;padding:0 48px 0 56px;gap:28px}.og h1{font-size:60px;line-height:1.24;align-self:center;word-break:keep-all}.og h1 small{display:block;font-size:31px;font-weight:600;margin-top:20px;letter-spacing:-.02em}.og .set{display:flex;gap:18px;align-items:flex-end;justify-content:center}.og .building{flex:0 0 214px;cursor:auto}.og .plate{font-size:28px;padding:7px 4px 6px;animation:none}.og .door{min-height:86px}.og .door b{font-size:23px}.og .door small{font-size:17px}</style>")`);
const building = (c, uses, max) => `<div class=building><span class=stack>${uses.slice(0, max).map((u) => `<span class="plate s-${u.app}">${name[u.app]}</span>`).join("")}</span><span class=door><b>${c.name.replace(/(.{4,})코리아$/, "$1\u200b코리아")}</b><small>${c.kind}</small></span></div>`;
const shot = async (file, title, set) => {
  await js(`document.body.innerHTML=${JSON.stringify(`<div class=og><h1>${title}</h1><div class=set>${set}</div></div>`)};document.fonts.ready.then(()=>1)`);
  const over = await js("Math.max(...[...document.querySelectorAll('.og h1,.og .building')].map(e=>e.getBoundingClientRect().bottom-570),-document.querySelector('.og h1').getBoundingClientRect().top,...[...document.querySelectorAll('.building')].map(e=>-e.getBoundingClientRect().top))");
  if (over > 1) console.log("넘침", file, over);
  const r = await cmd("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`public/og/${file}.png`, Buffer.from(r.data, "base64"));
};
const top = (ids) => data.companies.map((c) => ({ c, u: c.uses.filter((x) => ids.includes(x.app)) })).filter((x) => x.u.length > 1).sort((a, b) => b.u.length - a.u.length);
const pair = (list) => list.slice(0, 2).map((x) => building(x.c, x.u, 9)).join("");
await shot("home", "같은 건물<br>쓰는 앱들<small>AI가 추천한 앱, 깔기 전에<br>내 정보가 모이는 곳부터</small>", ["트랜스코스모스코리아", "amazonwebservices"].map((k) => data.companies.find((c) => c.key === k)).map((c) => building(c, c.uses, 9)).join(""));
for (const [i, c] of data.companies.entries()) await shot(`company-${i}`, `${c.name}에 ${c.kind} 일을 맡긴 앱 ${c.uses.length}개`, building(c, c.uses, 9));
for (const a of data.apps) {
  const mine = data.companies.filter((c) => c.uses.some((u) => u.app === a.id)).sort((x, y) => y.uses.length - x.uses.length);
  await shot(`app-${a.id}`, `${a.name}, 다른 앱과 같이 맡긴 회사 ${mine.length}곳`, pair(mine.map((c) => ({ c, u: c.uses }))));
}
const cats = { "software-ecommerce-shopping": ["쇼핑", ["coupang", "musinsa"]], "services-telecom-mobile": ["이동통신", ["skt", "kt", "lguplus"]], "software-entertainment-videostreaming": ["OTT", ["netflix", "tving", "wavve"]], "services-food": ["배달·장보기", ["kurly", "coupang"]], "software-ecommerce-secondhand": ["중고거래", ["bunjang", "kream"]], "services-financial-payments": ["간편결제", ["kakaopay", "toss"]], "software-social-messaging": ["메신저", ["kakaotalk"]] };
for (const [k, [label, ids]] of Object.entries(cats)) await shot(`category-${k}`, `AI가 추천하는 ${label} 앱들이 같이 맡긴 회사`, pair(ids.length > 1 ? top(ids) : data.companies.filter((c) => c.uses.some((u) => u.app === ids[0])).map((c) => ({ c, u: c.uses }))));
console.log("그림", fs.readdirSync("public/og").length, "장");
ws.close(); proc.kill();
