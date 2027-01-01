# 같은 건물 쓰는 앱들

AI가 추천한 앱을 깔기 전에, 내 정보가 모이는 회사부터 보여 주는 웹앱입니다.

AI에게 "쇼핑 앱 추천해 줘"라고 물으면 가격과 배송은 말해 주지만, 내 정보를 어디에 맡기는지는 말해 주지 않습니다. GenRank가 모은 답 원문을 세어 보니 2026년 12월 27일 주에 이 앱들이 나온 답 159편 가운데 가격·할인을 말한 답은 119편, 정보를 맡기는 곳을 말한 답은 0편이었습니다.

1. 지금 쓰는 앱의 간판을 켭니다.
2. 깔까 하는 앱을 고르면, 내 앱 일을 이미 맡은 회사 건물에 그 간판이 하나씩 더 붙습니다.
3. 같은 업종에서 AI가 추천하는 앱끼리 겹치는 회사 수를 견줍니다.
4. 건물을 누르면 불이 꺼지고, 그 회사에 맡긴 앱 간판이 거리 전체에서 같이 꺼집니다. 사고 소식이 들렸을 때 확인할 앱과 물어볼 말이 아래에 나옵니다.

## 무엇을 엮었나

| 데이터 | 하는 일 |
|---|---|
| [GenRank.com](https://www.genrank.com) API v2 | 업종마다 AI가 추천하는 앱 순위. 처음 켜지는 앱, 간판 순서, 깔까 하는 앱, 견주는 표를 정합니다. |
| GenRank.com API v2 답 원문 | AI가 그 앱을 말할 때 무엇을 말하고 무엇을 빠뜨리는지 셉니다. 센 질문마다 원래 쪽으로 이어집니다. |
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

- `GET /api/v2/categories/{key}/rankings?language=ko&limit=20` 추천 순위
- `GET /api/v2/categories/{key}/questions?language=ko` 업종의 질문 목록
- `GET /api/v2/questions/{slug}/results?language=ko&week={주}` 질문마다 AI 답 원문

- 업종 7개: `software-ecommerce-shopping`, `services-telecom-mobile`, `software-entertainment-videostreaming`, `services-food`, `software-ecommerce-secondhand`, `services-financial-payments`, `software-social-messaging`
- 키는 서버에서만 읽습니다(`src/lib/genrank.ts`).
- 받은 응답은 하루 동안 저장해 씁니다. 거절되거나 5초 안에 답이 없으면 10분 쉬었다가 다시 부릅니다.

## 답 원문을 센 방법

- 앱 이름은 GenRank가 답에서 뽑아 준 이름(`entities`)으로만 셉니다. 토스페이먼츠를 토스로 세는 일이 없습니다.
- '맡기는 곳을 말한 답'은 한 문장 안에 내 정보(개인정보, 고객 정보, 데이터 등)와 맡긴다는 말(위탁, 제3자, 협력업체 등)이 함께 있는 답입니다. 중고 명품 '위탁 판매'는 세지 않습니다. 규칙은 `src/lib/count.ts`에 있습니다.
- 답 원문은 저장하지 않고 센 숫자만 `src/data/answers.json`에 남깁니다. `npm run count`로 다시 셀 수 있습니다.
- 새 주의 순위가 나오면 서버가 그 주의 답을 조금씩 받아 다시 셉니다(`src/lib/answers.ts`). 다 모이기 전이나 응답이 비었을 때는 지난주 숫자를 그 주 날짜와 함께 보여 줍니다.

## 주소

| 주소 | 내용 |
|---|---|
| `/` | 내 앱 켜기. `/?apps=skt,toss&add=kt`처럼 켠 간판이 주소에 남아 그대로 보낼 수 있습니다. |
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
