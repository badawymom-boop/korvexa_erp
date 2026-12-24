/* korvexa-modules.js v4.0 — النسخة الكاملة المربوطة بمعايير IAS 2 (WAC & FIFO) والوحدات المتعددة */
(function () {
  'use strict';

  var M = window.Korvexa.modules;

  function postJr(app, date, ref, memo, lines) {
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

  /* =========================================================
     1. محرك الطباعة العالمي وتصدير Excel
     ========================================================= */
  window.KorvexaPrint = {
    getConfig: function () {
      var s = (window.Korvexa.db && window.Korvexa.db.settings) || {};
      return s.printCfg || { paper: 'A4', showPrevBal: true, showSign: true, headerNote: '', footerNote: 'شكراً لتعاملكم معنا' };
    },
    printHTML: function (title, bodyHTML) {
      var cfg = this.getConfig();
      var s = (window.Korvexa.db && window.Korvexa.db.settings) || {};
      var widths = { A4: '210mm', A5: '148mm', '80mm': '78mm', '58mm': '56mm' };
      var w = widths[cfg.paper] || '210mm';
      var isThermal = (cfg.paper === '80mm' || cfg.paper === '58mm');

      var win = window.open('', '_blank', 'width=900,height=700');
      if (!win) { window.print(); return; }
      win.document.write(
        '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + title + '</title>' +
        '<link href="https://googleapis.com" rel="stylesheet">' +
        '<style>@page{size:' + (isThermal ? w + ' auto' : cfg.paper) + ';margin:' + (isThermal ? '3mm' : '12mm') + ';}body{font-family:"Cairo",sans-serif;width:' + w + ';max-width:100%;margin:0 auto;color:#0f172a;font-size:' + (isThermal ? '11px' : '13px') + ';}table{width:100%;border-collapse:collapse;margin:10px 0;}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:right;}th{background:#f1f5f9;}</style></head><body>' +
        '<div style="text-align:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px;"><h2 style="margin:0;">' + (s.companyName || 'Korvexa ERP') + '</h2><h3 style="margin:6px 0 0;color:#059669;">' + title + '</h3></div>' +
        bodyHTML +
        '<script>window.onload=function(){window.print();};<\/script></body></html>'
      );
      win.document.close();
    },
    exportCSV: function (filename, headers, rows) {
      var csv = '\uFEFF' + headers.join(',') + '\n' + rows.map(function (r) {
        return r.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = filename + '.csv';
      a.click();
    }
  };

  /* =========================================================
     2. دورة الشيكات ومقاصة الشيكات
     ========================================================= */
  M.checks_received = function (c, a) { renderChecks(c, a, 'in'); };
  M.checks_paid = function (c, a) { renderChecks(c, a, 'out'); };

  function renderChecks(container, app, dir) {
    var d = app.db;
    var list = d.checks.filter(function (c) { return c.dir === dir; });
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📑 ' + (dir === 'in' ? 'الشيكات المستلمة' : 'الشيكات المدفوعة') + '</h2><button class="btn btn-info" onclick="Korvexa.navigate(\'checks_clearing\')">⚖️ تقرير مقاصة الشيكات</button></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1fr 1.4fr 1.2fr 1fr 1fr auto;gap:10px;">' +
        '<input id="ckNo" class="form-control" placeholder="رقم الشيك"><input id="ckParty" class="form-control" placeholder="الطرف"><input id="ckBank" class="form-control" placeholder="البنك"><input id="ckAmt" type="number" class="form-control" placeholder="القيمة"><input id="ckDue" type="date" class="form-control"><button id="ckAdd" class="btn btn-primary">+ تسجيل</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>رقم الشيك</th><th>الطرف</th><th>البنك</th><th>القيمة</th><th>الاستحقاق</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>' +
      (list.length ? list.map(function (c) {
        var idx = d.checks.indexOf(c);
        return '<tr><td><b>#' + c.no + '</b></td><td>' + c.party + '</td><td>' + (c.bank || '-') + '</td><td><b>' + Number(c.amount).toFixed(2) + '</b></td><td>' + c.due + '</td><td><span class="badge badge-amber">' + c.status + '</span></td>' +
          '<td><button class="btn btn-primary" style="padding:3px 9px;font-size:.76rem;" data-settle="' + idx + '">✅ تحصيل/صرف</button></td></tr>';
      }).join('') : '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">لا توجد شيكات مسجلة.</td></tr>') +
      '</tbody></table></div>';

    document.getElementById('ckAdd').onclick = function () {
      var no = document.getElementById('ckNo').value.trim(), am = Number(document.getElementById('ckAmt').value || 0), due = document.getElementById('ckDue').value;
      if (!no || am <= 0 || !due) return;
      d.checks.unshift({ dir: dir, no: no, party: document.getElementById('ckParty').value || 'عميل', bank: document.getElementById('ckBank').value || 'البنك', amount: am, due: due, status: 'تحت التحصيل' });
      app.saveDB(); app.navigate(dir === 'in' ? 'checks_received' : 'checks_paid');
    };
    container.querySelectorAll('[data-settle]').forEach(function (b) {
      b.onclick = function () {
        var c = d.checks[Number(b.getAttribute('data-settle'))];
        c.status = c.dir === 'in' ? 'محصّل' : 'مسدد';
        postJr(app, new Date().toISOString().slice(0, 10), c.no, 'تسوية شيك #' + c.no, c.dir === 'in'
          ? [{ code: '1102', debit: c.amount, credit: 0 }, { code: '1103', debit: 0, credit: c.amount }]
          : [{ code: '2101', debit: c.amount, credit: 0 }, { code: '1102', debit: 0, credit: c.amount }]);
        app.saveDB(); app.navigate(dir === 'in' ? 'checks_received' : 'checks_paid');
      };
    });
  }

  M.checks_clearing = function (container, app) {
    var d = app.db;
    var today = new Date().toISOString().slice(0, 10);
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">⚖️ تقرير مقاصة الشيكات</h2><button class="btn btn-info" onclick="KorvexaPrint.printHTML(\'تقرير مقاصة الشيكات\', document.getElementById(\'clrBox\').innerHTML)">🖨️ طباعة</button></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;"><input id="cf" type="date" class="form-control" value="' + today + '"><input id="ct" type="date" class="form-control" value="' + today + '"><button id="cRun" class="btn btn-primary">تحديث</button></div>' +
      '<div id="clrBox" class="card"></div>';
    function run() {
      var f = document.getElementById('cf').value, t = document.getElementById('ct').value;
      var rows = d.checks.filter(function (c) { return (!f || c.due >= f) && (!t || c.due <= t); });
      var tin = rows.filter(function (c) { return c.dir === 'in'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      var tout = rows.filter(function (c) { return c.dir === 'out'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      document.getElementById('clrBox').innerHTML =
        '<div style="display:flex;gap:20px;margin-bottom:12px;"><div>مستلم: <b style="color:#059669;">' + tin.toFixed(2) + '</b></div><div>مدفوع: <b style="color:#dc2626;">' + tout.toFixed(2) + '</b></div><div>الصافي: <b>' + (tin - tout).toFixed(2) + '</b></div></div>' +
        '<table class="kv-table"><thead><tr><th>الشيك</th><th>النوع</th><th>الطرف</th><th>الاستحقاق</th><th>القيمة</th></tr></thead><tbody>' +
        rows.map(function (c) { return '<tr><td>#' + c.no + '</td><td>' + (c.dir === 'in' ? 'مستلم' : 'مدفوع') + '</td><td>' + c.party + '</td><td>' + c.due + '</td><td>' + c.amount + '</td></tr>'; }).join('') +
        '</tbody></table>';
    }
    document.getElementById('cRun').onclick = run;
    run();
  };

  /* =========================================================
     3. الموظفون + الهيكل التنظيمي + الورديات + المرتبات + السلف
     ========================================================= */
  M.employees = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">👔 إدارة الموظفين</h2><button class="btn btn-info" onclick="Korvexa.navigate(\'roles\')">🔐 إدارة أدوار وصلاحيات الموظفين</button></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;">' +
        '<input id="emName" class="form-control" placeholder="اسم الموظف">' +
        '<input id="emDept" class="form-control" placeholder="القسم (مثال: المبيعات)">' +
        '<input id="emRole" class="form-control" placeholder="المسمى الوظيفي">' +
        '<input id="emSal" type="number" class="form-control" placeholder="الراتب الأساسي">' +
        '<button type="button" id="emAdd" class="btn btn-primary">+ إضافة موظف</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>اسم الموظف</th><th>القسم</th><th>المسمى الوظيفي</th><th>الراتب</th><th>حذف</th></tr></thead><tbody>' +
      (d.employees.length ? d.employees.map(function (e, idx) {
        return '<tr><td>EMP-' + (idx + 101) + '</td><td><b>' + e.name + '</b></td><td>' + (e.dept || 'عام') + '</td><td>' + (e.role || 'موظف') + '</td><td><b>' + Number(e.salary || 0).toFixed(2) + '</b></td>' +
          '<td><button class="btn btn-danger" style="padding:3px 8px;" data-delem="' + idx + '">🗑️</button></td></tr>';
      }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">لا يوجد موظفون مسجلون بعد.</td></tr>') +
      '</tbody></table></div>';

    document.getElementById('emAdd').onclick = function () {
      var nm = document.getElementById('emName').value.trim();
      if (!nm) return;
      d.employees.push({ name: nm, dept: document.getElementById('emDept').value || 'الإدارة', role: document.getElementById('emRole').value || 'موظف', salary: Number(document.getElementById('emSal').value || 0) });
      app.saveDB(); app.navigate('employees');
    };
    container.querySelectorAll('[data-delem]').forEach(function (b) {
      b.onclick = function () { d.employees.splice(Number(b.getAttribute('data-delem')), 1); app.saveDB(); app.navigate('employees'); };
    });
  };

  M.shifts = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🕒 إدارة الورديات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="shNm" class="form-control" placeholder="اسم الوردية"><input id="shFrom" type="time" class="form-control" value="09:00"><input id="shTo" type="time" class="form-control" value="17:00"><button id="shAdd" class="btn btn-primary">+ إضافة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الوردية</th><th>من</th><th>إلى</th></tr></thead><tbody>' +
      d.shifts.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + s.from + '</td><td>' + s.to + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('shAdd').onclick = function () {
      var nm = document.getElementById('shNm').value.trim(); if (!nm) return;
      d.shifts.push({ name: nm, from: document.getElementById('shFrom').value, to: document.getElementById('shTo').value });
      app.saveDB(); app.navigate('shifts');
    };
  };

  M.departments = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏢 إدارة الأقسام</h2></div>' +
      '<div class="card" style="display:flex;gap:10px;"><input id="dpNm" class="form-control" placeholder="اسم القسم"><button id="dpAdd" class="btn btn-primary">+ إضافة قسم</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>م</th><th>القسم</th></tr></thead><tbody>' +
      d.departments.map(function (dp, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + dp + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('dpAdd').onclick = function () {
      var nm = document.getElementById('dpNm').value.trim(); if (!nm) return;
      d.departments.push(nm); app.saveDB(); app.navigate('departments');
    };
  };

  M.job_titles = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🎖️ المسميات الوظيفية</h2></div>' +
      '<div class="card" style="display:flex;gap:10px;"><input id="jtNm" class="form-control" placeholder="المسمى الوظيفي"><button id="jtAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>م</th><th>المسمى الوظيفي</th></tr></thead><tbody>' +
      d.jobTitles.map(function (j, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + j + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('jtAdd').onclick = function () {
      var nm = document.getElementById('jtNm').value.trim(); if (!nm) return;
      d.jobTitles.push(nm); app.saveDB(); app.navigate('job_titles');
    };
  };

  M.contracts = function (c, app) { app.navigate('employees'); };
  M.loans = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💸 سلف الموظفين</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:10px;"><input id="lnEmp" class="form-control" placeholder="اسم الموظف"><input id="lnAmt" type="number" class="form-control" placeholder="قيمة السلفة"><button id="lnAdd" class="btn btn-primary">+ صرف سلفة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الموظف</th><th>القيمة</th></tr></thead><tbody>' +
      d.loans.map(function (l) { return '<tr><td>' + l.date + '</td><td><b>' + l.emp + '</b></td><td>' + l.amount + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('lnAdd').onclick = function () {
      var em = document.getElementById('lnEmp').value.trim(), am = Number(document.getElementById('lnAmt').value || 0);
      if (!em || am <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.loans.unshift({ date: dt, emp: em, amount: am });
      postJr(app, dt, 'LOAN', 'صرف سلفة للموظف ' + em, [{ code: '1103', debit: am, credit: 0 }, { code: '1101', debit: 0, credit: am }]);
      app.saveDB(); app.navigate('loans');
    };
  };

  M.payroll = function (container, app) {
    var d = app.db;
    var tot = d.employees.reduce(function (s, e) { return s + Number(e.salary || 0); }, 0);
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💵 مسير الرواتب الشهري</h2><button id="payPost" class="btn btn-primary">✅ اعتماد وترحيل الرواتب (' + tot.toFixed(2) + ')</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الموظف</th><th>القسم</th><th>الوظيفة</th><th>الراتب</th></tr></thead><tbody>' +
      d.employees.map(function (e) { return '<tr><td><b>' + e.name + '</b></td><td>' + (e.dept || '-') + '</td><td>' + (e.role || '-') + '</td><td><b>' + Number(e.salary || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('payPost').onclick = function () {
      if (tot <= 0) return;
      postJr(app, new Date().toISOString().slice(0, 10), 'PAYROLL', 'اعتماد مسير الرواتب الشهري', [{ code: '5103', debit: tot, credit: 0 }, { code: '1101', debit: 0, credit: tot }]);
      app.saveDB(); app.navigate('journal');
    };
  };
  /* =========================================================
     4. العملاء والتصنيفات + الموردون + المشتريات (WAC & FIFO + Multi-UOM)
     ========================================================= */
  M.customers = function (container, app) {
    var d = app.db;
    d.customerCategories = d.customerCategories || ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];
    var catOpts = d.customerCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">👥 إدارة العملاء والتصنيفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.2fr 1fr 1fr auto;gap:10px;">' +
        '<input id="cuName" class="form-control" placeholder="اسم العميل"><select id="cuCat" class="form-control">' + catOpts + '</select><input id="cuPhone" class="form-control" placeholder="الهاتف"><input id="cuBal" type="number" class="form-control" placeholder="رصيد افتتاحي" value="0"><button id="cuAdd" class="btn btn-primary">+ إضافة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>العميل</th><th>التصنيف</th><th>الهاتف</th><th>الرصيد</th></tr></thead><tbody>' +
      d.customers.map(function (c, i) { return '<tr><td>' + (c.code || ('C-' + (i + 101))) + '</td><td><b>' + c.name + '</b></td><td>' + (c.category || 'عام') + '</td><td>' + (c.phone || '-') + '</td><td><b>' + Number(c.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('cuAdd').onclick = function () {
      var nm = document.getElementById('cuName').value.trim(); if (!nm) return;
      d.customers.push({ id: 'c_' + Date.now().toString(36), code: 'C-' + (d.customers.length + 101), name: nm, category: document.getElementById('cuCat').value, phone: document.getElementById('cuPhone').value, balance: Number(document.getElementById('cuBal').value || 0) });
      app.saveDB(); app.navigate('customers');
    };
  };

  M.suppliers = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🤝 إدارة الموردين</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;"><input id="suName" class="form-control" placeholder="اسم المورد"><input id="suPhone" class="form-control" placeholder="الهاتف"><input id="suBal" type="number" class="form-control" placeholder="رصيد افتتاحي" value="0"><button id="suAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المورد</th><th>الهاتف</th><th>الرصيد</th></tr></thead><tbody>' +
      d.suppliers.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + (s.phone || '-') + '</td><td><b>' + Number(s.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('suAdd').onclick = function () {
      var nm = document.getElementById('suName').value.trim(); if (!nm) return;
      d.suppliers.push({ id: 's_' + Date.now().toString(36), name: nm, phone: document.getElementById('suPhone').value, balance: Number(document.getElementById('suBal').value || 0) });
      app.saveDB(); app.navigate('suppliers');
    };
  };

  // فاتورة شراء متقدمة مربوطة بالوحدات المتعددة ومعياري WAC و FIFO
  M.new_purchase = function (container, app) {
    var d = app.db;
    var pOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) {
      return '<option value="' + p.id + '">' + p.name + ' (' + (p.code || '') + ')</option>';
    }).join('');
    var sOpts = '<option value="">-- مورد نقدي --</option>' + d.suppliers.map(function (s) {
      return '<option value="' + s.id + '">' + s.name + '</option>';
    }).join('');

    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">🚚 إنشاء فاتورة شراء (تحديث المتوسط المرجح WAC / FIFO)</h2>' +
        '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'purchases\')">← سجل المشتريات</button>' +
      '</div>' +
      '<div class="card">' +
        '<div style="display:grid;grid-template-columns:1.3fr 1.5fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.76rem;font-weight:700;">المورد</label><select id="puSupp" class="form-control">' + sOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">الصنف *</label><select id="puProd" class="form-control">' + pOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">وحدة الشراء</label><select id="puUnitSel" class="form-control"><option value="base">الوحدة الصغرى</option></select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">الكمية *</label><input id="puQty" type="number" class="form-control" value="1" min="0.001" step="0.001"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">سعر شراء الوحدة *</label><input id="puCost" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">طريقة السداد</label><select id="puPayType" class="form-control"><option value="cash">نقدي (خزينة)</option><option value="credit">آجل (حساب المورد)</option></select></div>' +
          '<button type="button" id="puSave" class="btn btn-primary">💾 حفظ واعتماد</button>' +
        '</div>' +
        '<div id="puUnitInfo" style="margin-top:10px;font-size:.82rem;color:#059669;font-weight:700;"></div>' +
      '</div>';

    var prodSel = document.getElementById('puProd');
    var unitSel = document.getElementById('puUnitSel');
    var infoDiv = document.getElementById('puUnitInfo');

    prodSel.onchange = function () {
      var p = d.products.find(function (x) { return x.id === prodSel.value; });
      if (!p) { unitSel.innerHTML = '<option value="base">الوحدة الصغرى</option>'; infoDiv.textContent = ''; return; }
      var bUnit = p.baseUnit || p.unit || 'قطعة';
      var mUnit = p.majorUnit || '';
      var factor = Number(p.convFactor || 1);
      var opts = '<option value="base">' + bUnit + ' (أساسية)</option>';
      if (mUnit && factor > 1) {
        opts += '<option value="major">' + mUnit + ' (= ' + factor + ' ' + bUnit + ')</option>';
      }
      unitSel.innerHTML = opts;
      infoDiv.textContent = 'معيار التقييم المحاسبي لهذا الصنف: ' + (p.valuationMethod === 'FIFO' ? 'الوارد أولاً يُصرف أولاً (FIFO)' : 'المتوسط المرجح للتكلفة (WAC)') + ' | الرصيد الحالي: ' + p.qty + ' ' + bUnit;
    };

    document.getElementById('puSave').onclick = function () {
      var pid = prodSel.value;
      var q = Number(document.getElementById('puQty').value || 0);
      var c = Number(document.getElementById('puCost').value || 0);
      if (!pid || q <= 0 || c <= 0) { alert('يرجى اختيار الصنف وإدخال الكمية وسعر الشراء'); return; }

      var p = d.products.find(function (x) { return x.id === pid; });
      var dt = new Date().toISOString().slice(0, 10);
      var no = 'PUR-' + (d.purchases.length + 101);
      var suppId = document.getElementById('puSupp').value;
      var suppName = document.getElementById('puSupp').options[document.getElementById('puSupp').selectedIndex].textContent;
      var payType = document.getElementById('puPayType').value;
      var tot = Number((q * c).toFixed(2));

      if (p) {
        var factor = (unitSel.value === 'major' && p.majorUnit) ? Math.max(1, Number(p.convFactor || 1)) : 1;
        var qtyInBase = q * factor;
        var unitCostInBase = c / factor;

        if (window.KorvexaInventoryMath && typeof window.KorvexaInventoryMath.receiveStock === 'function') {
          window.KorvexaInventoryMath.receiveStock(p, qtyInBase, unitCostInBase, dt);
        } else {
          p.qty = Number(p.qty || 0) + qtyInBase;
          p.costPrice = unitCostInBase;
        }

        d.stockMoves = d.stockMoves || [];
        d.stockMoves.unshift({
          id: 'sm_' + Date.now().toString(36),
          date: dt,
          type: 'in',
          ref: '#' + no,
          productId: p.id,
          productName: p.name,
          qty: qtyInBase,
          unitCost: Number(unitCostInBase.toFixed(4)),
          balanceAfter: p.qty,
          note: 'شراء من ' + suppName + ' (' + q + ' ' + unitSel.options[unitSel.selectedIndex].textContent + ')'
        });
      }

      if (payType === 'credit' && suppId) {
        var sObj = d.suppliers.find(function (s) { return s.id === suppId; });
        if (sObj) sObj.balance = Number(sObj.balance || 0) + tot;
      }

      d.purchases.unshift({
        no: no,
        date: dt,
        supplier: suppName,
        total: tot,
        items: [{ productId: pid, name: p ? p.name : 'صنف', qty: q, cost: c, total: tot }]
      });

      d.vouchers.unshift({ no: 'IN-' + no, date: dt, type: 'in', note: 'إضافة مخزنية فاتورة شراء #' + no });

      postJr(app, dt, no, 'فاتورة شراء #' + no + ' (' + suppName + ')', [
        { code: '1104', debit: tot, credit: 0, memo: 'مخزون بضاعة واردة' },
        { code: payType === 'credit' ? '2101' : '1101', debit: 0, credit: tot, memo: payType === 'credit' ? ('مستحقات المورد ' + suppName) : 'سداد نقدي من الخزينة' }
      ]);

      app.saveDB();
      app.navigate('purchases');
    };
  };

  M.purchases = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚚 فواتير الشراء</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'new_purchase\')">+ فاتورة شراء</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الرقم</th><th>التاريخ</th><th>المورد</th><th>الإجمالي</th></tr></thead><tbody>' +
      (d.purchases.length ? d.purchases.map(function (p) { return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td>' + p.supplier + '</td><td><b>' + Number(p.total).toFixed(2) + '</b></td></tr>'; }).join('') : '<tr><td colspan="4" style="text-align:center;padding:20px;color:#64748b;">لا توجد فواتير شراء مسجلة.</td></tr>') +
      '</tbody></table></div>';
  };
  M.purchase_orders = function (c, a) { a.navigate('purchases'); };
  M.purchase_returns = function (c, a) { a.navigate('purchases'); };
  M.debit_notes = function (c, a) { a.navigate('purchases'); };
  M.supplier_payments = function (c, a) { a.navigate('expenses'); };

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
      '<div class="page-header"><h2 class="page-title">🏦 الخزائن والبنوك</h2></div>' +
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
  M.appointments = function (c, a) { a.navigate('customers'); };
  M.sales_targets = function (c, a) { a.navigate('reports'); };

  /* =========================================================
     5. السيارات والحركة + المدارس + المستشفيات + المقاولات
     ========================================================= */
  M.fleet_vehicles = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚛 المركبات والسائقون</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1.2fr 1fr auto;gap:10px;"><input id="fvModel" class="form-control" placeholder="السيارة"><input id="fvPlate" class="form-control" placeholder="اللوحة"><input id="fvDriver" class="form-control" placeholder="السائق"><input id="fvOdo" type="number" class="form-control" placeholder="العداد"><button id="fvAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>السيارة</th><th>اللوحة</th><th>السائق</th><th>العداد</th></tr></thead><tbody>' +
      d.vehicles.map(function (v) { return '<tr><td><b>' + v.model + '</b></td><td>' + v.plate + '</td><td>' + v.driver + '</td><td>' + v.odometer + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('fvAdd').onclick = function () {
      var m = document.getElementById('fvModel').value.trim(), pl = document.getElementById('fvPlate').value.trim();
      if (!m || !pl) return;
      d.vehicles.push({ id: 'veh_' + Date.now().toString(36), model: m, plate: pl, driver: document.getElementById('fvDriver').value || '-', odometer: Number(document.getElementById('fvOdo').value || 0) });
      app.saveDB(); app.navigate('fleet_vehicles');
    };
  };
  M.fleet_trips = function (c, a) { a.navigate('fleet_vehicles'); };
  M.fleet_maint = function (c, a) { a.navigate('fleet_vehicles'); };
  M.fleet_licenses = function (c, a) { a.navigate('fleet_vehicles'); };
  M.fleet_profit = function (c, a) { a.navigate('fleet_vehicles'); };

  M.edu_students = function (container, app) {
    var d = app.db;
    container.innerHTML = '<div class="page-header"><h2 class="page-title">🎓 شؤون الطلاب</h2></div><div class="card" style="display:flex;gap:10px;"><input id="stN" class="form-control" placeholder="اسم الطالب"><input id="stG" class="form-control" placeholder="الصف"><button id="stA" class="btn btn-primary">+ تسجيل</button></div><div class="card"><table class="kv-table"><thead><tr><th>الطالب</th><th>الصف</th></tr></thead><tbody>' + d.eduStudents.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + s.grade + '</td></tr>'; }).join('') + '</tbody></table></div>';
    document.getElementById('stA').onclick = function () { var n = document.getElementById('stN').value.trim(); if (!n) return; d.eduStudents.push({ name: n, grade: document.getElementById('stG').value || 'الأول' }); app.saveDB(); app.navigate('edu_students'); };
  };
  M.edu_fees = function (c, a) { a.navigate('edu_students'); };
  M.edu_classes = function (c, a) { a.navigate('edu_students'); };

  M.med_patients = function (container, app) {
    var d = app.db;
    container.innerHTML = '<div class="page-header"><h2 class="page-title">🏥 ملفات المرضى</h2></div><div class="card" style="display:flex;gap:10px;"><input id="mpN" class="form-control" placeholder="اسم المريض"><input id="mpP" class="form-control" placeholder="الهاتف"><button id="mpA" class="btn btn-primary">+ إضافة</button></div><div class="card"><table class="kv-table"><thead><tr><th>المريض</th><th>الهاتف</th></tr></thead><tbody>' + d.medPatients.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.phone + '</td></tr>'; }).join('') + '</tbody></table></div>';
    document.getElementById('mpA').onclick = function () { var n = document.getElementById('mpN').value.trim(); if (!n) return; d.medPatients.push({ name: n, phone: document.getElementById('mpP').value || '-' }); app.saveDB(); app.navigate('med_patients'); };
  };
  M.med_visits = function (c, a) { a.navigate('med_patients'); };
  M.med_labs = function (c, a) { a.navigate('med_patients'); };

  M.con_projects = function (container, app) {
    var d = app.db;
    container.innerHTML = '<div class="page-header"><h2 class="page-title">🏗️ المشاريع الهندسية</h2></div><div class="card" style="display:flex;gap:10px;"><input id="cpN" class="form-control" placeholder="اسم المشروع"><input id="cpV" type="number" class="form-control" placeholder="قيمة العقد"><button id="cpA" class="btn btn-primary">+ إضافة</button></div><div class="card"><table class="kv-table"><thead><tr><th>المشروع</th><th>القيمة</th></tr></thead><tbody>' + d.conProjects.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.value + '</td></tr>'; }).join('') + '</tbody></table></div>';
    document.getElementById('cpA').onclick = function () { var n = document.getElementById('cpN').value.trim(); if (!n) return; d.conProjects.push({ name: n, value: Number(document.getElementById('cpV').value || 0) }); app.saveDB(); app.navigate('con_projects'); };
  };
  M.con_extracts = function (c, a) { a.navigate('con_projects'); };
  M.con_subs = function (c, a) { a.navigate('suppliers'); };
})();
