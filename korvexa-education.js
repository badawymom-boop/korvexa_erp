/* korvexa-education.js v1.0 — منظومة قطاع التعليم والمدارس المستقلة (طلاب + موظفون + جداول + باصات مدرسية + حسابات وتقرير مستقل) */
(function () {
  'use strict';

  var EDU_ACCOUNTS = [
    { code: '11037', name: 'ذمم الطلاب وأقساط المصروفات الدراسية', type: 'أصول' },
    { code: '4104', name: 'إيرادات المصروفات الدراسية والباص المدرسي', type: 'إيرادات' },
    { code: '51061', name: 'مرتبات وامتيازات هيئة التدريس والعاملين بالمدرسة', type: 'مصروفات' },
    { code: '51062', name: 'مصروفات وتشغيل حافلات ووسائل نقل المدرسة', type: 'مصروفات' }
  ];

  function ensureEduSetup(app) {
    var d = app.db;
    ['eduStudents', 'eduFees', 'eduStaff', 'eduSchedules', 'eduBuses', 'eduBusLogs', 'accounts'].forEach(function (k) {
      if (!Array.isArray(d[k])) d[k] = [];
    });
    EDU_ACCOUNTS.forEach(function (acc) {
      if (!d.accounts.some(function (a) { return a.code === acc.code; })) {
        d.accounts.push({ code: acc.code, name: acc.name, type: acc.type });
      }
    });
  }

  function postEduJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no, date: date || new Date().toISOString().slice(0, 10), ref: ref || '', memo: memo || '', costCenter: 'CC-EDU', lines: lines || []
    });
  }

  function nextEduCode(arr, prefix) {
    var max = 100;
    (arr || []).forEach(function (x) {
      var m = String(x.code || '').match(/(\d+)$/);
      if (m && Number(m[1]) > max) max = Number(m[1]);
    });
    return prefix + (max + 1);
  }

  function initEducationModule() {
    var app = window.Korvexa;
    if (!app || app._eduStandaloneDone) return;
    app._eduStandaloneDone = true;

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var eduGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_edu'; });
      if (eduGrp) {
        eduGrp.children = [
          { id: 'edu_students', title: 'شؤون الطلاب والرسوم' },
          { id: 'edu_fees', title: 'تحصيل المصروفات والأقساط' },
          { id: 'edu_staff', title: 'موظفو المدرسة ومرتباتهم وامتيازاتهم' },
          { id: 'edu_schedules', title: 'الجداول الدراسية والحصص' },
          { id: 'edu_transport', title: 'حافلات ووسائل نقل المدرسة' },
          { id: 'edu_report', title: 'التقرير المالي المستقل للمدرسة' }
        ];
      }
      origBuildSb();
    };

    // 1. شؤون الطلاب
    app.modules.edu_students = function (container, appRef) {
      ensureEduSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var totReq = d.eduStudents.reduce(function (s, x) { return s + Number(x.totalRequired || 0); }, 0);
      var totPaid = d.eduFees.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);

      container.innerHTML =
        '<div class="page-header"><div><h2 class="page-title">🎓 شؤون الطلاب والمراحل الدراسية</h2><div style="font-size:.82rem;color:#64748b;">تكويد مستقل للطلاب (STU) وربط الرسوم واشتراك الباص المدرسي</div></div>' +
        '<div style="display:flex;gap:8px;"><button class="btn btn-primary" onclick="Korvexa.navigate(\'edu_fees\')">💳 تحصيل رسوم</button><button class="btn btn-info" onclick="Korvexa.navigate(\'edu_report\')">📊 التقرير المالي</button></div></div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;border-right:4px solid #0284c7;"><div style="font-size:.78rem;color:#64748b;">الطلاب المقيدون</div><div style="font-size:1.25rem;font-weight:900;color:#0284c7;">' + d.eduStudents.length + ' طالب</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #6366f1;"><div style="font-size:.78rem;color:#64748b;">إجمالي الرسوم المقررة</div><div style="font-size:1.25rem;font-weight:900;color:#4f46e5;">' + totReq.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #10b981;"><div style="font-size:.78rem;color:#64748b;">المحصّل (4104)</div><div style="font-size:1.25rem;font-weight:900;color:#059669;">' + totPaid.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #ef4444;"><div style="font-size:.78rem;color:#64748b;">المتبقي</div><div style="font-size:1.25rem;font-weight:900;color:#dc2626;">' + Math.max(0, totReq - totPaid).toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.5fr 1.2fr 1.1fr 1fr 1fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود الطالب</label><input id="stCode" class="form-control" value="' + nextEduCode(d.eduStudents, 'STU-') + '" readonly style="background:#fff;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">اسم الطالب *</label><input id="stName" class="form-control"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الصف / الفصل *</label><input id="stGrade" class="form-control" placeholder="1/أ ابتدائي"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">ولي الأمر</label><input id="stPhone" class="form-control"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الرسوم الدراسية *</label><input id="stFee" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">اشتراك الباص</label><input id="stBus" type="number" class="form-control" value="0"></div>' +
          '<button type="button" id="stAddBtn" class="btn btn-primary">+ قيد</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>الطالب</th><th>الصف</th><th>ولي الأمر</th><th>الإجمالي</th><th>المسدد</th><th>المتبقي</th></tr></thead><tbody>' +
          d.eduStudents.map(function (s) {
            var paid = d.eduFees.filter(function (f) { return f.studentId === s.id; }).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);
            var rem = Math.max(0, Number(s.totalRequired || 0) - paid);
            return '<tr><td><b>' + s.code + '</b></td><td><b>' + s.name + '</b></td><td><span class="badge badge-blue">' + s.grade + '</span></td><td>' + (s.phone || '-') + '</td><td>' + Number(s.totalRequired).toFixed(2) + '</td><td style="color:#059669;"><b>' + paid.toFixed(2) + '</b></td><td style="color:#dc2626;"><b>' + rem.toFixed(2) + '</b></td></tr>';
          }).join('') +
        '</tbody></table></div>';

      document.getElementById('stAddBtn').onclick = function () {
        var nm = document.getElementById('stName').value.trim(), gr = document.getElementById('stGrade').value.trim();
        if (!nm || !gr) return;
        var f = Number(document.getElementById('stFee').value || 0), b = Number(document.getElementById('stBus').value || 0);
        d.eduStudents.unshift({ id: 'stu_' + Date.now().toString(36), code: document.getElementById('stCode').value, name: nm, grade: gr, phone: document.getElementById('stPhone').value, totalRequired: f + b });
        appRef.saveDB(); appRef.navigate('edu_students');
      };
    };

    // 2. تحصيل المصروفات الدراسية
    app.modules.edu_fees = function (container, appRef) {
      ensureEduSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var stuOpts = '<option value="">-- اختر الطالب --</option>' + d.eduStudents.map(function (s) { return '<option value="' + s.id + '">' + s.code + ' — ' + s.name + '</option>'; }).join('');
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">💳 تحصيل المصروفات الدراسية والباص</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.6fr 1.2fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">الطالب *</label><select id="efStu" class="form-control">' + stuOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">البند</label><select id="efNote" class="form-control"><option value="قسط مصروفات دراسية">قسط مصروفات دراسية</option><option value="اشتراك باص مدرسي">اشتراك باص مدرسي</option><option value="كتب وأنشطة">كتب وأنشطة</option></select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">المبلغ *</label><input id="efAmt" type="number" class="form-control"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الخزينة / البنك</label><select id="efAcc" class="form-control"><option value="1101">الخزينة (1101)</option><option value="1102">البنك (1102)</option></select></div>' +
          '<button type="button" id="efSave" class="btn btn-primary">+ تحصيل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الإيصال</th><th>التاريخ</th><th>الطالب</th><th>البند</th><th>المبلغ</th></tr></thead><tbody>' +
          d.eduFees.map(function (f) { return '<tr><td><b>#' + f.no + '</b></td><td>' + f.date + '</td><td><b>' + f.studentName + '</b></td><td>' + f.note + '</td><td style="color:#059669;"><b>' + Number(f.amount).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('efSave').onclick = function () {
        var sid = document.getElementById('efStu').value, amt = Number(document.getElementById('efAmt').value || 0);
        if (!sid || amt <= 0) return;
        var stu = d.eduStudents.find(function (s) { return s.id === sid; });
        var dt = new Date().toISOString().slice(0, 10), no = 'EDU-RCV-' + (d.eduFees.length + 101);
        d.eduFees.unshift({ no: no, date: dt, studentId: sid, studentName: stu ? stu.name : '', note: document.getElementById('efNote').value, amount: amt });
        postEduJr(appRef, dt, no, 'تحصيل رسوم مدرسية #' + no + ' (' + (stu ? stu.name : '') + ')', [{ code: document.getElementById('efAcc').value, debit: amt, credit: 0 }, { code: '4104', debit: 0, credit: amt }]);
        appRef.saveDB(); appRef.navigate('edu_fees');
      };
    };

    // 3. موظفو المدرسة ومرتباتهم وامتيازاتهم ومصروفاتهم
    app.modules.edu_staff = function (container, appRef) {
      ensureEduSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var totNet = d.eduStaff.reduce(function (s, m) { return s + (Number(m.basic || 0) + Number(m.perks || 0) - Number(m.deductions || 0)); }, 0);
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">👩‍🏫 هيئة التدريس وموظفو المدرسة (المرتبات والامتيازات والمصروفات)</h2>' +
        '<button type="button" id="btnPostEduPay" class="btn btn-primary">✅ ترحيل الرواتب لحساب 51061 (' + totNet.toFixed(2) + ')</button></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.4fr 1.2fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود الموظف</label><input id="esCode" class="form-control" value="' + nextEduCode(d.eduStaff, 'TCH-') + '" readonly style="background:#f8fafc;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الاسم *</label><input id="esName" class="form-control"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">التخصص / الوظيفة *</label><input id="esRole" class="form-control" placeholder="مدرس / إداري / مشرف"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الراتب الأساسي *</label><input id="esBasic" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">الامتيازات والبدلات</label><input id="esPerks" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">مصروفات / خصومات</label><input id="esDed" type="number" class="form-control" value="0"></div>' +
          '<button type="button" id="esAdd" class="btn btn-primary">+ إضافة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>الاسم</th><th>الوظيفة</th><th>الأساسي</th><th>الامتيازات</th><th>المصروفات/الخصم</th><th>الصافي</th></tr></thead><tbody>' +
          d.eduStaff.map(function (m) {
            var net = Number(m.basic || 0) + Number(m.perks || 0) - Number(m.deductions || 0);
            return '<tr><td><b>' + m.code + '</b></td><td><b>' + m.name + '</b></td><td>' + m.role + '</td><td>' + Number(m.basic).toFixed(2) + '</td><td style="color:#059669;">+' + Number(m.perks).toFixed(2) + '</td><td style="color:#dc2626;">-' + Number(m.deductions).toFixed(2) + '</td><td><b>' + net.toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('') +
        '</tbody></table></div>';
      document.getElementById('esAdd').onclick = function () {
        var nm = document.getElementById('esName').value.trim(); if (!nm) return;
        d.eduStaff.unshift({ code: document.getElementById('esCode').value, name: nm, role: document.getElementById('esRole').value || 'معلم', basic: Number(document.getElementById('esBasic').value || 0), perks: Number(document.getElementById('esPerks').value || 0), deductions: Number(document.getElementById('esDed').value || 0) });
        appRef.saveDB(); appRef.navigate('edu_staff');
      };
      document.getElementById('btnPostEduPay').onclick = function () {
        if (totNet <= 0) return;
        postEduJr(appRef, new Date().toISOString().slice(0, 10), 'EDU-PAY', 'رواتب وامتيازات المدرسة', [{ code: '51061', debit: totNet, credit: 0 }, { code: '1101', debit: 0, credit: totNet }]);
        appRef.saveDB(); appRef.toast('✅ تم ترحيل رواتب المدرسة');
      };
    };

    // 4. الجداول الدراسية والحصص
    app.modules.edu_schedules = function (container, appRef) {
      ensureEduSetup(appRef);
      var d = appRef.db;
      var tOpts = '<option value="">-- المعلم --</option>' + d.eduStaff.map(function (t) { return '<option value="' + t.name + '">' + t.name + '</option>'; }).join('');
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📅 الجداول الدراسية وتوزيع الحصص</h2><button class="btn btn-light" onclick="KorvexaPrint.printHTML(\'الجدول الدراسي\', document.getElementById(\'eduSchBox\').innerHTML)">🖨️ طباعة</button></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1fr 1.2fr 1.3fr 1fr auto;gap:10px;">' +
          '<select id="sdDay" class="form-control"><option>الأحد</option><option>الاثنين</option><option>الثلاثاء</option><option>الأربعاء</option><option>الخميس</option></select>' +
          '<input id="sdCls" class="form-control" placeholder="الفصل (1/أ)">' +
          '<input id="sdSub" class="form-control" placeholder="المادة">' +
          '<select id="sdTch" class="form-control">' + tOpts + '</select>' +
          '<input id="sdTim" class="form-control" placeholder="الحصة والتوقيت">' +
          '<button type="button" id="sdAdd" class="btn btn-primary">+ إضافة</button>' +
        '</div>' +
        '<div class="card" id="eduSchBox"><table class="kv-table"><thead><tr><th>اليوم</th><th>الفصل</th><th>المادة</th><th>المعلم</th><th>الحصة</th></tr></thead><tbody>' +
          d.eduSchedules.map(function (s) { return '<tr><td><b>' + s.day + '</b></td><td>' + s.cls + '</td><td><b>' + s.sub + '</b></td><td>' + s.tch + '</td><td>' + s.tim + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('sdAdd').onclick = function () {
        var c = document.getElementById('sdCls').value.trim(), s = document.getElementById('sdSub').value.trim(); if (!c || !s) return;
        d.eduSchedules.push({ day: document.getElementById('sdDay').value, cls: c, sub: s, tch: document.getElementById('sdTch').value || '-', tim: document.getElementById('sdTim').value || 'الحصة 1' });
        appRef.saveDB(); appRef.navigate('edu_schedules');
      };
    };

    // 5. حافلات ووسائل نقل المدرسة ومصروفاتها (51062)
    app.modules.edu_transport = function (container, appRef) {
      ensureEduSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var busOpts = '<option value="">-- اختر الحافلة --</option>' + d.eduBuses.map(function (b) { return '<option value="' + b.code + '">' + b.code + ' — ' + b.plate + ' (خط: ' + b.route + ')</option>'; }).join('');
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🚌 حافلات ووسائل نقل المدرسة ومصروفاتها</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.2fr 1.3fr 1.3fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">كود الباص</label><input id="ebCode" class="form-control" value="' + nextEduCode(d.eduBuses, 'BUS-EDU-') + '" readonly style="background:#fff;font-weight:800;"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">رقم اللوحة والموديل *</label><input id="ebPlate" class="form-control" placeholder="باص مرسيدس - أ ب 123"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">السائق والمشرفة</label><input id="ebDriver" class="form-control" placeholder="اسم السائق / المشرفة"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">خط السير والمنطقة</label><input id="ebRoute" class="form-control" placeholder="المعادي / مدينة نصر..."></div>' +
          '<button type="button" id="ebAddBus" class="btn btn-info">+ إضافة باص</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.2fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.74rem;font-weight:700;">الحافلة *</label><select id="eblBus" class="form-control">' + busOpts + '</select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">بند المصروف *</label><select id="eblCat" class="form-control"><option value="وقود وسولار">وقود وسولار</option><option value="زيت وصيانة">زيت وصيانة</option><option value="كاوتش وتراخيص">كاوتش وتراخيص</option></select></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">التكلفة *</label><input id="eblAmt" type="number" class="form-control" placeholder="0.00"></div>' +
          '<div><label style="font-size:.74rem;font-weight:700;">التاريخ</label><input id="eblDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<button type="button" id="eblSave" class="btn btn-primary">+ تسجيل مصروف نقل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الحافلة</th><th>البند</th><th>التكلفة (حساب 51062)</th></tr></thead><tbody>' +
          d.eduBusLogs.map(function (l) { return '<tr><td>' + l.date + '</td><td><b>' + l.bus + '</b></td><td>' + l.cat + '</td><td style="color:#dc2626;"><b>' + Number(l.amount).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('ebAddBus').onclick = function () {
        var pl = document.getElementById('ebPlate').value.trim(); if (!pl) return;
        d.eduBuses.push({ code: document.getElementById('ebCode').value, plate: pl, driver: document.getElementById('ebDriver').value, route: document.getElementById('ebRoute').value });
        appRef.saveDB(); appRef.navigate('edu_transport');
      };
      document.getElementById('eblSave').onclick = function () {
        var sel = document.getElementById('eblBus'), amt = Number(document.getElementById('eblAmt').value || 0);
        if (!sel.value || amt <= 0) return;
        var dt = document.getElementById('eblDate').value, bTxt = sel.options[sel.selectedIndex].textContent, cat = document.getElementById('eblCat').value;
        d.eduBusLogs.unshift({ date: dt, bus: bTxt, cat: cat, amount: amt });
        postEduJr(appRef, dt, sel.value, 'مصروف نقل مدرسي (' + cat + ') — ' + bTxt, [{ code: '51062', debit: amt, credit: 0 }, { code: '1101', debit: 0, credit: amt }]);
        appRef.saveDB(); appRef.navigate('edu_transport');
      };
    };

    // 6. التقرير المالي المستقل لقطاع التعليم
    app.modules.edu_report = function (container, appRef) {
      ensureEduSetup(appRef);
      var d = appRef.db, cur = (d.settings && d.settings.currency) || 'ج.م';
      var rev = d.eduFees.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
      var staffExp = d.eduStaff.reduce(function (s, m) { return s + (Number(m.basic || 0) + Number(m.perks || 0) - Number(m.deductions || 0)); }, 0);
      var busExp = d.eduBusLogs.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
      var net = rev - (staffExp + busExp);

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📊 التقرير المالي المستقل لقطاع التعليم والمدارس</h2><button class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'التقرير المالي للمدرسة\', document.getElementById(\'eduRepArea\').innerHTML)">🖨️ طباعة</button></div>' +
        '<div id="eduRepArea">' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">إيرادات الطلاب والباص (4104)</div><div style="font-size:1.25rem;font-weight:900;color:#059669;">' + rev.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">مرتبات وامتيازات المدرسة (51061)</div><div style="font-size:1.25rem;font-weight:900;color:#dc2626;">' + staffExp.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.78rem;color:#64748b;">تكلفة حافلات النقل (51062)</div><div style="font-size:1.25rem;font-weight:900;color:#d97706;">' + busExp.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;background:#0f172a;color:#fff;"><div style="font-size:.78rem;color:#cbd5e1;">صافي فائض / عجز المدرسة</div><div style="font-size:1.3rem;font-weight:900;color:' + (net >= 0 ? '#10b981' : '#ef4444') + ';">' + net.toFixed(2) + ' ' + cur + '</div></div>' +
          '</div>' +
        '</div>';
    };

    if (app.db) { ensureEduSetup(app); app.buildSidebar(); }
  }

  initEducationModule();
})();
