/* korvexa-entity-analytics.js v1.0 — لوحة التحليلات البصرية لكل قسم (الخزائن والبنوك، المبيعات، المخزون، المشتريات) */
(function () {
  'use strict';

  function calcAccBalance(d, code) {
    var deb = 0, crd = 0;
    (d.journal || []).forEach(function (j) {
      (j.lines || []).forEach(function (l) {
        if (l.code === code) {
          deb += Number(l.debit || 0);
          crd += Number(l.credit || 0);
        }
      });
    });
    return deb - crd;
  }

  window.KorvexaEntityAnalytics = {
    openTreasuryDashboard: function () {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var mainEl = document.getElementById('mainContent');

      var treasuries = d.treasuries || [];
      var trBalances = treasuries.map(function (t) {
        return { name: t.name, type: t.type, val: calcAccBalance(d, t.code) };
      });

      var totalCash = trBalances.filter(function (x) { return x.type !== 'bank'; }).reduce(function (s, x) { return s + x.val; }, 0);
      var totalBank = trBalances.filter(function (x) { return x.type === 'bank'; }).reduce(function (s, x) { return s + x.val; }, 0);
      var totalIn = (d.invoices || []).reduce(function (s, i) { return s + Number(i.paid || 0); }, 0) +
                    (d.receipts || []).reduce(function (s, r) { return s + Number(r.amount || 0); }, 0);
      var totalOut = (d.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0) +
                     (d.purchases || []).filter(function (p) { return p.payMode !== 'credit'; }).reduce(function (s, p) { return s + Number(p.total || 0); }, 0);

      var maxTrVal = Math.max.apply(null, trBalances.map(function (x) { return Math.abs(x.val); }).concat([1]));
      var sumPosTr = trBalances.filter(function (x) { return x.val > 0; }).reduce(function (s, x) { return s + x.val; }, 0) || 1;
      var palette = ['#0284c7', '#10b981', '#6366f1', '#f59e0b', '#e11d48', '#8b5cf6'];

      // 1. رسم الأعمدة الأفقية لأرصدة الخزائن والحسابات البنكية
      var hBarsHtml = trBalances.map(function (t, i) {
        var pct = Math.max(4, Math.round((Math.abs(t.val) / maxTrVal) * 100));
        var clr = palette[i % palette.length];
        return '<div style="margin-bottom:10px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:.78rem;margin-bottom:3px;">' +
            '<span style="font-weight:700;color:#1e293b;">' + t.name + '</span>' +
            '<b style="color:' + clr + ';">' + t.val.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</b>' +
          '</div>' +
          '<div style="width:100%;height:9px;background:#f1f5f9;border-radius:99px;overflow:hidden;">' +
            '<div style="width:' + pct + '%;height:100%;background:' + clr + ';border-radius:99px;"></div>' +
          '</div>' +
        '</div>';
      }).join('');

      // 2. رسم الدائرة النسبية (Donut Chart) لتوزيع السيولة
      var cumulativePct = 0;
      var donutSegments = trBalances.filter(function (x) { return x.val > 0; }).map(function (t, i) {
        var pct = (t.val / sumPosTr) * 100;
        var dash = pct + ' ' + (100 - pct);
        var offset = 25 - cumulativePct;
        cumulativePct += pct;
        var clr = palette[i % palette.length];
        return '<circle r="15.915" cx="21" cy="21" fill="transparent" stroke="' + clr + '" stroke-width="5" stroke-dasharray="' + dash + '" stroke-dashoffset="' + offset + '"></circle>';
      }).join('');

      var donutLegend = trBalances.filter(function (x) { return x.val > 0; }).map(function (t, i) {
        var share = ((t.val / sumPosTr) * 100).toFixed(1);
        var clr = palette[i % palette.length];
        return '<div style="display:flex;justify-content:space-between;font-size:.76rem;padding:4px 0;border-bottom:1px dashed #e2e8f0;">' +
          '<span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + clr + ';margin-left:6px;"></span>' + t.name + '</span>' +
          '<b>' + share + '%</b>' +
        '</div>';
      }).join('');

      // 3. تحليل المقبوضات والمدفوعات حسب التصنيف
      var expByCat = {};
      (d.expenses || []).forEach(function (e) {
        var k = e.category || 'مصروفات عامة';
        expByCat[k] = (expByCat[k] || 0) + Number(e.amount || 0);
      });
      var expCatsArr = Object.keys(expByCat).map(function (k) { return { name: k, val: expByCat[k] }; }).slice(0, 6);
      var maxExpCat = Math.max.apply(null, expCatsArr.map(function (x) { return x.val; }).concat([1]));

      var expBarsHtml = expCatsArr.length ? expCatsArr.map(function (c, i) {
        var pct = Math.max(5, Math.round((c.val / maxExpCat) * 100));
        return '<div style="margin-bottom:9px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:.76rem;margin-bottom:2px;"><span>' + c.name + '</span><b style="color:#dc2626;">' + c.val.toFixed(2) + ' ' + cur + '</b></div>' +
          '<div style="width:100%;height:8px;background:#fef2f2;border-radius:99px;"><div style="width:' + pct + '%;height:100%;background:#ef4444;border-radius:99px;"></div></div>' +
        '</div>';
      }).join('') : '<div style="text-align:center;color:#94a3b8;padding:24px;font-size:.82rem;">لا توجد مصروفات مصنفة مسجلة بعد.</div>';

      // 4. رسم بياني خطي/أعمدة لاتجاه المقبوضات مقابل المدفوعات خلال آخر 7 أيام
      var days = [];
      for (var i = 6; i >= 0; i--) {
        var dt = new Date();
        dt.setDate(dt.getDate() - i);
        var iso = dt.toISOString().slice(0, 10);
        var dayIn = (d.invoices || []).filter(function (x) { return x.date === iso; }).reduce(function (s, x) { return s + Number(x.paid || 0); }, 0) +
                    (d.receipts || []).filter(function (x) { return x.date === iso; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
        var dayOut = (d.expenses || []).filter(function (x) { return x.date === iso; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
        days.push({ label: iso.slice(5), inVal: dayIn, outVal: dayOut });
      }
      var maxDayVal = Math.max.apply(null, days.map(function (x) { return Math.max(x.inVal, x.outVal); }).concat([1]));

      var timelineColsHtml = '<div style="display:flex;justify-content:space-around;align-items:flex-end;height:140px;padding-top:16px;border-bottom:1px solid #cbd5e1;">' +
        days.map(function (dy) {
          var hIn = Math.max(4, Math.round((dy.inVal / maxDayVal) * 110));
          var hOut = Math.max(4, Math.round((dy.outVal / maxDayVal) * 110));
          return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">' +
            '<div style="display:flex;align-items:flex-end;gap:3px;height:115px;">' +
              '<div title="مقبوضات: ' + dy.inVal + '" style="width:12px;height:' + hIn + 'px;background:#0284c7;border-radius:3px 3px 0 0;"></div>' +
              '<div title="مدفوعات: ' + dy.outVal + '" style="width:12px;height:' + hOut + 'px;background:#ef4444;border-radius:3px 3px 0 0;"></div>' +
            '</div>' +
            '<span style="font-size:.7rem;color:#64748b;font-weight:700;">' + dy.label + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;justify-content:center;gap:16px;margin-top:8px;font-size:.75rem;font-weight:700;">' +
        '<span style="color:#0284c7;">■ المقبوضات (+)</span>' +
        '<span style="color:#ef4444;">■ المدفوعات (-)</span>' +
      '</div>';

      mainEl.innerHTML =
        /* ترويسة لوحة التحليلات */
        '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
          '<div>' +
            '<h2 class="page-title" style="margin:0;">📊 تحليلات الخزائن والحسابات البنكية</h2>' +
            '<div style="font-size:.8rem;color:#64748b;">لوحة مؤشرات السيولة النقدية والبنكية وحركة المقبوضات والمدفوعات</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">➡️ عودة لقائمة الخزائن</button>' +
            '<button type="button" class="btn btn-primary" onclick="KorvexaExportHub.printNow(false, event)">🖨️ طباعة التحليلات</button>' +
          '</div>' +
        '</div>' +

        /* الصف الأول: 4 بطاقات KPI علوية مطابقة لتصميم دفترة */
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;text-align:center;padding:16px;border-top:4px solid #0284c7;">' +
            '<div style="font-size:.78rem;color:#64748b;font-weight:700;">الرصيد النقدي (الخزائن)</div>' +
            '<div style="font-size:1.45rem;font-weight:900;color:#0f172a;margin:6px 0;">' + totalCash.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
            '<span class="badge badge-blue">سيولة نقدية متاحة</span>' +
          '</div>' +
          '<div class="card" style="margin:0;text-align:center;padding:16px;border-top:4px solid #6366f1;">' +
            '<div style="font-size:.78rem;color:#64748b;font-weight:700;">الرصيد البنكي (الحسابات البنكية)</div>' +
            '<div style="font-size:1.45rem;font-weight:900;color:#0f172a;margin:6px 0;">' + totalBank.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
            '<span class="badge badge-blue">أرصدة البنوك</span>' +
          '</div>' +
          '<div class="card" style="margin:0;text-align:center;padding:16px;border-top:4px solid #10b981;">' +
            '<div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي المقبوضات (+)</div>' +
            '<div style="font-size:1.45rem;font-weight:900;color:#059669;margin:6px 0;">' + totalIn.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
            '<span class="badge badge-green">تحصيلات ومبيعات</span>' +
          '</div>' +
          '<div class="card" style="margin:0;text-align:center;padding:16px;border-top:4px solid #dc2626;">' +
            '<div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي المدفوعات (-)</div>' +
            '<div style="font-size:1.45rem;font-weight:900;color:#dc2626;margin:6px 0;">' + totalOut.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
            '<span class="badge badge-red">مصروفات ومشتريات</span>' +
          '</div>' +
        '</div>' +

        /* الصف الثاني: الرصيد حسب الخزينة والحساب البنكي + المقبوضات مقابل المدفوعات */
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;"><h4 style="margin:0 0 14px;font-size:.92rem;color:#0f172a;">🏦 الرصيد حسب الخزينة والحساب البنكي</h4>' + hBarsHtml + '</div>' +
          '<div class="card" style="margin:0;"><h4 style="margin:0 0 14px;font-size:.92rem;color:#0f172a;">📈 المقبوضات مقابل المدفوعات (آخر 7 أيام)</h4>' + timelineColsHtml + '</div>' +
        '</div>' +

        /* الصف الثالث: المدفوعات حسب التصنيف + الرسم الدائري لتوزيع السيولة */
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">' +
          '<div class="card" style="margin:0;"><h4 style="margin:0 0 14px;font-size:.92rem;color:#0f172a;">💸 المدفوعات والمصروفات حسب التصنيف</h4>' + expBarsHtml + '</div>' +
          '<div class="card" style="margin:0;"><h4 style="margin:0 0 14px;font-size:.92rem;color:#0f172a;">🍩 التوزيع النسبي للسيولة (%)</h4>' +
            '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">' +
              '<svg width="150" height="150" viewBox="0 0 42 42">' +
                '<circle r="15.915" cx="21" cy="21" fill="transparent" stroke="#f1f5f9" stroke-width="5"></circle>' +
                donutSegments +
              '</svg>' +
              '<div style="flex:1;min-width:180px;">' + (donutLegend || '<span style="color:#94a3b8;font-size:.82rem;">لا توجد أرصدة موجبة للعرض النسبي.</span>') + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }
  };

  // حقن أيقونة التحليلات 📊 تلقائياً في شريط ترويسة الخزائن والحسابات البنكية
  function injectAnalyticsIconInHeader() {
    var route = localStorage.getItem('kv_last_route') || '';
    if (route !== 'treasuries_mgr') return;
    var header = document.querySelector('#mainContent .page-header');
    if (!header || document.getElementById('btnOpenTrAnalytics')) return;

    var btn = document.createElement('button');
    btn.id = 'btnOpenTrAnalytics';
    btn.type = 'button';
    btn.className = 'btn btn-light';
    btn.style.cssText = 'border:1.5px solid #0284c7;color:#0284c7;font-weight:800;';
    btn.innerHTML = '📊 تحليلات الخزائن';
    btn.onclick = function () {
      window.KorvexaEntityAnalytics.openTreasuryDashboard();
    };

    var firstBtnGroup = header.querySelector('button')?.parentElement || header;
    firstBtnGroup.appendChild(btn);
  }

  function initEntityAnalyticsObserver() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) { setTimeout(initEntityAnalyticsObserver, 300); return; }

    var obs = new MutationObserver(function () {
      injectAnalyticsIconInHeader();
    });
    obs.observe(mainEl, { childList: true, subtree: true });
    injectAnalyticsIconInHeader();
  }

  initEntityAnalyticsObserver();
})();
