/* korvexa-vouchers-pro.js v2.0 — سندات الصرف والمصروفات + سندات القبض (إصلاح الخزينة 1101 + تفعيل كافة الأزرار + فتح التفاصيل بالنقر على السطر) */
(function () {
  'use strict';

  function renderExpensesVoucherProScreen(container, appRef) {
    var d = appRef.db;
    d.expenses = d.expenses || [];
    d.treasuries = d.treasuries || [{ code: '1101', name: 'الخزينة الرئيسية' }];
    d.treasuries.forEach(function (t, i) { if (!t.code) t.code = '1101' + (i > 0 ? '-' + i : ''); });

    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);
    var nextExpNo = 'EXP-' + (d.expenses.length + 101);

    var trOpts = d.treasuries.map(function (t) {
      return '<option value="' + t.code + '">' + t.name + ' (' + t.code + ')</option>';
    }).join('');

    var suppOpts = '<option value="">-- اختر المورد / المستفيد (اختياري) --</option>' +
      (d.suppliers || []).map(function (s) {
        return '<option value="' + s.name + '">' + s.name + '</option>';
      }).join('');

    container.innerHTML =
      '<div class="page-header">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="btnExpSavePost" class="btn btn-primary">💾 حفظ واعتماد</button>' +
          '<button type="button" id="btnExpSaveDraft" class="btn btn-light">📝 حفظ كمسودة</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'dashboard\')">✖ إلغاء</button>' +
        '</div>' +
        '<div><h2 class="page-title" style="margin:0;">💸 سندات الصرف والمصروفات</h2></div>' +
      '</div>' +

      '<div class="card" style="padding:20px;margin-bottom:16px;">' +
        '<h4 style="margin:0 0 14px;color:#0F172A;border-bottom:1px solid #E2E8F0;padding-bottom:8px;">➕ إضافة سند صرف / مصروف جديد</h4>' +
        '<div style="display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:12px;margin-bottom:12px;">' +
          '<div><label style="font-size:.76rem;font-weight:800;">المبلغ *</label><input id="expAmtInp" type="number" class="form-control" placeholder="0.00" step="0.01" style="font-weight:900;font-size:1.05rem;"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;">التصنيف (البند الرئيسي) *</label><select id="expCatSel" class="form-control"><option value="5102">مصروفات تشغيلية وإدارية (5102)</option><option value="5103">إيجارات ومرافق وكهرباء (5103)</option><option value="5104">نقل وشحن وتسويق (5104)</option><option value="2101">سداد مستحقات مورد (2101)</option></select></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;">رقم السند *</label><input id="expNoInp" class="form-control" value="' + nextExpNo + '" style="font-weight:800;"></div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:12px;margin-bottom:12px;">' +
          '<div><label style="font-size:.76rem;font-weight:800;">الخزينة / الحساب البنكي *</label><select id="expTrSel" class="form-control">' + trOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;">الوصف / البيان التفصيلي *</label><input id="expMemoInp" class="form-control" placeholder="اكتب سبب الصرف / المصروف بالتفصيل..."></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;">التاريخ *</label><input id="expDateInp" type="date" class="form-control" value="' + today + '"></div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1.5fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.76rem;font-weight:800;">المورد / الجهة المستفيدة</label><select id="expSuppSel" class="form-control">' + suppOpts + '</select></div>' +
          '<button type="button" id="btnExpQuickNewSupp" class="btn btn-light">+ مورد جديد</button>' +
        '</div>' +
      '</div>' +

      /* جدول سجل سندات الصرف والمصروفات (كل سطر يفتح التفاصيل بالنقر عليه) */
      '<div class="card">' +
        '<h4 style="margin:0 0 12px;">📋 سجل سندات الصرف والمصروفات (' + d.expenses.length + ')</h4>' +
        '<table class="kv-table"><thead><tr><th>رقم السند</th><th>التاريخ</th><th>البيان / المستفيد</th><th>الخزينة / البنك</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>' +
          (d.expenses.length ? d.expenses.map(function (ex, idx) {
            return '<tr class="exp-row-clickable" data-idx="' + idx + '" style="cursor:pointer;">' +
              '<td><b style="color:#1D4ED8;">' + (ex.no || ('EXP-' + (idx + 101))) + '</b></td>' +
              '<td>' + ex.date + '</td>' +
              '<td><b>' + (ex.note || ex.category || '-') + '</b></td>' +
              '<td>' + (ex.treasuryName || 'الخزينة الرئيسية') + '</td>' +
              '<td style="color:#DC2626;"><b>' + Number(ex.amount || 0).toFixed(2) + ' ' + cur + '</b></td>' +
              '<td><span class="badge ' + (ex.status === 'مسودة' ? 'badge-amber' : 'badge-green') + '">' + (ex.status || 'معتمد') + '</span></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد سندات صرف مسجلة بعد.</td></tr>') +
        '</tbody></table>' +
      '</div>';

    document.getElementById('btnExpQuickNewSupp').onclick = function () {
      var sName = prompt('أدخل اسم المورد أو الجهة المستفيدة الجديدة:');
      if (!sName || !sName.trim()) return;
      d.suppliers.push({ id: 's_' + Date.now().toString(36), code: 'S-' + (d.suppliers.length + 101), name: sName.trim(), balance: 0 });
      appRef.saveDB();
      appRef.navigate('expenses');
    };

    function saveExpenseVoucher(isDraft) {
      var amt = Number(document.getElementById('expAmtInp').value || 0);
      var memo = document.getElementById('expMemoInp').value.trim();
      if (amt <= 0) { alert('يرجى إدخال مبلغ سند الصرف'); return; }

      var no = document.getElementById('expNoInp').value.trim() || nextExpNo;
      var dt = document.getElementById('expDateInp').value || today;
      var trSel = document.getElementById('expTrSel');
      var trCode = trSel.value || '1101';
      var trName = trSel.options[trSel.selectedIndex].textContent;
      var catCode = document.getElementById('expCatSel').value || '5102';
      var suppName = document.getElementById('expSuppSel').value;
      var fullMemo = [memo || 'سند صرف', suppName].filter(Boolean).join(' — ');

      d.expenses.unshift({
        id: 'exp_' + Date.now().toString(36),
        no: no,
        date: dt,
        amount: amt,
        category: catCode,
        treasuryCode: trCode,
        treasuryName: trName,
        supplier: suppName,
        note: fullMemo,
        status: isDraft ? 'مسودة' : 'معتمد'
      });

      if (!isDraft) {
        var jNo = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
        d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
        d.journal.unshift({
          id: 'jr_' + Date.now().toString(36),
          no: jNo,
          date: dt,
          ref: no,
          memo: 'سند صرف #' + no + ': ' + fullMemo,
          lines: [
            { code: catCode, debit: amt, credit: 0, memo: fullMemo },
            { code: trCode, debit: 0, credit: amt, memo: 'صرف من ' + trName }
          ]
        });
      }

      appRef.saveDB();
      appRef.toast(isDraft ? '📝 تم حفظ السند كمسودة' : '✅ تم حفظ واعتماد سند الصرف #' + no + ' وترحيل قيده');
      appRef.navigate('expenses');
    }

    document.getElementById('btnExpSavePost').onclick = function () { saveExpenseVoucher(false); };
    document.getElementById('btnExpSaveDraft').onclick = function () { saveExpenseVoucher(true); };

    // فتح تفاصيل سند الصرف عند الضغط على السطر
    container.querySelectorAll('.exp-row-clickable').forEach(function (tr) {
      tr.onclick = function () {
        var ex = d.expenses[Number(tr.getAttribute('data-idx'))];
        if (!ex) return;
        if (window.KorvexaPrint) {
          window.KorvexaPrint.printHTML(
            'تفاصيل سند صرف #' + (ex.no || ''),
            '<table><tbody>' +
              '<tr><th>رقم السند</th><td>' + (ex.no || '-') + '</td></tr>' +
              '<tr><th>التاريخ</th><td>' + ex.date + '</td></tr>' +
              '<tr><th>المبلغ المنصرف</th><td><b>' + Number(ex.amount).toFixed(2) + ' ' + cur + '</b></td></tr>' +
              '<tr><th>الخزينة / البنك</th><td>' + (ex.treasuryName || 'الخزينة الرئيسية') + '</td></tr>' +
              '<tr><th>البيان التفصيلي</th><td>' + (ex.note || '-') + '</td></tr>' +
              '<tr><th>الحالة</th><td>' + (ex.status || 'معتمد') + '</td></tr>' +
            '</tbody></table>'
          );
        }
      };
    });
  }

  function initVouchersProV2() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initVouchersProV2, 200); return; }
    app.modules.expenses = renderExpensesVoucherProScreen;
    if (app.db && localStorage.getItem('kv_last_route') === 'expenses') {
      app.navigate('expenses');
    }
  }

  initVouchersProV2();
})();
