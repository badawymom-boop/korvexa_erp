/* korvexa-mobile-responsive.js — استجابة كاملة للموبايل والتابلت والكمبيوتر */
(function () {
  'use strict';

  function applyResponsiveLayout() {
    var existing = document.getElementById('kvResponsiveCoreCss');
    if (existing) existing.remove();

    var css = document.createElement('style');
    css.id = 'kvResponsiveCoreCss';
    css.textContent = `
      html, body { max-width: 100vw; overflow-x: hidden; }

      @media (min-width: 901px) {
        .workspace { display: flex; width: 100%; }
        aside.sidebar, .sidebar { width: 260px; min-width: 260px; flex-shrink: 0; }
        aside.sidebar.collapsed, .sidebar.collapsed { display: none !important; }
        .main-area, .main-content { flex: 1; min-width: 0; }
      }

      @media (max-width: 900px) {
        .topbar {
          height: 52px; padding: 0 8px; display: flex; align-items: center;
          justify-content: space-between; gap: 4px; flex-wrap: nowrap;
        }
        .topbar .top-pill, .topbar button {
          padding: 4px 8px !important; font-size: 12px !important; height: 32px !important;
        }
        #btnTopAI, #btnTopHelp, #btnTopPOS, .topbar-user-info, #kvQuickPlusBtn {
          display: none !important;
        }
        aside.sidebar, .sidebar {
          display: none !important;
          position: fixed !important; top: 52px !important; bottom: 0 !important; right: 0 !important;
          width: 270px !important; max-width: 82vw !important; z-index: 99998 !important;
          overflow-y: auto !important; box-shadow: -8px 0 30px rgba(0,0,0,0.45) !important;
        }
        aside.sidebar.kv-mob-open, .sidebar.kv-mob-open {
          display: flex !important; flex-direction: column !important;
        }
        #kvMobBackdrop {
          display: none; position: fixed; inset: 0; top: 52px;
          background: rgba(15,23,42,0.55); z-index: 99990;
        }
        #kvMobBackdrop.active { display: block; }
        .main-area, .main-content, #mainContent {
          width: 100% !important; max-width: 100vw !important; margin: 0 !important; padding: 10px !important;
        }
        .page-header { flex-direction: column !important; align-items: stretch !important; gap: 8px !important; }
        #mainContent [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
        .card { padding: 12px !important; overflow-x: auto !important; }
        table.kv-table { display: block; width: 100%; overflow-x: auto; white-space: nowrap; }
        input.form-control, select.form-control { font-size: 16px !important; min-height: 40px; }
      }
    `;
    document.head.appendChild(css);
  }

  function bindDrawerEvents() {
    var backdrop = document.getElementById('kvMobBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'kvMobBackdrop';
      document.body.appendChild(backdrop);
    }

    function getSidebar() {
      return document.querySelector('aside.sidebar, .sidebar');
    }

    function closeDrawer() {
      var sb = getSidebar();
      if (sb) sb.classList.remove('kv-mob-open');
      backdrop.classList.remove('active');
    }

    backdrop.onclick = closeDrawer;

    document.addEventListener('click', function (e) {
      var toggle = e.target.closest('#btnToggleSidebar, .menu-toggle, .sidebar-toggle');
      if (toggle) {
        var sb = getSidebar();
        if (!sb) return;
        e.preventDefault();
        e.stopPropagation();
        if (window.innerWidth <= 900) {
          var open = !sb.classList.contains('kv-mob-open');
          sb.classList.toggle('kv-mob-open', open);
          backdrop.classList.toggle('active', open);
        } else {
          sb.classList.toggle('collapsed');
        }
        return;
      }

      if (window.innerWidth <= 900) {
        var sb2 = getSidebar();
        if (sb2 && sb2.contains(e.target) && e.target.closest('.sb-sub-btn, [data-route]')) {
          setTimeout(closeDrawer, 120);
        }
      }
    }, true);
  }

  applyResponsiveLayout();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindDrawerEvents);
  } else {
    bindDrawerEvents();
  }
})();
