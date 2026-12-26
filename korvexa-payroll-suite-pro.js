/* korvexa-payroll-suite-pro.js v1.0 — منظومة المرتبات والأجور المتكاملة (قسائم الرواتب، مسير الرواتب، السلف، بنود الراتب، قوالب الرواتب، وإعدادات المرتبات) */
(function () {
  'use strict';

  function postPayrollJr(app, date, ref, memo, lines) {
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

  var DEFAULT_SALARY_COMPONENTS = [
    { id: 'sc_basic', name: 'الراتب الأساسي (Basic)', kind: 'Earning', defaultVal: 0, active: true },
    { id: 'sc_housing', name: 'بدل سكن', kind: 'Earning', defaultVal: 1000, active: true },
    { id: 'sc_trans', name: 'بدل انتقال', kind: 'Earning', defaultVal: 500, active: true },
    { id: 'sc_bonus', name: 'حوافز ومكافآت', kind: 'Earning', defaultVal: 0, active: true },
    { id: 'sc_loan_ded', name: 'استقطاع قسط سلفة', kind: 'Deduction', defaultVal: 0, active: true },
    { id: 'sc_leave_ded', name: 'خصم غياب / تأخير', kind: 'Deduction', defaultVal: 0, active: true },
    { id: 'sc_ins_ded', name: 'تأمينات اجتماعية وضرائب', kind: 'Deduction', defaultVal: 0, active: true }
  ];

  function ensurePayrollSuiteData(d) {
    d.employees = d.employees || [];
    if (!Array.isArray(d.salaryComponents) || !d.salaryComponents.length) {
      d.salaryComponents = JSON.parse(JSON.stringify(DEFAULT_SALARY_COMPONENTS));
    }
    if (!Array.isArray(d.salaryStructures)) d.salaryStructures = [];
    if (!Array.isArray(d.empLoans)) d.empLoans = [];
    if (!Array.isArray(d.payruns)) d.payruns = [];
    if (!Array.isArray(d.payslips)) d.payslips = [];
    if (!d.payrollSettings) {
      d.payrollSettings = { autoEmailPayslip: true, autoIncludeCommissions: true, contractAlertDays: 30 };
    }
    if (!(d.accounts || []).some(function (a) { return a.code === '5105'; })) {
      d.accounts.push({ code: '5105', name: 'الرواتب والأجور والبدلات', type: 'مصروفات' });
    }
    if (!(d.accounts || []).some(function (a) { return a.code === '1106'; })) {
      d.accounts.push({ code: '1106', name: 'سلف وعهد الموظفين', type: 'أصول' });
    }
  }

  // شريط التنقل الفرعي السريع بين شاشات المرتبات السبعة
  function getPayrollSubNavHtml(activeKey) {
    var tabs = [
      { key: 'payslips', label: '📄 قسائم الرواتب' },
      { key: 'payruns', label: '📑 مسير الرواتب' },
      { key: 'emp_loans', label: '💸 السلف' },
      { key: 'salary_components', label: '🧩 بنود الراتب' },
      { key: 'salary_structures', label: '📋 قوالب الرواتب' },
      { key: 'payroll_settings', label: '⚙️ إعدادات المرتبات' }
    ];
    return '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">' +
      tabs.map(function (t) {
        var isAct = (t.key === activeKey);
        return '<button type="button" class="btn ' + (isAct ? 'btn-primary' : 'btn-light') + '" style="font-size:.8rem;padding:6px 12px;" onclick="Korvexa.navigate(\'' + t.key + '\')">' + t.label + '</button>';
      }).join('') +
    '</div>';
  }

  // 1. شاشة قسائم الرواتب (Payslips)
  function renderPayslipsScreen(container, appRef) {
    var d = appRef.db;
    ensurePayrollSuiteData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);

    var empOpts = d.employees.map(function (e) {
      return '<option value="' + e.id + '" data-sal="' + (e.salary || 0) + '">' + e.name + ' (' + (e.jobTitle || 'موظف') + ')</option>';
    }).join('');

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">📄 قسائم الرواتب (Payslips)</h2><div style="font-size:.8rem;color:#64748b;">إصدار وصرف قسائم رواتب الموظفين الفردية أو الجماعية</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="btnOpenNewPayslip" class="btn btn-primary">+ إنشاء قسيمة راتب</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'payruns\')">📑 إنشاء مسير رواتب جماعي</button>' +
        '</div>' +
      '</div>' +
      getPayrollSubNavHtml('payslips') +

      '<div id="psFormBox" class="card" style="display:none;border:2px solid #1D4ED8;background:#F8FAFC;margin-bottom:16px;">' +
        '<h4 style="margin:0 0 10px;">➕ إصدار قسيمة راتب جديدة</h4>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">الموظف *</label><select id="psEmpSel" class="form-control">' + (empOpts || '<option value="">لا يوجد موظفون</option>') + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الراتب الأساسي والبدلات</label><input id="psGrossInp" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الاستقطاعات / السلف</label><input id="psDedInp" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الشهر / التاريخ</label><input id="psDateInp" type="date" class="form-control" value="' + today + '"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">خزينة / بنك الصرف</label><select id="psTrSel" class="form-control">' + (d.treasuries || [{ code: '1101', name: 'الخزينة الرئيسية' }]).map(function (t) { return '<option value="' + t.code + '">' + t.name + '</option>'; }).join('') + '</select></div>' +
          '<button type="button" id="psSaveBtn" class="btn btn-primary">✔ صرف القسيمة</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        (d.payslips.length ? '<table class="kv-table"><thead><tr><th>رقم القسيمة</th><th>الموظف</th><th>التاريخ</th><th>الاستحقاقات</th><th>الاستقطاعات</th><th>صافي الراتب</th><th>إجراءات</th></tr></thead><tbody>' +
          d.payslips.map(function (ps, idx) {
            return '<tr><td><b>#' + ps.no + '</b></td><td><b>' + ps.empName + '</b></td><td>' + ps.date + '</td><td style="color:#059669;">' + Number(ps.gross).toFixed(2) + '</td><td style="color:#DC2626;">' + Number(ps.deductions).toFixed(2) + '</td><td><b style="font-size:1rem;">' + Number(ps.net).toFixed(2) + ' ' + cur + '</b></td><td><button type="button" class="btn btn-light" style="padding:3px 9px;font-size:.76rem;" onclick="KorvexaPrint.printHTML(\'قسيمة راتب #' + ps.no + '\', \'<p><b>الموظف:</b> ' + ps.empName + '<br><b>التاريخ:</b> ' + ps.date + '<br><b>إجمالي المستحقات:</b> ' + ps.gross + '<br><b>الاستقطاعات:</b> ' + ps.deductions + '<br><b>صافي الراتب المنصرف:</b> ' + ps.net + ' ' + cur + '</p>\')">🖨️ طباعة</button></td></tr>';
          }).join('') +
        '</tbody></table>' : '<div style="text-align:center;padding:32px;color:#64748b;font-weight:700;">لا توجد قسائم رواتب أضيفت حتى الآن. اضغط على "+ إنشاء قسيمة راتب" للبدء.</div>') +
      '</div>';

    var empSel = document.getElementById('psEmpSel');
    if (empSel && empSel.options.length > 0) {
      document.getElementById('psGrossInp').value = empSel.options[0].getAttribute('data-sal') || 0;
      empSel.onchange = function () {
        var opt = empSel.options[empSel.selectedIndex];
        document.getElementById('psGrossInp').value = (opt && opt.getAttribute('data-sal')) || 0;
      };
    }

    document.getElementById('btnOpenNewPayslip').onclick = function () {
      var b = document.getElementById('psFormBox');
      b.style.display = (b.style.display === 'none') ? 'block' : 'none';
    };

    document.getElementById('psSaveBtn').onclick = function () {
      if (!empSel || !empSel.value) { alert('يرجى إضافة موظف أولاً من شاشة الموظفين'); return; }
      var empName = empSel.options[empSel.selectedIndex].textContent;
      var gross = Number(document.getElementById('psGrossInp').value || 0);
      var ded = Number(document.getElementById('psDedInp').value || 0);
      var net = Math.max(0, gross - ded);
      var dt = document.getElementById('psDateInp').value || today;
      var trCode = document.getElementById('psTrSel').value || '1101';
      var no = 'PS-' + (d.payslips.length + 101);

      d.payslips.unshift({ no: no, empId: empSel.value, empName: empName, date: dt, gross: gross, deductions: ded, net: net });
      postPayrollJr(appRef, dt, no, 'صرف قسيمة راتب: ' + empName, [
        { code: '5105', debit: gross, credit: 0, memo: 'استحقاق راتب ' + empName },
        { code: trCode, debit: 0, credit: net, memo: 'صرف صافي راتب ' + empName },
        { code: '1106', debit: 0, credit: ded, memo: 'استقطاع سلف / خصومات ' + empName }
      ].filter(function (l) { return l.debit > 0 || l.credit > 0; }));

      appRef.saveDB();
      appRef.toast('✅ تم إصدار وصرف قسيمة الراتب #' + no);
      appRef.navigate('payslips');
    };
  }

  // 2. شاشة مسير الرواتب الشهري (Payruns)
  function renderPayrunsScreen(container, appRef) {
    var d = appRef.db;
    ensurePayrollSuiteData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">📑 مسير الرواتب الشهري (Payruns)</h2><div style="font-size:.8rem;color:#64748b;">إصدار واعتماد مسير الرواتب الشهري لجميع الموظفين بضغطة زر</div></div>' +
        '<button type="button" id="btnRunMonthlyPayrun" class="btn btn-primary">+ إنشاء مسير الرواتب للشهر الحالي</button>' +
      '</div>' +
      getPayrollSubNavHtml('payruns') +
      '<div class="card">' +
        (d.payruns.length ? '<table class="kv-table"><thead><tr><th>رقم المسير</th><th>الشهر</th><th>تاريخ الاعتماد</th><th>عدد الموظفين</th><th>إجمالي الرواتب</th><th>الحالة</th></tr></thead><tbody>' +
          d.payruns.map(function (pr) {
            return '<tr><td><b>#' + pr.no + '</b></td><td><b>' + pr.month + '</b></td><td>' + pr.date + '</td><td>' + pr.empCount + ' موظف</td><td style="color:#059669;"><b>' + Number(pr.totalNet).toFixed(2) + ' ' + cur + '</b></td><td><span class="badge badge-green">معتمد ومنصرف</span></td></tr>';
          }).join('') +
        '</tbody></table>' : '<div style="text-align:center;padding:32px;color:#64748b;font-weight:700;">لا توجد مسيرات رواتب أضيفت حتى الآن. اضغط على "+ إنشاء مسير الرواتب" لإصدار مسير الشهر.</div>') +
      '</div>';

    document.getElementById('btnRunMonthlyPayrun').onclick = function () {
      if (!d.employees.length) { alert('لا يوجد موظفون مسجلون في النظام حالياً.'); return; }
      var tot = d.employees.reduce(function (s, e) { return s + Number(e.salary || 0); }, 0);
      var no = 'PR-' + (d.payruns.length + 101);
      d.payruns.unshift({ no: no, month: today.slice(0, 7), date: today, empCount: d.employees.length, totalNet: tot });

      if (tot > 0) {
        postPayrollJr(appRef, today, no, 'اعتماد وصرف مسير رواتب شهر ' + today.slice(0, 7), [
          { code: '5105', debit: tot, credit: 0, memo: 'مسيّر رواتب الموظفين (' + d.employees.length + ')' },
          { code: '1101', debit: 0, credit: tot, memo: 'صرف مسير الرواتب من الخزينة' }
        ]);
      }
      appRef.saveDB();
      appRef.toast('✅ تم إنشاء واعتماد مسير الرواتب #' + no);
      appRef.navigate('payruns');
    };
  }

  // 3. شاشة السلف والعهد (Loans & Advances)
  function renderEmpLoansScreen(container, appRef) {
    var d = appRef.db;
    ensurePayrollSuiteData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);
    var empOpts = d.employees.map(function (e) { return '<option value="' + e.name + '">' + e.name + '</option>'; }).join('');

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">💸 سلف وعهد الموظفين</h2><div style="font-size:.8rem;color:#64748b;">تسجيل سلف الموظفين وأقساط الاستقطاع الشهري بقيد محاسبي آلي</div></div>' +
        '<button type="button" id="btnOpenNewLoan" class="btn btn-primary">+ أضف سلفة</button>' +
      '</div>' +
      getPayrollSubNavHtml('emp_loans') +

      '<div id="loanFormBox" class="card" style="display:none;border:2px solid #1D4ED8;background:#F8FAFC;margin-bottom:16px;">' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">الموظف *</label><select id="lnEmpSel" class="form-control">' + (empOpts || '<option value="موظف عام">موظف عام</option>') + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">مبلغ السلفة *</label><input id="lnAmtInp" type="number" class="form-control" placeholder="0.00"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">عدد الأقساط الشهرية</label><input id="lnInstInp" type="number" class="form-control" value="3" min="1"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">تاريخ الصرف</label><input id="lnDateInp" type="date" class="form-control" value="' + today + '"></div>' +
          '<button type="button" id="lnSaveBtn" class="btn btn-primary">💾 حفظ وصرف</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        (d.empLoans.length ? '<table class="kv-table"><thead><tr><th>الموظف</th><th>تاريخ الصرف</th><th>مبلغ السلفة</th><th>عدد الأقساط</th><th>القسط الشهري</th><th>الحالة</th></tr></thead><tbody>' +
          d.empLoans.map(function (ln) {
            return '<tr><td><b>' + ln.empName + '</b></td><td>' + ln.date + '</td><td><b>' + Number(ln.amount).toFixed(2) + ' ' + cur + '</b></td><td>' + ln.installments + ' شهر</td><td>' + (ln.amount / ln.installments).toFixed(2) + '</td><td><span class="badge badge-amber">جاري السداد</span></td></tr>';
          }).join('') +
        '</tbody></table>' : '<div style="text-align:center;padding:32px;color:#64748b;font-weight:700;">لا توجد سلف أضيفت حتى الآن. اضغط على "+ أضف سلفة" لتسجيل سلفة جديدة.</div>') +
      '</div>';

    document.getElementById('btnOpenNewLoan').onclick = function () {
      var b = document.getElementById('loanFormBox');
      b.style.display = (b.style.display === 'none') ? 'block' : 'none';
    };

    document.getElementById('lnSaveBtn').onclick = function () {
      var amt = Number(document.getElementById('lnAmtInp').value || 0);
      if (amt <= 0) { alert('يرجى إدخال مبلغ السلفة'); return; }
      var empName = document.getElementById('lnEmpSel').value;
      var inst = Math.max(1, Number(document.getElementById('lnInstInp').value || 1));
      var dt = document.getElementById('lnDateInp').value || today;

      d.empLoans.unshift({ empName: empName, amount: amt, installments: inst, date: dt });
      postPayrollJr(appRef, dt, 'LOAN', 'صرف سلفة للموظف: ' + empName, [
        { code: '1106', debit: amt, credit: 0, memo: 'سلفة موظف — ' + empName },
        { code: '1101', debit: 0, credit: amt, memo: 'صرف سلفة نقدية من الخزينة' }
      ]);
      appRef.saveDB();
      appRef.toast('✅ تم تسجيل وصرف السلفة وترحيل القيد');
      appRef.navigate('emp_loans');
    };
  }

  // 4. شاشة بنود الراتب (Salary Components — مطابقة للصورة 5)
  function renderSalaryComponentsScreen(container, appRef) {
    var d = appRef.db;
    ensurePayrollSuiteData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">🧩 بنود الراتب (الاستحقاقات والاستقطاعات)</h2><div style="font-size:.8rem;color:#64748b;">تعريف بدلات وحوافز وخصومات قسائم الرواتب</div></div>' +
        '<button type="button" id="btnOpenNewSc" class="btn btn-primary">+ أضف بند راتب</button>' +
      '</div>' +
      getPayrollSubNavHtml('salary_components') +

      '<div id="scFormBox" class="card" style="display:none;border:2px solid #1D4ED8;background:#F8FAFC;margin-bottom:16px;">' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">اسم البند *</label><input id="scNameInp" class="form-control" placeholder="مثال: بدل وجبات / مكافأة إنتاج"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">النوع</label><select id="scKindSel" class="form-control"><option value="Earning">استحقاق (+ Earning)</option><option value="Deduction">استقطاع (- Deduction)</option></select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">القيمة الافتراضية</label><input id="scValInp" type="number" class="form-control" value="0"></div>' +
          '<button type="button" id="scSaveBtn" class="btn btn-primary">💾 حفظ البند</button>' +
        '</div>' +
      '</div>' +

      '<div class="card"><table class="kv-table"><thead><tr><th>اسم بند الراتب</th><th>النوع</th><th>القيمة الافتراضية</th><th>الحالة</th></tr></thead><tbody>' +
        d.salaryComponents.map(function (sc) {
          var isEarn = (sc.kind === 'Earning');
          return '<tr><td><b>' + sc.name + '</b></td><td><span class="badge ' + (isEarn ? 'badge-green' : 'badge-red') + '">' + (isEarn ? 'Earning (استحقاق)' : 'Deduction (استقطاع)') + '</span></td><td>' + Number(sc.defaultVal || 0).toFixed(2) + ' ' + cur + '</td><td><span class="badge badge-blue">● نشط</span></td></tr>';
        }).join('') +
      '</tbody></table></div>';

    document.getElementById('btnOpenNewSc').onclick = function () {
      var b = document.getElementById('scFormBox');
      b.style.display = (b.style.display === 'none') ? 'block' : 'none';
    };
    document.getElementById('scSaveBtn').onclick = function () {
      var nm = document.getElementById('scNameInp').value.trim();
      if (!nm) return;
      d.salaryComponents.push({ id: 'sc_' + Date.now().toString(36), name: nm, kind: document.getElementById('scKindSel').value, defaultVal: Number(document.getElementById('scValInp').value || 0), active: true });
      appRef.saveDB();
      appRef.navigate('salary_components');
    };
  }

  // 5. شاشة قوالب الرواتب (Salary Structures — مطابقة للصورة 6)
  function renderSalaryStructuresScreen(container, appRef) {
    var d = appRef.db;
    ensurePayrollSuiteData(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">📋 قوالب وهيكل الرواتب</h2><div style="font-size:.8rem;color:#64748b;">تحديد حزمة الراتب والبدلات الثابتة لكل موظف أو درجة وظيفية</div></div>' +
        '<button type="button" id="btnAddSalStruct" class="btn btn-primary">+ أضف قالب راتب</button>' +
      '</div>' +
      getPayrollSubNavHtml('salary_structures') +
      '<div class="card"><table class="kv-table"><thead><tr><th>اسم القالب / الموظف</th><th>الراتب الأساسي</th><th>إجمالي البدلات</th><th>صافي الراتب المعتمد</th><th>الحالة</th></tr></thead><tbody>' +
        (d.employees.length ? d.employees.map(function (e) {
          var base = Number(e.salary || 0);
          return '<tr><td><b>' + e.name + '</b> (' + (e.jobTitle || 'موظف') + ')</td><td>' + base.toFixed(2) + '</td><td>0.00</td><td><b>' + base.toFixed(2) + ' ' + cur + '</b></td><td><span class="badge badge-green">● نشط</span></td></tr>';
        }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد قوالب رواتب مسجلة بعد.</td></tr>') +
      '</tbody></table></div>';

    document.getElementById('btnAddSalStruct').onclick = function () {
      appRef.navigate('employees');
    };
  }

  // 6. شاشة إعدادات المرتبات (Payroll Settings — مطابقة للصور 7 إلى 10)
  function renderPayrollSettingsScreen(container, appRef) {
    var d = appRef.db;
    ensurePayrollSuiteData(d);
    var ps = d.payrollSettings;

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">⚙️ إعدادات المرتبات والعقود</h2><div style="font-size:.8rem;color:#64748b;">تخصيص مشاركة قسائم الرواتب، إشعارات انتهاء العقود، وإدراج عمولات المبيعات تلقائياً</div></div>' +
        '<button type="button" id="btnSavePayrollSet" class="btn btn-primary">💾 حفظ الإعدادات</button>' +
      '</div>' +
      getPayrollSubNavHtml('payroll_settings') +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">' +
        '<div class="card" style="margin:0;padding:20px;">' +
          '<h4 style="margin:0 0 12px;color:#1D4ED8;">📧 مشاركة قسائم الرواتب</h4>' +
          '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;margin-bottom:10px;">' +
            '<input type="checkbox" id="psAutoEmailChk" ' + (ps.autoEmailPayslip ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#1D4ED8;">' +
            '<span>الإرسال الآلي لقسائم الرواتب للموظفين عند الاعتماد</span>' +
          '</label>' +
          '<div style="font-size:.78rem;color:#64748b;">عند تفعيل هذا الخيار تُرسل نسخة من قسيمة الراتب تلقائياً لبريد الموظف فور اعتماد المسير.</div>' +
        '</div>' +

        '<div class="card" style="margin:0;padding:20px;">' +
          '<h4 style="margin:0 0 12px;color:#1D4ED8;">💰 حساب العمولات وإشعارات العقود</h4>' +
          '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;margin-bottom:12px;">' +
            '<input type="checkbox" id="psAutoCommChk" ' + (ps.autoIncludeCommissions ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#1D4ED8;">' +
            '<span>إدراج عمولات المبيعات تلقائياً في قسيمة الراتب الشهرية</span>' +
          '</label>' +
          '<div><label style="font-size:.76rem;font-weight:800;">التنبيه قبل انتهاء عقد الموظف بـ (يوم):</label><input id="psContractDays" type="number" class="form-control" value="' + (ps.contractAlertDays || 30) + '" style="width:140px;margin-top:4px;"></div>' +
        '</div>' +
      '</div>';

    document.getElementById('btnSavePayrollSet').onclick = function () {
      ps.autoEmailPayslip = document.getElementById('psAutoEmailChk').checked;
      ps.autoIncludeCommissions = document.getElementById('psAutoCommChk').checked;
      ps.contractAlertDays = Number(document.getElementById('psContractDays').value || 30);
      appRef.saveDB();
      appRef.toast('✅ تم حفظ إعدادات المرتبات بنجاح');
    };
  }

  function initPayrollSuitePro() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initPayrollSuitePro, 200); return; }

    app.modules.payslips = renderPayslipsScreen;
    app.modules.payroll = renderPayslipsScreen;
    app.modules.payruns = renderPayrunsScreen;
    app.modules.emp_loans = renderEmpLoansScreen;
    app.modules.salary_components = renderSalaryComponentsScreen;
    app.modules.salary_structures = renderSalaryStructuresScreen;
    app.modules.payroll_settings = renderPayrollSettingsScreen;

    // إضافة جميع شاشات المرتبات في السايدبار تحت قسم الموظفين/المرتبات
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var hrGrp = app.navTree.find(function (n) { return n.id === 'grp_hr' || (n.title || '').indexOf('الموظفين') !== -1; });
        if (hrGrp && Array.isArray(hrGrp.children)) {
          var subItems = [
            { id: 'payslips', title: 'قسائم الرواتب' },
            { id: 'payruns', title: 'مسير الرواتب' },
            { id: 'emp_loans', title: 'سلف وعهد الموظفين' },
            { id: 'salary_components', title: 'بنود الراتب' },
            { id: 'salary_structures', title: 'قوالب الرواتب' },
            { id: 'payroll_settings', title: 'إعدادات المرتبات' }
          ];
          subItems.forEach(function (si) {
            if (!hrGrp.children.some(function (c) { return c.id === si.id; })) {
              hrGrp.children.push(si);
            }
          });
        }
      }
      origBuildSb();
    };

    if (app.db) {
      ensurePayrollSuiteData(app.db);
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (['payslips', 'payruns', 'emp_loans', 'salary_components', 'salary_structures', 'payroll_settings'].indexOf(curR) !== -1) {
        app.navigate(curR);
      }
    }
  }

  initPayrollSuitePro();
})();
