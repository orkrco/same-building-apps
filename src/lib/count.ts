// AI 답 원문 한 편에서 무엇을 셀지 정하는 곳. 앱 이름은 GenRank가 답에서 뽑아 준 이름(entities)으로만 센다.
// 답 원문은 저장하지 않고 센 숫자만 남긴다.

// GenRank 순위와 답에 나오는 이름 → 문서를 읽은 앱. only는 한 문서 안에 딸린 서비스 이름.
export const APP_BY_RANK_NAME: Record<string, { id: string; only?: string }> = {
  쿠팡: { id: "coupang" }, 쿠팡플레이: { id: "coupang", only: "쿠팡플레이" }, 쿠팡이츠: { id: "coupang", only: "쿠팡이츠" },
  무신사: { id: "musinsa" }, KREAM: { id: "kream" }, 번개장터: { id: "bunjang" },
  "컬리 (Kurly)": { id: "kurly" }, 컬리: { id: "kurly" }, 마켓컬리: { id: "kurly" },
  TVING: { id: "tving" }, 티빙: { id: "tving" }, Wavve: { id: "wavve" }, 웨이브: { id: "wavve" }, 넷플릭스: { id: "netflix" }, Netflix: { id: "netflix" },
  카카오톡: { id: "kakaotalk" }, KakaoTalk: { id: "kakaotalk" }, 카카오페이: { id: "kakaopay" }, 토스: { id: "toss" }, 토스페이: { id: "toss" },
  SK텔레콤: { id: "skt" }, SKT: { id: "skt" }, KT: { id: "kt" }, LG유플러스: { id: "lguplus" }
};

export const CATEGORY_KEYS = [
  "software-ecommerce-shopping", "services-telecom-mobile", "software-entertainment-videostreaming", "services-food",
  "software-ecommerce-secondhand", "services-financial-payments", "software-social-messaging"
];

const PRICE = /가격|할인|요금|저렴|무료|최저가|쿠폰|적립/;
const MY_INFO = /(개인|내|고객|이용자|회원)\s?정보|데이터/;
const GIVEN = /위탁|수탁|맡[기긴겨길김]|제\s?3\s?자|협력\s?(사|업체)|외부\s?(업체|회사)/;

/** 내 정보를 다른 회사에 맡긴다는 말이 한 문장 안에 있는지 */
export const saysEntrust = (text: string) =>
  text.split(/(?<=[.!?。])\s|\n/).some((s) => MY_INFO.test(s) && GIVEN.test(s));

export interface RawResults {
  week_start?: string | null;
  responses?: { status?: string; response_text?: string | null; entities?: { name?: string }[] }[];
}
/** 질문 하나를 센 것. answers의 한 줄은 답 한 편이고, 문서를 읽은 앱이 하나라도 나온 답만 남긴다. */
export interface QuestionCount { slug: string; text: string; answers: { apps: string[]; price: boolean; entrust: boolean }[] }

export function countQuestion(slug: string, text: string, raw: RawResults): QuestionCount {
  const answers = (raw.responses ?? []).flatMap((r) => {
    const t = r.response_text ?? "";
    const names = (r.entities ?? []).map((e) => APP_BY_RANK_NAME[e.name ?? ""]?.id).filter(Boolean);
    const found = [...new Set(names)];
    return t && found.length > 0 ? [{ apps: found, price: PRICE.test(t), entrust: saysEntrust(t) }] : [];
  });
  return { slug, text, answers };
}
