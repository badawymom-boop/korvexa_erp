/* korvexa-theme.js v7.0 — إصلاح ظهور جميع الصفحات وعدم إخفاء المحتوى + ربط كامل بالسايدبار */
(function () {
  'use strict';

  function el(id) { return document.getElementById(id); }

  var PALETTES = {
    emerald: { label: 'أخضر زمردي', main: '#10b981', dark: '#059669', light: '#ecfdf5', bar: '#10b981', barTxt: '#ffffff' },
    blue:    { label: 'أزرق ملكي',  main: '#2563eb', dark: '#1d4ed8', light: '#eff6ff', bar: '#2563eb', barTxt: '#ffffff' },
    purple:  { label: 'بنفسجي حديث', main: '#6366f1', dark: '#4f46e5', light: '#eef2ff', bar: '#4f46e5', barTxt: '#ffffff' },
    navy:    { label: 'كحلي رسمي',  main: '#1e293b', dark: '#0f172a', light: '#f1f5f9', bar: '#0f172a', barTxt: '#ffffff' },
    clean:   { label: 'أبيض مشرق',  main: '#10b981', dark: '#059669', light: '#ecfdf5', bar: '#ffffff', barTxt: '#1e293b' }
  };

  function setPalette(key) {
    var p = PALETTES[key] || PALETTES.emerald;
    localStorage.setItem('kv_theme_choice', key);
    var root = document.documentElement.style;
    root.setProperty('--kv-c-main', p.main);
    root.setProperty('--kv-c-dark', p.dark);
    root.setProperty('--kv-c-light', p.light);
    root.setProperty('--kv-c-bar', p.bar);
    root.setProperty('--kv-c-bartxt', p.barTxt);
  }

  function loadStyles() {
    if (!el('kv-arabic-font')) {
      var lnk = document.createElement('link');
      lnk.id = 'kv-arabic-font';
      lnk.rel = 'stylesheet';
      lnk.href = 'https://googleapis.com';
      document.head.appendChild(lnk);
    }
    if (el('kv-v7-css')) return;
    var css = document.createElement('style');
    css.id = 'kv-v7-css';
    css.textContent = `
      :root {
        --kv-c-main: #10b981;
        --kv-c-dark: #059669;
        --kv-c-light: #ecfdf5;
        --kv-c-bar: #10b981;
        --kv-c-bartxt: #ffffff;
      }
      body, html { font-family: 'Cairo', sans-serif !important; background: #f3f5f8 !important; color: #1e293b !important; }
      header, .topbar, [class*="topbar"] { background: var(--kv-c-bar) !important; color: var(--kv-c-bartxt) !important; border-bottom: 1px solid rgba(0,0,0,0.08) !important; }
      aside, .sidebar, [class*="sidebar"] { background: #ffffff !important; border-left: 1px solid #e2e8f0 !important; transition: width 0.25s ease !important; }
      aside *, .sidebar *, [class*="sidebar"] * { color: #334155 !important; }
      body.kv-mini-sb aside, body.kv-mini-sb .sidebar { width: 64px !important; min-width: 64px !important; overflow-x: hidden !important; }
      body.kv-mini-sb .kv-lbl, body.kv-mini-sb .kv-arr, body.kv-mini-sb .kv-sub-wrap { display: none !important; }

      .kv-native-hidden {
        position: absolute !important;
        width: 1px !important;
        height: 1px !important;
        opacity: 0 !important;
        pointer-events: none !important;
        overflow: hidden !important;
      }

      #kvAccordionBox { display: flex; flex-direction: column; gap: 3px; padding: 6px 8px; direction: rtl; }
      .kv-m-grp { border-radius: 8px; overflow: hidden; }
      .kv-m-btn { width: 100%; display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; background: transparent !important; border: none !important; border-radius: 8px !important; font-family: 'Cairo', sans-serif !important; font-weight: 700 !important; font-size: 0.88rem !important; cursor: pointer; }
      .kv-m-btn:hover { background: #f8fafc !important; }
      .kv-m-btn.is-active { background: var(--kv-c-light) !important; color: var(--kv-c-dark) !important; border-right: 3px solid var(--kv-c-main) !important; }
      .kv-sub-wrap { display: none; flex-direction: column; background: #f8fafc; border-radius: 8px; margin: 2px 4px 6px; padding: 4px; gap: 2px; }
      .kv-sub-wrap.is-open { display: flex; }
      .kv-sub-btn { width: 100%; text-align: right; padding: 7px 14px !important; background: transparent !important; border: none !important; border-radius: 6px !important; font-size: 0.83rem !important; font-weight: 600 !important; cursor: pointer; display: block !important; }
      .kv-sub-btn:hover { background: #ffffff !important; }

      .kv-hdr-tools { display: inline-flex; align-items: center; gap: 8px; margin-inline-end: 10px; }
      .kv-hdr-btn { background: #ffffff !important; color: #1e293b !important; border: 1px solid rgba(0,0,0,0.12) !important; border-radius: 8px !important; padding: 5px 11px !important; font-size: 0.82rem !important; font-weight: 700 !important; cursor: pointer; }

      #kvHomeBanner { width: 100%; direction: rtl; margin: 0 0 20px; }
      .kv-grid-6 { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 16px; }
      .kv-card-link { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 8px; text-align: center; cursor: pointer; transition: 0.15s; }
      .kv-card-link:hover { transform: translateY(-2px); border-color: var(--kv-c-main); }
      .kv-card-ico { width: 40px; height: 40px; margin: 0 auto 6px; border-radius: 10px; background: var(--kv-c-light); color: var(--kv-c-dark); display: flex; align-items: center; justify-content: center; font-size: 1.3rem; }
      @media (max-width: 900px) { .kv-grid-6 { grid-template-columns: repeat(3, 1fr); } }
    `;
    document.head.appendChild(css);
  }

  // التنقل الحقيقي إلى أي صفحة في app.html
  function navigateToPage(keyword, routeId) {
    var sb = document.querySelector('aside, .sidebar, [class*="sidebar"]');
    if (sb) {
      var items = sb.querySelectorAll('button, a, [data-page], [onclick]');
      for (var i = 0; i < items.length; i++) {
        if (items[i].closest('#kvAccordionBox')) continue;
        var txt = (items[i].textContent || '').trim();
        if (txt.indexOf(keyword) !== -1) {
          items[i].click();
          return;
        }
      }
    }
    if (typeof go === 'function' && routeId) go(routeId);
    else if (routeId) location.hash = '#' + routeId;
  }

  var GROUPS = [
    { title: 'لوحة التحكم', icon: '🏠', key: 'لوحة التحكم', route: 'dashboard' },
    { title: 'المبيعات', icon: '🧾', subs: [
      { name: 'نقطة البيع (كاشير)', key: 'نقطة البيع', route: 'pos' },
      { name: 'سجل الفواتير', key: 'الفواتير', route: 'invoices' },
      { name: 'عروض الأسعار', key: 'عروض الأسعار', route: 'quotes' },
      { name: 'المرتجعات', key: 'المرتجعات', route: 'returns' }
    ]},
    { title: 'المخزون والتصنيع', icon: '📦', subs: [
      { name: 'المنتجات والمخزون', key: 'المنتجات', route: 'products' },
      { name: 'المخازن واللوطات', key: 'المخازن', route: 'warehouses' },
      { name: 'الأذون المخزنية', key: 'الأذون المخزنية', route: 'vouchers' },
      { name: 'التصنيع والإنتاج', key: 'التصنيع والإنتاج', route: 'manufacturing' }
    ]},
    { title: 'المشتريات والموردين', icon: '🚚', subs: [
      { name: 'فواتير الشراء', key: 'المشتريات', route: 'purchases' },
      { name: 'أوامر الشراء', key: 'أوامر الشراء', route: 'po' },
      { name: 'مرتجع مشتريات', key: 'مرتجع مشتريات', route: 'purchaseReturns' },
      { name: 'ذمم الموردين', key: 'ذمم الموردين', route: 'suppliers' }
    ]},
    { title: 'العملاء والأقساط', icon: '👥', subs: [
      { name: 'إدارة العملاء', key: 'العملاء', route: 'customers' },
      { name: 'ذمم العملاء', key: 'ذمم العملاء', route: 'receivables' },
      { name: 'إدارة الأقساط', fn: openInstallmentsDialog }
    ]},
    { title: 'المالية والشيكات', icon: '🏦', subs: [
      { name: 'الخزائن والمالية', key: 'الخزائن والمالية', route: 'treasury' },
      { name: 'المصروفات', key: 'المصروفات', route: 'expenses' },
      { name: 'الشيكات والمقاصة', key: 'الشيكات', route: 'checks' }
    ]},
    { title: 'الحسابات العامة', icon: '📒', subs: [
      { name: 'القيود وميزان المراجعة', key: 'الحسابات العامة', route: 'journal' },
      { name: 'مراكز التكلفة', fn: openCostCentersDialog }
    ]},
    { title: 'الموظفون والأسطول', icon: '👔', subs: [
      { name: 'الموظفون والرواتب', key: 'الموظفون والرواتب', route: 'hr' },
      { name: 'السيارات والنقل', key: 'السيارات والنقل', route: 'fleet' }
    ]},
    { title: 'التقارير والرقابة', icon: '📊', subs: [
      { name: 'مركز التقارير', key: 'مركز التقارير', route: 'reports' },
      { name: 'مركز الاعتماد', key: 'مركز الاعتماد', route: 'approvals' },
      { name: 'سجل التدقيق', key: 'سجل التدقيق', route: 'audit' }
    ]},
    { title: 'الإعدادات', icon: '⚙️', subs: [
      { name: 'إعدادات النظام والفروع', key: 'الإعدادات', route: 'settings' }
    ]}
  ];

  function setupSidebar() {
    var sb = document.querySelector('aside, .sidebar, [class*="sidebar"]');
    if (!sb || el('kvAccordionBox')) return;

    var rawBtns = Array.prototype.slice.call(sb.querySelectorAll('button, a')).filter(function (b) {
      var t = (b.textContent || '').trim();
      return t && t.indexOf('تسجيل الخروج') === -1 && t.indexOf('تثبيت') === -1 && t.indexOf('تغيير المتجر') === -1;
    });
    if (rawBtns.length < 5) return;

    var parent = rawBtns[0].parentElement;
    rawBtns.forEach(function (b) { b.classList.add('kv-native-hidden'); });

    var box = document.createElement('div');
    box.id = 'kvAccordionBox';

    GROUPS.forEach(function (g) {
      var wrap = document.createElement('div');
      wrap.className = 'kv-m-grp';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kv-m-btn';
      btn.innerHTML = '<span>' + g.icon + ' <span class="kv-lbl">' + g.title + '</span></span>' + (g.subs ? '<span class="kv-arr">▼</span>' : '');
      wrap.appendChild(btn);

      if (g.key && !g.subs) {
        btn.onclick = function () {
          box.querySelectorAll('.kv-m-btn').forEach(function (x) { x.classList.remove('is-active'); });
          btn.classList.add('is-active');
          navigateToPage(g.key, g.route);
        };
      } else if (g.subs) {
        var subWrap = document.createElement('div');
        subWrap.className = 'kv-sub-wrap';
        g.subs.forEach(function (s) {
          var sbBtn = document.createElement('button');
          sbBtn.type = 'button';
          sbBtn.className = 'kv-sub-btn';
          sbBtn.textContent = '• ' + s.name;
          sbBtn.onclick = function () {
            box.querySelectorAll('.kv-m-btn').forEach(function (x) { x.classList.remove('is-active'); });
            btn.classList.add('is-active');
            if (s.fn) s.fn();
            else navigateToPage(s.key, s.route);
          };
          subWrap.appendChild(sbBtn);
        });
        btn.onclick = function () {
          var opened = subWrap.classList.contains('is-open');
          box.querySelectorAll('.kv-sub-wrap').forEach(function (x) { x.classList.remove('is-open'); });
          if (!opened) subWrap.classList.add('is-open');
        };
        wrap.appendChild(subWrap);
      }
      box.appendChild(wrap);
    });

    parent.insertBefore(box, rawBtns[0]);
  }

  function openCostCentersDialog() {
    var old = el('kvExtraDlg'); if (old) old.remove();
    var items = JSON.parse(localStorage.getItem('kv_cost_centers') || '[{"code":"CC-01","name":"المركز الرئيسي"}]');
    var dlg = document.createElement('div');
    dlg.id = 'kvExtraDlg';
    dlg.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    dlg.innerHTML =
      '<div style="background:#fff;width:100%;max-width:480px;border-radius:14px;padding:20px;">' +
        '<h3 style="margin:0 0 12px;">🎯 مراكز التكلفة</h3>' +
        '<div style="display:flex;gap:8px;margin-bottom:12px;">' +
          '<input id="kvCcInp" placeholder="اسم مركز التكلفة" style="flex:1;padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<button type="button" id="kvCcAdd" style="background:var(--kv-c-main);color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">+ إضافة</button>' +
        '</div>' +
        '<div style="max-height:220px;overflow-y:auto;margin-bottom:12px;">' +
          items.map(function (c) { return '<div style="padding:8px;border-bottom:1px solid #f1f5f9;"><b>' + c.code + '</b> — ' + c.name + '</div>'; }).join('') +
        '</div>' +
        '<button type="button" id="kvCcCls" style="width:100%;padding:9px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div>';
    document.body.appendChild(dlg);
    el('kvCcCls').onclick = function () { dlg.remove(); };
    el('kvCcAdd').onclick = function () {
      var v = el('kvCcInp').value.trim(); if (!v) return;
      items.push({ code: 'CC-0' + (items.length + 1), name: v });
      localStorage.setItem('kv_cost_centers', JSON.stringify(items));
      openCostCentersDialog();
    };
  }

  function openInstallmentsDialog() {
    var old = el('kvExtraDlg'); if (old) old.remove();
    var list = JSON.parse(localStorage.getItem('kv_installments') || '[]');
    var dlg = document.createElement('div');
    dlg.id = 'kvExtraDlg';
    dlg.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    dlg.innerHTML =
      '<div style="background:#fff;width:100%;max-width:560px;border-radius:14px;padding:20px;">' +
        '<h3 style="margin:0 0 12px;">📅 إدارة الأقساط</h3>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:8px;margin-bottom:12px;">' +
          '<input id="kvInC" placeholder="العميل" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="kvInA" type="number" placeholder="المبلغ" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="kvInD" type="date" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<button type="button" id="kvInAdd" style="background:var(--kv-c-main);color:#fff;border:none;padding:8px 12px;border-radius:8px;font-weight:bold;cursor:pointer;">+ حفظ</button>' +
        '</div>' +
        '<div style="max-height:220px;overflow-y:auto;margin-bottom:12px;">' +
          (list.length ? list.map(function (i) { return '<div style="padding:8px;border-bottom:1px solid #f1f5f9;"><b>' + i.c + '</b> — ' + i.a + ' ج.م (' + i.d + ')</div>'; }).join('') : '<div style="text-align:center;color:#64748b;padding:12px;">لا توجد أقساط مسجلة.</div>') +
        '</div>' +
        '<button type="button" id="kvInCls" style="width:100%;padding:9px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div>';
    document.body.appendChild(dlg);
    el('kvInCls').onclick = function () { dlg.remove(); };
    el('kvInAdd').onclick = function () {
      var c = el('kvInC').value.trim(), a = Number(el('kvInA').value || 0), d = el('kvInD').value;
      if (!c || a <= 0 || !d) return;
      list.push({ c: c, a: a, d: d });
      localStorage.setItem('kv_installments', JSON.stringify(list));
      openInstallmentsDialog();
    };
  }

  // إضافة شريط البطاقات السريعة فوق لوحة التحكم فقط دون إخفاء أي صفحة من صفحات النظام
  function setupDashboardQuickCards() {
    var hList = document.querySelectorAll('h1, h2');
    var dashH = null;
    for (var i = 0; i < hList.length; i++) {
      if ((hList[i].textContent || '').trim() === 'لوحة التحكم' && hList[i].offsetParent !== null) {
        dashH = hList[i];
        break;
      }
    }

    var existing = el('kvHomeBanner');
    if (!dashH) {
      if (existing) existing.style.display = 'none';
      return;
    }

    if (existing) {
      existing.style.display = 'block';
      return;
    }

    var banner = document.createElement('div');
    banner.id = 'kvHomeBanner';
    banner.innerHTML =
      '<div class="kv-grid-6">' +
        '<div class="kv-card-link" data-k="نقطة البيع" data-r="pos"><div class="kv-card-ico">🛒</div><b>نقطة البيع</b></div>' +
        '<div class="kv-card-link" data-k="الفواتير" data-r="invoices"><div class="kv-card-ico">🧾</div><b>الفواتير</b></div>' +
        '<div class="kv-card-link" data-k="الأذون المخزنية" data-r="vouchers"><div class="kv-card-ico">📦</div><b>الأذون المخزنية</b></div>' +
        '<div class="kv-card-link" data-k="التصنيع والإنتاج" data-r="manufacturing"><div class="kv-card-ico">🏭</div><b>التصنيع</b></div>' +
        '<div class="kv-card-link" data-k="العملاء" data-r="customers"><div class="kv-card-ico">👥</div><b>العملاء</b></div>' +
        '<div class="kv-card-link" data-k="الحسابات العامة" data-r="journal"><div class="kv-card-ico">📒</div><b>القيود اليومية</b></div>' +
      '</div>';

    var headerRow = dashH.parentElement;
    if (headerRow && headerRow.parentElement) {
      headerRow.parentElement.insertBefore(banner, headerRow.nextSibling);
    }

    banner.querySelectorAll('.kv-card-link').forEach(function (c) {
      c.onclick = function () { navigateToPage(c.getAttribute('data-k'), c.getAttribute('data-r')); };
    });
  }

  function setupTopBar() {
    if (el('kvHdrTools')) return;
    var hdr = document.querySelector('header, .topbar, [class*="topbar"]');
    if (!hdr) return;

    var box = document.createElement('div');
    box.id = 'kvHdrTools';
    box.className = 'kv-hdr-tools';

    var btnSb = document.createElement('button');
    btnSb.type = 'button';
    btnSb.className = 'kv-hdr-btn';
    btnSb.textContent = '☰ طي القائمة';
    btnSb.onclick = function () {
      document.body.classList.toggle('kv-mini-sb');
      localStorage.setItem('kv_mini_sb', document.body.classList.contains('kv-mini-sb') ? '1' : '0');
    };

    var sel = document.createElement('select');
    sel.className = 'kv-hdr-btn';
    Object.keys(PALETTES).forEach(function (k) {
      var o = document.createElement('option');
      o.value = k;
      o.textContent = '🎨 ' + PALETTES[k].label;
      sel.appendChild(o);
    });
    var saved = localStorage.getItem('kv_theme_choice') || 'emerald';
    sel.value = saved;
    sel.onchange = function () { setPalette(sel.value); };

    box.appendChild(btnSb);
    box.appendChild(sel);
    hdr.insertBefore(box, hdr.firstChild);

    if (localStorage.getItem('kv_mini_sb') === '1') document.body.classList.add('kv-mini-sb');
    setPalette(saved);
  }

  function initAll() {
    loadStyles();
    setupTopBar();
    setupSidebar();
    setupDashboardQuickCards();
  }

  setInterval(initAll, 500);
  window.addEventListener('hashchange', function () { setTimeout(initAll, 100); });
  setTimeout(initAll, 200);
})();
