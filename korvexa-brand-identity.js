/* korvexa-brand-identity.js v1.0 — هوية Korvexa Signature UI (ألوان اللوجو الياقوتية والفيروزية + App Grid بأسلوب Odoo + Workflow Map بأسلوب QuickBooks) */
(function () {
  'use strict';

  function injectKorvexaSignatureTheme() {
    if (document.getElementById('kvSignatureBrandCss')) return;

    var style = document.createElement('style');
    style.id = 'kvSignatureBrandCss';
    style.textContent =
      ':root {' +
        '--primary: #1D4ED8 !important;' +
        '--primary-dark: #1E3A8A !important;' +
        '--accent-cyan: #06B6D4 !important;' +
        '--navy-deep: #0B1120 !important;' +
        '--navy-card: #111827 !important;' +
        '--bg-canvas: #F4F7FB !important;' +
      '}' +

      'body { background: var(--bg-canvas) !important; font-family: "Cairo", system-ui, -apple-system, sans-serif !important; }' +

      /* 1. الشريط العلوي المتدرج بألوان اللوجو (كحلي عميق -> أزرق ياقوتي -> لمسة فيروزية) */
      '.topbar, header {' +
        'background: linear-gradient(90deg, #0B1120 0%, #1E3A8A 58%, #0284C7 100%) !important;' +
        'border-bottom: 1px solid rgba(56, 189, 248, 0.25) !important;' +
        'box-shadow: 0 4px 18px rgba(11, 17, 32, 0.18) !important;' +
      '}' +

      /* 2. القائمة الجانبية الكحلية الفاخرة (Midnight Navy Sidebar) */
      '.sidebar, aside, #sidebar {' +
        'background: linear-gradient(180deg, #0B1120 0%, #111827 100%) !important;' +
        'color: #E2E8F0 !important;' +
        'border-left: 1px solid rgba(56, 189, 248, 0.15) !important;' +
      '}' +
      '.sidebar .nav-group-title, aside .nav-group-title {' +
        'color: #94A3B8 !important; font-weight: 800 !important;' +
      '}' +
      '.sidebar .nav-item, aside .nav-item {' +
        'color: #CBD5E1 !important; border-radius: 10px !important; margin: 2px 8px !important; transition: all .18s ease !important;' +
      '}' +
      '.sidebar .nav-item:hover, aside .nav-item:hover {' +
        'background: rgba(29, 78, 216, 0.28) !important; color: #FFFFFF !important;' +
      '}' +
      '.sidebar .nav-item.active, aside .nav-item.active {' +
        'background: linear-gradient(90deg, #1D4ED8, #0284C7) !important;' +
        'color: #FFFFFF !important; font-weight: 800 !important;' +
        'box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3) !important;' +
      '}' +

      /* 3. نظام بطاقات Bento الناعمة (Odoo + QuickBooks Style) */
      '.card {' +
        'background: #FFFFFF !important;' +
        'border-radius: 14px !important;' +
        'border: 1px solid #E2E8F0 !important;' +
        'box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04) !important;' +
      '}' +
      '.page-header {' +
        'background: #FFFFFF !important;' +
        'border-radius: 14px !important;' +
        'border: 1px solid #E2E8F0 !important;' +
        'border-right: 5px solid #1D4ED8 !important;' +
      '}' +

      /* 4. الأزرار بهوية اللوجو الياقوتية والفيروزية */
      '.btn-primary {' +
        'background: linear-gradient(135deg, #1D4ED8, #0284C7) !important;' +
        'border: none !important; color: #FFFFFF !important; border-radius: 10px !important;' +
        'box-shadow: 0 3px 10px rgba(29, 78, 216, 0.25) !important;' +
      '}' +
      '.btn-primary:hover { filter: brightness(1.08); }' +
      '.btn-info {' +
        'background: #EFF6FF !important; color: #1D4ED8 !important;' +
        'border: 1px solid #BFDBFE !important; border-radius: 10px !important; font-weight: 800 !important;' +
      '}' +
      '.btn-light {' +
        'background: #F8FAFC !important; color: #1E293B !important;' +
        'border: 1px solid #CBD5E1 !important; border-radius: 10px !important;' +
      '}' +

      /* 5. الجداول الحديثة */
      'table.kv-table thead th {' +
        'background: #F1F5F9 !important; color: #0F172A !important;' +
        'font-weight: 800 !important; border-bottom: 2px solid #CBD5E1 !important;' +
      '}' +
      'table.kv-table tbody tr:hover { background: #F8FAFC !important; }';

    document.head.appendChild(style);
  }

  // إضافة زر شبكة التطبيقات السريعة (Odoo App Switcher ⊞) في الشريط العلوي
  function injectOdooAppGridLauncher() {
    var topbar = document.querySelector('.topbar') || document.querySelector('header');
    if (!topbar || document.getElementById('kvOdooAppGridBtn')) return;

    var appsCatalog = [
      { route: 'dashboard', icon: '📊', title: 'لوحة القيادة', color: '#1D4ED8' },
      { route: 'new_invoice', icon: '🧾', title: 'المبيعات', color: '#0284C7' },
      { route: 'pos', icon: '🛒', title: 'نقاط البيع POS', color: '#06B6D4' },
      { route: 'customers', icon: '👥', title: 'العملاء 360°', color: '#2563EB' },
      { route: 'products', icon: '📦', title: 'المخزون والأصناف', color: '#0891B2' },
      { route: 'purchases', icon: '🚚', title: 'المشتريات', color: '#4F46E5' },
      { route: 'treasuries_mgr', icon: '🏦', title: 'الخزائن والبنوك', color: '#0D9488' },
      { route: 'accounts', icon: '🌳', title: 'دليل الحسابات', color: '#1E40AF' },
      { route: 'journal', icon: '📒', title: 'القيود اليومية', color: '#3B82F6' },
      { route: 'fixed_assets', icon: '⚙️', title: 'الأصول الثابتة', color: '#6366F1' },
      { route: 'mfg_orders', icon: '🏭', title: 'التصنيع والإنتاج', color: '#0284C7' },
      { route: 'fleet', icon: '🚛', title: 'السيارات والأسطول', color: '#0EA5E9' },
      { route: 'contracting', icon: '🏗️', title: 'المقاولات والمواقع', color: '#1D4ED8' },
      { route: 'education', icon: '🎓', title: 'المدارس والتعليم', color: '#2563EB' },
      { route: 'medical', icon: '🏥', title: 'المستشفيات والعيادات', color: '#06B6D4' },
      { route: 'reports', icon: '📈', title: 'التقارير الذكية (154)', color: '#1E3A8A' }
    ];

    var btn = document.createElement('button');
    btn.id = 'kvOdooAppGridBtn';
    btn.type = 'button';
    btn.style.cssText =
      'background:rgba(6,182,212,0.22);color:#fff;border:1px solid rgba(56,189,248,0.45);' +
      'border-radius:9px;padding:5px 11px;font-size:.82rem;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px;';
    btn.innerHTML = '⊞ التطبيقات';
    btn.title = 'شبكة التطبيقات السريعة (Odoo Style)';

    var modal = document.createElement('div');
    modal.id = 'kvOdooAppGridModal';
    modal.style.cssText =
      'display:none;position:fixed;inset:0;background:rgba(11,17,32,0.86);backdrop-filter:blur(6px);' +
      'z-index:999999;align-items:center;justify-content:center;padding:20px;';
    modal.innerHTML =
      '<div style="background:#0F172A;border:1px solid rgba(56,189,248,0.3);border-radius:20px;max-width:760px;width:100%;padding:24px;box-shadow:0 25px 60px rgba(0,0,0,0.6);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:12px;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<span style="background:linear-gradient(135deg,#1D4ED8,#06B6D4);color:#fff;width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-weight:900;">K</span>' +
            '<span style="color:#fff;font-weight:900;font-size:1.05rem;">تطبيقات Korvexa Cloud ERP</span>' +
          '</div>' +
          '<button type="button" id="kvCloseAppGrid" style="background:rgba(255,255,255,0.1);border:none;color:#fff;border-radius:8px;padding:5px 12px;cursor:pointer;font-weight:800;">✖ إغلاق</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;">' +
          appsCatalog.map(function (a) {
            return '<div class="kv-app-tile" data-route="' + a.route + '" style="background:#1E293B;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:14px 10px;text-align:center;cursor:pointer;transition:.18s;">' +
              '<div style="width:44px;height:44px;margin:0 auto 8px;border-radius:12px;background:' + a.color + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.35rem;box-shadow:0 6px 14px rgba(0,0,0,0.25);">' + a.icon + '</div>' +
              '<div style="color:#F8FAFC;font-size:.82rem;font-weight:800;">' + a.title + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    btn.onclick = function (e) {
      e.stopPropagation();
      modal.style.display = 'flex';
    };
    document.getElementById('kvCloseAppGrid').onclick = function () {
      modal.style.display = 'none';
    };
    modal.onclick = function (e) {
      if (e.target === modal) modal.style.display = 'none';
    };
    modal.querySelectorAll('.kv-app-tile').forEach(function (tile) {
      tile.onmouseover = function () { tile.style.transform = 'translateY(-3px)'; tile.style.borderColor = '#38BDF8'; };
      tile.onmouseout = function () { tile.style.transform = 'none'; tile.style.borderColor = 'rgba(255,255,255,0.08)'; };
      tile.onclick = function () {
        modal.style.display = 'none';
        if (window.Korvexa) window.Korvexa.navigate(tile.getAttribute('data-route'));
      };
    });

    var leftBox = topbar.firstElementChild || topbar;
    leftBox.appendChild(btn);
  }

  // حقن خريطة سير العمل التفاعلية (QuickBooks Workflow Strip) أعلى لوحة التحكم
  function injectQuickBooksWorkflowStrip() {
    var route = localStorage.getItem('kv_last_route') || 'dashboard';
    if (route !== 'dashboard') return;
    var mainEl = document.getElementById('mainContent');
    if (!mainEl || document.getElementById('kvQuickbooksWorkflowCard')) return;

    var wf = document.createElement('div');
    wf.id = 'kvQuickbooksWorkflowCard';
    wf.className = 'card';
    wf.style.cssText = 'background:linear-gradient(135deg,#0B1120,#1E3A8A) !important;color:#fff;padding:16px 20px;margin-bottom:16px;border:1px solid rgba(56,189,248,0.3) !important;';
    wf.innerHTML =
      '<div style="font-size:.8rem;font-weight:800;color:#38BDF8;margin-bottom:10px;">⚡ مسار الدورة المحاسبية والتشغيلية السريع (Korvexa Smart Workflow)</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" onclick="Korvexa.navigate(\'quotes\')" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:8px 14px;border-radius:10px;font-weight:800;font-size:.82rem;cursor:pointer;">1. عرض سعر</button>' +
        '<span style="color:#38BDF8;font-weight:900;">⬅️</span>' +
        '<button type="button" onclick="Korvexa.navigate(\'new_invoice\')" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:8px 14px;border-radius:10px;font-weight:800;font-size:.82rem;cursor:pointer;">2. فاتورة مبيعات</button>' +
        '<span style="color:#38BDF8;font-weight:900;">⬅️</span>' +
        '<button type="button" onclick="Korvexa.navigate(\'receipts\')" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:8px 14px;border-radius:10px;font-weight:800;font-size:.82rem;cursor:pointer;">3. تحصيل وسند قبض</button>' +
        '<span style="color:#38BDF8;font-weight:900;">⬅️</span>' +
        '<button type="button" onclick="Korvexa.navigate(\'treasuries_mgr\')" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:8px 14px;border-radius:10px;font-weight:800;font-size:.82rem;cursor:pointer;">4. الخزائن والبنوك</button>' +
        '<span style="color:#38BDF8;font-weight:900;">⬅️</span>' +
        '<button type="button" onclick="Korvexa.navigate(\'reports\')" style="background:linear-gradient(135deg,#0284C7,#06B6D4);border:none;color:#fff;padding:8px 16px;border-radius:10px;font-weight:900;font-size:.82rem;cursor:pointer;">5. التقارير والميزانية</button>' +
      '</div>';

    mainEl.insertBefore(wf, mainEl.firstChild);
  }

  function initKorvexaBrandIdentity() {
    injectKorvexaSignatureTheme();
    injectOdooAppGridLauncher();
    injectQuickBooksWorkflowStrip();

    var mainEl = document.getElementById('mainContent');
    if (mainEl) {
      var obs = new MutationObserver(function () {
        injectQuickBooksWorkflowStrip();
      });
      obs.observe(mainEl, { childList: true, subtree: true });
    }
  }

  setTimeout(initKorvexaBrandIdentity, 550);
})();
