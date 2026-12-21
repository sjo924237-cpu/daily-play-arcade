/* ============================================================================
   오루 아케이드 · 실시간 코인 차트 & 스캐너 설정 파일 (chart/config.js)
   ----------------------------------------------------------------------------
   · Pro 업그레이드 링크/가격/체험 기간은 이 파일 하나만 수정하면 바로 바뀝니다.
   · 다른 파일(chart/index.html, chart/app.js)은 건드리지 않아도 됩니다.
   ============================================================================ */
window.CHART_CONFIG = {
  /* Pro 유료 버전 (Gumroad) -------------------------------------------------- */
  pro: {
    /* ★ Pro 구매 버튼이 이동할 주소 — Gumroad 상품이 바뀌면 여기만 교체하세요 */
    url: "https://oruarcade.gumroad.com/l/coin-chart-pro-pack",
    /* 스토어 전체 보기 링크 (모달 하단 보조 링크) */
    storeUrl: "https://oruarcade.gumroad.com",
    /* 화면에 표시할 가격 라벨 */
    price: "$4.90",
    priceNote: {
      ko: "1회 결제 · 평생 이용",
      en: "One-time payment · lifetime access"
    },
    /* 무료 체험 기간 (일) — 브라우저 localStorage 기준 카운트다운 */
    trialDays: 30
  },

  /* 실시간 데이터 소스 우선순위 ---------------------------------------------- */
  data: {
    /* 1순위 Binance 공개 시세 미러(지역 제한이 없는 data-api / data-stream 도메인) */
    binance: {
      rest: "https://data-api.binance.vision/api/v3",
      ws: "wss://data-stream.binance.vision/ws"
    },
    /* Binance가 막힌 지역/네트워크에서는 Bitget 공개 API로 자동 전환 */
    bitget: {
      rest: "https://api.bitget.com/api/v2/spot/market",
      ws: "wss://ws.bitget.com/v2/ws/public"
    }
  },

  /* 스캐너 설정 -------------------------------------------------------------- */
  scanner: {
    /* 스캐너가 RSI/ADX/박스권을 계산할 상위 거래대금 종목 수 */
    universeSize: 40,
    /* 지표(RSI·ADX) 자동 재계산 주기 (초) */
    refreshSec: 120,
    /* RSI 과매수/과매도 기준 */
    rsiOverbought: 70,
    rsiOversold: 30,
    /* 박스권: 최근 24봉 고가-저가 범위가 이 % 이하이고 ADX가 기준 미만일 때 */
    boxRangePct: 5,
    boxAdxMax: 20
  }
};
