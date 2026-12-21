/* ============================================================================
   오루 아케이드 · 실시간 코인 차트 & 스캐너 (chart/app.js)
   ----------------------------------------------------------------------------
   · 데이터: Binance 공개 시세 미러(data-api / data-stream) 1순위,
            연결 불가 시 Bitget 공개 API(wss://ws.bitget.com) 자동 전환
   · 차트 : TradingView Lightweight Charts v4.2.3 (CDN)
   · 지표 : EMA(20/50/200), RSI(14), 거래량, ADX(14), 24봉 박스권
   · 언어 : 한국어(KO) / English(EN)
   ============================================================================ */
(function () {
  'use strict';

  /* ──────────────────────────────────────────────────────────────────────────
     0. 설정
     ────────────────────────────────────────────────────────────────────────── */
  var DEFAULTS = {
    pro: {
      url: 'https://oruarcade.gumroad.com',
      storeUrl: 'https://oruarcade.gumroad.com',
      price: '$4.90',
      priceNote: { ko: '1회 결제 · 평생 이용', en: 'One-time payment · lifetime access' },
      trialDays: 30
    },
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
  if (window.ARCADE_CONFIG && window.ARCADE_CONFIG.shop && window.ARCADE_CONFIG.shop.gumroad &&
      (!window.CHART_CONFIG || !window.CHART_CONFIG.pro || !window.CHART_CONFIG.pro.storeUrl)) {
    CFG.pro.storeUrl = window.ARCADE_CONFIG.shop.gumroad.url || CFG.pro.storeUrl;
  }

  /* ──────────────────────────────────────────────────────────────────────────
     1. 다국어 사전 (KO / EN)
     ────────────────────────────────────────────────────────────────────────── */
  var I18N = {
    ko: {
      docTitle: '실시간 코인 차트 · 급등·RSI·박스권 스캐너 (무료) | 오루 아케이드',
      metaDesc: '비트코인·이더리움·솔라나 등 주요 코인의 실시간 캔들 차트와 EMA(20/50/200), RSI(14), 거래량, 급등락·과매수·과매도·박스권(ADX) 스캐너를 무료로 제공하는 한/영 코인 차트 웹앱. 서버 없이 Binance·Bitget 공개 시세로 실시간 업데이트.',
      skip: '차트로 건너뛰기', backAria: '도구 모음으로 이동', brandSub: 'COIN CHART · 실시간',
      symBtnAria: '종목 검색 열기', statHigh: '24h 고가', statLow: '24h 저가', statVol: '24h 거래대금',
      langAria: '언어 선택', proUpgrade: 'Pro 업그레이드',
      sourceConnecting: '연결 중…', sourceBinanceLive: 'Binance 실시간', sourceBinancePoll: 'Binance 폴링',
      sourceBitgetLive: 'Bitget 실시간', sourceBitgetPoll: 'Bitget 폴링', sourceReconnecting: '재연결 중…', sourceOffline: '연결 끊김',
      symDlgTitle: '종목 검색', searchPh: '코인 이름 또는 심볼 검색 (예: BTC, 이더리움, SOL)', quickPicks: '인기',
      listLoading: '종목 불러오는 중…', listEmpty: '검색 결과가 없어요', closeAria: '닫기',
      tfAria: '타임프레임', indAria: '보조지표',
      loadingChart: '차트 불러오는 중…', chartError: '차트 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.', retry: '다시 시도',
      aiTitle: '무료 AI 보조 브리핑', aiNote: '기술적 지표 요약 · 투자 조언 아님', aiAnalyzing: '지표 계산 중…',
      proSignalTitle: 'Pro AI 시그널', proSignalLocked: 'Pro AI 시그널은 잠겨 있어요',
      proSignalLockedDesc: '종합 시그널 점수, 예시 진입가·손절·목표가, 멀티 타임프레임 추세, 알림 조건을 확인하세요. 지금 30일 무료 체험을 시작할 수 있어요.',
      proSeeBtn: 'Pro 시그널 잠금 해제 · {price}', proSeeBtnUnlocked: 'Pro 정식 버전 구매 · {price}', proBuyShort: 'Pro 패키지 보기',
      scTitle: '실시간 스캐너', scRefreshAria: '스캐너 지표 새로고침',
      tabGainers: '급등', tabLosers: '급락', tabOverbought: '과매수', tabOversold: '과매도', tabBox: '박스권', tabAll: '전체',
      scMetaLoading: '시장 데이터 불러오는 중…', scMetaComputing: '상위 {n}종목 지표 계산 중… {done}/{n}', scMetaReady: '거래대금 상위 {n}종목 기준',
      scEmptyOverbought: '지금은 과매수(RSI {ob} 이상) 종목이 없어요',
      scEmptyOversold: '지금은 과매도(RSI {os} 이하) 종목이 없어요',
      scEmptyBox: '지금은 박스권(ADX {adx} 미만 · 24봉 범위 {pct}% 이하) 종목이 없어요',
      scEmptyDefault: '표시할 종목이 없어요. 잠시 후 다시 확인해 주세요.',
      scUpdated: '지표 {time} 갱신', scFootNote: '1시간봉 기준 RSI(14) · ADX(14) · 24봉 박스 범위',
      scProTitle: '실시간 알림이 필요하신가요?',
      scProDesc: 'Pro 팩에는 n8n 텔레그램·웹훅 알림 워크플로와 자동매매 연동 가이드가 포함됩니다.',
      proLead: '차트에서 바로 확인한 무료 지표를, 놓치지 않는 시그널과 자동 알림으로 바꿔 드립니다.',
      proFeature1: 'Pro AI 시그널 규칙 가이드 — EMA·RSI·ADX·박스권 돌파·거래량 확인 매매 규칙',
      proFeature2: 'n8n 텔레그램 · 웹훅 알림 워크플로 (JSON 3종, 바로 가져오기)',
      proFeature3: 'Bitget 자동매매 봇 연동 가이드 + 웹훅 브리지 예제 코드',
      proFeature4: '30일 무료 체험 — 이 브라우저에서 Pro 시그널 프리뷰 먼저 써보기',
      trialTitle: '무료 30일 체험',
      trialDesc: '이 브라우저에서 Pro 시그널 프리뷰(점수·예시 진입/손절/목표·멀티 타임프레임)를 30일간 먼저 체험해 보세요. 가입은 필요 없어요.',
      trialBtnStart: '30일 체험 시작', trialBtnActive: '체험 진행 중 · D-{n} 남음', trialBtnEnded: '체험 종료됨',
      trialStartedToast: '30일 무료 체험이 시작되었어요! Pro 시그널 프리뷰가 열렸습니다.',
      trialPill: '무료 체험 D-{n}', trialPillEnded: '체험 종료',
      proBuyBtn: 'Pro 패키지 구매하기', storeLink: 'Gumroad 스토어 전체 보기 →',
      proFine: '결제·환불은 Gumroad 정책을 따릅니다. 이 사이트의 차트와 브리핑은 정보 제공용이며 투자 조언이 아닙니다.',
      priceNote: '1회 결제 · 평생 이용',
      footerDisclaimer: '실시간 시세는 Binance·Bitget 공개 API 기준이며 지연·오류가 있을 수 있습니다. 본 서비스는 투자 자문·권유가 아니며, 투자 판단과 책임은 이용자 본인에게 있습니다.',
      footerCopy: '© 2026 오루 아케이드 · 무료 실시간 코인 차트', footerArcade: '아케이드 홈', footerHome: '도구 모음', footerPrivacy: '개인정보처리방침', footerNews: '뉴스 허브',
      tgKicker: '[무료입장] · 24H LIVE',
      tgTitle: '24시간 코인·미국주식 실시간 속보 & AI 자동매매 세팅 공유방',
      tgDesc: '— 놓치면 손해 보는 핵심 시황을 가장 먼저 받으세요',
      tgBtn: '무료입장 →',
      toastSwitchedBitget: 'Binance 연결이 어려워 Bitget 실시간 데이터로 자동 전환했어요.',
      toastSwitchedBinance: 'Bitget 연결이 어려워 Binance 실시간 데이터로 자동 전환했어요.',
      toastLoadFailed: '데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      bTrend: '추세', bRsi: 'RSI', bAdx: 'ADX', bBox: '박스권', bVol: '거래량',
      vTrendStrongBull: '강한 상승 추세', vTrendBull: '상승 우위', vTrendMixed: '혼조', vTrendBear: '하락 우위', vTrendStrongBear: '강한 하락 추세',
      vRsiOverbought: '과매수', vRsiOversold: '과매도', vRsiBull: '매수 우위', vRsiBear: '매도 우위', vRsiNeutral: '중립',
      vAdxStrong: '추세 강함', vAdxForming: '추세 형성', vAdxWeak: '약한 추세',
      vBoxIn: '박스권', vBoxInBadge: '박스권 · 범위 {v}%', vBoxBreakUp: '상단 돌파', vBoxBreakDown: '하단 이탈', vBoxTrend: '추세 진행',
      vVol: '평균 ×{v}',
      summaryTpl: '{sym} {tf} 기준: {trend}, RSI {rsi}({rsiState}), ADX {adx}({adxState}). 최근 24봉 범위 {range}%로 {boxState}, 거래량은 20봉 평균의 {vol}배입니다.',
      sigScoreLabel: '종합 시그널 점수', sigBiasBull: '매수 우위', sigBiasBear: '매도 우위', sigBiasNeutral: '중립',
      sigEntry: '예시 진입', sigStop: '손절', sigTarget: '목표', sigRR: '손익비',
      sigMtf: '멀티 타임프레임 추세', sigTrendUp: '상승', sigTrendDown: '하락', sigTrendFlat: '혼조',
      sigAlert: '알림 조건',
      sigAlertBreakUp: '{tf} 종가가 {px} 위로 마감하면 상단 돌파 알림', sigAlertBreakDown: '{tf} 종가가 {px} 아래로 마감하면 하단 이탈 알림',
      sigAlertRsi: 'RSI가 {lv} {dir}에 도달하면 알림', sigAlertDirUp: '이탈(과매수)', sigAlertDirDown: '진입(과매도)',
      sigAlertNone: '현재 뚜렷한 알림 조건 없음 — 박스권 돌파 대기',
      sigNote: '기계적 지표 계산 예시이며 투자 조언이 아닙니다. 실제 매매 전 본인 책임으로 판단하세요.',
      sigUnavailable: '시그널 계산에 필요한 캔들 데이터가 부족해요.',
      tfLabel: '{tf} 기준'
    },
    en: {
      docTitle: 'Live Crypto Chart & Pump/RSI/Range Scanner (Free) | Oru Arcade',
      metaDesc: 'Free real-time candlestick charts for Bitcoin, Ethereum, Solana and more with EMA(20/50/200), RSI(14), volume and a gainers/losers, overbought/oversold and ADX range scanner. Live data straight from public Binance and Bitget APIs — no signup.',
      skip: 'Skip to chart', backAria: 'Go to tools', brandSub: 'COIN CHART · LIVE',
      symBtnAria: 'Open symbol search', statHigh: '24h High', statLow: '24h Low', statVol: '24h Volume',
      langAria: 'Select language', proUpgrade: 'Upgrade to Pro',
      sourceConnecting: 'Connecting…', sourceBinanceLive: 'Binance live', sourceBinancePoll: 'Binance polling',
      sourceBitgetLive: 'Bitget live', sourceBitgetPoll: 'Bitget polling', sourceReconnecting: 'Reconnecting…', sourceOffline: 'Disconnected',
      symDlgTitle: 'Search symbols', searchPh: 'Search coin name or symbol (e.g. BTC, Ethereum, SOL)', quickPicks: 'Popular',
      listLoading: 'Loading markets…', listEmpty: 'No matching symbols', closeAria: 'Close',
      tfAria: 'Timeframe', indAria: 'Indicators',
      loadingChart: 'Loading chart…', chartError: "Couldn't load chart data. Please try again in a moment.", retry: 'Retry',
      aiTitle: 'Free AI Assist Briefing', aiNote: 'Technical summary only · Not financial advice', aiAnalyzing: 'Calculating indicators…',
      proSignalTitle: 'Pro AI Signals', proSignalLocked: 'Pro AI Signals are locked',
      proSignalLockedDesc: 'Unlock the composite signal score, sample entry/stop/target levels, multi-timeframe trend and alert conditions. Start your 30-day free trial right now.',
      proSeeBtn: 'Unlock Pro Signals · {price}', proSeeBtnUnlocked: 'Get the full Pro Pack · {price}', proBuyShort: 'View Pro Pack',
      scTitle: 'Live Scanner', scRefreshAria: 'Refresh scanner indicators',
      tabGainers: 'Gainers', tabLosers: 'Losers', tabOverbought: 'Overbought', tabOversold: 'Oversold', tabBox: 'Range', tabAll: 'All',
      scMetaLoading: 'Loading market data…', scMetaComputing: 'Computing indicators for top {n} coins… {done}/{n}', scMetaReady: 'Top {n} coins by 24h volume',
      scEmptyOverbought: 'No overbought coins (RSI ≥ {ob}) right now',
      scEmptyOversold: 'No oversold coins (RSI ≤ {os}) right now',
      scEmptyBox: 'No range-bound coins (ADX < {adx}, 24-bar range ≤ {pct}%) right now',
      scEmptyDefault: 'Nothing to show yet. Please check again shortly.',
      scUpdated: 'Indicators updated {time}', scFootNote: 'RSI(14) · ADX(14) · 24-bar box range on the 1h timeframe',
      scProTitle: 'Want real-time alerts?',
      scProDesc: 'The Pro pack includes n8n Telegram/webhook alert workflows and an auto-trading bot integration guide.',
      proLead: 'Turn the free indicators you see on the chart into signals you never miss — with automated alerts.',
      proFeature1: 'Pro AI Signal Playbook — EMA, RSI, ADX, range breakout and volume confirmation rules',
      proFeature2: 'n8n Telegram & webhook alert workflows (3 ready-to-import JSON files)',
      proFeature3: 'Bitget auto-trading bot integration guide + webhook bridge sample code',
      proFeature4: '30-day free trial — try the Pro signal preview in this browser first',
      trialTitle: '30-day free trial',
      trialDesc: 'Try the Pro signal preview (score, sample entry/stop/target, multi-timeframe trend) in this browser for 30 days. No signup needed.',
      trialBtnStart: 'Start 30-day trial', trialBtnActive: 'Trial active · {n} days left', trialBtnEnded: 'Trial ended',
      trialStartedToast: 'Your 30-day free trial has started — the Pro signal preview is unlocked.',
      trialPill: 'Free trial · {n}d left', trialPillEnded: 'Trial ended',
      proBuyBtn: 'Buy the Pro Pack', storeLink: 'Browse the full Gumroad store →',
      proFine: "Payment and refunds follow Gumroad's policy. Charts and briefings on this site are for information only and not financial advice.",
      priceNote: 'One-time payment · lifetime access',
      footerDisclaimer: 'Live prices come from public Binance and Bitget APIs and may be delayed or contain errors. This service is not investment advice or a solicitation; every trading decision and its outcome is your own responsibility.',
      footerCopy: '© 2026 Oru Arcade · Free live crypto chart', footerArcade: 'Arcade Home', footerHome: 'All Tools', footerPrivacy: 'Privacy Policy', footerNews: 'News Hub',
      tgKicker: '[FREE ACCESS] · 24H LIVE',
      tgTitle: '24/7 Crypto & US Stock Breaking News + AI Auto-Trading Setup Room',
      tgDesc: '— Get market-moving headlines first — before you miss the move.',
      tgBtn: 'Join Free →',
      toastSwitchedBitget: 'Binance is unreachable — switched automatically to live Bitget data.',
      toastSwitchedBinance: 'Bitget is unreachable — switched automatically to live Binance data.',
      toastLoadFailed: "Couldn't load data. Please try again shortly.",
      bTrend: 'Trend', bRsi: 'RSI', bAdx: 'ADX', bBox: 'Range', bVol: 'Volume',
      vTrendStrongBull: 'Strong uptrend', vTrendBull: 'Bullish bias', vTrendMixed: 'Mixed', vTrendBear: 'Bearish bias', vTrendStrongBear: 'Strong downtrend',
      vRsiOverbought: 'Overbought', vRsiOversold: 'Oversold', vRsiBull: 'Bullish', vRsiBear: 'Bearish', vRsiNeutral: 'Neutral',
      vAdxStrong: 'Strong trend', vAdxForming: 'Trend forming', vAdxWeak: 'Weak trend',
      vBoxIn: 'Sideways range', vBoxInBadge: 'Sideways · {v}% wide', vBoxBreakUp: 'Breakout up', vBoxBreakDown: 'Breakdown', vBoxTrend: 'Trending',
      vVol: '{v}× avg',
      summaryTpl: '{sym} on the {tf} chart: {trend}, RSI {rsi} ({rsiState}), ADX {adx} ({adxState}). The last 24 bars span {range}% ({boxState}), and volume is {vol}× the 20-bar average.',
      sigScoreLabel: 'Composite signal score', sigBiasBull: 'Bullish', sigBiasBear: 'Bearish', sigBiasNeutral: 'Neutral',
      sigEntry: 'Sample entry', sigStop: 'Stop', sigTarget: 'Target', sigRR: 'R:R',
      sigMtf: 'Multi-timeframe trend', sigTrendUp: 'Up', sigTrendDown: 'Down', sigTrendFlat: 'Mixed',
      sigAlert: 'Alert condition',
      sigAlertBreakUp: 'Alert when the {tf} close breaks above {px}', sigAlertBreakDown: 'Alert when the {tf} close breaks below {px}',
      sigAlertRsi: 'Alert when RSI reaches {lv} ({dir})', sigAlertDirUp: 'overbought)', sigAlertDirDown: 'oversold)',
      sigAlertNone: 'No clear alert condition right now — waiting for a range breakout',
      sigNote: 'Mechanical indicator example, not financial advice. Make your own decisions before trading.',
      sigUnavailable: 'Not enough candle data to compute signals.',
      tfLabel: '{tf} chart'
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
    chart: null, rsiChart: null,
    candleSeries: null, volSeries: null, ema20Series: null, ema50Series: null, ema200Series: null, rsiSeries: null,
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
    indicators: { ema20: true, ema50: true, ema200: true, vol: true, rsi: true },
    streams: { market: null, kline: null },
    chartSeq: 0,
    lastPrice: null,
    prevRowPx: new Map(),
    mtfCache: new Map(),
    symModalOpen: false,
    proModalOpen: false,
    indicatorTimer: null,
    toastTimer: null,
    reconnectTimer: null,
    bootDone: false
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

    return {
      n: n, closes: closes, close: close, ema20: ema20, ema50: ema50, ema200: ema200,
      ema20v: e20, ema50v: e50, ema200v: e200, rsiArr: rsiArr, rsi: rsi, adx: adx, atr: atr,
      volRatio: volRatio, boxHigh: boxHigh, boxLow: boxLow, rangePct: rangePct,
      trend: trend, rsiState: rsiState, adxState: adxState, boxState: boxState, rsiByTime: rsiByTime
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
     6. 차트 (Lightweight Charts v4)
     ────────────────────────────────────────────────────────────────────────── */
  function chartLocale() { return state.lang === 'ko' ? 'ko-KR' : 'en-US'; }

  function initCharts() {
    if (!window.LightweightCharts) return false;
    var LC = window.LightweightCharts;
    var base = {
      autoSize: true,
      layout: { background: { type: 'solid', color: '#0b0e14' }, textColor: '#8b95a7', fontSize: 11, fontFamily: getComputedStyle(document.body).fontFamily },
      grid: { vertLines: { color: 'rgba(255,255,255,0.04)' }, horzLines: { color: 'rgba(255,255,255,0.055)' } },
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

    var mainEl = $('mainChart'), rsiEl = $('rsiChart');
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

    state.ema20Series = chart.addLineSeries({ color: '#f5c542', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: '' });
    state.ema50Series = chart.addLineSeries({ color: '#35e0ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: '' });
    state.ema200Series = chart.addLineSeries({ color: '#b388ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: '' });

    var rsiOpts = Object.assign({}, base, {
      rightPriceScale: { borderColor: '#1b2332', scaleMargins: { top: 0.1, bottom: 0.1 } },
      timeScale: Object.assign({}, base.timeScale, { visible: false, borderVisible: false, rightOffset: 5, barSpacing: 9 }),
      handleScroll: base.handleScroll,
      handleScale: base.handleScale
    });
    state.rsiChart = LC.createChart(rsiEl, rsiOpts);
    state.rsiSeries = state.rsiChart.addLineSeries({
      color: '#c084fc', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false,
      priceFormat: { type: 'price', precision: 1, minMove: 0.1 }
    });
    state.rsiSeries.createPriceLine({ price: 70, color: 'rgba(239,83,80,.55)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
    state.rsiSeries.createPriceLine({ price: 30, color: 'rgba(38,166,154,.55)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
    state.rsiSeries.createPriceLine({ price: 50, color: 'rgba(139,149,167,.28)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' });

    /* 시간축(보이는 범위) 동기화 */
    var syncing = false;
    function syncRange(src, dst) {
      src.timeScale().subscribeVisibleLogicalRangeChange(function (range) {
        if (!range || syncing) return;
        syncing = true;
        try { dst.timeScale().setVisibleLogicalRange(range); } catch (e) {}
        syncing = false;
      });
    }
    syncRange(chart, state.rsiChart);
    syncRange(state.rsiChart, chart);

    /* 크로스헤어 → 범례/RSI 값 */
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time || !param.point) {
        updateLegend(null);
        updateRsiLabel(null);
        return;
      }
      var c = state.candleByTime.get(param.time);
      updateLegend(c || null);
      var rv = state.rsiByTime.get(param.time);
      updateRsiLabel(rv != null ? rv : null);
    });

    return true;
  }

  function applyPrecision() {
    var p = state.precision;
    var f = { type: 'price', precision: p, minMove: 1 / Math.pow(10, p) };
    [state.candleSeries, state.ema20Series, state.ema50Series, state.ema200Series].forEach(function (s) {
      if (s) s.applyOptions({ priceFormat: f });
    });
  }
  function applyChartLocale() {
    if (state.chart) state.chart.applyOptions({ localization: { locale: chartLocale() } });
    if (state.rsiChart) state.rsiChart.applyOptions({ localization: { locale: chartLocale() } });
  }

  function emaLineData(times, arr) {
    var out = [];
    for (var i = 0; i < arr.length; i++) if (arr[i] != null) out.push({ time: times[i], value: arr[i] });
    return out;
  }

  function applySeriesData(kl) {
    var times = kl.map(function (c) { return c.time; });
    state.candleSeries.setData(kl.map(function (c) { return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }; }));
    state.volSeries.setData(kl.map(function (c) {
      return { time: c.time, value: c.volume, color: c.close >= c.open ? 'rgba(38,166,154,.48)' : 'rgba(239,83,80,.48)' };
    }));

    var a = analyze(kl);
    state.analysis = a;
    state.candleByTime = new Map();
    for (var i = 0; i < kl.length; i++) state.candleByTime.set(kl[i].time, kl[i]);
    state.rsiByTime = a.rsiByTime;

    state.ema20Series.setData(emaLineData(times, a.ema20));
    state.ema50Series.setData(emaLineData(times, a.ema50));
    state.ema200Series.setData(emaLineData(times, a.ema200));
    state.rsiSeries.setData(emaLineData(times, a.rsiArr));

    applyIndicatorVisibility();
    updateRsiLabel(a.rsi != null ? a.rsi : null);
    updateLegend(null);

    var ts = state.chart.timeScale();
    ts.applyOptions({ barSpacing: 9, rightOffset: 5, timeVisible: state.tf !== '1d', secondsVisible: false });
    state.rsiChart.timeScale().applyOptions({ barSpacing: 9, rightOffset: 5 });
    ts.scrollToRealTime();
    requestAnimationFrame(function () {
      try {
        var r = ts.getVisibleLogicalRange();
        if (r) state.rsiChart.timeScale().setVisibleLogicalRange(r);
      } catch (e) {}
    });
  }

  function applyIndicatorVisibility() {
    var ind = state.indicators;
    var a = state.analysis;
    var times = state.candles.map(function (c) { return c.time; });
    function setLine(series, arr, on) {
      if (!series) return;
      series.applyOptions({ visible: !!on });
      if (on && a && arr) series.setData(emaLineData(times, arr));
    }
    setLine(state.ema20Series, a && a.ema20, ind.ema20);
    setLine(state.ema50Series, a && a.ema50, ind.ema50);
    setLine(state.ema200Series, a && a.ema200, ind.ema200);
    if (state.volSeries) state.volSeries.applyOptions({ visible: !!ind.vol });
    if (state.chart) {
      state.chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.08, bottom: ind.vol ? 0.24 : 0.04 } });
    }
    var rsiEl = $('rsiChart'), rsiLabel = $('rsiLabel');
    if (rsiEl) rsiEl.style.display = ind.rsi ? '' : 'none';
    if (rsiLabel) rsiLabel.style.display = ind.rsi ? '' : 'none';
    if (ind.rsi && state.rsiChart) {
      requestAnimationFrame(function () {
        try {
          if (rsiEl && rsiEl.clientWidth) state.rsiChart.applyOptions({ width: rsiEl.clientWidth });
          var r = state.chart.timeScale().getVisibleLogicalRange();
          if (r) state.rsiChart.timeScale().setVisibleLogicalRange(r);
        } catch (e) {}
      });
    }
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
    $('lgSym').textContent = base + '/USDT · ' + state.tf;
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
      renderProSignal();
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
    updateRsiLabel(a.rsi != null ? a.rsi : null);
    updateAiBrief();
    renderProSignal();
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
     11. Pro 시그널 · 무료 체험
     ────────────────────────────────────────────────────────────────────────── */
  var TRIAL_KEY = 'oru_coin_chart_pro_trial_v1';
  function getTrial() {
    try {
      var raw = localStorage.getItem(TRIAL_KEY);
      if (!raw) return { started: false, active: false, daysLeft: 0, end: 0 };
      var o = JSON.parse(raw);
      if (!o || !o.start) return { started: false, active: false, daysLeft: 0, end: 0 };
      var end = o.start + (CFG.pro.trialDays || 30) * 86400000;
      var left = end - Date.now();
      return { started: true, active: left > 0, daysLeft: Math.max(0, Math.ceil(left / 86400000)), end: end };
    } catch (e) { return { started: false, active: false, daysLeft: 0, end: 0 }; }
  }
  function startTrial() {
    try { localStorage.setItem(TRIAL_KEY, JSON.stringify({ start: Date.now() })); } catch (e) {}
    updateProUI();
    renderProSignal();
    showToast(t('trialStartedToast'));
  }

  function computeProSignal(a) {
    if (!a || a.rsi == null || a.atr == null || a.ema20v == null || a.ema50v == null) return null;
    var bull = 0, bear = 0;
    if (a.close > a.ema20v) bull += 10; else bear += 10;
    if (a.ema20v > a.ema50v) bull += 10; else bear += 10;
    if (a.ema200v != null) { if (a.ema50v > a.ema200v) bull += 10; else bear += 10; if (a.close > a.ema200v) bull += 10; else bear += 10; }
    if (a.rsi <= CFG.scanner.rsiOversold) bull += 8;
    else if (a.rsi >= CFG.scanner.rsiOverbought) bear += 8;
    else if (a.rsi >= 55) bull += 6;
    else if (a.rsi <= 45) bear += 6;
    if (a.adx != null) {
      if (a.adx >= 25) { if (bull >= bear) bull += 12; else bear += 12; }
      else if (a.adx >= 20) { if (bull >= bear) bull += 6; else bear += 6; }
    }
    if (a.boxState === 'breakUp') bull += 12; else if (a.boxState === 'breakDown') bear += 12;
    var lastC = a.closes.length ? a.closes[a.closes.length - 1] : a.close;
    var lastO = state.candles.length ? state.candles[state.candles.length - 1].open : lastC;
    if (a.volRatio != null && a.volRatio >= 1.5) { if (lastC >= lastO) bull += 8; else bear += 8; }
    var net = bull - bear;
    var bias = net >= 12 ? 'bull' : (net <= -12 ? 'bear' : 'neutral');
    var score = Math.max(0, Math.min(100, Math.round(50 + net * 0.55)));
    var dir = bias === 'bear' ? -1 : 1;
    var entry = a.close;
    var stop = dir > 0 ? entry - 1.5 * a.atr : entry + 1.5 * a.atr;
    var target = dir > 0 ? entry + 3 * a.atr : entry - 3 * a.atr;
    if (stop <= 0) stop = entry * 0.98;
    var stopPct = Math.abs((stop - entry) / entry * 100);
    var tgtPct = Math.abs((target - entry) / entry * 100);
    var alert;
    if (a.boxState === 'in' && a.boxHigh && a.boxLow) {
      alert = t('sigAlertBreakUp', { tf: state.tf, px: fmtPrice(a.boxHigh) });
    } else if (a.rsi >= 65) {
      alert = t('sigAlertRsi', { lv: CFG.scanner.rsiOverbought, dir: t('sigAlertDirUp') });
    } else if (a.rsi <= 35) {
      alert = t('sigAlertRsi', { lv: CFG.scanner.rsiOversold, dir: t('sigAlertDirDown') });
    } else if (a.boxHigh && a.boxLow) {
      alert = a.close >= (a.boxHigh + a.boxLow) / 2
        ? t('sigAlertBreakUp', { tf: state.tf, px: fmtPrice(a.boxHigh) })
        : t('sigAlertBreakDown', { tf: state.tf, px: fmtPrice(a.boxLow) });
    } else {
      alert = t('sigAlertNone');
    }
    return { bias: bias, score: score, entry: entry, stop: stop, target: target, stopPct: stopPct, tgtPct: tgtPct, rr: '1:2.0', alert: alert };
  }

  function ensureMtf(symbol) {
    var cached = state.mtfCache.get(symbol);
    if (cached && (cached.loading || Date.now() - cached.at < 90000)) return;
    if (!state.provider) return;
    var prov = state.provider;
    state.mtfCache.set(symbol, { loading: true, at: Date.now(), data: null });
    var tfs = ['15m', '1h', '4h'];
    Promise.all(tfs.map(function (tf) {
      return prov.fetchKlines(symbol, tf, 120).then(function (kl) {
        if (!kl || kl.length < 55) return null;
        return trendFromCloses(kl.map(function (c) { return c.close; }));
      }).catch(function () { return null; });
    })).then(function (res) {
      if (prov !== state.provider) return;
      var data = {};
      tfs.forEach(function (tf, i) { data[tf] = res[i] || 'flat'; });
      state.mtfCache.set(symbol, { loading: false, at: Date.now(), data: data });
      if (symbol === state.symbol) renderProSignal();
    });
  }

  function renderProSignal() {
    var body = $('proBody'), pill = $('trialPill'), lockIc = $('proLockIcon'), cta = $('proCtaMain');
    if (!body || !cta) return;
    var trial = getTrial();
    if (pill) {
      if (trial.started) {
        pill.hidden = false;
        pill.textContent = trial.active ? t('trialPill', { n: trial.daysLeft }) : t('trialPillEnded');
        pill.classList.toggle('ended', !trial.active);
      } else pill.hidden = true;
    }
    if (!trial.active) {
      if (lockIc) lockIc.textContent = '🔒';
      cta.textContent = t('proSeeBtn', { price: CFG.pro.price });
      body.innerHTML = '<p class="pro-locked-title">' + esc(t('proSignalLocked')) + '</p><p class="pro-locked-desc">' + esc(t('proSignalLockedDesc')) + '</p>';
      return;
    }
    if (lockIc) lockIc.textContent = '🔓';
    cta.textContent = t('proSeeBtnUnlocked', { price: CFG.pro.price });
    var a = state.analysis;
    var sig = a ? computeProSignal(a) : null;
    if (!sig) {
      body.innerHTML = '<p class="pro-locked-desc">' + esc(t('sigUnavailable')) + '</p>';
      return;
    }
    var biasKey = sig.bias === 'bull' ? 'sigBiasBull' : (sig.bias === 'bear' ? 'sigBiasBear' : 'sigBiasNeutral');
    var biasCls = sig.bias === 'bull' ? 'up' : (sig.bias === 'bear' ? 'down' : '');
    var html = '';
    html += '<div class="sig-top">';
    html += '<span class="sig-score">' + sig.score + '<small style="font-size:11px;color:#8b95a7">/100</small></span>';
    html += '<span class="sig-bias ' + biasCls + '">' + esc(t(biasKey)) + '</span>';
    html += '<span class="sig-meter" aria-hidden="true"><i style="width:' + sig.score + '%"></i></span>';
    html += '</div>';
    html += '<div class="sig-lines">';
    html += '<div class="sig-line"><span>' + esc(t('sigEntry')) + '</span><strong>' + fmtPrice(sig.entry) + '</strong></div>';
    html += '<div class="sig-line"><span>' + esc(t('sigStop')) + ' (-' + sig.stopPct.toFixed(2) + '%)</span><strong class="down">' + fmtPrice(sig.stop) + '</strong></div>';
    html += '<div class="sig-line"><span>' + esc(t('sigTarget')) + ' (+' + sig.tgtPct.toFixed(2) + '%)</span><strong class="up">' + fmtPrice(sig.target) + '</strong></div>';
    html += '<div class="sig-line"><span>' + esc(t('sigRR')) + '</span><strong>' + sig.rr + '</strong></div>';
    html += '</div>';
    html += '<div class="mtf-row" data-mtf-row><span class="sig-line" style="background:transparent;border:0;padding:0"><span>' + esc(t('sigMtf')) + '</span></span></div>';
    html += '<div class="sig-line"><span>' + esc(t('sigAlert')) + '</span><strong style="font-family:var(--font);font-size:12px">' + esc(sig.alert) + '</strong></div>';
    html += '<p class="sig-note">' + esc(t('sigNote')) + '</p>';
    body.innerHTML = html;

    /* 멀티 타임프레임 칩 */
    var mtfRow = body.querySelector('[data-mtf-row]');
    var cached = state.mtfCache.get(state.symbol);
    if (cached && cached.data && mtfRow) {
      ['15m', '1h', '4h'].forEach(function (tf) {
        var tr = cached.data[tf] || 'flat';
        var lbl = tr === 'up' ? t('sigTrendUp') : (tr === 'down' ? t('sigTrendDown') : t('sigTrendFlat'));
        var span = document.createElement('span');
        span.className = 'mtf-chip ' + (tr === 'up' ? 'up' : (tr === 'down' ? 'down' : ''));
        span.textContent = tf + ' ' + lbl;
        mtfRow.appendChild(span);
      });
    } else {
      if (mtfRow) {
        var wait = document.createElement('span');
        wait.className = 'mtf-chip';
        wait.textContent = '…';
        mtfRow.appendChild(wait);
      }
      ensureMtf(state.symbol);
    }
  }

  /* ──────────────────────────────────────────────────────────────────────────
     12. 스캐너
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
     13. 종목 검색 모달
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
     14. 모달 · 언어 · Pro UI
     ────────────────────────────────────────────────────────────────────────── */
  function anyModalOpen() { return !$('symbolModal').hidden || !$('proModal').hidden; }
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
    if (id === 'proModal') {
      state.proModalOpen = true;
      updateProUI();
      var cb = m.querySelector('.x-btn');
      if (cb) setTimeout(function () { try { cb.focus(); } catch (e) {} }, 40);
    }
  }
  function closeModal(id) {
    var m = $(id);
    if (!m) return;
    m.hidden = true;
    if (id === 'symbolModal') { state.symModalOpen = false; $('symbolBtn').setAttribute('aria-expanded', 'false'); }
    if (id === 'proModal') state.proModalOpen = false;
    if (!anyModalOpen()) document.body.style.overflow = '';
  }

  function updateProUI() {
    var price = CFG.pro.price;
    ['proPriceBadge', 'proPriceModal', 'proPriceBtn'].forEach(function (id) { var el = $(id); if (el) el.textContent = price; });
    var note = $('proPriceNote');
    if (note) note.textContent = (CFG.pro.priceNote && CFG.pro.priceNote[state.lang]) || t('priceNote');
    var buy = $('proBuyLink');
    if (buy) buy.setAttribute('href', CFG.pro.url);
    var store = $('storeLink');
    if (store) store.setAttribute('href', CFG.pro.storeUrl);
    var trial = getTrial();
    var btn = $('trialBtn');
    if (btn) {
      if (!trial.started) { btn.disabled = false; btn.textContent = t('trialBtnStart'); }
      else if (trial.active) { btn.disabled = true; btn.textContent = t('trialBtnActive', { n: trial.daysLeft }); }
      else { btn.disabled = true; btn.textContent = t('trialBtnEnded'); }
    }
    var ctaMain = $('proCtaMain');
    if (ctaMain && !trial.active) ctaMain.textContent = t('proSeeBtn', { price: price });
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
    updateProUI();
    renderHeaderPrice(true);
    updateAiBrief();
    renderProSignal();
    renderScannerMeta();
    renderScanner(true);
    if (state.symModalOpen) renderSymbolList($('symSearch').value);
    setSourceStatus(state.sourceStatus);
    if (state.analysis) updateLegend(null);
    updateRsiLabel(null);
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
     15. 종목/타임프레임 변경 · 프로바이더 전환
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
     16. 주기 tick (1초): 헤더 가격 · 스캐너 실시간 갱신
     ────────────────────────────────────────────────────────────────────────── */
  function onTick() {
    if (!state.tickersDirty) return;
    state.tickersDirty = false;
    renderHeaderPrice();
    renderScanner();
  }

  /* ──────────────────────────────────────────────────────────────────────────
     17. 이벤트 바인딩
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
    $$('[data-open-pro]').forEach(function (b) {
      b.addEventListener('click', function () { openModal('proModal'); });
    });
    $('trialBtn').addEventListener('click', function () {
      var tr = getTrial();
      if (tr.started) return;
      startTrial();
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
        if (!$('proModal').hidden) closeModal('proModal');
        else if (!$('symbolModal').hidden) closeModal('symbolModal');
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
     18. 초기화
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
          if (getTrial().active) { renderProSignal(); updateProUI(); }
        }, 60000);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
