/* ============================================================================
   오루 아케이드 · 미니툴 공용 스크립트  (tools/assets/tools.js)
   ----------------------------------------------------------------------------
   · config.js(window.ARCADE_CONFIG)의 값을 읽어
     - 사이트 이름 반영
     - 제휴·추천 블록(포스타입 · 제타 · 블로그스팟 + 쿠팡 파트너스 슬롯) 렌더
     - AdSense 배너 슬롯(설정 시에만 스크립트 로드, 비어 있으면 플레이스홀더)
     - 공유 버튼(Web Share · X · 페이스북 · 링크 복사), 토스트, 모달, 숫자 포맷
   · 외부 라이브러리 없이 동작합니다. (config.js에 실제 값이 없으면 외부 요청 0건)
   ========================================================================== */
(function () {
  'use strict';

  var RAW = window.ARCADE_CONFIG || {};

  var PROMO_DEFAULTS = {
    postype: {
      badge: 'POSTYPE', accent: '#ff4d9d', emoji: '📚', kicker: '포스타입 웹툰',
      title: '월급날 3분 컷',
      desc: '자취 1년 차 이소정의 통장 르포 — 자취·알바·연애 공감 개그툰. 1화 무료 공개',
      cta: '웹툰 보러가기', url: 'https://www.postype.com/@salary-3min-cut'
    },
    zeta: {
      badge: 'ZETA', accent: '#b388ff', emoji: '💜', kicker: '제타 로맨스 캐릭터',
      title: '무서운 팀장님이 사실 내 남자친구다',
      desc: '3년째 몰래 사귀는 남자가, 오늘 우리 팀장으로 부임했다. 윤재하 이야기 이어보기',
      cta: '제타에서 보기', url: 'https://zeta-ai.io/ko/plots/e4a1e354-e254-4be3-9008-5c26e99fa592/profile'
    },
    blog: {
      badge: 'BLOGSPOT', accent: '#8dff5c', emoji: '📝', kicker: '생활꿀팁 노트',
      title: '생활꿀팁 · 리뷰 · 레시피 · 살림',
      desc: '생활꿀팁, 리뷰, 레시피, 살림 정보를 매일 정리하는 블로그',
      cta: '꿀팁 보러가기', url: 'https://daily-life-tips-note.blogspot.com/'
    }
  };
  var PROMO_KEYS = ['postype', 'zeta', 'blog'];

  var CFG = {
    siteName: RAW.siteName || '오루 아케이드',
    contactEmail: RAW.contactEmail || '',
    adsense: Object.assign({
      client: '', frequencyHint: '60s', test: false,
      interstitial: true, interstitialCooldownSec: 180,
      topSlot: '', midSlot: '', bottomSlot: ''
    }, RAW.adsense || {}),
    coupang: Object.assign({
      link: '', image: '', title: '오늘의 추천 특가',
      subtitle: '쿠팡 파트너스 추천 상품 모아보기', cta: '구경하기'
    }, RAW.coupang || {}),
    promo: {}
  };
  PROMO_KEYS.forEach(function (k) {
    CFG.promo[k] = Object.assign({}, PROMO_DEFAULTS[k], (RAW.promo && RAW.promo[k]) || {});
  });

  var PUB_RE = /^ca-pub-\d{16}$/;
  var SLOT_RE = /^\d{6,}$/;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString('ko-KR');
  }
  function won(n) { return num(n) + '원'; }
  function manwon(n) { return num(Math.round((Number(n) || 0) / 10000)) + '만 원'; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function randInt(max) {
    max = Math.floor(max);
    if (max <= 1) return 0;
    try {
      var a = new Uint32Array(1);
      (window.crypto || window.msCrypto).getRandomValues(a);
      return a[0] % max;
    } catch (e) {
      return Math.floor(Math.random() * max);
    }
  }
  function todayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function storeGet(k, fallback) {
    try { var v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function storeSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function pageUrl() {
    try { return location.href.split('#')[0]; } catch (e) { return ''; }
  }

  /* ── 토스트 ─────────────────────────────────────────────────────────── */
  var toastTimer = 0;
  function toast(msg) {
    var t = $('#toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* ── 모달 ───────────────────────────────────────────────────────────── */
  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var x = $('.modal-x', modal);
    try { (x || modal).focus(); } catch (e) {}
  }
  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
  }
  function initModals() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('[data-close-modal]')) {
        var m = t.closest('.modal');
        if (m) closeModal(m);
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        $$('.modal').forEach(function (m) { if (!m.hidden) closeModal(m); });
      }
    });
  }

  /* ── 공유 ───────────────────────────────────────────────────────────── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function xShareUrl(text, url) {
    return 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url);
  }
  function fbShareUrl(url) {
    return 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
  }
  /* 공유 버튼 줄을 container 안에 그립니다. payload = { text, url } */
  function buildShareRow(container, payload) {
    if (!container) return;
    var text = String(payload.text || '');
    var url = String(payload.url || pageUrl());
    var html = '';
    if (navigator.share) {
      html += '<button class="share-btn" type="button" data-share="native">📲 공유하기</button>';
    }
    html += '<a class="share-btn share-btn--x" href="' + xShareUrl(text, url) + '" target="_blank" rel="noopener noreferrer" data-share="x">𝕏 공유</a>';
    html += '<a class="share-btn share-btn--fb" href="' + fbShareUrl(url) + '" target="_blank" rel="noopener noreferrer" data-share="fb">f 페이스북</a>';
    html += '<button class="share-btn share-btn--copy" type="button" data-share="copy">🔗 링크 복사</button>';
    container.innerHTML = html;

    var nativeBtn = $('[data-share="native"]', container);
    if (nativeBtn) {
      nativeBtn.addEventListener('click', function () {
        navigator.share({ title: document.title, text: text, url: url }).catch(function () {});
      });
    }
    var copyBtn = $('[data-share="copy"]', container);
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(text + '\n' + url).then(function (ok) {
          toast(ok ? '링크를 복사했어요! 📋' : '복사가 안 되면 주소창의 링크를 복사해 주세요');
        });
      });
    }
  }

  /* ── 제휴 · 추천 블록 (포스타입 · 제타 · 블로그스팟 + 쿠팡 슬롯) ────── */
  function promoCardHTML(item) {
    return '<a class="promo-card" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer" ' +
      'style="--accent:' + esc(item.accent) + '" aria-label="' + esc(item.title + ' — ' + item.cta + ' (새 창)') + '">' +
      '<span class="promo-badge">' + esc(item.emoji + ' ' + item.badge) + '</span>' +
      '<span class="promo-kicker">' + esc(item.kicker) + '</span>' +
      '<strong>' + esc(item.title) + '</strong>' +
      '<span class="promo-desc">' + esc(item.desc) + '</span>' +
      '<span class="promo-cta">' + esc(item.cta) + ' →</span>' +
    '</a>';
  }
  function coupangHTML() {
    var c = CFG.coupang;
    var link = String(c.link || '').trim();
    if (!/^https?:\/\//i.test(link)) {
      return '<div class="coupang-slot">' +
        '<div class="coupang-box">' +
          '<span class="ad-chip ad-chip--coupang">COUPANG</span>' +
          '<div class="ad-note"><strong>쿠팡 파트너스 추천 배너 자리</strong>' +
          '<span><code>config.js</code>의 <code>coupang.link</code>에 본인 파트너스 링크를 넣으면 이 자리에 추천 배너가 표시돼요</span></div>' +
        '</div>' +
        '<p class="disclosure">쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있습니다.</p>' +
      '</div>';
    }
    var media = String(c.image || '').trim();
    var imgHtml = /^https?:\/\//i.test(media)
      ? '<img class="coupang-img" src="' + esc(media) + '" alt="' + esc(c.title || '추천 상품') + '" loading="lazy">'
      : '';
    return '<div class="coupang-slot is-live">' +
      '<a class="coupang-link" href="' + esc(link) + '" target="_blank" rel="noopener sponsored" ' +
        'aria-label="' + esc((c.title || '쿠팡 추천') + ' — 쿠팡 파트너스 링크 (새 창)') + '">' +
        imgHtml +
        '<span class="coupang-copy">' +
          '<span class="coupang-kicker">COUPANG PARTNERS · 추천</span>' +
          '<strong>' + esc(c.title || '오늘의 추천 특가') + '</strong>' +
          '<span class="coupang-sub">' + esc(c.subtitle || '') + '</span>' +
        '</span>' +
        '<span class="coupang-cta">' + esc(c.cta || '구경하기') + ' →</span>' +
      '</a>' +
      '<p class="disclosure">쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있습니다.</p>' +
    '</div>';
  }
  function promoBlockInner(title) {
    var cards = PROMO_KEYS.map(function (k) { return promoCardHTML(CFG.promo[k]); }).join('');
    return '<div class="promo-head"><strong>' + esc(title || '이어서 보면 좋은 것') + '</strong><span>MORE FROM ORU</span></div>' +
      '<div class="promo-grid">' + cards + '</div>' + coupangHTML();
  }
  function mountPromoBlocks() {
    $$('[data-promo-block]').forEach(function (el) {
      el.innerHTML = promoBlockInner(el.getAttribute('data-promo-title') || '이어서 보면 좋은 것');
    });
  }
  /* 결과 화면 등에서 compact 한 줄 링크(작은 카드)만 필요할 때 */
  function promoMoreHTML() {
    return '<div class="promo-more">' + PROMO_KEYS.map(function (k) {
      var p = CFG.promo[k];
      return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.emoji + ' ' + p.kicker) + '</a>';
    }).join('') + '</div>';
  }

  /* ── AdSense 배너 슬롯 ──────────────────────────────────────────────── */
  var ADS = { client: '', ready: false };
  function setupBannerSlot(box, slotId) {
    var id = String(slotId || '').trim();
    if (!SLOT_RE.test(id)) {
      var note = $('.ad-note span', box);
      var key = box.getAttribute('data-ad-key') || 'bottomSlot';
      if (note) note.innerHTML = '<code>config.js</code>의 <code>adsense.' + esc(key) + '</code>에 AdSense <strong>광고 단위 ID</strong>(숫자)를 넣으면 여기에 배너 광고가 표시돼요';
      return;
    }
    box.classList.add('is-live');
    box.innerHTML = '';
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', ADS.client);
    ins.setAttribute('data-ad-slot', id);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    box.appendChild(ins);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }
  function initAdSense() {
    var a = CFG.adsense;
    var client = String(a.client || '').trim();
    if (!PUB_RE.test(client)) return; // 비어 있으면 플레이스홀더 유지, 외부 요청 없음
    ADS.client = client;
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    var script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
    if (a.frequencyHint) script.setAttribute('data-ad-frequency-hint', String(a.frequencyHint));
    if (a.test) script.setAttribute('data-adbreak-test', 'on');
    script.onload = function () { ADS.ready = true; };
    script.onerror = function () { ADS.ready = false; };
    document.head.appendChild(script);
    try { window.adConfig({ preloadAdBreaks: 'on', sound: 'on' }); } catch (e) {}
    $$('[data-ad-box]').forEach(function (box) {
      var key = box.getAttribute('data-ad-key') || 'bottomSlot';
      setupBannerSlot(box, a[key]);
    });
  }

  /* ── 사이트 이름 · 타이틀 ───────────────────────────────────────────── */
  function applySiteName() {
    if (CFG.siteName && CFG.siteName !== '오루 아케이드') {
      $$('[data-site-name]').forEach(function (el) { el.textContent = CFG.siteName; });
      var t = document.title;
      if (t.indexOf('오루 아케이드') !== -1) document.title = t.replace('오루 아케이드', CFG.siteName);
    }
  }

  /* ── 숫자 카운트업 ──────────────────────────────────────────────────── */
  function countUp(el, target, formatter, dur) {
    if (!el) return;
    var fmt = formatter || function (v) { return num(v); };
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var end = Math.round(Number(target) || 0);
    if (reduce || dur === 0) { el.textContent = fmt(end); return; }
    var start = null, total = dur || 620;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / total);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(end * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ── 간단한 콘페티(축하) ────────────────────────────────────────────── */
  function burst(host, count) {
    if (!host) return;
    var emojis = ['🎉', '✨', '💛', '💸', '🎊', '⭐', '🍀', '💰'];
    var n = count || 14;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'confetti-bit';
      s.textContent = emojis[randInt(emojis.length)];
      s.setAttribute('aria-hidden', 'true');
      s.style.left = (8 + randInt(84)) + '%';
      s.style.animationDelay = (randInt(220)) + 'ms';
      s.style.fontSize = (14 + randInt(14)) + 'px';
      host.appendChild(s);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1700); })(s);
    }
  }

  function initServiceWorker() {
    if ('serviceWorker' in navigator &&
        (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('../sw.js').catch(function () {});
      });
    }
  }

  function init() {
    applySiteName();
    initModals();
    mountPromoBlocks();
    initAdSense();
    initServiceWorker();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.Arcade = {
    CFG: CFG, PROMO_KEYS: PROMO_KEYS, $: $, $$: $$, esc: esc,
    num: num, won: won, manwon: manwon, clamp: clamp, randInt: randInt,
    todayKey: todayKey, storeGet: storeGet, storeSet: storeSet, pageUrl: pageUrl,
    toast: toast, openModal: openModal, closeModal: closeModal,
    copyText: copyText, buildShareRow: buildShareRow, promoMoreHTML: promoMoreHTML,
    countUp: countUp, burst: burst
  };
})();
