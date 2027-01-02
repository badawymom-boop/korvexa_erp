/* ============================================================================
   Korvexa Cloud ERP v20.2 — Specialized Industry Verticals Engine
   Full Module (Part 1 of 2):
   - Zero-Schema-Risk Storage (Uses existing KX.DB settings store cleanly)
   - 1. Hospitals & Medical Centers (Patients, Appointments, Prescriptions, Billing)
   - 2. Schools & Academies (Students, Classes, Tuition Installments & Receipts)
   - Auto-posts financial collections directly to Treasury & General Ledger
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;
  const Vert = (KX.Verticals = {});

  /* ============================================================
     SAFE STORAGE LAYER (Zero IndexedDB Version Bump Required)
     ============================================================ */
  Vert.loadBucket = async function (bucketKey, defaults) {
    const s = await KX.DB.getSettings();
    const store = s.verticalsData || {};
    return Object.assign({}, defaults, store[bucketKey] || {});
  };

  Vert.saveBucket = async function (bucketKey, data) {
    const s = await KX.DB.getSettings();
    const store = Object.assign({}, s.verticalsData || {});
    store[bucketKey] = data;
    await KX.DB.saveSettings({ verticalsData: store });
  };

  async function postRevenueToTreasury(amount, ref, memo) {
    const val = KX.round2(Number(amount) || 0);
    if (val <= 0) return;
    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });
    const tr = trs[0];
    const cashAcc = tr ? tr.accountCode : '1101';
    await KX.Acc.post({
      date: KX.today(),
      ref: ref,
      memo: memo,
      source: 'receipt',
      lines: [
        { code: cashAcc, debit: val, credit: 0 },
        { code: '4101', debit: 0, credit: val }
      ]
    });
    if (tr) await KX.Acc.adjustTreasury(tr.id, val);
  }

  /* ============================================================
     1. HOSPITALS & MEDICAL CENTERS (المستشفيات والمراكز الطبية)
     ============================================================ */
  PAGES.med_patients = async function (root) {
    const data = await Vert.loadBucket('medical', { patients: [], visits: [], doctors: [] });
    const patients = data.patients;

    root.appendChild(UI.pageHeader(
      'المستشفيات والمراكز الطبية — سجل المرضى',
      '🏥',
      'إدارة الملفات الطبية للمرضى، الفصيلة، الحساسية، والتاريخ المرضي',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="medAddPat">+ تسجيل مريض جديد</button>' +
        UI.analyticsBtnHtml('medPatBiBtn') +
      '</div>'
    ));

    document.getElementById('medPatBiBtn').onclick = function () {
      UI.openAnalytics({
        title: 'المستشفيات والمراكز الطبية',
        getDataset: function () {
          const paidVisits = data.visits.filter(function (v) { return v.paid; });
          const totRev = KX.sum(paidVisits.map(function (v) { return Number(v.fee || 0); }));
          const byClinic = {};
          data.visits.forEach(function (v) {
            const c = v.clinic || 'عيادة عامة';
            byClinic[c] = (byClinic[c] || 0) + Number(v.fee || 0);
          });
          const cItems = Object.keys(byClinic).map(function (k) { return { label: k, val: byClinic[k] }; });
          return {
            kpis: [
              { label: 'إجمالي إيرادات الكشوفات والخدمات', val: totRev, prev: 0, color: 'c-green' },
              { label: 'عدد الملفات الطبية', val: patients.length, prev: 0, color: 'c-cyan' }
            ],
            trendTitle: 'إيرادات العيادات والتخصصات',
            trendLabels: cItems.length ? cItems.map(function (x) { return x.label; }) : ['عام'],
            trendSeries: [{ label: 'الإيراد', color: '#2563eb', data: cItems.length ? cItems.map(function (x) { return x.val; }) : [totRev] }],
            breakdownTitle: 'أعلى التخصصات دخلاً',
            breakdownItems: cItems.length ? cItems : [{ label: 'لا توجد زيارات', val: 0 }],
            sourceTitle: 'حالة سداد الكشوفات',
            sourceItems: [
              { label: 'مسدد', val: paidVisits.length },
              { label: 'مؤجل / تأمين', val: data.visits.length - paidVisits.length }
            ],
            donutTitle: 'توزيع المرضى حسب النوع',
            donutItems: [
              { label: 'ذكور', value: patients.filter(function (p) { return p.gender === 'ذكر'; }).length, color: '#2563eb' },
              { label: 'إناث', value: patients.filter(function (p) { return p.gender === 'أنثى'; }).length, color: '#ec4899' }
            ]
          };
        }
      });
    };

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('إجمالي المرضى المسجلين', KX.num(patients.length), 'c-cyan') +
      UI.stat('إجمالي الزيارات والكشوفات', KX.num(data.visits.length), 'c-green') +
      '</div>'));

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم المريض أو رقم الملف أو الهاتف…',
      expanded: false,
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="medPatTbl"></div><div id="medPatPager"></div></div>');
    root.appendChild(card);

    function render() {
      const list = patients.filter(function (p) {
        if (fState.q && !(p.name + ' ' + p.fileNo + ' ' + (p.phone || '')).toLowerCase().includes(fState.q)) return false;
        return true;
      });
      const slice = list.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('medPatTbl').innerHTML = UI.table({
        columns: [
          { label: 'رقم الملف', key: 'fileNo', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'اسم المريض', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.gender || '') + (r.age ? ' • ' + r.age + ' سنة' : '') + '</div>'; } },
          { label: 'الهاتف', key: 'phone', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'فصيلة الدم', key: 'blood', fmt: function (v) { return v ? UI.badge(v, 'red') : '—'; } },
          { label: 'التأمين الطبي', key: 'insurance', fmt: function (v) { return KX.esc(v || 'نقدي / بدون تأمين'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '🩺', label: 'حجز كشف / زيارة جديدة', onClick: function () { KX.App.navigate('med_visits'); } },
                {
                  icon: '🗑️',
                  label: 'حذف الملف',
                  danger: true,
                  onClick: async function () {
                    const ok = await UI.confirm('حذف ملف المريض؟', { danger: true });
                    if (!ok) return;
                    data.patients = data.patients.filter(function (x) { return x.id !== r.id; });
                    await Vert.saveBucket('medical', data);
                    UI.toast('تم حذف ملف المريض', 'success');
                    KX.App.refresh();
                  }
                }
              ];
            }
          }
        ],
        rows: slice,
        emptyMsg: 'لا توجد ملفات مرضى مسجلة بعد'
      });

      const ph = document.getElementById('medPatPager');
      ph.innerHTML = '';
      ph.appendChild(UI.pagination({ total: list.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }
    render();

    document.getElementById('medAddPat').onclick = async function () {
      await UI.formModal({
        title: '🏥 تسجيل مريض جديد',
        fields: [
          { name: 'name', label: 'اسم المريض بالكامل', type: 'text', required: true },
          { name: 'phone', label: 'رقم الهاتف', type: 'text' },
          { name: 'gender', label: 'النوع', type: 'select', options: ['ذكر', 'أنثى'] },
          { name: 'age', label: 'العمر (سنوات)', type: 'number', min: 0 },
          { name: 'blood', label: 'فصيلة الدم', type: 'select', options: ['', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] },
          { name: 'insurance', label: 'شركة التأمين الطبي (اختياري)', type: 'text' },
          { name: 'notes', label: 'ملاحظات / حساسية أدوية', type: 'text' }
        ],
        submitLabel: 'حفظ الملف الطبي',
        onSubmit: async function (v) {
          data.patients.unshift({
            id: KX.uid('pat'),
            fileNo: 'MED-' + String(1000 + data.patients.length + 1),
            name: v.name.trim(),
            phone: v.phone || '',
            gender: v.gender,
            age: v.age || '',
            blood: v.blood || '',
            insurance: v.insurance || '',
            notes: v.notes || '',
            createdAt: KX.now()
          });
          await Vert.saveBucket('medical', data);
          UI.toast('✅ تم فتح الملف الطبي للمريض بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  PAGES.med_visits = async function (root) {
    const s = await KX.DB.getSettings();
    const data = await Vert.loadBucket('medical', { patients: [], visits: [], doctors: [] });
    const visits = data.visits;

    root.appendChild(UI.pageHeader(
      'حجوزات العيادات والروشتات الطبية',
      '🩺',
      'إدارة الكشوفات، الاستشارات، التحاليل، والروشتات مع التحصيل التلقائي للخزينة',
      '<button class="btn btn-primary" id="medNewVisit">+ حجز كشف / خدمة طبية</button>'
    ));

    const paidSum = KX.sum(visits.filter(function (v) { return v.paid; }).map(function (v) { return Number(v.fee || 0); }));
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('عدد الكشوفات والزيارات', KX.num(visits.length)) +
      UI.stat('الإيرادات المحصّلة', KX.money(paidSum), 'c-green') +
      '</div>'));

    const card = UI.el('<div class="card"><div id="medVisTbl"></div></div>');
    root.appendChild(card);

    document.getElementById('medVisTbl').innerHTML = UI.table({
      columns: [
        { label: 'رقم الزيارة', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'المريض', key: 'patientName', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
        { label: 'العيادة / الطبيب', fmt: function (r) { return KX.esc(r.clinic || '') + (r.doctor ? ' — د. ' + KX.esc(r.doctor) : ''); } },
        { label: 'الرسوم', key: 'fee', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
        { label: 'السداد', fmt: function (r) { return r.paid ? UI.badge('مسدد', 'green') : UI.badge('آجل / تأمين', 'amber'); } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            return [
              {
                icon: '🖨️',
                label: 'طباعة الروشتة والإيصال',
                onClick: function () {
                  UI.printDoc('روشتة طبية وإيصال زيارة — ' + r.no,
                    '<div class="meta"><span>المريض: <b>' + KX.esc(r.patientName) + '</b></span><span>التاريخ: <b>' + r.date + '</b></span><span>العيادة: <b>' + KX.esc(r.clinic) + '</b></span><span>الطبيب: <b>' + KX.esc(r.doctor || '—') + '</b></span></div>' +
                    '<div style="border:1px solid #cbd5e1;border-radius:10px;padding:14px;min-height:140px;margin:10px 0;"><b>التشخيص والعلاج (Rx):</b><br><br>' + KX.esc(r.rx || '—') + '</div>' +
                    '<div style="font-weight:800;">قيمة الكشف / الخدمة: ' + KX.money(r.fee) + ' (' + (r.paid ? 'مدفوع' : 'مطالبة تأمين') + ')</div>',
                    { settings: s }
                  );
                }
              }
            ];
          }
        }
      ],
      rows: visits,
      emptyMsg: 'لا توجد زيارات مسجلة بعد'
    });

    document.getElementById('medNewVisit').onclick = async function () {
      if (!data.patients.length) return UI.toast('سجّل مريضاً واحداً على الأقل في سجل المرضى أولاً', 'warn');
      await UI.formModal({
        title: '🩺 تسجيل كشف / روشتة طبية',
        wide: true,
        fields: [
          { name: 'patientId', label: 'المريض', type: 'select', required: true, options: data.patients.map(function (p) { return { value: p.id, label: p.name + ' (' + p.fileNo + ')' }; }) },
          { name: 'clinic', label: 'التخصص / العيادة', type: 'select', options: ['باطنة', 'أطفال', 'عظام', 'أسنان', 'جلدية', 'نساء وتوليد', 'مختبر وتحاليل', 'أشعة'] },
          { name: 'doctor', label: 'اسم الطبيب المعالج', type: 'text' },
          { name: 'fee', label: 'قيمة الكشف / الخدمة', type: 'number', value: 200, min: 0 },
          { name: 'paid', label: 'تم تحصيل الرسوم نقداً للخزينة', type: 'checkbox', value: true },
          { name: 'rx', label: 'التشخيص والروشتة الطبية (Rx)', type: 'textarea' }
        ],
        submitLabel: 'اعتماد الزيارة',
        onSubmit: async function (v) {
          const pat = data.patients.find(function (p) { return p.id === v.patientId; });
          const no = 'VIS-' + String(1000 + data.visits.length + 1);
          const rec = {
            id: KX.uid('vis'),
            no: no,
            date: KX.today(),
            patientId: pat.id,
            patientName: pat.name,
            clinic: v.clinic,
            doctor: v.doctor || '',
            fee: Number(v.fee) || 0,
            paid: !!v.paid,
            rx: v.rx || '',
            createdAt: KX.now()
          };
          data.visits.unshift(rec);
          await Vert.saveBucket('medical', data);
          if (rec.paid && rec.fee > 0) {
            await postRevenueToTreasury(rec.fee, no, 'كشف طبي — ' + pat.name + ' (' + v.clinic + ')');
          }
          UI.toast('✅ تم تسجيل الكشف الطبي بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ============================================================
     2. SCHOOLS & ACADEMIES (المدارس والأكاديميات التعليمية)
     ============================================================ */
  PAGES.edu_students = async function (root) {
    const s = await KX.DB.getSettings();
    const data = await Vert.loadBucket('education', { students: [], payments: [] });
    const students = data.students;

    root.appendChild(UI.pageHeader(
      'المدارس والأكاديميات — الطلاب والمصروفات الدراسية',
      '🎓',
      'إدارة ملفات الطلاب، الصفوف الدراسية، وتحصيل المصروفات والأقساط والباص',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="eduAddStu">+ تسجيل طالب جديد</button>' +
        UI.analyticsBtnHtml('eduBiBtn') +
      '</div>'
    ));

    document.getElementById('eduBiBtn').onclick = function () {
      UI.openAnalytics({
        title: 'المدارس والأكاديميات',
        getDataset: function () {
          const totFees = KX.sum(students.map(function (x) { return Number(x.annualFee || 0); }));
          const totPaid = KX.sum(students.map(function (x) { return Number(x.paidFee || 0); }));
          const byGrade = {};
          students.forEach(function (st) {
            const g = st.grade || 'عام';
            byGrade[g] = (byGrade[g] || 0) + Number(st.paidFee || 0);
          });
          const gItems = Object.keys(byGrade).map(function (k) { return { label: k, val: byGrade[k] }; });
          return {
            kpis: [
              { label: 'إجمالي المصروفات المقررة', val: totFees, prev: 0, color: 'c-cyan' },
              { label: 'المحصّل من أولياء الأمور', val: totPaid, prev: 0, color: 'c-green' },
              { label: 'الأقساط المتبقية للتحصيل', val: Math.max(0, totFees - totPaid), prev: 0, color: 'c-amber' }
            ],
            trendTitle: 'المصروفات المقررة مقابل المحصّلة',
            trendLabels: ['المصروفات السنوية', 'المحصّل فعلياً', 'المتبقي'],
            trendSeries: [{ label: 'المبلغ', color: '#2563eb', data: [totFees, totPaid, Math.max(0, totFees - totPaid)] }],
            breakdownTitle: 'التحصيل حسب المرحلة الدراسية',
            breakdownItems: gItems.length ? gItems : [{ label: 'لا توجد بيانات', val: 0 }],
            sourceTitle: 'حالة سداد الطلاب',
            sourceItems: [
              { label: 'مسدد بالكامل', val: students.filter(function (x) { return (x.annualFee - x.paidFee) <= 0; }).length },
              { label: 'عليه أقساط', val: students.filter(function (x) { return (x.annualFee - x.paidFee) > 0; }).length }
            ],
            donutTitle: 'توزيع التحصيل',
            donutItems: [
              { label: 'محصّل', value: totPaid, color: '#10b981' },
              { label: 'متبقي', value: Math.max(0, totFees - totPaid), color: '#f59e0b' }
            ]
          };
        }
      });
    };

    const totFees = KX.sum(students.map(function (x) { return Number(x.annualFee || 0); }));
    const totPaid = KX.sum(students.map(function (x) { return Number(x.paidFee || 0); }));

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('عدد الطلاب المقيدين', KX.num(students.length)) +
      UI.stat('إجمالي المصروفات الدراسية', KX.money(totFees), 'c-cyan') +
      UI.stat('المحصّل فعلياً', KX.money(totPaid), 'c-green') +
      UI.stat('المتبقي (أقساط)', KX.money(Math.max(0, totFees - totPaid)), 'c-amber') +
      '</div>'));

    const card = UI.el('<div class="card"><div id="eduStuTbl"></div></div>');
    root.appendChild(card);

    document.getElementById('eduStuTbl').innerHTML = UI.table({
      columns: [
        { label: 'كود الطالب', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'اسم الطالب', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">ولي الأمر: ' + KX.esc(r.guardian || '—') + '</div>'; } },
        { label: 'الصف الدراسي', key: 'grade' },
        { label: 'المصروفات السنوية', key: 'annualFee', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'المدفوع', key: 'paidFee', fmt: function (v) { return '<b class="text-green">' + KX.money(v) + '</b>'; }, cls: 'num' },
        { label: 'المتبقي', fmt: function (r) { const rem = KX.round2(r.annualFee - r.paidFee); return rem > 0 ? '<b class="text-amber">' + KX.money(rem) + '</b>' : UI.badge('خالص', 'green'); }, cls: 'num' },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            const rem = KX.round2(r.annualFee - r.paidFee);
            const items = [];
            if (rem > 0) {
              items.push({
                icon: '💰',
                label: 'تحصيل قسط دراسي',
                onClick: async function () {
                  await UI.formModal({
                    title: 'تحصيل قسط دراسي — ' + r.name + ' (المتبقي: ' + KX.money(rem) + ')',
                    fields: [
                      { name: 'amount', label: 'المبلغ المحصّل الآن', type: 'number', value: rem, min: 1, max: rem, required: true },
                      { name: 'note', label: 'بيان القسط (القسط الأول / باص / كتب)', type: 'text', value: 'سداد قسط مصروفات دراسية' }
                    ],
                    submitLabel: 'تحصيل وطباعة إيصال',
                    onSubmit: async function (v) {
                      const amt = Math.min(rem, Number(v.amount) || 0);
                      r.paidFee = KX.round2(r.paidFee + amt);
                      const recNo = 'EDU-' + String(Date.now()).slice(-6);
                      await Vert.saveBucket('education', data);
                      await postRevenueToTreasury(amt, recNo, v.note + ' — الطالب: ' + r.name);
                      UI.toast('✅ تم تحصيل القسط وإيداعه في الخزينة', 'success');
                      UI.printDoc('إيصال سداد مصروفات دراسية — ' + recNo,
                        '<div class="meta"><span>اسم الطالب: <b>' + KX.esc(r.name) + '</b></span><span>الصف: <b>' + KX.esc(r.grade) + '</b></span><span>التاريخ: <b>' + KX.today() + '</b></span></div>' +
                        '<p>استلمنا من السيد ولي الأمر مبلغ وقدره: <b>' + KX.money(amt) + '</b> وذلك عن: ' + KX.esc(v.note) + '.</p>' +
                        '<p>المتبقي من المصروفات السنوية: <b>' + KX.money(KX.round2(r.annualFee - r.paidFee)) + '</b></p>',
                        { settings: s }
                      );
                      KX.App.refresh();
                    }
                  });
                }
              });
            }
            items.push({
              icon: '🗑️',
              label: 'حذف سجل الطالب',
              danger: true,
              onClick: async function () {
                const ok = await UI.confirm('حذف سجل الطالب؟', { danger: true });
                if (!ok) return;
                data.students = data.students.filter(function (x) { return x.id !== r.id; });
                await Vert.saveBucket('education', data);
                KX.App.refresh();
              }
            });
            return items;
          }
        }
      ],
      rows: students,
      emptyMsg: 'لا يوجد طلاب مقيدون بعد'
    });

    document.getElementById('eduAddStu').onclick = async function () {
      await UI.formModal({
        title: '🎓 تسجيل طالب جديد',
        fields: [
          { name: 'name', label: 'اسم الطالب رباعياً', type: 'text', required: true },
          { name: 'guardian', label: 'اسم ولي الأمر والهاتف', type: 'text' },
          { name: 'grade', label: 'المرحلة / الصف الدراسي', type: 'text', placeholder: 'مثال: الصف الثالث الابتدائي', required: true },
          { name: 'annualFee', label: 'إجمالي المصروفات السنوية', type: 'number', value: 15000, min: 0, required: true },
          { name: 'paidFee', label: 'الدفعة المقدمة المحصّلة الآن', type: 'number', value: 5000, min: 0 }
        ],
        submitLabel: 'تسجيل الطالب',
        onSubmit: async function (v) {
          const code = 'STU-' + String(1000 + data.students.length + 1);
          const paid = Math.min(Number(v.annualFee) || 0, Number(v.paidFee) || 0);
          data.students.unshift({
            id: KX.uid('stu'),
            code: code,
            name: v.name.trim(),
            guardian: v.guardian || '',
            grade: v.grade.trim(),
            annualFee: Number(v.annualFee) || 0,
            paidFee: paid,
            createdAt: KX.now()
          });
          await Vert.saveBucket('education', data);
          if (paid > 0) {
            await postRevenueToTreasury(paid, code, 'مصروفات دراسية — الطالب: ' + v.name.trim());
          }
          UI.toast('✅ تم تسجيل الطالب بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };
  /* ============================================================
     3. CONTRACTING & CONSTRUCTION (المقاولات والمستخلصات)
     ============================================================ */
  PAGES.con_projects = async function (root) {
    const s = await KX.DB.getSettings();
    const data = await Vert.loadBucket('contracting', { projects: [], extracts: [] });
    const projects = data.projects;

    root.appendChild(UI.pageHeader(
      'المقاولات والإنشاءات — المشاريع والمستخلصات',
      '🏗️',
      'إدارة المشاريع الإنشائية، الميزانيات التقديرية، إصدار المستخلصات، وحساب صافي ربح كل مشروع',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="conAddProj">+ مشروع إنشائي جديد</button>' +
        UI.analyticsBtnHtml('conBiBtn') +
      '</div>'
    ));

    document.getElementById('conBiBtn').onclick = function () {
      UI.openAnalytics({
        title: 'المقاولات والإنشاءات',
        getDataset: function () {
          const totContract = KX.sum(projects.map(function (p) { return Number(p.contractVal || 0); }));
          const totBilled = KX.sum(projects.map(function (p) { return Number(p.billedVal || 0); }));
          const totCost = KX.sum(projects.map(function (p) { return Number(p.actualCost || 0); }));
          const pItems = projects.map(function (p) { return { label: p.name, val: Number(p.billedVal || 0) }; });
          return {
            kpis: [
              { label: 'إجمالي قيمة العقود والمقاولات', val: totContract, prev: 0, color: 'c-cyan' },
              { label: 'إجمالي المستخلصات المعتمدة', val: totBilled, prev: 0, color: 'c-green' },
              { label: 'تكاليف التنفيذ والمواد والعمالة', val: totCost, prev: 0, color: 'c-amber' }
            ],
            trendTitle: 'قيمة العقود مقابل المستخلصات والتكلفة',
            trendLabels: ['قيمة العقود', 'المستخلصات', 'التكاليف الفعلية'],
            trendSeries: [{ label: 'المبلغ', color: '#2563eb', data: [totContract, totBilled, totCost] }],
            breakdownTitle: 'المستخلصات حسب المشروع',
            breakdownItems: pItems.length ? pItems : [{ label: 'لا توجد مشاريع', val: 0 }],
            sourceTitle: 'حالة المشاريع',
            sourceItems: [
              { label: 'قيد التنفيذ', val: projects.filter(function (p) { return p.status === 'قيد التنفيذ'; }).length },
              { label: 'مكتمل', val: projects.filter(function (p) { return p.status === 'مكتمل'; }).length }
            ],
            donutTitle: 'توزيع العقود',
            donutItems: pItems.length
              ? pItems.map(function (x, i) { return { label: x.label, value: x.val, color: UI.chart.PALETTE[i % UI.chart.PALETTE.length] }; })
              : [{ label: 'لا توجد مشاريع', value: 1, color: '#cbd5e1' }]
          };
        }
      });
    };

    const totContract = KX.sum(projects.map(function (p) { return Number(p.contractVal || 0); }));
    const totBilled = KX.sum(projects.map(function (p) { return Number(p.billedVal || 0); }));
    const totCost = KX.sum(projects.map(function (p) { return Number(p.actualCost || 0); }));

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('إجمالي العقود', KX.money(totContract), 'c-cyan', projects.length + ' مشروع') +
      UI.stat('المستخلصات المحصّلة', KX.money(totBilled), 'c-green') +
      UI.stat('تكاليف التنفيذ الفعلية', KX.money(totCost), 'c-amber') +
      UI.stat('صافي ربح المشاريع', KX.money(KX.round2(totBilled - totCost)), (totBilled - totCost) >= 0 ? 'c-violet' : 'c-red') +
      '</div>'));

    const card = UI.el('<div class="card"><div id="conProjTbl"></div></div>');
    root.appendChild(card);

    document.getElementById('conProjTbl').innerHTML = UI.table({
      columns: [
        { label: 'كود المشروع', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'اسم المشروع والموقع', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">المالك / العميل: ' + KX.esc(r.clientName || '—') + '</div>'; } },
        { label: 'قيمة العقد', key: 'contractVal', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'المستخلصات', key: 'billedVal', fmt: function (v) { return '<b class="text-green">' + KX.money(v) + '</b>'; }, cls: 'num' },
        { label: 'التكاليف', key: 'actualCost', fmt: function (v) { return '<b class="text-amber">' + KX.money(v) + '</b>'; }, cls: 'num' },
        { label: 'نسبة الإنجاز', key: 'progress', fmt: function (v) { return UI.badge((v || 0) + '%', 'blue'); } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            return [
              {
                icon: '🧾',
                label: 'إصدار مستخلص جاري / ختامي',
                onClick: async function () {
                  await UI.formModal({
                    title: '🧾 إصدار مستخلص — ' + r.name,
                    fields: [
                      { name: 'extNo', label: 'رقم المستخلص', type: 'text', value: 'مستخلص جاري #' + ((r.extractCount || 0) + 1), required: true },
                      { name: 'grossAmt', label: 'قيمة الأعمال المنجزة بالمستخلص', type: 'number', value: 50000, min: 1, required: true },
                      { name: 'deductPct', label: 'نسبة استقطاع التأمينات / الدفعة المقدمة %', type: 'number', value: 10, min: 0, max: 50 },
                      { name: 'newProgress', label: 'نسبة إنجاز المشروع الجديدة %', type: 'number', value: Math.min(100, (r.progress || 0) + 20), min: 0, max: 100 },
                      { name: 'collectCash', label: 'تحصيل صافي المستخلص للخزينة فوراً', type: 'checkbox', value: true }
                    ],
                    submitLabel: 'اعتماد وطباعة المستخلص',
                    onSubmit: async function (v) {
                      const gross = Number(v.grossAmt) || 0;
                      const net = KX.round2(gross * (1 - (Number(v.deductPct) || 0) / 100));
                      r.billedVal = KX.round2((r.billedVal || 0) + net);
                      r.progress = Number(v.newProgress) || r.progress;
                      r.extractCount = (r.extractCount || 0) + 1;
                      if (r.progress >= 100) r.status = 'مكتمل';
                      await Vert.saveBucket('contracting', data);

                      const docNo = 'EXT-' + String(Date.now()).slice(-6);
                      if (v.collectCash && net > 0) {
                        await postRevenueToTreasury(net, docNo, v.extNo + ' — مشروع: ' + r.name);
                      }
                      UI.toast('✅ تم اعتماد المستخلص بمبلغ صافي ' + KX.money(net), 'success');
                      UI.printDoc(v.extNo + ' — ' + r.name,
                        '<div class="meta"><span>رقم المستند: <b>' + docNo + '</b></span><span>المشروع: <b>' + KX.esc(r.name) + '</b></span><span>نسبة الإنجاز: <b>' + r.progress + '%</b></span></div>' +
                        '<table><thead><tr><th>البيان</th><th>القيمة</th></tr></thead><tbody>' +
                        '<tr><td>إجمالي قيمة الأعمال المنجزة</td><td>' + KX.money(gross) + '</td></tr>' +
                        '<tr><td>استقطاع التأمينات والدفعة المقدمة (' + (v.deductPct || 0) + '%)</td><td>-' + KX.money(KX.round2(gross - net)) + '</td></tr>' +
                        '</tbody><tfoot><tr><td>صافي المستخلص المستحق</td><td>' + KX.money(net) + '</td></tr></tfoot></table>',
                        { settings: s }
                      );
                      KX.App.refresh();
                    }
                  });
                }
              },
              {
                icon: '💸',
                label: 'تسجيل مصروفات / مواد / عمالة موقع',
                onClick: async function () {
                  await UI.formModal({
                    title: '💸 تسجيل تكلفة على المشروع — ' + r.name,
                    fields: [
                      { name: 'desc', label: 'بيان التكلفة (أسمنت / حديد / يوميات عمالة / معدات)', type: 'text', required: true },
                      { name: 'costAmt', label: 'التكلفة الفعلية', type: 'number', value: 5000, min: 1, required: true }
                    ],
                    submitLabel: 'إضافة لتكاليف المشروع',
                    onSubmit: async function (v) {
                      const c = Number(v.costAmt) || 0;
                      r.actualCost = KX.round2((r.actualCost || 0) + c);
                      await Vert.saveBucket('contracting', data);
                      UI.toast('✅ تم إضافة التكلفة لحساب المشروع', 'success');
                      KX.App.refresh();
                    }
                  });
                }
              },
              { divider: true },
              {
                icon: '🗑️',
                label: 'حذف المشروع',
                danger: true,
                onClick: async function () {
                  const ok = await UI.confirm('حذف سجل المشروع؟', { danger: true });
                  if (!ok) return;
                  data.projects = data.projects.filter(function (x) { return x.id !== r.id; });
                  await Vert.saveBucket('contracting', data);
                  KX.App.refresh();
                }
              }
            ];
          }
        }
      ],
      rows: projects,
      emptyMsg: 'لا توجد مشاريع مقاولات مسجلة بعد'
    });

    document.getElementById('conAddProj').onclick = async function () {
      await UI.formModal({
        title: '🏗️ إضافة مشروع إنشائي جديد',
        fields: [
          { name: 'name', label: 'اسم المشروع / الموقع', type: 'text', required: true },
          { name: 'clientName', label: 'الجهة المالكة / العميل', type: 'text', required: true },
          { name: 'contractVal', label: 'إجمالي قيمة العقد', type: 'number', value: 500000, min: 0, required: true },
          { name: 'progress', label: 'نسبة الإنجاز الابتدائية %', type: 'number', value: 0, min: 0, max: 100 }
        ],
        submitLabel: 'حفظ المشروع',
        onSubmit: async function (v) {
          data.projects.unshift({
            id: KX.uid('prj'),
            code: 'PRJ-' + String(100 + data.projects.length + 1),
            name: v.name.trim(),
            clientName: v.clientName.trim(),
            contractVal: Number(v.contractVal) || 0,
            billedVal: 0,
            actualCost: 0,
            progress: Number(v.progress) || 0,
            status: 'قيد التنفيذ',
            createdAt: KX.now()
          });
          await Vert.saveBucket('contracting', data);
          UI.toast('✅ تم فتح ملف المشروع الإنشائي بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ============================================================
     4. APPAREL & MANUFACTURING (مصانع الملابس وخطوط الإنتاج)
     ============================================================ */
  PAGES.mfg_orders = async function (root) {
    const whs = await KX.DB.all('warehouses');
    const prods = await KX.DB.all('products');
    const data = await Vert.loadBucket('manufacturing', { orders: [] });
    const orders = data.orders;

    root.appendChild(UI.pageHeader(
      'مصانع الملابس والتصنيع — أوامر التشغيل وقص القماش',
      '🧵',
      'إدارة أوامر الإنتاج، المقاسات والألوان، استهلاك الخامات (BOM)، وتوريد المنتج التام للمخزن',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="mfgAddOrder">+ أمر تشغيل / قص جديد</button>' +
        UI.analyticsBtnHtml('mfgBiBtn') +
      '</div>'
    ));

    document.getElementById('mfgBiBtn').onclick = function () {
      UI.openAnalytics({
        title: 'مصانع الملابس والتصنيع',
        getDataset: function () {
          const totQty = KX.sum(orders.map(function (o) { return Number(o.qty || 0); }));
          const totCost = KX.sum(orders.map(function (o) { return Number(o.totalCost || 0); }));
          const byStage = {};
          orders.forEach(function (o) {
            const st = o.stage || 'قص القماش';
            byStage[st] = (byStage[st] || 0) + Number(o.qty || 0);
          });
          const sItems = Object.keys(byStage).map(function (k) { return { label: k, val: byStage[k] }; });
          return {
            kpis: [
              { label: 'إجمالي القطع قيد التشغيل والمنجزة', val: totQty, prev: 0, color: 'c-cyan' },
              { label: 'إجمالي تكلفة التصنيع والخامات', val: totCost, prev: 0, color: 'c-amber' }
            ],
            trendTitle: 'توزيع الكميات حسب مرحلة الإنتاج',
            trendLabels: sItems.length ? sItems.map(function (x) { return x.label; }) : ['لا توجد أوامر'],
            trendSeries: [{ label: 'عدد القطع', color: '#2563eb', data: sItems.length ? sItems.map(function (x) { return x.val; }) : [0] }],
            breakdownTitle: 'مراحل خطوط الإنتاج',
            breakdownItems: sItems.length ? sItems : [{ label: 'لا توجد أوامر', val: 0 }],
            sourceTitle: 'حالة أوامر التشغيل',
            sourceItems: [
              { label: 'تم التوريد للمخزن', val: orders.filter(function (o) { return o.completed; }).length },
              { label: 'تحت التشغيل', val: orders.filter(function (o) { return !o.completed; }).length }
            ],
            donutTitle: 'توزيع الإنتاج',
            donutItems: sItems.length
              ? sItems.map(function (x, i) { return { label: x.label, value: x.val, color: UI.chart.PALETTE[i % UI.chart.PALETTE.length] }; })
              : [{ label: 'لا توجد أوامر', value: 1, color: '#cbd5e1' }]
          };
        }
      });
    };

    const activeCnt = orders.filter(function (o) { return !o.completed; }).length;
    const doneCnt = orders.filter(function (o) { return o.completed; }).length;

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('أوامر تشغيل نشطة', KX.num(activeCnt), 'c-amber') +
      UI.stat('أوامر مكتملة ومورّدة', KX.num(doneCnt), 'c-green') +
      UI.stat('إجمالي تكلفة التشغيل', KX.money(KX.sum(orders.map(function (o) { return Number(o.totalCost || 0); }))), 'c-cyan') +
      '</div>'));

    const card = UI.el('<div class="card"><div id="mfgTbl"></div></div>');
    root.appendChild(card);

    document.getElementById('mfgTbl').innerHTML = UI.table({
      columns: [
        { label: 'رقم الأمر', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'الموديل / المنتج التام', key: 'modelName', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">المقاسات/الألوان: ' + KX.esc(r.specs || 'متنوع') + '</div>'; } },
        { label: 'الكمية (قطعة)', key: 'qty', fmt: function (v) { return '<b>' + KX.fmt(v) + '</b>'; }, cls: 'num' },
        { label: 'تكلفة القطعة', key: 'unitCost', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'المرحلة الحالية', key: 'stage', fmt: function (v, r) { return UI.badge(v, r.completed ? 'green' : 'blue'); } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            const items = [];
            if (!r.completed) {
              items.push({
                icon: '⏭️',
                label: 'تحديث مرحلة الإنتاج (قص / حياكة / كي)',
                onClick: async function () {
                  await UI.formModal({
                    title: 'تحديث مرحلة الإنتاج — ' + r.no,
                    fields: [
                      { name: 'stage', label: 'المرحلة الحالية', type: 'select', value: r.stage, options: ['قص القماش (Cutting)', 'الحياكة والتجميع (Sewing)', 'الكي والتشطيب (Finishing)', 'التعبئة ومراقبة الجودة (QC)'] }
                    ],
                    submitLabel: 'تحديث المرحلة',
                    onSubmit: async function (v) {
                      r.stage = v.stage;
                      await Vert.saveBucket('manufacturing', data);
                      UI.toast('✅ تم تحديث مرحلة أمر التشغيل', 'success');
                      KX.App.refresh();
                    }
                  });
                }
              });
              items.push({
                icon: '📦',
                label: 'إنهاء التشغيل وتوريد المنتج التام للمخزن',
                onClick: async function () {
                  if (!whs.length) return UI.toast('أضف مخزناً أولاً', 'warn');
                  let targetProd = prods.find(function (p) { return p.name === r.modelName; });
                  if (!targetProd) {
                    const pid = await KX.Inventory.addProduct({
                      name: r.modelName,
                      unit: 'قطعة',
                      cost: r.unitCost,
                      price: KX.round2(r.unitCost * 1.45)
                    });
                    targetProd = await KX.DB.get('products', pid);
                  }
                  await KX.Inventory.moveIn({
                    productId: targetProd.id,
                    warehouseId: whs[0].id,
                    qty: r.qty,
                    unitCost: r.unitCost,
                    kind: 'open',
                    ref: r.no,
                    note: 'توريد إنتاج تام — ' + r.modelName
                  });
                  r.stage = 'مكتمل ومورّد للمخزن';
                  r.completed = true;
                  await Vert.saveBucket('manufacturing', data);
                  UI.toast('✅ تم توريد ' + r.qty + ' قطعة إلى المخزن بالتكلفة الفعلية!', 'success');
                  KX.App.refresh();
                }
              });
            }
            items.push({ divider: true });
            items.push({
              icon: '🗑️',
              label: 'حذف الأمر',
              danger: true,
              onClick: async function () {
                const ok = await UI.confirm('حذف أمر التشغيل؟', { danger: true });
                if (!ok) return;
                data.orders = data.orders.filter(function (x) { return x.id !== r.id; });
                await Vert.saveBucket('manufacturing', data);
                KX.App.refresh();
              }
            });
            return items;
          }
        }
      ],
      rows: orders,
      emptyMsg: 'لا توجد أوامر تشغيل أو قص قماش بعد'
    });

    document.getElementById('mfgAddOrder').onclick = async function () {
      await UI.formModal({
        title: '🧵 فتح أمر تشغيل وقص قماش جديد',
        fields: [
          { name: 'modelName', label: 'اسم الموديل / المنتج التام', type: 'text', placeholder: 'مثال: تيشيرت قطن بولو - كود M102', required: true },
          { name: 'specs', label: 'المقاسات والألوان', type: 'text', placeholder: 'M, L, XL — أبيض / كحلي' },
          { name: 'qty', label: 'الكمية المخططة (قطعة)', type: 'number', value: 100, min: 1, required: true },
          { name: 'fabricCost', label: 'تكلفة القماش والخامات (BOM)', type: 'number', value: 6000, min: 0 },
          { name: 'laborCost', label: 'تكلفة القص والحياكة والتشطيب', type: 'number', value: 2500, min: 0 }
        ],
        submitLabel: 'بدء أمر التشغيل',
        onSubmit: async function (v) {
          const qty = Math.max(1, Number(v.qty) || 1);
          const tot = KX.round2((Number(v.fabricCost) || 0) + (Number(v.laborCost) || 0));
          const uCost = KX.round2(tot / qty);
          data.orders.unshift({
            id: KX.uid('mfg'),
            no: 'MFG-' + String(1000 + data.orders.length + 1),
            modelName: v.modelName.trim(),
            specs: v.specs || 'متنوع',
            qty: qty,
            totalCost: tot,
            unitCost: uCost,
            stage: 'قص القماش (Cutting)',
            completed: false,
            createdAt: KX.now()
          });
          await Vert.saveBucket('manufacturing', data);
          UI.toast('✅ تم إنشاء أمر التشغيل بنجاح (تكلفة القطعة: ' + KX.money(uCost) + ')', 'success');
          KX.App.refresh();
        }
      });
    };
  };
})();
