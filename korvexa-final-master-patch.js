/* korvexa-final-master-patch.js v9.0 — الموحّد المعماري النهائي (توحيد كافة المسارات + تثبيت عرض السايدبار + الثيمات الخمسة + السحابة + عزل Super Admin) */
(function () {
  'use strict';

  var SB_URL = 'https://supabase.co';
  var SB_KEY = 'ضع_مفتاح_ANON_PUBLIC_الحقيقي_هنا';

  // ================= 1. توحيد كافة المسارات المترادفة لمنع أي شاشة "جارٍ تحميل..." =================
  function unifyAllModuleRoutes() {
    var app = window.Korvexa;
    if (!app || !app.modules) return;

    var aliasGroups = [
      ['ai_center', 'ai_hub', 'ai'],
      ['treasury', 'treasuries', 'treasuries_mgr'],
      ['sys_taxes', 'taxes_settings'],
      ['sys_numbering', 'numbering_settings'],
      ['roles', 'roles_manager'],
      ['sys_apps', 'plugin_manager', 'apps_manager'],
      ['sys_account_info', 'account_info'],
      ['payroll', 'payslips'],
      ['loans', 'emp_loans']
    ];

    aliasGroups.forEach(function (grp) {
      var handler = null;
      grp.forEach(function (route) {
        if (typeof app.modules[route] === 'function') handler = app.modules[route];
      });
      if (handler) {
        grp.forEach(function (route) {
          app.modules[route] = handler;
        });
      }
    });

    var lastR = localStorage.getItem('kv_last_route');
    if (lastR && typeof app.modules[lastR] === 'function' && app.db) {
      var mainEl = document.getElementById('mainContent');
      if (mainEl && mainEl.textContent.indexOf('جارٍ تحميل') !== -1) {
        app.navigate(lastR);
      }
    }
  }

  // ================= 2. محرك الثيمات الخمسة وتثبيت القائمة الجانبية بعرض 260px =================
  var THEMES = {
    emerald: { grad: 'linear-gradient(90deg,#064e3b,#059669,#10b981)', side: '#064e3b', primary: '#059669', light: false },
    blue:    { grad: 'linear-gradient(90deg,#1e3a8a,#1d4ed8,#2563eb)', side: '#0f172a', primary: '#1d4ed8', light: false },
    purple:  { grad: 'linear-gradient(90deg,#4c1d95,#6d28d9,#7c3aed)', side: '#1e1b4b', primary: '#6d28d9', light: false },
    navy:    { grad: 'linear-gradient(90deg,#0B1120,#1E3A8A,#0284C7)', side: '#0B1120', primary: '#1D4ED8', light: false },
    white:   { grad: 'linear-gradient(90deg,#ffffff,#f8fafc)',           side: '#1e293b', primary: '#0f172a', light: true }
  };

  window.forceApplyKorvexaTheme = function (key) {
    var tKey = THEMES[key] ? key : (localStorage.getItem('kv_active_theme') || 'navy');
    localStorage.setItem('kv_active_theme', tKey);
    var cfg = THEMES[tKey];

    var st = document.getElementById('kvMasterThemeOverrideCss');
    if (!st) {
      st = document.createElement('style');
      st.id = 'kvMasterThemeOverrideCss';
      document.head.appendChild(st);
    }

    var topText = cfg.light ? '#0f172a' : '#ffffff';
    var topBtnBg = cfg.light ? '#e2e8f0' : 'rgba(255,255,255,0.18)';

    st.textContent =
      ':root { --primary: ' + cfg.primary + ' !important; --primary-dark: ' + cfg.primary + ' !important; }' +
      'html body .topbar, html body header { background: ' + cfg.grad + ' !important; color: ' + topText + ' !important; border-bottom: 1px solid rgba(0,0,0,0.1) !important; }' +
      'html body .topbar *, html body header * { color: ' + topText + ' !important; }' +
      'html body .topbar button, html body .topbar .btn { background: ' + topBtnBg + ' !important; border-color: rgba(255,255,255,0.3) !important; }' +
      '#kvQuickPlusMenu, #kvQuickPlusMenu * { color: #0F172A !important; background-color: #FFFFFF !important; }' +
      '#kvOdooAppGridModal, #kvOdooAppGridModal * { color: #FFFFFF !important; }' +
      '#kvOdooAppGridModal .kv-app-tile { background: #1E293B !important; border: 1px solid rgba(56,189,248,0.35) !important; }' +
      '@media (min-width: 901px) {' +
        'html body:not(.sb-collapsed) aside.sidebar { width: 260px !important; min-width: 260px !important; }' +
        'html body:not(.sb-collapsed) .sb-txt, html body:not(.sb-collapsed) .sb-arrow, html body:not(.sb-collapsed) .sb-user-meta { display: inline-block !important; }' +
      '}' +
      'html body aside.sidebar, html body .sidebar, html body #sidebar { background-color: ' + cfg.side + ' !important; color: #FFFFFF !important; }' +
      'html body .sidebar .sb-btn, html body .sidebar .sb-sub-btn, html body .sidebar .sb-txt, html body .sidebar .sb-ico, html body .sidebar .sb-arrow, html body .sidebar .sb-footer * { color: #FFFFFF !important; opacity: 1 !important; visibility: visible !important; }' +
      'html body .sidebar .sb-sub { background-color: rgba(0,0,0,0.28) !important; }' +
      '#mainContent [style*="color:#fde68a"], #mainContent [style*="color: #fde68a"], #mainContent [style*="color:#fef08a"] { color: #B45309 !important; font-weight: 900 !important; }' +
      'html body .btn-primary { background: ' + cfg.primary + ' !important; color: #fff !important; }' +
      'html body .page-header { border-right: 5px solid ' + cfg.primary + ' !important; }';
  };

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var txt = (btn.textContent || '').trim();
    var map = {
      'أخضر زمردي': 'emerald', 'Emerald Green': 'emerald',
      'أزرق ملكي': 'blue', 'Royal Blue': 'blue',
      'بنفسجي حديث': 'purple', 'Modern Purple': 'purple',
      'كحلي رسمي': 'navy', 'Formal Navy': 'navy',
      'أبيض مشرق': 'white', 'Bright White': 'white'
    };
    if (map[txt]) {
      window.forceApplyKorvexaTheme(map[txt]);
      if (window.Korvexa && window.Korvexa.toast) {
        window.Korvexa.toast('🎨 تم تفعيل ثيم: ' + txt);
      }
    }
  }, true);

  // ================= 3. الاتصال السحابي المباشر الصامت =================
  function setOnlineBadge(isOnline, msg) {
    var b = document.getElementById('kvCloudSyncBadge');
    if (!b) return;
    b.innerHTML = msg;
    b.style.setProperty('background', isOnline ? '#059669' : '#475569', 'important');
    b.style.setProperty('color', '#ffffff', 'important');
  }

  async function directSupabaseSync() {
    var app = window.Korvexa;
    if (!app || !app.db) return;

    var userKey = (app.db.settings && app.db.settings.supabaseKey && app.db.settings.supabaseKey.indexOf('eyJ') === 0 && app.db.settings.supabaseKey.length > 120)
      ? app.db.settings.supabaseKey.trim()
      : SB_KEY;

    if (!userKey || userKey.indexOf('eyJ') !== 0) {
      setOnlineBadge(false, '💾 وضع محلي');
      return;
    }

    try {
      var res = await fetch(SB_URL + '/rest/v1/korvexa_tenants_db?select=tenant_id&limit=1', {
        method: 'GET',
        headers: { 'apikey': userKey, 'Authorization': 'Bearer ' + userKey }
      });

      if (res.ok) {
        setOnlineBadge(true, '🟢 Online • متزامن ✔');
        await fetch(SB_URL + '/rest/v1/korvexa_tenants_db', {
          method: 'POST',
          headers: {
            'apikey': userKey,
            'Authorization': 'Bearer ' + userKey,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify({
            tenant_id: 'ten_default',
            company_name: (app.db.settings && app.db.settings.companyName) || 'Korvexa Company',
            db_payload: app.db,
            updated_at: new Date().toISOString()
          })
        });
      } else {
        setOnlineBadge(false, '💾 وضع محلي');
      }
    } catch (e) {
      setOnlineBadge(false, '💾 وضع محلي');
    }
  }

  // ================= 4. عزل قسم "إدارة المنصة والمبرمج (Super Admin)" =================
  var DEV_UNLOCK_KEY = 'kv_platform_owner_unlocked';

  function isPlatformOwnerUnlocked() {
    return sessionStorage.getItem(DEV_UNLOCK_KEY) === 'true';
  }

  function hideSuperAdminFromClients() {
    if (isPlatformOwnerUnlocked()) return;

    var sb = document.querySelector('aside, .sidebar, #sidebar');
    if (sb) {
      var seenTexts = {};
      sb.querySelectorAll('*').forEach(function (el) {
        if (el.children.length > 2) return;
        var txt = (el.textContent || '').trim();

        if (txt === 'إعدادات الترقيم المتسلسل' || txt === 'إعدادات الضرائب') {
          if (seenTexts[txt]) {
            el.style.setProperty('display', 'none', 'important');
            return;
          }
          seenTexts[txt] = true;
        }

        if (
          txt === 'إدارة المنصة والمبرمج' ||
          txt.indexOf('إدارة المنصة والمبرمج') !== -1 ||
          txt.indexOf('اشتراكات العملاء وحساباتهم') !== -1 ||
          txt.indexOf('التعديلات المقترحة والدعم الفني') !== -1 ||
          txt.indexOf('مركز الطوارئ وإصلاح الأعطال') !== -1 ||
          txt.indexOf('التحديثات ووضع الصيانة') !== -1
        ) {
          var box = el.closest('.nav-group, li') || el;
          box.style.setProperty('display', 'none', 'important');
        }
      });
    }
  }

  window.unlockKorvexaOwner = function () {
    var pin = prompt('🔐 أدخل رمز المطور السري لفتح لوحة إدارة المنصة (Super Admin):');
    if (pin === '2026' || pin === 'korvexa2026') {
      sessionStorage.setItem(DEV_UNLOCK_KEY, 'true');
      alert('✅ تم تفعيل وضع مالك المنصة والمطور بنجاح!');
      location.reload();
    } else if (pin !== null) {
      alert('❌ رمز المطور غير صحيح!');
    }
  };

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'k')) {
      e.preventDefault();
      window.unlockKorvexaOwner();
    }
  });

  if (window.innerWidth > 900) {
    document.body.classList.remove('sb-collapsed');
  }

  unifyAllModuleRoutes();
  setInterval(unifyAllModuleRoutes, 500);

  setTimeout(function () {
    window.forceApplyKorvexaTheme();
    directSupabaseSync();
    hideSuperAdminFromClients();
    setInterval(hideSuperAdminFromClients, 600);
  }, 500);
})();
