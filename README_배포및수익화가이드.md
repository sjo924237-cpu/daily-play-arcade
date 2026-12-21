# 🕹️ 오루 아케이드 — 배포 & 수익화 가이드

무료 미니게임 **11종** + 미니툴 **6종**을 한곳에 모은 **모바일 웹 아케이드 + PWA(홈 화면에 추가)** 완성본입니다.
이 폴더(`arcade_portal/`)를 통째로 GitHub Pages / Netlify / Cloudflare Pages에 올리면 즉시 동작합니다.

- 권장 공개 주소: `https://sjo924237-cpu.github.io/daily-play-arcade/`

---

## 1. 폴더 구성

```
arcade_portal/
├── index.html                      ← 아케이드 포털 (게임 11종 + 미니툴 6종 + 광고·제휴 슬롯 + 방문자 카운터 + 설치 버튼 + 소개/FAQ)
├── config.js                       ← ★ 운영 설정(AdSense ca-pub, 배너 슬롯 ID, 쿠팡 파트너스 링크, 제휴 채널, 연락처)
├── manifest.webmanifest            ← PWA 앱 정보 (이름·아이콘·테마색·바로가기)
├── sw.js                           ← Service Worker (오프라인 캐시 → 한 번 방문 후 비행기 모드에서도 실행)
├── offline.html                    ← 오프라인 안내 페이지
├── privacy.html                    ← 개인정보처리방침 (AdSense 승인에 필요한 쿠키·광고 고지 포함)
├── 404.html                        ← GitHub Pages 커스텀 404 페이지
├── sitemap.xml · robots.txt        ← 검색엔진 사이트맵
├── ads.txt                         ← AdSense ads.txt (승인 후 본인 PUB ID로 주석 해제)
├── icons/                          ← 앱 아이콘 (SVG + PNG 192/512/마스커블/애플터치)
├── games/
│   ├── survivor-tycoon.html        ← 01 「1,240원 생존 타이쿤」 (아케이드·순발력)
│   ├── timing-rocket.html          ← 02 「1초 컷! 떡상 타이밍」 (타이밍·리듬)
│   ├── coin-merge-puzzle.html      ← 03 「2048 텅장 탈출」 (두뇌 퍼즐)
│   ├── building-clicker.html       ← 04 「알바생에서 건물주까지!」 (방치형 클리커)
│   ├── mystery-escape.html         ← 05 「심야 폐교 304호: 3분의 밀실 탈출」 (미스터리 방탈출)
│   ├── neon-defender.html          ← 06 「네온 스타 디펜더」 (네온 우주 슈팅·보스전)
│   ├── jelly-merge.html            ← 07 「네온 젤리 머지」 (수박게임류 물리 합치기 퍼즐 · 콤보 · 다음 젤리 미리보기)
│   ├── duel-battle.html            ← 08 「1초 컷! 친구 대전 & 도전장 배틀」 (같은 폰 2P 5라운드 · 카톡 도전장 1:1 · 결과 카드 PNG)
│   ├── idol-producer.html          ← 09 「30일 아이돌 데뷔 프로듀싱」 (연습생 3인 육성 · 랜덤 이벤트 · 엔딩 도감 5종 · 공유 보상)
│   ├── bull-flip.html              ← 10 「불 플립 — 60초 차트 질주 (BULL FLIP)」 (원터치 리듬 · 60초 세션 · 한/영 · Web Audio · itch.io 동시 배포)
│   ├── candle-dodge.html           ← 11 「캔들 닷지 — 60초 캔들 피하기 (CANDLE DODGE)」 (좌우 드래그 회피·수집 · 보호막 · 60초 세션 · 한/영 · Web Audio · itch.io 동시 배포)
│   └── share-reward.js             ← 게임 1~9호 공통 「친구에게 공유하고 부활권/보너스 받기」 모듈 (판당 1회)
└── tools/
    ├── assets/tools.css            ← 미니툴 공용 스타일 (포털과 같은 네온 톤)
    ├── assets/tools.js             ← 미니툴 공용 스크립트 (제휴 카드·쿠팡 슬롯·AdSense·공유·토스트)
    ├── saju-salon.html             ← T4 「2027 정미년 고급 사주 살롱」 (사주팔자·오행·월별 재물운 그래프·타로 3장·1080×1350 카드 저장)
    ├── tax-calculator.html         ← T1 「2026 연말정산 월세 세액공제 계산기」
    ├── lucky-card.html             ← T2 「2027 새해 재물운 · 띠별 운세 · 오늘의 럭키 카드 뽑기」
    ├── party-games.html            ← T3 「연말 모임 · 커플 밸런스 게임 & 랜덤 벌칙 룰렛」
    ├── idol-vote.html              ← T5 「가상 아이돌·스타 16강 이상형 월드컵 & 최애 투표」 (가상 16인·우승 카드 PNG·가상 데모 랭킹)
    └── random-picker.html          ← T6 「초간편 랜덤 추첨기 · 제비뽑기 · 사다리타기」 (슬롯 추첨·중복 제외·결과 PNG·사다리)
```

- 모든 링크는 **상대 경로**(`./games/…`, `../config.js` 등)라서 도메인 루트든 GitHub Pages 하위 폴더(`https://아이디.github.io/저장소이름/`)든 그대로 동작합니다.
- 게임 파일은 100% 자체 완결형(외부 CDN·폰트 요청 0건)이라 오프라인 캐시에도 안전합니다.
- `config.js`의 `adsense.client`·`coupang.link`가 비어 있으면 외부 광고·제휴 스크립트를 전혀 불러오지 않습니다(플레이스홀더만 표시).

---

## 2. GitHub Pages 배포

