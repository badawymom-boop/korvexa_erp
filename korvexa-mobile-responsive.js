/* korvexa-mobile-responsive.js v3.0 — ضبط عرض القائمة الجانبية على الكمبيوتر والموبايل بدون أي فراغ أسود */
(function () {
  'use strict';

  function injectResponsiveStyles() {
    var vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement('meta');
      vp.name = 'viewport';
      document.head.appendChild(vp);
    }
    vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0';

    var oldStyle = document.getElementById('kvMobileResponsiveCss');
    if (oldStyle) oldStyle.remove();

    var style = document.createElement('style');
    style.id = 'kvMobileResponsiveCss';
    style.textContent =
      'html, body { max-width: 100vw; overflow-x: hidden !important; }' +
      '* { box-sizing: border-box; }' +

      /* 1. على الكمبيوتر (أكبر من 900px): القائمة الجانبية ظاهرة دائماً بدون فراغ أسود */
      '@media (min-width: 901px) {' +
        '.workspace { display: flex !important; width: 100% !important; }' +
        'aside.sidebar, .sidebar, #sidebar {' +
          'width: 260px !important; min-width: 260px !important; max-width: 260px !important;' +
          'display: flex !important; flex-direction: column !important; transform: none !important;' +
          'position: relative !important; top: 0 !important;' +
        '}' +
        'aside.sidebar.collapsed, .sidebar.collapsed, #sidebar.collapsed {' +
          'width: 0 !important; min-width: 0 !important; overflow: hidden !important; display: none !important;' +
        '}' +
        '.main-area, .main-content { flex: 1 !important; width: auto !important; min-width: 0 !important; }' +
      '}' +

      /* 2. على الموبايل والتابلت (900px فأقل): شريط علوي صف واحد + قائمة منزلقة Drawer */
      '@media (max-width: 900px) {' +
        'body { font-size: 14px !important; }' +
        '.topbar, header {' +
          'height: 52px !important; min-height: 52px !important; max-height: 52px !important;' +
          'padding: 0 10px !important; flex-wrap: nowrap !important; overflow: hidden !important;' +
          'display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 6px !important;' +
        '}' +
        '.topbar button, .topbar .btn, header button, header .btn {' +
          'padding: 5px 9px !important; font-size: .75rem !important; height: 32px !important;' +
          'display: inline-flex !important; align-items: center !important; justify-content: center !important; white-space: nowrap !important;' +
        '}' +
        '#btnTopAI, #btnTopHelp, #btnTopPOS, .topbar-user-info, #kvQuickPlusBtn { display: none !important; }' +

        'aside.sidebar, .sidebar, #sidebar {' +
          'position: fixed !important; top: 52px !important; bottom: 0 !important;' +
          'width: 275px !important; max-width: 82vw !important; z-index: 99998 !important;' +
          'overflow-y: auto !important; box-shadow: 0 20px 50px rgba(0,0,0,0.5) !important;' +
          'transition: transform 0.25s ease !important; display: flex !important; flex-direction: column !important;' +
        '}' +
        'html[dir="rtl"] aside.sidebar, html[dir="rtl"] .sidebar { right: 0 !important; left: auto !important; transform: translateX(105%) !important; }' +
        'html[dir="ltr"] aside.sidebar, html[dir="ltr"] .sidebar { left: 0 !important; right: auto !important; transform: translateX(-105%) !important; }' +
        'aside.sidebar.kv-mob-open, .sidebar.kv-mob-open { transform: translateX(0) !important; }' +

        '#kvMobileDrawerBackdrop { display: none; position: fixed; inset: 0; top: 52px; background: rgba(11,17,32,0.55); z-index: 99990; }' +
        '#kvMobileDrawerBackdrop.show { display: block !important; }' +

        '.main-area, .main-content, #mainContent { margin: 0 !important; width: 100% !important; max-width: 100vw !important; padding: 10px !important; }' +
        '.page-header { flex-direction: column !important; align-items: stretch !important; padding: 12px !important; gap: 10px !important; }' +
        '.page-header > div { width: 100% !important; justify-content: flex-start !important; }' +
        '#mainContent [style*="display:grid"], #mainContent [style*="display: grid"] { grid-template-columns: 1fr !important; gap: 10px !important; }' +
        '.card { padding: 12px !important; overflow-x: auto !important; }' +
        'table.kv-table { display: block !important; width: 100% !important; overflow-x: auto !important; white-space: nowrap !important; }' +
        'input.form-control, select.form-control, textarea.form-control { font-size: 16px !important; min-height: 40px !important; width: 100% !important; }' +
      '}';

    document.head.appendChild(style);
  }

  function setupSidebarController() {
    var backdrop = document.getElementById('kvMobileDrawerBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'kvMobileDrawerBackdrop';
      document.body.appendChild(backdrop);
    }

    function getSidebar() {
      return document.querySelector('aside.sidebar, .sidebar, #sidebar');
    }

    // التأكد من عدم بقاء القائمة مطوية بالخطأ على الكمبيوتر
    if (window.innerWidth > 900) {
      var sbInit = getSidebar();
      if (sbInit) sbInit.classList.remove('collapsed');
    }

    function closeMobileDrawer() {
      var sb = getSidebar();
      if (sb) sb.classList.remove('kv-mob-open');
      backdrop.classList.remove('show');
    }

    backdrop.onclick = closeMobileDrawer;

    document.addEventListener('click', function (e) {
      var menuBtn = e.target.closest('#btnToggleSidebar, .menu-toggle, .sidebar-toggle, button');
      if (menuBtn) {
        var txt = (menuBtn.textContent || '').trim();
        if (menuBtn.id === 'btnToggleSidebar' || txt.indexOf('القائمة') !== -1 || txt === '☰' || txt === 'Menu') {
          var sb = getSidebar();
          if (!sb) return;
          if (window.innerWidth <= 900) {
            e.preventDefault();
            e.stopPropagation();
            var willOpen = !sb.classList.contains('kv-mob-open');
            sb.classList.toggle('kv-mob-open', willOpen);
            backdrop.classList.toggle('show', willOpen);
          } else {
            sb.classList.toggle('collapsed');
          }
          return;
        }
      }

      if (window.innerWidth <= 900) {
        var sb2 = getSidebar();
        if (sb2 && sb2.contains(e.target)) {
          var clickedItem = e.target.closest('.nav-item, a, [data-route]');
          if (clickedItem && !clickedItem.querySelector('ul')) {
            setTimeout(closeMobileDrawer, 150);
          }
        }
      }
    }, true);
  }

  injectResponsiveStyles();
  setTimeout(setupSidebarController, 350);
})();
