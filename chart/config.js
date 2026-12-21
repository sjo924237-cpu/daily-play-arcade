/* ============================================================================
   오루 아케이드 · 실시간 코인 차트 & 스캐너 설정 파일 (chart/config.js)
   ----------------------------------------------------------------------------
   · 차트·지표·스캐너·도구는 모두 100% 무료입니다. (유료 잠금/결제 없음)
   · 실시간 데이터 소스와 스캐너 기준값은 이 파일 하나만 수정하면 바로 바뀝니다.
   ============================================================================ */
window.CHART_CONFIG = {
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
