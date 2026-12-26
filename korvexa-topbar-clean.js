/* korvexa-topbar-clean.js v2.0 — ضبط الشريط العلوي مع دعم كامل لتبديل الثيمات الخمسة (زمردي / أزرق / بنفسجي / كحلي / أبيض) */
(function () {
  'use strict';

  var THEMES_PALETTE = {
    emerald: { grad: 'linear-gradient(90deg,#059669,#10b981)', primary: '#10b981', dark: '#059669', light: false },
    blue:    { grad: 'linear-gradient(90deg,#1d4ed8,#2563eb)', primary: '#2563eb', dark: '#1d4ed8', light: false },
    purple:  { grad: 'linear-gradient(90deg,#6d28d9,#7c3aed)', primary: '#7c3aed', dark: '#6d28d9', light: false },
    navy:    { grad: 'linear-gradient(90deg,#0f172a,#1e293b)', primary: '#1e293b', dark: '#0f172a', light: false },
    white:   { grad: 'linear-gradient(90deg,#ffffff,#f8fafc)', primary: '#0f172a', dark: '#334155', light: true }
  };

  window.applyKorvexaThemeNow = function (themeKey) {
    var key = THEMES_PALETTE[themeKey] ? themeKey : (localStorage.getItem('kv_active_theme') || 'emerald');
    localStorage.setItem('kv_active_theme', key);
    var cfg = THEMES_PALETTE[key];

    // تحديث متغيرات CSS على مستوى الصفحة بالكامل
    document.documentElement.style.setProperty('--primary', cfg.primary);
    document.documentElement.style.setProperty('--primary-dark', cfg.dark);

    var app = window.Korvexa;
    if (app && app.db && app.db.settings) {
      app.db.settings.theme = key;
    }

    var topbar = document.querySelector('.topbar') || document.querySelector('header');
    if (!topbar) return;

    topbar.style.background = cfg.grad;
    topbar.style.borderBottom = cfg.light ? '1px solid #cbd5e1' : 'none';

    var textColor = cfg.light ? '#0f172a' : '#ffffff';
    var btnBg = cfg.light ? '#f1f5f9' : 'rgba(255,255,255,0.16)';
    var btnBorder = cfg.light ? '#cbd5e1' : 'rgba(255,255,255,0.3)';

    topbar.style.color = textColor;
    topbar.querySelectorAll('button, .btn, #kvCloudSyncBadge').forEach(function (el) {
      el.style.background = btnBg;
      el.style.color = textColor;
      el.style.borderColor = btnBorder;
    });
  };

  function optimizeTopNavbar() {
    var topbar = document.querySelector('.topbar') || document.querySelector('header');
    if (!topbar) return;

    topbar.style.height = '52px';
    topbar.style.padding = '0 16px';
    topbar.style.display = 'flex';
    topbar.style.alignItems = 'center';
    topbar.style.justifyContent = 'space-between';
    topbar.style.gap = '10px';
    topbar.style.position = 'sticky';
    topbar.style.top = '0';
    topbar.style.zIndex = '999';

    var syncBadge = document.getElementById('kvCloudSyncBadge');
    if (syncBadge) {
      var isOnline = (syncBadge.textContent || '').indexOf('متزامن') !== -1 || (syncBadge.textContent || '').indexOf('متصل') !== -1;
      syncBadge.style.cssText =
        'display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;' +
        'font-size:.73rem;font-weight:800;cursor:pointer;white-space:nowrap;border:1px solid;';
      syncBadge.innerHTML = isOnline ? '☁️ سحابي متصل' : '☁️ مزامنة';
    }

    topbar.querySelectorAll('button, .btn').forEach(function (btn) {
      if (btn.id === 'kvQuickPlusBtn') return;
      btn.style.borderRadius = '8px';
      btn.style.padding = '5px 12px';
      btn.style.fontSize = '.8rem';
      btn.style.fontWeight = '700';
      btn.style.whiteSpace = 'nowrap';
    });

    var actionsBox = topbar.querySelector('.topbar-actions') || topbar.lastElementChild;
    if (actionsBox && !document.getElementById('kvQuickPlusBtn')) {
      var qWrap = document.createElement('div');
      qWrap.style.cssText = 'position:relative;display:inline-block;';
      qWrap.innerHTML =
        '<button type="button" id="kvQuickPlusBtn" style="width:32px;height:32px;border-radius:8px;border:1px solid;font-size:1.15rem;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;" title="إضافة سريعة">+</button>' +
        '<div id="kvQuickPlusMenu" style="display:none;position:absolute;left:0;top:115%;min-width:190px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,0.2);z-index:9999;overflow:hidden;">' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'new_invoice\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">🧾 فاتورة مبيعات جديدة</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'pos\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">🛒 نقطة البيع POS</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'receipts\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">💰 سند قبض جديد</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'expenses\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">💸 سند صرف / مصروف</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'new_journal\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;">📒 قيد يومية يدوي</div>' +
        '</div>';

      actionsBox.appendChild(qWrap);

      var qpBtn = document.getElementById('kvQuickPlusBtn');
      var qpMenu = document.getElementById('kvQuickPlusMenu');
      qpBtn.onclick = function (e) {
        e.stopPropagation();
        qpMenu.style.display = (qpMenu.style.display === 'none') ? 'block' : 'none';
      };
      document.addEventListener('click', function () {
        if (qpMenu) qpMenu.style.display = 'none';
      });
      qWrap.querySelectorAll('.kv-qp-item').forEach(function (it) {
        it.onmouseover = function () { it.style.background = '#f8fafc'; };
        it.onmouseout = function () { it.style.background = '#fff'; };
      });
    }

    window.applyKorvexaThemeNow();
  }

  // ربط أزرار شاشة "ألوان النظام" تلقائياً بمجرد ظهورها
  function bindThemeButtonsObserver() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) { setTimeout(bindThemeButtonsObserver, 300); return; }

    function attachListeners() {
      mainEl.querySelectorAll('button').forEach(function (btn) {
        if (btn.getAttribute('data-theme-wired')) return;
        var txt = (btn.textContent || '').trim();
        var map = {
          'أخضر زمردي': 'emerald',
          'أزرق ملكي': 'blue',
          'بنفسجي حديث': 'purple',
          'كحلي رسمي': 'navy',
          'أبيض مشرق': 'white'
        };
        if (map[txt]) {
          btn.setAttribute('data-theme-wired', '1');
          btn.addEventListener('click', function () {
            window.applyKorvexaThemeNow(map[txt]);
            if (window.Korvexa && typeof window.Korvexa.saveDB === 'function') {
              window.Korvexa.saveDB(true);
              window.Korvexa.toast('🎨 تم تفعيل ثيم: ' + txt);
            }
          });
        }
      });
    }

    var obs = new MutationObserver(attachListeners);
    obs.observe(mainEl, { childList: true, subtree: true });
    attachListeners();
  }

  setTimeout(function () {
    optimizeTopNavbar();
    bindThemeButtonsObserver();
  }, 500);
})();
