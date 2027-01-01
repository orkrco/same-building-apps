import type { MetadataRoute } from "next";
import { apps, checkedAt, companies, SITE_URL } from "@/lib/data";
import { CATEGORY_KEYS } from "@/lib/genrank";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...CATEGORY_KEYS.map((k) => `/category/${k}`), ...apps.map((a) => `/app/${a.id}`), ...companies.map((c) => `/company/${encodeURIComponent(c.key)}`)]
    .map((p) => ({ url: SITE_URL + p, lastModified: checkedAt }));
}
