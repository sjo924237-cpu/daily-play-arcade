/* ============================================================================
   오루 아케이드 · 실시간 코인 차트 & 스캐너 (chart/app.js)
   ----------------------------------------------------------------------------
   · 데이터: Binance 공개 시세 미러(data-api / data-stream) 1순위,
            연결 불가 시 Bitget 공개 API(wss://ws.bitget.com) 자동 전환
   · 차트 : TradingView Lightweight Charts v4.2.3 (CDN)
   · 지표 : EMA(20/50/200), 볼린저밴드(20,2), MACD(12,26,9), RSI(14), 거래량,
            자동 지지·저항선(Pivot S/R), 매수·매도 체결 압력, ADX(14), 24봉 박스권
   · 도구 : 십자선·가로선 긋기·전체 지우기·자동 스케일·스크린샷(PNG)·전체화면·2분할 비교 차트
   · 언어 : 한국어(KO) / English(EN) · 100% 무료 (유료 잠금 없음)
   ============================================================================ */
(function () {
  'use strict';

  /* ──────────────────────────────────────────────────────────────────────────
     0. 설정
     ────────────────────────────────────────────────────────────────────────── */
  var DEFAULTS = {
    data: {
      binance: { rest: 'https://data-api.binance.vision/api/v3', ws: 'wss://data-stream.binance.vision/ws' },
      bitget: { rest: 'https://api.bitget.com/api/v2/spot/market', ws: 'wss://ws.bitget.com/v2/ws/public' }
    },
    scanner: {
      universeSize: 40, refreshSec: 120, rsiOverbought: 70, rsiOversold: 30,
      boxRangePct: 5, boxAdxMax: 20
    }
  };

  function mergeCfg(base, over) {
    var out = {};
    Object.keys(base).forEach(function (k) {
      if (over && typeof over[k] === 'object' && over[k] !== null && !Array.isArray(over[k]) && typeof base[k] === 'object') {
        out[k] = mergeCfg(base[k], over[k]);
      } else {
        out[k] = (over && over[k] !== undefined) ? over[k] : base[k];
      }
    });
    if (over) Object.keys(over).forEach(function (k) { if (out[k] === undefined) out[k] = over[k]; });
    return out;
  }
  var CFG = mergeCfg(DEFAULTS, window.CHART_CONFIG || {});
  var TG_URL = 'https://t.me/oru_live_news_2612';
  var NEWS_URL = '../news/';

  /* ──────────────────────────────────────────────────────────────────────────
     1. 다국어 사전 (KO / EN)
     ────────────────────────────────────────────────────────────────────────── */
  var I18N = {
    ko: {
      docTitle: '실시간 코인 차트 · 볼린저밴드·MACD·지지저항·스캐너 (100% 무료) | 오루 아케이드',
      metaDesc: '비트코인·이더리움·솔라나 등 주요 코인의 실시간 캔들 차트와 EMA(20/50/200), 볼린저밴드(20,2), MACD(12,26,9), RSI(14), 자동 지지·저항선, 매수·매도 체결 압력, 2분할 비교 차트, 급등락·과매수·과매도·박스권(ADX) 스캐너를 100% 무료로 제공하는 한/영 코인 차트 웹앱. 서버 없이 Binance·Bitget 공개 시세로 실시간 업데이트.',
      skip: '차트로 건너뛰기', backAria: '도구 모음으로 이동', brandSub: 'COIN CHART · 실시간',
      symBtnAria: '종목 검색 열기', statHigh: '24h 고가', statLow: '24h 저가', statVol: '24h 거래대금',
      langAria: '언어 선택',
      tgTopAria: '텔레그램 무료 실시간 속보방 입장', tgTopBtn: '텔레그램 무료입장',
      newsTopAria: '24시간 코인·주식 뉴스 허브', newsTopBtn: '뉴스 허브',
      sourceConnecting: '연결 중…', sourceBinanceLive: 'Binance 실시간', sourceBinancePoll: 'Binance 폴링',
      sourceBitgetLive: 'Bitget 실시간', sourceBitgetPoll: 'Bitget 폴링', sourceReconnecting: '재연결 중…', sourceOffline: '연결 끊김',
      symDlgTitle: '종목 검색', searchPh: '코인 이름 또는 심볼 검색 (예: BTC, 이더리움, SOL)', quickPicks: '인기',
      listLoading: '종목 불러오는 중…', listEmpty: '검색 결과가 없어요', closeAria: '닫기',
      tfAria: '타임프레임', indAria: '보조지표',
      indBbTitle: '볼린저밴드 (20, 2)', indMacdTitle: 'MACD (12, 26, 9)', indSrTitle: '자동 지지·저항선 (Pivot S/R)',
      vtAria: '차트 도구', vtCross: '십자선 표시/숨김', vtHline: '가로 지지선 긋기', vtClear: '그린 선 모두 지우기',
      vtAuto: '자동 스케일 (A)', vtShot: '스크린샷 저장 (PNG)', vtFull: '전체화면',
      drawHint: '차트를 클릭해 가로선을 긋습니다 · Esc로 종료',
      flowAria: '최근 24봉 매수·매도 체결 압력', flowLabel: '체결 압력', flowBuy: '매수', flowSell: '매도',
      splitBtn: '2분할', splitAria: '2분할 비교 차트 (PC)', cmpTag: '비교', swapBtn: '교체', swapAria: '메인 종목과 비교 종목 바꾸기',
      loadingChart: '차트 불러오는 중…', chartError: '차트 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.', retry: '다시 시도',
      aiTitle: '무료 AI 보조 브리핑', aiNote: '기술적 지표 요약 · 투자 조언 아님', aiAnalyzing: '지표 계산 중…',
      freeCtaTitle: '📢 무료 실시간 급등·과매수 알림 받기', freePill: '100% 무료',
      freeCtaDesc: '이 종목의 급등·과매수·박스권 돌파를 놓치지 않도록, 텔레그램 속보방과 24시간 뉴스 허브에서 실시간으로 확인하세요.',
      freeCtaTg: '텔레그램 무료 입장 (@oru_live_news_2612)', freeCtaNews: '24시간 코인·주식 뉴스 허브',
      scTitle: '실시간 스캐너', scRefreshAria: '스캐너 지표 새로고침',
      scCtaTitle: '급등·과매수 실시간 알림 무료로 받기', scCtaDesc: '텔레그램 속보방 · 24시간 무료', scCtaBtn: '입장 →',
      scFreeTg: '텔레그램 무료 속보방', scFreeNews: '뉴스 허브',
      tabGainers: '급등', tabLosers: '급락', tabOverbought: '과매수', tabOversold: '과매도', tabBox: '박스권', tabAll: '전체',
      scMetaLoading: '시장 데이터 불러오는 중…', scMetaComputing: '상위 {n}종목 지표 계산 중… {done}/{n}', scMetaReady: '거래대금 상위 {n}종목 기준',
      scEmptyOverbought: '지금은 과매수(RSI {ob} 이상) 종목이 없어요',
      scEmptyOversold: '지금은 과매도(RSI {os} 이하) 종목이 없어요',
      scEmptyBox: '지금은 박스권(ADX {adx} 미만 · 24봉 범위 {pct}% 이하) 종목이 없어요',
      scEmptyDefault: '표시할 종목이 없어요. 잠시 후 다시 확인해 주세요.',
      scUpdated: '지표 {time} 갱신', scFootNote: '1시간봉 기준 RSI(14) · ADX(14) · 24봉 박스 범위',
      footerDisclaimer: '실시간 시세는 Binance·Bitget 공개 API 기준이며 지연·오류가 있을 수 있습니다. 본 서비스는 투자 자문·권유가 아니며, 투자 판단과 책임은 이용자 본인에게 있습니다.',
      footerCopy: '© 2026 오루 아케이드 · 무료 실시간 코인 차트', footerArcade: '아케이드 홈', footerHome: '도구 모음', footerPrivacy: '개인정보처리방침', footerNews: '뉴스 허브',
      tgKicker: '[무료입장] · 24H LIVE',
      tgTitle: '24시간 코인·미국주식 실시간 속보 & AI 자동매매 세팅 공유방',
      tgDesc: '— 놓치면 손해 보는 핵심 시황을 가장 먼저 받으세요',
      tgBtn: '무료입장 →',
      toastSwitchedBitget: 'Binance 연결이 어려워 Bitget 실시간 데이터로 자동 전환했어요.',
      toastSwitchedBinance: 'Bitget 연결이 어려워 Binance 실시간 데이터로 자동 전환했어요.',
      toastLoadFailed: '데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      toastShotSaved: '차트 스크린샷을 PNG 파일로 저장했어요.',
      toastShotFail: '스크린샷을 저장하지 못했어요.',
      toastFullFail: '이 브라우저에서는 전체화면을 열 수 없어요.',
      toastSrCleared: '그린 가로선을 모두 지웠어요.',
      toastSecondFail: '비교 종목 차트를 불러오지 못했어요.',
      bTrend: '추세', bRsi: 'RSI', bAdx: 'ADX', bBox: '박스권', bVol: '거래량',
      vTrendStrongBull: '강한 상승 추세', vTrendBull: '상승 우위', vTrendMixed: '혼조', vTrendBear: '하락 우위', vTrendStrongBear: '강한 하락 추세',
      vRsiOverbought: '과매수', vRsiOversold: '과매도', vRsiBull: '매수 우위', vRsiBear: '매도 우위', vRsiNeutral: '중립',
      vAdxStrong: '추세 강함', vAdxForming: '추세 형성', vAdxWeak: '약한 추세',
      vBoxIn: '박스권', vBoxInBadge: '박스권 · 범위 {v}%', vBoxBreakUp: '상단 돌파', vBoxBreakDown: '하단 이탈', vBoxTrend: '추세 진행',
      vVol: '평균 ×{v}',
      summaryTpl: '{sym} {tf} 기준: {trend}, RSI {rsi}({rsiState}), ADX {adx}({adxState}). 최근 24봉 범위 {range}%로 {boxState}, 거래량은 20봉 평균의 {vol}배입니다.'
    },
    en: {
      docTitle: 'Live Crypto Chart · Bollinger Bands, MACD, S/R & Scanner (100% Free) | Oru Arcade',
      metaDesc: 'Free real-time candlestick charts for Bitcoin, Ethereum, Solana and more with EMA(20/50/200), Bollinger Bands(20,2), MACD(12,26,9), RSI(14), auto support/resistance, live buy/sell pressure, a 2-chart split view and a gainers/losers, overbought/oversold and ADX range scanner. Live data straight from public Binance and Bitget APIs — no signup.',
      skip: 'Skip to chart', backAria: 'Go to tools', brandSub: 'COIN CHART · LIVE',
      symBtnAria: 'Open symbol search', statHigh: '24h High', statLow: '24h Low', statVol: '24h Volume',
      langAria: 'Select language',
      tgTopAria: 'Join the free 24/7 Telegram breaking-news room', tgTopBtn: 'Telegram free',
      newsTopAria: '24/7 crypto & stock news hub', newsTopBtn: 'News hub',
      sourceConnecting: 'Connecting…', sourceBinanceLive: 'Binance live', sourceBinancePoll: 'Binance polling',
      sourceBitgetLive: 'Bitget live', sourceBitgetPoll: 'Bitget polling', sourceReconnecting: 'Reconnecting…', sourceOffline: 'Disconnected',
      symDlgTitle: 'Search symbols', searchPh: 'Search coin name or symbol (e.g. BTC, Ethereum, SOL)', quickPicks: 'Popular',
      listLoading: 'Loading markets…', listEmpty: 'No matching symbols', closeAria: 'Close',
      tfAria: 'Timeframe', indAria: 'Indicators',
      indBbTitle: 'Bollinger Bands (20, 2)', indMacdTitle: 'MACD (12, 26, 9)', indSrTitle: 'Auto support & resistance (Pivot S/R)',
      vtAria: 'Chart tools', vtCross: 'Toggle crosshair', vtHline: 'Draw horizontal line', vtClear: 'Clear all drawings',
      vtAuto: 'Auto scale (A)', vtShot: 'Save screenshot (PNG)', vtFull: 'Fullscreen',
      drawHint: 'Click the chart to place a horizontal line · Esc to exit',
      flowAria: 'Buy/sell pressure over the last 24 candles', flowLabel: 'Order flow', flowBuy: 'Buy', flowSell: 'Sell',
      splitBtn: 'Split', splitAria: '2-chart split compare view (desktop)', cmpTag: 'VS', swapBtn: 'Swap', swapAria: 'Swap main and comparison symbol',
      loadingChart: 'Loading chart…', chartError: "Couldn't load chart data. Please try again in a moment.", retry: 'Retry',
      aiTitle: 'Free AI Assist Briefing', aiNote: 'Technical summary only · Not financial advice', aiAnalyzing: 'Calculating indicators…',
      freeCtaTitle: '📢 Get free real-time breakout & overbought alerts', freePill: '100% FREE',
      freeCtaDesc: 'Never miss a breakout, overbought print or range break on this coin — follow it live on the Telegram news room and the 24/7 news hub.',
      freeCtaTg: 'Join Telegram free (@oru_live_news_2612)', freeCtaNews: '24/7 crypto & stock news hub',
      scTitle: 'Live Scanner', scRefreshAria: 'Refresh scanner indicators',
      scCtaTitle: 'Get pump & overbought alerts for free', scCtaDesc: 'Telegram news room · free 24/7', scCtaBtn: 'Join →',
      scFreeTg: 'Telegram free room', scFreeNews: 'News hub',
      tabGainers: 'Gainers', tabLosers: 'Losers', tabOverbought: 'Overbought', tabOversold: 'Oversold', tabBox: 'Range', tabAll: 'All',
      scMetaLoading: 'Loading market data…', scMetaComputing: 'Computing indicators for top {n} coins… {done}/{n}', scMetaReady: 'Top {n} coins by 24h volume',
      scEmptyOverbought: 'No overbought coins (RSI ≥ {ob}) right now',
      scEmptyOversold: 'No oversold coins (RSI ≤ {os}) right now',
      scEmptyBox: 'No range-bound coins (ADX < {adx}, 24-bar range ≤ {pct}%) right now',
      scEmptyDefault: 'Nothing to show yet. Please check again shortly.',
      scUpdated: 'Indicators updated {time}', scFootNote: 'RSI(14) · ADX(14) · 24-bar box range on the 1h timeframe',
      footerDisclaimer: 'Live prices come from public Binance and Bitget APIs and may be delayed or contain errors. This service is not investment advice or a solicitation; every trading decision and its outcome are your own responsibility.',
      footerCopy: '© 2026 Oru Arcade · Free live crypto chart', footerArcade: 'Arcade Home', footerHome: 'All Tools', footerPrivacy: 'Privacy Policy', footerNews: 'News Hub',
      tgKicker: '[FREE ACCESS] · 24H LIVE',
      tgTitle: '24/7 Crypto & US Stock Breaking News + AI Auto-Trading Setup Room',
      tgDesc: '— Get market-moving headlines first — before you miss the move.',
      tgBtn: 'Join Free →',
      toastSwitchedBitget: 'Binance is unreachable — switched automatically to live Bitget data.',
      toastSwitchedBinance: 'Bitget is unreachable — switched automatically to live Binance data.',
      toastLoadFailed: "Couldn't load data. Please try again shortly.",
      toastShotSaved: 'Chart screenshot saved as a PNG file.',
      toastShotFail: "Couldn't save the screenshot.",
      toastFullFail: "Fullscreen isn't available in this browser.",
      toastSrCleared: 'All drawn horizontal lines were cleared.',
      toastSecondFail: "Couldn't load the comparison chart.",
      bTrend: 'Trend', bRsi: 'RSI', bAdx: 'ADX', bBox: 'Range', bVol: 'Volume',
      vTrendStrongBull: 'Strong uptrend', vTrendBull: 'Bullish bias', vTrendMixed: 'Mixed', vTrendBear: 'Bearish bias', vTrendStrongBear: 'Strong downtrend',
      vRsiOverbought: 'Overbought', vRsiOversold: 'Oversold', vRsiBull: 'Bullish', vRsiBear: 'Bearish', vRsiNeutral: 'Neutral',
      vAdxStrong: 'Strong trend', vAdxForming: 'Trend forming', vAdxWeak: 'Weak trend',
      vBoxIn: 'Sideways range', vBoxInBadge: 'Sideways · {v}% wide', vBoxBreakUp: 'Breakout up', vBoxBreakDown: 'Breakdown', vBoxTrend: 'Trending',
      vVol: '{v}× avg',
      summaryTpl: '{sym} on the {tf} chart: {trend}, RSI {rsi} ({rsiState}), ADX {adx} ({adxState}). The last 24 bars span {range}% ({boxState}), and volume is {vol}× the 20-bar average.'
    }
  };

  function t(key, vars) {
    var lang = state.lang || 'ko';
    var dict = I18N[lang] || I18N.ko;
    var s = dict[key];
    if (s === undefined) s = I18N.ko[key];
    if (s === undefined) return key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    }
    return s;
  }

  /* ──────────────────────────────────────────────────────────────────────────
     2. 코인 이름 · 심볼 표시
     ────────────────────────────────────────────────────────────────────────── */
  var KO_NAMES = {
    BTC: '비트코인', ETH: '이더리움', SOL: '솔라나', XRP: '리플', DOGE: '도지코인', BNB: 'BNB', ADA: '카르다노', TRX: '트론',
    AVAX: '아발란체', LINK: '체인링크', DOT: '폴카닷', TON: '톤코인', SUI: '수이', LTC: '라이트코인', BCH: '비트코인캐시',
    SHIB: '시바이누', NEAR: '니어프로토콜', APT: '앱토스', UNI: '유니스왑', ARB: '아비트럼', OP: '옵티미즘', PEPE: '페페',
    AAVE: '아베', FIL: '파일코인', ETC: '이더리움클래식', ATOM: '코스모스', XLM: '스텔라루멘', HBAR: '헤데라', ICP: '인터넷컴퓨터',
    INJ: '인젝티브', WIF: '도지위프햇', BONK: '봉크', ENA: '에테나', ZEC: '지캐시', STRK: '스타크넷', HYPE: '하이퍼리퀴드',
    TRUMP: '오피셜트럼프', WLD: '월드코인', STX: '스택스', IMX: '이뮤터블엑스', TIA: '셀레스티아', SEI: '세이', FET: '페치AI',
    RENDER: '렌더', JUP: '주피터', ONDO: '온도파이낸스', TAO: '비트텐서', ALGO: '알고랜드', VET: '비체인', SAND: '샌드박스',
    MANA: '디센트럴랜드', AXS: '액시인피니티', THETA: '쎄타네트워크', EOS: '이오스', XTZ: '테조스', FLOW: '플로우', CHZ: '칠리즈',
    CRV: '커브DAO', MKR: '메이커', SNX: '신세틱스', LDO: '리도DAO', QNT: '퀀트', GRT: '더그래프', RUNE: '토르체인', KAS: '카스파',
    AR: '아르위브', FTM: '팬텀', GALA: '갈라', EGLD: '멀티버스X', RAY: '레이디움', PYTH: '피스네트워크', JASMY: '자스미코인',
    LUNC: '테라클래식', LUNA: '테라', CRO: '크로노스', WOO: '우네트워크', KAVA: '카바', ENS: '이더리움네임서비스', LPT: '라이브피어',
    MASK: '마스크네트워크', BLUR: '블러', DYDX: 'dYdX', GMX: 'GMX', PENDLE: '펜들', JTO: '지토', W: '웜홀', ZK: 'zkSync',
    EIGEN: '아이겐레이어', MOVE: '무브먼트', ME: '매직에덴', PNUT: '피넛다람쥐', GOAT: '고트', AI16Z: 'ai16z', VIRTUAL: '버추얼',
    FARTCOIN: '파트코인', POPCAT: '팝캣', BERA: '베라체인', LAYER: '솔레이어', KAITO: '카이토', IP: '스토리', TST: '테스트',
    PLUME: '플룸', PARTI: '파티클', EPIC: '에픽체인', AERGO: '에어고', SIGN: '사인', BABY: '베이비', KERNEL: '커널',
    INIT: '이니트', WCT: '월렛커넥트', HYPER: '하이퍼레인', SXT: '스페이스앤타임', PUMP: '펌프펀', ERA: '칼데라', C: '체인베이스',
    PROVE: '프루브', TREE: '트리하우스', TOWNS: '타운스', LINEA: '리네아', XDC: '엑스디씨', NEO: '네오', IOTA: '아이오타',
    QI: '베네치', ONE: '하모니', ZIL: '질리카', BAT: '베이직어텐션토큰', ZRX: '제로엑스', ANKR: '앵커', COMP: '컴파운드',
    YFI: '연파이낸스', SUSHI: '스시스왑', CAKE: '팬케이크스왑', ARKM: '아크햄', CFX: '컨플럭스', MINA: '미나', ROSE: '오아시스',
    KSM: '쿠사마', GLMR: '문빔', ASTR: '아스타', WAVES: '웨이브', '1INCH': '1인치', OCEAN: '오션', MTL: '메탈', NMR: '누멘',
    STORJ: '스토리지', SKL: '스컬', AUDIO: '오디우스', CELO: '셀로', BAND: '밴드', OGN: '오리진', COTI: '코티', HFT: '해시플로우',
    ID: '스페이스ID', HOOK: '훅', GLM: '골렘', HIGH: '하이스트리트', MAGIC: '매직', PROS: '프로스', PHB: '피닉스', AGLD: '어드벤처골드',
    PIXEL: '픽셀', PORTAL: '포털', ACE: '퓨전리스트', NFP: 'NFPrompt', XAI: 'Xai', AI: '사이비', MANTA: '만타', ALT: '알트레이어',
    DYM: '디멘션', OM: '만트라', RSR: '리저브라이트', TVK: '더바이더스', ARK: '아크', ACM: 'AC밀란', BAR: 'FC바르셀로나',
    JUV: '유벤투스', PSG: 'PSG', CITY: '맨시티', ATM: '아틀레티코', ASR: 'AS로마', OG: 'OG에스포츠', GAL: '갈라xe'
  };
  var EN_NAMES = {
    BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', DOGE: 'Dogecoin', BNB: 'BNB', ADA: 'Cardano', TRX: 'TRON',
    AVAX: 'Avalanche', LINK: 'Chainlink', DOT: 'Polkadot', TON: 'Toncoin', SUI: 'Sui', LTC: 'Litecoin', BCH: 'Bitcoin Cash',
    SHIB: 'Shiba Inu', NEAR: 'NEAR Protocol', APT: 'Aptos', UNI: 'Uniswap', ARB: 'Arbitrum', OP: 'Optimism', PEPE: 'Pepe',
    AAVE: 'Aave', FIL: 'Filecoin', ETC: 'Ethereum Classic', ATOM: 'Cosmos', XLM: 'Stellar', HBAR: 'Hedera', ICP: 'Internet Computer',
    INJ: 'Injective', WIF: 'dogwifhat', BONK: 'Bonk', ENA: 'Ethena', ZEC: 'Zcash', STRK: 'Starknet', HYPE: 'Hyperliquid',
    TRUMP: 'Official Trump', WLD: 'Worldcoin', STX: 'Stacks', IMX: 'Immutable', TIA: 'Celestia', SEI: 'Sei', FET: 'Fetch.ai',
    RENDER: 'Render', JUP: 'Jupiter', ONDO: 'Ondo', TAO: 'Bittensor', ALGO: 'Algorand', VET: 'VeChain', SAND: 'The Sandbox',
    MANA: 'Decentraland', AXS: 'Axie Infinity', THETA: 'Theta Network', EOS: 'EOS', XTZ: 'Tezos', FLOW: 'Flow', CHZ: 'Chiliz',
    CRV: 'Curve DAO', MKR: 'Maker', SNX: 'Synthetix', LDO: 'Lido DAO', QNT: 'Quant', GRT: 'The Graph', RUNE: 'THORChain',
    KAS: 'Kaspa', AR: 'Arweave', FTM: 'Fantom', GALA: 'Gala', EGLD: 'MultiversX', RAY: 'Raydium', PYTH: 'Pyth Network',
    JASMY: 'JasmyCoin', LUNC: 'Terra Classic', LUNA: 'Terra', CRO: 'Cronos', WOO: 'WOO Network', KAVA: 'Kava',
    ENS: 'Ethereum Name Service', LPT: 'Livepeer', MASK: 'Mask Network', BLUR: 'Blur', DYDX: 'dYdX', PENDLE: 'Pendle',
    JTO: 'Jito', W: 'Wormhole', ZK: 'ZKsync', EIGEN: 'EigenLayer', MOVE: 'Movement', ME: 'Magic Eden', PNUT: 'Peanut the Squirrel',
    GOAT: 'Goatseus Maximus', VIRTUAL: 'Virtuals Protocol', FARTCOIN: 'Fartcoin', POPCAT: 'Popcat', BERA: 'Berachain',
    LAYER: 'Solayer', KAITO: 'Kaito', IP: 'Story', TST: 'Test', PLUME: 'Plume', PARTI: 'Particle Network', EPIC: 'Epic Chain',
    AERGO: 'Aergo', SIGN: 'Sign', BABY: 'Babylon', KERNEL: 'KernelDAO', INIT: 'Initia', WCT: 'WalletConnect', HYPER: 'Hyperlane',
    SXT: 'Space and Time', PUMP: 'Pump.fun', ERA: 'Caldera', C: 'Chainbase', PROVE: 'Succinct', TREE: 'Treehouse', TOWNS: 'Towns',
    LINEA: 'Linea', XDC: 'XDC Network', NEO: 'Neo', IOTA: 'IOTA', ONE: 'Harmony', ZIL: 'Zilliqa', BAT: 'Basic Attention',
    ZRX: '0x', ANKR: 'Ankr', COMP: 'Compound', YFI: 'yearn.finance', SUSHI: 'SushiSwap', CAKE: 'PancakeSwap', ARKM: 'Arkham',
    CFX: 'Conflux', MINA: 'Mina', ROSE: 'Oasis', KSM: 'Kusama', GLMR: 'Moonbeam', ASTR: 'Astar', '1INCH': '1inch', OCEAN: 'Ocean Protocol',
    STORJ: 'Storj', SKL: 'SKALE', AUDIO: 'Audius', CELO: 'Celo', BAND: 'Band Protocol', OGN: 'Origin Protocol', COTI: 'COTI',
    HFT: 'Hashflow', ID: 'SPACE ID', HOOK: 'Hooked Protocol', GLM: 'Golem', MAGIC: 'Magic', PIXEL: 'Pixels', PORTAL: 'Portal',
    ACE: 'Fusionist', NFP: 'NFPrompt', XAI: 'Xai', MANTA: 'Manta Network', ALT: 'AltLayer', DYM: 'Dymension', OM: 'MANTRA',
    RSR: 'Reserve Rights', ARK: 'Ark', OG: 'OG Fan Token'
  };
  /* 스테이블코인·법정화폐·레버리지 토큰은 스캐너/검색에서 제외 */
  var EXCLUDED = {
    U: 1, USDC: 1, FDUSD: 1, TUSD: 1, BUSD: 1, USDP: 1, DAI: 1, USD1: 1, USDE: 1, USDS: 1, XUSD: 1, BFUSD: 1, AEUR: 1, EURI: 1,
    EUR: 1, GBP: 1, AUD: 1, TRY: 1, BRL: 1, ARS: 1, JPY: 1, PLN: 1, RON: 1, ZAR: 1, UAH: 1, NGN: 1, VAI: 1, IDRT: 1, BIDR: 1,
    PAX: 1, GUSD: 1, USDD: 1, LUSD: 1, SUSD: 1, EURC: 1, USDJ: 1, USDY: 1, USDTB: 1, RLUSD: 1, PYUSD: 1, USTC: 1, UST: 1,
    BKRW: 1, BVND: 1, RUB: 1, USDP: 1, XAUT: 1, PAXG: 1, WBTC: 1, WETH: 1, WBETH: 1, STETH: 1, WBNB: 1, WSOL: 1,
    BTCUP: 1, BTCDOWN: 1, ETHUP: 1, ETHDOWN: 1, BCHUP: 1, BCHDOWN: 1, EOSUP: 1, EOSDOWN: 1, ETCUP: 1, ETCDOWN: 1,
    LINKUP: 1, LINKDOWN: 1, TRXUP: 1, TRXDOWN: 1, XRPUP: 1, XRPDOWN: 1, DOTUP: 1, DOTDOWN: 1, ADAUP: 1, ADADOWN: 1,
    BNBUP: 1, BNBDOWN: 1, LTCUP: 1, LTCDOWN: 1, XLMUP: 1, XLMDOWN: 1, SXPUP: 1, SXPDOWN: 1
  };
  var QUICK = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT'];
  var TFS = ['1m', '5m', '15m', '1h', '4h', '1d'];
  var AVATAR_GRADIENTS = [
    'linear-gradient(135deg,#f7931a,#ffb838)', 'linear-gradient(135deg,#627eea,#8a9bff)', 'linear-gradient(135deg,#9945ff,#14f195)',
    'linear-gradient(135deg,#00aae6,#35e0ff)', 'linear-gradient(135deg,#c2a633,#f5c542)', 'linear-gradient(135deg,#ff4d9d,#b388ff)',
    'linear-gradient(135deg,#26a69a,#8dff5c)', 'linear-gradient(135deg,#ef5350,#ff9f43)'
  ];

  /* ──────────────────────────────────────────────────────────────────────────
     3. 상태
     ────────────────────────────────────────────────────────────────────────── */
  var state = {
    lang: 'ko',
    provider: null,
    switching: false,
    sourceStatus: 'loading',
    symbol: 'BTCUSDT',
    tf: '15m',
    precision: 2,
    chart: null, rsiChart: null, macdChart: null,
    candleSeries: null, volSeries: null, ema20Series: null, ema50Series: null, ema200Series: null, rsiSeries: null,
    bbUpperSeries: null, bbMidSeries: null, bbLowerSeries: null, bbPrimitive: null,
    macdLineSeries: null, macdSignalSeries: null, macdHistSeries: null,
    candles: [],
    candleByTime: new Map(),
    rsiByTime: new Map(),
    analysis: null,
    tickers: new Map(),
    allUsdt: [],
    universe: [],
    lastUniverseBuild: 0,
    tickersDirty: false,
    selectedTab: 'gainers',
    scanner: { data: new Map(), progress: 0, total: 0, running: false, updatedAt: null, counts: {} },
    indicators: { ema20: true, ema50: true, ema200: true, vol: true, rsi: true, bb: true, macd: false, sr: true },
    streams: { market: null, kline: null },
    chartSeq: 0,
    lastPrice: null,
    prevRowPx: new Map(),
    symModalOpen: false,
    indicatorTimer: null,
    toastTimer: null,
    reconnectTimer: null,
    bootDone: false,
    /* 도구 · 드로잉 · 2분할 */
    crosshair: true,
    autoScale: true,
    drawMode: false,
    manualLines: [],
    srLines: [],
    srUpdatedAt: 0,
    flow: null,
    /* 2분할 비교 차트 */
    split: false,
    chart2: null,
    candle2Series: null, vol2Series: null, ema20_2: null, ema50_2: null, ema200_2: null,
    secondSymbol: 'ETHUSDT',
    secondCandles: [],
    analysis2: null,
    secondPrecision: 2,
    secondSeq: 0,
    secondUpdatedAt: 0
  };

  /* ──────────────────────────────────────────────────────────────────────────
     4. DOM 도우미 · 포맷 · 계산
     ────────────────────────────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function baseOf(sym) { return sym.slice(0, -4); }
  function pairOf(sym) { return baseOf(sym) + '/USDT'; }
  function nameOf(base) {
    if (state.lang === 'ko') return KO_NAMES[base] || EN_NAMES[base] || base;
    return EN_NAMES[base] || base;
  }
  function glyphOf(base) {
    if (base === 'BTC') return '₿';
    if (base === 'ETH') return 'Ξ';
    if (base === 'SOL') return '◎';
    if (base === 'XRP') return '✕';
    if (base === 'DOGE') return 'Ð';
    return base.charAt(0);
  }
  function gradientFor(base) {
    var h = 0;
    for (var i = 0; i < base.length; i++) h = (h * 31 + base.charCodeAt(i)) >>> 0;
    return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
  }
  function decimalsFor(p) {
    if (p >= 100) return 2;
    if (p >= 1) return 4;
    if (p >= 0.1) return 4;
    if (p >= 0.01) return 5;
    if (p >= 0.001) return 6;
    if (p >= 0.0001) return 7;
    return 8;
  }
  function fmtPrice(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var dec = (d === undefined || d === null) ? state.precision : d;
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function fmtPct(v, signed) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var s = Math.abs(v).toFixed(2) + '%';
    if (v > 0 && signed !== false) return '+' + s;
    if (v < 0) return '-' + s;
    return s;
  }
  function fmtVol(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return v.toFixed(0);
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  /* ── 지표 수학 ─────────────────────────────────────────────────────────── */
  function emaSeries(values, period) {
    var n = values.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = null;
    if (n < period) return out;
    var sum = 0;
    for (var j = 0; j < period; j++) sum += values[j];
    var prev = sum / period;
    out[period - 1] = prev;
    var k = 2 / (period + 1);
    for (var m = period; m < n; m++) {
      prev = values[m] * k + prev * (1 - k);
      out[m] = prev;
    }
    return out;
  }
  function rsiSeries(closes, period) {
    period = period || 14;
    var n = closes.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = null;
    if (n <= period) return out;
    var gain = 0, loss = 0;
    for (var j = 1; j <= period; j++) {
      var d = closes[j] - closes[j - 1];
      if (d >= 0) gain += d; else loss -= d;
    }
    var ag = gain / period, al = loss / period;
    out[period] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    for (var m = period + 1; m < n; m++) {
      var dd = closes[m] - closes[m - 1];
      ag = (ag * (period - 1) + (dd > 0 ? dd : 0)) / period;
      al = (al * (period - 1) + (dd < 0 ? -dd : 0)) / period;
      out[m] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    }
    return out;
  }
  function adxAndAtr(candles, period) {
    period = period || 14;
    var res = { adx: null, atr: null };
    var n = candles.length;
    if (n < period * 2 + 2) return res;
    var trs = [], pdms = [], mdms = [];
    for (var i = 1; i < n; i++) {
      var c = candles[i], p = candles[i - 1];
      var tr = Math.max(c.high - c.low, Math.abs(c.high - p.close), Math.abs(c.low - p.close));
      var up = c.high - p.high, dn = p.low - c.low;
      trs.push(tr);
      pdms.push(up > dn && up > 0 ? up : 0);
      mdms.push(dn > up && dn > 0 ? dn : 0);
    }
    var atrS = 0, pS = 0, mS = 0;
    for (var j = 0; j < period; j++) { atrS += trs[j]; pS += pdms[j]; mS += mdms[j]; }
    function dxCalc(a, p, m) {
      if (!a) return 0;
      var pdi = 100 * p / a, mdi = 100 * m / a;
      var sum = pdi + mdi;
      return sum === 0 ? 0 : 100 * Math.abs(pdi - mdi) / sum;
    }
    var dxs = [dxCalc(atrS, pS, mS)];
    for (var k = period; k < trs.length; k++) {
      atrS = atrS - atrS / period + trs[k];
      pS = pS - pS / period + pdms[k];
      mS = mS - mS / period + mdms[k];
      dxs.push(dxCalc(atrS, pS, mS));
    }
    res.atr = atrS / period;
    if (dxs.length >= period) {
      var adx = 0;
      for (var a = 0; a < period; a++) adx += dxs[a];
      adx /= period;
      for (var b = period; b < dxs.length; b++) adx = (adx * (period - 1) + dxs[b]) / period;
      res.adx = adx;
    }
    return res;
  }
  function lastNonNull(arr) {
    for (var i = arr.length - 1; i >= 0; i--) if (arr[i] !== null && arr[i] !== undefined) return arr[i];
    return null;
  }
  function trendFromCloses(closes) {
    var n = closes.length;
    if (n < 55) return 'flat';
    var e20 = emaSeries(closes, 20), e50 = emaSeries(closes, 50);
    var c = closes[n - 1], a = e20[n - 1], b = e50[n - 1];
    if (a == null || b == null) return 'flat';
    if (c > a && a > b) return 'up';
    if (c < a && a < b) return 'down';
    return 'flat';
  }

  /* ── 볼린저밴드 (20, 2) ────────────────────────────────────────────────── */
  function bollingerSeries(closes, period, mult) {
    period = period || 20; mult = (mult == null) ? 2 : mult;
    var n = closes.length;
    var mid = new Array(n), upper = new Array(n), lower = new Array(n);
    for (var i = 0; i < n; i++) { mid[i] = null; upper[i] = null; lower[i] = null; }
    var sum = 0;
    for (var j = 0; j < n; j++) {
      sum += closes[j];
      if (j >= period) sum -= closes[j - period];
      if (j >= period - 1) {
        var m = sum / period;
        var sq = 0;
        for (var k = j - period + 1; k <= j; k++) { var d = closes[k] - m; sq += d * d; }
        var sd = Math.sqrt(sq / period);
        mid[j] = m; upper[j] = m + mult * sd; lower[j] = m - mult * sd;
      }
    }
    var last = n - 1;
    var out = { period: period, mult: mult, upper: upper, mid: mid, lower: lower, upperV: upper[last], midV: mid[last], lowerV: lower[last], widthPct: null, percentB: null };
    if (upper[last] != null && mid[last]) {
      out.widthPct = (upper[last] - lower[last]) / mid[last] * 100;
      out.percentB = (upper[last] - lower[last]) ? (closes[last] - lower[last]) / (upper[last] - lower[last]) * 100 : null;
    }
    return out;
  }

  /* ── MACD (12, 26, 9) ──────────────────────────────────────────────────── */
  function macdCalc(closes, fast, slow, signal) {
    fast = fast || 12; slow = slow || 26; signal = signal || 9;
    var n = closes.length;
    var ef = emaSeries(closes, fast), es = emaSeries(closes, slow);
    var macd = new Array(n), sig = new Array(n), hist = new Array(n);
    for (var i = 0; i < n; i++) { macd[i] = null; sig[i] = null; hist[i] = null; }
    var first = -1;
    for (var j = 0; j < n; j++) {
      if (ef[j] != null && es[j] != null) { macd[j] = ef[j] - es[j]; if (first < 0) first = j; }
    }
    if (first >= 0 && n - first >= signal) {
      var sm = 0;
      for (var k = first; k < first + signal; k++) sm += macd[k];
      var prev = sm / signal;
      sig[first + signal - 1] = prev;
      hist[first + signal - 1] = macd[first + signal - 1] - prev;
      var a = 2 / (signal + 1);
      for (var m = first + signal; m < n; m++) {
        prev = macd[m] * a + prev * (1 - a);
        sig[m] = prev;
        hist[m] = macd[m] - prev;
      }
    }
    var last = n - 1;
    return { macd: macd, signal: sig, hist: hist, macdV: macd[last], signalV: sig[last], histV: hist[last] };
  }

  /* ── 최근 24봉 매수·매도 체결 압력 (봉 위치·거래량 가중 + 최근 봉 가중) ── */
  function computeFlow(kl) {
    var n = kl.length;
    if (!n) return null;
    var start = Math.max(0, n - 24);
    var count = n - start;
    var buy = 0, sell = 0;
    for (var i = start; i < n; i++) {
      var c = kl[i];
      var r = c.high - c.low;
      var v = c.volume || 0;
      var w = 0.5 + ((i - start + 1) / count);
      if (r <= 0) { if (c.close >= c.open) buy += v * w; else sell += v * w; }
      else {
        buy += v * w * (c.close - c.low) / r;
        sell += v * w * (c.high - c.close) / r;
      }
    }
    var tot = buy + sell;
    if (!(tot > 0)) return null;
    var buyPct = buy / tot * 100;
    return { buyPct: buyPct, sellPct: 100 - buyPct, buy: buy, sell: sell };
  }

  /* ── 자동 지지·저항선 (최근 스윙 피벗 고점·저점 클러스터) ───────────────── */
  function computeSR(kl, atr, close) {
    var n = kl.length;
    if (n < 30 || !(close > 0)) return { res: [], sup: [] };
    var look = Math.min(n, 180);
    var start = n - look;
    var w = 3;
    var highs = [], lows = [];
    for (var i = start + w; i < n - w; i++) {
      var isH = true, isL = true;
      for (var j = i - w; j <= i + w; j++) {
        if (j === i) continue;
        if (kl[j].high > kl[i].high) isH = false;
        if (kl[j].low < kl[i].low) isL = false;
        if (!isH && !isL) break;
      }
      if (isH) highs.push(kl[i].high);
      if (isL) lows.push(kl[i].low);
    }
    var atrRel = atr && close ? atr / close : 0.004;
    var tol = Math.max(0.003, Math.min(0.02, atrRel * 0.85));
    function cluster(prices) {
      var arr = prices.slice().sort(function (a, b) { return b - a; });
      var out = [];
      for (var k = 0; k < arr.length; k++) {
        var p = arr[k];
        if (out.length && Math.abs(out[out.length - 1].price - p) / p <= tol) {
          var c = out[out.length - 1];
          c.price = (c.price * c.count + p) / (c.count + 1);
          c.count++;
        } else out.push({ price: p, count: 1 });
      }
      return out;
    }
    var hc = cluster(highs), lc = cluster(lows);
    var res = [], sup = [];
    for (var a = 0; a < hc.length; a++) if (hc[a].price > close * 1.0015) res.push(hc[a]);
    for (var b = 0; b < lc.length; b++) if (lc[b].price < close * 0.9985) sup.push(lc[b]);
    res.sort(function (x, y) { return x.price - y.price; });
    sup.sort(function (x, y) { return y.price - x.price; });
    function pickTop(list, asc) {
      if (list.length <= 2) return list.map(function (x) { return x.price; });
      var near = list.slice(0, 4);
      near.sort(function (x, y) { return (y.count - x.count) || (Math.abs(x.price - close) - Math.abs(y.price - close)); });
      var picked = near.slice(0, 2).map(function (x) { return x.price; });
      picked.sort(function (x, y) { return asc ? x - y : y - x; });
      return picked;
    }
    var rPx = pickTop(res, true);   /* R1: 가장 가까운 저항 → R2 */
    var sPx = pickTop(sup, false);  /* S1: 가장 가까운 지지 → S2 */
    if (!rPx.length) {
      var hi = -Infinity;
      for (var m1 = start; m1 < n; m1++) if (kl[m1].high > hi) hi = kl[m1].high;
      if (hi > close * 1.0015) rPx.push(hi);
    }
    if (!sPx.length) {
      var lo = Infinity;
      for (var m2 = start; m2 < n; m2++) if (kl[m2].low < lo) lo = kl[m2].low;
      if (lo < close * 0.9985) sPx.push(lo);
    }
    return { res: rPx, sup: sPx };
  }

  /* ── 캔들 전체 분석 ────────────────────────────────────────────────────── */
  function analyze(kl) {
    var n = kl.length;
    var closes = kl.map(function (c) { return c.close; });
    var ema20 = emaSeries(closes, 20), ema50 = emaSeries(closes, 50), ema200 = emaSeries(closes, 200);
    var rsiArr = rsiSeries(closes, 14);
    var rsi = rsiArr[n - 1];
    var aa = adxAndAtr(kl, 14);
    var adx = aa.adx, atr = aa.atr;
    var e20 = lastNonNull(ema20), e50 = lastNonNull(ema50), e200 = lastNonNull(ema200);
    var close = closes[n - 1];

    var volEnd = n - 1;
    var volStart = Math.max(0, volEnd - 20);
    var volSum = 0, volCnt = 0;
    for (var i = volStart; i < volEnd; i++) { volSum += kl[i].volume; volCnt++; }
    var avgVol = volCnt ? volSum / volCnt : null;
    var volRatio = avgVol && avgVol > 0 ? kl[volEnd].volume / avgVol : null;

    var priorStart = Math.max(0, n - 25);
    var prior = kl.slice(priorStart, n - 1);
    var boxHigh = null, boxLow = null, rangePct = null;
    if (prior.length >= 20) {
      boxHigh = -Infinity; boxLow = Infinity;
      for (var j = 0; j < prior.length; j++) {
        if (prior[j].high > boxHigh) boxHigh = prior[j].high;
        if (prior[j].low < boxLow) boxLow = prior[j].low;
      }
      rangePct = boxLow > 0 ? (boxHigh - boxLow) / boxLow * 100 : null;
    }

    var trend = 'mixed';
    if (e20 != null && e50 != null && e200 != null) {
      if (close > e20 && e20 > e50 && e50 > e200) trend = 'strongBull';
      else if (close < e20 && e20 < e50 && e50 < e200) trend = 'strongBear';
      else if (close > e50) trend = 'bull';
      else if (close < e50) trend = 'bear';
      else trend = 'mixed';
    } else if (e20 != null) {
      trend = close > e20 ? 'bull' : 'bear';
    }

    var rsiState = 'neutral';
    if (rsi != null) {
      if (rsi >= CFG.scanner.rsiOverbought) rsiState = 'overbought';
      else if (rsi <= CFG.scanner.rsiOversold) rsiState = 'oversold';
      else if (rsi >= 55) rsiState = 'bull';
      else if (rsi <= 45) rsiState = 'bear';
    }

    var adxState = 'weak';
    if (adx != null) adxState = adx >= 25 ? 'strong' : (adx >= 20 ? 'forming' : 'weak');

    var boxState = 'trend';
    if (boxHigh != null && rangePct != null) {
      if (close > boxHigh) boxState = 'breakUp';
      else if (close < boxLow) boxState = 'breakDown';
      else if (rangePct <= CFG.scanner.boxRangePct && adx != null && adx < CFG.scanner.boxAdxMax) boxState = 'in';
    }

    var rsiByTime = new Map();
    for (var x = 0; x < n; x++) if (rsiArr[x] != null) rsiByTime.set(kl[x].time, rsiArr[x]);

    var bb = bollingerSeries(closes, 20, 2);
    var macd = macdCalc(closes, 12, 26, 9);
    var flow = computeFlow(kl);
    var sr = computeSR(kl, atr, close);

    return {
      n: n, closes: closes, close: close, ema20: ema20, ema50: ema50, ema200: ema200,
      ema20v: e20, ema50v: e50, ema200v: e200, rsiArr: rsiArr, rsi: rsi, adx: adx, atr: atr,
      volRatio: volRatio, boxHigh: boxHigh, boxLow: boxLow, rangePct: rangePct,
      trend: trend, rsiState: rsiState, adxState: adxState, boxState: boxState, rsiByTime: rsiByTime,
      bb: bb, macd: macd, flow: flow, sr: sr
    };
  }

  /* ──────────────────────────────────────────────────────────────────────────
     5. 데이터 프로바이더 (Binance 1순위 · Bitget 폴백)
     ────────────────────────────────────────────────────────────────────────── */
  function fetchJSON(url, timeoutMs) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 8000);
    return fetch(url, { signal: ctrl.signal, cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) { clearTimeout(timer); return j; }, function (e) { clearTimeout(timer); throw e; });
  }

  function makeBinanceProvider(cfg) {
    return {
      id: 'binance',
      test: function () {
        return fetchJSON(cfg.rest + '/klines?symbol=BTCUSDT&interval=1m&limit=2', 6000).then(function (r) {
          if (!Array.isArray(r) || !r.length) throw new Error('bad');
          return true;
        });
      },
      fetchKlines: function (symbol, tf, limit) {
        return fetchJSON(cfg.rest + '/klines?symbol=' + symbol + '&interval=' + tf + '&limit=' + (limit || 500), 10000).then(function (r) {
          if (!Array.isArray(r)) throw new Error('bad');
          return r.map(function (k) {
            return { time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[7] || +k[5] || 0 };
          });
        });
      },
      fetchTickers: function () {
        return fetchJSON(cfg.rest + '/ticker/24hr', 15000).then(function (r) {
          var out = {};
          if (!Array.isArray(r)) return out;
          for (var i = 0; i < r.length; i++) {
            var tk = r[i];
            if (!tk.symbol || tk.symbol.slice(-4) !== 'USDT') continue;
            var o = +tk.openPrice, c = +tk.lastPrice;
            out[tk.symbol] = {
              symbol: tk.symbol, last: c, high: +tk.highPrice, low: +tk.lowPrice, open: o,
              quoteVolume: +tk.quoteVolume, changePct: isFinite(+tk.priceChangePercent) ? +tk.priceChangePercent : (o ? (c - o) / o * 100 : 0)
            };
          }
          return out;
        });
      },
      connectMarket: function (opts) {
        var closed = false, ws = null, poll = null, retry = 0, retryTimer = null, pollFail = 0, pollMode = false;
        var self = this;
        function startPoll() {
          if (closed || pollMode) return;
          pollMode = true;
          opts.onStatus('polling');
          var tick = function () {
            if (closed) return;
            self.fetchTickers().then(function (map) {
              if (closed) return;
              pollFail = 0;
              opts.onTickers(map, true);
              opts.onStatus('polling');
            }, function () {
              pollFail++;
              if (pollFail >= 3 && opts.onFail) { clearInterval(poll); opts.onStatus('offline'); opts.onFail(); }
            });
          };
          tick();
          poll = setInterval(tick, 10000);
        }
        function open() {
          if (closed) return;
          try { ws = new WebSocket(cfg.ws + '/!miniTicker@arr'); } catch (e) { startPoll(); return; }
          ws.onopen = function () { retry = 0; if (!closed) opts.onStatus('live'); };
          ws.onmessage = function (ev) {
            if (closed) return;
            try {
              var arr = JSON.parse(ev.data);
              if (!Array.isArray(arr)) return;
              var list = [];
              for (var i = 0; i < arr.length; i++) {
                var m = arr[i];
                if (!m.s || m.s.slice(-4) !== 'USDT') continue;
                var o = +m.o, c = +m.c;
                list.push({ symbol: m.s, last: c, high: +m.h, low: +m.l, open: o, quoteVolume: +m.q, changePct: o ? (c - o) / o * 100 : 0 });
              }
              if (list.length) opts.onTickers(list, false);
            } catch (e) {}
          };
          ws.onerror = function () {};
          ws.onclose = function () {
            var w = ws; ws = null;
            if (closed || !w) return;
            if (retry < 2) { retry++; opts.onStatus('reconnecting'); retryTimer = setTimeout(open, 1200 * retry); }
            else startPoll();
          };
        }
        open();
        return {
          close: function () {
            closed = true;
            clearInterval(poll); clearTimeout(retryTimer);
            try { var w = ws; ws = null; if (w) w.close(); } catch (e) {}
          }
        };
      },
      connectKlines: function (symbol, tf, opts) {
        var self = this;
        if (!this._klineFeed) this._klineFeed = createBinanceKlineFeed(cfg, this);
        return this._klineFeed.attach(symbol, tf, opts);
      }
    };
  }

  /* Binance는 하나의 WebSocket 연결을 유지한 채 SUBSCRIBE/UNSUBSCRIBE로 종목·주기를
     바꿔 끼웁니다. (매번 close() 하면 'Ping received after close' 콘솔 오류가 날 수 있음) */
  function createBinanceKlineFeed(cfg, provider) {
    var ws = null, opened = false, cur = null, retry = 0, retryTimer = null, openTimer = null;
    var pollTimer = null, pollMode = false, pollFail = 0, msgId = 0;
    function streamOf(sym, tf) { return sym.toLowerCase() + '@kline_' + tf; }
    function send(obj) { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); } catch (e) {} }
    function subscribeCur() {
      if (!cur) return;
      send({ method: 'SUBSCRIBE', params: [streamOf(cur.symbol, cur.tf)], id: ++msgId });
    }
    function unsubscribeCur() {
      if (!cur) return;
      send({ method: 'UNSUBSCRIBE', params: [streamOf(cur.symbol, cur.tf)], id: ++msgId });
    }
    function pollTick() {
      var c0 = cur;
      if (!c0) return;
      provider.fetchKlines(c0.symbol, c0.tf, 2).then(function (k) {
        if (cur !== c0 || !k) return;
        pollFail = 0;
        for (var i = 0; i < k.length; i++) {
          c0.opts.onCandle({ time: k[i].time, open: k[i].open, high: k[i].high, low: k[i].low, close: k[i].close, volume: k[i].volume }, false);
        }
      }, function () {
        pollFail++;
        if (pollFail >= 3 && cur === c0 && c0.opts.onFail) {
          stopPoll();
          c0.opts.onStatus('offline');
          c0.opts.onFail();
        }
      });
    }
    function startPoll() {
      if (!cur || pollMode || pollTimer) return;
      pollMode = true;
      cur.opts.onStatus('polling');
      pollTick();
      pollTimer = setInterval(pollTick, 4000);
    }
    function stopPoll() {
      pollMode = false;
      clearInterval(pollTimer);
      pollTimer = null;
      pollFail = 0;
    }
    function open() {
      clearTimeout(retryTimer);
      clearTimeout(openTimer);
      try { ws = new WebSocket(cfg.ws); } catch (e) { ws = null; startPoll(); return; }
      ws.onopen = function () {
        opened = true;
        retry = 0;
        if (cur) {
          subscribeCur();
          cur.opts.onStatus('live');
        }
      };
      ws.onmessage = function (ev) {
        if (!cur) return;
        try {
          var d = JSON.parse(ev.data);
          if (d && d.e === 'kline' && d.k && d.s === cur.symbol && d.k.i === cur.tf) {
            pollFail = 0;
            cur.opts.onCandle({
              time: Math.floor(d.k.t / 1000), open: +d.k.o, high: +d.k.h, low: +d.k.l, close: +d.k.c, volume: +d.k.q || 0
            }, false);
          }
        } catch (e) {}
      };
      ws.onerror = function () {};
      ws.onclose = function () {
        var w = ws;
        ws = null;
        opened = false;
        if (!w || !cur) return;
        if (retry < 2) {
          retry++;
          cur.opts.onStatus('reconnecting');
          retryTimer = setTimeout(open, 1000 * retry);
        } else {
          startPoll();
        }
      };
      openTimer = setTimeout(function () {
        if (!opened && ws && ws.readyState !== 1 && !pollMode) {
          try { ws.close(); } catch (e) {}
        }
      }, 6000);
    }
    return {
      attach: function (symbol, tf, opts) {
        if (cur && (cur.symbol !== symbol || cur.tf !== tf)) unsubscribeCur();
        stopPoll();
        cur = { symbol: symbol, tf: tf, opts: opts };
        if (ws && ws.readyState === 1) {
          subscribeCur();
          opts.onStatus('live');
        } else if (ws && ws.readyState === 0) {
          opts.onStatus('reconnecting');
        } else {
          retry = 0;
          open();
        }
        var mine = opts;
        return {
          close: function () {
            if (cur && cur.opts === mine) {
              unsubscribeCur();
              stopPoll();
              cur = null;
            }
          }
        };
      }
    };
  }

  var BITGET_GRAN = { '1m': '1min', '5m': '5min', '15m': '15min', '1h': '1h', '4h': '4h', '1d': '1day' };
  var BITGET_CH = { '1m': 'candle1m', '5m': 'candle5m', '15m': 'candle15m', '1h': 'candle1H', '4h': 'candle4H', '1d': 'candle1D' };

  function makeBitgetProvider(cfg) {
    function normTicker(t) {
      return {
        symbol: t.symbol, last: +t.lastPr, high: +t.high24h, low: +t.low24h, open: +t.open24h,
        quoteVolume: +t.quoteVolume, changePct: (+t.change24h) * 100
      };
    }
    return {
      id: 'bitget',
      test: function () {
        return fetchJSON(cfg.rest + '/candles?symbol=BTCUSDT&granularity=1min&limit=2', 6000).then(function (r) {
          if (!r || r.code !== '00000' || !Array.isArray(r.data) || !r.data.length) throw new Error('bad');
          return true;
        });
      },
      fetchKlines: function (symbol, tf, limit) {
        var gran = BITGET_GRAN[tf] || '15min';
        return fetchJSON(cfg.rest + '/candles?symbol=' + symbol + '&granularity=' + gran + '&limit=' + (limit || 500), 10000).then(function (r) {
          if (!r || r.code !== '00000' || !Array.isArray(r.data)) throw new Error('bad');
          var arr = r.data.map(function (a) {
            return { time: Math.floor((+a[0]) / 1000), open: +a[1], high: +a[2], low: +a[3], close: +a[4], volume: +a[6] || +a[5] || 0 };
          });
          arr.sort(function (x, y) { return x.time - y.time; });
          return arr;
        });
      },
      fetchTickers: function () {
        return fetchJSON(cfg.rest + '/tickers', 15000).then(function (r) {
          var out = {};
          if (!r || r.code !== '00000' || !Array.isArray(r.data)) return out;
          for (var i = 0; i < r.data.length; i++) {
            var tk = r.data[i];
            if (!tk.symbol || tk.symbol.slice(-4) !== 'USDT') continue;
            out[tk.symbol] = normTicker(tk);
          }
          return out;
        });
      },
      connectMarket: function (opts) {
        var closed = false, poll = null, fail = 0;
        var self = this;
        function tick() {
          if (closed) return;
          self.fetchTickers().then(function (map) {
            if (closed) return;
            fail = 0;
            opts.onTickers(map, true);
            opts.onStatus('polling');
          }, function () {
            fail++;
            if (fail >= 2) opts.onStatus('reconnecting');
            if (fail >= 4 && opts.onFail) { clearInterval(poll); opts.onStatus('offline'); opts.onFail(); }
          });
        }
        tick();
        poll = setInterval(tick, 7000);
        return { close: function () { closed = true; clearInterval(poll); } };
      },
      connectKlines: function (symbol, tf, opts) {
        var closed = false, ws = null, pollTimer = null, pollMode = false, retry = 0, retryTimer = null, openTimer = null;
        var pingTimer = null, pollFail = 0;
        var self = this;
        var ch = BITGET_CH[tf] || 'candle15m';
        function startPoll() {
          if (closed || pollMode) return;
          pollMode = true;
          opts.onStatus('polling');
          pollTimer = setInterval(function () {
            if (closed) return;
            self.fetchKlines(symbol, tf, 2).then(function (k) {
              if (closed) return;
              pollFail = 0;
              if (k && k.length) {
                for (var pi = 0; pi < k.length; pi++) {
                  opts.onCandle({ time: k[pi].time, open: k[pi].open, high: k[pi].high, low: k[pi].low, close: k[pi].close, volume: k[pi].volume }, false);
                }
              }
            }, function () {
              pollFail++;
              if (pollFail >= 3 && opts.onFail) { clearInterval(pollTimer); opts.onStatus('offline'); opts.onFail(); }
            });
          }, 4500);
        }
        function open() {
          if (closed) return;
          var opened = false;
          try { ws = new WebSocket(cfg.ws); } catch (e) { startPoll(); return; }
          ws.onopen = function () {
            opened = true; retry = 0;
            if (closed) return;
            try {
              ws.send(JSON.stringify({ op: 'subscribe', args: [
                { instType: 'SPOT', channel: 'ticker', instId: symbol },
                { instType: 'SPOT', channel: ch, instId: symbol }
              ] }));
            } catch (e) {}
            pingTimer = setInterval(function () {
              try { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ op: 'ping' })); } catch (e) {}
            }, 25000);
            opts.onStatus('live');
          };
          ws.onmessage = function (ev) {
            if (closed) return;
            var d;
            try { d = JSON.parse(ev.data); } catch (e) { return; }
            if (!d || !d.arg) return;
            var channel = d.arg.channel;
            if (channel === ch && Array.isArray(d.data)) {
              var a = d.data[d.data.length - 1];
              if (Array.isArray(a) && a.length >= 6) {
                opts.onCandle({ time: Math.floor((+a[0]) / 1000), open: +a[1], high: +a[2], low: +a[3], close: +a[4], volume: +a[6] || +a[5] || 0 }, false);
              }
            } else if (channel === 'ticker' && Array.isArray(d.data)) {
              var tk = d.data[0];
              if (tk && tk.lastPr && opts.onTicker) {
                opts.onTicker({
                  symbol: tk.instId || tk.symbol, last: +tk.lastPr, high: +tk.high24h, low: +tk.low24h,
                  open: +tk.open24h, quoteVolume: +tk.quoteVolume, changePct: (+tk.change24h) * 100
                });
              }
            }
          };
          ws.onerror = function () {};
          ws.onclose = function () {
            var w = ws; ws = null;
            clearInterval(pingTimer);
            if (closed || !w || pollMode) return;
            if (retry < 2) { retry++; opts.onStatus('reconnecting'); retryTimer = setTimeout(open, 1200 * retry); }
            else startPoll();
          };
          openTimer = setTimeout(function () {
            if (!closed && !opened && !pollMode) { try { if (ws) ws.close(); } catch (e) {} startPoll(); }
          }, 6000);
        }
        open();
        return {
          close: function () {
            closed = true;
            clearInterval(pollTimer); clearTimeout(retryTimer); clearTimeout(openTimer); clearInterval(pingTimer);
            try { var w = ws; ws = null; if (w) w.close(); } catch (e) {}
          }
        };
      }
    };
  }

  /* ──────────────────────────────────────────────────────────────────────────
     6. 차트 (Lightweight Charts v4) + 프로 차트 도구 · 2분할 멀티차트
     ────────────────────────────────────────────────────────────────────────── */
  function chartLocale() { return state.lang === 'ko' ? 'ko-KR' : 'en-US'; }

  function chartBaseOptions() {
    return {
      autoSize: true,
      layout: { background: { type: 'solid', color: '#0b0e14' }, textColor: '#8b95a7', fontSize: 11, fontFamily: getComputedStyle(document.body).fontFamily },
      grid: { vertLines: { color: 'rgba(255,255,255,0.035)' }, horzLines: { color: 'rgba(255,255,255,0.05)' } },
      crosshair: {
        mode: 0,
        vertLine: { color: '#3d4a60', width: 1, style: 2, labelBackgroundColor: '#25324a' },
        horzLine: { color: '#3d4a60', width: 1, style: 2, labelBackgroundColor: '#25324a' }
      },
      rightPriceScale: { borderColor: '#1b2332', scaleMargins: { top: 0.08, bottom: 0.24 } },
      timeScale: { borderColor: '#1b2332', timeVisible: state.tf !== '1d', secondsVisible: false, rightOffset: 5, barSpacing: 9, minBarSpacing: 0.4, lockVisibleTimeRangeOnResize: true },
      localization: { locale: chartLocale() },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true }
    };
  }

  /* 볼린저밴드 상·하단 사이 반투명 채움 (Lightweight Charts v4 시리즈 프리미티브) */
  function makeBandPrimitive() {
    var seriesRef = null, chartRef = null, req = null;
    return {
      attached: function (p) { seriesRef = p.series; chartRef = p.chart; req = p.requestUpdate; },
      detached: function () { seriesRef = null; chartRef = null; req = null; },
      updateAllViews: function () { if (req) { try { req(); } catch (e) {} } },
      paneViews: function () {
        return [{
          zOrder: function () { return 'bottom'; },
          renderer: function () {
            return {
              draw: function (target) {
                if (!state.indicators.bb || !seriesRef || !chartRef) return;
                var a = state.analysis;
                var bb = a && a.bb;
                if (!bb || !state.candles.length) return;
                var ts = chartRef.timeScale();
                target.useBitmapCoordinateSpace(function (scope) {
                  var ctx = scope.context, hr = scope.horizontalPixelRatio, vr = scope.verticalPixelRatio;
                  var pts = [];
                  for (var i = 0; i < state.candles.length; i++) {
                    var up = bb.upper[i], lo = bb.lower[i];
                    if (up == null || lo == null) continue;
                    var x = ts.timeToCoordinate(state.candles[i].time);
                    var yu = seriesRef.priceToCoordinate(up);
                    var yl = seriesRef.priceToCoordinate(lo);
                    if (x == null || yu == null || yl == null) continue;
                    pts.push([x * hr, yu * vr, yl * vr]);
                  }
                  if (pts.length < 2) return;
                  var grad = ctx.createLinearGradient(0, 0, 0, scope.bitmapSize.height);
                  grad.addColorStop(0, 'rgba(138,180,255,0.085)');
                  grad.addColorStop(1, 'rgba(138,180,255,0.045)');
                  ctx.beginPath();
                  ctx.moveTo(pts[0][0], pts[0][1]);
                  for (var i2 = 1; i2 < pts.length; i2++) ctx.lineTo(pts[i2][0], pts[i2][1]);
                  for (var i3 = pts.length - 1; i3 >= 0; i3--) ctx.lineTo(pts[i3][0], pts[i3][2]);
                  ctx.closePath();
                  ctx.fillStyle = grad;
                  ctx.fill();
                });
              }
            };
          }
        }];
      }
    };
  }

  function initCharts() {
    if (!window.LightweightCharts) return false;
    var LC = window.LightweightCharts;
    state.LC = LC;
    var base = chartBaseOptions();

    var mainEl = $('mainChart'), rsiEl = $('rsiChart'), macdEl = $('macdChart');
    state.chart = LC.createChart(mainEl, base);
    var chart = state.chart;

    state.candleSeries = chart.addCandlestickSeries({
      upColor: '#26a69a', downColor: '#ef5350', borderUpColor: '#26a69a', borderDownColor: '#ef5350',
      wickUpColor: '#26a69a', wickDownColor: '#ef5350', borderVisible: false,
      priceLineVisible: true, priceLineColor: 'rgba(53,224,255,.55)', priceLineStyle: 2, lastValueVisible: true
    });
    state.volSeries = chart.addHistogramSeries({
      priceScaleId: 'vol', priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false,
      crosshairMarkerVisible: false, base: 0
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    /* 볼린저밴드 (20, 2): 상단·중심(점선)·하단 + 채움 */
    state.bbUpperSeries = chart.addLineSeries({ color: '#8ab4ff', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    state.bbMidSeries = chart.addLineSeries({ color: 'rgba(138,180,255,.5)', lineWidth: 1, lineStyle: LC.LineStyle.Dashed, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    state.bbLowerSeries = chart.addLineSeries({ color: '#8ab4ff', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    try {
      if (typeof state.candleSeries.attachPrimitive === 'function') {
        state.bbPrimitive = makeBandPrimitive();
        state.candleSeries.attachPrimitive(state.bbPrimitive);
      }
    } catch (e) { state.bbPrimitive = null; }

    state.ema20Series = chart.addLineSeries({ color: '#f5c542', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: '' });
    state.ema50Series = chart.addLineSeries({ color: '#35e0ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: '' });
    state.ema200Series = chart.addLineSeries({ color: '#b388ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: '' });

    var subBase = Object.assign({}, base, {
      rightPriceScale: { borderColor: '#1b2332', scaleMargins: { top: 0.12, bottom: 0.12 } },
      timeScale: Object.assign({}, base.timeScale, { visible: false, borderVisible: false, rightOffset: 5, barSpacing: 9 }),
      handleScroll: base.handleScroll,
      handleScale: base.handleScale
    });

    /* RSI 패널 */
    state.rsiChart = LC.createChart(rsiEl, subBase);
    state.rsiSeries = state.rsiChart.addLineSeries({
      color: '#c084fc', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false,
      priceFormat: { type: 'price', precision: 1, minMove: 0.1 }
    });
    state.rsiSeries.createPriceLine({ price: 70, color: 'rgba(239,83,80,.55)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
    state.rsiSeries.createPriceLine({ price: 30, color: 'rgba(38,166,154,.55)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
    state.rsiSeries.createPriceLine({ price: 50, color: 'rgba(139,149,167,.28)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' });

    /* MACD 패널 (12, 26, 9) */
    state.macdChart = LC.createChart(macdEl, Object.assign({}, subBase, {
      rightPriceScale: { borderColor: '#1b2332', scaleMargins: { top: 0.14, bottom: 0.14 } }
    }));
    state.macdHistSeries = state.macdChart.addHistogramSeries({
      priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
      priceFormat: { type: 'price', precision: 4, minMove: 0.0001 }, base: 0
    });
    state.macdLineSeries = state.macdChart.addLineSeries({ color: '#35e0ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false });
    state.macdSignalSeries = state.macdChart.addLineSeries({ color: '#f5c542', lineWidth: 1, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false });
    try { state.macdLineSeries.createPriceLine({ price: 0, color: 'rgba(139,149,167,.35)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' }); } catch (e) {}

    /* 보이는 시간 범위 동기화: 메인 ↔ RSI ↔ MACD */
    var syncing = false;
    function syncRange(src, dst) {
      src.timeScale().subscribeVisibleLogicalRangeChange(function (range) {
        if (!range || syncing) return;
        if (dst === state.rsiChart && !state.indicators.rsi) return;
        if (dst === state.macdChart && !state.indicators.macd) return;
        syncing = true;
        try { dst.timeScale().setVisibleLogicalRange(range); } catch (e) {}
        syncing = false;
      });
    }
    var all = [chart, state.rsiChart, state.macdChart];
    all.forEach(function (src) { all.forEach(function (dst) { if (src !== dst) syncRange(src, dst); }); });

    /* 크로스헤어 → 범례 · RSI · MACD 값 */
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time || !param.point) {
        updateLegend(null);
        updateRsiLabel(null);
        updateMacdLabel(null);
        return;
      }
      var c = state.candleByTime.get(param.time);
      updateLegend(c || null);
      var rv = state.rsiByTime.get(param.time);
      updateRsiLabel(rv != null ? rv : null);
      var a = state.analysis;
      var idx = state.timeIndex ? state.timeIndex.get(param.time) : undefined;
      if (a && a.macd && idx !== undefined) {
        updateMacdLabel({ macdV: a.macd.macd[idx], signalV: a.macd.signal[idx], histV: a.macd.hist[idx] });
      } else {
        updateMacdLabel(null);
      }
    });

    /* 가로 지지선 긋기: 드로잉 모드에서 차트 클릭 시 가격선 추가 */
    chart.subscribeClick(function (param) {
      if (!state.drawMode || !param || !param.point) return;
      var price = state.candleSeries.coordinateToPrice(param.point.y);
      if (price == null || !isFinite(price)) return;
      addManualLine(price);
    });

    state.subCharts = [state.rsiChart, state.macdChart];
    return true;
  }

  /* ── 2분할 비교 차트 (PC) ──────────────────────────────────────────────── */
  function secondaryFor(sym) { return sym === 'BTCUSDT' ? 'ETHUSDT' : 'BTCUSDT'; }

  function initSecondChart() {
    if (state.chart2 || !window.LightweightCharts) return;
    var LC = window.LightweightCharts;
    var el = $('secondChart');
    if (!el) return;
    var opts = chartBaseOptions();
    opts.timeScale = Object.assign({}, opts.timeScale, { visible: true, borderVisible: false, rightOffset: 4, barSpacing: 6 });
    var c2 = LC.createChart(el, opts);
    state.chart2 = c2;
    state.candle2Series = c2.addCandlestickSeries({
      upColor: '#26a69a', downColor: '#ef5350', borderUpColor: '#26a69a', borderDownColor: '#ef5350',
      wickUpColor: '#26a69a', wickDownColor: '#ef5350', borderVisible: false,
      priceLineVisible: true, priceLineColor: 'rgba(53,224,255,.55)', priceLineStyle: 2, lastValueVisible: true
    });
    state.vol2Series = c2.addHistogramSeries({
      priceScaleId: 'vol', priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false,
      crosshairMarkerVisible: false, base: 0
    });
    c2.priceScale('vol').applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    state.ema20_2 = c2.addLineSeries({ color: '#f5c542', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    state.ema50_2 = c2.addLineSeries({ color: '#35e0ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    state.ema200_2 = c2.addLineSeries({ color: '#b388ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });

    state.chart2.subscribeCrosshairMove(function (param) {
      if (!param || !param.time || !param.point) { updateSecondaryLegend(); return; }
      var arr = state.secondCandles;
      for (var i = arr.length - 1; i >= 0; i--) {
        if (arr[i].time === param.time) { updateSecondaryLegend(arr[i]); return; }
      }
      updateSecondaryLegend();
    });

    /* 시간축 양방향 동기화 (메인 ↔ 비교): 봉 개수가 달라도 같은 '시간 구간'으로 맞춤 */
    var syncing2 = false;
    function linkTime(a, b) {
      a.timeScale().subscribeVisibleTimeRangeChange(function (range) {
        if (!range || syncing2 || !state.split) return;
        syncing2 = true;
        try { b.timeScale().setVisibleRange(range); } catch (e) {}
        syncing2 = false;
      });
    }
    linkTime(c2, state.chart);
    linkTime(state.chart, c2);
    setCrosshair(state.crosshair);
  }

  function syncMainToSecond() {
    if (!state.chart2 || !state.split) return;
    try {
      var r = state.chart.timeScale().getVisibleRange();
      if (r) state.chart2.timeScale().setVisibleRange(r);
    } catch (e) {}
  }

  function syncAllRanges() {
    if (!state.chart) return;
    try {
      var r = state.chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      if (state.indicators.rsi && state.rsiChart) state.rsiChart.timeScale().setVisibleLogicalRange(r);
      if (state.indicators.macd && state.macdChart) state.macdChart.timeScale().setVisibleLogicalRange(r);
      if (state.split && state.chart2) {
        var tr = state.chart.timeScale().getVisibleRange();
        if (tr) state.chart2.timeScale().setVisibleRange(tr);
      }
    } catch (e) {}
  }

  function loadSecondary() {
    if (!state.split || !state.provider || !state.chart2) return;
    var sym = state.secondSymbol;
    var seq = ++state.secondSeq;
    var prov = state.provider;
    prov.fetchKlines(sym, state.tf, 500).then(function (kl) {
      if (seq !== state.secondSeq || !state.split) return;
      if (!kl || kl.length < 5) throw new Error('empty');
      kl.sort(function (a, b) { return a.time - b.time; });
      var clean = [kl[0]];
      for (var i = 1; i < kl.length; i++) {
        if (kl[i].time === clean[clean.length - 1].time) clean[clean.length - 1] = kl[i];
        else if (kl[i].time > clean[clean.length - 1].time) clean.push(kl[i]);
      }
      state.secondCandles = clean;
      state.secondPrecision = decimalsFor(clean[clean.length - 1].close);
      state.secondUpdatedAt = Date.now();
      drawSecondary();
    }).catch(function () {
      if (seq === state.secondSeq) showToast(t('toastSecondFail'));
    });
  }

  function drawSecondary() {
    var kl = state.secondCandles;
    if (!kl || !kl.length || !state.chart2) return;
    var a = analyze(kl);
    state.analysis2 = a;
    var times = kl.map(function (c) { return c.time; });
    var f = { type: 'price', precision: state.secondPrecision, minMove: 1 / Math.pow(10, state.secondPrecision) };
    state.candle2Series.applyOptions({ priceFormat: f });
    [state.ema20_2, state.ema50_2, state.ema200_2].forEach(function (s) { if (s) s.applyOptions({ priceFormat: f }); });
    state.candle2Series.setData(kl.map(function (c) { return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }; }));
    state.vol2Series.setData(kl.map(function (c) {
      return { time: c.time, value: c.volume, color: c.close >= c.open ? 'rgba(38,166,154,.42)' : 'rgba(239,83,80,.42)' };
    }));
    state.ema20_2.setData(emaLineData(times, a.ema20));
    state.ema50_2.setData(emaLineData(times, a.ema50));
    state.ema200_2.setData(emaLineData(times, a.ema200));
    state.chart2.timeScale().applyOptions({ timeVisible: state.tf !== '1d', secondsVisible: false, barSpacing: 6, rightOffset: 4 });
    state.chart2.timeScale().scrollToRealTime();
    updateSecondaryLegend();
    requestAnimationFrame(function () { syncMainToSecond(); });
  }

  function updateSecondaryLegend(bar) {
    var sym = state.secondSymbol, base = baseOf(sym);
    var kl = state.secondCandles;
    var tk = state.tickers.get(sym);
    var lastBar = bar || (kl && kl.length ? kl[kl.length - 1] : null);
    var px = lastBar ? lastBar.close : (tk && tk.last ? tk.last : null);
    var chg = tk ? tk.changePct : (kl && kl.length > 1 ? ((kl[kl.length - 1].close - kl[0].close) / kl[0].close * 100) : null);
    var s = base + '/USDT · ' + state.tf;
    var l1 = $('lg2Sym'), l2 = $('lg2Px'), l3 = $('lg2Chg'), wm = $('wmSecond');
    if (l1) l1.textContent = s;
    if (wm) wm.textContent = s;
    if (l2) l2.textContent = px != null ? fmtPrice(px, state.secondPrecision) : '—';
    if (l3) {
      l3.textContent = fmtPct(chg);
      l3.className = 'lg-chg ' + (chg == null ? '' : (chg >= 0 ? 'up' : 'down'));
    }
  }

  function refreshSecondaryTick() {
    if (!state.split || !state.chart2 || !state.secondCandles.length) return;
    var tk = state.tickers.get(state.secondSymbol);
    if (!tk || !tk.last) return;
    var arr = state.secondCandles;
    var cur = arr[arr.length - 1];
    if (tk.last > cur.high) cur.high = tk.last;
    if (tk.last < cur.low) cur.low = tk.last;
    cur.close = tk.last;
    try {
      state.candle2Series.update({ time: cur.time, open: cur.open, high: cur.high, low: cur.low, close: cur.close });
      state.vol2Series.update({ time: cur.time, value: cur.volume, color: cur.close >= cur.open ? 'rgba(38,166,154,.42)' : 'rgba(239,83,80,.42)' });
    } catch (e) {}
    updateSecondaryLegend();
  }

  function setSplit(on) {
    on = !!on;
    if (on === state.split) return;
    state.split = on;
    var btn = $('splitBtn'), stage = $('chartStage'), pane2 = $('paneSecond');
    if (btn) { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    if (stage) stage.classList.toggle('split', on);
    if (pane2) pane2.hidden = !on;
    if (on) {
      if (state.secondSymbol === state.symbol) state.secondSymbol = secondaryFor(state.symbol);
      initSecondChart();
      updateSecondaryLegend();
      loadSecondary();
      requestAnimationFrame(function () {
        try { state.chart && state.chart.applyOptions({}); } catch (e) {}
        syncAllRanges();
        syncMainToSecond();
      });
    } else {
      state.secondSeq++;
      requestAnimationFrame(function () { syncAllRanges(); });
    }
  }

  function swapSplitSymbols() {
    if (!state.split) return;
    var newMain = state.secondSymbol;
    var newSecond = state.symbol;
    var oldMainCandles = state.candles.slice();
    var oldMainPrecision = state.precision;
    state.symbol = newMain;
    state.secondSymbol = newSecond;
    updateSymbolHeader();
    state.lastPrice = null;
    renderHeaderPrice(true);
    syncUrl();
    renderScanner(true);
    /* 비교(새 secondSymbol) 차트는 기존 메인의 캔들로 즉시 채움 */
    state.secondCandles = oldMainCandles;
    state.secondPrecision = oldMainPrecision;
    if (state.chart2) drawSecondary();
    /* 메인 차트는 새 종목 데이터를 불러옴 */
    loadChart(state.symbol, state.tf);
  }

  /* ── 지표 데이터 · 표시 ────────────────────────────────────────────────── */
  function applyPrecision() {
    var p = state.precision;
    var f = { type: 'price', precision: p, minMove: 1 / Math.pow(10, p) };
    [state.candleSeries, state.ema20Series, state.ema50Series, state.ema200Series,
      state.bbUpperSeries, state.bbMidSeries, state.bbLowerSeries].forEach(function (s) {
      if (s) s.applyOptions({ priceFormat: f });
    });
  }
  function applyMacdPrecision(m) {
    var maxAbs = 0;
    if (m) {
      var start = Math.max(0, m.macd.length - 150);
      for (var i = start; i < m.macd.length; i++) {
        var vals = [m.macd[i], m.signal[i], m.hist[i]];
        for (var j = 0; j < 3; j++) if (vals[j] != null && Math.abs(vals[j]) > maxAbs) maxAbs = Math.abs(vals[j]);
      }
    }
    var p = maxAbs >= 50 ? 2 : (maxAbs >= 1 ? 3 : (maxAbs >= 0.01 ? 5 : 6));
    var f = { type: 'price', precision: p, minMove: 1 / Math.pow(10, p) };
    [state.macdHistSeries, state.macdLineSeries, state.macdSignalSeries].forEach(function (s) { if (s) s.applyOptions({ priceFormat: f }); });
  }
  function applyChartLocale() {
    var loc = { locale: chartLocale() };
    if (state.chart) state.chart.applyOptions({ localization: loc });
    if (state.rsiChart) state.rsiChart.applyOptions({ localization: loc });
    if (state.macdChart) state.macdChart.applyOptions({ localization: loc });
    if (state.chart2) state.chart2.applyOptions({ localization: loc });
  }

  function lineData(times, arr) {
    var out = [];
    if (!arr) return out;
    for (var i = 0; i < arr.length; i++) if (arr[i] != null) out.push({ time: times[i], value: arr[i] });
    return out;
  }
  var emaLineData = lineData;
  function histData(times, arr) {
    var out = [];
    if (!arr) return out;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] == null) continue;
      out.push({ time: times[i], value: arr[i], color: arr[i] >= 0 ? 'rgba(38,166,154,.72)' : 'rgba(239,83,80,.72)' });
    }
    return out;
  }

  function applySeriesData(kl) {
    var times = kl.map(function (c) { return c.time; });
    var a = analyze(kl);
    state.analysis = a;
    state.candleByTime = new Map();
    state.timeIndex = new Map();
    for (var i = 0; i < kl.length; i++) {
      state.candleByTime.set(kl[i].time, kl[i]);
      state.timeIndex.set(kl[i].time, i);
    }
    state.rsiByTime = a.rsiByTime;

    state.candleSeries.setData(kl.map(function (c) { return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }; }));
    state.volSeries.setData(kl.map(function (c) {
      return { time: c.time, value: c.volume, color: c.close >= c.open ? 'rgba(38,166,154,.48)' : 'rgba(239,83,80,.48)' };
    }));
    state.ema20Series.setData(lineData(times, a.ema20));
    state.ema50Series.setData(lineData(times, a.ema50));
    state.ema200Series.setData(lineData(times, a.ema200));
    state.rsiSeries.setData(lineData(times, a.rsiArr));

    /* 볼린저밴드 */
    state.bbUpperSeries.setData(lineData(times, a.bb.upper));
    state.bbMidSeries.setData(lineData(times, a.bb.mid));
    state.bbLowerSeries.setData(lineData(times, a.bb.lower));
    /* MACD */
    state.macdLineSeries.setData(lineData(times, a.macd.macd));
    state.macdSignalSeries.setData(lineData(times, a.macd.signal));
    state.macdHistSeries.setData(histData(times, a.macd.hist));
    applyMacdPrecision(a.macd);

    applyIndicatorVisibility();
    if (state.bbPrimitive) state.bbPrimitive.updateAllViews();
    updateRsiLabel(a.rsi != null ? a.rsi : null);
    updateMacdLabel(a.macd);
    updateFlowBar();
    updateLegend(null);

    var ts = state.chart.timeScale();
    ts.applyOptions({ barSpacing: 9, rightOffset: 5, timeVisible: state.tf !== '1d', secondsVisible: false });
    state.rsiChart.timeScale().applyOptions({ barSpacing: 9, rightOffset: 5 });
    state.macdChart.timeScale().applyOptions({ barSpacing: 9, rightOffset: 5 });
    ts.scrollToRealTime();
    requestAnimationFrame(function () {
      syncAllRanges();
    });
  }

  function applyIndicatorVisibility() {
    var ind = state.indicators;
    function vis(series, on) {
      if (!series) return;
      try { series.applyOptions({ visible: !!on }); } catch (e) {}
    }
    vis(state.ema20Series, ind.ema20);
    vis(state.ema50Series, ind.ema50);
    vis(state.ema200Series, ind.ema200);
    vis(state.bbUpperSeries, ind.bb);
    vis(state.bbMidSeries, ind.bb);
    vis(state.bbLowerSeries, ind.bb);
    vis(state.volSeries, ind.vol);
    if (state.chart) {
      state.chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.08, bottom: ind.vol ? 0.24 : 0.04 } });
    }
    var rsiPane = $('rsiPane'), macdPane = $('macdPane');
    if (rsiPane) rsiPane.hidden = !ind.rsi;
    if (macdPane) macdPane.hidden = !ind.macd;
    renderSrLines();
    if (state.bbPrimitive) state.bbPrimitive.updateAllViews();
    requestAnimationFrame(function () {
      try {
        if (ind.rsi && state.rsiChart) state.rsiChart.applyOptions({});
        if (ind.macd && state.macdChart) state.macdChart.applyOptions({});
      } catch (e) {}
      syncAllRanges();
    });
  }

  /* ── 자동 지지·저항선 (R1/R2 · S1/S2) ─────────────────────────────────── */
  function renderSrLines() {
    var cs = state.candleSeries, LC = state.LC;
    if (!cs) return;
    state.srLines.forEach(function (pl) { try { cs.removePriceLine(pl); } catch (e) {} });
    state.srLines = [];
    var a = state.analysis;
    state.srUpdatedAt = Date.now();
    if (!state.indicators.sr || !a || !a.sr || !LC) return;
    function add(price, color, title) {
      try {
        var pl = cs.createPriceLine({ price: price, color: color, lineWidth: 1, lineStyle: LC.LineStyle.Dashed, axisLabelVisible: true, title: title });
        state.srLines.push(pl);
      } catch (e) {}
    }
    var res = a.sr.res || [], sup = a.sr.sup || [];
    for (var i = 0; i < res.length; i++) add(res[i], 'rgba(239,83,80,.8)', 'R' + (i + 1));
    for (var j = 0; j < sup.length; j++) add(sup[j], 'rgba(38,166,154,.85)', 'S' + (j + 1));
  }

  /* ── 가로 지지선 긋기 · 전체 지우기 ───────────────────────────────────── */
  function addManualLine(price) {
    var cs = state.candleSeries, LC = state.LC;
    if (!cs || !LC) return;
    try {
      var pl = cs.createPriceLine({ price: price, color: '#f5c542', lineWidth: 1, lineStyle: LC.LineStyle.Solid, axisLabelVisible: true, title: '' });
      state.manualLines.push(pl);
    } catch (e) {}
  }
  function clearManualLines() {
    if (!state.candleSeries) return;
    state.manualLines.forEach(function (pl) { try { state.candleSeries.removePriceLine(pl); } catch (e) {} });
    state.manualLines = [];
  }
  function setDrawMode(on) {
    state.drawMode = !!on;
    var btn = $('vtHline'), hint = $('drawHint'), stage = $('chartStage');
    if (btn) {
      btn.classList.toggle('armed', state.drawMode);
      btn.setAttribute('aria-pressed', state.drawMode ? 'true' : 'false');
    }
    if (hint) hint.hidden = !state.drawMode;
    if (stage) stage.classList.toggle('drawing', state.drawMode);
    if (state.drawMode && !state.crosshair) setCrosshair(true);
  }

  function setCrosshair(on) {
    state.crosshair = !!on;
    var LC = state.LC;
    var mode = state.crosshair ? (LC ? LC.CrosshairMode.Normal : 0) : (LC ? LC.CrosshairMode.Hidden : 2);
    var cfg = {
      mode: mode,
      vertLine: { color: '#3d4a60', width: 1, style: 2, labelBackgroundColor: '#25324a' },
      horzLine: { color: '#3d4a60', width: 1, style: 2, labelBackgroundColor: '#25324a' }
    };
    [state.chart, state.rsiChart, state.macdChart, state.chart2].forEach(function (c) {
      if (c) { try { c.applyOptions({ crosshair: cfg }); } catch (e) {} }
    });
    var btn = $('vtCross');
    if (btn) {
      btn.classList.toggle('on', state.crosshair);
      btn.setAttribute('aria-pressed', state.crosshair ? 'true' : 'false');
    }
  }

  function setAutoScale(on) {
    state.autoScale = !!on;
    if (state.chart) { try { state.chart.priceScale('right').applyOptions({ autoScale: state.autoScale }); } catch (e) {} }
    var btn = $('vtAuto');
    if (btn) {
      btn.classList.toggle('on', state.autoScale);
      btn.setAttribute('aria-pressed', state.autoScale ? 'true' : 'false');
    }
  }

  function stampNow() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  /* 스크린샷: 메인(+RSI·MACD·2분할) 차트를 한 장의 PNG로 저장 */
  function takeScreenshot() {
    try {
      if (!state.chart || typeof state.chart.takeScreenshot !== 'function') { showToast(t('toastShotFail')); return; }
      var parts = [state.chart.takeScreenshot()];
      if (state.indicators.rsi && state.rsiChart && !$('rsiPane').hidden) parts.push(state.rsiChart.takeScreenshot());
      if (state.indicators.macd && state.macdChart && !$('macdPane').hidden) parts.push(state.macdChart.takeScreenshot());
      var w = parts[0].width, h = 0;
      parts.forEach(function (c) { h += c.height; });
      var secShot = null;
      if (state.split && state.chart2 && !$('paneSecond').hidden && typeof state.chart2.takeScreenshot === 'function') {
        try { secShot = state.chart2.takeScreenshot(); } catch (e) { secShot = null; }
      }
      var out = document.createElement('canvas');
      out.width = w + (secShot ? secShot.width : 0);
      out.height = Math.max(h, secShot ? secShot.height : 0);
      var ctx = out.getContext('2d');
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(0, 0, out.width, out.height);
      var y = 0;
      parts.forEach(function (c) { ctx.drawImage(c, 0, y); y += c.height; });
      if (secShot) ctx.drawImage(secShot, w, 0);
      /* 워터마크 (차트 위에 반투명 합성) */
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(232,236,243,0.10)';
      ctx.font = '900 ' + Math.max(22, Math.round(w * 0.05)) + 'px ui-monospace,Menlo,Consolas,monospace';
      ctx.fillText(pairOf(state.symbol) + ' · ' + state.tf, w / 2, parts[0].height * 0.46);
      ctx.fillStyle = 'rgba(53,224,255,0.34)';
      ctx.font = '800 ' + Math.max(9, Math.round(w * 0.011)) + 'px sans-serif';
      ctx.fillText('ORU ARCADE · LIVE', w / 2, parts[0].height * 0.46 + Math.round(w * 0.04));
      if (secShot) {
        ctx.fillStyle = 'rgba(232,236,243,0.10)';
        ctx.font = '900 ' + Math.max(18, Math.round(secShot.width * 0.05)) + 'px ui-monospace,Menlo,Consolas,monospace';
        ctx.fillText(pairOf(state.secondSymbol) + ' · ' + state.tf, w + secShot.width / 2, secShot.height * 0.46);
      }
      ctx.restore();

      var name = baseOf(state.symbol) + '-USDT_' + state.tf + '_' + stampNow() + '.png';
      var save = function (href, revoke) {
        var a = document.createElement('a');
        a.href = href;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revoke) setTimeout(function () { URL.revokeObjectURL(href); }, 4000);
        showToast(t('toastShotSaved'));
      };
      if (out.toBlob) {
        out.toBlob(function (blob) {
          if (!blob) { showToast(t('toastShotFail')); return; }
          save(URL.createObjectURL(blob), true);
        }, 'image/png');
      } else {
        save(out.toDataURL('image/png'), false);
      }
    } catch (e) {
      showToast(t('toastShotFail'));
    }
  }

  function toggleFullscreen() {
    var card = $('chartCard');
    if (!card) return;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        var ex = document.exitFullscreen || document.webkitExitFullscreen;
        if (ex) ex.call(document);
        return;
      }
      var rq = card.requestFullscreen || card.webkitRequestFullscreen;
      if (!rq) { showToast(t('toastFullFail')); return; }
      var pr = rq.call(card);
      if (pr && pr.catch) pr.catch(function () { showToast(t('toastFullFail')); });
    } catch (e) {
      showToast(t('toastFullFail'));
    }
  }
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function onFullscreenChange() {
    var btn = $('vtFull');
    if (btn) {
      btn.classList.toggle('on', isFullscreen());
      btn.setAttribute('aria-pressed', isFullscreen() ? 'true' : 'false');
    }
    requestAnimationFrame(function () {
      try {
        if (state.chart) state.chart.applyOptions({});
        if (state.rsiChart) state.rsiChart.applyOptions({});
        if (state.macdChart) state.macdChart.applyOptions({});
        syncAllRanges();
      } catch (e) {}
    });
  }

  function updateLegend(c) {
    var el = $('lgOhlc');
    if (!el) return;
    if (!c) c = state.candles.length ? state.candles[state.candles.length - 1] : null;
    if (!c) { el.textContent = 'O — H — L — C —'; return; }
    var d = state.precision;
    var pct = c.open ? (c.close - c.open) / c.open * 100 : 0;
    var cls = c.close >= c.open ? 'up' : 'down';
    el.innerHTML = 'O ' + fmtPrice(c.open, d) + '&nbsp; H ' + fmtPrice(c.high, d) + '&nbsp; L ' + fmtPrice(c.low, d) +
      '&nbsp; C <b class="' + cls + '">' + fmtPrice(c.close, d) + '</b> (' + fmtPct(pct) + ')';
  }
  function updateRsiLabel(v) {
    var el = $('rsiVal');
    if (!el) return;
    if (v === null || v === undefined) {
      var a = state.analysis;
      v = a ? a.rsi : null;
    }
    el.textContent = (v === null || v === undefined || !isFinite(v)) ? '—' : Number(v).toFixed(1);
  }
  function fmtInd(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var a = Math.abs(v);
    var dec = a >= 100 ? 2 : (a >= 1 ? 3 : (a >= 0.01 ? 4 : 6));
    return Number(v).toFixed(dec);
  }
  function updateMacdLabel(v) {
    var el = $('macdVal'), hEl = $('macdHistVal');
    if (!el) return;
    var a = state.analysis;
    if (v === undefined || v === null) v = a ? a.macd : null;
    if (!v) {
      el.textContent = '—';
      if (hEl) { hEl.textContent = ''; hEl.className = ''; }
      return;
    }
    el.textContent = (v.macdV == null ? '—' : fmtInd(v.macdV)) + ' / ' + (v.signalV == null ? '—' : fmtInd(v.signalV));
    if (hEl) {
      if (v.histV == null || !isFinite(v.histV)) { hEl.textContent = ''; hEl.className = ''; }
      else {
        hEl.textContent = 'H ' + (v.histV >= 0 ? '+' : '') + fmtInd(v.histV);
        hEl.className = v.histV >= 0 ? 'up' : 'down';
      }
    }
  }
  function updateFlowBar() {
    var a = state.analysis;
    var f = a && a.flow;
    var buyEl = $('flowBuyPct'), sellEl = $('flowSellPct'), bb = $('flowBuyBar'), sb = $('flowSellBar'), bar = $('flowBar');
    if (!buyEl || !sellEl) return;
    if (!f) {
      buyEl.textContent = '—'; sellEl.textContent = '—';
      if (bb) bb.style.width = '50%';
      if (sb) sb.style.width = '50%';
      if (bar) bar.removeAttribute('data-buy');
      return;
    }
    var bp = Math.max(0, Math.min(100, Math.round(f.buyPct)));
    var sp = 100 - bp;
    buyEl.textContent = bp + '%';
    sellEl.textContent = sp + '%';
    if (bb) bb.style.width = bp + '%';
    if (sb) sb.style.width = sp + '%';
    if (bar) {
      bar.setAttribute('data-buy', String(bp));
      bar.setAttribute('aria-label', t('flowAria') + ' · ' + t('flowBuy') + ' ' + bp + '% / ' + t('flowSell') + ' ' + sp + '%');
    }
  }

  function showOverlay(mode) {
    var ov = $('chartOverlay');
    if (!ov) return;
    ov.hidden = false;
    var sp = ov.querySelector('.spinner');
    if (sp) sp.style.display = mode === 'error' ? 'none' : '';
    $('overlayTxt').textContent = mode === 'error' ? t('chartError') : t('loadingChart');
    $('retryBtn').hidden = mode !== 'error';
  }
  function hideOverlay() { var ov = $('chartOverlay'); if (ov) ov.hidden = true; }

  /* ──────────────────────────────────────────────────────────────────────────
     7. 상태 표시 · 헤더 · 알림
     ────────────────────────────────────────────────────────────────────────── */
  function setSourceStatus(st) {
    state.sourceStatus = st;
    var badge = $('sourceBadge');
    if (!badge) return;
    badge.setAttribute('data-state', st);
    var pid = state.provider ? state.provider.id : 'binance';
    var key;
    if (st === 'live') key = pid === 'binance' ? 'sourceBinanceLive' : 'sourceBitgetLive';
    else if (st === 'polling') key = pid === 'binance' ? 'sourceBinancePoll' : 'sourceBitgetPoll';
    else if (st === 'reconnecting') key = 'sourceReconnecting';
    else if (st === 'offline') key = 'sourceOffline';
    else key = 'sourceConnecting';
    $('sourceTxt').textContent = t(key);
  }

  function showToast(text) {
    var el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.hidden = true; }, 4200);
  }

  function updateSymbolHeader() {
    var base = baseOf(state.symbol);
    $('symTitle').textContent = base + '/USDT';
    $('symSub').textContent = nameOf(base);
    var av = $('symAvatar');
    av.textContent = glyphOf(base);
    av.style.background = gradientFor(base);
    var label = base + '/USDT · ' + state.tf;
    $('lgSym').textContent = label;
    var wm = $('wmMain');
    if (wm) wm.textContent = label;
    var fs = $('flowSym');
    if (fs) fs.textContent = base + '/USDT';
  }

  function renderHeaderPrice(force) {
    var tk = state.tickers.get(state.symbol);
    if (!tk || !tk.last) return;
    var priceEl = $('livePrice');
    var chgEl = $('liveChange');
    var prev = state.lastPrice;
    priceEl.textContent = fmtPrice(tk.last, state.precision);
    if (force !== true && prev !== null && tk.last !== prev) {
      priceEl.classList.remove('flash-up', 'flash-down');
      void priceEl.offsetWidth;
      priceEl.classList.add(tk.last > prev ? 'flash-up' : 'flash-down');
      clearTimeout(state.flashTimer);
      state.flashTimer = setTimeout(function () { priceEl.classList.remove('flash-up', 'flash-down'); }, 700);
    }
    state.lastPrice = tk.last;
    chgEl.textContent = fmtPct(tk.changePct);
    chgEl.style.color = tk.changePct >= 0 ? '#26c9b8' : '#ff6f6c';
    $('statHigh').textContent = fmtPrice(tk.high, state.precision);
    $('statLow').textContent = fmtPrice(tk.low, state.precision);
    $('statVol').textContent = fmtVol(tk.quoteVolume);
  }

  /* ──────────────────────────────────────────────────────────────────────────
     8. 시세 병합 · 유니버스
     ────────────────────────────────────────────────────────────────────────── */
  function mergeTickers(data, isFull) {
    if (isFull && data && !Array.isArray(data)) {
      var m = new Map();
      Object.keys(data).forEach(function (k) { m.set(k, data[k]); });
      if (m.size) state.tickers = m;
    } else if (Array.isArray(data)) {
      for (var i = 0; i < data.length; i++) {
        var tk = data[i];
        if (!tk || !tk.symbol) continue;
        var cur = state.tickers.get(tk.symbol);
        if (cur) { cur.last = tk.last; cur.high = tk.high; cur.low = tk.low; cur.quoteVolume = tk.quoteVolume; cur.changePct = tk.changePct; if (tk.open) cur.open = tk.open; }
        else state.tickers.set(tk.symbol, tk);
      }
    }
    state.tickersDirty = true;
    if (!state.universe.length || Date.now() - state.lastUniverseBuild > 15000) rebuildUniverse();
  }
  function mergeTicker(tk) {
    if (!tk || !tk.symbol) return;
    var cur = state.tickers.get(tk.symbol);
    if (cur) {
      cur.last = tk.last; cur.high = tk.high; cur.low = tk.low; cur.quoteVolume = tk.quoteVolume || cur.quoteVolume;
      if (tk.changePct !== undefined) cur.changePct = tk.changePct;
    } else state.tickers.set(tk.symbol, tk);
    state.tickersDirty = true;
  }
  function isStableLike(tk, base) {
    if (EXCLUDED[base]) return true;
    /* 이름이 목록에 없더라도 $1 부근에서 24시간 변동이 거의 없는 페그 코인은 제외 */
    if (tk.last >= 0.9 && tk.last <= 1.1 && tk.low > 0 && tk.high > 0) {
      var range = (tk.high - tk.low) / tk.low * 100;
      if (range < 0.15 && Math.abs(tk.changePct) < 0.15) return true;
    }
    return false;
  }
  function rebuildUniverse() {
    var arr = [];
    state.tickers.forEach(function (tk) {
      if (!tk || !tk.symbol || tk.symbol.slice(-4) !== 'USDT') return;
      var base = baseOf(tk.symbol);
      if (!base || isStableLike(tk, base)) return;
      if (!(tk.last > 0) || !(tk.quoteVolume > 50000)) return;
      arr.push(tk);
    });
    arr.sort(function (a, b) { return b.quoteVolume - a.quoteVolume; });
    var wasEmpty = !state.allUsdt.length;
    state.allUsdt = arr;
    state.universe = arr.slice(0, Math.max(CFG.scanner.universeSize, 40)).map(function (x) { return x.symbol; });
    state.lastUniverseBuild = Date.now();
    if (wasEmpty && state.symModalOpen) renderSymbolList($('symSearch').value);
  }

  /* ──────────────────────────────────────────────────────────────────────────
     9. 차트 로드 · 실시간 캔들
     ────────────────────────────────────────────────────────────────────────── */
  function closeKlineStream() {
    if (state.streams.kline) { try { state.streams.kline.close(); } catch (e) {} state.streams.kline = null; }
  }
  function closeMarketStream() {
    if (state.streams.market) { try { state.streams.market.close(); } catch (e) {} state.streams.market = null; }
  }

  function loadChart(symbol, tf) {
    var seq = ++state.chartSeq;
    showOverlay('loading');
    closeKlineStream();
    if (!state.provider) { showOverlay('error'); return Promise.resolve(); }
    var prov = state.provider;
    return prov.fetchKlines(symbol, tf, 500).then(function (kl) {
      if (seq !== state.chartSeq) return;
      if (!kl || kl.length < 5) throw new Error('empty');
      kl.sort(function (a, b) { return a.time - b.time; });
      /* 중복 시간 제거 */
      var clean = [kl[0]];
      for (var i = 1; i < kl.length; i++) {
        if (kl[i].time === clean[clean.length - 1].time) clean[clean.length - 1] = kl[i];
        else if (kl[i].time > clean[clean.length - 1].time) clean.push(kl[i]);
      }
      state.candles = clean;
      state.precision = decimalsFor(clean[clean.length - 1].close);
      applyPrecision();
      applySeriesData(clean);
      hideOverlay();
      startKlineStream(symbol, tf, seq, prov);
      updateSymbolHeader();
      state.lastPrice = null;
      renderHeaderPrice(true);
      updateAiBrief();
    }).catch(function (e) {
      if (seq !== state.chartSeq) return;
      showOverlay('error');
    });
  }

  function startKlineStream(symbol, tf, seq, prov) {
    state.streams.kline = prov.connectKlines(symbol, tf, {
      onCandle: function (c) {
        if (seq !== state.chartSeq) return;
        handleLiveCandle(c);
      },
      onTicker: function (tk) {
        if (seq !== state.chartSeq) return;
        mergeTicker(tk);
      },
      onStatus: function (st) {
        if (seq === state.chartSeq && prov === state.provider) setSourceStatus(st);
      },
      onFail: function () {
        if (seq === state.chartSeq) handleProviderFail(prov);
      }
    });
  }

  function handleLiveCandle(c) {
    var arr = state.candles;
    if (!arr.length || !c) return;
    var last = arr[arr.length - 1];
    if (c.time < last.time) return;
    if (c.time === last.time) {
      arr[arr.length - 1] = { time: last.time, open: last.open, high: c.high, low: c.low, close: c.close, volume: c.volume };
    } else {
      arr.push({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume });
      if (arr.length > 800) arr.shift();
    }
    var cur = arr[arr.length - 1];
    state.candleSeries.update({ time: cur.time, open: cur.open, high: cur.high, low: cur.low, close: cur.close });
    state.volSeries.update({ time: cur.time, value: cur.volume, color: cur.close >= cur.open ? 'rgba(38,166,154,.48)' : 'rgba(239,83,80,.48)' });
    state.candleByTime.set(cur.time, cur);
    if (!state.timeIndex) state.timeIndex = new Map();
    state.timeIndex.set(cur.time, arr.length - 1);
    var tk = state.tickers.get(state.symbol);
    if (tk) { tk.last = cur.close; if (cur.high > tk.high) tk.high = cur.high; if (cur.low < tk.low) tk.low = cur.low; }
    state.tickersDirty = true;
    updateLegend(null);
    scheduleIndicatorRefresh();
  }

  function scheduleIndicatorRefresh() {
    if (state.indicatorTimer) return;
    state.indicatorTimer = setTimeout(function () {
      state.indicatorTimer = null;
      liveRecompute();
    }, 380);
  }
  function liveRecompute() {
    var arr = state.candles;
    if (!arr.length || !state.analysis) return;
    var a = analyze(arr);
    state.analysis = a;
    state.rsiByTime = a.rsiByTime;
    var n = arr.length;
    var lastT = arr[n - 1].time;
    var ind = state.indicators;
    /* EMA 마지막 값 업데이트 (숨김 상태면 데이터 갱신 생략) */
    if (ind.ema20 && state.ema20Series && a.ema20[n - 1] != null) state.ema20Series.update({ time: lastT, value: a.ema20[n - 1] });
    if (ind.ema50 && state.ema50Series && a.ema50[n - 1] != null) state.ema50Series.update({ time: lastT, value: a.ema50[n - 1] });
    if (ind.ema200 && state.ema200Series && a.ema200[n - 1] != null) state.ema200Series.update({ time: lastT, value: a.ema200[n - 1] });
    if (ind.rsi && state.rsiSeries && a.rsiArr[n - 1] != null) state.rsiSeries.update({ time: lastT, value: a.rsiArr[n - 1] });
    /* 볼린저밴드 */
    if (ind.bb) {
      if (state.bbUpperSeries && a.bb.upperV != null) state.bbUpperSeries.update({ time: lastT, value: a.bb.upperV });
      if (state.bbMidSeries && a.bb.midV != null) state.bbMidSeries.update({ time: lastT, value: a.bb.midV });
      if (state.bbLowerSeries && a.bb.lowerV != null) state.bbLowerSeries.update({ time: lastT, value: a.bb.lowerV });
    }
    /* MACD */
    if (ind.macd) {
      if (state.macdLineSeries && a.macd.macdV != null) state.macdLineSeries.update({ time: lastT, value: a.macd.macdV });
      if (state.macdSignalSeries && a.macd.signalV != null) state.macdSignalSeries.update({ time: lastT, value: a.macd.signalV });
      if (state.macdHistSeries && a.macd.histV != null) state.macdHistSeries.update({ time: lastT, value: a.macd.histV, color: a.macd.histV >= 0 ? 'rgba(38,166,154,.72)' : 'rgba(239,83,80,.72)' });
    }
    updateRsiLabel(a.rsi != null ? a.rsi : null);
    updateMacdLabel(a.macd);
    updateFlowBar();
    if (state.bbPrimitive) state.bbPrimitive.updateAllViews();
    /* S/R: 틱마다 다시 그리지 않고 5초 이상 지났을 때만 재계산 */
    if (ind.sr && (!state.srUpdatedAt || Date.now() - state.srUpdatedAt > 5000)) renderSrLines();
    updateAiBrief();
  }

  /* ──────────────────────────────────────────────────────────────────────────
     10. AI 보조 브리핑
     ────────────────────────────────────────────────────────────────────────── */
  function updateAiBrief() {
    var a = state.analysis;
    if (!a) return;
    var badgesEl = $('aiBadges'), sumEl = $('aiSummary');
    if (!badgesEl || !sumEl) return;

    var trendKey = 'vTrend' + cap(a.trend);
    var trendTone = (a.trend === 'strongBull' || a.trend === 'bull') ? 'up' : ((a.trend === 'strongBear' || a.trend === 'bear') ? 'down' : 'neutral');
    var rsiKey = 'vRsi' + cap(a.rsiState);
    var rsiTone = a.rsiState === 'overbought' ? 'down' : (a.rsiState === 'oversold' ? 'up' : (a.rsiState === 'bull' ? 'up' : (a.rsiState === 'bear' ? 'down' : 'neutral')));
    var adxKey = 'vAdx' + cap(a.adxState);
    var adxTone = a.adxState === 'strong' ? 'up' : 'neutral';
    var boxKey = 'vBox' + cap(a.boxState);
    var boxBadge = a.boxState === 'in' ? t('vBoxInBadge', { v: (a.rangePct != null ? a.rangePct.toFixed(1) : '—') }) : t(boxKey);
    var boxStateTxt = t(boxKey);
    var boxTone = a.boxState === 'in' ? 'box' : (a.boxState === 'breakUp' ? 'up' : (a.boxState === 'breakDown' ? 'down' : 'neutral'));
    var volVal = a.volRatio != null ? t('vVol', { v: a.volRatio.toFixed(2) }) : '—';
    var volTone = a.volRatio != null && a.volRatio >= 1.5 ? 'warn' : 'neutral';

    var items = [
      { label: t('bTrend'), value: t(trendKey), tone: trendTone },
      { label: t('bRsi'), value: (a.rsi != null ? a.rsi.toFixed(1) + ' · ' : '') + t(rsiKey), tone: rsiTone },
      { label: t('bAdx'), value: (a.adx != null ? a.adx.toFixed(1) + ' · ' : '') + t(adxKey), tone: adxTone },
      { label: t('bBox'), value: boxBadge, tone: boxTone },
      { label: t('bVol'), value: volVal, tone: volTone }
    ];
    badgesEl.innerHTML = items.map(function (b) {
      return '<span class="badge ' + b.tone + '"><b>' + esc(b.label) + '</b>' + esc(b.value) + '</span>';
    }).join('');

    sumEl.textContent = t('summaryTpl', {
      sym: pairOf(state.symbol), tf: state.tf,
      trend: t(trendKey), rsi: a.rsi != null ? a.rsi.toFixed(1) : '—', rsiState: t(rsiKey),
      adx: a.adx != null ? a.adx.toFixed(1) : '—', adxState: t(adxKey),
      range: a.rangePct != null ? a.rangePct.toFixed(1) : '—', boxState: boxStateTxt,
      vol: a.volRatio != null ? a.volRatio.toFixed(2) : '—'
    });
  }

  /* ──────────────────────────────────────────────────────────────────────────
     11. 스캐너
     ────────────────────────────────────────────────────────────────────────── */
  function renderScannerMeta() {
    var el = $('scMeta');
    if (!el) return;
    if (!state.universe.length) { el.textContent = t('scMetaLoading'); return; }
    var sc = state.scanner;
    if (sc.running) { el.textContent = t('scMetaComputing', { n: sc.total, done: sc.progress }); return; }
    el.textContent = t('scMetaReady', { n: sc.total || Math.min(state.universe.length, CFG.scanner.universeSize) });
    var upEl = $('scUpdated');
    if (upEl) {
      if (sc.updatedAt) upEl.textContent = t('scUpdated', { time: fmtTime(sc.updatedAt) });
      else upEl.textContent = '—';
    }
  }

  function refreshScanner(force) {
    if (state.scanner.running || !state.provider) return;
    var syms = state.universe.slice(0, CFG.scanner.universeSize);
    if (!syms.length) { renderScannerMeta(); return; }
    if (!force && state.scanner.updatedAt && Date.now() - state.scanner.updatedAt < (CFG.scanner.refreshSec || 120) * 1000) return;
    var prov = state.provider;
    var sc = state.scanner;
    sc.running = true; sc.progress = 0; sc.total = syms.length;
    var spin = $('scRefresh'); if (spin) spin.classList.add('is-spinning');
    renderScannerMeta();
    var results = new Map();
    var idx = 0;
    var concurrency = prov.id === 'bitget' ? 2 : 4;
    function worker() {
      var p = Promise.resolve();
      function step() {
        if (idx >= syms.length) return p;
        if (prov !== state.provider) return p;
        var s = syms[idx++];
        return prov.fetchKlines(s, '1h', 120).then(function (kl) {
          if (!kl || kl.length < 50) return;
          var closes = kl.map(function (c) { return c.close; });
          var n = kl.length;
          var rArr = rsiSeries(closes, 14);
          var rsi = rArr[n - 1];
          var aa = adxAndAtr(kl, 14);
          var adx = aa.adx;
          var prior = kl.slice(n - 25, n - 1);
          var hi = -Infinity, lo = Infinity;
          for (var i = 0; i < prior.length; i++) { if (prior[i].high > hi) hi = prior[i].high; if (prior[i].low < lo) lo = prior[i].low; }
          var rangePct = lo > 0 ? (hi - lo) / lo * 100 : null;
          var last = kl[n - 1].close;
          var box = rangePct != null && rangePct <= CFG.scanner.boxRangePct && adx != null && adx < CFG.scanner.boxAdxMax && last <= hi && last >= lo;
          results.set(s, { rsi: rsi, adx: adx, rangePct: rangePct, box: box });
        }).catch(function () {}).then(function () {
          sc.progress++;
          if (sc.progress % 4 === 0 || sc.progress === syms.length) renderScannerMeta();
          return sleep(prov.id === 'bitget' ? 90 : 30).then(step);
        });
      }
      return step();
    }
    var workers = [];
    for (var w = 0; w < concurrency; w++) workers.push(worker());
    Promise.all(workers).then(function () {
      if (prov !== state.provider) return;
      sc.data = results;
      sc.updatedAt = Date.now();
      sc.counts = null;
      sc.running = false;
      if (spin) spin.classList.remove('is-spinning');
      renderScannerMeta();
      renderScanner(true);
    });
  }

  function scannerCounts() {
    var counts = { gainers: 0, losers: 0, overbought: 0, oversold: 0, box: 0, all: state.universe.length };
    counts.gainers = Math.min(12, state.universe.length);
    counts.losers = Math.min(12, state.universe.length);
    state.scanner.data.forEach(function (d) {
      if (d.rsi != null && d.rsi >= CFG.scanner.rsiOverbought) counts.overbought++;
      if (d.rsi != null && d.rsi <= CFG.scanner.rsiOversold) counts.oversold++;
      if (d.box) counts.box++;
    });
    return counts;
  }

  function renderScanner(force) {
    var listEl = $('scList');
    if (!listEl) return;
    var tab = state.selectedTab;
    var tickers = state.tickers;
    var data = state.scanner.data;
    var uni = state.universe;
    var counts = scannerCounts();
    ['gainers', 'losers', 'overbought', 'oversold', 'box', 'all'].forEach(function (k) {
      var c = $('cnt-' + k);
      if (c) c.textContent = String(counts[k]);
    });

    if (!uni.length) {
      listEl.innerHTML = '<div class="sc-empty">' + esc(t('scMetaLoading')) + '</div>';
      return;
    }

    function chgOf(s) { var tk = tickers.get(s); return tk ? tk.changePct : -9999; }
    var rows = [];
    if (tab === 'gainers' || tab === 'losers' || tab === 'all') {
      var list = uni.slice();
      if (tab === 'all') { list = list.slice(0, 15); }
      else {
        list.sort(function (a, b) { return tab === 'gainers' ? chgOf(b) - chgOf(a) : chgOf(a) - chgOf(b); });
        list = list.slice(0, 12);
      }
      rows = list.map(function (sym) { return { sym: sym, d: data.get(sym) || null, mode: tab }; });
    } else {
      var arr = [];
      data.forEach(function (d, sym) {
        if (tab === 'overbought' && d.rsi != null && d.rsi >= CFG.scanner.rsiOverbought) arr.push({ sym: sym, d: d });
        else if (tab === 'oversold' && d.rsi != null && d.rsi <= CFG.scanner.rsiOversold) arr.push({ sym: sym, d: d });
        else if (tab === 'box' && d.box) arr.push({ sym: sym, d: d });
      });
      if (tab === 'overbought') arr.sort(function (a, b) { return b.d.rsi - a.d.rsi; });
      if (tab === 'oversold') arr.sort(function (a, b) { return a.d.rsi - b.d.rsi; });
      if (tab === 'box') arr.sort(function (a, b) { return (a.d.adx || 0) - (b.d.adx || 0); });
      rows = arr.map(function (x) { x.mode = tab; return x; });
    }

    if (!rows.length) {
      var msg;
      if (state.scanner.running) msg = t('scMetaComputing', { n: state.scanner.total, done: state.scanner.progress });
      else if (tab === 'overbought') msg = t('scEmptyOverbought', { ob: CFG.scanner.rsiOverbought });
      else if (tab === 'oversold') msg = t('scEmptyOversold', { os: CFG.scanner.rsiOversold });
      else if (tab === 'box') msg = t('scEmptyBox', { adx: CFG.scanner.boxAdxMax, pct: CFG.scanner.boxRangePct });
      else msg = t('scEmptyDefault');
      listEl.innerHTML = '<div class="sc-empty">' + esc(msg) + '</div>';
      return;
    }

    var prevScroll = listEl.scrollTop;
    var activeSym = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-symbol');
    var html = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], sym = r.sym, d = r.d;
      var base = baseOf(sym);
      var tk = tickers.get(sym);
      var px = tk ? tk.last : null;
      var chg = tk ? tk.changePct : null;
      var chgCls = chg == null ? 'flat' : (chg >= 0 ? 'up' : 'down');
      var flashCls = '';
      if (px != null) {
        var prevPx = state.prevRowPx.get(sym);
        if (prevPx != null && px !== prevPx) flashCls = px > prevPx ? ' flash-up' : ' flash-down';
        state.prevRowPx.set(sym, px);
      }
      var sub = nameOf(base);
      var tag = '';
      if (d) {
        if (d.rsi != null) sub += ' · RSI ' + d.rsi.toFixed(1);
        if (r.mode === 'overbought') tag = '<span class="r-tag ob">' + esc(t('tabOverbought')) + '</span>';
        else if (r.mode === 'oversold') tag = '<span class="r-tag os">' + esc(t('tabOversold')) + '</span>';
        else if (r.mode === 'box' && d.adx != null) tag = '<span class="r-tag box">ADX ' + d.adx.toFixed(1) + ' · ' + (d.rangePct != null ? d.rangePct.toFixed(1) : '—') + '%</span>';
      }
      html += '<button type="button" class="sc-row' + (sym === state.symbol ? ' is-active' : '') + '" data-symbol="' + esc(sym) + '" role="option" aria-selected="' + (sym === state.symbol ? 'true' : 'false') + '">' +
        '<span class="r-left"><strong>' + esc(base) + '<span>/USDT</span></strong><small>' + esc(sub) + tag + '</small></span>' +
        '<span class="r-right"><strong class="r-px' + flashCls + '">' + (px != null ? fmtPrice(px) : '—') + '</strong><small class="r-chg ' + chgCls + '">' + fmtPct(chg) + '</small></span>' +
        '</button>';
    }
    listEl.innerHTML = html;
    listEl.scrollTop = prevScroll;
    if (activeSym) {
      var again = listEl.querySelector('.sc-row[data-symbol="' + activeSym + '"]');
      if (again) again.focus();
    }
  }

  /* ──────────────────────────────────────────────────────────────────────────
     12. 종목 검색 모달
     ────────────────────────────────────────────────────────────────────────── */
  function renderQuickChips() {
    var wrap = $('quickChips');
    if (!wrap) return;
    wrap.innerHTML = QUICK.map(function (sym) {
      return '<button type="button" class="chip" data-symbol="' + sym + '">' + baseOf(sym) + '</button>';
    }).join('');
  }

  function renderSymbolList(query) {
    var listEl = $('symList');
    if (!listEl) return;
    if (!state.allUsdt.length) {
      listEl.innerHTML = '<div class="list-msg">' + esc(t('listLoading')) + '</div>';
      return;
    }
    var q = (query || '').trim().toLowerCase();
    var items = state.allUsdt;
    if (q) {
      items = items.filter(function (tk) {
        var base = baseOf(tk.symbol);
        return tk.symbol.toLowerCase().indexOf(q) !== -1 || base.toLowerCase().indexOf(q) !== -1 ||
          (KO_NAMES[base] || '').toLowerCase().indexOf(q) !== -1 || (EN_NAMES[base] || '').toLowerCase().indexOf(q) !== -1;
      });
    }
    items = items.slice(0, 60);
    if (!items.length) {
      listEl.innerHTML = '<div class="list-msg">' + esc(t('listEmpty')) + '</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var tk = items[i], base = baseOf(tk.symbol);
      var chgCls = tk.changePct >= 0 ? 'up' : 'down';
      html += '<button type="button" class="sym-row" role="option" data-symbol="' + esc(tk.symbol) + '">' +
        '<span class="s-left"><strong>' + esc(base) + '/USDT</strong><small>' + esc(nameOf(base)) + ' · Vol ' + fmtVol(tk.quoteVolume) + '</small></span>' +
        '<span class="s-right"><strong>' + fmtPrice(tk.last) + '</strong><small class="r-chg ' + chgCls + '">' + fmtPct(tk.changePct) + '</small></span>' +
        '</button>';
    }
    listEl.innerHTML = html;
  }

  /* ──────────────────────────────────────────────────────────────────────────
     13. 모달 · 언어
     ────────────────────────────────────────────────────────────────────────── */
  function anyModalOpen() { return !$('symbolModal').hidden; }
  function openModal(id) {
    var m = $(id);
    if (!m) return;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    if (id === 'symbolModal') {
      state.symModalOpen = true;
      $('symbolBtn').setAttribute('aria-expanded', 'true');
      renderSymbolList('');
      $('symSearch').value = '';
      setTimeout(function () { try { $('symSearch').focus(); } catch (e) {} }, 40);
    }
  }
  function closeModal(id) {
    var m = $(id);
    if (!m) return;
    m.hidden = true;
    if (id === 'symbolModal') { state.symModalOpen = false; $('symbolBtn').setAttribute('aria-expanded', 'false'); }
    if (!anyModalOpen()) document.body.style.overflow = '';
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.title = t('docTitle');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('metaDesc'));
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      el.textContent = t(k);
    });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-title]').forEach(function (el) { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    $$('.lang-btn').forEach(function (b) {
      var on = b.getAttribute('data-lang') === state.lang;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    applyChartLocale();
    updateSymbolHeader();
    renderHeaderPrice(true);
    updateAiBrief();
    renderScannerMeta();
    renderScanner(true);
    if (state.symModalOpen) renderSymbolList($('symSearch').value);
    setSourceStatus(state.sourceStatus);
    if (state.analysis) updateLegend(null);
    updateRsiLabel(null);
    updateMacdLabel(null);
    updateFlowBar();
    updateSecondaryLegend();
  }

  function setLang(lang) {
    if (lang !== 'ko' && lang !== 'en') return;
    if (state.lang === lang) return;
    state.lang = lang;
    try { localStorage.setItem('oru_chart_lang', lang); } catch (e) {}
    applyI18n();
    syncUrl();
  }

  /* ──────────────────────────────────────────────────────────────────────────
     14. 종목/타임프레임 변경 · 프로바이더 전환
     ────────────────────────────────────────────────────────────────────────── */
  function selectSymbol(sym, opts) {
    if (!sym) return;
    sym = String(sym).toUpperCase();
    if (sym.slice(-4) !== 'USDT') sym = sym + 'USDT';
    state.symbol = sym;
    closeModal('symbolModal');
    updateSymbolHeader();
    state.lastPrice = null;
    renderHeaderPrice(true);
    syncUrl();
    renderScanner(true);
    loadChart(sym, state.tf);
    if (state.split) {
      state.secondSymbol = secondaryFor(sym);
      updateSecondaryLegend();
      loadSecondary();
    }
    if (opts && opts.fromScanner && window.innerWidth <= 1080) {
      var stage = $('chartStage');
      if (stage && stage.scrollIntoView) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function setTf(tf) {
    if (TFS.indexOf(tf) === -1 || tf === state.tf) return;
    state.tf = tf;
    $$('.tf-group button').forEach(function (b) {
      var on = b.getAttribute('data-tf') === tf;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    updateSymbolHeader();
    syncUrl();
    loadChart(state.symbol, state.tf);
    if (state.split) loadSecondary();
  }

  function syncUrl() {
    try {
      var p = new URLSearchParams(location.search);
      p.set('symbol', state.symbol);
      p.set('tf', state.tf);
      if (state.lang === 'en') p.set('lang', 'en'); else p.delete('lang');
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    } catch (e) {}
  }

  function handleProviderFail(prov) {
    if (prov !== state.provider || state.switching) return;
    failoverProvider(prov);
  }

  function failoverProvider(fromProv) {
    if (state.switching) return;
    state.switching = true;
    closeKlineStream();
    closeMarketStream();
    var other = fromProv.id === 'binance' ? makeBitgetProvider(CFG.data.bitget) : makeBinanceProvider(CFG.data.binance);
    setSourceStatus('reconnecting');
    other.test().then(function () {
      state.provider = other;
      state.tickers = new Map();
      state.universe = [];
      state.allUsdt = [];
      state.scanner.data = new Map();
      state.scanner.updatedAt = null;
      state.switching = false;
      showToast(t(other.id === 'bitget' ? 'toastSwitchedBitget' : 'toastSwitchedBinance'));
      return other.fetchTickers().then(function (map) {
        mergeTickers(map, true);
        initMarketStream();
        var p = loadChart(state.symbol, state.tf);
        refreshScanner(true);
        if (state.split) { state.secondSymbol = secondaryFor(state.symbol); loadSecondary(); }
        return p;
      }, function () {
        return loadChart(state.symbol, state.tf);
      });
    }, function () {
      state.switching = false;
      setSourceStatus('offline');
      scheduleReconnect();
    });
  }

  function scheduleReconnect() {
    if (state.reconnectTimer) return;
    state.reconnectTimer = setTimeout(function () {
      state.reconnectTimer = null;
      if (state.provider && state.sourceStatus !== 'offline') return;
      connectProvider().then(function (ok) {
        if (!ok) { scheduleReconnect(); return; }
        setSourceStatus('loading');
        return state.provider.fetchTickers().then(function (map) {
          mergeTickers(map, true);
        }, function () {}).then(function () {
          initMarketStream();
          return loadChart(state.symbol, state.tf);
        }).then(function () {
          refreshScanner(true);
        });
      });
    }, 12000);
  }

  function connectProvider() {
    var b = makeBinanceProvider(CFG.data.binance);
    var g = makeBitgetProvider(CFG.data.bitget);
    return b.test().then(function () { state.provider = b; return true; }, function () {
      return g.test().then(function () { state.provider = g; return true; }, function () { return false; });
    });
  }

  function initMarketStream() {
    closeMarketStream();
    var prov = state.provider;
    if (!prov) return;
    state.streams.market = prov.connectMarket({
      onTickers: function (data, isFull) { if (prov === state.provider) mergeTickers(data, isFull); },
      onStatus: function (st) { if (prov === state.provider) setSourceStatus(st); },
      onFail: function () { handleProviderFail(prov); }
    });
  }

  /* ──────────────────────────────────────────────────────────────────────────
     15. 주기 tick (1초): 헤더 가격 · 스캐너 실시간 갱신
     ────────────────────────────────────────────────────────────────────────── */
  function onTick() {
    if (!state.tickersDirty) return;
    state.tickersDirty = false;
    renderHeaderPrice();
    renderScanner();
    if (state.split) refreshSecondaryTick();
  }

  /* ──────────────────────────────────────────────────────────────────────────
     16. 이벤트 바인딩
     ────────────────────────────────────────────────────────────────────────── */
  function bindEvents() {
    $('symbolBtn').addEventListener('click', function () { openModal('symbolModal'); });

    $('symSearch').addEventListener('input', function () {
      var v = this.value;
      clearTimeout(this._t);
      this._t = setTimeout(function () { renderSymbolList(v); }, 100);
    });
    $('symList').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.sym-row') : null;
      if (row) selectSymbol(row.getAttribute('data-symbol'));
    });
    $('quickChips').addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.chip') : null;
      if (chip) selectSymbol(chip.getAttribute('data-symbol'));
    });

    $$('.modal').forEach(function (m) {
      m.addEventListener('click', function (e) { if (e.target === m) closeModal(m.id); });
    });
    $$('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(b.getAttribute('data-close')); });
    });
    $$('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });

    $$('.tf-group button').forEach(function (b) {
      b.addEventListener('click', function () { setTf(b.getAttribute('data-tf')); });
    });

    $$('.ind-group .ind').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-ind');
        if (!(k in state.indicators)) return;
        state.indicators[k] = !state.indicators[k];
        b.classList.toggle('on', state.indicators[k]);
        b.setAttribute('aria-pressed', state.indicators[k] ? 'true' : 'false');
        applyIndicatorVisibility();
      });
    });

    /* 좌측 미니 툴바 */
    if ($('vtCross')) $('vtCross').addEventListener('click', function () { setCrosshair(!state.crosshair); });
    if ($('vtHline')) $('vtHline').addEventListener('click', function () { setDrawMode(!state.drawMode); });
    if ($('vtClear')) $('vtClear').addEventListener('click', function () {
      var hadManual = state.manualLines.length > 0;
      clearManualLines();
      if (state.drawMode) setDrawMode(false);
      if (hadManual) showToast(t('toastSrCleared'));
    });
    if ($('vtAuto')) $('vtAuto').addEventListener('click', function () { setAutoScale(!state.autoScale); });
    if ($('vtShot')) $('vtShot').addEventListener('click', function () { takeScreenshot(); });
    if ($('vtFull')) $('vtFull').addEventListener('click', function () { toggleFullscreen(); });
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    /* 2분할 비교 차트 */
    if ($('splitBtn')) $('splitBtn').addEventListener('click', function () { setSplit(!state.split); });
    if ($('swapBtn')) $('swapBtn').addEventListener('click', function () { swapSplitSymbols(); });

    $$('.sc-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.selectedTab = b.getAttribute('data-tab');
        $$('.sc-tabs button').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderScanner(true);
      });
    });

    $('scList').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.sc-row') : null;
      if (row) selectSymbol(row.getAttribute('data-symbol'), { fromScanner: true });
    });

    $('scRefresh').addEventListener('click', function () {
      if (state.scanner.running) return;
      refreshScanner(true);
    });

    $('retryBtn').addEventListener('click', function () {
      showOverlay('loading');
      var start = state.provider ? Promise.resolve(true) : connectProvider();
      start.then(function (ok) {
        if (!ok) { setSourceStatus('offline'); showOverlay('error'); scheduleReconnect(); return; }
        if (!state.streams.market) initMarketStream();
        loadChart(state.symbol, state.tf);
        if (!state.scanner.updatedAt) refreshScanner(true);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.drawMode) { setDrawMode(false); return; }
        if (!$('symbolModal').hidden) closeModal('symbolModal');
        return;
      }
      if (e.key === '/' && !anyModalOpen()) {
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        openModal('symbolModal');
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && state.bootDone && state.provider) {
        state.provider.fetchTickers().then(function (map) { mergeTickers(map, true); }, function () {});
        if (!state.scanner.running) refreshScanner(false);
      }
    });
  }

  /* ──────────────────────────────────────────────────────────────────────────
     17. 초기화
     ────────────────────────────────────────────────────────────────────────── */
  function loadPrefs() {
    var params = new URLSearchParams(location.search);
    var lang = params.get('lang');
    if (lang !== 'ko' && lang !== 'en') {
      try { lang = localStorage.getItem('oru_chart_lang'); } catch (e) {}
    }
    if (lang !== 'ko' && lang !== 'en') {
      lang = (navigator.language || 'ko').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';
    }
    state.lang = lang;

    var tf = params.get('tf');
    if (tf && TFS.indexOf(tf) !== -1) state.tf = tf;
    var sym = params.get('symbol');
    if (sym) {
      sym = sym.toUpperCase();
      if (sym.slice(-4) !== 'USDT') sym += 'USDT';
      if (/^[A-Z0-9]{2,16}USDT$/.test(sym)) state.symbol = sym;
    }
    $$('.tf-group button').forEach(function (b) {
      var on = b.getAttribute('data-tf') === state.tf;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function boot() {
    loadPrefs();
    setSourceStatus('loading');
    showOverlay('loading');
    renderQuickChips();
    var chartsOk = initCharts();
    applyI18n();
    bindEvents();
    if (!chartsOk) {
      $('chartOverlay').hidden = false;
      $('overlayTxt').textContent = t('chartError');
      $('retryBtn').hidden = true;
      return;
    }
    connectProvider().then(function (ok) {
      if (!ok) {
        setSourceStatus('offline');
        showOverlay('error');
        scheduleReconnect();
        return;
      }
      return state.provider.fetchTickers().then(function (map) {
        mergeTickers(map, true);
      }, function () {}).then(function () {
        initMarketStream();
        return loadChart(state.symbol, state.tf);
      }).then(function () {
        state.bootDone = true;
        refreshScanner(true);
        setInterval(onTick, 1000);
        setInterval(function () {
          if (state.universe.length && !state.scanner.running) refreshScanner(false);
        }, 10000);
        setInterval(function () {
          if (state.split && state.provider) loadSecondary();
        }, 30000);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
