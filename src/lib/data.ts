import data from "@/data/entrust.json";

export interface App { id: string; name: string; effective: string; url: string }
export interface Use { app: string; raw: string; work: string; only: string }
export interface Company { key: string; kind: string; name: string; uses: Use[] }

export const apps: App[] = data.apps.map(({ id, name, effective, url }) => ({ id, name, effective, url }));
export const companies: Company[] = data.companies;
export const checkedAt: string = data.checkedAt;
export const appOf = new Map(apps.map((a) => [a.id, a]));

// GenRank 순위에 나오는 이름 → 문서를 읽은 앱. only는 한 문서 안에 딸린 서비스 이름.
export const APP_BY_RANK_NAME: Record<string, { id: string; only?: string }> = {
  쿠팡: { id: "coupang" }, 쿠팡플레이: { id: "coupang", only: "쿠팡플레이" }, 쿠팡이츠: { id: "coupang", only: "쿠팡이츠" },
  무신사: { id: "musinsa" }, KREAM: { id: "kream" }, 번개장터: { id: "bunjang" },
  "컬리 (Kurly)": { id: "kurly" }, 컬리: { id: "kurly" }, 마켓컬리: { id: "kurly" },
  TVING: { id: "tving" }, 티빙: { id: "tving" }, Wavve: { id: "wavve" }, 웨이브: { id: "wavve" }, 넷플릭스: { id: "netflix" }, Netflix: { id: "netflix" },
  카카오톡: { id: "kakaotalk" }, KakaoTalk: { id: "kakaotalk" }, 카카오페이: { id: "kakaopay" }, 토스: { id: "toss" }, 토스페이: { id: "toss" },
  SK텔레콤: { id: "skt" }, SKT: { id: "skt" }, KT: { id: "kt" }, LG유플러스: { id: "lguplus" }
};

/** 쿠팡 문서는 쿠팡플레이·쿠팡이츠를 함께 다룬다. 그 서비스에만 맡긴 일인지 가린다. */
export const covers = (u: Use, hit: { id: string; only?: string }) =>
  u.app === hit.id && !(u.only in SUB && u.only !== hit.only);
const SUB: Record<string, true> = { 쿠팡플레이: true, 쿠팡이츠: true };

export const byApps = (ids: string[]) =>
  companies
    .map((c) => ({ ...c, mine: c.uses.filter((u) => ids.includes(u.app)) }))
    .filter((c) => c.mine.length > 1)
    .sort((a, b) => b.mine.length - a.mine.length || b.uses.length - a.uses.length);

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
