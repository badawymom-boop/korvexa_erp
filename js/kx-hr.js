/* ============================================================================
   Korvexa Cloud ERP v20.4 — Enterprise HR, Attendance & Payroll + BI Analytics
   Full Replacement (Part 1 of 2):
   - Interactive Analytics Button (📊) in Employees & Payroll Runs
   - Smart Row Action Dropdown Menu (•••) with Edit Employee, Details, Approve, Pay & Delete
   - Collapsible Standard Search/Filter/Sort Bar (UI.filterBar) & Numeric Pagination (UI.pagination)
   - Automatic Double-Entry Journal Posting & Treasury Disbursement
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* Helper: HR & Payroll BI Analytics */
  function openHrBiModal(emps, runs) {
    UI.openAnalytics({
      title: 'الموارد البشرية ومسيرات الرواتب',
      getDataset: function () {
        const activeEmps = emps.filter(function (e) { return e.active !== false && e.status !== 'موقوف'; });
        const totBasic = KX.sum(activeEmps.map(function (e) { return Number(e.basic || 0); }));
        const totAllow = KX.sum(activeEmps.map(function (e) { return Number(e.housing || 0) + Number(e.transport || 0); }));
        const monthlyEst = totBasic + totAllow;
        const paidRuns = runs.filter(function (r) { return r.status === 'مدفوع'; });
        const totPaid = KX.sum(paidRuns.map(function (r) { return Number(r.net || 0); }));

        const byDept = {};
        activeEmps.forEach(function (e) {
          const d = e.dept || 'الإدارة العامة';
          byDept[d] = (byDept[d] || 0) + (Number(e.basic || 0) + Number(e.housing || 0) + Number(e.transport || 0));
        });

        const deptItems = Object.keys(byDept).map(function (k) { return { label: k, val: byDept[k] }; }).sort(function (a, b) { return b.val - a.val; });
        const topPaidEmps = activeEmps.slice()
          .map(function (e) { return { label: e.name, val: Number(e.basic || 0) + Number(e.housing || 0) + Number(e.transport || 0) }; })
          .sort(function (a, b) { return b.val - a.val; }).slice(0, 7);

        const sortedRuns = runs.slice().sort(function (a, b) { return String(a.period).localeCompare(String(b.period)); }).slice(-6);

        return {
          kpis: [
            { label: 'التكلفة الشهرية التقديرية للرواتب', val: monthlyEst, prev: 0, color: 'c-cyan' },
            { label: 'إجمالي الرواتب المصروفة فعلياً', val: totPaid, prev: 0, color: 'c-green' },
            { label: 'إجمالي البدلات الشهرية', val: totAllow, prev: 0, color: 'c-amber' }
          ],
          trendTitle: 'تطور مسيرات الرواتب الشهرية',
          trendLabels: sortedRuns.length ? sortedRuns.map(function (r) { return r.period; }) : [KX.monthOf(KX.today())],
          trendSeries: [
            { label: 'صافي الرواتب', color: '#2563eb', data: sortedRuns.length ? sortedRuns.map(function (r) { return r.net; }) : [monthlyEst] }
          ],
          breakdownTitle: 'توزيع تكلفة الرواتب حسب القسم',
          breakdownItems: deptItems.length ? deptItems : [{ label: 'لا يوجد موظفون', val: 0 }],
          sourceTitle: 'أعلى الموظفين أجراً',
          sourceItems: topPaidEmps.length ? topPaidEmps : [{ label: 'لا يوجد موظفون', val: 0 }],
          donutTitle: 'توزيع الرواتب على الأقسام',
          donutItems: deptItems.length
            ? deptItems.map(function (x, i) { return { label: x.label, value: x.val, color: UI.chart.PALETTE[i % UI.chart.PALETTE.length] }; })
            : [{ label: 'لا يوجد بيانات', value: 1, color: '#cbd5e1' }]
        };
      }
    });
  }

  /* ============================================================
     PAGE: Employees (With 📊 Analytics + ••• Row Menu + FilterBar + Pager)
     ============================================================ */
  PAGES.employees = async function (root) {
    const s = await KX.DB.getSettings();
    const rows = (await KX.DB.all('employees')).sort(function (a, b) { return a.code.localeCompare(b.code); });
    const runs = await KX.DB.all('payrollRuns');

    root.appendChild(UI.pageHeader(
      'ملفات الموظفين',
      '👔',
      'قاعدة بيانات الموظفين، الأقسام، وبيانات رواتبهم الأساسية والبدلات',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="empAdd">+ موظف جديد</button>' +
        UI.analyticsBtnHtml('empAnalyticsBtn') +
      '</div>'
    ));

    document.getElementById('empAnalyticsBtn').onclick = function () {
      openHrBiModal(rows, runs);
    };

    const active = rows.filter(function (r) { return r.active !== false && r.status !== 'موقوف'; });
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('عدد الموظفين', KX.num(active.length), '', 'من إجمالي ' + rows.length + ' ملف') +
      UI.stat('إجمالي الرواتب الأساسية', KX.money(KX.sum(active.map(function (r) { return r.basic; }))), 'c-cyan') +
      UI.stat('تكلفة الرواتب الشهرية التقديرية', KX.money(KX.sum(active.map(function (r) { return r.basic + (r.housing || 0) + (r.transport || 0); }))), 'c-amber', 'أساسي + بدلات') +
      '</div>'));

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '', dept: '', status: '', sort: 'code_asc' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث بالاسم أو الكود أو المسمى الوظيفي…',
      expanded: false,
      sortOptions: [
        { value: 'code_asc', label: 'الكود (تصاعدي)' },
        { value: 'salary_desc', label: 'الأعلى راتباً' },
        { value: 'name_asc', label: 'الاسم (أ-ي)' }
      ],
      filters: [
        { name: 'dept', label: 'القسم', type: 'select', options: [{ value: '', label: 'جميع الأقسام' }].concat((s.departments || []).map(function (d) { return { value: d, label: d }; })) },
        { name: 'status', label: 'الحالة', type: 'select', options: [{ value: '', label: 'الكل' }, { value: 'نشط', label: 'نشط' }, { value: 'موقوف', label: 'موقوف' }] }
      ],
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="emTable"></div><div id="emPager"></div></div>');
    root.appendChild(card);

    function render() {
      let list = rows.filter(function (r) {
        if (fState.q && !(r.name + ' ' + r.code + ' ' + (r.dept || '') + ' ' + (r.jobTitle || '')).toLowerCase().includes(fState.q)) return false;
        if (fState.dept && r.dept !== fState.dept) return false;
        if (fState.status && (r.status || 'نشط') !== fState.status) return false;
        return true;
      });

      if (fState.sort === 'salary_desc') list.sort(function (a, b) { return (b.basic || 0) - (a.basic || 0); });
      else if (fState.sort === 'name_asc') list.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });

      const slice = list.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('emTable').innerHTML = UI.table({
        columns: [
          { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'الاسم', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.jobTitle || '') + '</div>'; } },
          { label: 'القسم', key: 'dept', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'التعيين', key: 'hireDate', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'الأساسي', key: 'basic', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'البدلات', fmt: function (v, r) { return KX.money((r.housing || 0) + (r.transport || 0)); }, cls: 'num' },
          { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v || 'نشط', v === 'نشط' || !v ? 'green' : 'red'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '👁️', label: 'بطاقة تفاصيل الموظف', onClick: function () { KX.App.navigate('employee_detail', r.id); } },
                {
                  icon: '✏️',
                  label: 'تعديل بيانات الموظف والراتب',
                  onClick: async function () {
                    await UI.formModal({
                      title: 'تعديل بيانات موظف: ' + r.name,
                      fields: [
                        { name: 'name', label: 'الاسم الكامل', type: 'text', value: r.name, required: true },
                        { name: 'dept', label: 'القسم', type: 'select', value: r.dept || '', options: s.departments },
                        { name: 'jobTitle', label: 'المسمى الوظيفي', type: 'text', value: r.jobTitle || '' },
                        { name: 'basic', label: 'الراتب الأساسي', type: 'number', value: r.basic, required: true, min: 0, step: 0.01 },
                        { name: 'housing', label: 'بدل سكن', type: 'number', value: r.housing || 0, min: 0, step: 0.01 },
                        { name: 'transport', label: 'بدل انتقال', type: 'number', value: r.transport || 0, min: 0, step: 0.01 },
                        { name: 'phone', label: 'الهاتف', type: 'text', value: r.phone || '' },
                        { name: 'status', label: 'حالة الموظف', type: 'select', value: r.status || 'نشط', options: ['نشط', 'موقوف'] }
                      ],
                      submitLabel: 'حفظ التعديلات',
                      onSubmit: async function (v) {
                        r.name = v.name.trim();
                        r.dept = v.dept;
                        r.jobTitle = v.jobTitle || '';
                        r.basic = Number(v.basic) || 0;
                        r.housing = Number(v.housing) || 0;
                        r.transport = Number(v.transport) || 0;
                        r.phone = v.phone || '';
                        r.status = v.status;
                        r.active = v.status === 'نشط';
                        await KX.DB.put('employees', r);
                        UI.toast('✅ تم تحديث بيانات الموظف بنجاح', 'success');
                        render();
                      }
                    });
                  }
                },
                { divider: true },
                {
                  icon: '🗑️',
                  label: 'حذف ملف الموظف',
                  danger: true,
                  onClick: async function () {
                    const ok = await UI.confirm('حذف ملف الموظف؟', { danger: true });
                    if (!ok) return;
                    await KX.DB.del('employees', r.id);
                    UI.toast('تم الحذف', 'success');
                    KX.App.refresh();
                  }
                }
              ];
            }
          }
        ],
        rows: slice,
        emptyMsg: 'لا يوجد موظفون مطابقون — أضف أول موظف',
        onRow: function (r) { KX.App.navigate('employee_detail', r.id); }
      });

      const ph = document.getElementById('emPager');
      ph.innerHTML = '';
      ph.appendChild(UI.pagination({ total: list.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }
    render();

    document.getElementById('empAdd').onclick = async function () {
      await UI.formModal({
        title: 'إضافة موظف جديد',
        fields: [
          { name: 'name', label: 'الاسم الكامل', type: 'text', required: true },
          { name: 'dept', label: 'القسم', type: 'select', options: s.departments },
          { name: 'jobTitle', label: 'المسمى الوظيفي', type: 'text' },
          { name: 'hireDate', label: 'تاريخ التعيين', type: 'date', value: KX.today(), required: true },
          { name: 'basic', label: 'الراتب الأساسي', type: 'number', required: true, min: 0, step: 0.01 },
          { name: 'housing', label: 'بدل سكن', type: 'number', value: 0, min: 0, step: 0.01 },
          { name: 'transport', label: 'بدل انتقال', type: 'number', value: 0, min: 0, step: 0.01 },
          { name: 'phone', label: 'الهاتف', type: 'text' },
          { name: 'insuranceNo', label: 'الرقم التأميني', type: 'text' }
        ],
        submitLabel: 'حفظ الملف',
        onSubmit: async function (v) {
          const seq = await KX.DB.nextNo('employee');
          const s2 = await KX.DB.getSettings();
          await KX.DB.put('employees', {
            id: KX.uid('emp'), code: (s2.prefixes.emp || 'EMP-') + String((s2.nextSeq.emp || 1) + seq - 1),
            name: v.name, dept: v.dept, jobTitle: v.jobTitle || '', hireDate: v.hireDate,
            basic: v.basic, housing: v.housing || 0, transport: v.transport || 0,
            phone: v.phone || '', insuranceNo: v.insuranceNo || '',
            status: 'نشط', active: true, createdAt: KX.now()
          });
          await KX.DB.audit('employee_create', 'موظف جديد: ' + v.name);
          UI.toast('تم حفظ ملف الموظف', 'success');
          KX.App.refresh();
        }
      });
    };
  };
  /* ============================================================
     PAGE: Attendance (With FilterBar & Pagination)
     ============================================================ */
  PAGES.attendance = async function (root) {
    const rows = await KX.DB.all('attendance');
    const emps = (await KX.DB.all('employees')).filter(function (e) { return e.active !== false; });

    root.appendChild(UI.pageHeader('الحضور والانصراف', '🕒', 'تسجيل حضور الموظفين اليومي ومتابعة الانتظام', '<button class="btn btn-primary" id="atAdd">+ تسجيل حضور</button>'));

    const today = KX.today();
    const todayRows = rows.filter(function (r) { return r.date === today; });
    const present = todayRows.filter(function (r) { return r.status === 'حاضر'; }).length;
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('حضور اليوم', present + ' / ' + emps.length, 'c-green', KX.dateAr(today)) +
      UI.stat('إجمالي سجلات الحضور', KX.num(rows.length), 'c-cyan') +
      '</div>'));

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '', status: '', from: '', to: '' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم الموظف…',
      expanded: false,
      filters: [
        { name: 'status', label: 'الحالة', type: 'select', options: [{ value: '', label: 'الكل' }, { value: 'حاضر', label: 'حاضر' }, { value: 'غائب', label: 'غائب' }, { value: 'متأخر', label: 'متأخر' }, { value: 'إجازة', label: 'إجازة' }] },
        { name: 'from', label: 'من تاريخ', type: 'date' },
        { name: 'to', label: 'إلى تاريخ', type: 'date' }
      ],
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="atTable"></div><div id="atPager"></div></div>');
    root.appendChild(card);

    function render() {
      const list = rows.filter(function (r) {
        if (fState.from && r.date < fState.from) return false;
        if (fState.to && r.date > fState.to) return false;
        if (fState.status && r.status !== fState.status) return false;
        if (fState.q && !(r.empName || '').toLowerCase().includes(fState.q)) return false;
        return true;
      }).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });

      const slice = list.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('atTable').innerHTML = UI.table({
        columns: [
          { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'الموظف', key: 'empName', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v, { 'حاضر': 'green', 'غائب': 'red', 'متأخر': 'amber', 'إجازة': 'blue' }[v] || 'gray'); } },
          { label: 'الحضور', key: 'checkIn', fmt: function (v) { return v || '—'; } },
          { label: 'الانصراف', key: 'checkOut', fmt: function (v) { return v || '—'; } },
          { label: 'ملاحظة', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } }
        ],
        rows: slice,
        emptyMsg: 'لا توجد سجلات في الفترة المحددة'
      });

      const ph = document.getElementById('atPager');
      ph.innerHTML = '';
      ph.appendChild(UI.pagination({ total: list.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }
    render();

    document.getElementById('atAdd').onclick = async function () {
      await UI.formModal({
        title: 'تسجيل حضور جديد',
        fields: [
          { name: 'employeeId', label: 'الموظف', type: 'select', required: true, options: emps.map(function (e) { return { value: e.id, label: e.name + ' (' + e.code + ')' }; }) },
          { name: 'date', label: 'التاريخ', type: 'date', value: KX.today(), required: true },
          { name: 'status', label: 'الحالة', type: 'select', options: ['حاضر', 'غائب', 'متأخر', 'إجازة'] },
          { name: 'checkIn', label: 'وقت الحضور', type: 'time' },
          { name: 'checkOut', label: 'وقت الانصراف', type: 'time' },
          { name: 'note', label: 'ملاحظة', type: 'text' }
        ],
        submitLabel: 'حفظ',
        onSubmit: async function (v) {
          const emp = await KX.DB.get('employees', v.employeeId);
          await KX.DB.put('attendance', {
            id: KX.uid('at'), employeeId: v.employeeId, empName: emp.name,
            date: v.date, status: v.status, checkIn: v.checkIn || '', checkOut: v.checkOut || '',
            note: v.note || '', createdAt: KX.now()
          });
          UI.toast('تم تسجيل الحضور', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ============================================================
     PAGE: Leaves
     ============================================================ */
  PAGES.leaves = async function (root) {
    const rows = (await KX.DB.all('leaves')).sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
    const emps = (await KX.DB.all('employees')).filter(function (e) { return e.active !== false; });

    root.appendChild(UI.pageHeader('الإجازات', '🌴', 'طلبات الإجازات والأذونات وأيامها', '<button class="btn btn-primary" id="lvAdd">+ طلب إجازة</button>'));

    const card = UI.el('<div class="card"><div id="lvTable"></div></div>');
    root.appendChild(card);
    document.getElementById('lvTable').innerHTML = UI.table({
      columns: [
        { label: 'الموظف', key: 'empName', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
        { label: 'النوع', key: 'type', fmt: function (v) { return UI.badge(v, 'blue'); } },
        { label: 'من', key: 'from', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'إلى', key: 'to', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'الأيام', key: 'days', fmt: function (v) { return KX.num(v); }, cls: 'num' },
        { label: 'مدفوعة', key: 'paid', fmt: function (v) { return v ? UI.badge('نعم', 'green') : UI.badge('بدون راتب', 'amber'); } },
        { label: 'السبب', key: 'reason', fmt: function (v) { return KX.esc(v || '—'); } }
      ],
      rows: rows.slice(0, 150), emptyMsg: 'لا توجد طلبات إجازة'
    });

    document.getElementById('lvAdd').onclick = async function () {
      await UI.formModal({
        title: 'طلب إجازة جديد',
        fields: [
          { name: 'employeeId', label: 'الموظف', type: 'select', required: true, options: emps.map(function (e) { return { value: e.id, label: e.name }; }) },
          { name: 'type', label: 'النوع', type: 'select', options: ['سنوية', 'مرضية', 'طارئة', 'بدون راتب'] },
          { name: 'from', label: 'من تاريخ', type: 'date', value: KX.today(), required: true },
          { name: 'to', label: 'إلى تاريخ', type: 'date', value: KX.today(), required: true },
          { name: 'paid', label: 'إجازة مدفوعة؟', type: 'checkbox', value: true },
          { name: 'reason', label: 'السبب', type: 'text' }
        ],
        submitLabel: 'حفظ الطلب',
        onSubmit: async function (v) {
          const emp = await KX.DB.get('employees', v.employeeId);
          const days = Math.max(1, Math.round((new Date(v.to) - new Date(v.from)) / 86400000) + 1);
          await KX.DB.put('leaves', {
            id: KX.uid('lv'), employeeId: v.employeeId, empName: emp.name, type: v.type,
            from: v.from, to: v.to, days: days, paid: !!v.paid, reason: v.reason || '', createdAt: KX.now()
          });
          UI.toast('تم تسجيل الإجازة (' + days + ' يوم)', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ============================================================
     PAGE: Payroll (With 📊 Analytics + ••• Row Menu)
     ============================================================ */
  PAGES.payroll = async function (root) {
    const s = await KX.DB.getSettings();
    const runs = (await KX.DB.all('payrollRuns')).sort(function (a, b) { return (b.period || '').localeCompare(a.period || ''); });
    const allEmps = await KX.DB.all('employees');
    const emps = allEmps.filter(function (e) { return e.active !== false; });

    root.appendChild(UI.pageHeader(
      'المرتبات والأجور',
      '💵',
      'مسيرات الرواتب الشهرية مع قيد محاسبي آلي وسداد من الخزينة',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="prNew">+ مسير رواتب جديد</button>' +
        UI.analyticsBtnHtml('prAnalyticsBtn') +
      '</div>'
    ));

    document.getElementById('prAnalyticsBtn').onclick = function () {
      openHrBiModal(allEmps, runs);
    };

    const card = UI.el('<div class="card"><div id="prTable"></div></div>');
    root.appendChild(card);

    function render() {
      document.getElementById('prTable').innerHTML = UI.table({
        columns: [
          { label: 'الفترة', key: 'period', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'الموظفون', key: 'lines', fmt: function (v) { return KX.num(v.length); }, cls: 'num' },
          { label: 'الإجمالي المستحق', key: 'gross', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'الاستقطاعات', key: 'deductions', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'الصافي', key: 'net', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
          { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v === 'مدفوع' ? 'مدفوع' : (v === 'معتمد' ? 'معتمد - غير مدفوع' : 'مسودة'), v === 'مدفوع' ? 'green' : v === 'معتمد' ? 'amber' : 'gray'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              const items = [
                { icon: '👁️', label: 'تفاصيل وطباعة المسير', onClick: function () { viewRun(r, s); } }
              ];
              if (r.status === 'مسودة') {
                items.push({
                  icon: '✅',
                  label: 'اعتماد وترحيل القيد المحاسبي',
                  onClick: async function () {
                    const ok = await UI.confirm('اعتماد مسير ' + r.period + ' بصافي ' + KX.money(r.net) + '؟ سيتم الترحيل: 5103 مدين / 2105 دائن.');
                    if (!ok) return;
                    await KX.Acc.post({
                      date: KX.today(), ref: 'PAY-' + r.period, memo: 'مسير رواتب شهر ' + r.period, source: 'payroll', sourceId: r.id,
                      lines: [{ code: '5103', debit: r.gross, credit: 0 }, { code: '2105', debit: 0, credit: r.net }]
                    });
                    r.status = 'معتمد'; r.approvedAt = KX.now();
                    await KX.DB.put('payrollRuns', r);
                    await KX.DB.audit('payroll_approve', 'اعتماد مسير ' + r.period);
                    UI.toast('تم اعتماد المسير وترحيل القيد', 'success');
                    KX.App.refresh();
                  }
                });
                items.push({ divider: true });
                items.push({
                  icon: '🗑️',
                  label: 'حذف المسودة',
                  danger: true,
                  onClick: async function () {
                    const ok = await UI.confirm('حذف المسيرة (مسودة)؟', { danger: true });
                    if (!ok) return;
                    await KX.DB.del('payrollRuns', r.id);
                    KX.App.refresh();
                  }
                });
              } else if (r.status === 'معتمد') {
                items.push({
                  icon: '💸',
                  label: 'صرف الرواتب من الخزينة',
                  onClick: async function () {
                    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });
                    const v = await UI.formModal({
                      title: 'صرف رواتب ' + r.period,
                      fields: [
                        { name: 'treasuryId', label: 'ادفع من', type: 'select', required: true, options: trs.map(function (t) { return { value: t.id, label: t.name + ' (' + KX.fmt(t.balance) + ')' }; }) }
                      ],
                      submitLabel: 'صرف ' + KX.money(r.net),
                      onSubmit: async function (vv) {
                        const tr = await KX.DB.get('treasuries', vv.treasuryId);
                        await KX.Acc.post({
                          date: KX.today(), ref: 'PAY-' + r.period, memo: 'صرف رواتب شهر ' + r.period + ' من ' + tr.name, source: 'payroll', sourceId: r.id,
                          lines: [{ code: '2105', debit: r.net, credit: 0 }, { code: tr.accountCode, debit: 0, credit: r.net }]
                        });
                        await KX.Acc.adjustTreasury(tr.id, -r.net);
                        r.status = 'مدفوع'; r.paidAt = KX.now(); r.paidFrom = tr.name;
                        await KX.DB.put('payrollRuns', r);
                        await KX.DB.audit('payroll_pay', 'صرف رواتب ' + r.period);
                        UI.toast('تم صرف الرواتب', 'success');
                      }
                    });
                    if (v) KX.App.refresh();
                  }
                });
              }
              return items;
            }
          }
        ],
        rows: runs,
        emptyMsg: 'لا توجد مسيرات رواتب — أنشئ أول مسير',
        onRow: function (r) { viewRun(r, s); }
      });
    }
    render();

    document.getElementById('prNew').onclick = async function () {
      if (!emps.length) return UI.toast('أضف موظفين أولاً', 'warn');
      await UI.formModal({
        title: 'مسير رواتب جديد',
        fields: [
          { name: 'period', label: 'شهر الفترة (YYYY-MM)', type: 'text', value: KX.monthOf(KX.today()), required: true, hint: 'مثال: 2026-01' },
          { name: 'insuranceRate', label: 'نسبة التأمينات % (على الأساسي)', type: 'number', value: s.insuranceRate || 0, min: 0, step: 0.5 }
        ],
        submitLabel: 'توليد المسير',
        onSubmit: async function (vv) {
          const exists = runs.find(function (r) { return r.period === vv.period && r.status !== 'مسودة'; });
          if (exists) throw new Error('يوجد مسير معتمد/مدفوع لنفس الشهر');
          let vars = {};
          if (KX.BFP && KX.BFP.vars) {
            try { vars = (await KX.BFP.vars(vv.period)) || {}; } catch (e) { vars = {}; }
          }
          const lines = emps.map(function (e) {
            const allowances = KX.round2((e.housing || 0) + (e.transport || 0));
            const insurance = KX.round2(e.basic * (vv.insuranceRate || 0) / 100);
            const gross = KX.round2(e.basic + allowances);
            const va = vars[e.id] || { absent: 0, lateMin: 0, otH: 0 };
            const absentCut = KX.round2((e.basic / 30) * (va.absent || 0));
            const otPay = KX.round2((e.basic / (30 * 8)) * 1.5 * (va.otH || 0));
            return {
              employeeId: e.id, code: e.code, name: e.name, dept: e.dept || '',
              basic: e.basic, allowances: allowances, bonus: otPay,
              deduction: KX.round2(absentCut), insurance: insurance,
              absent: va.absent || 0, lateMin: va.lateMin || 0, otH: va.otH || 0,
              net: KX.round2(gross + otPay - absentCut - insurance)
            };
          });
          const run = {
            id: KX.uid('pr'), period: vv.period, lines: lines,
            gross: KX.sum(lines.map(function (l) { return l.basic + l.allowances + l.bonus; })),
            deductions: KX.sum(lines.map(function (l) { return l.deduction + l.insurance; })),
            net: KX.sum(lines.map(function (l) { return l.net; })),
            status: 'مسودة', createdAt: KX.now(), createdBy: (KX.session && KX.session.username) || 'نظام',
            bfpFed: true
          };
          await KX.DB.put('payrollRuns', run);
          UI.toast('تم توليد المسير — استقطاعات الغياب/التأخير وأوفر تايم البصمة مضمّنة تلقائياً', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  async function viewRun(run, settings) {
    const editable = run.status === 'مسودة';
    let html = '<div class="meta" style="margin-bottom:10px;"><span>الفترة: <b>' + KX.esc(run.period) + '</b></span><span>الحالة: ' +
      UI.badge(run.status, run.status === 'مدفوع' ? 'green' : 'amber') + '</span></div>' +
      UI.table({
        columns: [
          { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'الموظف', key: 'name' },
          { label: 'الأساسي', key: 'basic', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
          { label: 'بدلات', key: 'allowances', fmt: editable ? function (v, r) { return '<input type="number" class="form-control num" style="width:90px;padding:4px;" data-f="allowances" data-id="' + r.employeeId + '" value="' + v + '">'; } : function (v) { return KX.fmt(v); }, cls: 'num' },
          { label: 'مكافأة', key: 'bonus', fmt: editable ? function (v, r) { return '<input type="number" class="form-control num" style="width:80px;padding:4px;" data-f="bonus" data-id="' + r.employeeId + '" value="' + v + '">'; } : function (v) { return KX.fmt(v); }, cls: 'num' },
          { label: 'خصم', key: 'deduction', fmt: editable ? function (v, r) { return '<input type="number" class="form-control num" style="width:80px;padding:4px;" data-f="deduction" data-id="' + r.employeeId + '" value="' + v + '">'; } : function (v) { return KX.fmt(v); }, cls: 'num' },
          { label: 'تأمينات', key: 'insurance', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
          { label: 'الصافي', key: 'net', fmt: function (v) { return '<b>' + KX.fmt(v) + '</b>'; }, cls: 'num' }
        ],
        rows: run.lines
      }) +
      '<div style="margin-top:12px;font-weight:800;">الإجمالي: ' + KX.money(run.gross) + ' — استقطاعات: ' + KX.money(run.deductions) + ' — <span style="color:var(--primary-600);">الصافي: ' + KX.money(run.net) + '</span></div>';
    const m = UI.modal({ title: '💵 مسير رواتب ' + run.period, wide: true, body: html, footer: true });

    if (editable) {
      m.body.addEventListener('change', async function (e) {
        const f = e.target.getAttribute && e.target.getAttribute('data-f');
        if (!f) return;
        const empId = e.target.getAttribute('data-id');
        const line = run.lines.find(function (l) { return l.employeeId === empId; });
        line[f] = Number(e.target.value) || 0;
        line.net = KX.round2(line.basic + line.allowances + line.bonus - line.deduction - line.insurance);
        run.gross = KX.sum(run.lines.map(function (l) { return l.basic + l.allowances + l.bonus; }));
        run.deductions = KX.sum(run.lines.map(function (l) { return l.deduction + l.insurance; }));
        run.net = KX.sum(run.lines.map(function (l) { return l.net; }));
        await KX.DB.put('payrollRuns', run);
      });
      const save = UI.el('<button class="btn btn-primary">💾 حفظ التعديلات</button>');
      save.onclick = async function () {
        await KX.DB.put('payrollRuns', run);
        UI.toast('تم الحفظ', 'success');
        m.close(); KX.App.refresh();
      };
      m.foot.appendChild(save);
    }
    const print = UI.el('<button class="btn btn-cyan">🖨️ طباعة / PDF</button>');
    print.onclick = function () {
      UI.printDoc('مسير رواتب شهر ' + run.period, '<table><thead><tr><th>الكود</th><th>الموظف</th><th>الأساسي</th><th>بدلات</th><th>مكافأة</th><th>خصم</th><th>تأمينات</th><th>الصافي</th></tr></thead><tbody>' +
        run.lines.map(function (l) { return '<tr><td>' + KX.esc(l.code) + '</td><td>' + KX.esc(l.name) + '</td><td>' + KX.fmt(l.basic) + '</td><td>' + KX.fmt(l.allowances) + '</td><td>' + KX.fmt(l.bonus) + '</td><td>' + KX.fmt(l.deduction) + '</td><td>' + KX.fmt(l.insurance) + '</td><td><b>' + KX.fmt(l.net) + '</b></td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="7">صافي المسير</td><td>' + KX.fmt(run.net) + '</td></tr></tfoot></table>', { settings: settings });
    };
    m.foot.appendChild(print);
  }
})();
