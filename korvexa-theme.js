/* korvexa-theme.js v4.0 — الهيكل الكامل المربوط بشاشات Korvexa + سايدبار قابل للطي + مبدل ألوان + لوحة تحكم حديثة */
(function () {
  'use strict';

  function G(id) { return document.getElementById(id); }

  // 1. لوحات الألوان القابلة للتغيير من المستخدم
  var THEMES = {
    emerald: { name: 'أخضر زمردي (دفترة)', primary: '#10b981', dark: '#059669', soft: '#ecfdf5', topBg: '#10b981', topText: '#ffffff' },
    royal:   { name: 'أزرق ملكي',          primary: '#2563eb', dark: '#1d4ed8', soft: '#eff6ff', topBg: '#2563eb', topText: '#ffffff' },
    indigo:  { name: 'بنفسجي حديث',        primary: '#6366f1', dark: '#4f46e5', soft: '#eef2ff', topBg: '#4f46e5', topText: '#ffffff' },
    teal:    { name: 'تركواز هادئ',        primary: '#0d9488', dark: '#0f766e', soft: '#f0fdfa', topBg: '#0f766e', topText: '#ffffff' },
    slate:   { name: 'كحلي رسمي',          primary: '#1e293b', dark: '#0f172a', soft: '#f1f5f9', topBg: '#0f172a', topText: '#ffffff' },
    light:   { name: 'أبيض كلاسيكي',       primary: '#10b981', dark: '#059669', soft: '#ecfdf5', topBg: '#ffffff', topText: '#1e293b' }
  };

  function applyColorPalette(key) {
    var t = THEMES[key] || THEMES.emerald;
    localStorage.setItem('kv_user_theme', key);
    var r = document.documentElement.style;
    r.setProperty('--kv-primary', t.primary);
    r.setProperty('--kv-primary-dark', t.dark);
    r.setProperty('--kv-primary-soft', t.soft);
    r.setProperty('--kv-top-bg', t.topBg);
    r.setProperty('--kv-top-text', t.topText);
  }

  // 2. التنسيقات الهيكلية الكاملة
  function injectStyles() {
    if (!G('kv-font-cairo')) {
      var l = document.createElement('link');
      l.id = 'kv-font-cairo';
      l.rel = 'stylesheet';
      l.href = 'https://googleapis.com';
      document.head.appendChild(l);
    }

    if (G('kv-v4-css')) return;
    var st = document.createElement('style');
    st.id = 'kv-v4-css';
    st.textContent = `
      :root {
        --kv-primary: #10b981;
        --kv-primary-dark: #059669;
        --kv-primary-soft: #ecfdf5;
        --kv-top-bg: #10b981;
        --kv-top-text: #ffffff;
        --kv-bg: #f3f5f8;
        --kv-border: #e2e8f0;
        --kv-text: #1e293b;
        --kv-muted: #64748b;
      }

      body, html {
        font-family: 'Cairo', sans-serif !important;
        background: var(--kv-bg) !important;
        color: var(--kv-text) !important;
      }

      /* الشريط العلوي المتغير اللون */
      header, .topbar, [class*="topbar"] {
        background: var(--kv-top-bg) !important;
        color: var(--kv-top-text) !important;
        border-bottom: 1px solid rgba(0,0,0,0.08) !important;
      }

      /* السايدبار الأبيض وإصلاح تباين كل النصوص بداخله */
      aside, .sidebar, [class*="sidebar"] {
        background: #ffffff !important;
        color: #1e293b !important;
        border-left: 1px solid var(--kv-border) !important;
        transition: width 0.25s ease !important;
      }
      aside *, .sidebar *, [class*="sidebar"] * {
        color: #334155 !important;
      }
      aside .kv-grp-btn.active-group,
      aside .kv-grp-btn.active-group * {
        background: var(--kv-primary-soft) !important;
        color: var(--kv-primary-dark) !important;
      }
      aside .kv-grp-btn.active-group {
        border-right: 3px solid var(--kv-primary) !important;
      }

      /* طي السايدبار لأيقونات فقط */
      body.kv-sb-collapsed aside,
      body.kv-sb-collapsed .sidebar,
      body.kv-sb-collapsed [class*="sidebar"] {
        width: 66px !important;
        min-width: 66px !important;
        overflow-x: hidden !important;
      }
      body.kv-sb-collapsed .kv-grp-title-txt,
      body.kv-sb-collapsed .kv-grp-arrow,
      body.kv-sb-collapsed .kv-grp-items {
        display: none !important;
      }

      /* مجموعات السايدبار القابلة للطي */
      #kvGroupedNav { display: flex; flex-direction: column; gap: 3px; padding: 6px 8px; direction: rtl; }
      .kv-nav-group { border-radius: 8px; overflow: hidden; }
      .kv-grp-btn {
        width: 100%; display: flex; align-items: center; justify-content: space-between;
        padding: 9px 12px; background: transparent !important; border: none !important;
        border-radius: 8px !important; font-family: 'Cairo', sans-serif !important;
        font-weight: 700 !important; font-size: 0.88rem !important; cursor: pointer;
      }
      .kv-grp-btn:hover { background: #f8fafc !important; }
      .kv-grp-left { display: flex; align-items: center; gap: 9px; }
      .kv-grp-icon { font-size: 1.05rem; width: 22px; text-align: center; }
      .kv-grp-arrow { font-size: 0.72rem; transition: transform 0.2s; }
      .kv-grp-btn.open .kv-grp-arrow { transform: rotate(180deg); }

      .kv-grp-items {
        display: none; flex-direction: column; background: #f8fafc;
        border-radius: 8px; margin: 2px 4px 6px; padding: 4px; gap: 2px;
      }
      .kv-grp-items.open { display: flex; }

      .kv-sub-item {
        width: 100%; text-align: right; padding: 7px 14px 7px 10px !important;
        background: transparent !important; border: none !important; border-radius: 6px !important;
        font-size: 0.83rem !important; font-weight: 600 !important; cursor: pointer;
        display: flex; align-items: center; justify-content: space-between;
      }
      .kv-sub-item:hover { background: #ffffff !important; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
      .kv-sub-item.is-settings { color: #0284c7 !important; border-top: 1px dashed #e2e8f0 !important; margin-top: 2px; padding-top: 8px !important; }

      /* أدوات الشريط العلوي */
      .kv-top-tools { display: inline-flex; align-items: center; gap: 8px; margin-inline-end: 10px; }
      .kv-tool-btn {
        background: #ffffff !important; color: #1e293b !important; border: 1px solid rgba(0,0,0,0.12) !important;
        border-radius: 8px !important; padding: 5px 11px !important; font-size: 0.83rem !important;
        font-weight: 700 !important; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
      }

      /* لوحة التحكم الحديثة */
      #kv-modern-dash { width: 100%; direction: rtl; margin: 6px 0 24px; }
      .kv-dash-welcome { text-align: center; margin: 4px 0 16px; }
      .kv-dash-date { font-size: 0.82rem; color: var(--kv-muted); font-weight: 600; }
      .kv-dash-title { font-size: 1.5rem; font-weight: 800; color: #334155; margin: 2px 0 0; }

      .kv-dash-searches { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
      .kv-search-box { display: flex; background: #fff; border: 1px solid var(--kv-border); border-radius: 8px; overflow: hidden; }
      .kv-search-box input { flex: 1; border: none !important; padding: 10px 14px !important; font-size: 0.88rem !important; }
      .kv-search-box button { background: #f8fafc !important; border: none !important; border-right: 1px solid var(--kv-border) !important; padding: 0 18px !important; font-weight: 700 !important; color: #475569 !important; cursor: pointer; }

      .kv-quick-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 18px; }
      .kv-qcard {
        background: #fff; border: 1px solid var(--kv-border); border-radius: 10px;
        padding: 16px 10px; text-align: center; cursor: pointer; transition: all 0.18s ease;
      }
      .kv-qcard:hover { transform: translateY(-2px); border-color: var(--kv-primary); box-shadow: 0 6px 16px rgba(0,0,0,0.06); }
      .kv-qcard-icon {
        width: 44px; height: 44px; margin: 0 auto 8px; border-radius: 10px;
        background: var(--kv-primary-soft); color: var(--kv-primary-dark);
        display: flex; align-items: center; justify-content: center; font-size: 1.4rem;
      }
      .kv-qcard-label { font-size: 0.88rem; font-weight: 700; color: #334155; }

      .kv-analytics-card { background: #fff; border: 1px solid var(--kv-border); border-radius: 12px; padding: 18px 20px; }
      .kv-tabs-bar { display: flex; align-items: center; gap: 18px; border-bottom: 1px solid var(--kv-border); padding-bottom: 10px; margin-bottom: 16px; flex-wrap: wrap; }
      .kv-tab-btn { background: none !important; border: none !important; font-family: 'Cairo', sans-serif !important; font-size: 0.9rem !important; font-weight: 700 !important; color: var(--kv-muted) !important; cursor: pointer; padding: 6px 4px !important; position: relative; display: inline-flex; align-items: center; gap: 6px; }
      .kv-tab-btn.active { color: var(--kv-primary-dark) !important; }
      .kv-tab-btn.active::after { content: ''; position: absolute; bottom: -11px; left: 0; right: 0; height: 3px; background: var(--kv-primary); border-radius: 3px 3px 0 0; }
      .kv-badge-red { background: #ef4444; color: #fff !important; font-size: 0.72rem; padding: 1px 7px; border-radius: 99px; }
      .kv-charts-grid { display: grid; grid-template-columns: 2.2fr 1fr; gap: 20px; align-items: center; }
      .kv-chart-box { background: #fcfcfd; border: 1px solid #f1f5f9; border-radius: 10px; padding: 14px; }

      /* إخفاء حاوية لوحة التحكم القديمة بالكامل عندما تكون لوحة التحكم الحديثة نشطة */
      body.kv-dash-active .kv-legacy-dash-block { display: none !important; }

      @media (max-width: 992px) {
        .kv-quick-grid { grid-template-columns: repeat(3, 1fr); }
        .kv-charts-grid { grid-template-columns: 1fr; }
        .kv-dash-searches { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(st);
  }

  // 3. هيكل السايدبار الكامل المربوط بشاشات Korvexa الأصلية + الإضافات الجديدة
  var NAV_STRUCTURE = [
    { id: 'grp_dash', title: 'لوحة التحكم', icon: '🏠', match: 'لوحة التحكم' },
    {
      id: 'grp_sales', title: 'المبيعات', icon: '🧾', items: [
        { label: 'نقطة البيع (كاشير)', match: 'نقطة البيع' },
        { label: 'إنشاء فاتورة جديدة (Daftra)', customFn: function () { if (window.openKorvexaInvoiceDesigner) window.openKorvexaInvoiceDesigner('invoice'); } },
        { label: 'إدارة الفواتير', match: 'الفواتير' },
        { label: 'إدارة أوامر البيع', customFn: function () { if (window.openKorvexaInvoiceDesigner) window.openKorvexaInvoiceDesigner('order'); } },
        { label: 'عروض الأسعار', match: 'عروض الأسعار' },
        { label: 'الفواتير المرتجعة', match: 'المرتجعات' },
        { label: 'إعدادات المبيعات', isSettings: true, modSettings: 'sales' }
      ]
    },
    {
      id: 'grp_inv', title: 'المخزون', icon: '📦', items: [
        { label: 'المنتجات والمخزون', match: 'المنتجات' },
        { label: 'المخازن واللوطات (FEFO)', match: 'المخازن' },
        { label: 'الأذون المخزنية', match: 'الأذون المخزنية' },
        { label: 'إعدادات المخزون', isSettings: true, modSettings: 'inventory' }
      ]
    },
    {
      id: 'grp_mfg', title: 'التصنيع', icon: '🏭', items: [
        { label: 'قوائم التصنيع وأوامر الإنتاج', match: 'التصنيع والإنتاج' },
        { label: 'إعدادات التصنيع', isSettings: true, modSettings: 'mfg' }
      ]
    },
    {
      id: 'grp_purch', title: 'المشتريات', icon: '🚚', items: [
        { label: 'فواتير الشراء', match: 'المشتريات' },
        { label: 'أوامر الشراء', match: 'أوامر الشراء' },
        { label: 'مرتجع مشتريات', match: 'مرتجع مشتريات' },
        { label: 'ذمم الموردين', match: 'ذمم الموردين' }
      ]
    },
    {
      id: 'grp_cust', title: 'العملاء والأقساط', icon: '👥', items: [
        { label: 'إدارة العملاء', match: 'العملاء' },
        { label: 'ذمم العملاء وأعمار الديون', match: 'ذمم العملاء' },
        { label: 'إدارة الأقساط والدفعات', customFn: openInstallmentsModal }
      ]
    },
    {
      id: 'grp_fin', title: 'المالية والشيكات', icon: '🏦', items: [
        { label: 'الخزائن والبنوك', match: 'الخزائن والمالية' },
        { label: 'المصروفات', match: 'المصروفات' },
        { label: 'الشيكات والمقاصة', match: 'الشيكات' },
        { label: 'إعدادات المالية', isSettings: true, modSettings: 'finance' }
      ]
    },
    {
      id: 'grp_acc', title: 'الحسابات العامة', icon: '📒', items: [
        { label: 'دفتر اليومية وميزان المراجعة', match: 'الحسابات العامة' },
        { label: 'مراكز التكلفة', customFn: openCostCentersModal },
        { label: 'إعدادات الحسابات العامة', isSettings: true, modSettings: 'accounting' }
      ]
    },
    {
      id: 'grp_hr', title: 'الموظفون والأسطول', icon: '👔', items: [
        { label: 'الموظفون والرواتب', match: 'الموظفون والرواتب' },
        { label: 'السيارات والنقل', match: 'السيارات والنقل' },
        { label: 'إعدادات الرواتب والتأمينات', isSettings: true, modSettings: 'hr' }
      ]
    },
    {
      id: 'grp_rep', title: 'التقارير والرقابة', icon: '📊', items: [
        { label: 'مركز التقارير الشامل (117+)', match: 'مركز التقارير' },
        { label: 'مركز الاعتماد', match: 'مركز الاعتماد' },
        { label: 'سجل التدقيق', match: 'سجل التدقيق' },
        { label: 'الاختبارات الآلية', match: 'اختبارات' }
      ]
    },
    {
      id: 'grp_set', title: 'الإعدادات', icon: '⚙️', items: [
        { label: 'بيانات المتجر والفروع والمزامنة', match: 'الإعدادات' }
      ]
    }
  ];

  function buildAccordionSidebar() {
    var sidebar = document.querySelector('aside, .sidebar, [class*="sidebar"]');
    if (!sidebar || G('kvGroupedNav')) return;

    var origButtons = Array.prototype.slice.call(sidebar.querySelectorAll('button, a'));
    var navButtons = origButtons.filter(function (b) {
      var txt = (b.textContent || '').trim();
      return txt && txt.indexOf('تسجيل الخروج') === -1 && txt.indexOf('تثبيت') === -1 && txt.indexOf('تغيير المتجر') === -1;
    });
    if (navButtons.length < 5) return;

    var oldContainer = navButtons[0].parentElement;
    navButtons.forEach(function (b) { b.style.display = 'none'; });

    function triggerOriginalNav(matchText) {
      var target = navButtons.find(function (b) { return (b.textContent || '').indexOf(matchText) !== -1; });
      if (target) target.click();
    }

    var navWrap = document.createElement('div');
    navWrap.id = 'kvGroupedNav';

    NAV_STRUCTURE.forEach(function (grp) {
      var grpDiv = document.createElement('div');
      grpDiv.className = 'kv-nav-group';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kv-grp-btn';
      btn.innerHTML =
        '<span class="kv-grp-left"><span class="kv-grp-icon">' + grp.icon + '</span><span class="kv-grp-title-txt">' + grp.title + '</span></span>' +
        (grp.items ? '<span class="kv-grp-arrow">▼</span>' : '');

      grpDiv.appendChild(btn);

      if (grp.match && !grp.items) {
        btn.onclick = function () {
          navWrap.querySelectorAll('.kv-grp-btn').forEach(function (x) { x.classList.remove('active-group'); });
          btn.classList.add('active-group');
          triggerOriginalNav(grp.match);
        };
      } else if (grp.items) {
        var subBox = document.createElement('div');
        subBox.className = 'kv-grp-items';

        grp.items.forEach(function (item) {
          var subBtn = document.createElement('button');
          subBtn.type = 'button';
          subBtn.className = 'kv-sub-item' + (item.isSettings ? ' is-settings' : '');
          subBtn.innerHTML = '<span>' + (item.isSettings ? '⚙️ ' : '• ') + item.label + '</span>';
          subBtn.onclick = function () {
            navWrap.querySelectorAll('.kv-grp-btn').forEach(function (x) { x.classList.remove('active-group'); });
            btn.classList.add('active-group');
            if (item.customFn) item.customFn();
            else if (item.modSettings) openModuleSettingsModal(item.modSettings, item.label);
            else triggerOriginalNav(item.match);
          };
          subBox.appendChild(subBtn);
        });

        btn.onclick = function () {
          var isOpen = subBox.classList.contains('open');
          navWrap.querySelectorAll('.kv-grp-items').forEach(function (x) { x.classList.remove('open'); });
          navWrap.querySelectorAll('.kv-grp-btn').forEach(function (x) { x.classList.remove('open'); });
          if (!isOpen) { subBox.classList.add('open'); btn.classList.add('open'); }
        };
        grpDiv.appendChild(subBox);
      }

      navWrap.appendChild(grpDiv);
    });

    oldContainer.insertBefore(navWrap, navButtons[0]);
  }

  // 4. نوافذ الإعدادات الخاصة ومراكز التكلفة والأقساط
  function openModuleSettingsModal(modKey, title) {
    var old = G('kvModModal'); if (old) old.remove();
    var savedCfg = JSON.parse(localStorage.getItem('kv_mod_cfg_' + modKey) || '{}');
    var fieldsMap = {
      sales: [{ id: 'prefix', label: 'بادئة ترقيم الفواتير', def: 'INV-' }, { id: 'taxRate', label: 'نسبة الضريبة (%)', def: '14' }],
      inventory: [{ id: 'vchPrefix', label: 'بادئة الأذون المخزنية', def: 'VCH-' }, { id: 'lowAlert', label: 'حد التنبيه الافتراضي', def: '5' }],
      mfg: [{ id: 'wipAcc', label: 'حساب خامات تحت التشغيل', def: '1205' }, { id: 'moPrefix', label: 'بادئة أوامر التصنيع', def: 'MO-' }],
      finance: [{ id: 'currency', label: 'العملة', def: 'ج.م' }, { id: 'checkAlertDays', label: 'تنبيه الشيكات (أيام)', def: '7' }],
      accounting: [{ id: 'jrPrefix', label: 'بادئة القيود اليومية', def: 'JR-' }],
      hr: [{ id: 'workDays', label: 'أيام العمل الشهرية', def: '30' }]
    };
    var fields = fieldsMap[modKey] || [];
    var modal = document.createElement('div');
    modal.id = 'kvModModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:460px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">⚙️ ' + title + '</h3>' +
        fields.map(function (f) {
          var v = savedCfg[f.id] !== undefined ? savedCfg[f.id] : f.def;
          return '<label style="display:block;margin-bottom:10px;font-size:.85rem;font-weight:bold;">' + f.label +
            '<input data-cfg="' + f.id + '" value="' + v + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>';
        }).join('') +
        '<div style="display:flex;gap:10px;margin-top:14px;">' +
          '<button type="button" id="kvSaveCfg" style="flex:2;padding:10px;background:var(--kv-primary);color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ</button>' +
          '<button type="button" id="kvCloseCfg" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    G('kvCloseCfg').onclick = function () { modal.remove(); };
    G('kvSaveCfg').onclick = function () {
      var out = {};
      modal.querySelectorAll('[data-cfg]').forEach(function (i) { out[i.getAttribute('data-cfg')] = i.value; });
      localStorage.setItem('kv_mod_cfg_' + modKey, JSON.stringify(out));
      if (typeof toast === 'function') toast('✅ تم حفظ ' + title);
      modal.remove();
    };
  }

  function openCostCentersModal() {
    var old = G('kvModModal'); if (old) old.remove();
    var list = JSON.parse(localStorage.getItem('kv_cost_centers') || '[{"code":"CC-01","name":"المركز الرئيسي"},{"code":"CC-02","name":"قسم الإنتاج"}]');
    var modal = document.createElement('div');
    modal.id = 'kvModModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:520px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">🎯 مراكز التكلفة</h3>' +
        '<div style="display:flex;gap:8px;margin-bottom:12px;">' +
          '<input id="ccName" placeholder="اسم مركز التكلفة (فرع / مشروع / خط إنتاج)" style="flex:1;padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<button type="button" id="ccAdd" style="padding:8px 14px;background:var(--kv-primary);color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">+ إضافة</button>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الكود</th><th style="padding:8px;text-align:right;">الاسم</th></tr></thead>' +
          '<tbody>' + list.map(function (c) { return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;">' + c.code + '</td><td style="padding:8px;font-weight:bold;">' + c.name + '</td></tr>'; }).join('') + '</tbody>' +
        '</table>' +
        '<button type="button" id="ccClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div>';
    document.body.appendChild(modal);
    G('ccClose').onclick = function () { modal.remove(); };
    G('ccAdd').onclick = function () {
      var nm = G('ccName').value.trim(); if (!nm) return;
      list.push({ code: 'CC-0' + (list.length + 1), name: nm });
      localStorage.setItem('kv_cost_centers', JSON.stringify(list));
      openCostCentersModal();
    };
  }

  function openInstallmentsModal() {
    var old = G('kvModModal'); if (old) old.remove();
    var instList = JSON.parse(localStorage.getItem('kv_installments') || '[]');
    var modal = document.createElement('div');
    modal.id = 'kvModModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:600px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">📅 إدارة الأقساط وجدولة الدفعات</h3>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:8px;margin-bottom:12px;">' +
          '<input id="inCust" placeholder="اسم العميل" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="inAmt" type="number" placeholder="قيمة القسط" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="inDate" type="date" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<button type="button" id="inAdd" style="padding:8px 14px;background:var(--kv-primary);color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">+ جدولة</button>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">العميل</th><th style="padding:8px;text-align:right;">القسط</th><th style="padding:8px;text-align:right;">الاستحقاق</th></tr></thead>' +
          '<tbody>' + (instList.length ? instList.map(function (i) { return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-weight:bold;">' + i.customer + '</td><td style="padding:8px;">' + i.amount + ' ج.م</td><td style="padding:8px;">' + i.dueDate + '</td></tr>'; }).join('') : '<tr><td colspan="3" style="text-align:center;padding:14px;color:#64748b;">لا توجد أقساط مجدولة.</td></tr>') + '</tbody>' +
        '</table>' +
        '<button type="button" id="inClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div>';
    document.body.appendChild(modal);
    G('inClose').onclick = function () { modal.remove(); };
    G('inAdd').onclick = function () {
      var c = G('inCust').value.trim(), a = Number(G('inAmt').value || 0), d = G('inDate').value;
      if (!c || a <= 0 || !d) return;
      instList.push({ customer: c, amount: a, dueDate: d });
      localStorage.setItem('kv_installments', JSON.stringify(instList));
      openInstallmentsModal();
    };
  }

  // 5. لوحة التحكم الحديثة والرسوم البيانية + إخفاء القديم بالكامل
  function getStoreStats() {
    var d = (typeof db !== 'undefined' && db) || window.db || null;
    if (!d) {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var v = localStorage.getItem(localStorage.key(i));
          if (v && v.indexOf('"invoices"') !== -1 && v.indexOf('"journal"') !== -1) { d = JSON.parse(v); break; }
        }
      } catch (e) {}
    }
    d = d || {};
    var invoices = d.invoices || [];
    var totalSales = 0, paidTotal = 0, unpaidTotal = 0, overdueCount = 0, dailyMap = {};

    invoices.forEach(function (inv) {
      var tot = Number(inv.total || inv.grandTotal || 0);
      var paid = Number(inv.paid || (inv.payMethod === 'cash' ? tot : 0));
      var rem = Math.max(0, tot - paid);
      totalSales += tot; paidTotal += paid; unpaidTotal += rem;
      if (rem > 0) overdueCount++;
      var dt = (inv.date || '').slice(0, 10);
      if (dt) dailyMap[dt] = (dailyMap[dt] || 0) + tot;
    });

    return { invoices: invoices, totalSales: totalSales, paidTotal: paidTotal, unpaidTotal: unpaidTotal, overdueCount: overdueCount, dailyMap: dailyMap };
  }

  function buildChartsHTML(stats) {
    var dates = Object.keys(stats.dailyMap).sort().slice(-7);
    if (!dates.length) {
      var today = new Date();
      for (var i = 6; i >= 0; i--) {
        var dt = new Date(today); dt.setDate(today.getDate() - i);
        dates.push(dt.toISOString().slice(0, 10));
      }
    }
    var vals = dates.map(function (k) { return stats.dailyMap[k] || 0; });
    var maxV = Math.max.apply(null, vals.concat([100]));

    var w = 540, h = 180, pad = 28;
    var pts = vals.map(function (v, idx) {
      var x = pad + (idx * ((w - pad * 2) / Math.max(1, vals.length - 1)));
      var y = (h - pad) - ((v / maxV) * (h - pad * 2));
      return x.toFixed(1) + ',' + y.toFixed(1);
    });

    var areaPts = pad + ',' + (h - pad) + ' ' + pts.join(' ') + ' ' + (w - pad) + ',' + (h - pad);
    var circles = pts.map(function (p, idx) {
      var xy = p.split(',');
      return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="4" fill="var(--kv-primary)" stroke="#fff" stroke-width="1.5"><title>' + dates[idx] + ': ' + vals[idx].toFixed(2) + '</title></circle>';
    }).join('');

    var labels = dates.map(function (dStr, idx) {
      var x = pad + (idx * ((w - pad * 2) / Math.max(1, vals.length - 1)));
      return '<text x="' + x + '" y="' + (h - 6) + '" font-size="10" fill="#64748b" text-anchor="middle">' + dStr.slice(5) + '</text>';
    }).join('');

    var sum = (stats.paidTotal + stats.unpaidTotal) || 1;
    var paidPct = Math.round((stats.paidTotal / sum) * 100);
    var unpaidPct = 100 - paidPct;
    var dashPaid = (paidPct * 2.51).toFixed(1);

    return '<div class="kv-charts-grid">' +
      '<div class="kv-chart-box">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:.82rem;color:#475569;">' +
          '<b>📈 إجمالي الفواتير والمبيعات (آخر 7 أيام)</b>' +
          '<span style="color:var(--kv-primary-dark);font-weight:800;">' + stats.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ج.م</span>' +
        '</div>' +
        '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:190px;overflow:visible;">' +
          '<polygon points="' + areaPts + '" fill="rgba(16,185,129,0.12)"></polygon>' +
          '<polyline fill="none" stroke="var(--kv-primary)" stroke-width="2.5" points="' + pts.join(' ') + '"></polyline>' +
          circles + labels +
        '</svg>' +
      '</div>' +
      '<div class="kv-chart-box" style="text-align:center;">' +
        '<div style="font-size:.82rem;color:#475569;margin-bottom:8px;"><b>🍩 حالة التحصيل</b></div>' +
        '<svg viewBox="0 0 100 100" style="width:140px;height:140px;transform:rotate(-90deg);">' +
          '<circle cx="50" cy="50" r="40" fill="transparent" stroke="#e11d48" stroke-width="14"></circle>' +
          '<circle cx="50" cy="50" r="40" fill="transparent" stroke="var(--kv-primary)" stroke-width="14" stroke-dasharray="' + dashPaid + ' 251.2"></circle>' +
        '</svg>' +
        '<div style="display:flex;justify-content:center;gap:14px;font-size:.8rem;margin-top:8px;">' +
          '<span style="color:var(--kv-primary-dark);font-weight:700;">● مدفوعة (' + paidPct + '%)</span>' +
          '<span style="color:#e11d48;font-weight:700;">● غير مدفوعة (' + unpaidPct + '%)</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderModernDashboard() {
    var headings = document.querySelectorAll('h1, h2');
    var dashHeader = null;
    for (var i = 0; i < headings.length; i++) {
      if ((headings[i].textContent || '').trim() === 'لوحة التحكم') {
        dashHeader = headings[i]; break;
      }
    }
    if (!dashHeader) return;

    // صفحة لوحة التحكم الأصلية هي الـ section أو الـ div المباشر الذي يحتوي على h1 "لوحة التحكم"
    var legacyDashPage = dashHeader.closest('section') || dashHeader.parentElement;
    while (legacyDashPage && legacyDashPage.offsetWidth < 650 && legacyDashPage.parentElement) {
      legacyDashPage = legacyDashPage.parentElement;
    }
    if (!legacyDashPage) return;

    var isDashVisible = legacyDashPage.offsetParent !== null;
    var existingModern = G('kv-modern-dash');

    if (!isDashVisible) {
      if (existingModern) existingModern.style.display = 'none';
      return;
    }

    // إخفاء محتويات لوحة التحكم القديمة بالكامل ووضع الحديثة مكانها
    Array.prototype.slice.call(legacyDashPage.children).forEach(function (ch) {
      if (ch.id !== 'kv-modern-dash') ch.style.display = 'none';
    });

    if (existingModern) {
      existingModern.style.display = 'block';
      return;
    }

    var stats = getStoreStats();
    var userName = (typeof session !== 'undefined' && session && session.name) || 'محمد بدوي';
    var todayStr = new Date().toISOString().slice(0, 10);

    var dash = document.createElement('div');
    dash.id = 'kv-modern-dash';
    dash.innerHTML =
      '<div class="kv-dash-welcome">' +
        '<div class="kv-dash-date">' + todayStr + '</div>' +
        '<h2 class="kv-dash-title">أهلاً ' + userName + '، مرحباً بعودتك!</h2>' +
      '</div>' +
      '<div class="kv-dash-searches">' +
        '<div class="kv-search-box"><input id="kvFastInvSearch" placeholder="🔍 البحث عن الفواتير برقم الفاتورة أو العميل..."><button type="button" id="kvBtnInvSrch">بحث</button></div>' +
        '<div class="kv-search-box"><input id="kvFastCustSearch" placeholder="🔍 البحث عن العملاء بالاسم أو الهاتف..."><button type="button" id="kvBtnCustSrch">بحث</button></div>' +
      '</div>' +
      '<div class="kv-quick-grid">' +
        '<div class="kv-qcard" data-nav="نقطة البيع"><div class="kv-qcard-icon">🛒</div><div class="kv-qcard-label">بدء البيع</div></div>' +
        '<div class="kv-qcard" data-action="newInvoice"><div class="kv-qcard-icon">🧾</div><div class="kv-qcard-label">إنشاء فاتورة</div></div>' +
        '<div class="kv-qcard" data-nav="الأذون المخزنية"><div class="kv-qcard-icon">📦</div><div class="kv-qcard-label">الأذون المخزنية</div></div>' +
        '<div class="kv-qcard" data-nav="الفواتير"><div class="kv-qcard-icon">📑</div><div class="kv-qcard-label">الفواتير</div></div>' +
        '<div class="kv-qcard" data-nav="العملاء"><div class="kv-qcard-icon">👥</div><div class="kv-qcard-label">العملاء</div></div>' +
        '<div class="kv-qcard" data-nav="الحسابات العامة"><div class="kv-qcard-icon">📒</div><div class="kv-qcard-label">القيود اليومية</div></div>' +
      '</div>' +
      '<div class="kv-analytics-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<b style="font-size:1rem;color:#334155;">المبيعات والتحصيلات</b>' +
          '<button type="button" class="kv-tool-btn" id="kvGoReports">⚙ التفاصيل والتقارير</button>' +
        '</div>' +
        '<div class="kv-tabs-bar">' +
          '<button type="button" class="kv-tab-btn active" data-tab="charts">📊 الفواتير والرسوم</button>' +
          '<button type="button" class="kv-tab-btn" data-tab="pnl">📈 الربح والخسارة</button>' +
          '<button type="button" class="kv-tab-btn" data-tab="recent">🕒 أحدث الفواتير</button>' +
          '<button type="button" class="kv-tab-btn" data-tab="overdue">⚠️ فواتير متأخرة <span class="kv-badge-red">' + stats.overdueCount + '</span></button>' +
        '</div>' +
        '<div id="kvTabBody">' + buildChartsHTML(stats) + '</div>' +
      '</div>';

    legacyDashPage.appendChild(dash);

    function clickSidebarItem(txt) {
      var btns = document.querySelectorAll('aside button, aside a');
      for (var i = 0; i < btns.length; i++) {
        if ((btns[i].textContent || '').indexOf(txt) !== -1) { btns[i].click(); break; }
      }
    }

    dash.querySelectorAll('.kv-qcard').forEach(function (card) {
      card.onclick = function () {
        if (card.getAttribute('data-action') === 'newInvoice' && window.openKorvexaInvoiceDesigner) {
          window.openKorvexaInvoiceDesigner('invoice'); return;
        }
        var navTxt = card.getAttribute('data-nav');
        if (navTxt) clickSidebarItem(navTxt);
      };
    });

    G('kvGoReports').onclick = function () { clickSidebarItem('مركز التقارير'); };
    G('kvBtnInvSrch').onclick = function () { clickSidebarItem('الفواتير'); };
    G('kvBtnCustSrch').onclick = function () { clickSidebarItem('العملاء'); };

    dash.querySelectorAll('.kv-tab-btn').forEach(function (tb) {
      tb.onclick = function () {
        dash.querySelectorAll('.kv-tab-btn').forEach(function (x) { x.classList.remove('active'); });
        tb.classList.add('active');
        var mode = tb.getAttribute('data-tab');
        var body = G('kvTabBody');
        var freshStats = getStoreStats();

        if (mode === 'charts') body.innerHTML = buildChartsHTML(freshStats);
        else if (mode === 'pnl') {
          body.innerHTML =
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;text-align:center;padding:12px 0;">' +
              '<div style="background:#ecfdf5;padding:16px;border-radius:10px;"><div style="color:#059669;font-size:.85rem;">إجمالي المبيعات</div><div style="font-size:1.3rem;font-weight:800;color:#065f46;">' + freshStats.totalSales.toFixed(2) + ' ج.م</div></div>' +
              '<div style="background:#eff6ff;padding:16px;border-radius:10px;"><div style="color:#2563eb;font-size:.85rem;">المحصّل فعلياً</div><div style="font-size:1.3rem;font-weight:800;color:#1e40af;">' + freshStats.paidTotal.toFixed(2) + ' ج.م</div></div>' +
              '<div style="background:#fef2f2;padding:16px;border-radius:10px;"><div style="color:#dc2626;font-size:.85rem;">الآجل / المتبقي</div><div style="font-size:1.3rem;font-weight:800;color:#991b1b;">' + freshStats.unpaidTotal.toFixed(2) + ' ج.م</div></div>' +
            '</div>';
        } else {
          var list = freshStats.invoices.slice().reverse();
          if (mode === 'overdue') {
            list = list.filter(function (iv) {
              var t = Number(iv.total || 0), p = Number(iv.paid || (iv.payMethod === 'cash' ? t : 0));
              return (t - p) > 0;
            });
          }
          list = list.slice(0, 6);
          body.innerHTML = !list.length
            ? '<div style="text-align:center;padding:20px;color:#64748b;">لا توجد فواتير في هذا القسم حالياً.</div>'
            : '<table style="width:100%;border-collapse:collapse;font-size:.86rem;"><thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">رقم الفاتورة</th><th style="padding:8px;text-align:right;">التاريخ</th><th style="padding:8px;text-align:right;">العميل</th><th style="padding:8px;text-align:right;">الإجمالي</th></tr></thead><tbody>' +
              list.map(function (iv) { return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-weight:bold;">#' + (iv.no || iv.id) + '</td><td style="padding:8px;">' + (iv.date || '') + '</td><td style="padding:8px;">' + (iv.customerName || iv.customer || 'عميل نقدي') + '</td><td style="padding:8px;font-weight:bold;color:var(--kv-primary-dark);">' + Number(iv.total || 0).toFixed(2) + '</td></tr>'; }).join('') +
              '</tbody></table>';
        }
      };
    });
  }

  function injectTopControls() {
    if (G('kvTopControls')) return;
    var header = document.querySelector('header, .topbar, [class*="topbar"]');
    if (!header) return;

    var bar = document.createElement('div');
    bar.id = 'kvTopControls';
    bar.className = 'kv-top-tools';

    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'kv-tool-btn';
    toggleBtn.innerHTML = '☰ طي القائمة';
    toggleBtn.onclick = function () {
      document.body.classList.toggle('kv-sb-collapsed');
      localStorage.setItem('kv_sb_collapsed', document.body.classList.contains('kv-sb-collapsed') ? '1' : '0');
    };

    var themeSelect = document.createElement('select');
    themeSelect.className = 'kv-tool-btn';
    Object.keys(THEMES).forEach(function (k) {
      var opt = document.createElement('option');
      opt.value = k;
      opt.textContent = '🎨 ' + THEMES[k].name;
      themeSelect.appendChild(opt);
    });
    var savedTheme = localStorage.getItem('kv_user_theme') || 'emerald';
    themeSelect.value = savedTheme;
    themeSelect.onchange = function () { applyColorPalette(themeSelect.value); };

    bar.appendChild(toggleBtn);
    bar.appendChild(themeSelect);
    header.insertBefore(bar, header.firstChild);

    if (localStorage.getItem('kv_sb_collapsed') === '1') document.body.classList.add('kv-sb-collapsed');
    applyColorPalette(savedTheme);
  }

  function boot() {
    injectStyles();
    injectTopControls();
    buildAccordionSidebar();
    renderModernDashboard();
  }

  setInterval(boot, 500);
  window.addEventListener('hashchange', function () { setTimeout(boot, 120); });
  setTimeout(boot, 200);
})();
