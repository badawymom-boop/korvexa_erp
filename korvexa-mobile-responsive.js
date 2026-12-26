/* korvexa-mobile-responsive.js v1.0 — طبقة التجاوب الكامل للموبايل والتابلت (Mobile-First Responsive Engine) */
(function () {
  'use strict';

  function injectMobileViewportAndStyles() {
    // 1. التأكد من وجود وسم Viewport الصحيح لمنع التصغير أو التمدد العشوائي على الموبايل
    var vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement('meta');
      vp.name = 'viewport';
      document.head.appendChild(vp);
    }
    vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0';

    if (document.getElementById('kvMobileResponsiveCss')) return;

    var style = document.createElement('style');
    style.id = 'kvMobileResponsiveCss';
    style.textContent =
      'html, body { max-width: 100vw; overflow-x: hidden !important; }' +
      '* { box-sizing: border-box; }' +

      /* قواعد الموبايل والتابلت (أقل من 900px) */
      '@media (max-width: 900px) {' +
        'body { font-size: 14px !important; }' +

        /* الشريط العلوي */
        '.topbar, header {' +
          'height: auto !important; min-height: 52px !important; padding: 8px 10px !important;' +
          'flex-wrap: wrap !important; gap: 6px !important;' +
        '}' +
        '.topbar button, .topbar .btn, header button, header .btn {' +
          'padding: 5px 8px !important; font-size: .74rem !important;' +
        '}' +

        /* القائمة الجانبية كـ Drawer منزلق فوق المحتوى */
        '.sidebar, aside, #sidebar {' +
          'position: fixed !important; top: 52px !important; bottom: 0 !important;' +
          'width: 270px !important; max-width: 82vw !important; z-index: 9998 !important;' +
          'box-shadow: 0 20px 40px rgba(0,0,0,0.35) !important;' +
          'transition: transform 0.25s ease !important;' +
        '}' +
        'html[dir="rtl"] .sidebar, html[dir="rtl"] aside, html[dir="rtl"] #sidebar { right: 0 !important; left: auto !important; }' +
        'html[dir="ltr"] .sidebar, html[dir="ltr"] aside, html[dir="ltr"] #sidebar { left: 0 !important; right: auto !important; }' +
        '.sidebar.collapsed, aside.collapsed, #sidebar.collapsed {' +
          'display: none !important;' +
        '}' +

        /* منطقة المحتوى الرئيسي بعرض الشاشة الكامل */
        '.main-content, #mainContent, .content-wrapper {' +
          'margin-right: 0 !important; margin-left: 0 !important;' +
          'width: 100% !important; max-width: 100vw !important; padding: 10px !important;' +
        '}' +

        /* ترويسات الصفحات */
        '.page-header {' +
          'flex-direction: column !important; align-items: stretch !important;' +
          'padding: 12px !important; gap: 10px !important;' +
        '}' +
        '.page-header > div { width: 100% !important; justify-content: flex-start !important; }' +
        '.page-title { font-size: 1.05rem !important; }' +

        /* تحويل جميع الشبكات (Grids) ذات الأعمدة المتعددة إلى عمود واحد منظم */
        '#mainContent [style*="display:grid"], #mainContent [style*="display: grid"] {' +
          'grid-template-columns: 1fr !important; gap: 10px !important;' +
        '}' +

        /* البطاقات الأفقية (مثل بطاقات العملاء والقيود والأصول) */
        '.jf-entry-card, .cust-visual-row, .asset-visual-row, .coa-root-card {' +
          'flex-direction: column !important; align-items: flex-start !important;' +
          'padding: 12px !important; gap: 10px !important;' +
        '}' +
        '.jf-entry-card > div, .cust-visual-row > div, .asset-visual-row > div {' +
          'width: 100% !important; min-width: 0 !important; justify-content: space-between !important;' +
        '}' +

        /* الجداول قابلة للتمرير الأفقي النظيف بدون كسر الشاشة */
        '.card { padding: 12px !important; overflow-x: auto !important; }' +
        'table.kv-table { display: block !important; width: 100% !important; overflow-x: auto !important; white-space: nowrap !important; }' +

        /* النوافذ المنبثقة (Modals) بعرض الموبايل */
        '#jfDetailModal > div, #trMovesModal > div, #kvUniversalPreviewModal > div {' +
          'width: 96vw !important; max-width: 96vw !important; max-height: 90vh !important; margin: auto !important;' +
        '}' +

        /* حقول الإدخال والأزرار بحجم مريح للمس */
        'input.form-control, select.form-control, textarea.form-control {' +
          'font-size: 16px !important; min-height: 40px !important; width: 100% !important;' +
        '}' +
      '}';

    document.head.appendChild(style);
  }

  function bindMobileSidebarAutoClose() {
    // إغلاق القائمة الجانبية تلقائياً على الموبايل بمجرد الضغط على أي رابط بداخلها
    document.addEventListener('click', function (e) {
      if (window.innerWidth > 900) return;
      var sb = document.querySelector('.sidebar') || document.querySelector('aside') || document.getElementById('sidebar');
      if (!sb) return;

      var clickedNavItem = e.target.closest('.nav-item, .sidebar a, .sidebar li[data-route]');
      if (clickedNavItem && sb.contains(clickedNavItem)) {
        sb.classList.add('collapsed');
      }
    });

    // طي القائمة افتراضياً عند فتح البرنامج من الموبايل لأول مرة حتى لا تغطي الشاشة
    if (window.innerWidth <= 900) {
      var sb = document.querySelector('.sidebar') || document.querySelector('aside') || document.getElementById('sidebar');
      if (sb) sb.classList.add('collapsed');
    }
  }

  injectMobileViewportAndStyles();
  setTimeout(bindMobileSidebarAutoClose, 400);
})();
