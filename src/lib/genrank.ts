import "server-only";
import { APP_BY_RANK_NAME } from "./data";

export interface RankedApp { rank: number; name: string; slug?: string }
export interface CategoryRanking {
  key: string; label: string; url: string;
  week: string; weekStart?: string; live: boolean; apps: RankedApp[];
}
/** 앱 하나가 어느 업종에서 몇 위인지(가장 높은 자리 하나) */
export type Places = Record<string, { label: string; key: string; rank: number }>;

// 2026-53주 순위 저장본. 키가 없거나 응답을 받지 못하면 이것을 쓰고, 화면에 '저장본'이라고 밝힌다.
const SAVED_WEEK = "2026년 53주";
const SAVED: { key: string; label: string; names: string[] }[] = [
  { key: "software-ecommerce-shopping", label: "쇼핑", names: ["쿠팡", "무신사", "알리익스프레스", "네이버 쇼핑", "네이버플러스 스토어"] },
  { key: "services-telecom-mobile", label: "이동통신", names: ["SK텔레콤", "KT", "LG유플러스", "Airalo", "Holafly"] },
  { key: "software-entertainment-videostreaming", label: "OTT", names: ["넷플릭스", "TVING", "쿠팡플레이", "디즈니+", "Wavve"] },
  { key: "services-food", label: "배달·장보기", names: ["컬리 (Kurly)", "배달의민족", "쿠팡", "베베쿡", "쿠팡이츠"] },
  { key: "software-ecommerce-secondhand", label: "중고거래", names: ["번개장터", "당근", "KREAM"] },
  { key: "services-financial-payments", label: "간편결제", names: ["Naver Pay", "카카오페이", "토스페이먼츠", "KG이니시스", "토스페이"] },
  { key: "software-social-messaging", label: "메신저", names: ["WhatsApp Messenger", "Signal", "Discord", "카카오톡", "Telegram"] }
];
export const CATEGORY_KEYS = SAVED.map((c) => c.key);

export const API = process.env.GENRANK_API_BASE?.trim() || "https://www.genrank.com/api/v2";
interface RawRankings { week_start?: string; rankings?: { rank?: number; name?: string; slug?: string }[] }

// 거절되거나 느리면 10분 동안 다시 부르지 않는다(쪽마다 다시 부르면 무료 한도를 다 쓴다).
const REST_MS = 10 * 60 * 1000;
let restUntil = 0;

export const weekLabel = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return `${y}년 ${m}월 ${day}일 주`;
};

async function fetchRankings(key: string, token: string): Promise<RawRankings | null> {
  if (Date.now() < restUntil) return null;
  try {
    // 순위는 주마다 바뀌므로 받은 응답은 하루 동안 저장해 쓴다(업종 7개 × 하루 1번).
    const res = await fetch(`${API}/categories/${encodeURIComponent(key)}/rankings?language=ko&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) {
      restUntil = Date.now() + REST_MS;
      console.warn(`[genrank] ${key}: HTTP ${res.status}, 저장본 사용`);
      return null;
    }
    return (await res.json()) as RawRankings;
  } catch (e) {
    restUntil = Date.now() + REST_MS;
    console.warn(`[genrank] ${key}: ${e instanceof Error ? e.name : "오류"}, 저장본 사용`);
    return null;
  }
}

export async function getRankings(): Promise<CategoryRanking[]> {
  const token = process.env.GENRANK_API_KEY?.trim();
  return Promise.all(
    SAVED.map(async (c) => {
      const raw = token ? await fetchRankings(c.key, token) : null;
      const rows = (Array.isArray(raw?.rankings) ? raw.rankings : []).filter((r) => typeof r?.name === "string" && r.name);
      const live = rows.length > 0;
      return {
        key: c.key,
        label: c.label,
        url: `https://www.genrank.com/ko-kr/c/${c.key}`,
        week: live && raw?.week_start ? weekLabel(raw.week_start) : SAVED_WEEK,
        weekStart: live ? raw?.week_start : undefined,
        live,
        apps: live
          ? rows.map((r, i) => ({ rank: r.rank ?? i + 1, name: r.name as string, slug: r.slug }))
          : c.names.map((name, i) => ({ rank: i + 1, name }))
      };
    })
  );
}

export function placesOf(rankings: CategoryRanking[]): Places {
  const out: Places = {};
  for (const r of rankings)
    for (const a of r.apps) {
      const hit = APP_BY_RANK_NAME[a.name];
      // 쿠팡플레이처럼 같은 문서를 쓰는 딸린 서비스의 순위는 본 앱의 순위로 세지 않는다.
      if (!hit || hit.only) continue;
      if (!out[hit.id] || a.rank < out[hit.id].rank) out[hit.id] = { label: r.label, key: r.key, rank: a.rank };
    }
  return out;
}

/** 처음 켜 둘 앱: 업종마다 AI가 가장 먼저 추천하는 앱(문서를 읽은 앱 가운데) */
export function firstPicks(rankings: CategoryRanking[]): string[] {
  const ids: string[] = [];
  for (const r of rankings) {
    const hit = r.apps.map((a) => APP_BY_RANK_NAME[a.name]).find((h) => h && !h.only);
    if (hit && !ids.includes(hit.id)) ids.push(hit.id);
  }
  return ids;
}
