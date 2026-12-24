/* korvexa-vouchers-pro.js v1.0 — شاشة سندات الصرف والمصروفات وسندات القبض بتصميم احترافي متكامل (خزائن متعددة + مرفقات + مراكز تكلفة + تكرار + ضريبة) */
(function () {
  'use strict';

  function postVoucherJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      lines: lines || []
    });
  }

  function renderUnifiedVoucherModule(container, appRef, mode) {
    // mode: 'expense' (سند صرف / مصروف) | 'receipt' (سند قبض)
    var isExp = (mode === 'expense');
    var d = appRef.db;
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);

    d.expenses = d.expenses || [];
    d.receipts = d.receipts || [];
    d.voucherDrafts = d.voucherDrafts || [];

    var nextNo = isExp
      ? ('EXP-' + (d.expenses.length + 101))
      : ('RCV-' + (d.receipts.length + 101));

    var trOpts = (d.treasuries || [{ id: 'tr_cash_main', code: '1101', name: 'الخزينة الرئيسية' }]).map(function (t) {
      return '<option value="' + t.code + '">' + t.name + ' (' + t.code + ')</option>';
    }).join('');

    var catOpts = isExp
      ? '<option value="5102">مصروفات تشغيلية وإدارية (5102)</option>' +
        '<option value="5103">رواتب وأجور وبدلات (5103)</option>' +
        '<option value="51041">وقود وسولار سيارات (51041)</option>' +
        '<option value="51043">صيانة وإصلاحات (51043)</option>' +
        '<option value="51052">خامات ومستلزمات مواقع (51052)</option>' +
        '<option value="2101">سداد مستحقات موردين (2101)</option>'
      : '<option value="1103">تحصيل من عميل (مديونية آجلة 1103)</option>' +
        '<option value="4101">إيرادات مبيعات وخدمات (4101)</option>' +
        '<option value="4102">إيرادات تشغيلية أخرى (4102)</option>' +
        '<option value="3101">إيداع رأس مال / تمويل (3101)</option>';

    var entityOpts = isExp
      ? '<option value="">-- اختر المورد / المستفيد (اختياري) --</option>' +
        (d.suppliers || []).map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('')
      : '<option value="">-- اختر العميل / الدافع (اختياري) --</option>' +
        (d.customers || []).map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('');

    var subAccOpts = (d.accounts || []).map(function (a) {
      return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>';
    }).join('');

    var ccOpts = '<option value="">-- بدون مركز تكلفة --</option>' +
      (d.costCenters || []).map(function (c) {
        return '<option value="' + c.code + '">' + c.code + ' — ' + c.name + '</option>';
      }).join('');

    var pageTitle = isExp ? '💸 سندات الصرف والمصروفات' : '💰 سندات القبض والتحصيلات';
    var addTitle = isExp ? 'إضافة سند صرف / مصروف جديد' : 'إضافة سند قبض نقدي / بنكي جديد';
    var recordsList = isExp ? d.expenses : d.receipts;

    container.innerHTML =
      /* 1. شريط الإجراءات العلوي */
      '<div class="page-header" style="background:#fff;padding:12px 18px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<button type="button" id="vchSaveBtn" class="btn btn-primary" style="padding:8px 22px;">💾 حفظ واعتماد</button>' +
          '<button type="button" id="vchResetBtn" class="btn btn-light">✖ إلغاء</button>' +
          '<button type="button" id="vchDraftBtn" class="btn btn-info">📝 حفظ كمسودة</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<span style="font-weight:900;font-size:1.05rem;color:#0f172a;">' + pageTitle + '</span>' +
        '</div>' +
      '</div>' +

      /* 2. بطاقة نموذج السند المقسمة (يمين + يسار مطابقة للتصميم الاحترافي) */
      '<div class="card" style="padding:22px;margin-bottom:18px;">' +
        '<h4 style="margin:0 0 16px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:10px;">' + addTitle + '</h4>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;">' +
          /* العمود الأيمن: المبلغ، الخزينة، الوصف، المورد/العميل */
          '<div>' +
            '<div style="margin-bottom:12px;">' +
              '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">المبلغ *</label>' +
              '<div style="display:flex;gap:6px;">' +
                '<input id="vchAmtInp" type="number" class="form-control" placeholder="0.00" step="0.01" style="font-size:1.15rem;font-weight:900;text-align:left;color:#0f172a;">' +
                '<span style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:8px 14px;font-weight:800;display:flex;align-items:center;">' + cur + '</span>' +
              '</div>' +
            '</div>' +

            '<div style="margin-bottom:12px;">' +
              '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الخزينة / الحساب البنكي *</label>' +
              '<select id="vchTreasurySel" class="form-control">' + trOpts + '</select>' +
            '</div>' +

            '<div style="margin-bottom:12px;">' +
              '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الوصف / البيان التفصيلي *</label>' +
              '<textarea id="vchDescInp" class="form-control" rows="3" placeholder="اكتب سبب ' + (isExp ? 'الصرف / المصروف' : 'القبض / التحصيل') + ' بالتفصيل..."></textarea>' +
            '</div>' +

            '<div>' +
              '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">' + (isExp ? 'المورد / الجهة المستفيدة' : 'العميل / الجهة الدافعة') + '</label>' +
              '<div style="display:flex;gap:8px;">' +
                '<select id="vchEntitySel" class="form-control" style="flex:1;">' + entityOpts + '</select>' +
                '<button type="button" id="vchQuickEntityBtn" class="btn btn-light" style="white-space:nowrap;">+ جديد</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* العمود الأيسر: التصنيف، رقم السند، التاريخ، المرفقات، الحساب الفرعي، مركز التكلفة */
          '<div>' +
            '<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:10px;margin-bottom:12px;">' +
              '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">التصنيف (البند الرئيسي) *</label><select id="vchCatSel" class="form-control">' + catOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">رقم السند *</label><input id="vchNoInp" class="form-control" value="' + nextNo + '" style="font-weight:800;"></div>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:10px;align-items:center;margin-bottom:12px;">' +
              '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">التاريخ *</label><input id="vchDateInp" type="date" class="form-control" value="' + today + '"></div>' +
              '<div style="padding-top:20px;"><label style="display:inline-flex;align-items:center;gap:7px;font-size:.82rem;font-weight:700;cursor:pointer;"><input type="checkbox" id="vchRecurringChk"> متكرر دورياً</label></div>' +
            '</div>' +

            '<div style="margin-bottom:12px;">' +
              '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">المرفقات (صورة الإيصال / الفاتورة)</label>' +
              '<label style="display:flex;align-items:center;justify-content:center;gap:8px;border:1.5px dashed #cbd5e1;border-radius:10px;padding:12px;background:#f8fafc;cursor:pointer;font-size:.82rem;color:#475569;">' +
                '<input type="file" id="vchFileInp" style="display:none;" accept="image/*,.pdf">' +
                '<span id="vchFileLabel">📎 اضغط لرفع مرفق أو صورة الإيصال من جهازك</span>' +
              '</label>' +
            '</div>' +

            '<div style="margin-bottom:10px;">' +
              '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الحساب الفرعي بالشجرة</label>' +
              '<select id="vchSubAccSel" class="form-control">' + subAccOpts + '</select>' +
            '</div>' +

            '<div>' +
              '<label style="display:inline-flex;align-items:center;gap:7px;font-size:.82rem;font-weight:700;cursor:pointer;margin-bottom:6px;"><input type="checkbox" id="vchUseCcChk"> تعيين مركز تكلفة</label>' +
              '<select id="vchCcSel" class="form-control" style="display:none;">' + ccOpts + '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* قسم خيارات أخرى القابل للطي (الضريبة + البائع/المندوب) */
        '<div style="margin-top:16px;border-top:1px solid #e2e8f0;padding-top:12px;">' +
          '<button type="button" id="vchMoreToggle" class="btn btn-light" style="font-size:.8rem;padding:4px 12px;">⚙️ خيارات أخرى (الضريبة والمندوب) ▾</button>' +
          '<div id="vchMoreBox" style="display:none;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:10px;background:#f8fafc;padding:12px;border-radius:8px;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">نسبة الضريبة % (اختياري)</label><input id="vchTaxPct" type="number" class="form-control" value="0" step="0.5"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">قيمة الضريبة</label><input id="vchTaxVal" type="number" class="form-control" value="0" readonly style="background:#fff;"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الموظف / البائع المسؤول</label><input id="vchSalesRep" class="form-control" placeholder="اسم الموظف"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 3. جدول السندات المسجلة */
      '<div class="card">' +
        '<h4 style="margin:0 0 12px;">📋 سجل ' + pageTitle + ' (' + recordsList.length + ')</h4>' +
        '<table class="kv-table"><thead><tr><th>رقم السند</th><th>التاريخ</th><th>التصنيف</th><th>البيان</th><th>الجهة</th><th>الخزينة / البنك</th><th>المبلغ</th></tr></thead><tbody>' +
          (recordsList.length ? recordsList.map(function (r) {
            return '<tr>' +
              '<td><b>#' + (r.no || '-') + '</b></td>' +
              '<td>' + (r.date || '-') + '</td>' +
              '<td><span class="badge ' + (isExp ? 'badge-red' : 'badge-green') + '">' + (r.category || '-') + '</span></td>' +
              '<td>' + (r.note || r.desc || '-') + (r.attachment ? ' 📎' : '') + '</td>' +
              '<td>' + (r.party || r.from || '-') + '</td>' +
              '<td>' + (r.treasuryName || 'الخزينة الرئيسية') + '</td>' +
              '<td style="color:' + (isExp ? '#dc2626' : '#059669') + ';"><b>' + Number(r.amount || 0).toFixed(2) + ' ' + cur + '</b></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">لا توجد سندات مسجلة في هذا القسم بعد.</td></tr>') +
        '</tbody></table>' +
      '</div>';

    // تفاعلات النموذج
    var catSel = document.getElementById('vchCatSel');
    var subAccSel = document.getElementById('vchSubAccSel');
    subAccSel.value = catSel.value;
    catSel.onchange = function () { subAccSel.value = catSel.value; };

    document.getElementById('vchUseCcChk').onchange = function () {
      document.getElementById('vchCcSel').style.display = this.checked ? 'block' : 'none';
    };

    document.getElementById('vchMoreToggle').onclick = function () {
      var b = document.getElementById('vchMoreBox');
      b.style.display = (b.style.display === 'none') ? 'grid' : 'none';
    };

    function recalcVchTax() {
      var amt = Number(document.getElementById('vchAmtInp').value || 0);
      var pct = Number(document.getElementById('vchTaxPct').value || 0);
      document.getElementById('vchTaxVal').value = (amt * (pct / 100)).toFixed(2);
    }
    document.getElementById('vchAmtInp').oninput = recalcVchTax;
    document.getElementById('vchTaxPct').oninput = recalcVchTax;

    var attachedFileName = '';
    document.getElementById('vchFileInp').onchange = function () {
      if (this.files && this.files[0]) {
        attachedFileName = this.files[0].name;
        document.getElementById('vchFileLabel').textContent = '✅ تم إرفاق: ' + attachedFileName;
      }
    };

    document.getElementById('vchQuickEntityBtn').onclick = function () {
      var nm = prompt('أدخل اسم ' + (isExp ? 'المورد / المستفيد' : 'العميل') + ' الجديد:');
      if (!nm || !nm.trim()) return;
      var newId = (isExp ? 's_' : 'c_') + Date.now().toString(36);
      if (isExp) {
        d.suppliers.push({ id: newId, code: 'S-' + (d.suppliers.length + 101), name: nm.trim(), balance: 0 });
      } else {
        d.customers.push({ id: newId, code: 'C-' + (d.customers.length + 101), name: nm.trim(), balance: 0 });
      }
      appRef.saveDB(true);
      var opt = document.createElement('option');
      opt.value = newId;
      opt.textContent = nm.trim();
      opt.selected = true;
      document.getElementById('vchEntitySel').appendChild(opt);
    };

    document.getElementById('vchResetBtn').onclick = function () {
      appRef.navigate(isExp ? 'expenses' : 'receipts');
    };

    document.getElementById('vchDraftBtn').onclick = function () {
      var amt = Number(document.getElementById('vchAmtInp').value || 0);
      if (amt <= 0) { alert('يرجى إدخال المبلغ أولاً'); return; }
      d.voucherDrafts.unshift({
        mode: mode,
        no: document.getElementById('vchNoInp').value,
        date: document.getElementById('vchDateInp').value,
        amount: amt,
        desc: document.getElementById('vchDescInp').value.trim()
      });
      appRef.saveDB();
      appRef.toast('📝 تم حفظ السند كمسودة');
    };

    document.getElementById('vchSaveBtn').onclick = function () {
      var amt = Number(document.getElementById('vchAmtInp').value || 0);
      if (amt <= 0) { alert('يرجى إدخال مبلغ صحيح أكبر من صفر'); return; }

      var no = document.getElementById('vchNoInp').value.trim() || nextNo;
      var dt = document.getElementById('vchDateInp').value;
      var trSel = document.getElementById('vchTreasurySel');
      var trCode = trSel.value || '1101';
      var trName = trSel.options[trSel.selectedIndex].textContent;
      var accCode = subAccSel.value || catSel.value;
      var catLabel = catSel.options[catSel.selectedIndex].textContent;
      var entSel = document.getElementById('vchEntitySel');
      var entId = entSel.value;
      var entName = entId ? entSel.options[entSel.selectedIndex].textContent : 'مباشر / عام';
      var desc = document.getElementById('vchDescInp').value.trim() || catLabel;
      var ccCode = document.getElementById('vchUseCcChk').checked ? document.getElementById('vchCcSel').value : '';
      var taxVal = Number(document.getElementById('vchTaxVal').value || 0);
      var totalWithTax = Number((amt + taxVal).toFixed(2));

      if (isExp) {
        // تحديث رصيد المورد إذا كان السداد لمورد
        if (entId) {
          var sObj = (d.suppliers || []).find(function (s) { return s.id === entId; });
          if (sObj) sObj.balance = Number(sObj.balance || 0) - totalWithTax;
        }
        d.expenses.unshift({
          no: no, date: dt, category: catLabel, note: desc, party: entName,
          treasuryName: trName, amount: totalWithTax, attachment: attachedFileName,
          recurring: document.getElementById('vchRecurringChk').checked
        });

        var expLines = [
          { code: accCode, debit: amt, credit: 0, costCenter: ccCode, memo: desc }
        ];
        if (taxVal > 0) expLines.push({ code: '2104', debit: taxVal, credit: 0, memo: 'ضريبة مدخلات سند #' + no });
        expLines.push({ code: trCode, debit: 0, credit: totalWithTax, costCenter: ccCode, memo: 'صرف من ' + trName });

        postVoucherJr(appRef, dt, no, 'سند صرف #' + no + ' — ' + desc, expLines);
        appRef.saveDB();
        appRef.toast('✅ تم اعتماد سند الصرف #' + no + ' وترحيل القيد المحاسبي');
        appRef.navigate('expenses');
      } else {
        // تحديث رصيد العميل إذا كان التحصيل من عميل
        if (entId) {
          var cObj = (d.customers || []).find(function (c) { return c.id === entId; });
          if (cObj) cObj.balance = Number(cObj.balance || 0) - totalWithTax;
        }
        d.receipts.unshift({
          no: no, date: dt, category: catLabel, note: desc, from: entName, party: entName,
          treasuryName: trName, amount: totalWithTax, attachment: attachedFileName,
          recurring: document.getElementById('vchRecurringChk').checked
        });

        var rcvLines = [
          { code: trCode, debit: totalWithTax, credit: 0, costCenter: ccCode, memo: 'إيداع في ' + trName },
          { code: accCode, debit: 0, credit: amt, costCenter: ccCode, memo: desc }
        ];
        if (taxVal > 0) rcvLines.push({ code: '2104', debit: 0, credit: taxVal, memo: 'ضريبة مخرجات سند #' + no });

        postVoucherJr(appRef, dt, no, 'سند قبض #' + no + ' — ' + desc, rcvLines);
        appRef.saveDB();
        appRef.toast('✅ تم اعتماد سند القبض #' + no + ' وترحيل القيد المحاسبي');
        appRef.navigate('receipts');
      }
    };
  }

  function initVouchersPro() {
    var app = window.Korvexa;
    if (!app || app._vouchersProV1Done) return;
    app._vouchersProV1Done = true;

    app.modules.expenses = function (container, appRef) {
      renderUnifiedVoucherModule(container, appRef, 'expense');
    };
    app.modules.receipts = function (container, appRef) {
      renderUnifiedVoucherModule(container, appRef, 'receipt');
    };

    var curR = localStorage.getItem('kv_last_route');
    if (app.db && (curR === 'expenses' || curR === 'receipts')) {
      app.navigate(curR);
    }
  }

  initVouchersPro();
})();
