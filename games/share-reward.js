/* ============================================================================
   오루 아케이드 · 공통 '친구 공유 리워드' 모듈 (게임 1~8호 공용)
   ----------------------------------------------------------------------------
   사용법 (게임 인라인 스크립트 안):
     OruShareReward.configure({
       gameId: 'jelly-merge',
       gameTitle: '네온 젤리 머지',
       benefit: '부활권 1회',
       shareText: '...',
       onGrant: function () { 실제 게임 혜택 지급; return '지급 메시지'; }
     });
     // 새 판 시작 시: OruShareReward.resetForNewRun();

   · Web Share API 공유 완료 또는 클립보드 링크 복사 성공 시에만 혜택을 지급합니다.
   · 판당 1회 제한 (resetForNewRun() 호출 전까지 재지급 없음).
   · 외부 라이브러리 없이 단독 동작하며, UI 스타일은 이 파일이 직접 주입합니다.
   ========================================================================== */
(function () {
  'use strict';
  if (window.OruShareReward) return;

  var cfg = {
    gameId: '',
    gameTitle: '',
    benefit: '부활권 1회',
    shareText: '',
    onGrant: null
  };
  var claimed = false;
  var busy = false;
  var mounted = false;
  var statusMsg = '';
  var statusKind = '';
  var toastTimer = 0;
  var ui = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function injectStyle() {
    if (document.getElementById('osr-style')) return;
    var css = [
      '#osr-fab{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:9990;',
      'width:46px;min-height:58px;padding:6px 3px 5px;border:1.5px solid rgba(255,216,77,.65);border-right:0;',
      'border-radius:14px 0 0 14px;background:linear-gradient(145deg,#24315f,#3d1d59);color:#ffe27a;',
      'box-shadow:0 8px 20px rgba(0,0,0,.48);cursor:pointer;display:flex;flex-direction:column;align-items:center;',
      'justify-content:center;gap:2px;font:900 9.5px/1.15 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;',
      'letter-spacing:-.02em;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:filter .15s,transform .15s}',
      '#osr-fab:hover{filter:brightness(1.12)}',
      '#osr-fab:active{transform:translateY(-50%) scale(.96)}',
      '#osr-fab .osr-fab-ico{font-size:21px;line-height:1;filter:drop-shadow(0 2px 5px rgba(255,180,40,.55))}',
      '#osr-fab .osr-fab-txt{display:block;text-align:center;word-break:keep-all}',
      '#osr-fab.is-claimed{border-color:rgba(141,255,92,.65);color:#c9ff9d;background:linear-gradient(145deg,#173d31,#1f3b21)}',
      '#osr-fab.is-claimed .osr-fab-ico{filter:none}',
      '#osr-fab[disabled]{opacity:.72;cursor:default}',
      '.osr-modal{position:fixed;inset:0;z-index:9995;display:flex;align-items:flex-end;justify-content:center;font-family:"Pretendard","Pretendard Variable","Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",system-ui,sans-serif}',
      '.osr-modal[hidden]{display:none!important}',
      '.osr-backdrop{position:absolute;inset:0;background:rgba(2,4,12,.78);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}',
      '.osr-sheet{position:relative;width:min(470px,100%);max-height:90vh;overflow:auto;padding:24px 20px calc(20px + env(safe-area-inset-bottom));',
      'border-radius:26px 26px 0 0;border:1.5px solid rgba(255,255,255,.18);border-bottom:0;',
      'background:linear-gradient(180deg,#1b2654,#101735);color:#f4f6ff;box-shadow:0 -24px 70px rgba(0,0,0,.65);animation:osrUp .22s ease}',
      '@keyframes osrUp{from{transform:translateY(26px);opacity:.35}to{transform:none;opacity:1}}',
      '.osr-x{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.09);color:#cfd5ee;font-size:16px;cursor:pointer}',
      '.osr-x:hover{background:rgba(255,255,255,.18);color:#fff}',
      '.osr-eyebrow{margin:0 0 8px;font:800 10.5px/1 ui-monospace,monospace;letter-spacing:.16em;color:#ffd84d}',
      '.osr-title{margin:0 34px 8px 0;font-size:22px;line-height:1.28;font-weight:900;letter-spacing:-.03em;word-break:keep-all}',
      '.osr-title em{font-style:normal;color:#ffd84d}',
      '.osr-lead{margin:0 0 14px;color:#b7bfdd;font-size:13.5px;line-height:1.65;word-break:keep-all}',
      '.osr-benefit{display:flex;align-items:center;gap:10px;padding:13px 14px;border-radius:15px;border:1px solid rgba(255,216,77,.38);background:rgba(255,216,77,.09);margin-bottom:14px}',
      '.osr-benefit b{flex:none;padding:5px 8px;border-radius:7px;background:#ffd84d;color:#1a1300;font-size:11px;font-weight:900}',
      '.osr-benefit span{font-size:13.5px;font-weight:800;color:#ffe9ad;line-height:1.4;word-break:keep-all}',
      '.osr-actions{display:flex;flex-direction:column;gap:9px}',
      '.osr-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 16px;border-radius:15px;border:0;cursor:pointer;font:900 15px/1.2 "Pretendard","Apple SD Gothic Neo",sans-serif;letter-spacing:-.01em;transition:filter .15s,transform .1s}',
      '.osr-btn[hidden]{display:none!important}',
      '.osr-btn:active{transform:translateY(1px)}',
      '.osr-btn:hover{filter:brightness(1.06)}',
      '.osr-btn[disabled]{opacity:.55;cursor:default;filter:none}',
      '.osr-btn-primary{background:linear-gradient(135deg,#ffd84d,#ffb23e);color:#1a1300;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}',
      '.osr-btn-soft{background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.2);color:#f4f6ff}',
      '.osr-btn-ghost{background:none;border:1.5px solid rgba(255,255,255,.16);color:#b7bfdd;min-height:46px;font-size:14px}',
      '.osr-status{min-height:20px;margin:12px 2px 0;font-size:12.5px;font-weight:800;line-height:1.5;color:#ffd84d;word-break:keep-all}',
      '.osr-status.is-ok{color:#a6ff7a}',
      '.osr-status.is-err{color:#ff8b9b}',
      '.osr-note{margin:8px 2px 0;color:#8e96b8;font-size:11px;line-height:1.55;word-break:keep-all}',
      '.osr-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10000;max-width:calc(100% - 36px);padding:12px 18px;border-radius:999px;background:#f4f6ff;color:#0b1030;font:800 13.5px/1.4 "Pretendard","Apple SD Gothic Neo",sans-serif;box-shadow:0 16px 36px rgba(0,0,0,.5);text-align:center}',
      '.osr-toast[hidden]{display:none!important}',
      '@media (min-width:640px){.osr-modal{align-items:center;padding:20px}.osr-sheet{border-radius:24px;border-bottom:1.5px solid rgba(255,255,255,.18);padding-bottom:22px}}',
      '@media (max-width:380px){#osr-fab{width:42px;min-height:52px;padding:5px 2px;font-size:9px}.osr-sheet{padding-left:16px;padding-right:16px}}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'osr-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function showToast(msg) {
    if (!ui.toast) return;
    ui.toast.textContent = msg;
    ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (ui.toast) ui.toast.hidden = true; }, 3200);
  }

  function buildModal() {
    var m = document.createElement('div');
    m.className = 'osr-modal';
    m.id = 'osr-modal';
    m.hidden = true;
    m.innerHTML =
      '<div class="osr-backdrop" data-osr-close></div>' +
      '<div class="osr-sheet" role="dialog" aria-modal="true" aria-labelledby="osr-title">' +
        '<button class="osr-x" type="button" data-osr-close aria-label="닫기">✕</button>' +
        '<p class="osr-eyebrow">FRIEND SHARE REWARD</p>' +
        '<h2 class="osr-title" id="osr-title"></h2>' +
        '<p class="osr-lead"></p>' +
        '<div class="osr-benefit"><b>이번 판 혜택</b><span data-osr-benefit></span></div>' +
        '<div class="osr-actions">' +
          '<button class="osr-btn osr-btn-primary" type="button" data-osr-share></button>' +
          '<button class="osr-btn osr-btn-soft" type="button" data-osr-copy>🔗 링크 복사하고 혜택 받기</button>' +
          '<button class="osr-btn osr-btn-ghost" type="button" data-osr-close>게임으로 돌아가기</button>' +
        '</div>' +
        '<p class="osr-status" data-osr-status aria-live="polite"></p>' +
        '<p class="osr-note">공유 또는 링크 복사가 실제로 완료됐을 때만 지급되고, 판당 1회로 제한됩니다. 입력·기록은 이 기기에만 저장돼요.</p>' +
      '</div>';
    document.body.appendChild(m);
    return m;
  }

  function render() {
    if (!mounted) return;
    var hasNative = typeof navigator.share === 'function';
    ui.title.innerHTML = '🎁 친구에게 공유하고<br><em>' + esc(cfg.benefit) + '</em> 받기';
    ui.lead.textContent = (cfg.gameTitle ? '「' + cfg.gameTitle + '」' : '이 게임') +
      '을 친구에게 공유하거나 링크를 복사하면 이번 판에 ' + cfg.benefit + '이(가) 바로 지급돼요.';
    ui.benefit.textContent = cfg.benefit + ' · 판당 1회';
    if (hasNative) {
      ui.shareBtn.hidden = false;
      ui.shareBtn.textContent = '📲 카카오톡·친구에게 공유';
      ui.shareBtn.disabled = claimed || busy;
      ui.copyBtn.textContent = '🔗 링크 복사하고 혜택 받기';
      ui.copyBtn.className = 'osr-btn osr-btn-soft';
    } else {
      // Web Share API가 없는 환경에서는 복사 버튼 하나만 주 버튼으로 노출
      ui.shareBtn.hidden = true;
      ui.copyBtn.textContent = '📋 링크 복사하고 혜택 받기';
      ui.copyBtn.className = 'osr-btn osr-btn-primary';
    }
    ui.copyBtn.disabled = claimed || busy;
    ui.status.textContent = statusMsg;
    ui.status.className = 'osr-status' + (statusKind === 'ok' ? ' is-ok' : (statusKind === 'err' ? ' is-err' : ''));
    ui.fab.classList.toggle('is-claimed', claimed);
    ui.fab.disabled = claimed;
    ui.fab.setAttribute('aria-label', claimed ? cfg.gameTitle + ' 공유 보상 받음' : cfg.gameTitle + ' 친구에게 공유하고 ' + cfg.benefit + ' 받기');
    ui.fab.querySelector('.osr-fab-ico').textContent = claimed ? '✓' : '🎁';
    ui.fab.querySelector('.osr-fab-txt').textContent = claimed ? '완료' : '공유';
  }

  function openModal() {
    if (!mounted) return;
    statusMsg = claimed ? '이번 판 공유 혜택은 이미 지급됐어요.' : '';
    statusKind = claimed ? 'ok' : '';
    render();
    ui.modal.hidden = false;
    document.body.classList.add('osr-open');
    try { ui.shareBtn.focus({ preventScroll: true }); } catch (e) {}
  }

  function closeModal() {
    if (!mounted) return;
    ui.modal.hidden = true;
    document.body.classList.remove('osr-open');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function shareUrl() {
    try { return location.origin + location.pathname; } catch (e) { return location.href; }
  }

  function payload() {
    var text = cfg.shareText || ((cfg.gameTitle || '오루 아케이드') + ' 같이 한 판 해볼래? 🎮');
    return { title: (cfg.gameTitle || document.title || '오루 아케이드'), text: text, url: shareUrl() };
  }

  function grant(source) {
    if (claimed) {
      statusMsg = '이번 판 공유 혜택은 이미 지급됐어요.';
      statusKind = 'ok';
      render();
      return;
    }
    var msg = '';
    try {
      msg = (typeof cfg.onGrant === 'function') ? cfg.onGrant(source) : '';
    } catch (e) {
      statusMsg = '혜택 지급 중 문제가 생겼어요. 새로고침 후 다시 시도해 주세요.';
      statusKind = 'err';
      busy = false;
      render();
      return;
    }
    if (msg === false) {
      statusMsg = '지금은 혜택을 받을 수 없어요. 게임을 시작한 뒤 다시 시도해 주세요.';
      statusKind = 'err';
      busy = false;
      render();
      return;
    }
    claimed = true;
    busy = false;
    statusMsg = (msg ? String(msg) : cfg.benefit + '이(가) 지급됐어요!') + ' (판당 1회)';
    statusKind = 'ok';
    render();
    showToast('🎁 공유 보상 지급! ' + (msg ? String(msg) : cfg.benefit));
  }

  function doNativeShare() {
    if (busy || claimed) return;
    if (typeof navigator.share !== 'function') { doCopy(); return; }
    var p = payload();
    busy = true;
    statusMsg = '공유 창을 여는 중…';
    statusKind = '';
    render();
    var settled = false;
    try {
      navigator.share({ title: p.title, text: p.text, url: p.url }).then(function () {
        if (settled) return;
        settled = true;
        grant('share');
      }).catch(function (err) {
        if (settled) return;
        settled = true;
        busy = false;
        if (err && err.name === 'AbortError') {
          statusMsg = '공유가 취소됐어요. 링크 복사로도 혜택을 받을 수 있어요.';
          statusKind = '';
        } else {
          statusMsg = '공유 창을 열지 못해 링크 복사로 진행해 주세요.';
          statusKind = 'err';
        }
        render();
      });
    } catch (e) {
      busy = false;
      statusMsg = '공유 창을 열지 못해 링크 복사로 진행해 주세요.';
      statusKind = 'err';
      render();
    }
  }

  function doCopy() {
    if (busy || claimed) return;
    var p = payload();
    busy = true;
    statusMsg = '링크를 복사하는 중…';
    statusKind = '';
    render();
    copyText(p.text + '\n' + p.url).then(function (ok) {
      if (ok) {
        grant('copy');
      } else {
        busy = false;
        statusMsg = '자동 복사가 안 됐어요. 주소창의 링크를 직접 복사해 주세요.';
        statusKind = 'err';
        render();
      }
    });
  }

  function bindEvents() {
    ui.fab.addEventListener('click', openModal);
    ui.modal.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('[data-osr-close]')) { closeModal(); return; }
      if (t && t.closest && t.closest('[data-osr-share]')) { doNativeShare(); return; }
      if (t && t.closest && t.closest('[data-osr-copy]')) { doCopy(); return; }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && ui.modal && !ui.modal.hidden) closeModal();
    });
  }

  function mount() {
    if (mounted || !document.body) return;
    injectStyle();
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'osr-fab';
    fab.innerHTML = '<span class="osr-fab-ico" aria-hidden="true">🎁</span><span class="osr-fab-txt">공유 혜택</span>';
    document.body.appendChild(fab);
    var modal = buildModal();
    var toast = document.createElement('div');
    toast.className = 'osr-toast';
    toast.id = 'osr-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.hidden = true;
    document.body.appendChild(toast);
    ui.fab = fab;
    ui.modal = modal;
    ui.toast = toast;
    ui.sheet = modal.querySelector('.osr-sheet');
    ui.title = modal.querySelector('.osr-title');
    ui.lead = modal.querySelector('.osr-lead');
    ui.benefit = modal.querySelector('[data-osr-benefit]');
    ui.shareBtn = modal.querySelector('[data-osr-share]');
    ui.copyBtn = modal.querySelector('[data-osr-copy]');
    ui.status = modal.querySelector('[data-osr-status]');
    mounted = true;
    bindEvents();
    render();
  }

  function ensureMounted() {
    if (document.body) { mount(); }
    else { document.addEventListener('DOMContentLoaded', mount, { once: true }); }
  }

  var api = {
    configure: function (opts) {
      opts = opts || {};
      if (opts.gameId) cfg.gameId = String(opts.gameId);
      if (opts.gameTitle) cfg.gameTitle = String(opts.gameTitle);
      if (opts.benefit) cfg.benefit = String(opts.benefit);
      if (opts.shareText) cfg.shareText = String(opts.shareText);
      if (typeof opts.onGrant === 'function') cfg.onGrant = opts.onGrant;
      ensureMounted();
      render();
      return api;
    },
    resetForNewRun: function () {
      claimed = false;
      busy = false;
      statusMsg = '';
      statusKind = '';
      if (mounted) render();
      return api;
    },
    isClaimed: function () { return claimed; },
    open: openModal,
    close: closeModal,
    getConfig: function () { return { gameId: cfg.gameId, gameTitle: cfg.gameTitle, benefit: cfg.benefit }; }
  };

  window.OruShareReward = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { ensureMounted(); }, { once: true });
  } else {
    ensureMounted();
  }
})();
