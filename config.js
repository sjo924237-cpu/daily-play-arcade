/* ============================================================================
   오루 아케이드 · 운영 설정 파일  (배포 전에는 이 파일 하나만 수정하면 됩니다)
   ----------------------------------------------------------------------------
   · 값이 비어 있으면 포털·미니툴은 "광고 자리(플레이스홀더)"만 보여 주고,
     외부 광고 스크립트(AdSense 등)를 전혀 불러오지 않습니다.
   · 실제 값 입력 방법은 README_배포및수익화가이드.md 를 참고하세요.
   ============================================================================ */
window.ARCADE_CONFIG = {
  /* 사이트 기본 정보 ------------------------------------------------------- */
  siteName: "오루 아케이드",
  contactEmail: "sjo924237@gmail.com", // 개인정보처리방침(privacy.html)에 공개 표시할 운영자 이메일

  /* Google AdSense · H5 Games Ads ----------------------------------------- */
  adsense: {
    client: "",                   // 예: "ca-pub-1234567890123456"  (AdSense 승인 후 본인 Publisher ID)
    frequencyHint: "60s",         // 광고 최소 평균 간격("30s" ~ "120s", 기본 60s)
    test: false,                  // true → data-adbreak-test="on" (가짜 광고로 미리 테스트)
    interstitial: true,           // 게임·툴 카드 "바로 플레이/계산해 보기" 클릭 시 전면광고(adBreak) 1회 사용
    interstitialCooldownSec: 180, // 전면광고 최소 간격(초) — 너무 잦은 광고는 정책 위반·이탈 원인
    topSlot: "",                  // (선택) 포털 상단 디스플레이 배너 "광고 단위 ID"(숫자). 예: "1234567890"
    midSlot: "",                  // (선택) 포털 미니툴 아래 디스플레이 배너 광고 단위 ID
    bottomSlot: ""                // (선택) 포털·미니툴 하단 디스플레이 배너 광고 단위 ID
  },

  /* 쿠팡 파트너스 추천 배너 ----------------------------------------------- */
  coupang: {
    link: "",                     // 예: "https://link.coupang.com/a/XXXXXXXX" (본인 파트너스 링크 — 승인 후 여기만 교체)
    image: "",                    // (선택) 쿠팡 파트너스에서 제공하는 배너 이미지 URL. 비우면 텍스트 배너로 표시
    title: "오늘의 추천 특가",
    subtitle: "쿠팡 파트너스 추천 상품 모아보기",
    cta: "구경하기",
    items: {}                     // (선택) 생활 도구 추천템 키별 링크. 예: { bedding: "https://link.coupang.com/a/...", caffeine: "..." }
  },

  /* 오루의 쇼핑·블로그·디지털 상품 채널 (생활 도구 6종 하단 배너) ---------- */
  shop: {
    blog:       { url: "https://daily-life-tips-note.blogspot.com/" },
    smartstore: { url: "https://smartstore.naver.com/senmeta" },
    gumroad:    { url: "https://oruarcade.gumroad.com" }
  },

  /* 방문자 카운터 (Abacus · 무료 · API 키 불필요 · HTTPS/CORS 실측 검증 완료) -- */
  counter: {
    enabled: true,
    endpoint: "https://abacus.jasoncameron.dev", // 2026-12-20 실측: /hit/{ns}/{key} → 200 {"value":N}, Access-Control-Allow-Origin: *
    namespace: "sjo924237-cpu.github.io",       // 우리 사이트 도메인 네임스페이스 (타 사이트와 겹치지 않음)
    key: "daily-play-arcade"                     // 누적 방문 키 (오늘 방문은 key-YYYYMMDD 키로 자동 집계)
  },

  /* Google Analytics 4 (선택) — 측정 ID를 넣으면 GA4 실시간 통계도 함께 수집 -- */
  analytics: {
    ga4MeasurementId: ""   // 예: "G-XXXXXXXXXX" (비워 두면 GA4 스크립트를 불러오지 않음)
  },

  /* 오루의 다른 채널 유입 카드 (포털·미니툴 결과 화면·하단에 노출) -------- */
  promo: {
    postype: {
      badge: "POSTYPE", accent: "#ff4d9d", emoji: "📚", kicker: "포스타입 웹툰",
      title: "월급날 3분 컷",
      desc: "자취 1년 차 이소정의 통장 르포 — 자취·알바·연애 공감 개그툰. 1화 무료 공개",
      cta: "웹툰 보러가기",
      url: "https://www.postype.com/@salary-3min-cut"
    },
    zeta: {
      badge: "ZETA", accent: "#b388ff", emoji: "💜", kicker: "제타 로맨스 캐릭터",
      title: "무서운 팀장님이 사실 내 남자친구다",
      desc: "3년째 몰래 사귀는 남자가, 오늘 우리 팀장으로 부임했다. 윤재하 이야기 이어보기",
      cta: "제타에서 보기",
      url: "https://zeta-ai.io/ko/plots/e4a1e354-e254-4be3-9008-5c26e99fa592/profile"
    },
    blog: {
      badge: "BLOGSPOT", accent: "#8dff5c", emoji: "📝", kicker: "생활꿀팁 노트",
      title: "생활꿀팁 · 리뷰 · 레시피 · 살림",
      desc: "생활꿀팁, 리뷰, 레시피, 살림 정보를 매일 정리하는 블로그",
      cta: "꿀팁 보러가기",
      url: "https://daily-life-tips-note.blogspot.com/"
    }
  }
};
