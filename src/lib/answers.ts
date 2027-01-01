import "server-only";
import saved from "@/data/answers.json";
import { countQuestion, type QuestionCount, type RawResults } from "./count";
import { API, weekLabel } from "./genrank";

export interface Tally { n: number; price: number; entrust: number }
export interface AppTally extends Tally { asks: { slug: string; text: string }[] }
export interface Answers { week: string; all: Tally; apps: Record<string, AppTally> }

// 새 주의 답은 한 번에 다 받으면 1분 호출 한도를 넘는다. 쪽을 새로 만들 때마다 정해진 시간만큼만 받고,
// 받은 답은 저장해 둔다. 모두 모이면 새 주로 바꾸고, 그 전에는 지난주 결과를 그 주 날짜와 함께 보여 준다.
const BUDGET_MS = 9000;
const MONTH = 30 * 86400;

async function fetchWeek(week: string, token: string): Promise<QuestionCount[] | null> {
  const t0 = Date.now(), out: QuestionCount[] = [];
  for (const q of saved.questions) {
    if (Date.now() - t0 > BUDGET_MS) return null;
    try {
      // 지난 주의 답은 바뀌지 않으므로 주소에 주를 넣어 한 달 저장한다.
      const res = await fetch(`${API}/questions/${encodeURIComponent(q.slug)}/results?language=ko&week=${week}`, {
        headers: { Authorization: `Bearer ${token}` }, next: { revalidate: MONTH }, signal: AbortSignal.timeout(6000)
      });
      if (res.status === 404) continue;
      if (!res.ok) return null;
      const raw = (await res.json()) as RawResults;
      if (raw.week_start === week) out.push(countQuestion(q.slug, q.text, raw));
    } catch { return null; }
  }
  // 질문이 많이 빠졌거나 답이 비어 오면 숫자가 달라진 것처럼 보이므로 지난주 것을 그대로 쓴다.
  const enough = (got: number, before: number) => got >= before * 0.8;
  const size = (list: { answers: unknown[] }[]) => list.reduce((n, q) => n + q.answers.length, 0);
  return enough(out.length, saved.questions.length) && size(out) >= size(saved.questions) * 0.3 ? out : null;
}

/** latest: 순위가 가리키는 가장 새 주(YYYY-MM-DD). 모르면 저장본을 쓴다. */
export async function getAnswers(latest?: string): Promise<Answers> {
  const token = process.env.GENRANK_API_KEY?.trim();
  const building = process.env.NEXT_PHASE === "phase-production-build";
  const fresh = token && !building && latest && latest > saved.week ? await fetchWeek(latest, token) : null;
  const questions: QuestionCount[] = fresh ?? saved.questions;
  const all: Tally = { n: 0, price: 0, entrust: 0 };
  const apps: Record<string, AppTally> = {};
  const add = (t: Tally, a: QuestionCount["answers"][number]) => { t.n++; if (a.price) t.price++; if (a.entrust) t.entrust++; };
  for (const q of questions)
    for (const a of q.answers) {
      add(all, a);
      for (const id of a.apps) {
        const t = (apps[id] ??= { n: 0, price: 0, entrust: 0, asks: [] });
        add(t, a);
        if (!t.asks.some((x) => x.slug === q.slug)) t.asks.push({ slug: q.slug, text: q.text });
      }
    }
  return { week: weekLabel(fresh && latest ? latest : saved.week), all, apps };
}
