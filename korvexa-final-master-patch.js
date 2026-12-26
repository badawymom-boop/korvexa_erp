/* korvexa-final-master-patch.js — الحل الشامل النهائي (مركز الذكاء الاصطناعي + الثيمات + الاتصال الأونلاين) */
(function () {
  'use strict';

  // 1. إصلاح تعليق شاشة مركز الذكاء الاصطناعي (ai_center) فوراً
  function fixAiCenterRoute() {
    var app = window.Korvexa;
    if (!app) { setTimeout(fixAiCenterRoute, 200); return; }
    var aiFn = app.modules.ai_hub || app.modules.ai;
    if (aiFn) {
      app.modules.ai_center = aiFn;
      if (localStorage.getItem('kv_last_route') === 'ai_center') {
        app.navigate('ai_center');
      }
    }
  }

  // 2. محرك الثيمات الخمسة القطعي (يتغلب على كل قواعد !important)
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
      '.topbar, header { background: ' + cfg.grad + ' !important; color: ' + topText + ' !important; border-bottom: 1px solid rgba(0,0,0,0.1) !important; }' +
      '.topbar *, header * { color: ' + topText + ' !important; }' +
      '.topbar button, .topbar .btn, header button, header .btn { background: ' + topBtnBg + ' !important; border-color: rgba(255,255,255,0.3) !important; }' +
      '#kvQuickPlusMenu, #kvQuickPlusMenu *, #kvOdooAppGridModal, #kvOdooAppGridModal * { color: initial !important; }' +
      '#kvOdooAppGridModal { color: #fff !important; }' +
      'aside, .sidebar, #sidebar, aside div, .sidebar div, aside ul, .sidebar ul { background-color: ' + cfg.side + ' !important; color: #f8fafc !important; }' +
      'aside a, .sidebar a, aside li, .sidebar li, aside span, .sidebar span { color: #e2e8f0 !important; background: transparent !important; }' +
      '.btn-primary { background: ' + cfg.primary + ' !important; color: #fff !important; }' +
      '.page-header { border-right: 5px solid ' + cfg.primary + ' !important; }';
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
      if (window.Korvexa && window.Korvexa.toast) window.Korvexa.toast('🎨 تم تغيير الثيم فوراً إلى: ' + txt);
    }
  }, true);

  // 3. محرك الاتصال السحابي Online المباشر والمضمون
  var SB_URL = 'https://cjflcipcmmfeihmegcwc.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNqZmxjaXBjbW1mZWlobWVnY3djIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDE3OTIsImV4cCI6MjExMjk3Nzc5Mn0.8XYP1VVKa3c8XchExYe8u3diDCpfYeihhcLb9WFQTks';

  function setOnlineBadge(isOnline, msg) {
    var b = document.getElementById('kvCloudSyncBadge');
    if (!b) return;
    b.innerHTML = msg;
    b.style.setProperty('background', isOnline ? '#059669' : '#475569', 'important');
    b.style.setProperty('color', '#ffffff', 'important');
    b.style.setProperty('border', '1px solid #34d399', 'important');
  }

  async function directSupabasePingAndSync() {
    var app = window.Korvexa;
    if (!app || !app.db) return;

    var userKey = (app.db.settings && app.db.settings.supabaseKey && app.db.settings.supabaseKey.indexOf('eyJ') === 0 && app.db.settings.supabaseKey.length > 120)
      ? app.db.settings.supabaseKey.trim()
      : SB_KEY;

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
        setOnlineBadge(false, '💾 وضع محلي (' + res.status + ')');
      }
    } catch (e) {
      setOnlineBadge(false, '💾 وضع محلي');
    }
  }

  fixAiCenterRoute();
  setTimeout(function () {
    window.forceApplyKorvexaTheme();
    directSupabasePingAndSync();
    setInterval(directSupabasePingAndSync, 10000);
  }, 600);
})();
