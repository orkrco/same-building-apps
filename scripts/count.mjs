// node scripts/count.mjs <저장할 파일> — 업종 7개의 질문을 모두 받아 답 원문을 세고 숫자만 저장한다(GENRANK_API_KEY 필요).
// 1분 호출 한도에 걸리면 알려 준 만큼 쉬었다가 이어서 받는다.
import { writeFileSync } from "node:fs";
import { CATEGORY_KEYS, countQuestion } from "../src/lib/count.ts";
const token = process.env.GENRANK_API_KEY?.trim(), file = process.argv[2] ?? "src/data/answers.json";
const base = process.env.GENRANK_API_BASE?.trim() || "https://www.genrank.com/api/v2";
if (!token) { console.error("GENRANK_API_KEY가 없습니다."); process.exit(1); }
const get = async (path) => {
  for (let n = 0; n < 4; n++) {
    try {
      const r = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(25000) });
      if (r.ok) return await r.json();
      if (r.status !== 429) { console.warn(path, r.status); return null; }
      await new Promise((s) => setTimeout(s, (Number(r.headers.get("retry-after")) || 30) * 1000 + 500));
    } catch (e) { console.warn(path, e.name); }
  }
  return null;
};
const list = (await Promise.all(CATEGORY_KEYS.map((k) => get(`/categories/${k}/questions?language=ko&limit=200`)))).flatMap((d) => d?.questions ?? []);
const raws = []; let missed = 0;
for (let i = 0; i < list.length; i += 4)
  raws.push(...await Promise.all(list.slice(i, i + 4).map(async (q) => [q, await get(`/questions/${encodeURIComponent(q.slug)}/results?language=ko`)])));
for (const [, d] of raws) if (!d) missed++;
const week = raws.map(([, d]) => d?.week_start).filter(Boolean).sort().at(-1);
const questions = raws.filter(([, d]) => d?.week_start === week).map(([q, d]) => countQuestion(q.slug, q.text, d));
writeFileSync(file, JSON.stringify({ week, questions }));
console.log(`${week} 주, 질문 ${list.length}개 가운데 이 주 답이 있는 것 ${questions.length}개, 못 받은 것 ${missed}개`);
if (missed > 0) process.exitCode = 2;
