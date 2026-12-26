/* korvexa-mobile-responsive.js v2.0 — التجاوب الكامل الاحترافي للموبايل (شريط علوي مدمج صف واحد + فتح/إغلاق القائمة الجانبية Drawer + ترتيب الشاشات) */
(function () {
  'use strict';

  function injectMobileViewportAndStyles() {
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

      '@media (max-width: 900px) {' +
        'body { font-size: 14px !important; }' +

        /* 1. شريط علوي مدمج في صف واحد نظيف (52px فقط) بدون تكدس الأزرار */
        '.topbar, header {' +
          'height: 52px !important; min-height: 52px !important; max-height: 52px !important;' +
          'padding: 0 10px !important; flex-wrap: nowrap !important; overflow: hidden !important;' +
          'display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 6px !important;' +
        '}' +
        '.topbar button, .topbar .btn, header button, header .btn {' +
          'padding: 5px 9px !important; font-size: .75rem !important; height: 32px !important;' +
          'display: inline-flex !important; align-items: center !important; justify-content: center !important; white-space: nowrap !important;' +
        '}' +
        /* إخفاء الأزرار الزائدة في شريط الموبايل فقط حتى لا ينكسر الصف */
        '#btnTopAI, #btnTopHelp, #btnTopPOS, .topbar-user-info, #kvQuickPlusBtn {' +
          'display: none !important;' +
        '}' +

        /* 2. القائمة الجانبية المنزلقة (Mobile Drawer) */
        'aside, .sidebar, #sidebar {' +
          'position: fixed !important; top: 52px !important; bottom: 0 !important;' +
          'width: 275px !important; max-width: 82vw !important; z-index: 99998 !important;' +
          'overflow-y: auto !important; box-shadow: 0 20px 50px rgba(0,0,0,0.5) !important;' +
          'transition: transform 0.25s ease !important;' +
          'display: block !important;' +
        '}' +
        'html[dir="rtl"] aside, html[dir="rtl"] .sidebar, html[dir="rtl"] #sidebar {' +
          'right: 0 !important; left: auto !important; transform: translateX(105%) !important;' +
        '}' +
        'html[dir="ltr"] aside, html[dir="ltr"] .sidebar, html[dir="ltr"] #sidebar {' +
          'left: 0 !important; right: auto !important; transform: translateX(-105%) !important;' +
        '}' +
        'aside.kv-mob-open, .sidebar.kv-mob-open, #sidebar.kv-mob-open {' +
          'transform: translateX(0) !important;' +
        '}' +

        /* خلفية معتمة خلف القائمة المفتوحة */
        '#kvMobileDrawerBackdrop {' +
          'display: none; position: fixed; inset: 0; top: 52px; background: rgba(11,17,32,0.55); z-index: 99990;' +
        '}' +
        '#kvMobileDrawerBackdrop.show { display: block !important; }' +

        /* 3. منطقة المحتوى الرئيسي بعرض الشاشة الكامل */
        '.main-content, #mainContent, .content-wrapper, .main-area {' +
          'margin-right: 0 !important; margin-left: 0 !important;' +
          'width: 100% !important; max-width: 100vw !important; padding: 10px !important;' +
        '}' +

        /* 4. ترويسات الصفحات والشبكات */
        '.page-header { flex-direction: column !important; align-items: stretch !important; padding: 12px !important; gap: 10px !important; }' +
        '.page-header > div { width: 100% !important; justify-content: flex-start !important; }' +
        '.page-title { font-size: 1.05rem !important; }' +
        '#mainContent [style*="display:grid"], #mainContent [style*="display: grid"] { grid-template-columns: 1fr !important; gap: 10px !important; }' +
        '.card { padding: 12px !important; overflow-x: auto !important; }' +
        'table.kv-table { display: block !important; width: 100% !important; overflow-x: auto !important; white-space: nowrap !important; }' +
        'input.form-control, select.form-control, textarea.form-control { font-size: 16px !important; min-height: 40px !important; width: 100% !important; }' +
      '}';

    document.head.appendChild(style);
  }

  function setupMobileDrawerController() {
    var backdrop = document.getElementById('kvMobileDrawerBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'kvMobileDrawerBackdrop';
      document.body.appendChild(backdrop);
    }

    function getSidebar() {
      return document.querySelector('aside, .sidebar, #sidebar');
    }

    function closeDrawer() {
      var sb = getSidebar();
      if (sb) sb.classList.remove('kv-mob-open');
      backdrop.classList.remove('show');
    }

    function toggleDrawer() {
      var sb = getSidebar();
      if (!sb) return;
      var willOpen = !sb.classList.contains('kv-mob-open');
      if (willOpen) {
        sb.classList.add('kv-mob-open');
        backdrop.classList.add('show');
      } else {
        closeDrawer();
      }
    }

    backdrop.onclick = closeDrawer;

    // التقاط الضغط على زر "☰ القائمة" في الموبايل لفتح وإغلاق القائمة الجانبية 100%
    document.addEventListener('click', function (e) {
      if (window.innerWidth > 900) return;

      var menuBtn = e.target.closest('#btnToggleSidebar, .menu-toggle, .sidebar-toggle, button');
      if (menuBtn) {
        var txt = (menuBtn.textContent || '').trim();
        if (menuBtn.id === 'btnToggleSidebar' || txt.indexOf('القائمة') !== -1 || txt === '☰' || txt === 'Menu') {
          e.preventDefault();
          e.stopPropagation();
          toggleDrawer();
          return;
        }
      }

      // إغلاق القائمة تلقائياً عند اختيار أي عنصر بداخلها
      var sb = getSidebar();
      if (sb && sb.contains(e.target)) {
        var clickedItem = e.target.closest('.nav-item, a, li[data-route], [data-route]');
        if (clickedItem && !clickedItem.querySelector('ul')) {
          setTimeout(closeDrawer, 150);
        }
      }
    }, true);
  }

  injectMobileViewportAndStyles();
  setTimeout(setupMobileDrawerController, 400);
})();
