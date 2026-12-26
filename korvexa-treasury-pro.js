/* korvexa-treasury-pro.js v4.0 — منظومة الخزائن والحسابات البنكية الكاملة (شاشة إضافة خزينة + شاشة إضافة حساب بنكي + تحليلات بصرية + فتح التفاصيل بالنقر على السطر) */
(function () {
  'use strict';

  function ensureTreasuryData(d) {
    if (!Array.isArray(d.treasuries) || !d.treasuries.length) {
      d.treasuries = [
        { id: 'tr_main', code: '1101', name: 'الخزينة الرئيسية', type: 'خزينة', bankName: '', accountNo: '', currency: (d.settings && d.settings.currency) || 'ج.م', active: true, allowNegative: false, depositPerm: 'الكل', withdrawPerm: 'الكل', desc: 'الخزينة النقدية الرئيسية للفرع' }
      ];
    }
    d.treasuries.forEach(function (t, i) {
      if (!t.code) t.code = (t.type === 'حساب بنكي') ? ('1102-' + (i + 1)) : ('1101' + (i > 0 ? '-' + i : ''));
      if (!t.type) t.type = 'خزينة';
      if (typeof t.active === 'undefined') t.active = true;
    });
  }

  function calcTreasuryLiveBalance(d, code) {
    var bal = 0;
    (d.journal || []).forEach(function (j) {
      (j.lines || []).forEach(function (l) {
        if (l.code === code) bal += (Number(l.debit || 0) - Number(l.credit || 0));
      });
    });
    return Number(bal.toFixed(2));
  }

  // 1. شاشة إضافة خزينة أو حساب بنكي (مطابقة للصورتين 2 و 3 تماماً)
  function renderAddTreasuryOrBankScreen(container, appRef, defaultType) {
    var d = appRef.db;
    ensureTreasuryData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var isBank = (defaultType === 'حساب بنكي');

    var accOpts = '<option value="AUTO">الحساب الافتراضي (ينشأ تلقائياً في دليل الحسابات)</option>' +
      (d.accounts || []).filter(function (a) { return String(a.code).indexOf('11') === 0; }).map(function (a) {
        return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>';
      }).join('');

    container.innerHTML =
      '<div class="page-header">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<button type="button" id="trAddSaveBtn" class="btn btn-primary" style="padding:8px 24px;">💾 حفظ</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">✖ إلغاء</button>' +
        '</div>' +
        '<div><h2 class="page-title" style="margin:0;">خزائن وحسابات بنكية ⬅️ ' + (isBank ? 'إضافة حساب بنكي' : 'إضافة خزينة') + '</h2></div>' +
      '</div>' +

      '<div class="card" style="padding:22px;margin-bottom:16px;">' +
        '<h4 style="margin:0 0 16px;color:#0F172A;border-bottom:1px solid #E2E8F0;padding-bottom:10px;">🏦 تسجيل البيانات</h4>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">' +
          '<div>' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">النوع *</label>' +
            '<select id="trNewTypeSel" class="form-control">' +
              '<option value="خزينة" ' + (!isBank ? 'selected' : '') + '>🗄️ خزينة نقدية</option>' +
              '<option value="حساب بنكي" ' + (isBank ? 'selected' : '') + '>🏦 حساب بنكي</option>' +
            '</select>' +
          '</div>' +
          '<div>' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">' + (isBank ? 'اسم الحساب البنكي *' : 'اسم الخزينة *') + '</label>' +
            '<input id="trNewNameInp" class="form-control" placeholder="' + (isBank ? 'مثال: حساب البنك الأهلي الجاري' : 'مثال: خزينة الفرع الرئيسي') + '">' +
          '</div>' +
        '</div>' +

        '<div id="trBankExtraFields" style="display:' + (isBank ? 'grid' : 'none') + ';grid-template-columns:1fr 1fr 1fr;gap:14px;margin-bottom:14px;">' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">اسم البنك *</label><input id="trNewBankName" class="form-control" placeholder="البنك الأهلي / بنك مصر / CIB"></div>' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">رقم الحساب البنكي / IBAN *</label><input id="trNewAccNo" class="form-control" placeholder="EG00 0000 0000 0000"></div>' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">العملة</label><input id="trNewCurrency" class="form-control" value="' + cur + '"></div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin-bottom:14px;">' +
          '<div>' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:6px;">الحالة</label>' +
            '<div style="display:flex;gap:16px;padding-top:6px;">' +
              '<label style="font-weight:700;cursor:pointer;"><input type="radio" name="trActiveRad" value="1" checked> نشط</label>' +
              '<label style="font-weight:700;cursor:pointer;"><input type="radio" name="trActiveRad" value="0"> غير نشط</label>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:6px;">الرصيد بالسالب (السحب على المكشوف)</label>' +
            '<div style="display:flex;gap:16px;padding-top:6px;">' +
              '<label style="font-weight:700;cursor:pointer;"><input type="radio" name="trNegRad" value="1"> مسموح</label>' +
              '<label style="font-weight:700;cursor:pointer;"><input type="radio" name="trNegRad" value="0" checked> غير مسموح</label>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الرصيد الافتتاحي</label>' +
            '<input id="trNewOpenBal" type="number" class="form-control" value="0" step="0.01">' +
          '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الحساب في دليل الحسابات</label><select id="trNewCoaSel" class="form-control">' + accOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الوصف والملاحظات</label><input id="trNewDesc" class="form-control" placeholder="وصف مختصر للخزينة أو الحساب البنكي"></div>' +
        '</div>' +
      '</div>' +

      /* بطاقة الصلاحيات (مطابقة للصورة 2 و 3) */
      '<div class="card" style="padding:22px;">' +
        '<h4 style="margin:0 0 14px;color:#0F172A;border-bottom:1px solid #E2E8F0;padding-bottom:8px;">🛡️ الصلاحيات</h4>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">صلاحية الإيداع</label><select id="trDepPerm" class="form-control"><option value="الكل">الكل (جميع المستخدمين المصرح لهم)</option><option value="المدير العام فقط">المدير العام فقط</option><option value="المحاسبون">المحاسبون</option></select></div>' +
          '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">صلاحية السحب</label><select id="trWdrPerm" class="form-control"><option value="الكل">الكل (جميع المستخدمين المصرح لهم)</option><option value="المدير العام فقط">المدير العام فقط</option><option value="المحاسبون">المحاسبون</option></select></div>' +
        '</div>' +
      '</div>';

    document.getElementById('trNewTypeSel').onchange = function () {
      var bankMode = (this.value === 'حساب بنكي');
      document.getElementById('trBankExtraFields').style.display = bankMode ? 'grid' : 'none';
    };

    document.getElementById('trAddSaveBtn').onclick = function () {
      var nm = document.getElementById('trNewNameInp').value.trim();
      if (!nm) { alert('يرجى إدخال اسم الخزينة أو الحساب البنكي'); return; }

      var tType = document.getElementById('trNewTypeSel').value;
      var coaSel = document.getElementById('trNewCoaSel').value;
      var code = (coaSel !== 'AUTO') ? coaSel : ((tType === 'حساب بنكي' ? '1102-' : '1101-') + (d.treasuries.length + 1));

      if (coaSel === 'AUTO' && !(d.accounts || []).some(function (a) { return a.code === code; })) {
        d.accounts.push({ code: code, name: nm, type: 'أصول' });
      }

      var openBal = Number(document.getElementById('trNewOpenBal').value || 0);
      var newTr = {
        id: 'tr_' + Date.now().toString(36),
        code: code,
        name: nm,
        type: tType,
        bankName: document.getElementById('trNewBankName').value.trim(),
        accountNo: document.getElementById('trNewAccNo').value.trim(),
        currency: document.getElementById('trNewCurrency').value.trim() || cur,
        active: document.querySelector('input[name="trActiveRad"]:checked').value === '1',
        allowNegative: document.querySelector('input[name="trNegRad"]:checked').value === '1',
        depositPerm: document.getElementById('trDepPerm').value,
        withdrawPerm: document.getElementById('trWdrPerm').value,
        desc: document.getElementById('trNewDesc').value.trim()
      };

      d.treasuries.push(newTr);

      if (openBal !== 0) {
        var today = new Date().toISOString().slice(0, 10);
        var jNo = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
        d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
        d.journal.unshift({
          id: 'jr_' + Date.now().toString(36),
          no: jNo,
          date: today,
          ref: code,
          memo: 'رصيد افتتاحي — ' + nm,
          lines: openBal > 0
            ? [{ code: code, debit: openBal, credit: 0, memo: 'رصيد افتتاحي ' + nm }, { code: '3101', debit: 0, credit: openBal, memo: 'مقابل أرصدة افتتاحية' }]
            : [{ code: '3101', debit: Math.abs(openBal), credit: 0, memo: 'مقابل أرصدة افتتاحية' }, { code: code, debit: 0, credit: Math.abs(openBal), memo: 'رصيد افتتاحي دائن ' + nm }]
        });
      }

      appRef.saveDB();
      appRef.toast('✅ تم إضافة (' + nm + ') بنجاح');
      appRef.navigate('treasuries_mgr');
    };
  }

  // 2. شاشة تحليلات الخزائن والحسابات البنكية البصرية (مطابقة للصورة 4)
  function renderTreasuryAnalyticsScreen(container, appRef) {
    var d = appRef.db;
    ensureTreasuryData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    var trBalances = d.treasuries.map(function (t) {
      return { name: t.name, type: t.type, bal: calcTreasuryLiveBalance(d, t.code) };
    });
    var totalCash = trBalances.reduce(function (s, x) { return s + Math.max(0, x.bal); }, 0);
    var totReceipts = (d.receipts || []).reduce(function (s, r) { return s + Number(r.amount || 0); }, 0);
    var totExpenses = (d.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">📊 تحليلات الخزائن والحسابات البنكية</h2><div style="font-size:.82rem;color:#64748b;">تحليل السيولة النقدية والبنكية وتدفقات المقبوضات والمدفوعات</div></div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">➡️ عودة للخزائن والبنوك</button>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaExportHub.printNow(false, event)">🖨️ طباعة التحليل</button>' +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1.3fr;gap:16px;margin-bottom:16px;">' +
        /* المخطط الدائري لتوزيع السيولة */
        '<div class="card" style="margin:0;padding:22px;text-align:center;">' +
          '<h4 style="margin:0 0 14px;color:#0F172A;">🥧 توزيع السيولة عبر الخزائن والبنوك</h4>' +
          '<div style="width:150px;height:150px;border-radius:50%;border:22px solid #1D4ED8;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;flex-direction:column;">' +
            '<b style="font-size:1.1rem;color:#0F172A;">' + totalCash.toLocaleString() + '</b>' +
            '<small style="color:#64748b;">' + cur + '</small>' +
          '</div>' +
          trBalances.map(function (tb) {
            return '<div style="display:flex;justify-content:space-between;padding:6px 10px;border-bottom:1px solid #F1F5F9;font-size:.84rem;">' +
              '<span><b>' + tb.name + '</b> (' + tb.type + ')</span>' +
              '<b style="color:#1D4ED8;">' + tb.bal.toFixed(2) + ' ' + cur + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +

        /* مقارنة المقبوضات والمدفوعات */
        '<div class="card" style="margin:0;padding:22px;">' +
          '<h4 style="margin:0 0 16px;color:#0F172A;">📈 مقارنة المقبوضات والمدفوعات</h4>' +
          '<div style="margin-bottom:16px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:.86rem;margin-bottom:5px;"><span>إجمالي المقبوضات وسندات القبض</span><b style="color:#059669;">' + totReceipts.toFixed(2) + ' ' + cur + '</b></div>' +
            '<div style="height:14px;background:#F1F5F9;border-radius:99px;"><div style="width:' + Math.min(100, Math.max(10, totReceipts > 0 ? 75 : 5)) + '%;height:100%;background:#10B981;border-radius:99px;"></div></div>' +
          '</div>' +
          '<div>' +
            '<div style="display:flex;justify-content:space-between;font-size:.86rem;margin-bottom:5px;"><span>إجمالي المدفوعات والمصروفات</span><b style="color:#DC2626;">' + totExpenses.toFixed(2) + ' ' + cur + '</b></div>' +
            '<div style="height:14px;background:#F1F5F9;border-radius:99px;"><div style="width:' + Math.min(100, Math.max(10, totExpenses > 0 ? 45 : 5)) + '%;height:100%;background:#EF4444;border-radius:99px;"></div></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  // 3. شاشة قائمة الخزائن والحسابات البنكية الرئيسية (كل سطر يفتح التفاصيل 360° عند الضغط عليه)
  function renderTreasuriesListScreen(container, appRef) {
    var d = appRef.db;
    ensureTreasuryData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">🏦 الخزائن والحسابات البنكية</h2><div style="font-size:.82rem;color:#64748b;">اضغط على أي خزينة أو حساب بنكي لعرض كشف الحركة التفصيلي 360°</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'add_treasury\')">+ إضافة خزينة</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'add_bank_account\')">+ إضافة حساب بنكي</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasury_analytics\')">📊 التحليلات البصرية</button>' +
        '</div>' +
      '</div>' +

      '<div id="trListWrap">' +
        d.treasuries.map(function (t, idx) {
          var bal = calcTreasuryLiveBalance(d, t.code);
          var isBank = (t.type === 'حساب بنكي');
          return '<div class="card tr-clickable-card" data-code="' + t.code + '" style="margin:0 0 10px;padding:16px 22px;display:flex;justify-content:space-between;align-items:center;gap:14px;cursor:pointer;transition:.16s;">' +
            '<div style="display:flex;align-items:center;gap:14px;">' +
              '<div style="width:44px;height:44px;border-radius:12px;background:' + (isBank ? '#EFF6FF' : '#ECFDF5') + ';color:' + (isBank ? '#1D4ED8' : '#059669') + ';display:flex;align-items:center;justify-content:center;font-size:1.35rem;">' + (isBank ? '🏦' : '🗄️') + '</div>' +
              '<div>' +
                '<div style="font-weight:900;font-size:1rem;color:#0F172A;">' + t.name + ' <span style="font-size:.78rem;color:#1D4ED8;">(#' + t.code + ')</span></div>' +
                '<div style="font-size:.76rem;color:#64748b;font-weight:700;">' + t.type + (t.bankName ? (' • ' + t.bankName) : '') + (t.accountNo ? (' • ' + t.accountNo) : '') + ' • ' + (t.desc || '') + '</div>' +
              '</div>' +
            '</div>' +

            '<div style="display:flex;align-items:center;gap:18px;">' +
              '<span class="badge ' + (t.active ? 'badge-green' : 'badge-red') + '">' + (t.active ? '● نشط' : 'معطّل') + '</span>' +
              '<div style="text-align:left;min-width:130px;">' +
                '<div style="font-size:1.15rem;font-weight:900;color:' + (bal >= 0 ? '#059669' : '#DC2626') + ';">' + bal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small>' + (t.currency || cur) + '</small></div>' +
                '<div style="font-size:.72rem;color:#64748b;">الرصيد الحالي</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    container.querySelectorAll('.tr-clickable-card').forEach(function (card) {
      card.onmouseover = function () { card.style.background = '#F8FAFC'; };
      card.onmouseout = function () { card.style.background = '#FFFFFF'; };
      card.onclick = function () {
        var code = card.getAttribute('data-code');
        if (window.KorvexaTreasury360 && typeof window.KorvexaTreasury360.openTreasury === 'function') {
          window.KorvexaTreasury360.openTreasury(code);
        }
      };
    });
  }

  function initTreasurySuiteV4() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initTreasurySuiteV4, 200); return; }

    app.modules.treasuries_mgr = renderTreasuriesListScreen;
    app.modules.treasuries = renderTreasuriesListScreen;
    app.modules.add_treasury = function (c, a) { renderAddTreasuryOrBankScreen(c, a, 'خزينة'); };
    app.modules.add_bank_account = function (c, a) { renderAddTreasuryOrBankScreen(c, a, 'حساب بنكي'); };
    app.modules.treasury_analytics = renderTreasuryAnalyticsScreen;

    if (app.db) {
      ensureTreasuryData(app.db);
      var r = localStorage.getItem('kv_last_route');
      if (['treasuries_mgr', 'treasuries', 'add_treasury', 'add_bank_account', 'treasury_analytics'].indexOf(r) !== -1) {
        app.navigate(r);
      }
    }
  }

  initTreasurySuiteV4();
})();
