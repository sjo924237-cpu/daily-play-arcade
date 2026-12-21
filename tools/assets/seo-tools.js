/* ============================================================================
   오루 아케이드 · 생활·수익 도구 6종 공용 스크립트 (tools/assets/seo-tools.js)
   ----------------------------------------------------------------------------
   · tools.js(window.Arcade) 뒤에 불러옵니다.
   · config.js 의 shop(블로그스팟·스마트스토어·Gumroad) · coupang.link / coupang.items 를 읽어
     - 추천템 카드의 링크를 쿠팡 파트너스 링크(키별)로 자동 교체
     - 쿠팡 추천 배너 슬롯 렌더 (비어 있으면 플레이스홀더)
     - 하단 채널 배너(블로그스팟 · 스마트스토어 · Gumroad) 렌더
   · 외부 라이브러리 없이 동작하며, config 값이 비면 외부 요청은 0건입니다.
   ========================================================================== */
(function () {
  'use strict';
  var RAW = window.ARCADE_CONFIG || {};
  var A = window.Arcade || {};
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var SHOP_DEFAULTS = {
    blog: {
      badge: 'BLOGSPOT', accent: '#8dff5c', emoji: '📝', kicker: '생활꿀팁 리뷰노트',
      title: '자취·살림·절약 꿀팁 매일 업데이트',
      desc: '생활꿀팁, 리뷰, 레시피, 살림 정보를 정리하는 블로그',
      cta: '블로그 보러가기', url: 'https://daily-life-tips-note.blogspot.com/'
    },
    smartstore: {
      badge: 'SMARTSTORE', accent: '#35e0ff', emoji: '🛒', kicker: '센메타 스마트스토어',
      title: '생활 아이템 · 디지털 상품 모음',
      desc: '자취·건강·식단에 필요한 아이템을 엄선해 올리는 스마트스토어',
      cta: '스토어 구경하기', url: 'https://smartstore.naver.com/senmeta'
    },
    gumroad: {
      badge: 'GUMROAD', accent: '#ff4d9d', emoji: '💾', kicker: '오루 아케이드 Gumroad',
      title: '계산 시트 · 디지털 템플릿',
      desc: 'LTV·CAC 시트, 식단·가계부 템플릿 등 바로 쓰는 디지털 상품',
      cta: 'Gumroad 가기', url: 'https://oruarcade.gumroad.com'
    }
  };
  var SHOP = {};
  Object.keys(SHOP_DEFAULTS).forEach(function (k) {
    SHOP[k] = Object.assign({}, SHOP_DEFAULTS[k], (RAW.shop && RAW.shop[k]) || {});
  });

  function toast(msg) {
    if (A.toast) { A.toast(msg); return; }
    var t = $('#toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function copyText(text) {
    if (A.copyText) return A.copyText(text);
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy'); document.body.removeChild(ta);
      return Promise.resolve(ok);
    } catch (e) { return Promise.resolve(false); }
  }

  /* ── 쿠팡 파트너스 슬롯 ─────────────────────────────────────────────── */
  function isHttp(u) { return /^https?:\/\//i.test(String(u || '').trim()); }
  function renderCoupangSlots() {
    var c = Object.assign({ link: '', image: '', title: '오늘의 추천 특가', subtitle: '쿠팡 파트너스 추천 상품 모아보기', cta: '구경하기' }, RAW.coupang || {});
    $$('[data-coupang-slot]').forEach(function (el) {
      var key = el.getAttribute('data-coupang-slot') || '';
      var itemLink = (c.items && key && isHttp(c.items[key])) ? c.items[key] : '';
      var link = itemLink || (isHttp(c.link) ? c.link : '');
      var title = el.getAttribute('data-coupang-title') || c.title || '오늘의 추천 특가';
      var subtitle = el.getAttribute('data-coupang-subtitle') || c.subtitle || '';
      if (!link) {
        el.innerHTML = '<div class="coupang-slot">' +
          '<div class="coupang-box">' +
            '<span class="ad-chip ad-chip--coupang">COUPANG</span>' +
            '<div class="ad-note"><strong>' + esc(title) + ' · 추천템 자리</strong>' +
            '<span><code>config.js</code>의 <code>coupang.items' + (key ? '.' + esc(key) : '') + '</code> 또는 <code>coupang.link</code>에 쿠팡 파트너스 링크를 넣으면 여기에 추천 상품이 표시돼요</span></div>' +
          '</div>' +
          '<p class="disclosure">쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있습니다.</p>' +
        '</div>';
        return;
      }
      var media = String(itemLink ? (el.getAttribute('data-coupang-image') || c.image || '') : (c.image || '')).trim();
      var imgHtml = isHttp(media)
        ? '<img class="coupang-img" src="' + esc(media) + '" alt="' + esc(title) + '" loading="lazy">'
        : '';
      el.innerHTML = '<div class="coupang-slot is-live">' +
        '<a class="coupang-link" href="' + esc(link) + '" target="_blank" rel="noopener sponsored" aria-label="' + esc(title + ' — 쿠팡 파트너스 링크 (새 창)') + '">' +
          imgHtml +
          '<span class="coupang-copy"><span class="coupang-kicker">COUPANG PARTNERS · 추천</span>' +
          '<strong>' + esc(title) + '</strong>' +
          '<span class="coupang-sub">' + esc(subtitle) + '</span></span>' +
          '<span class="coupang-cta">' + esc(c.cta || '구경하기') + ' →</span>' +
        '</a>' +
        '<p class="disclosure">쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있습니다.</p>' +
      '</div>';
    });
  }

  /* ── 추천템 카드: config.coupang.items[key] 가 있으면 쿠팡 링크로 교체 ── */
  function hydrateRecoLinks() {
    var items = (RAW.coupang && RAW.coupang.items) || {};
    $$('[data-reco-key]').forEach(function (a) {
      var key = a.getAttribute('data-reco-key');
      if (key && isHttp(items[key])) {
        a.setAttribute('href', items[key]);
        a.setAttribute('rel', 'noopener sponsored');
        var badge = $('.reco-badge', a);
        if (badge) badge.textContent = 'COUPANG · 추천';
        var cta = $('.reco-cta', a);
        if (cta) cta.textContent = '쿠팡에서 보기 →';
      }
    });
  }

  /* ── 하단 채널 배너 ─────────────────────────────────────────────────── */
  function shopCardHTML(item) {
    return '<a class="shop-card" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer" style="--accent:' + esc(item.accent) + '" aria-label="' + esc(item.title + ' — ' + item.cta + ' (새 창)') + '">' +
      '<span class="reco-badge" style="color:' + esc(item.accent) + '">' + esc(item.emoji + ' ' + item.badge) + '</span>' +
      '<strong>' + esc(item.title) + '</strong>' +
      '<span>' + esc(item.desc) + '</span>' +
      '<span class="shop-cta">' + esc(item.cta) + ' →</span>' +
    '</a>';
  }
  function renderShopPromos() {
    $$('[data-shop-promo]').forEach(function (el) {
      var keys = (el.getAttribute('data-shop-keys') || 'blog,smartstore,gumroad').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var title = el.getAttribute('data-shop-title') || '생활꿀팁 · 쇼핑 · 디지털 상품';
      el.innerHTML = '<div class="promo-head"><strong>' + esc(title) + '</strong><span>FROM ORU</span></div>' +
        '<div class="shop-promo-grid">' + keys.map(function (k) { return shopCardHTML(SHOP[k]); }).join('') + '</div>';
    });
    $$('[data-shop-link]').forEach(function (a) {
      var k = a.getAttribute('data-shop-link');
      if (SHOP[k]) a.setAttribute('href', SHOP[k].url);
    });
  }

  /* ── JSON 하이라이트 (스키마 생성기용) ──────────────────────────────── */
  function highlightJSON(jsonText) {
    return esc(jsonText)
      .replace(/(&quot;(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\&])*?&quot;)(\s*:)?/g, function (m, str, colon) {
        if (colon) return '<span class="json-key">' + str + '</span>' + colon;
        return '<span class="json-str">' + str + '</span>';
      })
      .replace(/\b(true|false)\b/g, '<span class="json-bool">$1</span>')
      .replace(/\b(null)\b/g, '<span class="json-bool">$1</span>')
      .replace(/(:\s*)(-?\d+(?:\.\d+)?)(?=\s*[,}\n])/g, '$1<span class="json-num">$2</span>');
  }

  function init() {
    renderCoupangSlots();
    hydrateRecoLinks();
    renderShopPromos();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.SeoTools = {
    SHOP: SHOP, esc: esc, toast: toast, copyText: copyText,
    highlightJSON: highlightJSON, renderCoupangSlots: renderCoupangSlots
  };
})();
