/* ============================================================================
   Korvexa Cloud ERP v39.0 — Production Release (Part 1 of 2):
   1. Full GL Journal & Treasury Integration for Contracting, Schools & Clinics
   ============================================================================ */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  const PAGES = (KX.pages = KX.pages || {});
  const UI = KX.UI;

  async function getVerticalState() {
    const s = await KX.DB.getSettings();
    return Object.assign({
      projects: [],
      certificates: [],
      students: [],
      tuitionFees: [],
      patients: [],
      visits: []
    }, s.enterpriseVerticals || {});
  }

  async function saveVerticalState(v) {
    await KX.DB.saveSettings({ enterpriseVerticals: v });
  }

  async function postVerticalJournalAndCash(opts) {
    try {
      const treasuries = await KX.DB.all('treasuries');
      const tr = treasuries[0];
      if (tr && opts.addToCash) {
        tr.balance = KX.round2((Number(tr.balance) || 0) + Number(opts.amount || 0));
        await KX.DB.put('treasuries', tr);
      }
      if (KX.Acc && KX.Acc.postEntry) {
        const accounts = await KX.DB.all('accounts');
        const cashAcc = accounts.find(function (a) { return String(a.code).startsWith('111') || a.name.includes('خزينة') || a.name.includes('صندوق'); }) || accounts[0];
        const revAcc = accounts.find(function (a) { return a.type === 'إيرادات'; }) || accounts[accounts.length - 1];
        if (cashAcc && revAcc && Number(opts.amount) > 0) {
          await KX.Acc.postEntry({
            date: opts.date || KX.today(),
            ref: opts.ref || '',
            desc: opts.desc || 'قيد إيراد آلي',
            lines: [
              { accountId: cashAcc.id, accountCode: cashAcc.code, accountName: cashAcc.name, debit: Number(opts.amount), credit: 0 },
              { accountId: revAcc.id, accountCode: revAcc.code, accountName: revAcc.name, debit: 0, credit: Number(opts.amount) }
            ]
          });
        }
      }
    } catch (e) {
      console.warn('Vertical GL sync skipped:', e.message);
    }
  }

  /* ==========================================================================
     1. المقاولات والمشاريع ومراكز التكلفة والمستخلصات
     ========================================================================== */
  PAGES.projects_list = async function (root) {
    const v = await getVerticalState();
    const partners = await KX.DB.all('partners');
    const customers = partners.filter(function (p) { return p.kind === 'customer'; });

    root.appendChild(UI.pageHeader(
      'المشاريع ومراكز التكلفة والمقاولات',
      '🏗️',
      '',
      '<button type="button" class="btn btn-green" id="btnAddProj">+ مشروع / مركز تكلفة جديد</button>'
    ));

    const totBudget = KX.sum(v.projects.map(function (p) { return Number(p.budget || 0); }));
    const totRev = KX.sum(v.projects.map(function (p) { return Number(p.billed || 0); }));
    const totCost = KX.sum(v.projects.map(function (p) { return Number(p.actualCost || 0); }));

    root.appendChild(UI.el(
      '<div class="kpi-row" style="grid-template-columns:repeat(4,1fr);">' +
        UI.stat('إجمالي المشاريع', String(v.projects.length), 'c-cyan') +
        UI.stat('قيمة العقود والمقايسات', KX.money(totBudget), 'c-violet') +
        UI.stat('المستخلصات المعتمدة', KX.money(totRev), 'c-green') +
        UI.stat('صافي ربح المشاريع', KX.money(KX.round2(totRev - totCost)), 'c-amber') +
      '</div>'
    ));

    const host = UI.el('<div class="card" style="padding:0;overflow:hidden;"><div id="projTableWrap"></div></div>');
    root.appendChild(host);

    document.getElementById('projTableWrap').innerHTML = UI.table({
      columns: [
        { label: 'كود المشروع', key: 'code', fmt: function (val) { return '<b class="mono">' + KX.esc(val) + '</b>'; } },
        { label: 'اسم المشروع / مركز التكلفة', key: 'name', fmt: function (val, r) { return '<b>' + KX.esc(val) + '</b><div class="form-hint">' + KX.esc(r.clientName || '—') + '</div>'; } },
        { label: 'قيمة العقد', cls: 'num', key: 'budget', fmt: function (val) { return KX.money(val || 0); } },
        { label: 'المستخلصات (الإيراد)', cls: 'num', key: 'billed', fmt: function (val) { return '<b class="text-green">' + KX.money(val || 0) + '</b>'; } },
        { label: 'التكاليف الفعلية', cls: 'num', key: 'actualCost', fmt: function (val) { return '<span class="text-red">' + KX.money(val || 0) + '</span>'; } },
        { label: 'صافي الربح', cls: 'num', fmt: function (r) {
          const net = KX.round2((Number(r.billed) || 0) - (Number(r.actualCost) || 0));
          return '<b>' + KX.money(net) + '</b>';
        } },
        { label: 'الحالة', fmt: function (r) { return UI.badge(r.status || 'جارٍ التنفيذ', r.status === 'مكتمل' ? 'green' : 'blue'); } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            return [
              {
                icon: '💸',
                label: 'تسجيل مصروف / تكلفة على المشروع',
                onClick: async function () {
                  await UI.formModal({
                    title: '💸 إضافة تكلفة على مشروع: ' + r.name,
                    fields: [
                      { name: 'amount', label: 'قيمة المصروف / التكلفة', type: 'number', required: true, min: 1 },
                      { name: 'desc', label: 'بيان التكلفة', required: true }
                    ],
                    submitLabel: 'حفظ التكلفة',
                    onSubmit: async function (vals) {
                      r.actualCost = KX.round2((Number(r.actualCost) || 0) + (Number(vals.amount) || 0));
                      await saveVerticalState(v);
                      UI.toast('✅ تم تحميل التكلفة على المشروع', 'success');
                      KX.App.refresh();
                    }
                  });
                }
              },
              { icon: '📄', label: 'إصدار مستخلص أعمال للمشروع', onClick: function () { KX.App.navigate('projects_boq'); } },
              { divider: true },
              {
                icon: '🗑️',
                label: 'حذف',
                danger: true,
                onClick: async function () {
                  v.projects = v.projects.filter(function (x) { return x.id !== r.id; });
                  await saveVerticalState(v);
                  KX.App.refresh();
                }
              }
            ];
          }
        }
      ],
      rows: v.projects,
      emptyMsg: 'لا توجد مشاريع مسجلة بعد — اضغط «+ مشروع / مركز تكلفة جديد»'
    });

    document.getElementById('btnAddProj').onclick = async function () {
      await UI.formModal({
        title: '+ إضافة مشروع / مركز تكلفة',
        fields: [
          { name: 'name', label: 'اسم المشروع / مركز التكلفة', required: true },
          { name: 'clientName', label: 'العميل / الجهة المالكة', type: 'select', options: [{ value: '', label: '— مشروع داخلي —' }].concat(customers.map(function (c) { return { value: c.name, label: c.name }; })) },
          { name: 'budget', label: 'قيمة العقد / الميزانية التقديرية', type: 'number', value: 100000, min: 0 },
          { name: 'startDate', label: 'تاريخ البدء', type: 'date', value: KX.today() }
        ],
        submitLabel: 'حفظ المشروع',
        onSubmit: async function (vals) {
          v.projects.unshift({
            id: KX.uid('prj'),
            code: 'PRJ-' + String(101 + v.projects.length),
            name: vals.name,
            clientName: vals.clientName || 'مشروع داخلي',
            budget: Number(vals.budget) || 0,
            billed: 0,
            actualCost: 0,
            startDate: vals.startDate,
            status: 'جارٍ التنفيذ'
          });
          await saveVerticalState(v);
          UI.toast('✅ تم إنشاء المشروع بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  PAGES.projects_boq = async function (root) {
    const v = await getVerticalState();
    root.appendChild(UI.pageHeader(
      'مستخلصات الأعمال والمقايسات',
      '📑',
      '',
      '<button type="button" class="btn btn-green" id="btnAddCert">+ إصدار مستخلص جديد</button>'
    ));

    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'رقم المستخلص', key: 'no', fmt: function (val) { return '<b class="mono">' + KX.esc(val) + '</b>'; } },
        { label: 'المشروع', key: 'projectName', fmt: function (val) { return '<b>' + KX.esc(val) + '</b>'; } },
        { label: 'النوع', key: 'kind', fmt: function (val) { return UI.badge(val, 'blue'); } },
        { label: 'نسبة الإنجاز %', cls: 'num', key: 'pct', fmt: function (val) { return val + '%'; } },
        { label: 'قيمة المستخلص', cls: 'num', key: 'amount', fmt: function (val) { return '<b>' + KX.money(val || 0) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (val) { return KX.dateAr(val); } },
        {
          label: 'طباعة',
          cls: 'num',
          actions: function (r) {
            return [{
              icon: '🖨️',
              label: 'طباعة المستخلص',
              onClick: function () {
                UI.printDoc('مستخلص أعمال رقم ' + r.no,
                  '<div class="meta"><div>المشروع: <b>' + KX.esc(r.projectName) + '</b></div><div>نوع المستخلص: <b>' + KX.esc(r.kind) + '</b></div><div>نسبة الإنجاز: <b>' + r.pct + '%</b></div></div>' +
                  '<div style="font-size:15px;font-weight:900;margin-top:12px;">صافي قيمة المستخلص المستحقة: ' + KX.money(r.amount) + '</div>'
                );
              }
            }];
          }
        }
      ],
      rows: v.certificates,
      emptyMsg: 'لا توجد مستخلصات صادرة بعد'
    }) + '</div>'));

    document.getElementById('btnAddCert').onclick = async function () {
      if (!v.projects.length) return UI.toast('أضف مشروعاً أولاً من شاشة المشاريع', 'warn');
      await UI.formModal({
        title: '+ إصدار مستخلص أعمال جديد',
        fields: [
          { name: 'projectId', label: 'المشروع', type: 'select', options: v.projects.map(function (p) { return { value: p.id, label: p.code + ' — ' + p.name }; }) },
          { name: 'kind', label: 'نوع المستخلص', type: 'select', options: [{ value: 'مستخلص جاري', label: 'مستخلص جاري' }, { value: 'مستخلص ختامي', label: 'مستخلص ختامي' }] },
          { name: 'pct', label: 'نسبة الإنجاز %', type: 'number', value: 25, min: 1, max: 100 },
          { name: 'amount', label: 'صافي قيمة المستخلص', type: 'number', required: true, min: 1 }
        ],
        submitLabel: 'اعتماد المستخلص وترحيل القيد',
        onSubmit: async function (vals) {
          const prj = v.projects.find(function (p) { return p.id === vals.projectId; });
          const amt = Number(vals.amount) || 0;
          const certNo = 'CERT-' + String(1001 + v.certificates.length);
          if (prj) {
            prj.billed = KX.round2((Number(prj.billed) || 0) + amt);
            if (vals.kind === 'مستخلص ختامي') prj.status = 'مكتمل';
          }
          v.certificates.unshift({
            id: KX.uid('crt'),
            no: certNo,
            projectId: vals.projectId,
            projectName: prj ? prj.name : 'مشروع',
            kind: vals.kind,
            pct: Number(vals.pct) || 0,
            amount: amt,
            date: KX.today()
          });
          await saveVerticalState(v);
          await postVerticalJournalAndCash({
            ref: certNo,
            desc: 'اعتماد مستخلص أعمال (' + (prj ? prj.name : '') + ') رقم ' + certNo,
            amount: amt,
            addToCash: true
          });
          UI.toast('✅ تم اعتماد المستخلص وترحيل القيد المحاسبي والخزينة', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ==========================================================================
     2. إدارة المدارس والأكاديميات
     ========================================================================== */
  PAGES.edu_students = async function (root) {
    const v = await getVerticalState();
    root.appendChild(UI.pageHeader(
      'إدارة المدارس والأكاديميات — سجل الطلاب',
      '🎓',
      '',
      '<button type="button" class="btn btn-green" id="btnAddStu">+ تسجيل طالب جديد</button>'
    ));

    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'كود الطالب', key: 'code', fmt: function (val) { return '<b class="mono">' + KX.esc(val) + '</b>'; } },
        { label: 'اسم الطالب', key: 'name', fmt: function (val) { return '<b>' + KX.esc(val) + '</b>'; } },
        { label: 'المرحلة / الصف', key: 'grade' },
        { label: 'ولي الأمر والهاتف', fmt: function (r) { return KX.esc(r.guardian || '—') + '<div class="form-hint mono">' + KX.esc(r.phone || '') + '</div>'; } },
        { label: 'الرسوم المقررة', cls: 'num', key: 'totalFee', fmt: function (val) { return KX.money(val || 0); } },
        { label: 'المسدد', cls: 'num', key: 'paidFee', fmt: function (val) { return '<b class="text-green">' + KX.money(val || 0) + '</b>'; } },
        { label: 'المتبقي', cls: 'num', fmt: function (r) {
          const rem = KX.round2((Number(r.totalFee) || 0) - (Number(r.paidFee) || 0));
          return rem > 0 ? ('<b class="text-red">' + KX.money(rem) + '</b>') : UI.badge('مسدد بالكامل', 'green');
        } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            return [
              {
                icon: '💵',
                label: 'تحصيل قسط / رسوم دراسية',
                onClick: async function () {
                  await UI.formModal({
                    title: '💵 تحصيل رسوم للطالب: ' + r.name,
                    fields: [
                      { name: 'amount', label: 'المبلغ المحصل', type: 'number', required: true, min: 1 },
                      { name: 'term', label: 'البيان', value: 'قسط رسوم دراسية' }
                    ],
                    submitLabel: 'اعتماد التحصيل وترحيل الخزينة',
                    onSubmit: async function (vals) {
                      const amt = Number(vals.amount) || 0;
                      const feeNo = 'FEE-' + String(1001 + v.tuitionFees.length);
                      r.paidFee = KX.round2((Number(r.paidFee) || 0) + amt);
                      v.tuitionFees.unshift({
                        id: KX.uid('fee'),
                        no: feeNo,
                        studentName: r.name,
                        grade: r.grade,
                        term: vals.term,
                        amount: amt,
                        date: KX.today()
                      });
                      await saveVerticalState(v);
                      await postVerticalJournalAndCash({
                        ref: feeNo,
                        desc: 'تحصيل رسوم دراسية للطالب: ' + r.name + ' (' + vals.term + ')',
                        amount: amt,
                        addToCash: true
                      });
                      UI.toast('✅ تم تحصيل الرسوم وإضافتها للخزينة والحسابات', 'success');
                      KX.App.refresh();
                    }
                  });
                }
              },
              { divider: true },
              {
                icon: '🗑️',
                label: 'حذف',
                danger: true,
                onClick: async function () {
                  v.students = v.students.filter(function (x) { return x.id !== r.id; });
                  await saveVerticalState(v);
                  KX.App.refresh();
                }
              }
            ];
          }
        }
      ],
      rows: v.students,
      emptyMsg: 'لا يوجد طلاب مسجلون بعد — اضغط «+ تسجيل طالب جديد»'
    }) + '</div>'));

    document.getElementById('btnAddStu').onclick = async function () {
      await UI.formModal({
        title: '+ تسجيل طالب جديد',
        fields: [
          { name: 'name', label: 'اسم الطالب رباعي', required: true },
          { name: 'grade', label: 'المرحلة / الصف الدراسي', required: true },
          { name: 'guardian', label: 'اسم ولي الأمر', required: true },
          { name: 'phone', label: 'رقم هاتف ولي الأمر' },
          { name: 'totalFee', label: 'إجمالي المصروفات الدراسية السنوية', type: 'number', value: 15000, min: 0 }
        ],
        submitLabel: 'حفظ بيانات الطالب',
        onSubmit: async function (vals) {
          v.students.unshift({
            id: KX.uid('stu'),
            code: 'STD-' + String(1001 + v.students.length),
            name: vals.name,
            grade: vals.grade,
            guardian: vals.guardian,
            phone: vals.phone || '',
            totalFee: Number(vals.totalFee) || 0,
            paidFee: 0
          });
          await saveVerticalState(v);
          UI.toast('✅ تم تسجيل الطالب بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  PAGES.edu_fees = async function (root) {
    const v = await getVerticalState();
    const totalCollected = KX.sum(v.tuitionFees.map(function (f) { return Number(f.amount || 0); }));
    root.appendChild(UI.pageHeader('إيصالات تحصيل الرسوم الدراسية', '🧾'));
    root.appendChild(UI.el('<div class="kpi-row" style="grid-template-columns:repeat(2,1fr);">' +
      UI.stat('إجمالي الرسوم المحصلة', KX.money(totalCollected), 'c-green') +
      UI.stat('عدد الإيصالات الصادرة', String(v.tuitionFees.length), 'c-cyan') +
    '</div>'));
    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'رقم الإيصال', key: 'no', fmt: function (val) { return '<b class="mono">' + KX.esc(val) + '</b>'; } },
        { label: 'اسم الطالب', key: 'studentName', fmt: function (val) { return '<b>' + KX.esc(val) + '</b>'; } },
        { label: 'الصف', key: 'grade' },
        { label: 'البيان', key: 'term' },
        { label: 'المبلغ', cls: 'num', key: 'amount', fmt: function (val) { return '<b>' + KX.money(val || 0) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (val) { return KX.dateAr(val); } }
      ],
      rows: v.tuitionFees,
      emptyMsg: 'لا توجد إيصالات رسوم دراسية محصلة بعد'
    }) + '</div>'));
  };

  /* ==========================================================================
     3. إدارة العيادات والمراكز الطبية
     ========================================================================== */
  PAGES.med_patients = async function (root) {
    const v = await getVerticalState();
    root.appendChild(UI.pageHeader(
      'إدارة العيادات والمراكز الطبية — ملفات المرضى',
      '🏥',
      '',
      '<button type="button" class="btn btn-green" id="btnAddPat">+ ملف مريض جديد</button>'
    ));

    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'رقم الملف', key: 'code', fmt: function (val) { return '<b class="mono">' + KX.esc(val) + '</b>'; } },
        { label: 'اسم المريض', key: 'name', fmt: function (val) { return '<b>' + KX.esc(val) + '</b>'; } },
        { label: 'رقم الهاتف', key: 'phone', fmt: function (val) { return '<span class="mono">' + KX.esc(val || '—') + '</span>'; } },
        { label: 'العمر / الجنس', fmt: function (r) { return (r.age || '—') + ' سنة • ' + (r.gender || '—'); } },
        { label: 'ملاحظات طبية', key: 'notes', fmt: function (val) { return KX.esc(val || '—'); } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            return [{
              icon: '🩺',
              label: 'تسجيل كشف / خدمة طبية',
              onClick: async function () {
                await UI.formModal({
                  title: '🩺 تسجيل كشف طبي للمريض: ' + r.name,
                  fields: [
                    { name: 'doctorName', label: 'الطبيب المعالج', required: true },
                    { name: 'service', label: 'الخدمة الطبية', value: 'كشف طبي' },
                    { name: 'fee', label: 'قيمة الكشف / الخدمة', type: 'number', value: 300, min: 0 },
                    { name: 'doctorPct', label: 'نسبة الطبيب %', type: 'number', value: 50, min: 0, max: 100 },
                    { name: 'rx', label: 'التشخيص / الروشتة الطبية', type: 'text' }
                  ],
                  submitLabel: 'حفظ الكشف وترحيل الخزينة',
                  onSubmit: async function (vals) {
                    const fee = Number(vals.fee) || 0;
                    const docShare = KX.round2(fee * ((Number(vals.doctorPct) || 0) / 100));
                    const medNo = 'MED-' + String(1001 + v.visits.length);
                    v.visits.unshift({
                      id: KX.uid('vis'),
                      no: medNo,
                      patientName: r.name,
                      doctorName: vals.doctorName,
                      service: vals.service,
                      fee: fee,
                      doctorShare: docShare,
                      rx: vals.rx || '',
                      date: KX.today()
                    });
                    await saveVerticalState(v);
                    await postVerticalJournalAndCash({
                      ref: medNo,
                      desc: 'إيراد كشف طبي للمريض: ' + r.name + ' (' + vals.doctorName + ')',
                      amount: fee,
                      addToCash: true
                    });
                    UI.toast('✅ تم تسجيل الكشف وإضافة الإيراد للخزينة والحسابات', 'success');
                    KX.App.navigate('med_visits');
                  }
                });
              }
            }];
          }
        }
      ],
      rows: v.patients,
      emptyMsg: 'لا توجد ملفات مرضى مسجلة بعد — اضغط «+ ملف مريض جديد»'
    }) + '</div>'));

    document.getElementById('btnAddPat').onclick = async function () {
      await UI.formModal({
        title: '+ فتح ملف مريض جديد',
        fields: [
          { name: 'name', label: 'اسم المريض', required: true },
          { name: 'phone', label: 'رقم الهاتف', required: true },
          { name: 'age', label: 'العمر', type: 'number', value: 30 },
          { name: 'gender', label: 'الجنس', type: 'select', options: [{ value: 'ذكر', label: 'ذكر' }, { value: 'أنثى', label: 'أنثى' }] },
          { name: 'notes', label: 'التاريخ المرضي / الحساسية' }
        ],
        submitLabel: 'حفظ ملف المريض',
        onSubmit: async function (vals) {
          v.patients.unshift({
            id: KX.uid('pat'),
            code: 'PAT-' + String(1001 + v.patients.length),
            name: vals.name,
            phone: vals.phone,
            age: vals.age,
            gender: vals.gender,
            notes: vals.notes || ''
          });
          await saveVerticalState(v);
          UI.toast('✅ تم فتح ملف المريض بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  PAGES.med_visits = async function (root) {
    const v = await getVerticalState();
    const totFees = KX.sum(v.visits.map(function (x) { return Number(x.fee || 0); }));
    const totDoc = KX.sum(v.visits.map(function (x) { return Number(x.doctorShare || 0); }));
    root.appendChild(UI.pageHeader('فواتير الكشوفات ونسب الأطباء', '🩺'));
    root.appendChild(UI.el('<div class="kpi-row" style="grid-template-columns:repeat(3,1fr);">' +
      UI.stat('إجمالي إيرادات العيادة', KX.money(totFees), 'c-green') +
      UI.stat('مستحقات ونسب الأطباء', KX.money(totDoc), 'c-amber') +
      UI.stat('صافي دخل المركز', KX.money(KX.round2(totFees - totDoc)), 'c-cyan') +
    '</div>'));
    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'رقم الكشف', key: 'no', fmt: function (val) { return '<b class="mono">' + KX.esc(val) + '</b>'; } },
        { label: 'المريض', key: 'patientName', fmt: function (val) { return '<b>' + KX.esc(val) + '</b>'; } },
        { label: 'الطبيب', key: 'doctorName' },
        { label: 'الخدمة', key: 'service' },
        { label: 'قيمة الكشف', cls: 'num', key: 'fee', fmt: function (val) { return '<b>' + KX.money(val || 0) + '</b>'; } },
        { label: 'نسبة الطبيب', cls: 'num', key: 'doctorShare', fmt: function (val) { return KX.money(val || 0); } },
        { label: 'التاريخ', key: 'date', fmt: function (val) { return KX.dateAr(val); } }
      ],
      rows: v.visits,
      emptyMsg: 'لا توجد كشوفات مسجلة بعد'
    }) + '</div>'));
  };
  /* ==========================================================================
     4. المساعد الذكي الاستراتيجي للتنبؤ بالميزانيات وخطط العمل والسيولة
     ========================================================================== */
  PAGES.ai_copilot = async function (root) {
    root.appendChild(UI.pageHeader(
      'المساعد الذكي الاستراتيجي والمالي',
      '🤖',
      '',
      '<div class="flex-row" style="gap:8px;">' +
        '<button type="button" class="btn btn-outline btn-sm" id="aiPrintPlanBtn">🖨️ طباعة الخطة والميزانية</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="aiPdfPlanBtn">📥 تصدير PDF</button>' +
      '</div>'
    ));

    const plannerCard = UI.el(
      '<div class="card" style="margin-bottom:14px;border-color:var(--primary);background:linear-gradient(135deg,#ffffff 0%,#f8fafc 100%);">' +
        '<div class="card-title" style="color:var(--primary-600);">🔮 محرك التنبؤ المالي وخطة العمل التنفيذية والسيولة المطلوبة</div>' +
        '<div class="form-grid" style="grid-template-columns:repeat(4,1fr);align-items:end;">' +
          '<div class="form-group">' +
            '<label class="req">الفترة الزمنية للتنبؤ (بالأشهر)</label>' +
            '<select class="form-control" id="aiHorizonMonths" style="font-weight:800;">' +
              '<option value="3">3 أشهر قادمة (ربع سنوي)</option>' +
              '<option value="6" selected>6 أشهر قادمة (نصف سنوي)</option>' +
              '<option value="12">12 شهراً قادماً (سنة مالية)</option>' +
              '<option value="24">24 شهراً قادماً (سنتان)</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-group">' +
            '<label>معدل نمو المبيعات المستهدف شهرياً %</label>' +
            '<input type="number" class="form-control" id="aiGrowthPct" value="8" min="-50" max="200">' +
          '</div>' +
          '<div class="form-group">' +
            '<label>احتياطي أمان السيولة المطلوب (أشهر تشغيل)</label>' +
            '<select class="form-control" id="aiSafetyMonths">' +
              '<option value="1">شهر واحد تشغيل</option>' +
              '<option value="2" selected>شهران تشغيل (موصى به)</option>' +
              '<option value="3">3 أشهر تشغيل (تحوط عالٍ)</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-group">' +
            '<button type="button" class="btn btn-green" id="aiRunForecastBtn" style="width:100%;padding:10px;">🚀 توليد الميزانية وخطة العمل</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    root.appendChild(plannerCard);

    const reportHost = UI.el('<div id="aiForecastReportArea"></div>');
    root.appendChild(reportHost);

    async function buildForecastAndActionPlan() {
      const horizon = Number(document.getElementById('aiHorizonMonths').value) || 6;
      const growthRate = (Number(document.getElementById('aiGrowthPct').value) || 0) / 100;
      const safetyMonths = Number(document.getElementById('aiSafetyMonths').value) || 2;

      const sales = (await KX.DB.all('salesDocs')).filter(function (d) { return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد'; });
      const purchases = (await KX.DB.all('purchases')).filter(function (d) { return d.kind === 'purchase' && d.status === 'معتمد'; });
      const expenses = await KX.DB.all('expenses');
      const partners = await KX.DB.all('partners');
      const prods = await KX.DB.all('products');
      const trs = await KX.DB.all('treasuries');
      const employees = await KX.DB.all('employees');

      const totalHistSales = KX.sum(sales.map(function (d) { return Number(d.totals && d.totals.total) || 0; }));
      const totalHistPurch = KX.sum(purchases.map(function (d) { return Number(d.totals && d.totals.total) || 0; }));
      const totalHistExp = KX.sum(expenses.map(function (e) { return Number(e.amount) || 0; }));
      const monthlyPayroll = KX.sum(employees.filter(function (e) { return e.active !== false; }).map(function (e) { return Number(e.basicSalary || e.salary || 0); }));

      const activeMonthsCount = Math.max(1, new Set(sales.map(function (d) { return KX.monthOf(d.date); })).size);
      const baseMonthlyRev = totalHistSales > 0 ? KX.round2(totalHistSales / activeMonthsCount) : 50000;
      const baseMonthlyCost = KX.round2(((totalHistPurch + totalHistExp) / activeMonthsCount) + monthlyPayroll) || 35000;

      const currentCash = KX.sum(trs.map(function (t) { return Number(t.balance || 0); }));
      const totalAR = KX.sum(partners.filter(function (p) { return p.kind === 'customer'; }).map(function (p) { return Math.max(0, Number(p.balance) || 0); }));
      const totalAP = KX.sum(partners.filter(function (p) { return p.kind === 'supplier'; }).map(function (p) { return Math.max(0, Number(p.balance) || 0); }));
      const lowStockCount = prods.filter(function (p) { return p.active !== false && Number(p.qtyAll) <= Number(p.minQty); }).length;

      const labels = [], projRevArr = [], projCostArr = [], projNetArr = [], rows = [];
      let cumRev = 0, cumCost = 0, cumNet = 0;

      for (let i = 1; i <= horizon; i++) {
        const dt = new Date();
        dt.setMonth(dt.getMonth() + i);
        const mLabel = dt.toISOString().slice(0, 7);
        const factor = Math.pow(1 + growthRate, i - 1);
        const mRev = KX.round2(baseMonthlyRev * factor);
        const mCost = KX.round2(baseMonthlyCost * (1 + (growthRate * 0.55 * (i - 1))));
        const mNet = KX.round2(mRev - mCost);

        cumRev = KX.round2(cumRev + mRev);
        cumCost = KX.round2(cumCost + mCost);
        cumNet = KX.round2(cumNet + mNet);

        labels.push(mLabel);
        projRevArr.push(mRev);
        projCostArr.push(mCost);
        projNetArr.push(mNet);
        rows.push({ month: mLabel, rev: mRev, cost: mCost, net: mNet, cumNet: cumNet });
      }

      const avgFutureMonthlyOutflow = KX.round2(cumCost / horizon);
      const requiredSafetyLiquidity = KX.round2((avgFutureMonthlyOutflow * safetyMonths) + totalAP);
      const liquidityGap = KX.round2(Math.max(0, requiredSafetyLiquidity - currentCash));

      const actionItems = [];
      if (liquidityGap > 0) {
        actionItems.push({
          priority: 'عاجل 🔴',
          area: 'إدارة السيولة والتمويل',
          action: 'توفير سيولة إضافية بقيمة ' + KX.money(liquidityGap) + ' لتغطية ' + safetyMonths + ' أشهر تشغيل + مستحقات الموردين (' + KX.money(totalAP) + ').',
          impact: 'تأمين استقرار التدفقات النقدية ومنع أي تعثر تشغيلي'
        });
      } else {
        actionItems.push({
          priority: 'ممتاز 🟢',
          area: 'فائض السيولة والاستثمار',
          action: 'السيولة الحالية (' + KX.money(currentCash) + ') تغطي احتياطي الأمان بالكامل؛ يُنصح بتوجيه الفائض لشراء مخزون سريع الدوران بخصم كمية.',
          impact: 'زيادة هامش الربح الإجمالي بنسبة 4% إلى 7%'
        });
      }

      if (totalAR > 0) {
        const targetCollect = KX.round2(totalAR * 0.65);
        actionItems.push({
          priority: 'مرتفع 🟠',
          area: 'تحصيل مديونيات العملاء',
          action: 'جدولة تحصيل 65% من مستحقات العملاء الحالية (' + KX.money(targetCollect) + ' من أصل ' + KX.money(totalAR) + ') خلال أول 30 يوماً عبر تقديم خصم تعجيل دفع 2%.',
          impact: 'ضخ سيولة فورية تغطي ' + Math.min(100, Math.round((targetCollect / Math.max(1, avgFutureMonthlyOutflow)) * 100)) + '% من مصروفات الشهر القادم'
        });
      }

      if (lowStockCount > 0) {
        actionItems.push({
          priority: 'مهم 🟡',
          area: 'سلاسل الإمداد والمخزون',
          action: 'إصدار أوامر شراء فورية لعدد (' + lowStockCount + ') صنف وصل لحد إعادة الطلب لتجنب ضياع فرص بيعية خلال فترة النمو.',
          impact: 'الحفاظ على استمرارية المبيعات وتحقيق هدف النمو (' + (growthRate * 100).toFixed(0) + '%)'
        });
      }

      actionItems.push({
        priority: 'استراتيجي 🔵',
        area: 'ضبط المصروفات ورفع الربحية',
        action: 'مراجعة المصروفات التشغيلية الثابتة وربط حوافز فريق المبيعات بتحقيق إيراد شهري مستهدف قدره ' + KX.money(KX.round2(cumRev / horizon)) + '.',
        impact: 'تحقيق صافي ربح تراكمي متوقع قدره ' + KX.money(cumNet) + ' بنهاية الـ ' + horizon + ' أشهر'
      });

      reportHost.innerHTML =
        '<div class="kpi-row" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px;">' +
          UI.stat('الإيرادات المتوقعة (' + horizon + ' أشهر)', KX.money(cumRev), 'c-green', 'نمو مستهدف ' + (growthRate * 100) + '%') +
          UI.stat('الميزانية التقديرية للتكاليف', KX.money(cumCost), 'c-amber', 'شاملة الرواتب والمشتريات') +
          UI.stat('صافي الربح التراكمي المتوقع', KX.money(cumNet), cumNet >= 0 ? 'c-cyan' : 'c-red') +
          UI.stat('السيولة المطلوبة لتأمين الفترة', KX.money(requiredSafetyLiquidity), liquidityGap > 0 ? 'c-red' : 'c-green', liquidityGap > 0 ? ('فجوة: ' + KX.money(liquidityGap)) : 'مغطاة بالكامل ✅') +
        '</div>' +

        '<div class="grid-2" style="margin-bottom:14px;">' +
          '<div class="card"><div class="card-title">📊 الرسم البياني للميزانية المستقبلية (الإيرادات مقابل التكاليف)</div>' +
            UI.chart.bar(labels, [
              { label: 'الإيرادات المتوقعة', color: '#10b981', data: projRevArr },
              { label: 'التكاليف والمصروفات', color: '#f59e0b', data: projCostArr }
            ]) +
          '</div>' +
          '<div class="card"><div class="card-title">📈 منحنى صافي الربح الشهري المتوقع</div>' +
            UI.chart.bar(labels, [
              { label: 'صافي الربح الشهري', color: '#2563eb', data: projNetArr }
            ]) +
          '</div>' +
        '</div>' +

        '<div class="card" style="margin-bottom:14px;">' +
          '<div class="card-title">🧭 خطة العمل التنفيذية ونصائح تحسين الأوضاع والسيولة</div>' +
          UI.table({
            columns: [
              { label: 'الأولوية', key: 'priority', fmt: function (v) { return '<b>' + v + '</b>'; } },
              { label: 'المحور', key: 'area', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
              { label: 'الإجراء التنفيذي المقترح', key: 'action' },
              { label: 'الأثر المالي المتوقع', key: 'impact', fmt: function (v) { return '<span class="text-green"><b>' + KX.esc(v) + '</b></span>'; } }
            ],
            rows: actionItems
          }) +
        '</div>' +

        '<div class="card" style="padding:0;overflow:hidden;">' +
          '<div class="card-title" style="padding:14px 16px 0;">📅 جدول الميزانية التقديرية الشهرية (' + horizon + ' أشهر)</div>' +
          UI.table({
            columns: [
              { label: 'الشهر', key: 'month', fmt: function (v) { return '<b class="mono">' + v + '</b>'; } },
              { label: 'الإيرادات المتوقعة', cls: 'num', key: 'rev', fmt: function (v) { return '<b class="text-green">' + KX.money(v) + '</b>'; } },
              { label: 'التكاليف والمصروفات', cls: 'num', key: 'cost', fmt: function (v) { return KX.money(v); } },
              { label: 'صافي الربح الشهري', cls: 'num', key: 'net', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; } },
              { label: 'الربح التراكمي', cls: 'num', key: 'cumNet', fmt: function (v) { return '<b class="text-primary">' + KX.money(v) + '</b>'; } }
            ],
            rows: rows
          }) +
        '</div>';
    }

    document.getElementById('aiRunForecastBtn').onclick = buildForecastAndActionPlan;

    document.getElementById('aiPrintPlanBtn').onclick = function () {
      const horizon = document.getElementById('aiHorizonMonths').value;
      UI.printDoc('خطة العمل التنفيذية والميزانية التقديرية (' + horizon + ' أشهر)', reportHost.innerHTML);
    };

    document.getElementById('aiPdfPlanBtn').onclick = function () {
      const horizon = document.getElementById('aiHorizonMonths').value;
      if (UI.downloadPdf) {
        UI.downloadPdf('خطة_العمل_والميزانية_المستقبلية_' + horizon + '_أشهر', reportHost.innerHTML);
      } else {
        UI.printDoc('خطة العمل التنفيذية والميزانية التقديرية (' + horizon + ' أشهر)', reportHost.innerHTML, { asPdf: true });
      }
    };

    const chatCard = UI.el(
      '<div class="card" style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">' +
        '<div class="card-title" style="margin:0;">💬 اسأل المساعد الذكي عن أي تفصيلة لحظية في منشأتك</div>' +
        '<div id="aiChatStream" style="min-height:130px;max-height:280px;overflow-y:auto;padding:12px;background:#f8fafc;border:1px solid var(--border);border-radius:10px;display:flex;flex-direction:column;gap:8px;">' +
          '<div style="align-self:flex-start;background:#ffffff;border:1px solid #bfdbfe;padding:10px 14px;border-radius:10px;max-width:85%;">🤖 اسألني عن: <b>نواقص المخزون</b>، <b>أكبر العملاء مديونية</b>، <b>مستحقات الموردين</b>، <b>رصيد الخزائن</b>، أو <b>أرباح المشاريع</b>.</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<input class="form-control" id="aiPromptInput" placeholder="اكتب سؤالك هنا..." style="flex:1;">' +
          '<button type="button" class="btn btn-primary" id="aiSendBtn">إرسال 🚀</button>' +
        '</div>' +
      '</div>'
    );
    root.appendChild(chatCard);

    const stream = document.getElementById('aiChatStream');
    const inp = document.getElementById('aiPromptInput');

    async function sendChat() {
      const q = inp.value.trim();
      if (!q) return;
      inp.value = '';
      stream.insertAdjacentHTML('beforeend', '<div style="align-self:flex-end;background:var(--primary);color:#fff;padding:8px 14px;border-radius:10px;max-width:80%;">' + KX.esc(q) + '</div>');

      const partners = await KX.DB.all('partners');
      const prods = await KX.DB.all('products');
      const trs = await KX.DB.all('treasuries');
      let reply = '✅ تم تحديث التنبؤ والميزانية أعلاه بناءً على أحدث بياناتك.';

      if (q.includes('مخزون') || q.includes('نواقص')) {
        const low = prods.filter(function (p) { return p.active !== false && Number(p.qtyAll) <= Number(p.minQty); });
        reply = low.length
          ? ('⚠️ يوجد <b>' + low.length + '</b> صنف تحت حد الطلب: ' + low.slice(0, 6).map(function (p) { return p.name + ' (' + p.qtyAll + ')'; }).join('، '))
          : '✅ المخزون متوازن ولا توجد نواقص حالياً.';
      } else if (q.includes('عملاء') || q.includes('مديونية')) {
        const ar = KX.sum(partners.filter(function (p) { return p.kind === 'customer'; }).map(function (p) { return Math.max(0, Number(p.balance) || 0); }));
        reply = '👥 إجمالي مديونيات العملاء المستحقة حالياً: <b>' + KX.money(ar) + '</b>.';
      } else if (q.includes('مورد')) {
        const ap = KX.sum(partners.filter(function (p) { return p.kind === 'supplier'; }).map(function (p) { return Math.max(0, Number(p.balance) || 0); }));
        reply = '🏭 إجمالي مستحقات الموردين الحالية: <b>' + KX.money(ap) + '</b>.';
      } else if (q.includes('خزائن') || q.includes('سيولة') || q.includes('بنوك')) {
        const cash = KX.sum(trs.map(function (t) { return Number(t.balance || 0); }));
        reply = '💰 إجمالي السيولة المتاحة بالخزائن والبنوك: <b>' + KX.money(cash) + '</b>.';
      }

      stream.insertAdjacentHTML('beforeend', '<div style="align-self:flex-start;background:#ffffff;border:1px solid #bfdbfe;padding:10px 14px;border-radius:10px;max-width:85%;">' + reply + '</div>');
      stream.scrollTop = stream.scrollHeight;
    }

    document.getElementById('aiSendBtn').onclick = sendChat;
    inp.onkeydown = function (e) { if (e.key === 'Enter') sendChat(); };

    await buildForecastAndActionPlan();
  };

  /* ==========================================================================
     5. إدارة التطبيقات، الصلاحيات، الكوتا، وإقفال الفترات المالية (Fiscal Period Lock)
     ========================================================================== */
  const CONFIGURABLE_MODULES = [
    { key: 'المبيعات', title: 'المبيعات والفواتير', icon: '💼' },
    { key: 'نقاط البيع', title: 'نقاط البيع', icon: '🛒' },
    { key: 'التصنيع', title: 'التصنيع وخطوط الإنتاج', icon: '🛠️' },
    { key: 'المقاولات والمشاريع', title: 'المقاولات والمشاريع ومراكز التكلفة', icon: '🏗️' },
    { key: 'المدارس والأكاديميات', title: 'إدارة المدارس والأكاديميات', icon: '🎓' },
    { key: 'العيادات والمراكز الطبية', title: 'إدارة العيادات والمراكز الطبية', icon: '🏥' },
    { key: 'العملاء', title: 'العملاء وبرامج الولاء', icon: '🤝' },
    { key: 'المخزون', title: 'المخزون والمستودعات', icon: '📦' },
    { key: 'المشتريات', title: 'المشتريات والموردون', icon: '🚚' },
    { key: 'المالية', title: 'المالية والخزائن', icon: '💰' },
    { key: 'الحسابات العامة', title: 'الحسابات العامة وقيود اليومية', icon: '📒' },
    { key: 'دورة الشيكات', title: 'دورة الشيكات', icon: '🧾' },
    { key: 'الموظفين', title: 'الموظفين والصلاحيات', icon: '👔' },
    { key: 'الحضور والانصراف', title: 'الحضور والانصراف والبصمة', icon: '⏰' },
    { key: 'الهيكل التنظيمي', title: 'الهيكل التنظيمي والفروع', icon: '🏛️' },
    { key: 'المرتبات', title: 'المرتبات والأجور', icon: '💵' },
    { key: 'الأسطول والمركبات', title: 'الأسطول والمركبات', icon: '🚛' },
    { key: 'التسويق والمتجر', title: 'التسويق والمتجر الإلكتروني', icon: '📣' },
    { key: 'التقارير', title: 'التقارير المحورية والضرائب', icon: '📊' },
    { key: 'القوالب', title: 'قوالب الطباعة', icon: '🖨️' }
  ];

  PAGES.app_modules = async function (root) {
    const s = await KX.DB.getSettings();
    const disabledModules = s.disabledModules || {};
    const userModuleAccess = s.userModuleAccess || {};
    const userBranchAccess = s.userBranchAccess || {};
    const quota = Object.assign({
      planName: 'الباقة الأساسية (Starter)',
      maxUsers: 1,
      maxBranches: 1,
      maxWarehouses: 5
    }, s.planQuota || {});

    const branches = await KX.DB.all('branches');
    const warehouses = await KX.DB.all('warehouses');
    const usersCount = Object.keys(userBranchAccess).length || 1;

    root.appendChild(UI.pageHeader('إدارة التطبيقات، الصلاحيات، وإقفال الفترات المالية', '🧩'));

    root.appendChild(UI.el(
      '<div class="card" style="margin-bottom:14px;border-color:#f59e0b;background:#fffbeb;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
          '<div>' +
            '<div class="card-title" style="margin:0;color:#92400e;">🔒 إقفال الفترة المالية والمحاسبية (Fiscal Period Lock)</div>' +
            '<div style="font-size:.82rem;color:#78350f;margin-top:4px;">يمنع تعديل أو إضافة أي فواتير أو قيود يومية بتاريخ يسبق أو يساوي تاريخ الإقفال المحدد لحماية الإقرارات الضريبية.</div>' +
          '</div>' +
          '<div class="flex-row" style="gap:8px;">' +
            '<input type="date" class="form-control" id="inpFiscalLockDate" value="' + KX.esc(s.fiscalLockDate || '') + '">' +
            '<button type="button" class="btn btn-primary btn-sm" id="btnSaveFiscalLock">💾 حفظ تاريخ الإقفال</button>' +
            (s.fiscalLockDate ? '<button type="button" class="btn btn-outline btn-sm" id="btnClearFiscalLock">🔓 فتح الفترة</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>'
    ));

    document.getElementById('btnSaveFiscalLock').onclick = async function () {
      const dt = document.getElementById('inpFiscalLockDate').value;
      await KX.DB.saveSettings({ fiscalLockDate: dt });
      await KX.DB.audit('fiscal_lock', 'تحديث تاريخ إقفال الفترة المالية إلى: ' + (dt || 'مفتوح'));
      UI.toast(dt ? ('🔒 تم إقفال الفترة المالية حتى تاريخ ' + dt) : '🔓 تم إلغاء قفل الفترة المالية', 'success');
      KX.App.refresh();
    };
    if (document.getElementById('btnClearFiscalLock')) {
      document.getElementById('btnClearFiscalLock').onclick = async function () {
        await KX.DB.saveSettings({ fiscalLockDate: '' });
        UI.toast('🔓 تم فتح الفترة المالية بنجاح', 'success');
        KX.App.refresh();
      };
    }

    root.appendChild(UI.el(
      '<div class="card" style="margin-bottom:14px;border-color:var(--primary);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">' +
          '<div class="card-title" style="margin:0;">📊 استهلاك وحدود الباقة الحالية: <span class="badge blue">' + KX.esc(quota.planName) + '</span></div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btnQuotaUpgrade">➕ ترقية الباقة أو شراء إضافات</button>' +
        '</div>' +
        '<div class="kpi-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:0;">' +
          UI.stat('المستخدمون', usersCount + ' / ' + quota.maxUsers, usersCount >= quota.maxUsers ? 'c-red' : 'c-green', 'مستخدم إضافي: 100 EGP/شهر') +
          UI.stat('الفروع', branches.length + ' / ' + quota.maxBranches, branches.length > quota.maxBranches ? 'c-red' : 'c-cyan', 'فرع إضافي: 150 EGP/شهر') +
          UI.stat('المخازن', warehouses.length + ' / ' + quota.maxWarehouses, warehouses.length >= quota.maxWarehouses ? 'c-amber' : 'c-violet', 'أول 5 مخازن مجاناً • الإضافي 50 EGP') +
        '</div>' +
      '</div>'
    ));
    document.getElementById('btnQuotaUpgrade').onclick = function () { KX.App.openUpgradeModal(); };

    const modCard = UI.el(
      '<div class="card" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<div class="card-title" style="margin:0;">🎛️ تفعيل أو إخفاء الموديولات</div>' +
          '<button type="button" class="btn btn-green btn-sm" id="btnSaveModVis">💾 حفظ وتطبيق</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;">' +
          CONFIGURABLE_MODULES.map(function (m) {
            const isEnabled = disabledModules[m.key] !== true;
            return '<label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:' + (isEnabled ? '#f8fafc' : '#fef2f2') + ';cursor:pointer;">' +
              '<span>' + m.icon + ' <b>' + KX.esc(m.title) + '</b></span>' +
              '<input type="checkbox" class="mod-vis-chk" data-mod="' + KX.esc(m.key) + '"' + (isEnabled ? ' checked' : '') + '>' +
            '</label>';
          }).join('') +
        '</div>' +
      '</div>'
    );
    root.appendChild(modCard);

    document.getElementById('btnSaveModVis').onclick = async function () {
      const nextDisabled = {};
      modCard.querySelectorAll('.mod-vis-chk').forEach(function (chk) {
        if (!chk.checked) nextDisabled[chk.getAttribute('data-mod')] = true;
      });
      await KX.DB.saveSettings({ disabledModules: nextDisabled });
      UI.toast('✅ تم تحديث الموديولات المفعّلة', 'success');
      setTimeout(function () { window.location.reload(); }, 500);
    };

    const userEmails = Object.keys(userBranchAccess);
    const usrCard = UI.el(
      '<div class="card">' +
        '<div class="card-title">🔐 تخصيص الموديولات المسموحة لمستخدم محدد</div>' +
        (userEmails.length === 0
          ? '<div class="table-empty">لا يوجد مستخدمون فرعيون مضافون بعد — أضف مستخدماً من شاشة «إدارة أدوار الموظفين والفروع» أولاً.</div>'
          : '<div class="form-grid" style="margin-bottom:12px;">' +
              '<div class="form-group"><label>اختر المستخدم</label><select class="form-control" id="selModUser">' +
                userEmails.map(function (em) { return '<option value="' + KX.esc(em) + '">' + KX.esc((userBranchAccess[em].fullName || em) + ' (' + em + ')') + '</option>'; }).join('') +
              '</select></div>' +
            '</div>' +
            '<div id="userModCheckboxes" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-bottom:12px;"></div>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btnSaveUserMods">💾 حفظ صلاحيات موديولات هذا المستخدم</button>') +
      '</div>'
    );
    root.appendChild(usrCard);

    if (userEmails.length > 0) {
      const selUser = document.getElementById('selModUser');
      const box = document.getElementById('userModCheckboxes');

      function renderUserMods() {
        const em = selUser.value;
        const allowedList = userModuleAccess[em];
        box.innerHTML = CONFIGURABLE_MODULES.map(function (m) {
          const checked = !allowedList || allowedList.includes(m.key);
          return '<label class="check-line" style="padding:7px 10px;border:1px solid var(--border);border-radius:8px;">' +
            '<input type="checkbox" class="umod-chk" value="' + KX.esc(m.key) + '"' + (checked ? ' checked' : '') + '> ' +
            '<span>' + m.icon + ' ' + KX.esc(m.title) + '</span>' +
          '</label>';
        }).join('');
      }
      renderUserMods();
      selUser.onchange = renderUserMods;

      document.getElementById('btnSaveUserMods').onclick = async function () {
        const em = selUser.value;
        const chosen = Array.from(box.querySelectorAll('.umod-chk:checked')).map(function (c) { return c.value; });
        userModuleAccess[em] = chosen;
        await KX.DB.saveSettings({ userModuleAccess: userModuleAccess });
        UI.toast('✅ تم حفظ الموديولات المخصصة للمستخدم ' + em, 'success');
      };
    }
  };

  async function applySidebarModuleFilter() {
    const nav = document.getElementById('sidebarNav');
    if (!nav || !KX.DB) return;
    const s = await KX.DB.getSettings();
    const disabled = s.disabledModules || {};
    const userModsMap = s.userModuleAccess || {};
    const userKey = (KX.Cloud && KX.Cloud.getSession && KX.Cloud.getSession()?.user?.email) || (KX.session && KX.session.username);
    const isAdminOrOwner = KX.session && (KX.session.role === 'owner' || KX.session.role === 'admin');
    const userAllowed = (!isAdminOrOwner && userKey && userModsMap[userKey]) ? userModsMap[userKey] : null;

    nav.querySelectorAll('.sb-acc-group').forEach(function (grp) {
      const titleSpan = grp.querySelector('.acc-left span:last-child');
      if (!titleSpan) return;
      const grpName = titleSpan.textContent.trim();
      const hiddenByOrg = disabled[grpName] === true;
      const hiddenByUser = userAllowed && !userAllowed.includes(grpName);
      if (hiddenByOrg || hiddenByUser) {
        grp.style.display = 'none';
      }
    });
  }

  const origPut = KX.DB && KX.DB.put;
  if (origPut) {
    KX.DB.put = async function (store, obj) {
      const s = await KX.DB.getSettings();

      const financialStores = ['salesDocs', 'purchases', 'journal', 'expenses', 'vouchers', 'checks'];
      if (financialStores.includes(store) && s.fiscalLockDate && obj && obj.date) {
        if (String(obj.date) <= String(s.fiscalLockDate)) {
          UI.toast('🔒 الفترة المالية مقفلة حتى تاريخ ' + s.fiscalLockDate + ' — لا يمكن تسجيل أو تعديل مستندات في هذه الفترة', 'error');
          throw new Error('الفترة المالية مقفلة محاسبياً');
        }
      }

      if (store === 'branches' || store === 'warehouses') {
        const quota = Object.assign({ maxUsers: 1, maxBranches: 1, maxWarehouses: 5 }, s.planQuota || {});
        const existing = await KX.DB.all(store);
        const isNew = !existing.some(function (x) { return x.id === obj.id; });
        if (isNew) {
          if (store === 'branches' && existing.length >= quota.maxBranches) {
            UI.toast('⚠️ وصلت للحد الأقصى للفروع في باقتك (' + quota.maxBranches + ' فرع) — أضف فرعاً إضافياً (150 EGP/شهر)', 'error');
            KX.App.openUpgradeModal();
            throw new Error('تجاوز حد الفروع المسموح به في الباقة');
          }
          if (store === 'warehouses' && existing.length >= quota.maxWarehouses) {
            UI.toast('⚠️ وصلت للحد الأقصى للمخازن المجانية (' + quota.maxWarehouses + ' مخازن) — أضف مخزناً إضافياً (50 EGP/شهر)', 'error');
            KX.App.openUpgradeModal();
            throw new Error('تجاوز حد المخازن المسموح به في الباقة');
          }
        }
      }

      return origPut.apply(this, arguments);
    };
  }

  const sbObserver = new MutationObserver(function () { applySidebarModuleFilter(); });
  document.addEventListener('DOMContentLoaded', function () {
    const nav = document.getElementById('sidebarNav');
    if (nav) sbObserver.observe(nav, { childList: true });
    setTimeout(applySidebarModuleFilter, 350);
  });
})();
