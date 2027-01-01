# 같은 건물 쓰는 앱들

내 앱들이 내 정보를 같이 맡긴 회사를 찾아 주는 웹앱입니다.

쓰는 앱의 간판을 켜면, 그 앱들이 개인정보 처리를 함께 맡긴 회사가 건물로 섭니다. 어느 회사에서 사고 소식이 들렸을 때 내 앱 가운데 무엇부터 확인할지 바로 알 수 있습니다.

## 무엇을 엮었나

| 데이터 | 하는 일 |
|---|---|
| [GenRank.com](https://www.genrank.com) API v2 | 업종마다 AI가 추천하는 앱 순위. 처음 켜지는 앱, 간판 순서, '다른 앱으로 바꾸면 달라질까요?' 표를 정합니다. |
| 앱 14개의 개인정보 처리방침 | 앱이 일을 직접 맡긴 회사 이름과 맡긴 일. `src/data/entrust.json` |

추천 순위는 AI가 많이 추천하는 순서이며, 안전하거나 좋은 순서가 아닙니다.

## 실행

```bash
npm install
# .env.local 파일에 GENRANK_API_KEY=발급받은_키 를 적습니다
npm run dev
```

키가 없거나 GenRank가 답하지 않으면 2026년 53주 순위 저장본을 쓰고, 화면에 '저장본'이라고 적습니다.

## 쓴 API 경로

`GET /api/v2/categories/{key}/rankings?language=ko&limit=20`

- 업종 7개: `software-ecommerce-shopping`, `services-telecom-mobile`, `software-entertainment-videostreaming`, `services-food`, `software-ecommerce-secondhand`, `services-financial-payments`, `software-social-messaging`
- 키는 서버에서만 읽습니다(`src/lib/genrank.ts`).
- 받은 응답은 하루 동안 저장해 씁니다. 거절되거나 5초 안에 답이 없으면 10분 쉬었다가 다시 부릅니다.

## 주소

| 주소 | 내용 |
|---|---|
| `/` | 내 앱 켜기. `/?apps=skt,toss`처럼 켠 간판이 주소에 남아 그대로 보낼 수 있습니다. |
| `/company/{회사}` | 그 회사에 일을 맡긴 앱 모두 |
| `/app/{앱}` | 그 앱이 다른 앱과 같이 맡긴 회사 |
| `/category/{업종}` | AI가 추천하는 업종 상위 앱들이 같이 맡긴 회사 |

## 자료를 옮긴 기준

- 2027-01-01에 각 앱의 공식 문서에서 사람이 지시하고 AI 도구가 옮긴 뒤, 회사 이름마다 원문과 다시 대조했습니다.
- 앱이 직접 맡긴 곳만 셌습니다. 그 회사가 다시 맡긴 곳, 제3자 제공, 광고 회사의 자동 수집은 뺐습니다.
- 같은 회사의 다른 표기(예: 씨제이대한통운, CJ대한통운)와 이름이 바뀐 회사만 합쳤습니다.
- 토스와 이동통신 3사는 맡긴 곳이 아주 많아 다른 앱 문서에도 나오는 이름 위주로 옮겼습니다.
- 일을 맡겼다는 사실은 정보가 샜다는 뜻이 아닙니다.

## 쓴 도구

Next.js, React, 글꼴 Do Hyeon과 IBM Plex Sans KR(둘 다 SIL Open Font License). 코드와 문서 정리에 AI 코딩 도구(Claude Code)를 썼습니다.
