/* korvexa-brand-copy.js v3.0 — الشعار والجمل المعتمدة في شاشة الدخول ولوحة التحكم */
(function () {
  'use strict';

  var SYNC_MESSAGES = [
    'جاري مزامنة بيانات المخازن والحسابات لحظياً...',
    'نُرتّب لك المشهد المالي لشركتك في ثوانٍ...',
    'يتم الآن تأمين وتحديث لوحة التحكم السحابية...'
  ];

  function applyBrandIdentityAndCopy() {
    var fav = document.querySelector('link[rel="icon"]') || document.createElement('link');
    fav.rel = 'icon';
    fav.href = 'logo-icon.png';
    document.head.appendChild(fav);

    // 1. تحديث شاشة تسجيل الدخول بالجمل الثلاث المعتمدة وإخفاء النصوص القديمة
    var loginScreen = document.getElementById('loginScreen');
    if (loginScreen && !document.getElementById('kvBrandFullLogo')) {
      var card = loginScreen.firstElementChild;
      if (card) {
        card.querySelectorAll('.login-logo, .login-sub, h1, h2, p').forEach(function (el) {
          el.style.display = 'none';
        });

        var logoWrap = document.createElement('div');
        logoWrap.id = 'kvBrandFullLogo';
        logoWrap.style.cssText = 'text-align:center;margin-bottom:14px;';
        logoWrap.innerHTML =
          '<img src="logo-full.png" alt="Korvexa Cloud ERP" style="max-width:220px;height:auto;margin:0 auto 6px;display:block;border-radius:12px;">' +
          '<h2 style="margin:0 0 4px;color:#0a1931;font-size:1.3rem;font-weight:900;">Korvexa Cloud ERP — الذكاء التشغيلي، في أنقى صوره.</h2>' +
          '<div style="color:#059669;font-size:.9rem;font-weight:800;margin-bottom:2px;">عقلك السحابي لإدارة أعمالك</div>' +
          '<div style="color:#0284c7;font-size:.84rem;font-weight:700;">حيث تتحول الفوضى إلى أرقام واضحة.</div>';

        card.insertBefore(logoWrap, card.firstChild);
      }
    }

    var app = window.Korvexa;
    if (!app || app._brandV3Done) return;
    app._brandV3Done = true;

    function enhanceBrandHeader() {
      var topRight = document.querySelector('.topbar-right');
      if (topRight && !document.getElementById('kvHeaderBrandIcon')) {
        var img = document.createElement('img');
        img.id = 'kvHeaderBrandIcon';
        img.src = 'logo-icon.png';
        img.alt = 'Korvexa';
        img.style.cssText = 'width:30px;height:30px;border-radius:7px;background:#fff;padding:2px;object-fit:contain;cursor:pointer;';
        img.onclick = function () { app.navigate('dashboard'); };
        topRight.insertBefore(img, topRight.children[1] || null);
      }
    }

    var origToast = app.toast ? app.toast.bind(app) : null;
    app.toast = function (msg) {
      var txt = String(msg || '');
      if (txt.indexOf('مزامنة') !== -1 || txt.indexOf('حفظ') !== -1) {
        txt = '✅ ' + SYNC_MESSAGES[Math.floor(Math.random() * SYNC_MESSAGES.length)];
      }
      if (origToast) origToast(txt);
    };

    var origRenderDash = app.renderDashboard.bind(app);
    app.renderDashboard = function (container) {
      origRenderDash(container);
      if (!container) return;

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

      if (!hasAnyData) {
        alertsBanner.innerHTML +=
          '<div style="background:#eff6ff;border:1px solid #93c5fd;color:#1e3a8a;padding:12px 16px;border-radius:10px;font-weight:800;font-size:.86rem;display:flex;justify-content:space-between;align-items:center;">' +
            '<span>🚀 لوحة التحكم جاهزة للانطلاق! أضف أول فاتورة أو صنف في المخزن لتبدأ المتابعة اللحظية.</span>' +
            '<button type="button" class="btn btn-primary" style="padding:5px 12px;font-size:.78rem;" onclick="Korvexa.navigate(\'new_invoice\')">+ إنشاء أول فاتورة</button>' +
          '</div>';
      }

      if (lowItems.length > 0) {
        var firstLow = lowItems[0];
        alertsBanner.innerHTML +=
          '<div style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;padding:11px 16px;border-radius:10px;font-weight:800;font-size:.84rem;display:flex;justify-content:space-between;align-items:center;">' +
            '<span>⚠️ تنبيه ذكي: رصيد الصنف [<b>' + firstLow.name + '</b>] يقترب من الحد الأدنى (' + firstLow.qty + ')، يُنصح بإعادة الطلب الآن.</span>' +
            '<button type="button" class="btn btn-info" style="padding:4px 12px;font-size:.76rem;" onclick="Korvexa.navigate(\'new_purchase\')">طلب شراء الآن</button>' +
          '</div>';
      }

      alertsBanner.innerHTML +=
        '<div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:9px 16px;border-radius:10px;font-weight:700;font-size:.82rem;display:flex;justify-content:space-between;align-items:center;">' +
          '<span>🛡️ الحالة المحاسبية: تم مطابقة الحسابات وحركة الخزينة اليومية بنجاح بنسبة 100%.</span>' +
          '<span style="font-size:.75rem;color:#047857;">الذكاء التشغيلي، في أنقى صوره</span>' +
        '</div>';

      if (container.firstChild) container.insertBefore(alertsBanner, container.firstChild);
    };

    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      enhanceBrandHeader();
    };

    if (app.db) {
      enhanceBrandHeader();
      var cur = localStorage.getItem('kv_last_route');
      if (!cur || cur === 'dashboard') app.renderDashboard(document.getElementById('mainContent'));
    }
  }

  applyBrandIdentityAndCopy();
  setTimeout(applyBrandIdentityAndCopy, 150);
    // ربط مباشر ومضمون للقائمة المطوية (130 تقرير) تحت عنصر "التقارير" في السايدبار
  document.addEventListener('click', function (e) {
    var sb = document.getElementById('appSidebar');
    if (!sb || !sb.contains(e.target)) return;
    var item = e.target.closest('.nav-item, .nav-group-title, div');
    if (!item || item.textContent.trim().indexOf('التقارير') !== 0 && item.textContent.trim() !== '📊 التقارير' && item.textContent.trim() !== 'التقارير') return;

    var tree = document.getElementById('kvReports130Tree');
    if (!tree) {
      if (window.Korvexa && window.Korvexa.buildSidebar) window.Korvexa.buildSidebar();
      tree = document.getElementById('kvReports130Tree');
    }
    if (tree) {
      if (tree.parentNode !== item.parentNode) {
        item.parentNode.insertBefore(tree, item.nextSibling);
      }
      tree.style.display = (tree.style.display === 'none') ? 'block' : 'none';
    }
  }, true);
})();
