/* ============================================================================
   오루 아케이드 · Service Worker (오프라인 + 홈 화면 추가(PWA) 지원)
   ----------------------------------------------------------------------------
   · 포털(index.html), 게임 11종, 미니툴 6종(가상 스타 월드컵·랜덤 추첨기 포함)·생활 도구 22종을 모두 캐시에 저장해, 한 번 방문한 뒤에는
     비행기 모드에서도 바로 실행됩니다.
   · 광고 스크립트(AdSense 등 외부 도메인) 요청은 절대 가로채지 않습니다.
   · 파일을 수정해 다시 배포할 때는 아래 VERSION 문자열을 올려 주세요.
   ============================================================================ */
const VERSION = 'oroo-arcade-v2.7.6';
const BASE = new URL('./', self.location.href);
const url = (p) => new URL(p, BASE).href;

const SHELL = [
  './',
  './index.html',
  './offline.html',
  './privacy.html',
  './config.js',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable.svg',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './games/survivor-tycoon.html',
  './games/timing-rocket.html',
  './games/coin-merge-puzzle.html',
  './games/building-clicker.html',
  './games/mystery-escape.html',
  './games/neon-defender.html',
  './games/jelly-merge.html',
  './games/duel-battle.html',
  './games/idol-producer.html',
  './games/bull-flip.html',
  './games/candle-dodge.html',
  './games/share-reward.js',
  './tools/assets/tools.css',
  './tools/assets/tools.js',
  './tools/tax-calculator.html',
  './tools/lucky-card.html',
  './tools/party-games.html',
  './tools/saju-salon.html',
  './tools/idol-vote.html',
  './tools/random-picker.html',
  './tools/index.html',
  './tools/assets/seo-tools.css',
  './tools/assets/seo-tools.js',
  './tools/studio-checklist.html',
  './tools/caffeine-calculator.html',
  './tools/macro-shopping.html',
  './tools/supplement-compare.html',
  './tools/ltv-cac.html',
  './tools/seo-schema.html',
  './tools/used-car-cost.html',
  './tools/appliance-energy-cost.html',
  './tools/interior-quote.html',
  './tools/cosmetic-ingredient-check.html',
  './tools/freelancer-tax-deduction.html',
  './tools/baking-calculator.html',
  './tools/unemployment-benefit.html',
  './tools/youth-rent-support.html',
  './tools/severance-pay-calculator.html',
  './tools/averaging-down-calculator.html',
  './extension/index.html',
  './news/index.html',
  './news/news.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(SHELL.map((p) => new Request(url(p), { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let target;
  try { target = new URL(req.url); } catch (_) { return; }
  // 같은 사이트(오리진) 요청만 처리 → AdSense·쿠팡 등 외부 요청은 그대로 네트워크로
  if (target.origin !== self.location.origin) return;

  // 뉴스 데이터(/news/data/*.json)는 항상 네트워크에서 최신본을 받아온다 (캐시 우회)
  if (target.pathname.indexOf('/news/data/') !== -1) return;

  // 1) 페이지 이동(HTML): 네트워크 우선 → 실패(오프라인) 시 캐시 → 오프라인 안내 페이지
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(VERSION);
          // ① 같은 주소가 캐시에 있으면 그대로 (index·게임·미니툴·privacy 등)
          const exact = await cache.match(req, { ignoreSearch: true });
          if (exact) return exact;
          // ② 처음 보는 주소라면 오프라인 안내 페이지
          return (
            (await cache.match(url('./offline.html'))) ||
            (await cache.match(url('./index.html')))
          );
        })
    );
    return;
  }

  // 2) 정적 자원: 캐시 우선 + 백그라운드에서 최신본으로 갱신 (stale-while-revalidate)
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const fresh = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});