1. GitHub에 새 저장소(Public, 예: `daily-play-arcade`)를 만든다.
2. 이 폴더의 파일을 저장소 루트에 push 한다 (`main` 브랜치).
3. 저장소 **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main** / **/ (root)** → **Save**
4. 1~2분 뒤 `https://<아이디>.github.io/daily-play-arcade/` 에서 열린다.

> API로 활성화하려면 `POST /repos/{owner}/{repo}/pages`에 `{"source":{"branch":"main","path":"/"}}`를 보낸다. (Pages:write + Administration:write 권한 필요)

### 다른 무료 호스팅
- **Netlify Drop**: <https://app.netlify.com/drop> 에 `arcade_portal` 폴더를 드래그&드롭
- **Cloudflare Pages**: Workers & Pages → Create → Pages → Upload assets

### 로컬에서 미리 보기
```bash
cd arcade_portal
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 접속 (SW/PWA는 localhost에서도 동작)
```

---

## 3. 운영 설정 (`config.js` 한 파일만 수정)

| 항목 | 예시 | 설명 |
|---|---|---|
| `contactEmail` | `"me@example.com"` | 개인정보처리방침(privacy.html)에 공개 표시되는 운영자 이메일 |
| `adsense.client` | `"ca-pub-1234567890123456"` | **AdSense 승인 후** Publisher ID (필수 16자리 숫자) |
| `adsense.topSlot` / `midSlot` / `bottomSlot` | `"1234567890"` | 포털 상단·중간·하단 및 미니툴 하단 배너의 **광고 단위 ID(숫자)** — 선택 |
| `adsense.frequencyHint` | `"60s"` | H5 게임 광고 최소 평균 간격 (`30s`~`120s`) |
| `adsense.interstitial` | `true` | 게임·툴 카드 클릭 시 카탈로그→콘텐츠 전환 전면광고(adBreak) 사용 여부 |
| `adsense.interstitialCooldownSec` | `180` | 전면광고 최소 간격(초) |
| `adsense.test` | `true` → 배포 시 `false` | `data-adbreak-test="on"`으로 가짜 광고 미리 확인 |
| `coupang.link` | `"https://link.coupang.com/a/XXXXXXXX"` | 본인 쿠팡 파트너스 링크 (승인 후 여기만 교체) |
| `coupang.image` / `title` / `subtitle` / `cta` | | 파트너스 배너 이미지 URL·문구 |
| `promo.postype` / `promo.zeta` / `promo.blog` | | 포털·미니툴 결과 화면·하단에 노출되는 제휴 채널 카드 (제목·설명·링크·색상) |
| `counter.enabled` | `true` | 포털 방문자 카운터 표시 여부 (무료 Abacus API — API 키 불필요) |
| `counter.endpoint` / `counter.namespace` / `counter.key` | `https://abacus.jasoncameron.dev` / `sjo924237-cpu.github.io` / `daily-play-arcade` | 누적 방문 카운터 키. 오늘 방문은 `key-YYYYMMDD` 로 자동 집계됩니다. 실패 시 숫자를 지어내지 않고 `–` 로 표시됩니다. |
| `analytics.ga4MeasurementId` | `"G-XXXXXXXXXX"` | (선택) GA4 측정 ID를 넣으면 포털에 GA4 스크립트가 로드됩니다. 비우면 외부 요청 0건 |

### 현재 연결된 채널 (`promo`)
- **포스타입**: <https://www.postype.com/@salary-3min-cut> — 「월급날 3분 컷」 자취·알바·연애 공감 개그툰
- **제타**: <https://zeta-ai.io/ko/plots/e4a1e354-e254-4be3-9008-5c26e99fa592/profile> — 「무서운 팀장님이 사실 내 남자친구다」 윤재하
- **블로그스팟**: <https://daily-life-tips-note.blogspot.com/> — 생활꿀팁 노트
- **쿠팡 파트너스**: 승인 후 `coupang.link`에 본인 링크를 넣으면 포털·모든 미니툴 결과 화면·하단의 자리표시자가 실제 배너로 바뀝니다.

---

## 4. Google AdSense · H5 Games Ads 신청

1. <https://adsense.google.com> → 사이트 추가 → 배포된 주소 입력 (`sjo924237-cpu.github.io/daily-play-arcade`)
2. **소유권 확인**: `ads.txt`의 마지막 줄 주석(`#`)을 지우고 `pub-0000000000000000`을 본인 게시자 ID로 바꿔 재배포 (또는 안내받은 코드 스니펫을 `index.html`의 `</head>` 앞에 추가)
3. `config.js`의 `adsense.client`에 `ca-pub-…` 입력 → 재배포
4. 승인 전에는 광고 코드/자리 노출을 과하게 하지 말고 `client`를 비워 두는 것을 권장

---

## 5. 배포 후 확인 체크리스트
- [ ] 휴대폰에서 주소 열기 → 게임 카드 7개 + 미니툴 카드 3개가 보이고 모두 열리는지
- [ ] 포털 히어로 배지와 푸터의 방문자 카운터(오늘 · 누적)에 실제 숫자가 표시되는지
- [ ] 미니툴 6종: 고급 사주 살롱(사주·오행·2027 재물운 그래프·타로 3장·카드 저장·공유)·계산기 계산·럭키 카드 뽑기(이미지 저장)·밸런스 게임 투표·벌칙 룰렛 돌리기
- [ ] 결과 화면과 하단에 포스타입·제타·블로그스팟 카드와 쿠팡 슬롯이 보이는지
- [ ] Chrome 메뉴 **⋮ → 앱 설치 / 홈 화면에 추가** 후 아이콘으로 실행되는지
- [ ] 비행기 모드에서도 포털·게임·미니툴이 열리는지 (한 번 방문한 뒤에)
- [ ] `config.js`·`ads.txt`·`privacy.html`의 연락처 등 체크리스트 완료
