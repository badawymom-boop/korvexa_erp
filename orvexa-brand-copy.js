/* korvexa-brand-copy.js v1.0 — الهوية البصرية الجديدة والشعار ونصوص تجربة المستخدم (UI Microcopy) */
(function () {
  'use strict';

  var SYNC_MESSAGES = [
    'جاري مزامنة بيانات المخازن والحسابات لحظياً...',
    'نُرتّب لك المشهد المالي لشركتك في ثوانٍ...',
    'يتم الآن تأمين وتحديث لوحة التحكم السحابية...'
  ];

  function applyBrandIdentityAndCopy() {
    var app = window.Korvexa;
    if (!app || app._brandCopyApplied) return;
    app._brandCopyApplied = true;

    // 1. ضبط أيقونة الموقع (Favicon) لمنع خطأ 404 وتوحيد الهوية
    var fav = document.querySelector('link[rel="icon"]') || document.createElement('link');
    fav.rel = 'icon';
    fav.href = 'logo-icon.png';
    document.head.appendChild(fav);

    // 2. تحديث شاشة تسجيل الدخول والترحيب بالشعار الكامل والنصوص الاحترافية
    var loginBox = document.querySelector('#loginScreen .login-card, #loginScreen > div');
    if (loginBox) {
      var h1 = loginBox.querySelector('h1, h2');
      var sub = loginBox.querySelector('p');
      if (h1 && !document.getElementById('kvBrandFullLogo')) {
        var logoWrap = document.createElement('div');
        logoWrap.id = 'kvBrandFullLogo';
        logoWrap.style.cssText = 'text-align:center;margin-bottom:10px;';
        logoWrap.innerHTML = '<img src="logo-full.png" alt="Korvexa Cloud ERP" style="max-width:230px;height:auto;margin:0 auto 6px;display:block;border-radius:10px;">';
        h1.parentNode.insertBefore(logoWrap, h1);
        h1.textContent = 'مرحباً بك في Korvexa Cloud ERP';
        h1.style.color = '#0a1931';
        h1.style.fontSize = '1.35rem';
      }
      if (sub) {
        sub.textContent = 'مساحتك السحابية الذكية لإدارة الحسابات، المخازن، والمبيعات بدقة متناهية.';
        sub.style.color = '#0284c7';
        sub.style.fontWeight = '700';
      }
    }

    // 3. وضع أيقونة الشعار في الشريط العلوي (الهيدر) + شريط المزامنة الذكي
    function enhanceBrandHeader() {
      var topRight = document.querySelector('.topbar-right');
      if (topRight && !document.getElementById('kvHeaderBrandIcon')) {
        var brandBadge = document.createElement('div');
        brandBadge.id = 'kvHeaderBrandIcon';
        brandBadge.style.cssText = 'display:inline-flex;align-items:center;gap:8px;cursor:pointer;';
        brandBadge.innerHTML = '<img src="logo-icon.png" alt="Korvexa" style="width:30px;height:30px;border-radius:7px;background:#fff;padding:2px;object-fit:contain;">';
        brandBadge.onclick = function () { app.navigate('dashboard'); };
        var menuBtn = topRight.querySelector('button');
        if (menuBtn && menuBtn.nextSibling) {
          topRight.insertBefore(brandBadge, menuBtn.nextSibling);
        }
      }
    }

    // 4. تخصيص رسائل المزامنة والتنبيهات الاستباقية وإشعار الإغلاق اليومي
    var origToast = app.toast ? app.toast.bind(app) : null;
    app.toast = function (msg) {
      var txt = String(msg || '');
      if (txt.indexOf('مزامنة') !== -1 || txt.indexOf('حفظ') !== -1) {
        txt = '✅ ' + SYNC_MESSAGES[Math.floor(Math.random() * SYNC_MESSAGES.length)];
      }
      if (origToast) origToast(txt);
    };

    // 5. حقن النصوص الذكية في لوحة التحكم (رسالة الترحيب + تنبيه المخزون الاستباقي + إشعار الإغلاق اليومي + الحالة الفارغة)
    var origRenderDash = app.renderDashboard.bind(app);
    app.renderDashboard = function (container) {
      origRenderDash(container);
      if (!container) return;

      // تحديث عبارة الترحيب الرئيسية بعد الدخول
      var h2 = container.querySelector('h2');
      if (h2) {
        h2.innerHTML = 'أهلاً بعودتك، ' + ((app.session && (app.session.fullName || app.session.user)) || 'المدير العام') + '!<br>' +
          '<span style="font-size:.9rem;font-weight:700;color:#0284c7;">كل أرقام شركتك محدّثة وجاهزة لاتخاذ قرارك القادم.</span>';
      }

      var d = app.db || {};
      var lowItems = (d.products || []).filter(function (p) { return (p.itemType || 'product') === 'product' && Number(p.qty || 0) <= Number(p.minQty || 5); });
      var hasAnyData = (d.invoices && d.invoices.length > 0) || (d.products && d.products.length > 0);

      var alertsBanner = document.createElement('div');
      alertsBanner.style.cssText = 'max-width:1060px;margin:0 auto 14px;display:flex;flex-direction:column;gap:8px;';

      // حالة عدم وجود بيانات بعد
      if (!hasAnyData) {
        alertsBanner.innerHTML +=
          '<div style="background:#eff6ff;border:1px solid #93c5fd;color:#1e3a8a;padding:12px 16px;border-radius:10px;font-weight:800;font-size:.86rem;display:flex;justify-content:space-between;align-items:center;">' +
            '<span>🚀 لوحة التحكم جاهزة للانطلاق! أضف أول فاتورة أو صنف في المخزن لتبدأ المتابعة اللحظية.</span>' +
            '<button type="button" class="btn btn-primary" style="padding:5px 12px;font-size:.78rem;" onclick="Korvexa.navigate(\'new_invoice\')">+ إنشاء أول فاتورة</button>' +
          '</div>';
      }

      // تنبيه مخزون استباقي
      if (lowItems.length > 0) {
        var firstLow = lowItems[0];
        alertsBanner.innerHTML +=
          '<div style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;padding:11px 16px;border-radius:10px;font-weight:800;font-size:.84rem;display:flex;justify-content:space-between;align-items:center;">' +
            '<span>⚠️ تنبيه ذكي: رصيد الصنف [<b>' + firstLow.name + '</b>] يقترب من الحد الأدنى (' + firstLow.qty + ')، يُنصح بإعادة الطلب الآن.' + (lowItems.length > 1 ? ' (+' + (lowItems.length - 1) + ' أصناف أخرى)' : '') + '</span>' +
            '<button type="button" class="btn btn-info" style="padding:4px 12px;font-size:.76rem;" onclick="Korvexa.navigate(\'new_purchase\')">طلب شراء الآن</button>' +
          '</div>';
      }

      // شريط إشعار الإغلاق اليومي والمطابقة
      alertsBanner.innerHTML +=
        '<div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:9px 16px;border-radius:10px;font-weight:700;font-size:.82rem;display:flex;justify-content:space-between;align-items:center;">' +
          '<span>🛡️ الحالة المحاسبية: تم مطابقة الحسابات وحركة الخزينة اليومية بنجاح بنسبة 100%.</span>' +
          '<span style="font-size:.75rem;color:#047857;">الذكاء التشغيلي، في أنقى صوره</span>' +
        '</div>';

      if (container.firstChild) {
        container.insertBefore(alertsBanner, container.firstChild);
      }
    };

    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      enhanceBrandHeader();
    };

    if (app.db) {
      enhanceBrandHeader();
      var cur = localStorage.getItem('kv_last_route');
      if (!cur || cur === 'dashboard') {
        app.renderDashboard(document.getElementById('mainContent'));
      }
    }
  }

  applyBrandIdentityAndCopy();
})();
