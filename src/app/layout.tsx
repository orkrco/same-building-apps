import type { Metadata, Viewport } from "next";
import { Do_Hyeon, IBM_Plex_Sans_KR } from "next/font/google";
import { SITE_URL } from "@/lib/data";
import "./globals.css";

const sign = Do_Hyeon({ weight: "400", subsets: ["latin"], variable: "--font-sign", display: "swap" });
const body = IBM_Plex_Sans_KR({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-body", display: "swap" });

const name = "같은 건물 쓰는 앱들";
const title = `${name} | 깔기 전에 내 정보가 모이는 곳부터`;
const description = "AI가 추천한 앱을 깔면 내 정보를 맡은 회사가 어떻게 겹치는지 보여 줍니다. AI 답 원문과 추천 순위, 앱마다 공개한 처리방침을 겹쳐 봤습니다.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${name}` },
  description,
  applicationName: name,
  alternates: { canonical: "/" },
  openGraph: { title, description, siteName: name, locale: "ko_KR", type: "website", images: ["/og/home.png"] },
  twitter: { card: "summary_large_image" }
};
export const viewport: Viewport = { themeColor: "#cfdfe2", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${sign.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
