/* korvexa-theme.js v2.0 — هيكل Daftra ERP الكامل + سايدبار قابل للطي + رسوم بيانية + مبدل ألوان */
(function () {
  'use strict';

  function G(id) { return document.getElementById(id); }

  // 1. نظام الألوان القابل للتغيير من المستخدم
  var THEMES = {
    emerald: { name: 'أخضر زمردي (افتراضي)', primary: '#10b981', dark: '#059669', soft: '#ecfdf5', accent: '#3b82f6' },
    royal:   { name: 'أزرق ملكي',            primary: '#2563eb', dark: '#1d4ed8', soft: '#eff6ff', accent: '#0ea5e9' },
    indigo:  { name: 'بنفسجي حديث',          primary: '#6366f1', dark: '#4f46e5', soft: '#eef2ff', accent: '#8b5cf6' },
    slate:   { name: 'رمادي رسمي',           primary: '#334155', dark: '#0f172a', soft: '#f1f5f9', accent: '#0284c7' }
  };

  function applyColorPalette(key) {
    var t = THEMES[key] || THEMES.emerald;
    localStorage.setItem('kv_user_theme', key);
    var r = document.documentElement.style;
    r.setProperty('--kv-primary', t.primary);
    r.setProperty('--kv-primary-dark', t.dark);
    r.setProperty('--kv-primary-soft', t.soft);
    r.setProperty('--kv-accent', t.accent);
  }

  // 2. حقن خط Cairo والتنسيقات الهيكلية الكاملة
  function injectCoreStyles() {
    if (!G('kv-font-cairo')) {
      var l = document.createElement('link');
      l.id = 'kv-font-cairo';
      l.rel = 'stylesheet';
      l.href = 'https://googleapis.com';
      document.head.appendChild(l);
    }

    if (G('kv-structure-css')) return;
    var st = document.createElement('style');
    st.id = 'kv-structure-css';
    st.textContent = `
      :root {
        --kv-primary: #10b981;
        --kv-primary-dark: #059669;
        --kv-primary-soft: #ecfdf5;
        --kv-accent: #3b82f6;
        --kv-bg: #f3f5f8;
        --kv-surface: #ffffff;
        --kv-border: #e2e8f0;
        --kv-text: #1e293b;
        --kv-muted: #64748b;
      }

      body, html {
        font-family: 'Cairo', sans-serif !important;
        background: var(--kv-bg) !important;
        color: var(--kv-text) !important;
        margin: 0;
      }

      /* السايدبار القابل للطي (Collapsible Sidebar) */
      aside, .sidebar, [class*="sidebar"] {
        background: #ffffff !important;
        border-left: 1px solid var(--kv-border) !important;
        transition: width 0.25s ease !important;
        box-shadow: 2px 0 10px rgba(15,23,42,0.03) !important;
      }
      body.kv-sb-collapsed aside,
      body.kv-sb-collapsed .sidebar,
      body.kv-sb-collapsed [class*="sidebar"] {
        width: 68px !important;
        min-width: 68px !important;
        overflow: hidden !important;
      }
      body.kv-sb-collapsed aside span,
      body.kv-sb-collapsed .sidebar span,
      body.kv-sb-collapsed .kv-acc-body {
        display: none !important;
      }

      /* مجموعات السايدبار القابلة للطي (Accordion) */
      .kv-acc-group { margin: 4px 8px; border-radius: 8px; overflow: hidden; }
      .kv-acc-header {
        width: 100%; display: flex; align-items: center; justify-content: space-between;
        padding: 10px 12px; background: transparent; border: none; border-radius: 8px;
        color: #334155; font-family: 'Cairo', sans-serif; font-weight: 700; font-size: 0.9rem;
        cursor: pointer; transition: all 0.15s;
      }
      .kv-acc-header:hover { background: #f8fafc; color: var(--kv-primary); }
      .kv-acc-header.open { background: var(--kv-primary-soft); color: var(--kv-primary-dark); }
      .kv-acc-arrow { font-size: 0.75rem; transition: transform 0.2s; }
      .kv-acc-header.open .kv-acc-arrow { transform: rotate(180deg); }
      .kv-acc-body { display: none; flex-direction: column; padding-right: 12px; gap: 2px; margin-top: 2px; }
      .kv-acc-body.open { display: flex; }

      /* زر طي السايدبار ومبدل الألوان في الهيدر */
      .kv-top-tools {
        display: inline-flex; align-items: center; gap: 8px; margin-inline-end: auto;
      }
      .kv-tool-btn {
        background: #f1f5f9; color: #334155; border: 1px solid var(--kv-border);
        border-radius: 8px; padding: 6px 11px; font-size: 0.85rem; font-weight: 700;
        cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
      }
      .kv-tool-btn:hover { background: #e2e8f0; }

      /* هيكل لوحة التحكم الحديثة (Daftra Dashboard Layout) */
      #kv-modern-dash {
        background: var(--kv-bg);
        padding: 10px 4px 24px;
        direction: rtl;
      }
      .kv-dash-welcome { text-align: center; margin-bottom: 18px; }
      .kv-dash-date { font-size: 0.82rem; color: var(--kv-muted); font-weight: 600; }
      .kv-dash-title { font-size: 1.45rem; font-weight: 800; color: #334155; margin: 4px 0 0; }

      .kv-dash-searches {
        display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px;
      }
      .kv-search-box {
        display: flex; background: #fff; border: 1px solid var(--kv-border);
        border-radius: 8px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.03);
      }
      .kv-search-box input {
        flex: 1; border: none !important; padding: 10px 14px !important; font-size: 0.9rem !important;
      }
      .kv-search-box button {
        background: #f8fafc; border: none; border-right: 1px solid var(--kv-border);
        padding: 0 18px; font-weight: 700; color: #475569; cursor: pointer;
      }

      /* 6 بطاقات الوصول السريع */
      .kv-quick-grid {
        display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 22px;
      }
      .kv-qcard {
        background: #fff; border: 1px solid var(--kv-border); border-radius: 10px;
        padding: 18px 10px; text-align: center; cursor: pointer;
        transition: all 0.18s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.03);
      }
      .kv-qcard:hover {
        transform: translateY(-2px); border-color: var(--kv-primary);
        box-shadow: 0 6px 16px rgba(16,185,129,0.12);
      }
      .kv-qcard-icon {
        width: 42px; height: 42px; margin: 0 auto 10px; border-radius: 10px;
        background: var(--kv-primary-soft); color: var(--kv-primary);
        display: flex; align-items: center; justify-content: center; font-size: 1.35rem;
      }
      .kv-qcard-label { font-size: 0.88rem; font-weight: 700; color: #334155; }

      /* قسم الرسوم البيانية والتبويبات */
      .kv-analytics-card {
        background: #fff; border: 1px solid var(--kv-border); border-radius: 12px;
        padding: 18px 20px; box-shadow: 0 2px 6px rgba(0,0,0,0.03); margin-bottom: 18px;
      }
      .kv-tabs-bar {
        display: flex; align-items: center; gap: 18px; border-bottom: 1px solid var(--kv-border);
        padding-bottom: 10px; margin-bottom: 16px; flex-wrap: wrap;
      }
      .kv-tab-btn {
        background: none; border: none; font-family: 'Cairo', sans-serif;
        font-size: 0.9rem; font-weight: 700; color: var(--kv-muted); cursor: pointer;
        padding: 6px 4px; position: relative; display: inline-flex; align-items: center; gap: 6px;
      }
      .kv-tab-btn.active { color: var(--kv-accent); }
      .kv-tab-btn.active::after {
        content: ''; position: absolute; bottom: -11px; left: 0; right: 0; height: 3px;
        background: var(--kv-accent); border-radius: 3px 3px 0 0;
      }
      .kv-badge-red {
        background: #ef4444; color: #fff; font-size: 0.72rem; padding: 1px 7px; border-radius: 99px;
      }

      .kv-charts-grid {
        display: grid; grid-template-columns: 2.2fr 1fr; gap: 20px; align-items: center;
      }
      .kv-chart-box {
        background: #fcfcfd; border: 1px solid #f1f5f9; border-radius: 10px; padding: 14px;
      }

      @media (max-width: 992px) {
        .kv-quick-grid { grid-template-columns: repeat(3, 1fr); }
        .kv-charts-grid { grid-template-columns: 1fr; }
        .kv-dash-searches { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(st);
  }

  // 3. قراءة البيانات الحقيقية من Korvexa لتغذية الرسوم البيانية
  function getStoreStats() {
    var d = (typeof db !== 'undefined' && db) || window.db || null;
    if (!d) {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var v = localStorage.getItem(localStorage.key(i));
          if (v && v.indexOf('"invoices"') !== -1 && v.indexOf('"journal"') !== -1) {
            d = JSON.parse(v); break;
          }
        }
      } catch (e) {}
    }
    d = d || {};
    var invoices = d.invoices || [];
    var totalSales = 0, paidTotal = 0, unpaidTotal = 0, overdueCount = 0;
    var dailyMap = {};

    invoices.forEach(function (inv) {
      var tot = Number(inv.total || inv.grandTotal || 0);
      var paid = Number(inv.paid || (inv.payMethod === 'cash' ? tot : 0));
      var rem = Math.max(0, tot - paid);
      totalSales += tot;
      paidTotal += paid;
      unpaidTotal += rem;
      if (rem > 0) overdueCount++;

      var dt = (inv.date || '').slice(0, 10);
      if (dt) dailyMap[dt] = (dailyMap[dt] || 0) + tot;
    });

    return {
      invoices: invoices,
      totalSales: totalSales,
      paidTotal: paidTotal,
      unpaidTotal: unpaidTotal,
      overdueCount: overdueCount,
      dailyMap: dailyMap
    };
  }

  // 4. رسم المخطط البياني الخطي + الدائري (SVG تفاعلي خفيف وسريع بدون مكتبات خارجية)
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
      return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="4" fill="#10b981" stroke="#fff" stroke-width="1.5"><title>' + dates[idx] + ': ' + vals[idx].toFixed(2) + '</title></circle>';
    }).join('');

    var labels = dates.map(function (dStr, idx) {
      var x = pad + (idx * ((w - pad * 2) / Math.max(1, vals.length - 1)));
      return '<text x="' + x + '" y="' + (h - 6) + '" font-size="10" fill="#64748b" text-anchor="middle">' + dStr.slice(5) + '</text>';
    }).join('');

    // Donut Chart (مدفوع مقابل غير مدفوع)
    var sum = (stats.paidTotal + stats.unpaidTotal) || 1;
    var paidPct = Math.round((stats.paidTotal / sum) * 100);
    var unpaidPct = 100 - paidPct;
    var dashPaid = (paidPct * 2.51).toFixed(1);

    return '<div class="kv-charts-grid">' +
      '<div class="kv-chart-box">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:.82rem;color:#475569;">' +
          '<b>📈 إجمالي الفواتير والمبيعات (آخر 7 أيام)</b>' +
          '<span style="color:#10b981;font-weight:800;">' + stats.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ج.م</span>' +
        '</div>' +
        '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:190px;overflow:visible;">' +
          '<polygon points="' + areaPts + '" fill="rgba(16,185,129,0.12)"></polygon>' +
          '<polyline fill="none" stroke="#10b981" stroke-width="2.5" points="' + pts.join(' ') + '"></polyline>' +
          circles + labels +
        '</svg>' +
      '</div>' +
      '<div class="kv-chart-box" style="text-align:center;">' +
        '<div style="font-size:.82rem;color:#475569;margin-bottom:8px;"><b>🍩 حالة التحصيل</b></div>' +
        '<svg viewBox="0 0 100 100" style="width:140px;height:140px;transform:rotate(-90deg);">' +
          '<circle cx="50" cy="50" r="40" fill="transparent" stroke="#e11d48" stroke-width="14"></circle>' +
          '<circle cx="50" cy="50" r="40" fill="transparent" stroke="#10b981" stroke-width="14" stroke-dasharray="' + dashPaid + ' 251.2"></circle>' +
        '</svg>' +
        '<div style="display:flex;justify-content:center;gap:14px;font-size:.8rem;margin-top:8px;">' +
          '<span style="color:#10b981;font-weight:700;">● مدفوعة (' + paidPct + '%)</span>' +
          '<span style="color:#e11d48;font-weight:700;">● غير مدفوعة (' + unpaidPct + '%)</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // 5. بناء لوحة التحكم الحديثة في الصفحة الرئيسية
  function renderModernDashboard() {
    var h = location.hash || '';
    if (h && h !== '#dashboard' && h !== '#home' && h !== '#') return;

    var headings = document.querySelectorAll('h1, h2');
    var dashHeader = null;
    for (var i = 0; i < headings.length; i++) {
      if ((headings[i].textContent || '').trim() === 'لوحة التحكم' && headings[i].offsetParent !== null) {
        dashHeader = headings[i]; break;
      }
    }
    if (!dashHeader) return;

    var host = dashHeader.parentElement;
    if (!host || G('kv-modern-dash')) return;

    var stats = getStoreStats();
    var userName = (typeof session !== 'undefined' && session && session.name) || 'المدير';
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
        '<div class="kv-qcard" data-go="pos"><div class="kv-qcard-icon">🛒</div><div class="kv-qcard-label">بدء البيع</div></div>' +
        '<div class="kv-qcard" data-go="pos"><div class="kv-qcard-icon">🧾</div><div class="kv-qcard-label">إنشاء فاتورة</div></div>' +
        '<div class="kv-qcard" data-go="vouchers"><div class="kv-qcard-icon">📦</div><div class="kv-qcard-label">الأذون المخزنية</div></div>' +
        '<div class="kv-qcard" data-go="invoices"><div class="kv-qcard-icon">📑</div><div class="kv-qcard-label">الفواتير</div></div>' +
        '<div class="kv-qcard" data-go="customers"><div class="kv-qcard-icon">👥</div><div class="kv-qcard-label">العملاء</div></div>' +
        '<div class="kv-qcard" data-go="journal"><div class="kv-qcard-icon">📒</div><div class="kv-qcard-label">القيود اليومية</div></div>' +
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

    host.insertBefore(dash, dashHeader.nextSibling);

    // تفعيل البطاقات السريعة
    dash.querySelectorAll('.kv-qcard').forEach(function (card) {
      card.onclick = function () {
        var page = card.getAttribute('data-go');
        if (typeof go === 'function') go(page);
        else location.hash = '#' + page;
      };
    });

    G('kvGoReports').onclick = function () {
      if (typeof go === 'function') go('reports');
      else location.hash = '#reports';
    };

    G('kvBtnInvSrch').onclick = function () {
      if (typeof go === 'function') go('invoices');
      else location.hash = '#invoices';
    };
    G('kvBtnCustSrch').onclick = function () {
      if (typeof go === 'function') go('customers');
      else location.hash = '#customers';
    };

    // تفعيل التبويبات الداخلية
    dash.querySelectorAll('.kv-tab-btn').forEach(function (tb) {
      tb.onclick = function () {
        dash.querySelectorAll('.kv-tab-btn').forEach(function (x) { x.classList.remove('active'); });
        tb.classList.add('active');
        var mode = tb.getAttribute('data-tab');
        var body = G('kvTabBody');
        var freshStats = getStoreStats();

        if (mode === 'charts') {
          body.innerHTML = buildChartsHTML(freshStats);
        } else if (mode === 'pnl') {
          body.innerHTML =
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;text-align:center;padding:12px 0;">' +
              '<div style="background:#ecfdf5;padding:16px;border-radius:10px;"><div style="color:#059669;font-size:.85rem;">إجمالي المبيعات</div><div style="font-size:1.3rem;font-weight:800;color:#065f46;">' + freshStats.totalSales.toFixed(2) + ' ج.م</div></div>' +
              '<div style="background:#eff6ff;padding:16px;border-radius:10px;"><div style="color:#2563eb;font-size:.85rem;">المحصّل فعلياً</div><div style="font-size:1.3rem;font-weight:800;color:#1e40af;">' + freshStats.paidTotal.toFixed(2) + ' ج.م</div></div>' +
              '<div style="background:#fef2f2;padding:16px;border-radius:10px;"><div style="color:#dc2626;font-size:.85rem;">الآجل / المتبقي</div><div style="font-size:1.3rem;font-weight:800;color:#991b1b;">' + freshStats.unpaidTotal.toFixed(2) + ' ج.م</div></div>' +
            '</div>';
        } else if (mode === 'recent' || mode === 'overdue') {
          var list = freshStats.invoices.slice().reverse();
          if (mode === 'overdue') {
            list = list.filter(function (iv) {
              var t = Number(iv.total || 0), p = Number(iv.paid || (iv.payMethod === 'cash' ? t : 0));
              return (t - p) > 0;
            });
          }
          list = list.slice(0, 6);
          if (!list.length) {
            body.innerHTML = '<div style="text-align:center;padding:20px;color:#64748b;">لا توجد فواتير في هذا القسم حالياً.</div>';
          } else {
            body.innerHTML = '<table style="width:100%;border-collapse:collapse;font-size:.86rem;">' +
              '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">رقم الفاتورة</th><th style="padding:8px;text-align:right;">التاريخ</th><th style="padding:8px;text-align:right;">العميل</th><th style="padding:8px;text-align:right;">الإجمالي</th></tr></thead>' +
              '<tbody>' + list.map(function (iv) {
                return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-weight:bold;">#' + (iv.no || iv.id) + '</td><td style="padding:8px;">' + (iv.date || '') + '</td><td style="padding:8px;">' + (iv.customerName || iv.customer || 'عميل نقدي') + '</td><td style="padding:8px;font-weight:bold;color:#10b981;">' + Number(iv.total || 0).toFixed(2) + '</td></tr>';
              }).join('') + '</tbody></table>';
          }
        }
      };
    });
  }

  // 6. إضافة زر طي السايدبار ومبدل الألوان في الشريط العلوي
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
    themeSelect.title = 'تغيير لون الواجهة';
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

    if (localStorage.getItem('kv_sb_collapsed') === '1') {
      document.body.classList.add('kv-sb-collapsed');
    }
    applyColorPalette(savedTheme);
  }

  function boot() {
    injectCoreStyles();
    injectTopControls();
    renderModernDashboard();
  }

  setInterval(boot, 600);
  window.addEventListener('hashchange', function () { setTimeout(boot, 150); });
  setTimeout(boot, 250);

  console.log('[Korvexa] ✅ Daftra Structure + Collapsible Sidebar + Charts v2.0 Active');
})();
