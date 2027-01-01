import data from "@/data/entrust.json";

export interface App { id: string; name: string; effective: string; url: string }
export interface Use { app: string; raw: string; work: string; only: string }
export interface Company { key: string; kind: string; name: string; uses: Use[] }

export const apps: App[] = data.apps.map(({ id, name, effective, url }) => ({ id, name, effective, url }));
export const companies: Company[] = data.companies;
export const checkedAt: string = data.checkedAt;
export const appOf = new Map(apps.map((a) => [a.id, a]));

export { APP_BY_RANK_NAME } from "./count";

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
