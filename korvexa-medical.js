/* korvexa-medical.js v1.0 — منظومة قطاع المستشفيات والعيادات المستقلة (المرضى + التشخيص وخطة العلاج + الأطباء + الفحوصات + الصيدلية + الغرف + الإسعاف + الأصول الطبية + حسابات المرضى) */
(function () {
  'use strict';

  var MED_ACCOUNTS = [
    { code: '11038', name: 'ذمم المرضى وحسابات الإقامة والعلاج', type: 'أصول' },
    { code: '1202', name: 'أصول طبية وأجهزة تشخيص وأسرة ومعدات', type: 'أصول' },
    { code: '4105', name: 'إيرادات العيادات والكشوفات والتحاليل والأشعة', type: 'إيرادات' },
    { code: '4106', name: 'إيرادات الإقامة الداخلية والصيدليات والإسعاف', type: 'إيرادات' },
    { code: '51071', name: 'أتعاب الأطباء المعالجين والجراحين', type: 'مصروفات' },
    { code: '51072', name: 'مصروفات وتشغيل سيارات الإسعاف والنقل الطبي', type: 'مصروفات' }
  ];

  function ensureMedSetup(app) {
    var d = app.db;
    var keys = [
      'medPatients', 'medDoctors', 'medVisits', 'medLabs', 'medLabCatalog',
      'medPharmacyRx', 'medRooms', 'medAssets', 'medAmbulances', 'medAmbLogs', 'medLedger', 'accounts'
    ];
    keys.forEach(function (k) {
      if (!Array.isArray(d[k])) d[k] = [];
    });

    MED_ACCOUNTS.forEach(function (acc) {
      if (!d.accounts.some(function (a) { return a.code === acc.code; })) {
        d.accounts.push({ code: acc.code, name: acc.name, type: acc.type });
      }
    });

    if (d.medLabCatalog.length === 0) {
      d.medLabCatalog = [
        { code: 'TST-101', name: 'صورة دم كاملة (CBC)', type: 'تحليل مختبر', price: 150 },
        { code: 'TST-102', name: 'وظائف كبد وكلى شاملة', type: 'تحليل مختبر', price: 320 },
        { code: 'TST-103', name: 'أشعة سينية (X-Ray)', type: 'أشعة تشخيصية', price: 200 },
        { code: 'TST-104', name: 'أشعة مقطعية (CT Scan)', type: 'أشعة تشخيصية', price: 850 },
        { code: 'TST-105', name: 'موجات فوق صوتية (سونار)', type: 'أشعة تشخيصية', price: 250 }
      ];
    }
  }

  function postMedJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no, date: date || new Date().toISOString().slice(0, 10), ref: ref || '', memo: memo || '', costCenter: 'CC-MED', lines: lines || []
    });
  }

  function addPatientLedger(d, patientId, patientName, date, type, desc, debit, credit) {
    d.medLedger = d.medLedger || [];
    d.medLedger.unshift({
      id: 'mlg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
      patientId: patientId, patientName: patientName,
      date: date || new Date().toISOString().slice(0, 10),
      type: type, desc: desc, debit: Number(debit || 0), credit: Number(credit || 0)
    });
  }

  function nextMedCode(arr, prefix) {
    var max = 100;
    (arr || []).forEach(function (x) {
      var m = String(x.code || '').match(/(\d+)$/);
      if (m && Number(m[1]) > max) max = Number(m[1]);
    });
    return prefix + (max + 1);
  }

  function initMedicalModule() {
    var app = window.Korvexa;
    if (!app || app._medStandaloneV1Done) return;
    app._medStandaloneV1Done = true;

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var medGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_med'; });
      if (medGrp) {
        medGrp.children = [
          { id: 'med_patients', title: 'ملفات المرضى والتشخيص وخطة العلاج' },
          { id: 'med_visits', title: 'الأطباء المعالجون والعيادات' },
          { id: 'med_labs', title: 'الفحوصات الطبية (المتاحة والمطلوبة)' },
          { id: 'med_pharmacy', title: 'الصيدليات وصرف الأدوية' },
          { id: 'med_rooms', title: 'غرف المرضى وحسابات الإقامة' },
          { id: 'med_patient_acc', title: 'حسابات المرضى وكروت المتابعة' },
          { id: 'med_transport', title: 'سيارات الإسعاف والنقل الطبي' },
          { id: 'med_assets', title: 'أصول المستشفى (أسرة وأجهزة)' },
          { id: 'med_report', title: 'التقرير المالي المستقل للمستشفى' }
        ];
      }
      origBuildSb();
    };

    // 1. ملفات المرضى + الحالة المرضية والتشخيص + خطة العلاج ومدتها المتوقعة
    app.modules.med_patients = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db;
      var docOpts = '<option value="">-- اختر الطبيب المعالج --</option>' + d.medDoctors.map(function (doc) { return '<option value="' + doc.name + '">' + doc.name + ' (' + doc.spec + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><div><h2 class="page-title">🏥 السجلات الطبية وتشخيص الحالات وخطة العلاج</h2><div style="font-size:.82rem;color:#64748b;">تكويد مستقل للمرضى (PAT) مع التشخيص، خطة العلاج، المدة المتوقعة، وربط كارت المتابعة والحساب</div></div>' +
        '<div style="display:flex;gap:8px;"><button class="btn btn-primary" onclick="Korvexa.navigate(\'med_patient_acc\')">💳 حسابات المرضى وكروت المتابعة</button><button class="btn btn-info" onclick="Korvexa.navigate(\'med_report\')">📊 التقرير المالي</button></div></div>' +

        '<div class="card" style="border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 12px;color:var(--primary-dark);">➕ فتح ملف مريض وتشخيص الحالة المرضية</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1.5fr 1.1fr 1fr 1.3fr;gap:10px;margin-bottom:10px;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">كود المريض</label><input id="mpCode" class="form-control" value="' + nextMedCode(d.medPatients, 'PAT-') + '" readonly style="background:#f8fafc;font-weight:800;"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم المريض بالكامل *</label><input id="mpName" class="form-control"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الهاتف *</label><input id="mpPhone" class="form-control"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">السن وفصيلة الدم</label><input id="mpAgeBlood" class="form-control" placeholder="42 سنة / A+"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الطبيب المعالج</label><select id="mpDoctor" class="form-control">' + docOpts + '</select></div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">تشخيص الحالة المرضية *</label><input id="mpDiagnosis" class="form-control" placeholder="التشخيص الطبي المبدئي / النهائي"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">خطة العلاج المقترحة</label><input id="mpPlan" class="form-control" placeholder="علاج دوائي / جلسات / تدخل جراحي..."></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">المدة المتوقعة للعلاج</label><input id="mpDuration" class="form-control" placeholder="مثال: 14 يوم / 3 أسابيع"></div>' +
            '<button type="button" id="mpSaveBtn" class="btn btn-primary">+ حفظ الملف الطبي</button>' +
          '</div>' +
        '</div>' +

        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>المريض</th><th>الطبيب المعالج</th><th>التشخيص والحالة</th><th>خطة العلاج والمدة</th><th>كارت المتابعة</th></tr></thead><tbody>' +
          (d.medPatients.length ? d.medPatients.map(function (p) {
            return '<tr>' +
              '<td><b>' + p.code + '</b></td>' +
              '<td><b>' + p.name + '</b><br><small style="color:#64748b;">' + p.phone + ' | ' + (p.ageBlood || '') + '</small></td>' +
              '<td>' + (p.doctor || '-') + '</td>' +
              '<td><span class="badge badge-amber">' + (p.diagnosis || 'قيد الفحص') + '</span></td>' +
              '<td><b>' + (p.treatmentPlan || '-') + '</b><br><small style="color:#059669;">المدة المتوقعة: ' + (p.expectedDuration || '-') + '</small></td>' +
              '<td><button type="button" class="btn btn-info" style="padding:4px 9px;font-size:.75rem;" onclick="Korvexa.navigate(\'med_patient_acc\')">📋 كارت المتابعة والحساب</button></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا يوجد مرضى مسجلون بعد.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('mpSaveBtn').onclick = function () {
        var nm = document.getElementById('mpName').value.trim(); if (!nm) return;
        d.medPatients.unshift({
          id: 'pat_' + Date.now().toString(36), code: document.getElementById('mpCode').value, name: nm,
          phone: document.getElementById('mpPhone').value.trim(), ageBlood: document.getElementById('mpAgeBlood').value.trim(),
          doctor: document.getElementById('mpDoctor').value, diagnosis: document.getElementById('mpDiagnosis').value.trim(),
          treatmentPlan: document.getElementById('mpPlan').value.trim(), expectedDuration: document.getElementById('mpDuration').value.trim(),
          followUpNotes: []
        });
        appRef.saveDB(); appRef.navigate('med_patients');
      };
    };

    // 2. الأطباء المعالجون والعيادات وحجز الكشوفات
    app.modules.med_visits = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var patOpts = '<option value="">-- اختر المريض --</option>' + d.medPatients.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var docOpts = '<option value="">-- اختر الطبيب المعالج --</option>' + d.medDoctors.map(function (doc) { return '<option value="' + doc.id + '" data-fee="' + doc.fee + '">' + doc.name + ' — ' + doc.spec + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🩺 الأطباء المعالجون والعيادات وحجز الكشوفات</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.4fr 1.2fr 1fr 1fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود الطبيب</label><input id="mdCode" class="form-control" value="' + nextMedCode(d.medDoctors, 'DOC-') + '" readonly style="background:#fff;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">اسم الطبيب *</label><input id="mdName" class="form-control" placeholder="د. ..."></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">التخصص الطبي *</label><input id="mdSpec" class="form-control" placeholder="باطنة / جراحة / قلب / أطفال"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">قيمة الكشف</label><input id="mdFee" type="number" class="form-control" value="200"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">نسبة الطبيب %</label><input id="mdShare" type="number" class="form-control" value="50"></div>' +
          '<button type="button" id="mdAddDoc" class="btn btn-info">+ إضافة طبيب</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">المريض *</label><select id="mvPat" class="form-control">' + patOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الطبيب المعالج *</label><select id="mvDoc" class="form-control">' + docOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">قيمة الكشف *</label><input id="mvFee" type="number" class="form-control"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">طريقة الدفع</label><select id="mvPay" class="form-control"><option value="cash">نقدي بالخزينة</option><option value="account">على حساب المريض</option></select></div>' +
          '<button type="button" id="mvSave" class="btn btn-primary">+ حجز كشف</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>رقم الكشف</th><th>التاريخ</th><th>المريض</th><th>الطبيب المعالج</th><th>القيمة</th><th>السداد</th></tr></thead><tbody>' +
          d.medVisits.map(function (v) { return '<tr><td><b>#' + v.no + '</b></td><td>' + v.date + '</td><td><b>' + v.patientName + '</b></td><td>' + v.doctorName + '</td><td><b>' + Number(v.fee).toFixed(2) + ' ' + cur + '</b></td><td><span class="badge ' + (v.paid ? 'badge-green' : 'badge-amber') + '">' + (v.paid ? 'مدفوع' : 'على الحساب') + '</span></td></tr>'; }).join('') +
        '</tbody></table></div>';

      document.getElementById('mvDoc').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt) document.getElementById('mvFee').value = opt.getAttribute('data-fee') || 0;
      };
      document.getElementById('mdAddDoc').onclick = function () {
        var nm = document.getElementById('mdName').value.trim(), sp = document.getElementById('mdSpec').value.trim();
        if (!nm || !sp) return;
        d.medDoctors.push({ id: 'doc_' + Date.now().toString(36), code: document.getElementById('mdCode').value, name: nm, spec: sp, fee: Number(document.getElementById('mdFee').value || 0), sharePct: Number(document.getElementById('mdShare').value || 50) });
        appRef.saveDB(); appRef.navigate('med_visits');
      };
      document.getElementById('mvSave').onclick = function () {
        var pid = document.getElementById('mvPat').value, did = document.getElementById('mvDoc').value, fee = Number(document.getElementById('mvFee').value || 0);
        if (!pid || !did || fee <= 0) return;
        var pat = d.medPatients.find(function (p) { return p.id === pid; }), doc = d.medDoctors.find(function (x) { return x.id === did; });
        var dt = new Date().toISOString().slice(0, 10), no = 'VIS-' + (d.medVisits.length + 101), isCash = (document.getElementById('mvPay').value === 'cash');
        d.medVisits.unshift({ no: no, date: dt, patientId: pid, patientName: pat ? pat.name : '', doctorName: doc ? doc.name : '', fee: fee, paid: isCash });
        addPatientLedger(d, pid, pat ? pat.name : '', dt, 'كشف عيادة', 'كشف لدى ' + (doc ? doc.name : ''), fee, isCash ? fee : 0);
        postMedJr(appRef, dt, no, 'كشف طبي #' + no, [{ code: isCash ? '1101' : '11038', debit: fee, credit: 0 }, { code: '4105', debit: 0, credit: fee }]);
        appRef.saveDB(); appRef.navigate('med_visits');
      };
    };
    // 3. الفحوصات الطبية (المتاحة بالمركز + المطلوبة للمرضى من تحاليل وأشعة)
    app.modules.med_labs = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var patOpts = '<option value="">-- اختر المريض --</option>' + d.medPatients.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var testOpts = '<option value="">-- اختر الفحص / الأشعة المتاحة --</option>' + d.medLabCatalog.map(function (t) { return '<option value="' + t.code + '" data-price="' + t.price + '">' + t.name + ' (' + t.type + ' - ' + t.price + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🔬 الفحوصات الطبية (المتاحة بالمركز والمطلوبة للمرضى)</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.5fr 1.2fr 1fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود الفحص</label><input id="mlcCode" class="form-control" value="' + nextMedCode(d.medLabCatalog, 'TST-') + '" readonly style="background:#fff;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">اسم التحليل / الأشعة المتاحة *</label><input id="mlcName" class="form-control" placeholder="تحليل سكر / أشعة رنين"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">النوع</label><select id="mlcType" class="form-control"><option value="تحليل مختبر">تحليل مختبر</option><option value="أشعة تشخيصية">أشعة تشخيصية</option><option value="رسم قلب / فحص">رسم قلب / فحص</option></select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">سعر الفحص *</label><input id="mlcPrice" type="number" class="form-control" value="0"></div>' +
          '<button type="button" id="mlcAdd" class="btn btn-info">+ إضافة لكتالوج الفحوصات</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">المريض *</label><select id="mlPat" class="form-control">' + patOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الفحص المطلوب *</label><select id="mlTestSel" class="form-control">' + testOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">السعر *</label><input id="mlFee" type="number" class="form-control"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">النتيجة / التقرير</label><input id="mlResult" class="form-control" placeholder="قيد التنفيذ / طبيعي..."></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">السداد</label><select id="mlPay" class="form-control"><option value="cash">نقدي</option><option value="account">على حساب المريض</option></select></div>' +
          '<button type="button" id="mlOrderBtn" class="btn btn-primary">+ طلب فحص</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المريض</th><th>الفحص المطلوب</th><th>النتيجة / التقرير</th><th>القيمة</th></tr></thead><tbody>' +
          d.medLabs.map(function (l) { return '<tr><td>' + l.date + '</td><td><b>' + l.patientName + '</b></td><td><b>' + l.testName + '</b></td><td>' + (l.result || 'قيد التنفيذ') + '</td><td style="color:#059669;"><b>' + Number(l.fee).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';

      document.getElementById('mlTestSel').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt) document.getElementById('mlFee').value = opt.getAttribute('data-price') || 0;
      };
      document.getElementById('mlcAdd').onclick = function () {
        var nm = document.getElementById('mlcName').value.trim(), pr = Number(document.getElementById('mlcPrice').value || 0);
        if (!nm || pr <= 0) return;
        d.medLabCatalog.push({ code: document.getElementById('mlcCode').value, name: nm, type: document.getElementById('mlcType').value, price: pr });
        appRef.saveDB(); appRef.navigate('med_labs');
      };
      document.getElementById('mlOrderBtn').onclick = function () {
        var pid = document.getElementById('mlPat').value, tSel = document.getElementById('mlTestSel'), fee = Number(document.getElementById('mlFee').value || 0);
        if (!pid || !tSel.value || fee <= 0) return;
        var pat = d.medPatients.find(function (p) { return p.id === pid; }), tName = tSel.options[tSel.selectedIndex].textContent.split(' (')[0];
        var dt = new Date().toISOString().slice(0, 10), isCash = (document.getElementById('mlPay').value === 'cash');
        d.medLabs.unshift({ date: dt, patientId: pid, patientName: pat ? pat.name : '', testName: tName, result: document.getElementById('mlResult').value, fee: fee });
        addPatientLedger(d, pid, pat ? pat.name : '', dt, 'تحاليل وأشعة', tName, fee, isCash ? fee : 0);
        postMedJr(appRef, dt, 'LAB', 'فحص طبي (' + tName + ') — ' + (pat ? pat.name : ''), [{ code: isCash ? '1101' : '11038', debit: fee, credit: 0 }, { code: '4105', debit: 0, credit: fee }]);
        appRef.saveDB(); appRef.navigate('med_labs');
      };
    };

    // 4. الصيدليات وصرف الأدوية والمستلزمات الطبية للمرضى
    app.modules.med_pharmacy = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var patOpts = '<option value="">-- اختر المريض (أو بيع نقدي) --</option>' + d.medPatients.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var drugOpts = '<option value="">-- اختر الدواء / المستلزم من المخزن --</option>' + (d.products || []).map(function (p) { return '<option value="' + p.id + '" data-sell="' + p.sellPrice + '">' + p.name + ' (متاح: ' + p.qty + ' - السعر: ' + p.sellPrice + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">💊 الصيدلية الداخلية وصرف الأدوية والروشتات</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.6fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">المريض</label><select id="rxPat" class="form-control">' + patOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الدواء / المستلزم *</label><select id="rxDrug" class="form-control">' + drugOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الكمية *</label><input id="rxQty" type="number" class="form-control" value="1" min="1"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">السعر *</label><input id="rxPrice" type="number" class="form-control" step="0.01"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">طريقة الصرف</label><select id="rxPay" class="form-control"><option value="cash">نقدي بالصيدلية</option><option value="account">إضافة لحساب المريض</option></select></div>' +
          '<button type="button" id="rxSaveBtn" class="btn btn-primary">+ صرف دواء</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>رقم الصرف</th><th>التاريخ</th><th>المريض</th><th>الدواء / المستلزم</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>' +
          d.medPharmacyRx.map(function (r) { return '<tr><td><b>#' + r.no + '</b></td><td>' + r.date + '</td><td>' + r.patientName + '</td><td><b>' + r.drugName + '</b></td><td>' + r.qty + '</td><td style="color:#059669;"><b>' + Number(r.total).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';

      document.getElementById('rxDrug').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt) document.getElementById('rxPrice').value = opt.getAttribute('data-sell') || 0;
      };
      document.getElementById('rxSaveBtn').onclick = function () {
        var did = document.getElementById('rxDrug').value, qty = Number(document.getElementById('rxQty').value || 0), pr = Number(document.getElementById('rxPrice').value || 0);
        if (!did || qty <= 0 || pr <= 0) return;
        var prod = d.products.find(function (x) { return x.id === did; }), pid = document.getElementById('rxPat').value;
        var pat = d.medPatients.find(function (p) { return p.id === pid; }), tot = Number((qty * pr).toFixed(2));
        var dt = new Date().toISOString().slice(0, 10), no = 'RX-' + (d.medPharmacyRx.length + 101), isCash = (document.getElementById('rxPay').value === 'cash');

        if (prod) {
          if (window.KorvexaInventoryMath) window.KorvexaInventoryMath.issueStock(prod, qty);
          else prod.qty = Math.max(0, Number(prod.qty || 0) - qty);
        }
        d.medPharmacyRx.unshift({ no: no, date: dt, patientId: pid, patientName: pat ? pat.name : 'عميل صيدلية خارجي', drugName: prod ? prod.name : '', qty: qty, total: tot });
        if (pat) addPatientLedger(d, pid, pat.name, dt, 'أدوية صيدلية', (prod ? prod.name : '') + ' × ' + qty, tot, isCash ? tot : 0);
        postMedJr(appRef, dt, no, 'صرف صيدلية #' + no, [{ code: isCash ? '1101' : '11038', debit: tot, credit: 0 }, { code: '4106', debit: 0, credit: tot }]);
        appRef.saveDB(); appRef.navigate('med_pharmacy');
      };
    };

    // 5. غرف المرضى وحسابات الإقامة الداخلية
    app.modules.med_rooms = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var patOpts = '<option value="">-- اختر المريض للتسكين --</option>' + d.medPatients.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var freeRoomsOpts = '<option value="">-- اختر الغرفة المتاحة --</option>' + d.medRooms.filter(function (r) { return r.status === 'متاحة'; }).map(function (r) { return '<option value="' + r.code + '">' + r.code + ' — ' + r.type + ' (' + r.dailyRate + '/ليلة)</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🛏️ غرف المرضى والرعاية المركزة وحسابات الإقامة</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.4fr 1fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">رقم/كود الغرفة</label><input id="rmCode" class="form-control" value="' + nextMedCode(d.medRooms, 'RM-') + '" readonly style="background:#fff;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">درجة الغرفة / القسم *</label><select id="rmType" class="form-control"><option value="غرفة إقامة عادية">غرفة إقامة عادية</option><option value="غرفة درجة أولى / جناح">غرفة درجة أولى / جناح</option><option value="رعاية مركزة (ICU)">رعاية مركزة (ICU)</option><option value="إفاقة / عمليات">إفاقة / عمليات</option></select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">سعر الليلة *</label><input id="rmRate" type="number" class="form-control" value="500"></div>' +
          '<button type="button" id="rmAddBtn" class="btn btn-info">+ إضافة غرفة</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">الغرفة المتاحة *</label><select id="adRoom" class="form-control">' + freeRoomsOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">المريض *</label><select id="adPat" class="form-control">' + patOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">عدد ليالي الإقامة *</label><input id="adNights" type="number" class="form-control" value="1" min="1"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">تاريخ الدخول</label><input id="adDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<button type="button" id="adSaveBtn" class="btn btn-primary">+ تسكين واحتساب الإقامة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>كود الغرفة</th><th>الدرجة / القسم</th><th>سعر الليلة</th><th>الحالة</th><th>المريض المقيم حالياً</th><th>إجراء</th></tr></thead><tbody>' +
          d.medRooms.map(function (r, idx) {
            return '<tr><td><b>' + r.code + '</b></td><td><b>' + r.type + '</b></td><td>' + Number(r.dailyRate).toFixed(2) + ' ' + cur + '</td>' +
              '<td><span class="badge ' + (r.status === 'متاحة' ? 'badge-green' : 'badge-red') + '">' + r.status + '</span></td>' +
              '<td>' + (r.currentPatient || '-') + '</td>' +
              '<td>' + (r.status === 'مشغولة' ? '<button type="button" class="btn btn-light" style="padding:3px 9px;font-size:.75rem;" data-checkout="' + idx + '">🚪 تسجيل خروج وإخلاء</button>' : '-') + '</td></tr>';
          }).join('') +
        '</tbody></table></div>';

      document.getElementById('rmAddBtn').onclick = function () {
        var rate = Number(document.getElementById('rmRate').value || 0); if (rate <= 0) return;
        d.medRooms.push({ code: document.getElementById('rmCode').value, type: document.getElementById('rmType').value, dailyRate: rate, status: 'متاحة', currentPatient: '' });
        appRef.saveDB(); appRef.navigate('med_rooms');
      };
      document.getElementById('adSaveBtn').onclick = function () {
        var rCode = document.getElementById('adRoom').value, pid = document.getElementById('adPat').value, nights = Number(document.getElementById('adNights').value || 1);
        if (!rCode || !pid || nights <= 0) return;
        var room = d.medRooms.find(function (r) { return r.code === rCode; }), pat = d.medPatients.find(function (p) { return p.id === pid; });
        var dt = document.getElementById('adDate').value, tot = Number((room.dailyRate * nights).toFixed(2));
        room.status = 'مشغولة'; room.currentPatient = pat ? pat.name : '';
        addPatientLedger(d, pid, pat ? pat.name : '', dt, 'إقامة داخلية', 'إقامة بغرفة ' + room.code + ' (' + room.type + ') لمدة ' + nights + ' ليلة', tot, 0);
        postMedJr(appRef, dt, room.code, 'إقامة داخلية للمريض ' + (pat ? pat.name : ''), [{ code: '11038', debit: tot, credit: 0 }, { code: '4106', debit: 0, credit: tot }]);
        appRef.saveDB(); appRef.navigate('med_rooms');
      };
      container.querySelectorAll('[data-checkout]').forEach(function (b) {
        b.onclick = function () {
          var r = d.medRooms[Number(b.getAttribute('data-checkout'))];
          r.status = 'متاحة'; r.currentPatient = '';
          appRef.saveDB(); appRef.navigate('med_rooms');
        };
      });
    };

    // 6. حسابات المرضى وكروت المتابعة الطبية والمالية
    app.modules.med_patient_acc = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var patOpts = '<option value="">-- اختر المريض لعرض كارت المتابعة وكشف الحساب --</option>' + d.medPatients.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📋 كارت متابعة المريض وكشف الحساب المالي الشامل</h2>' +
        '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'كارت متابعة وكشف حساب مريض\', document.getElementById(\'patCardPrintArea\').innerHTML)">🖨️ طباعة كارت المريض</button></div>' +
        '<div class="card"><select id="mpaPatSel" class="form-control" style="max-width:420px;">' + patOpts + '</select></div>' +
        '<div id="patCardPrintArea"></div>';

      document.getElementById('mpaPatSel').onchange = function () {
        var pid = this.value, pat = d.medPatients.find(function (p) { return p.id === pid; });
        var area = document.getElementById('patCardPrintArea');
        if (!pat) { area.innerHTML = ''; return; }

        var ledger = (d.medLedger || []).filter(function (l) { return l.patientId === pid; });
        var totDeb = ledger.reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
        var totCrd = ledger.reduce(function (s, l) { return s + Number(l.credit || 0); }, 0);
        var remBal = Math.max(0, totDeb - totCrd);

        area.innerHTML =
          '<div class="card" style="border-right:4px solid #0284c7;">' +
            '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">' +
              '<div><h3 style="margin:0;">' + pat.name + ' (' + pat.code + ')</h3><div style="color:#64748b;font-size:.84rem;">الطبيب المعالج: <b>' + (pat.doctor || '-') + '</b> | التشخيص: <b>' + (pat.diagnosis || '-') + '</b> | خطة العلاج: <b>' + (pat.treatmentPlan || '-') + '</b> (' + (pat.expectedDuration || '') + ')</div></div>' +
              '<div style="text-align:left;"><div style="font-size:.8rem;color:#64748b;">الرصيد المستحق على المريض</div><div style="font-size:1.35rem;font-weight:900;color:#dc2626;">' + remBal.toFixed(2) + ' ' + cur + '</div></div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;margin-top:12px;border-top:1px solid #f1f5f9;padding-top:10px;">' +
              '<input id="mpaPayAmt" type="number" class="form-control" style="max-width:180px;" placeholder="سداد دفعة من الحساب">' +
              '<button type="button" id="mpaPayBtn" class="btn btn-primary">💰 تحصيل دفعة وتصفية الحساب</button>' +
              '<input id="mpaNoteInp" class="form-control" placeholder="إضافة ملاحظة متابعة طبية جديدة في الكارت...">' +
              '<button type="button" id="mpaAddNoteBtn" class="btn btn-info">+ تسجيل متابعة</button>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<h4 style="margin:0 0 10px;">💳 كشف حساب الخدمات الطبية والإقامة والصيدلية</h4>' +
            '<table class="kv-table"><thead><tr><th>التاريخ</th><th>القسم</th><th>البيان</th><th>المستحق (+)</th><th>المسدد (-)</th></tr></thead><tbody>' +
              ledger.map(function (l) { return '<tr><td>' + l.date + '</td><td><span class="badge badge-blue">' + l.type + '</span></td><td>' + l.desc + '</td><td style="color:#dc2626;">' + (l.debit > 0 ? l.debit.toFixed(2) : '-') + '</td><td style="color:#059669;">' + (l.credit > 0 ? l.credit.toFixed(2) : '-') + '</td></tr>'; }).join('') +
            '</tbody></table>' +
          '</div>' +
          '<div class="card">' +
            '<h4 style="margin:0 0 10px;">🩺 سجل زيارات وملاحظات المتابعة الطبية</h4>' +
            (pat.followUpNotes && pat.followUpNotes.length ? pat.followUpNotes.map(function (n) {
              return '<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;"><b>' + n.date + ':</b> ' + n.note + '</div>';
            }).join('') : '<div style="color:#64748b;">لا توجد ملاحظات متابعة مسجلة بعد.</div>') +
          '</div>';

        document.getElementById('mpaPayBtn').onclick = function () {
          var amt = Number(document.getElementById('mpaPayAmt').value || 0); if (amt <= 0) return;
          var dt = new Date().toISOString().slice(0, 10);
          addPatientLedger(d, pid, pat.name, dt, 'تحصيل نقدي', 'سداد من حساب المريض', 0, amt);
          postMedJr(appRef, dt, pat.code, 'تحصيل من حساب المريض ' + pat.name, [{ code: '1101', debit: amt, credit: 0 }, { code: '11038', debit: 0, credit: amt }]);
          appRef.saveDB(); document.getElementById('mpaPatSel').onchange();
        };
        document.getElementById('mpaAddNoteBtn').onclick = function () {
          var txt = document.getElementById('mpaNoteInp').value.trim(); if (!txt) return;
          pat.followUpNotes = pat.followUpNotes || [];
          pat.followUpNotes.unshift({ date: new Date().toISOString().slice(0, 10), note: txt });
          appRef.saveDB(); document.getElementById('mpaPatSel').onchange();
        };
      };
    };

    // 7. سيارات الإسعاف والنقل الطبي ومصروفاتها (51072)
    app.modules.med_transport = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var ambOpts = '<option value="">-- اختر سيارة الإسعاف --</option>' + d.medAmbulances.map(function (a) { return '<option value="' + a.code + '">' + a.code + ' — ' + a.plate + '</option>'; }).join('');
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🚑 سيارات الإسعاف والنقل الطبي ومصروفاتها</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.4fr 1.4fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود السيارة</label><input id="maCode" class="form-control" value="' + nextMedCode(d.medAmbulances, 'AMB-MED-') + '" readonly style="background:#fff;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">رقم اللوحة والتجهيز *</label><input id="maPlate" class="form-control" placeholder="إسعاف مجهزة ICU - أ ب 999"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">السائق والمسعف</label><input id="maCrew" class="form-control"></div>' +
          '<button type="button" id="maAddBtn" class="btn btn-info">+ إضافة سيارة إسعاف</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.2fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">السيارة *</label><select id="malAmb" class="form-control">' + ambOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">البند *</label><select id="malCat" class="form-control"><option value="وقود وصيانة إسعاف">وقود وصيانة إسعاف</option><option value="أكسجين ومستلزمات إسعاف">أكسجين ومستلزمات إسعاف</option><option value="إيراد نقل حالة إسعاف (+)">إيراد نقل حالة إسعاف (+)</option></select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">المبلغ *</label><input id="malAmt" type="number" class="form-control"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">التاريخ</label><input id="malDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<button type="button" id="malSave" class="btn btn-primary">+ تسجيل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>السيارة</th><th>البند</th><th>المبلغ</th></tr></thead><tbody>' +
          d.medAmbLogs.map(function (l) { return '<tr><td>' + l.date + '</td><td><b>' + l.amb + '</b></td><td>' + l.cat + '</td><td><b>' + Number(l.amount).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('maAddBtn').onclick = function () {
        var pl = document.getElementById('maPlate').value.trim(); if (!pl) return;
        d.medAmbulances.push({ code: document.getElementById('maCode').value, plate: pl, crew: document.getElementById('maCrew').value });
        appRef.saveDB(); appRef.navigate('med_transport');
      };
      document.getElementById('malSave').onclick = function () {
        var sel = document.getElementById('malAmb'), amt = Number(document.getElementById('malAmt').value || 0);
        if (!sel.value || amt <= 0) return;
        var dt = document.getElementById('malDate').value, cat = document.getElementById('malCat').value, aTxt = sel.options[sel.selectedIndex].textContent;
        d.medAmbLogs.unshift({ date: dt, amb: aTxt, cat: cat, amount: amt });
        if (cat.indexOf('إيراد') !== -1) {
          postMedJr(appRef, dt, sel.value, 'إيراد نقل إسعاف — ' + aTxt, [{ code: '1101', debit: amt, credit: 0 }, { code: '4106', debit: 0, credit: amt }]);
        } else {
          postMedJr(appRef, dt, sel.value, 'مصروف إسعاف (' + cat + ') — ' + aTxt, [{ code: '51072', debit: amt, credit: 0 }, { code: '1101', debit: 0, credit: amt }]);
        }
        appRef.saveDB(); appRef.navigate('med_transport');
      };
    };

    // 8. أصول المستشفى من أسرة وأجهزة طبية ومعدات (حساب 1202)
    app.modules.med_assets = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var totAssets = d.medAssets.reduce(function (s, a) { return s + Number(a.value || 0); }, 0);
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🩺 أصول المستشفى (الأسرة والأجهزة الطبية والمعدات — حساب 1202)</h2><div><b>إجمالي الأصول الطبية: ' + totAssets.toFixed(2) + ' ' + cur + '</b></div></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.5fr 1.2fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود الأصل الطبي</label><input id="masCode" class="form-control" value="' + nextMedCode(d.medAssets, 'EQP-MED-') + '" readonly style="background:#f8fafc;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">اسم الجهاز / السرير *</label><input id="masName" class="form-control" placeholder="جهاز سونار / سرير رعاية / جهاز تنفس"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">القسم / الموقع</label><input id="masDept" class="form-control" placeholder="الأشعة / الرعاية المركزة / العمليات"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">القيمة الشرائية *</label><input id="masVal" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الحالة الفنية</label><select id="masState" class="form-control"><option value="يعمل بكفاءة">يعمل بكفاءة</option><option value="يحتاج معايرة / صيانة">يحتاج معايرة / صيانة</option></select></div>' +
          '<button type="button" id="masAddBtn" class="btn btn-primary">+ إثبات أصل طبي</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>الجهاز / السرير</th><th>القسم</th><th>الحالة الفنية</th><th>القيمة الدفترية (1202)</th></tr></thead><tbody>' +
          d.medAssets.map(function (a) { return '<tr><td><b>' + a.code + '</b></td><td><b>' + a.name + '</b></td><td>' + a.dept + '</td><td><span class="badge badge-green">' + a.state + '</span></td><td><b>' + Number(a.value).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('masAddBtn').onclick = function () {
        var nm = document.getElementById('masName').value.trim(), val = Number(document.getElementById('masVal').value || 0);
        if (!nm || val <= 0) return;
        var code = document.getElementById('masCode').value, dt = new Date().toISOString().slice(0, 10);
        d.medAssets.unshift({ code: code, name: nm, dept: document.getElementById('masDept').value || 'عام', value: val, state: document.getElementById('masState').value });
        postMedJr(appRef, dt, code, 'إثبات أصل طبي: ' + nm, [{ code: '1202', debit: val, credit: 0 }, { code: '1102', debit: 0, credit: val }]);
        appRef.saveDB(); appRef.navigate('med_assets');
      };
    };

    // 9. التقرير المالي المستقل لقطاع المستشفيات والعيادات
    app.modules.med_report = function (container, appRef) {
      ensureMedSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var clinicRev = d.medVisits.reduce(function (s, x) { return s + Number(x.fee || 0); }, 0) + d.medLabs.reduce(function (s, x) { return s + Number(x.fee || 0); }, 0);
      var pharRev = d.medPharmacyRx.reduce(function (s, x) { return s + Number(x.total || 0); }, 0);
      var ambExp = d.medAmbLogs.filter(function (x) { return x.cat.indexOf('إيراد') === -1; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
      var assetsVal = d.medAssets.reduce(function (s, x) { return s + Number(x.value || 0); }, 0);

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📊 التقرير المالي المستقل لقطاع المستشفيات والعيادات</h2><button class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'التقرير المالي للمستشفى\', document.getElementById(\'medRepArea\').innerHTML)">🖨️ طباعة</button></div>' +
        '<div id="medRepArea" style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;">' +
          '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">إيرادات العيادات والتحاليل (4105)</div><div style="font-size:1.25rem;font-weight:900;color:#059669;">' + clinicRev.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">إيرادات الصيدلية (4106)</div><div style="font-size:1.25rem;font-weight:900;color:#0284c7;">' + pharRev.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">مصروفات الإسعاف والنقل (51072)</div><div style="font-size:1.25rem;font-weight:900;color:#dc2626;">' + ambExp.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">قيمة الأصول الطبية (1202)</div><div style="font-size:1.25rem;font-weight:900;color:#4f46e5;">' + assetsVal.toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>';
    };

    if (app.db) { ensureMedSetup(app); app.buildSidebar(); }
  }

  initMedicalModule();
})();
