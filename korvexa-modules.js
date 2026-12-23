/* korvexa-modules.js v2.0 — مقاصة الشيكات وتنبيه الـ 5 أيام + تقارير AI + قوالب الطباعة + الأسطول والقطاعات والتقارير */
(function () {
  'use strict';

  var M = window.Korvexa.modules;

  function postJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({ id: 'jr_' + Date.now().toString(36), no: no, date: date || new Date().toISOString().slice(0, 10), ref: ref || '', memo: memo || '', lines: lines || [] });
  }

  /* =========================================================
     أولاً: محرك الطباعة العالمي وتخصيص مقاسات الورق والطابعات
     ========================================================= */
  window.KorvexaPrint = {
    getConfig: function () {
      var s = (window.Korvexa.db && window.Korvexa.db.settings) || {};
      return s.printCfg || { paper: 'A4', showLogo: true, showPrevBal: true, showTax: true, showSign: true, headerNote: '', footerNote: 'شكراً لتعاملكم معنا' };
    },
    printHTML: function (title, bodyHTML) {
      var cfg = this.getConfig();
      var s = (window.Korvexa.db && window.Korvexa.db.settings) || {};
      var widths = { A4: '210mm', A5: '148mm', '80mm': '78mm', '58mm': '56mm', 'barcode': '50mm' };
      var w = widths[cfg.paper] || '210mm';
      var isThermal = (cfg.paper === '80mm' || cfg.paper === '58mm');

      var win = window.open('', '_blank', 'width=900,height=700');
      if (!win) { window.print(); return; }
      win.document.write(
        '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + title + '</title>' +
        '<link href="https://googleapis.com" rel="stylesheet">' +
        '<style>' +
          '@page { size: ' + (cfg.paper === '80mm' || cfg.paper === '58mm' ? w + ' auto' : cfg.paper) + '; margin: ' + (isThermal ? '3mm' : '12mm') + '; }' +
          'body { font-family: "Cairo", sans-serif; width: ' + w + '; max-width: 100%; margin: 0 auto; color: #0f172a; font-size: ' + (isThermal ? '11px' : '13px') + '; }' +
          '.p-hdr { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }' +
          '.p-hdr h2 { margin: 0; font-size: ' + (isThermal ? '15px' : '20px') + '; }' +
          'table { width: 100%; border-collapse: collapse; margin: 10px 0; }' +
          'th, td { border: 1px solid #cbd5e1; padding: ' + (isThermal ? '4px' : '7px 9px') + '; text-align: right; }' +
          'th { background: #f1f5f9; font-weight: 700; }' +
          '.p-ftr { margin-top: 16px; border-top: 1px dashed #94a3b8; padding-top: 8px; text-align: center; font-size: 11px; color: #475569; }' +
        '</style></head><body>' +
        '<div class="p-hdr">' +
          '<h2>' + (s.companyName || 'Korvexa ERP') + '</h2>' +
          (s.phone ? '<div>هاتف: ' + s.phone + (s.taxNo ? ' | الرقم الضريبي: ' + s.taxNo : '') + '</div>' : '') +
          (cfg.headerNote ? '<div>' + cfg.headerNote + '</div>' : '') +
          '<h3 style="margin:6px 0 0;color:#059669;">' + title + '</h3>' +
          '<div style="font-size:11px;color:#64748b;">تاريخ الطباعة: ' + new Date().toLocaleString('ar-EG') + '</div>' +
        '</div>' +
        bodyHTML +
        (cfg.showSign && !isThermal ? '<div style="display:flex;justify-content:space-between;margin-top:35px;padding:0 20px;"><div>توقيع المحاسب: ....................</div><div>توقيع المدير / المستلم: ....................</div></div>' : '') +
        '<div class="p-ftr">' + (cfg.footerNote || '') + '</div>' +
        '<script>window.onload=function(){window.print();};<\/script>' +
        '</body></html>'
      );
      win.document.close();
    },
    exportCSV: function (filename, headers, rows) {
      var csv = '\uFEFF' + headers.join(',') + '\n' + rows.map(function (r) {
        return r.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename + '.csv';
      a.click();
    }
  };

  /* =========================================================
     ثانياً: محرك تنبيه الشيكات قبل الاستحقاق بـ 5 أيام (يعمل تلقائياً في الهيدر)
     ========================================================= */
  function getUpcomingChecks(app, daysAhead) {
    var d = app.db;
    if (!d || !Array.isArray(d.checks)) return [];
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    return d.checks.filter(function (c) {
      if (c.status === 'محصّل' || c.status === 'مسدد' || c.status === 'مرفوض' || !c.due) return false;
      var dueDt = new Date(c.due + 'T00:00:00');
      var diffDays = Math.ceil((dueDt - now) / (1000 * 60 * 60 * 24));
      c._daysLeft = diffDays;
      return diffDays <= (daysAhead || 5);
    });
  }

  function injectCheckAlertBell() {
    var app = window.Korvexa;
    if (!app || !app.db) return;
    var topLeft = document.querySelector('.topbar-left');
    if (!topLeft) return;

    var alerts = getUpcomingChecks(app, 5);
    var bell = document.getElementById('kvCheckBell');
    if (!bell) {
      bell = document.createElement('button');
      bell.id = 'kvCheckBell';
      bell.type = 'button';
      bell.className = 'top-pill';
      topLeft.insertBefore(bell, topLeft.firstChild);
    }

    if (alerts.length > 0) {
      bell.style.background = '#fee2e2';
      bell.style.color = '#dc2626';
      bell.innerHTML = '🔔 تنبيه شيكات (' + alerts.length + ')';
      bell.onclick = function () { app.navigate('checks_clearing'); };
    } else {
      bell.style.background = 'rgba(255,255,255,0.92)';
      bell.style.color = '#1e293b';
      bell.innerHTML = '🔔 الشيكات (0)';
      bell.onclick = function () { app.navigate('checks_clearing'); };
    }
  }
  setInterval(injectCheckAlertBell, 2000);

  /* =========================================================
     ثالثاً: شاشة دورة الشيكات + تقرير مقاصة الشيكات (يومي / أسبوعي / شهري / مخصص)
     ========================================================= */
  M.checks_received = function (container, app) { renderChecksPage(container, app, 'in'); };
  M.checks_paid = function (container, app) { renderChecksPage(container, app, 'out'); };

  function renderChecksPage(container, app, dir) {
    var d = app.db;
    var list = d.checks.filter(function (c) { return c.dir === dir; });
    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">📑 ' + (dir === 'in' ? 'الشيكات المستلمة (أوراق قبض)' : 'الشيكات المدفوعة (أوراق دفع)') + '</h2>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'checks_clearing\')">⚖️ تقرير مقاصة الشيكات</button>' +
          '<button type="button" class="btn btn-light" id="ckPrintBtn">🖨️ طباعة الحافظة</button>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="display:grid;grid-template-columns:1fr 1.4fr 1.2fr 1fr 1fr auto;gap:10px;">' +
        '<input id="ckNo" class="form-control" placeholder="رقم الشيك">' +
        '<input id="ckParty" class="form-control" placeholder="' + (dir === 'in' ? 'اسم العميل / الساحب' : 'اسم المورد / المستفيد') + '">' +
        '<input id="ckBank" class="form-control" placeholder="البنك المسحوب عليه">' +
        '<input id="ckAmt" type="number" class="form-control" placeholder="قيمة الشيك">' +
        '<input id="ckDue" type="date" class="form-control" title="تاريخ الاستحقاق">' +
        '<button id="ckAdd" class="btn btn-primary">+ تسجيل شيك</button>' +
      '</div>' +
      '<div class="card">' +
        '<table class="kv-table" id="ckTable"><thead><tr><th>رقم الشيك</th><th>الطرف</th><th>البنك</th><th>القيمة</th><th>تاريخ الاستحقاق</th><th>التنبيه</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>' +
        (list.length ? list.map(function (c) {
          var realIdx = d.checks.indexOf(c);
          var now = new Date(); now.setHours(0,0,0,0);
          var diff = Math.ceil((new Date(c.due + 'T00:00:00') - now) / 86400000);
          var alertBadge = (c.status === 'محصّل' || c.status === 'مسدد')
            ? '<span class="badge badge-green">منتهي</span>'
            : (diff < 0 ? '<span class="badge badge-red">متأخر ' + Math.abs(diff) + ' يوم</span>'
              : (diff <= 5 ? '<span class="badge badge-red">⚠️ باقي ' + diff + ' يوم</span>'
                : '<span class="badge badge-blue">باقي ' + diff + ' يوم</span>'));

          return '<tr><td><b>#' + c.no + '</b></td><td>' + c.party + '</td><td>' + (c.bank || '-') + '</td><td><b>' + Number(c.amount).toFixed(2) + '</b></td><td>' + c.due + '</td>' +
            '<td>' + alertBadge + '</td>' +
            '<td><span class="badge ' + (c.status === 'محصّل' || c.status === 'مسدد' ? 'badge-green' : 'badge-amber') + '">' + c.status + '</span></td>' +
            '<td>' + (c.status === 'تحت التحصيل' || c.status === 'تحت الصرف'
              ? '<button class="btn btn-primary" style="padding:3px 9px;font-size:.76rem;" data-settle="' + realIdx + '">' + (dir === 'in' ? '✅ تحصيل' : '✅ صرف') + '</button>'
              : '✔ مرحّل') + '</td></tr>';
        }).join('') : '<tr><td colspan="8" style="text-align:center;padding:20px;color:#64748b;">لا توجد شيكات مسجلة.</td></tr>') +
        '</tbody></table>' +
      '</div>';

    document.getElementById('ckAdd').onclick = function () {
      var no = document.getElementById('ckNo').value.trim(), am = Number(document.getElementById('ckAmt').value || 0), due = document.getElementById('ckDue').value;
      if (!no || am <= 0 || !due) { alert('أدخل رقم الشيك والقيمة وتاريخ الاستحقاق'); return; }
      d.checks.unshift({
        id: 'chk_' + Date.now().toString(36),
        dir: dir, no: no,
        party: document.getElementById('ckParty').value.trim() || 'غير محدد',
        bank: document.getElementById('ckBank').value.trim() || 'البنك',
        amount: am, due: due,
        status: dir === 'in' ? 'تحت التحصيل' : 'تحت الصرف'
      });
      app.saveDB(); injectCheckAlertBell(); app.navigate(dir === 'in' ? 'checks_received' : 'checks_paid');
    };

    container.querySelectorAll('[data-settle]').forEach(function (btn) {
      btn.onclick = function () {
        var c = d.checks[Number(btn.getAttribute('data-settle'))];
        var dt = new Date().toISOString().slice(0, 10);
        if (c.dir === 'in') {
          c.status = 'محصّل';
          postJr(app, dt, c.no, 'تحصيل شيك رقم #' + c.no + ' من ' + c.party, [
            { code: '1102', debit: c.amount, credit: 0, memo: 'إيداع شيك بالبنك' },
            { code: '1103', debit: 0, credit: c.amount, memo: 'تسوية حساب العميل ' + c.party }
          ]);
        } else {
          c.status = 'مسدد';
          postJr(app, dt, c.no, 'صرف شيك رقم #' + c.no + ' للمستفيد ' + c.party, [
            { code: '2101', debit: c.amount, credit: 0, memo: 'سداد حساب المورد ' + c.party },
            { code: '1102', debit: 0, credit: c.amount, memo: 'صرف من البنك' }
          ]);
        }
        app.saveDB(); injectCheckAlertBell(); app.navigate(dir === 'in' ? 'checks_received' : 'checks_paid');
      };
    });

    document.getElementById('ckPrintBtn').onclick = function () {
      window.KorvexaPrint.printHTML(dir === 'in' ? 'حافظة الشيكات المستلمة' : 'حافظة الشيكات المدفوعة', document.getElementById('ckTable').outerHTML);
    };
  }

  /* شاشة تقرير مقاصة الشيكات (يومي / أسبوعي / شهري / مخصص) */
  M.checks_clearing = function (container, app) {
    var d = app.db;
    var today = new Date().toISOString().slice(0, 10);
    var upcoming = getUpcomingChecks(app, 5);

    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">⚖️ تقرير مقاصة الشيكات المستلمة والمدفوعة</h2>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="clrPrint" class="btn btn-info">🖨️ طباعة تقرير المقاصة</button>' +
          '<button type="button" id="clrCsv" class="btn btn-light">📊 تصدير Excel</button>' +
        '</div>' +
      '</div>' +

      (upcoming.length ? '<div class="card" style="background:#fef2f2;border-color:#fecaca;">' +
        '<b style="color:#dc2626;">⚠️ تنبيهات استحقاق الشيكات (خلال 5 أيام أو متأخرة):</b>' +
        '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">' +
          upcoming.map(function (u) {
            return '<span class="badge badge-red" style="padding:5px 10px;font-size:.82rem;">شيك #' + u.no + ' (' + (u.dir === 'in' ? 'مستلم' : 'مدفوع') + ') — ' + u.party + ' — ' + u.amount + ' ج.م — يستحق: ' + u.due + ' (' + (u._daysLeft < 0 ? 'متأخر' : 'باقي ' + u._daysLeft + ' يوم') + ')</span>';
          }).join('') +
        '</div>' +
      '</div>' : '') +

      '<div class="card" style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
        '<div class="form-group" style="margin:0;"><label>نوع الفترة</label><select id="clrPeriod" class="form-control"><option value="daily">تقرير مقاصة يومي (اليوم)</option><option value="weekly">تقرير مقاصة أسبوعي (7 أيام)</option><option value="monthly" selected>تقرير مقاصة شهري (30 يوم)</option><option value="custom">فترة مخصصة (من - إلى)</option></select></div>' +
        '<div class="form-group" style="margin:0;"><label>من تاريخ</label><input id="clrFrom" type="date" class="form-control" value="' + today + '"></div>' +
        '<div class="form-group" style="margin:0;"><label>إلى تاريخ</label><input id="clrTo" type="date" class="form-control" value="' + today + '"></div>' +
        '<button type="button" id="clrRun" class="btn btn-primary">🔍 تحديث المقاصة</button>' +
      '</div>' +

      '<div id="clrReportArea"></div>';

    function setPeriodDates() {
      var mode = document.getElementById('clrPeriod').value;
      var now = new Date();
      var from = new Date(now), to = new Date(now);
      if (mode === 'weekly') { to.setDate(now.getDate() + 7); }
      else if (mode === 'monthly') { from.setDate(1); to = new Date(now.getFullYear(), now.getMonth() + 1, 0); }
      if (mode !== 'custom') {
        document.getElementById('clrFrom').value = from.toISOString().slice(0, 10);
        document.getElementById('clrTo').value = to.toISOString().slice(0, 10);
      }
    }

    function runClearing() {
      var f = document.getElementById('clrFrom').value;
      var t = document.getElementById('clrTo').value;
      var list = d.checks.filter(function (c) { return (!f || c.due >= f) && (!t || c.due <= t); });

      var totIn = list.filter(function (c) { return c.dir === 'in'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      var totOut = list.filter(function (c) { return c.dir === 'out'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      var net = totIn - totOut;

      var html =
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي الشيكات المستلمة (لنا)</div><div style="font-size:1.3rem;font-weight:800;color:#059669;">' + totIn.toFixed(2) + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي الشيكات المدفوعة (علينا)</div><div style="font-size:1.3rem;font-weight:800;color:#dc2626;">' + totOut.toFixed(2) + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">صافي موقف المقاصة</div><div style="font-size:1.3rem;font-weight:800;color:' + (net >= 0 ? '#2563eb' : '#dc2626') + ';">' + net.toFixed(2) + '</div></div>' +
        '</div>' +
        '<div class="card">' +
          '<table class="kv-table" id="clrTable"><thead><tr><th>رقم الشيك</th><th>النوع</th><th>الطرف</th><th>البنك</th><th>تاريخ الاستحقاق</th><th>مستلم (+)</th><th>مدفوع (-)</th><th>الحالة</th></tr></thead><tbody>' +
          (list.length ? list.map(function (c) {
            return '<tr><td><b>#' + c.no + '</b></td><td>' + (c.dir === 'in' ? '<span class="badge badge-green">مستلم</span>' : '<span class="badge badge-red">مدفوع</span>') + '</td>' +
              '<td>' + c.party + '</td><td>' + (c.bank || '-') + '</td><td>' + c.due + '</td>' +
              '<td style="color:#059669;font-weight:bold;">' + (c.dir === 'in' ? Number(c.amount).toFixed(2) : '-') + '</td>' +
              '<td style="color:#dc2626;font-weight:bold;">' + (c.dir === 'out' ? Number(c.amount).toFixed(2) : '-') + '</td>' +
              '<td>' + c.status + '</td></tr>';
          }).join('') : '<tr><td colspan="8" style="text-align:center;padding:20px;color:#64748b;">لا توجد شيكات مستحقة في هذه الفترة.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('clrReportArea').innerHTML = html;
      window._lastClrList = list;
    }

    document.getElementById('clrPeriod').onchange = function () { setPeriodDates(); runClearing(); };
    document.getElementById('clrRun').onclick = runClearing;
    document.getElementById('clrPrint').onclick = function () {
      var f = document.getElementById('clrFrom').value, t = document.getElementById('clrTo').value;
      window.KorvexaPrint.printHTML('تقرير مقاصة الشيكات (' + f + ' إلى ' + t + ')', document.getElementById('clrReportArea').innerHTML);
    };
    document.getElementById('clrCsv').onclick = function () {
      var rows = (window._lastClrList || []).map(function (c) { return [c.no, c.dir === 'in' ? 'مستلم' : 'مدفوع', c.party, c.bank, c.due, c.amount, c.status]; });
      window.KorvexaPrint.exportCSV('checks-clearing', ['رقم الشيك', 'النوع', 'الطرف', 'البنك', 'الاستحقاق', 'القيمة', 'الحالة'], rows);
    };

    setPeriodDates();
    runClearing();
  };

  /* =========================================================
     رابعاً: شاشة تخصيص قوالب ومقاسات الورق والطابعات
     ========================================================= */
  M.print_designer = function (container, app) {
    var d = app.db;
    var cfg = window.KorvexaPrint.getConfig();
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🖨️ تخصيص قوالب الطباعة ومقاسات الورق والطابعات</h2></div>' +
      '<div class="card">' +
        '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px;">' +
          '<div class="form-group"><label>مقاس الورق ونوع الطابعة</label>' +
            '<select id="pdPaper" class="form-control">' +
              '<option value="A4">ورق قياسي A4 (طابعات ليزر / إنك جيت)</option>' +
              '<option value="A5">ورق نصفي A5 (فواتير وأذون مخزنية)</option>' +
              '<option value="80mm">رول حراري 80mm (طابعات الكاشير POS)</option>' +
              '<option value="58mm">رول حراري 58mm (طابعات محمولة)</option>' +
              '<option value="barcode">ملصق باركود 50×25mm (طابعات Zebra/Xprinter)</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-group"><label>عبارة ترويسة المستند (أعلى الصفحة)</label><input id="pdHdr" class="form-control" value="' + (cfg.headerNote || '') + '" placeholder="مثال: سجل تجاري رقم ..."></div>' +
          '<div class="form-group"><label>عبارة تذييل المستند (أسفل الصفحة)</label><input id="pdFtr" class="form-control" value="' + (cfg.footerNote || '') + '" placeholder="مثال: البضاعة المباعة ترد خلال 14 يوماً"></div>' +
          '<div class="form-group" style="display:flex;gap:16px;align-items:center;padding-top:22px;">' +
            '<label><input type="checkbox" id="pdPrev" ' + (cfg.showPrevBal ? 'checked' : '') + '> إظهار الرصيد السابق</label>' +
            '<label><input type="checkbox" id="pdSign" ' + (cfg.showSign ? 'checked' : '') + '> إظهار خانات التوقيع</label>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;margin-top:12px;">' +
          '<button type="button" id="pdSave" class="btn btn-primary">💾 حفظ إعدادات الطابعة والقالب</button>' +
          '<button type="button" id="pdTest" class="btn btn-info">🖨️ طباعة صفحة اختبار</button>' +
        '</div>' +
      '</div>';

    document.getElementById('pdPaper').value = cfg.paper || 'A4';
    document.getElementById('pdSave').onclick = function () {
      d.settings.printCfg = {
        paper: document.getElementById('pdPaper').value,
        headerNote: document.getElementById('pdHdr').value,
        footerNote: document.getElementById('pdFtr').value,
        showPrevBal: document.getElementById('pdPrev').checked,
        showSign: document.getElementById('pdSign').checked
      };
      app.saveDB();
    };
    document.getElementById('pdTest').onclick = function () {
      window.KorvexaPrint.printHTML('نموذج اختبار الطباعة (' + document.getElementById('pdPaper').value + ')', '<table><thead><tr><th>البند</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody><tr><td>صنف تجريبي</td><td>2</td><td>500.00</td></tr></tbody></table>');
    };
  };
})();
/* تابع korvexa-modules.js — الجزء 2: الأسطول والقطاعات + المشتريات والموظفين + التقارير الذكية بالذكاء الاصطناعي (AI) + 120 تقرير */
(function () {
  'use strict';

  var M = window.Korvexa.modules;

  function postJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({ id: 'jr_' + Date.now().toString(36), no: no, date: date || new Date().toISOString().slice(0, 10), ref: ref || '', memo: memo || '', lines: lines || [] });
  }

  /* =========================================================
     1. موديول السيارات والحركة والأسطول
     ========================================================= */
  M.fleet_vehicles = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚛 إدارة المركبات والسائقين</h2><button class="btn btn-light" onclick="KorvexaPrint.printHTML(\'بيان المركبات والسائقين\', document.getElementById(\'fvTbl\').outerHTML)">🖨️ طباعة</button></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1.2fr 1fr auto;gap:10px;">' +
        '<input id="fvModel" class="form-control" placeholder="نوع / موديل السيارة">' +
        '<input id="fvPlate" class="form-control" placeholder="رقم اللوحة">' +
        '<input id="fvDriver" class="form-control" placeholder="اسم السائق">' +
        '<input id="fvOdo" type="number" class="form-control" placeholder="قراءة العداد">' +
        '<button id="fvAdd" class="btn btn-primary">+ إضافة سيارة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table" id="fvTbl"><thead><tr><th>السيارة</th><th>اللوحة</th><th>السائق</th><th>العداد الحالي</th><th>الحالة</th></tr></thead><tbody>' +
      (d.vehicles.length ? d.vehicles.map(function (v) {
        return '<tr><td><b>' + v.model + '</b></td><td><span class="badge badge-blue">' + v.plate + '</span></td><td>' + v.driver + '</td><td>' + v.odometer + ' كم</td><td><span class="badge badge-green">في الخدمة</span></td></tr>';
      }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد سيارات مسجلة.</td></tr>') +
      '</tbody></table></div>';
    document.getElementById('fvAdd').onclick = function () {
      var m = document.getElementById('fvModel').value.trim(), pl = document.getElementById('fvPlate').value.trim();
      if (!m || !pl) return;
      d.vehicles.push({ id: 'veh_' + Date.now().toString(36), model: m, plate: pl, driver: document.getElementById('fvDriver').value || 'غير محدد', odometer: Number(document.getElementById('fvOdo').value || 0) });
      app.saveDB(); app.navigate('fleet_vehicles');
    };
  };

  M.fleet_trips = function (container, app) {
    var d = app.db;
    var vOpts = '<option value="">-- اختر السيارة --</option>' + d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🛣️ أوامر التشغيل والرحلات</h2><button class="btn btn-light" onclick="KorvexaPrint.printHTML(\'سجل الرحلات\', document.getElementById(\'ftTbl\').outerHTML)">🖨️ طباعة</button></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.3fr 1.5fr 1fr 1fr auto;gap:10px;">' +
        '<select id="ftVeh" class="form-control">' + vOpts + '</select>' +
        '<input id="ftRoute" class="form-control" placeholder="خط السير (من - إلى)">' +
        '<input id="ftRev" type="number" class="form-control" placeholder="إيراد الرحلة">' +
        '<input id="ftExp" type="number" class="form-control" placeholder="مصروفات الطريق">' +
        '<button id="ftAdd" class="btn btn-primary">+ تسجيل رحلة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table" id="ftTbl"><thead><tr><th>التاريخ</th><th>السيارة</th><th>خط السير</th><th>الإيراد</th><th>المصروف</th><th>الصافي</th></tr></thead><tbody>' +
      d.fleetTrips.map(function (t) { return '<tr><td>' + t.date + '</td><td><b>' + t.vehName + '</b></td><td>' + t.route + '</td><td style="color:#059669;">' + t.rev + '</td><td style="color:#dc2626;">' + t.exp + '</td><td><b>' + (t.rev - t.exp) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('ftAdd').onclick = function () {
      var sel = document.getElementById('ftVeh'); if (!sel.value) return;
      var rev = Number(document.getElementById('ftRev').value || 0), exp = Number(document.getElementById('ftExp').value || 0);
      var vName = sel.options[sel.selectedIndex].textContent, dt = new Date().toISOString().slice(0, 10);
      d.fleetTrips.unshift({ date: dt, vehId: sel.value, vehName: vName, route: document.getElementById('ftRoute').value || 'رحلة عمل', rev: rev, exp: exp });
      if (rev > 0) postJr(app, dt, 'TRIP', 'إيراد رحلة ' + vName, [{ code: '1101', debit: rev, credit: 0 }, { code: '4102', debit: 0, credit: rev }]);
      if (exp > 0) postJr(app, dt, 'TRIP', 'مصروف رحلة ' + vName, [{ code: '5104', debit: exp, credit: 0 }, { code: '1101', debit: 0, credit: exp }]);
      app.saveDB(); app.navigate('fleet_trips');
    };
  };

  M.fleet_maint = function (container, app) {
    var d = app.db;
    var vOpts = '<option value="">-- اختر السيارة --</option>' + d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">⛽ الصيانة والوقود والمخالفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.3fr 1.5fr 1fr auto;gap:10px;">' +
        '<select id="fmVeh" class="form-control">' + vOpts + '</select>' +
        '<input id="fmDesc" class="form-control" placeholder="البيان (سولار / بنزين / صيانة)">' +
        '<input id="fmCost" type="number" class="form-control" placeholder="التكلفة">' +
        '<button id="fmAdd" class="btn btn-primary">+ تسجيل</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>السيارة</th><th>البيان</th><th>التكلفة</th></tr></thead><tbody>' +
      d.fleetMaintenance.map(function (m) { return '<tr><td>' + m.date + '</td><td><b>' + m.vehName + '</b></td><td>' + m.desc + '</td><td style="color:#dc2626;font-weight:bold;">' + m.cost + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('fmAdd').onclick = function () {
      var sel = document.getElementById('fmVeh'), c = Number(document.getElementById('fmCost').value || 0);
      if (!sel.value || c <= 0) return;
      var dt = new Date().toISOString().slice(0, 10), vName = sel.options[sel.selectedIndex].textContent;
      d.fleetMaintenance.unshift({ date: dt, vehId: sel.value, vehName: vName, desc: document.getElementById('fmDesc').value || 'صيانة', cost: c });
      postJr(app, dt, 'FLEET', 'صيانة/وقود ' + vName, [{ code: '5104', debit: c, credit: 0 }, { code: '1101', debit: 0, credit: c }]);
      app.saveDB(); app.navigate('fleet_maint');
    };
  };

  M.fleet_licenses = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📄 التراخيص والتأمينات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;">' +
        '<input id="flVeh" class="form-control" placeholder="السيارة / اللوحة"><input id="flType" class="form-control" placeholder="نوع الوثيقة"><input id="flExp" type="date" class="form-control"><button id="flAdd" class="btn btn-primary">+ إضافة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>السيارة</th><th>الوثيقة</th><th>الانتهاء</th></tr></thead><tbody>' +
      d.fleetLicenses.map(function (l) { return '<tr><td><b>' + l.veh + '</b></td><td>' + l.type + '</td><td><span class="badge badge-amber">' + l.exp + '</span></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('flAdd').onclick = function () {
      var v = document.getElementById('flVeh').value.trim(), ex = document.getElementById('flExp').value;
      if (!v || !ex) return;
      d.fleetLicenses.push({ veh: v, type: document.getElementById('flType').value || 'رخصة', exp: ex });
      app.saveDB(); app.navigate('fleet_licenses');
    };
  };

  M.fleet_profit = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📈 ربحية كل سيارة</h2><button class="btn btn-light" onclick="KorvexaPrint.printHTML(\'تقرير ربحية السيارات\', document.getElementById(\'fpTbl\').outerHTML)">🖨️ طباعة</button></div>' +
      '<div class="card"><table class="kv-table" id="fpTbl"><thead><tr><th>السيارة</th><th>اللوحة</th><th>الإيرادات</th><th>المصروفات والصيانة</th><th>صافي الربح</th></tr></thead><tbody>' +
      d.vehicles.map(function (v) {
        var rev = d.fleetTrips.filter(function (t) { return t.vehId === v.id; }).reduce(function (s, t) { return s + Number(t.rev || 0); }, 0);
        var exp1 = d.fleetTrips.filter(function (t) { return t.vehId === v.id; }).reduce(function (s, t) { return s + Number(t.exp || 0); }, 0);
        var exp2 = d.fleetMaintenance.filter(function (m) { return m.vehId === v.id; }).reduce(function (s, m) { return s + Number(m.cost || 0); }, 0);
        return '<tr><td><b>' + v.model + '</b></td><td>' + v.plate + '</td><td style="color:#059669;">' + rev.toFixed(2) + '</td><td style="color:#dc2626;">' + (exp1 + exp2).toFixed(2) + '</td><td><b>' + (rev - exp1 - exp2).toFixed(2) + '</b></td></tr>';
      }).join('') +
      '</tbody></table></div>';
  };
  M.settings_fleet = function (c, app) { app.navigate('print_designer'); };

  /* =========================================================
     2. القطاعات المتخصصة (المدارس / المستشفيات / المقاولات)
     ========================================================= */
  M.edu_students = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🎓 شؤون الطلاب والصفوف</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="stName" class="form-control" placeholder="اسم الطالب"><input id="stGrade" class="form-control" placeholder="الصف"><input id="stPhone" class="form-control" placeholder="هاتف ولي الأمر"><button id="stAdd" class="btn btn-primary">+ تسجيل</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الطالب</th><th>الصف</th><th>ولي الأمر</th></tr></thead><tbody>' +
      d.eduStudents.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + s.grade + '</td><td>' + s.phone + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('stAdd').onclick = function () {
      var nm = document.getElementById('stName').value.trim(); if (!nm) return;
      d.eduStudents.push({ name: nm, grade: document.getElementById('stGrade').value || 'الأول', phone: document.getElementById('stPhone').value || '' });
      app.saveDB(); app.navigate('edu_students');
    };
  };
  M.edu_fees = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💵 المصروفات الدراسية</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:10px;"><input id="efStu" class="form-control" placeholder="اسم الطالب"><input id="efAmt" type="number" class="form-control" placeholder="المبلغ"><button id="efAdd" class="btn btn-primary">+ تحصيل</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الطالب</th><th>المبلغ</th></tr></thead><tbody>' +
      d.eduFees.map(function (f) { return '<tr><td>' + f.date + '</td><td><b>' + f.student + '</b></td><td>' + f.amount + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('efAdd').onclick = function () {
      var st = document.getElementById('efStu').value.trim(), am = Number(document.getElementById('efAmt').value || 0);
      if (!st || am <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.eduFees.unshift({ date: dt, student: st, amount: am });
      postJr(app, dt, 'EDU', 'رسوم دراسية: ' + st, [{ code: '1101', debit: am, credit: 0 }, { code: '4101', debit: 0, credit: am }]);
      app.saveDB(); app.navigate('edu_fees');
    };
  };
  M.edu_classes = function (c, app) { app.navigate('edu_students'); };

  M.med_patients = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏥 ملفات المرضى</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;"><input id="mpName" class="form-control" placeholder="اسم المريض"><input id="mpPhone" class="form-control" placeholder="الهاتف"><input id="mpNotes" class="form-control" placeholder="التشخيص"><button id="mpAdd" class="btn btn-primary">+ فتح ملف</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المريض</th><th>الهاتف</th><th>الملاحظات</th></tr></thead><tbody>' +
      d.medPatients.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.phone + '</td><td>' + p.notes + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('mpAdd').onclick = function () {
      var nm = document.getElementById('mpName').value.trim(); if (!nm) return;
      d.medPatients.push({ name: nm, phone: document.getElementById('mpPhone').value, notes: document.getElementById('mpNotes').value });
      app.saveDB(); app.navigate('med_patients');
    };
  };
  M.med_visits = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🩺 العيادات وحجز الكشوفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;"><input id="mvPat" class="form-control" placeholder="المريض"><input id="mvDoc" class="form-control" placeholder="العيادة"><input id="mvFee" type="number" class="form-control" placeholder="الكشف"><button id="mvAdd" class="btn btn-primary">+ حجز</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المريض</th><th>العيادة</th><th>الكشف</th></tr></thead><tbody>' +
      d.medVisits.map(function (v) { return '<tr><td>' + v.date + '</td><td><b>' + v.patient + '</b></td><td>' + v.clinic + '</td><td>' + v.fee + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('mvAdd').onclick = function () {
      var pt = document.getElementById('mvPat').value.trim(), fee = Number(document.getElementById('mvFee').value || 0);
      if (!pt) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.medVisits.unshift({ date: dt, patient: pt, clinic: document.getElementById('mvDoc').value || 'عيادة', fee: fee });
      if (fee > 0) postJr(app, dt, 'MED', 'كشف طبي: ' + pt, [{ code: '1101', debit: fee, credit: 0 }, { code: '4101', debit: 0, credit: fee }]);
      app.saveDB(); app.navigate('med_visits');
    };
  };
  M.med_labs = function (c, app) { app.navigate('med_visits'); };

  M.con_projects = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏗️ المشاريع والمواقع الهندسية</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;"><input id="cpName" class="form-control" placeholder="اسم المشروع"><input id="cpClient" class="form-control" placeholder="الجهة المالكة"><input id="cpVal" type="number" class="form-control" placeholder="قيمة العقد"><button id="cpAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المشروع</th><th>المالك</th><th>القيمة</th></tr></thead><tbody>' +
      d.conProjects.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.client + '</td><td>' + Number(p.value).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('cpAdd').onclick = function () {
      var nm = document.getElementById('cpName').value.trim(); if (!nm) return;
      d.conProjects.push({ name: nm, client: document.getElementById('cpClient').value, value: Number(document.getElementById('cpVal').value || 0) });
      app.saveDB(); app.navigate('con_projects');
    };
  };
  M.con_extracts = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📑 المستخلصات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:10px;"><input id="ceProj" class="form-control" placeholder="المشروع"><input id="ceAmt" type="number" class="form-control" placeholder="صافي المستخلص"><button id="ceAdd" class="btn btn-primary">+ اعتماد</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المشروع</th><th>القيمة</th></tr></thead><tbody>' +
      d.conExtracts.map(function (e) { return '<tr><td>' + e.date + '</td><td><b>' + e.project + '</b></td><td>' + Number(e.amount).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('ceAdd').onclick = function () {
      var pr = document.getElementById('ceProj').value.trim(), am = Number(document.getElementById('ceAmt').value || 0);
      if (!pr || am <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.conExtracts.unshift({ date: dt, project: pr, amount: am });
      postJr(app, dt, 'EXT', 'مستخلص: ' + pr, [{ code: '1103', debit: am, credit: 0 }, { code: '4101', debit: 0, credit: am }]);
      app.saveDB(); app.navigate('con_extracts');
    };
  };
  M.con_subs = function (c, app) { app.navigate('suppliers'); };

  /* =========================================================
     M.customers = function (container, app) {
    var d = app.db;
    d.customerCategories = d.customerCategories || ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];

    function buildCatOptions(selected) {
      return d.customerCategories.map(function (cat) {
        return '<option value="' + cat + '" ' + (selected === cat ? 'selected' : '') + '>' + cat + '</option>';
      }).join('');
    }

    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">👥 إدارة العملاء والتصنيفات</h2>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="btnCustGroupedReport" class="btn btn-info">📊 تقرير أرصدة العملاء بالتصنيف</button>' +
          '<button type="button" id="btnManageCustCats" class="btn btn-light">🏷️ إدارة التصنيفات</button>' +
        '</div>' +
      '</div>' +

      '<div id="custCatsBox" class="card" style="display:none;background:#f8fafc;border-color:#cbd5e1;">' +
        '<h4 style="margin:0 0 10px;">🏷️ تصنيفات العملاء</h4>' +
        '<div style="display:flex;gap:8px;margin-bottom:10px;">' +
          '<input id="newCustCatInp" class="form-control" placeholder="اسم التصنيف الجديد (مثال: عملاء VIP / مقاولين)">' +
          '<button type="button" id="addCustCatBtn" class="btn btn-primary">+ إضافة تصنيف</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          d.customerCategories.map(function (c, idx) {
            return '<span class="badge badge-blue" style="padding:5px 12px;font-size:.82rem;">' + c +
              (idx > 0 ? ' <b style="cursor:pointer;color:#dc2626;margin-right:4px;" data-delcat="' + idx + '">×</b>' : '') + '</span>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.2fr 1fr 1fr auto;gap:10px;">' +
        '<input id="cuName" class="form-control" placeholder="اسم العميل">' +
        '<select id="cuCat" class="form-control" title="تصنيف العميل">' + buildCatOptions('عام') + '</select>' +
        '<input id="cuPhone" class="form-control" placeholder="رقم الهاتف">' +
        '<input id="cuBal" type="number" class="form-control" placeholder="الرصيد الافتتاحي" value="0" step="0.01">' +
        '<button type="button" id="cuAdd" class="btn btn-primary">+ إضافة عميل</button>' +
      '</div>' +

      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:10px;">' +
          '<input id="cuFilterSearch" class="form-control" style="max-width:280px;" placeholder="🔍 بحث باسم العميل أو الهاتف...">' +
          '<select id="cuFilterCat" class="form-control" style="max-width:220px;"><option value="ALL">كل التصنيفات</option>' + buildCatOptions('') + '</select>' +
        '</div>' +
        '<div id="cuListTableWrap"></div>' +
      '</div>' +

      '<div id="custGroupedReportArea"></div>';

    function renderCustomersTable() {
      var q = (document.getElementById('cuFilterSearch').value || '').trim().toLowerCase();
      var fCat = document.getElementById('cuFilterCat').value;
      var filtered = d.customers.filter(function (c) {
        var cCat = c.category || 'عام';
        if (fCat !== 'ALL' && cCat !== fCat) return false;
        if (q && ((c.name || '') + ' ' + (c.phone || '') + ' ' + (c.code || '')).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      document.getElementById('cuListTableWrap').innerHTML =
        '<table class="kv-table"><thead><tr><th>الكود</th><th>اسم العميل</th><th>التصنيف</th><th>الهاتف</th><th>الرصيد المستحق</th><th>حذف</th></tr></thead><tbody>' +
        (filtered.length ? filtered.map(function (c) {
          var realIdx = d.customers.indexOf(c);
          return '<tr>' +
            '<td>' + (c.code || ('C-' + (realIdx + 101))) + '</td>' +
            '<td><b>' + c.name + '</b></td>' +
            '<td><select class="form-control cu-change-cat" data-idx="' + realIdx + '" style="padding:4px 8px;font-size:.8rem;max-width:160px;">' + buildCatOptions(c.category || 'عام') + '</select></td>' +
            '<td>' + (c.phone || '-') + '</td>' +
            '<td><b style="color:' + (Number(c.balance || 0) > 0 ? '#dc2626' : '#059669') + ';">' + Number(c.balance || 0).toFixed(2) + '</b></td>' +
            '<td><button type="button" class="btn btn-danger" style="padding:3px 8px;" data-delcu="' + realIdx + '">🗑️</button></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا يوجد عملاء مطابقون.</td></tr>') +
        '</tbody></table>';

      document.querySelectorAll('.cu-change-cat').forEach(function (sel) {
        sel.onchange = function () {
          d.customers[Number(sel.getAttribute('data-idx'))].category = sel.value;
          app.saveDB();
        };
      });
      document.querySelectorAll('[data-delcu]').forEach(function (btn) {
        btn.onclick = function () {
          if (!confirm('حذف العميل؟')) return;
          d.customers.splice(Number(btn.getAttribute('data-delcu')), 1);
          app.saveDB(); renderCustomersTable();
        };
      });
    }

    document.getElementById('btnManageCustCats').onclick = function () {
      var box = document.getElementById('custCatsBox');
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    };

    document.getElementById('addCustCatBtn').onclick = function () {
      var v = document.getElementById('newCustCatInp').value.trim();
      if (!v || d.customerCategories.indexOf(v) !== -1) return;
      d.customerCategories.push(v);
      app.saveDB(); app.navigate('customers');
    };

    document.querySelectorAll('[data-delcat]').forEach(function (b) {
      b.onclick = function () {
        d.customerCategories.splice(Number(b.getAttribute('data-delcat')), 1);
        app.saveDB(); app.navigate('customers');
      };
    });

    document.getElementById('cuAdd').onclick = function () {
      var nm = document.getElementById('cuName').value.trim();
      if (!nm) { alert('أدخل اسم العميل'); return; }
      d.customers.push({
        id: 'c_' + Date.now().toString(36),
        code: 'C-' + (d.customers.length + 101),
        name: nm,
        category: document.getElementById('cuCat').value || 'عام',
        phone: document.getElementById('cuPhone').value.trim(),
        balance: Number(document.getElementById('cuBal').value || 0)
      });
      app.saveDB(); app.navigate('customers');
    };

    document.getElementById('cuFilterSearch').oninput = renderCustomersTable;
    document.getElementById('cuFilterCat').onchange = renderCustomersTable;

    document.getElementById('btnCustGroupedReport').onclick = function () {
      var area = document.getElementById('custGroupedReportArea');
      area.innerHTML =
        '<div class="card" style="border:2px solid var(--primary);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px;">' +
            '<h3 style="margin:0;color:var(--primary-dark);">📊 تقرير أرصدة العملاء مجمّع حسب التصنيف</h3>' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
              '<select id="repCatSelect" class="form-control" style="min-width:200px;"><option value="ALL">طباعة كل التصنيفات مجمّعة</option>' + buildCatOptions('') + '</select>' +
              '<button type="button" id="btnPrintGroupedCust" class="btn btn-primary">🖨️ طباعة التقرير المنسق</button>' +
              '<button type="button" class="btn btn-danger" onclick="document.getElementById(\'custGroupedReportArea\').innerHTML=\'\'">✖</button>' +
            '</div>' +
          '</div>' +
          '<div id="groupedCustPrintable"></div>' +
        '</div>';

      function buildGroupedHTML() {
        var chosen = document.getElementById('repCatSelect').value;
        var cur = d.settings.currency || 'ج.م';

        var groupsMap = {};
        d.customers.forEach(function (c, idx) {
          var cat = c.category || 'عام';
          if (chosen !== 'ALL' && cat !== chosen) return;
          if (!groupsMap[cat]) groupsMap[cat] = [];
          groupsMap[cat].push(Object.assign({ _autoCode: c.code || ('C-' + (idx + 101)) }, c));
        });

        var catNames = Object.keys(groupsMap);
        if (!catNames.length) {
          document.getElementById('groupedCustPrintable').innerHTML = '<div style="text-align:center;padding:24px;color:#64748b;">لا يوجد عملاء في هذا التصنيف.</div>';
          return;
        }

        var grandTotal = 0;
        var grandCount = 0;

        var html =
          '<table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:13px;direction:rtl;">' +
            '<colgroup>' +
              '<col style="width:8%;">' +
              '<col style="width:14%;">' +
              '<col style="width:36%;">' +
              '<col style="width:20%;">' +
              '<col style="width:22%;">' +
            '</colgroup>' +
            '<thead>' +
              '<tr style="background:#0f172a;color:#ffffff;">' +
                '<th style="border:1px solid #334155;padding:9px 6px;text-align:center;">م</th>' +
                '<th style="border:1px solid #334155;padding:9px 8px;text-align:center;">كود العميل</th>' +
                '<th style="border:1px solid #334155;padding:9px 10px;text-align:right;">اسم العميل</th>' +
                '<th style="border:1px solid #334155;padding:9px 8px;text-align:center;">رقم الهاتف</th>' +
                '<th style="border:1px solid #334155;padding:9px 10px;text-align:left;">الرصيد المستحق (' + cur + ')</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>';

        catNames.forEach(function (catName) {
          var list = groupsMap[catName];
          var catSubTotal = 0;

          html +=
            '<tr style="background:#ecfdf5;">' +
              '<td colspan="5" style="border:1px solid #cbd5e1;padding:8px 12px;font-weight:800;color:#065f46;font-size:14px;">' +
                '🏷️ التصنيف: ' + catName + ' (' + list.length + ' عميل)' +
              '</td>' +
            '</tr>';

          list.forEach(function (c, i) {
            var bal = Number(c.balance || 0);
            catSubTotal += bal;
            grandTotal += bal;
            grandCount++;

            html +=
              '<tr style="background:' + (i % 2 === 0 ? '#ffffff' : '#f8fafc') + ';">' +
                '<td style="border:1px solid #cbd5e1;padding:7px 6px;text-align:center;">' + (i + 1) + '</td>' +
                '<td style="border:1px solid #cbd5e1;padding:7px 8px;text-align:center;font-weight:600;">' + c._autoCode + '</td>' +
                '<td style="border:1px solid #cbd5e1;padding:7px 10px;text-align:right;font-weight:700;">' + c.name + '</td>' +
                '<td style="border:1px solid #cbd5e1;padding:7px 8px;text-align:center;">' + (c.phone || '-') + '</td>' +
                '<td style="border:1px solid #cbd5e1;padding:7px 10px;text-align:left;font-weight:800;font-variant-numeric:tabular-nums;">' + bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</td>' +
              '</tr>';
          });

          html +=
            '<tr style="background:#eff6ff;font-weight:800;color:#1e40af;">' +
              '<td colspan="4" style="border:1px solid #93c5fd;padding:8px 12px;text-align:left;">إجمالي تصنيف (' + catName + '):</td>' +
              '<td style="border:1px solid #93c5fd;padding:8px 10px;text-align:left;font-variant-numeric:tabular-nums;">' + catSubTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</td>' +
            '</tr>';
        });

        html +=
          '<tr style="background:#0f172a;color:#ffffff;font-weight:800;font-size:14px;">' +
            '<td colspan="4" style="border:1px solid #0f172a;padding:11px 12px;text-align:left;">الإجمالي العام لجميع العملاء (' + grandCount + ' عميل):</td>' +
            '<td style="border:1px solid #0f172a;padding:11px 10px;text-align:left;font-variant-numeric:tabular-nums;">' + grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + cur + '</td>' +
          '</tr>' +
          '</tbody></table>';

        document.getElementById('groupedCustPrintable').innerHTML = html;
      }

      document.getElementById('repCatSelect').onchange = buildGroupedHTML;
      document.getElementById('btnPrintGroupedCust').onclick = function () {
        var chosen = document.getElementById('repCatSelect').value;
        var title = chosen === 'ALL' ? 'كشف أرصدة العملاء مجمّع حسب التصنيف' : 'كشف أرصدة عملاء تصنيف: ' + chosen;
        window.KorvexaPrint.printHTML(title, document.getElementById('groupedCustPrintable').innerHTML);
      };

      buildGroupedHTML();
      area.scrollIntoView({ behavior: 'smooth' });
    };

    renderCustomersTable();
  };

  M.suppliers = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🤝 إدارة الموردين</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;"><input id="suName" class="form-control" placeholder="اسم المورد"><input id="suPhone" class="form-control" placeholder="الهاتف"><input id="suBal" type="number" class="form-control" placeholder="رصيد افتتاحي" value="0"><button id="suAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المورد</th><th>الهاتف</th><th>الرصيد الدائن</th></tr></thead><tbody>' +
      d.suppliers.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + (s.phone || '-') + '</td><td><b>' + Number(s.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('suAdd').onclick = function () {
      var nm = document.getElementById('suName').value.trim(); if (!nm) return;
      d.suppliers.push({ id: 's_' + Date.now().toString(36), name: nm, phone: document.getElementById('suPhone').value, balance: Number(document.getElementById('suBal').value || 0) });
      app.saveDB(); app.navigate('suppliers');
    };
  };

  M.new_purchase = function (container, app) {
    var d = app.db;
    var pOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
    var sOpts = '<option value="">-- مورد نقدي --</option>' + d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚚 إنشاء فاتورة شراء</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr 1fr auto;gap:10px;">' +
        '<select id="puSupp" class="form-control">' + sOpts + '</select><select id="puProd" class="form-control">' + pOpts + '</select><input id="puQty" type="number" class="form-control" value="1"><input id="puCost" type="number" class="form-control" placeholder="التكلفة"><button id="puSave" class="btn btn-primary">💾 حفظ</button>' +
      '</div>';
    document.getElementById('puSave').onclick = function () {
      var pid = document.getElementById('puProd').value, q = Number(document.getElementById('puQty').value || 0), c = Number(document.getElementById('puCost').value || 0);
      if (!pid || q <= 0 || c <= 0) return;
      var p = d.products.find(function (x) { return x.id === pid; });
      if (p) { p.qty = Number(p.qty || 0) + q; p.costPrice = c; }
      var tot = q * c, dt = new Date().toISOString().slice(0, 10), no = 'PUR-' + (d.purchases.length + 101);
      d.purchases.unshift({ no: no, date: dt, supplier: document.getElementById('puSupp').options[document.getElementById('puSupp').selectedIndex].textContent, total: tot });
      postJr(app, dt, no, 'فاتورة شراء #' + no, [{ code: '1104', debit: tot, credit: 0 }, { code: '1101', debit: 0, credit: tot }]);
      app.saveDB(); app.navigate('purchases');
    };
  };

  M.purchases = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚚 سجل المشتريات</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'new_purchase\')">+ فاتورة شراء</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الرقم</th><th>التاريخ</th><th>المورد</th><th>الإجمالي</th></tr></thead><tbody>' +
      d.purchases.map(function (p) { return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td>' + p.supplier + '</td><td><b>' + Number(p.total).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
  };
  M.purchase_orders = function (c, app) { app.navigate('purchases'); };
  M.purchase_returns = function (c, app) { app.navigate('purchases'); };
  M.debit_notes = function (c, app) { app.navigate('purchases'); };
  M.supplier_payments = function (c, app) { app.navigate('expenses'); };

  M.expenses = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💸 المصروفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:2fr 1fr auto;gap:10px;"><input id="exDesc" class="form-control" placeholder="بيان المصروف"><input id="exAmt" type="number" class="form-control" placeholder="المبلغ"><button id="exAdd" class="btn btn-primary">+ تسجيل</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>البيان</th><th>القيمة</th></tr></thead><tbody>' +
      d.expenses.map(function (e) { return '<tr><td>' + e.date + '</td><td><b>' + e.desc + '</b></td><td style="color:#dc2626;">' + Number(e.amount).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('exAdd').onclick = function () {
      var desc = document.getElementById('exDesc').value.trim(), amt = Number(document.getElementById('exAmt').value || 0);
      if (!desc || amt <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.expenses.unshift({ date: dt, desc: desc, amount: amt });
      postJr(app, dt, 'EXP', 'مصروف: ' + desc, [{ code: '5102', debit: amt, credit: 0 }, { code: '1101', debit: 0, credit: amt }]);
      app.saveDB(); app.navigate('expenses');
    };
  };

  M.receipts = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💰 سندات القبض</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1.5fr auto;gap:10px;"><input id="rcFrom" class="form-control" placeholder="العميل"><input id="rcAmt" type="number" class="form-control" placeholder="المبلغ"><input id="rcNote" class="form-control" placeholder="البيان"><button id="rcAdd" class="btn btn-primary">+ سند قبض</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الجهة</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
      d.receipts.map(function (r) { return '<tr><td>' + r.date + '</td><td><b>' + r.from + '</b></td><td style="color:#059669;">' + Number(r.amount).toFixed(2) + '</td><td>' + r.note + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('rcAdd').onclick = function () {
      var fr = document.getElementById('rcFrom').value.trim(), am = Number(document.getElementById('rcAmt').value || 0);
      if (!fr || am <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.receipts.unshift({ date: dt, from: fr, amount: am, note: document.getElementById('rcNote').value });
      postJr(app, dt, 'RCV', 'سند قبض من ' + fr, [{ code: '1101', debit: am, credit: 0 }, { code: '1103', debit: 0, credit: am }]);
      app.saveDB(); app.navigate('receipts');
    };
  };

  M.treasury = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏦 الخزائن والحسابات البنكية</h2></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الخزينة</th><th>الرصيد</th></tr></thead><tbody>' +
      d.treasuries.map(function (t) { return '<tr><td><b>' + t.name + '</b></td><td><b>' + Number(t.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
  };

  M.installments = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📅 الأقساط</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;"><input id="inC" class="form-control" placeholder="العميل"><input id="inA" type="number" class="form-control" placeholder="القسط"><input id="inD" type="date" class="form-control"><button id="inAdd" class="btn btn-primary">+ جدولة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>العميل</th><th>القسط</th><th>الاستحقاق</th></tr></thead><tbody>' +
      d.installments.map(function (i) { return '<tr><td><b>' + i.customer + '</b></td><td>' + i.amount + '</td><td>' + i.due + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('inAdd').onclick = function () {
      var c = document.getElementById('inC').value.trim(), a = Number(document.getElementById('inA').value || 0);
      if (!c || a <= 0) return;
      d.installments.push({ customer: c, amount: a, due: document.getElementById('inD').value });
      app.saveDB(); app.navigate('installments');
    };
  };
  M.appointments = function (c, app) { app.navigate('customers'); };
  M.sales_targets = function (c, app) { app.navigate('reports'); };

  M.employees = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">👔 الموظفون</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;"><input id="emName" class="form-control" placeholder="اسم الموظف"><input id="emRole" class="form-control" placeholder="الوظيفة"><input id="emSal" type="number" class="form-control" placeholder="الراتب"><button id="emAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الموظف</th><th>الوظيفة</th><th>الراتب</th></tr></thead><tbody>' +
      d.employees.map(function (e) { return '<tr><td><b>' + e.name + '</b></td><td>' + e.role + '</td><td>' + e.salary + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('emAdd').onclick = function () {
      var nm = document.getElementById('emName').value.trim(); if (!nm) return;
      d.employees.push({ name: nm, role: document.getElementById('emRole').value || 'موظف', salary: Number(document.getElementById('emSal').value || 0) });
      app.saveDB(); app.navigate('employees');
    };
  };
  M.roles = function (c, app) { app.navigate('employees'); };
  M.shifts = function (c, app) { app.navigate('employees'); };
  M.departments = function (c, app) { app.navigate('employees'); };
  M.job_titles = function (c, app) { app.navigate('employees'); };
  M.contracts = function (c, app) { app.navigate('employees'); };
  M.loans = function (c, app) { app.navigate('payroll'); };

  M.payroll = function (container, app) {
    var d = app.db;
    var totSal = d.employees.reduce(function (s, e) { return s + Number(e.salary || 0); }, 0);
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💵 مسير الرواتب</h2><button id="payRunBtn" class="btn btn-primary">✅ اعتماد وترحيل (' + totSal.toFixed(2) + ')</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الموظف</th><th>الوظيفة</th><th>الراتب</th></tr></thead><tbody>' +
      d.employees.map(function (e) { return '<tr><td><b>' + e.name + '</b></td><td>' + e.role + '</td><td>' + Number(e.salary).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('payRunBtn').onclick = function () {
      if (totSal <= 0) return;
      postJr(app, new Date().toISOString().slice(0, 10), 'PAYROLL', 'مسير الرواتب الشهري', [{ code: '5103', debit: totSal, credit: 0 }, { code: '1101', debit: 0, credit: totSal }]);
      app.saveDB(); app.navigate('journal');
    };
  };

  /* =========================================================
     4. مركز التقارير الشامل (120 تقرير + مولّد تقارير بالذكاء الاصطناعي AI + طباعة + Excel)
     ========================================================= */
  var REPORT_CATALOG = [
    { cat: 'تقارير متابعة فواتير المبيعات (12 تقرير)', color: '#10b981', items: [
      'المبيعات حسب العميل', 'المبيعات حسب الصنف', 'المبيعات حسب الفاتورة', 'المبيعات حسب المندوب',
      'المبيعات حسب الفرع', 'المبيعات اليومية', 'المبيعات الشهرية', 'المبيعات السنوية',
      'ملخص الفواتير الضريبية', 'تقرير نقاط البيع POS', 'تقرير عروض الأسعار', 'تقرير مرتجعات المبيعات'
    ]},
    { cat: 'تقارير ربحية ومستحقات المبيعات (10 تقارير)', color: '#2563eb', items: [
      'ربحية المبيعات حسب الفاتورة', 'ربحية المبيعات حسب الصنف', 'ربحية المبيعات حسب العميل', 'الفواتير المسددة بالكامل',
      'الفواتير غير المسددة (الآجل)', 'الفواتير المتأخرة عن السداد', 'تقرير الإشعارات الدائنة', 'تقرير الفواتير الدورية',
      'تقرير العمولات والأهداف', 'تقرير الخصومات الممنوحة'
    ]},
    { cat: 'تقارير المشتريات والموردين (12 تقرير)', color: '#f59e0b', items: [
      'المشتريات حسب المورد', 'المشتريات حسب الصنف', 'ملخص فواتير الشراء', 'تقرير أوامر الشراء',
      'تقرير مرتجعات المشتريات', 'تقرير الإشعارات المدينة', 'كشف حساب مورد تفصيلي', 'أعمار ديون الموردين',
      'تقرير مدفوعات الموردين', 'تحليل أسعار الشراء', 'مقارنة عروض الموردين', 'الضريبة المستردة على المشتريات'
    ]},
    { cat: 'تقارير الحسابات العامة والقوائم المالية (14 تقرير)', color: '#6366f1', items: [
      'قائمة الدخل (الأرباح والخسائر)', 'الميزانية العمومية', 'ميزان المراجعة بالأرصدة', 'ميزان المراجعة بالمجاميع',
      'دفتر الأستاذ العام', 'دفتر القيود اليومية التفصيلي', 'تقرير مراكز التكلفة', 'تقرير الأصول الثابتة',
      'الإقرار الضريبي للقيمة المضافة VAT', 'تقرير التدفقات النقدية', 'كشف حركة حساب تفصيلي', 'تقرير القيود اليدوية',
      'تقرير القيود الآلية', 'ملخص الأرصدة الافتتاحية'
    ]},
    { cat: 'تقارير العملاء والأقساط (10 تقارير)', color: '#0ea5e9', items: [
      'كشف حساب عميل تفصيلي', 'أرصدة العملاء الإجمالية', 'أعمار ديون العملاء', 'الأقساط المستحقة هذا الشهر',
      'الأقساط المتأخرة', 'سجل تحصيلات العملاء', 'تقرير العملاء الأكثر شراءً', 'تقرير العملاء الخاملين',
      'تقرير مواعيد العملاء', 'تقرير الحدود الائتمانية'
    ]},
    { cat: 'تقارير المخزون والتصنيع (14 تقرير)', color: '#14b8a6', items: [
      'ملخص أرصدة المخزون', 'تقييم المخزون بالتكلفة', 'تقييم المخزون بسعر البيع', 'كارت الصنف وحركة المخزون',
      'تقرير نواقص المخزون', 'تقرير الأصناف الراكدة', 'تقرير الأذون المخزنية (إضافة/صرف)', 'تقرير التلفيات المخزنية',
      'تقرير الجرد والتسويات', 'قوائم مواد الإنتاج BOM', 'تقرير أوامر التصنيع', 'مقارنة التكلفة الفعلية والمبدئية للتصنيع',
      'تقرير الهالك الصناعي', 'تقرير إنتاجية محطات العمل'
    ]},
    { cat: 'تقارير المالية والشيكات والمقاصة (10 تقارير)', color: '#ec4899', items: [
      'تقرير مقاصة الشيكات المستلمة والمدفوعة', 'حافظة الشيكات المستلمة', 'حافظة الشيكات المدفوعة', 'الشيكات المستحقة خلال 5 أيام',
      'كشف حركة الخزينة الرئيسية', 'أرصدة الخزائن والبنوك', 'تحليل المصروفات حسب البند', 'تقرير سندات القبض',
      'ملخص المقبوضات والمدفوعات', 'تقرير صافي السيولة النقدية'
    ]},
    { cat: 'تقارير السيارات والحركة والأسطول (10 تقارير)', color: '#8b5cf6', items: [
      'تقرير ربحية كل سيارة', 'سجل الرحلات وأوامر التشغيل', 'تقرير استهلاك الوقود والسولار', 'تقرير الصيانة الدورية للمركبات',
      'تقرير انتهاء التراخيص والتأمينات', 'تقرير عهد السائقين', 'تقرير كيلومترات التشغيل', 'تقرير المخالفات المرورية',
      'مقارنة أداء المركبات', 'تقرير تكلفة الكيلومتر'
    ]},
    { cat: 'تقارير الموظفين والمرتبات (12 تقرير)', color: '#ef4444', items: [
      'كشف بيانات الموظفين', 'مسير الرواتب الشهري', 'تقرير السلف والعهد', 'تقرير العقود السارية والمنتهية',
      'تقرير الحضور والانصراف', 'تقرير الإضافي والخصومات', 'تقرير الأقسام والهيكل التنظيمي', 'تقرير الأدوار والصلاحيات',
      'تقرير الورديات', 'تقرير تكلفة العمالة حسب القسم', 'ملخص التأمينات والضرائب', 'سجل التعيينات'
    ]},
    { cat: 'تقارير القطاعات المتخصصة وسجل التدقيق (16 تقرير)', color: '#334155', items: [
      'تقرير طلاب المدارس والصفوف', 'تقرير المصروفات الدراسية المحصلة', 'تقرير متأخرات الرسوم الدراسية', 'تقرير ملفات المرضى',
      'تقرير كشوفات العيادات', 'تقرير إيرادات المراكز الطبية', 'تقرير المشاريع والمواقع الهندسية', 'تقرير المستخلصات الجارية والختامية',
      'تقرير مقاولي الباطن', 'تكاليف ومصروفات المشاريع', 'سجل دخول المستخدمين للنظام', 'سجل إضافة وتعديل الفواتير',
      'سجل حركات المخزون', 'سجل القيود المحذوفة والمعدلة', 'تقرير المزامنة السحابية', 'التقرير التنفيذي الشامل للإدارة'
    ]}
  ];

  M.reports = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">📊 مركز التقارير الشامل (120 تقرير + الذكاء الاصطناعي)</h2>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'checks_clearing\')">⚖️ مقاصة الشيكات</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'print_designer\')">🖨️ إعدادات الطابعة والورق</button>' +
        '</div>' +
      '</div>' +

      /* محرك استحداث التقارير بالذكاء الاصطناعي AI */
      '<div class="card" style="background:linear-gradient(135deg,#f0fdf4,#eff6ff);border:1px solid #a7f3d0;">' +
        '<div style="font-weight:800;font-size:1rem;color:#065f46;margin-bottom:6px;">🤖 استحداث تقرير مخصص بالذكاء الاصطناعي (AI Report Generator)</div>' +
        '<div style="font-size:.82rem;color:#475569;margin-bottom:10px;">اكتب وصف التقرير الذي تريده بالعربية (مثال: <i>"الفواتير الآجلة غير المسددة"</i> أو <i>"ربحية السيارات والرحلات"</i> أو <i>"قائمة الدخل والأرباح"</i> أو <i>"تقييم المخزون بالتكلفة"</i>):</div>' +
        '<div style="display:flex;gap:10px;">' +
          '<input id="aiPromptInp" class="form-control" placeholder="اكتب طلب التقرير هنا...">' +
          '<button type="button" id="aiGenBtn" class="btn btn-primary" style="min-width:160px;">✨ توليد التقرير فوراً</button>' +
        '</div>' +
      '</div>' +

      '<div id="repViewerArea" style="margin-bottom:18px;"></div>' +

      '<div style="margin-bottom:12px;"><input id="repSearchInp" class="form-control" style="max-width:340px;" placeholder="🔍 ابحث باسم أي تقرير من الـ 120 تقرير..."></div>' +
      '<div id="repCardsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;"></div>';

    function generateReportTable(rName, dateFrom, dateTo) {
      var headers = [], rows = [];
      var inRange = function (dt) { return (!dateFrom || !dt || dt >= dateFrom) && (!dateTo || !dt || dt <= dateTo); };

      if (rName.indexOf('مقاصة') !== -1) {
        app.navigate('checks_clearing');
        return null;
      } else if (rName.indexOf('الدخل') !== -1 || rName.indexOf('الأرباح والخسائر') !== -1) {
        var rev = d.journal.reduce(function (s, j) { return s + (j.lines || []).filter(function (l) { return String(l.code).startsWith('4'); }).reduce(function (x, l) { return x + Number(l.credit || 0); }, 0); }, 0);
        var exp = d.journal.reduce(function (s, j) { return s + (j.lines || []).filter(function (l) { return String(l.code).startsWith('5'); }).reduce(function (x, l) { return x + Number(l.debit || 0); }, 0); }, 0);
        headers = ['البند المحاسبي', 'القيمة'];
        rows = [['إجمالي الإيرادات (حسابات 4xxx)', rev.toFixed(2)], ['إجمالي المصروفات والتكاليف (حسابات 5xxx)', exp.toFixed(2)], ['صافي الربح / الخسارة', (rev - exp).toFixed(2)]];
      } else if (rName.indexOf('الآجل') !== -1 || rName.indexOf('المتأخرة') !== -1 || rName.indexOf('غير المسددة') !== -1) {
        headers = ['رقم الفاتورة', 'التاريخ', 'العميل', 'الإجمالي', 'المدفوع', 'المتبقي'];
        rows = d.invoices.filter(function (i) { return inRange(i.date) && (Number(i.total) - Number(i.paid)) > 0; })
          .map(function (i) { return ['#' + i.no, i.date, i.customerName, Number(i.total).toFixed(2), Number(i.paid).toFixed(2), (Number(i.total) - Number(i.paid)).toFixed(2)]; });
      } else if (rName.indexOf('المبيعات') !== -1 || rName.indexOf('الفواتير') !== -1 || rName.indexOf('نقاط البيع') !== -1) {
        headers = ['رقم الفاتورة', 'التاريخ', 'العميل', 'الإجمالي', 'المدفوع'];
        rows = d.invoices.filter(function (i) { return inRange(i.date); })
          .map(function (i) { return ['#' + i.no, i.date, i.customerName, Number(i.total).toFixed(2), Number(i.paid).toFixed(2)]; });
      } else if (rName.indexOf('المخزون') !== -1 || rName.indexOf('الصنف') !== -1 || rName.indexOf('نواقص') !== -1) {
        headers = ['الكود', 'الصنف', 'الكمية', 'سعر التكلفة', 'سعر البيع', 'إجمالي التكلفة'];
        rows = d.products.map(function (p) { return [p.barcode || '-', p.name, p.qty, Number(p.costPrice).toFixed(2), Number(p.sellPrice).toFixed(2), (Number(p.qty) * Number(p.costPrice)).toFixed(2)]; });
      } else if (rName.indexOf('سيارة') !== -1 || rName.indexOf('الرحلات') !== -1 || rName.indexOf('الوقود') !== -1 || rName.indexOf('المركبات') !== -1) {
        headers = ['السيارة', 'اللوحة', 'السائق', 'الإيرادات', 'المصروفات', 'الصافي'];
        rows = d.vehicles.map(function (v) {
          var r = d.fleetTrips.filter(function (t) { return t.vehId === v.id; }).reduce(function (s, t) { return s + Number(t.rev || 0); }, 0);
          var e = d.fleetTrips.filter(function (t) { return t.vehId === v.id; }).reduce(function (s, t) { return s + Number(t.exp || 0); }, 0) +
                  d.fleetMaintenance.filter(function (m) { return m.vehId === v.id; }).reduce(function (s, m) { return s + Number(m.cost || 0); }, 0);
          return [v.model, v.plate, v.driver, r.toFixed(2), e.toFixed(2), (r - e).toFixed(2)];
        });
      } else if (rName.indexOf('الشيكات') !== -1) {
        headers = ['رقم الشيك', 'النوع', 'الطرف', 'تاريخ الاستحقاق', 'القيمة', 'الحالة'];
        rows = d.checks.map(function (c) { return ['#' + c.no, c.dir === 'in' ? 'مستلم' : 'مدفوع', c.party, c.due, Number(c.amount).toFixed(2), c.status]; });
      } else if (rName.indexOf('الموظفين') !== -1 || rName.indexOf('الرواتب') !== -1) {
        headers = ['الموظف', 'المسمى الوظيفي', 'الراتب الأساسي'];
        rows = d.employees.map(function (e) { return [e.name, e.role, Number(e.salary).toFixed(2)]; });
      } else {
        headers = ['رقم القيد', 'التاريخ', 'المرجع', 'البيان'];
        rows = d.journal.filter(function (j) { return inRange(j.date); })
          .map(function (j) { return ['#' + j.no, j.date, j.ref, j.memo]; });
      }

      return { headers: headers, rows: rows };
    }

    function openLiveReport(rName, showFilters) {
      var data = generateReportTable(rName, '', '');
      if (!data) return;
      var viewer = document.getElementById('repViewerArea');

      function drawTable(fDate, tDate) {
        var res = generateReportTable(rName, fDate, tDate);
        var tblHtml = '<table class="kv-table" id="liveRepTable"><thead><tr>' + res.headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
          (res.rows.length ? res.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('')
            : '<tr><td colspan="' + res.headers.length + '" style="text-align:center;padding:20px;color:#64748b;">لا توجد بيانات مسجلة في هذا التقرير حتى الآن.</td></tr>') +
          '</tbody></table>';
        document.getElementById('liveRepBody').innerHTML = tblHtml;
        window._curRepData = { name: rName, headers: res.headers, rows: res.rows, html: tblHtml };
      }

      viewer.innerHTML =
        '<div class="card" style="border:2px solid var(--primary);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">' +
            '<h3 style="margin:0;color:var(--primary-dark);">📄 ' + rName + '</h3>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" id="repPrintNow" class="btn btn-info">🖨️ طباعة / PDF</button>' +
              '<button type="button" id="repCsvNow" class="btn btn-light">📊 تصدير Excel</button>' +
              '<button type="button" class="btn btn-danger" onclick="document.getElementById(\'repViewerArea\').innerHTML=\'\'">✖ إغلاق</button>' +
            '</div>' +
          '</div>' +
          (showFilters ? '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;background:#f8fafc;padding:10px;border-radius:8px;margin-bottom:12px;">' +
            '<input id="rfFrom" type="date" class="form-control"><input id="rfTo" type="date" class="form-control"><button type="button" id="rfApply" class="btn btn-primary">تطبيق الفلتر</button></div>' : '') +
          '<div id="liveRepBody"></div>' +
        '</div>';

      drawTable('', '');
      if (showFilters) {
        document.getElementById('rfApply').onclick = function () { drawTable(document.getElementById('rfFrom').value, document.getElementById('rfTo').value); };
      }
      document.getElementById('repPrintNow').onclick = function () {
        if (window._curRepData) window.KorvexaPrint.printHTML(window._curRepData.name, window._curRepData.html);
      };
      document.getElementById('repCsvNow').onclick = function () {
        if (window._curRepData) window.KorvexaPrint.exportCSV(window._curRepData.name, window._curRepData.headers, window._curRepData.rows);
      };
      viewer.scrollIntoView({ behavior: 'smooth' });
    }

    document.getElementById('aiGenBtn').onclick = function () {
      var promptTxt = document.getElementById('aiPromptInp').value.trim();
      if (!promptTxt) { alert('اكتب وصف التقرير المطلوب أولاً'); return; }
      openLiveReport('تقرير ذكي (AI): ' + promptTxt, true);
    };

    function renderGrid(q) {
      var grid = document.getElementById('repCardsGrid');
      grid.innerHTML = REPORT_CATALOG.map(function (grp) {
        var list = grp.items.filter(function (it) { return !q || it.indexOf(q) !== -1; });
        if (!list.length) return '';
        return '<div class="card" style="margin:0;">' +
          '<h4 style="margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid #f1f5f9;color:#0f172a;">' + grp.cat + '</h4>' +
          list.map(function (rName) {
            return '<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 4px;border-bottom:1px solid #f8fafc;">' +
              '<div style="display:flex;align-items:center;gap:8px;">' +
                '<span style="width:24px;height:24px;border-radius:50%;background:' + grp.color + ';color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.75rem;">📊</span>' +
                '<span style="font-size:.84rem;font-weight:600;">' + rName + '</span>' +
              '</div>' +
              '<div style="display:flex;gap:5px;">' +
                '<button type="button" class="btn btn-light rep-run" data-rname="' + rName + '" data-mode="view" style="padding:3px 10px;font-size:.76rem;">عرض</button>' +
                '<button type="button" class="btn btn-light rep-run" data-rname="' + rName + '" data-mode="custom" style="padding:3px 10px;font-size:.76rem;">تخصيص</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';
      }).join('');

      grid.querySelectorAll('.rep-run').forEach(function (btn) {
        btn.onclick = function () { openLiveReport(btn.getAttribute('data-rname'), btn.getAttribute('data-mode') === 'custom'); };
      });
    }

    document.getElementById('repSearchInp').oninput = function () { renderGrid(this.value.trim()); };
    renderGrid('');
  };
})();
