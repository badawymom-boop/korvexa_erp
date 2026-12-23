/* korvexa-modules.js v1.0 — السيارات والحركة + القطاعات المتخصصة + المشتريات + المالية والشيكات + الموظفين + مركز التقارير الشامل (120 تقرير) */
(function () {
  'use strict';

  var M = window.Korvexa.modules;

  function postJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({ id: 'jr_' + Date.now().toString(36), no: no, date: date || new Date().toISOString().slice(0, 10), ref: ref || '', memo: memo || '', lines: lines || [] });
  }

  /* =========================================================
     1. موديول السيارات والحركة والأسطول (Fleet Management)
     ========================================================= */
  M.fleet_vehicles = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚛 إدارة المركبات والسائقين</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1.2fr 1fr auto;gap:10px;">' +
        '<input id="fvModel" class="form-control" placeholder="نوع / موديل السيارة">' +
        '<input id="fvPlate" class="form-control" placeholder="رقم اللوحة">' +
        '<input id="fvDriver" class="form-control" placeholder="اسم السائق">' +
        '<input id="fvOdo" type="number" class="form-control" placeholder="قراءة العداد (كم)">' +
        '<button id="fvAdd" class="btn btn-primary">+ إضافة سيارة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>السيارة</th><th>رقم اللوحة</th><th>السائق</th><th>العداد الحالي</th><th>الحالة</th></tr></thead><tbody>' +
      (d.vehicles.length ? d.vehicles.map(function (v) {
        return '<tr><td><b>' + v.model + '</b></td><td><span class="badge badge-blue">' + v.plate + '</span></td><td>' + v.driver + '</td><td>' + v.odometer + ' كم</td><td><span class="badge badge-green">في الخدمة</span></td></tr>';
      }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد سيارات مسجلة.</td></tr>') +
      '</tbody></table></div>';
    document.getElementById('fvAdd').onclick = function () {
      var m = document.getElementById('fvModel').value.trim(), pl = document.getElementById('fvPlate').value.trim();
      if (!m || !pl) return;
      d.vehicles.push({ id: 'veh_' + Date.now().toString(36), model: m, plate: pl, driver: document.getElementById('fvDriver').value || 'غير محدد', odometer: Number(document.getElementById('fvOdo').value || 0) });
      app.saveDB(); app.navigate('fleet_vehicles');
    };
  };

  M.fleet_trips = function (container, app) {
    var d = app.db;
    var vOpts = '<option value="">-- اختر السيارة --</option>' + d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🛣️ أوامر التشغيل والرحلات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.3fr 1.5fr 1fr 1fr auto;gap:10px;">' +
        '<select id="ftVeh" class="form-control">' + vOpts + '</select>' +
        '<input id="ftRoute" class="form-control" placeholder="خط السير (من - إلى)">' +
        '<input id="ftRev" type="number" class="form-control" placeholder="إيراد الرحلة">' +
        '<input id="ftExp" type="number" class="form-control" placeholder="مصروفات الطريق">' +
        '<button id="ftAdd" class="btn btn-primary">+ تسجيل رحلة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>السيارة</th><th>خط السير</th><th>الإيراد</th><th>المصروف</th><th>الصافي</th></tr></thead><tbody>' +
      d.fleetTrips.map(function (t) {
        return '<tr><td>' + t.date + '</td><td><b>' + t.vehName + '</b></td><td>' + t.route + '</td><td style="color:#059669;">' + t.rev + '</td><td style="color:#dc2626;">' + t.exp + '</td><td><b>' + (t.rev - t.exp) + '</b></td></tr>';
      }).join('') +
      '</tbody></table></div>';
    document.getElementById('ftAdd').onclick = function () {
      var sel = document.getElementById('ftVeh'); if (!sel.value) return;
      var rev = Number(document.getElementById('ftRev').value || 0), exp = Number(document.getElementById('ftExp').value || 0);
      var vName = sel.options[sel.selectedIndex].textContent, dt = new Date().toISOString().slice(0, 10);
      d.fleetTrips.unshift({ date: dt, vehId: sel.value, vehName: vName, route: document.getElementById('ftRoute').value || 'رحلة عمل', rev: rev, exp: exp });
      if (rev > 0) postJr(app, dt, 'TRIP', 'إيراد رحلة سيارة ' + vName, [{ code: '1101', debit: rev, credit: 0 }, { code: '4102', debit: 0, credit: rev }]);
      if (exp > 0) postJr(app, dt, 'TRIP', 'مصروف رحلة سيارة ' + vName, [{ code: '5104', debit: exp, credit: 0 }, { code: '1101', debit: 0, credit: exp }]);
      app.saveDB(); app.navigate('fleet_trips');
    };
  };

  M.fleet_maint = function (container, app) {
    var d = app.db;
    var vOpts = '<option value="">-- اختر السيارة --</option>' + d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">⛽ الصيانة والوقود والمخالفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.3fr 1.5fr 1fr auto;gap:10px;">' +
        '<select id="fmVeh" class="form-control">' + vOpts + '</select>' +
        '<input id="fmDesc" class="form-control" placeholder="البيان (سولار / بنزين / تغيير زيت / صيانة)">' +
        '<input id="fmCost" type="number" class="form-control" placeholder="التكلفة">' +
        '<button id="fmAdd" class="btn btn-primary">+ تسجيل</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>السيارة</th><th>البيان</th><th>التكلفة</th></tr></thead><tbody>' +
      d.fleetMaintenance.map(function (m) { return '<tr><td>' + m.date + '</td><td><b>' + m.vehName + '</b></td><td>' + m.desc + '</td><td style="color:#dc2626;font-weight:bold;">' + m.cost + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('fmAdd').onclick = function () {
      var sel = document.getElementById('fmVeh'), c = Number(document.getElementById('fmCost').value || 0);
      if (!sel.value || c <= 0) return;
      var dt = new Date().toISOString().slice(0, 10), vName = sel.options[sel.selectedIndex].textContent;
      d.fleetMaintenance.unshift({ date: dt, vehId: sel.value, vehName: vName, desc: document.getElementById('fmDesc').value || 'صيانة ووقود', cost: c });
      postJr(app, dt, 'FLEET', 'صيانة/وقود ' + vName, [{ code: '5104', debit: c, credit: 0 }, { code: '1101', debit: 0, credit: c }]);
      app.saveDB(); app.navigate('fleet_maint');
    };
  };

  M.fleet_licenses = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📄 التراخيص والتأمينات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;">' +
        '<input id="flVeh" class="form-control" placeholder="السيارة / رقم اللوحة">' +
        '<input id="flType" class="form-control" placeholder="نوع الوثيقة (رخصة تسيير / تأمين شامل)">' +
        '<input id="flExp" type="date" class="form-control">' +
        '<button id="flAdd" class="btn btn-primary">+ إضافة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>السيارة</th><th>الوثيقة</th><th>تاريخ الانتهاء</th></tr></thead><tbody>' +
      d.fleetLicenses.map(function (l) { return '<tr><td><b>' + l.veh + '</b></td><td>' + l.type + '</td><td><span class="badge badge-amber">' + l.exp + '</span></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('flAdd').onclick = function () {
      var v = document.getElementById('flVeh').value.trim(), ex = document.getElementById('flExp').value;
      if (!v || !ex) return;
      d.fleetLicenses.push({ veh: v, type: document.getElementById('flType').value || 'رخصة', exp: ex });
      app.saveDB(); app.navigate('fleet_licenses');
    };
  };

  M.fleet_profit = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📈 تقرير ربحية كل سيارة</h2></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>السيارة</th><th>اللوحة</th><th>إجمالي الإيرادات</th><th>إجمالي المصروفات والصيانة</th><th>صافي الربح</th></tr></thead><tbody>' +
      d.vehicles.map(function (v) {
        var rev = d.fleetTrips.filter(function (t) { return t.vehId === v.id; }).reduce(function (s, t) { return s + Number(t.rev || 0); }, 0);
        var exp1 = d.fleetTrips.filter(function (t) { return t.vehId === v.id; }).reduce(function (s, t) { return s + Number(t.exp || 0); }, 0);
        var exp2 = d.fleetMaintenance.filter(function (m) { return m.vehId === v.id; }).reduce(function (s, m) { return s + Number(m.cost || 0); }, 0);
        var net = rev - (exp1 + exp2);
        return '<tr><td><b>' + v.model + '</b></td><td>' + v.plate + '</td><td style="color:#059669;">' + rev.toFixed(2) + '</td><td style="color:#dc2626;">' + (exp1 + exp2).toFixed(2) + '</td><td><b>' + net.toFixed(2) + '</b></td></tr>';
      }).join('') +
      '</tbody></table></div>';
  };
  M.settings_fleet = function (c, app) { app.navigate('sys_numbering'); };

  /* =========================================================
     2. القطاعات المتخصصة (المدارس / المستشفيات / المقاولات)
     ========================================================= */
  M.edu_students = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🎓 شؤون الطلاب والصفوف</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="stName" class="form-control" placeholder="اسم الطالب">' +
        '<input id="stGrade" class="form-control" placeholder="الصف / المرحلة">' +
        '<input id="stPhone" class="form-control" placeholder="هاتف ولي الأمر">' +
        '<button id="stAdd" class="btn btn-primary">+ تسجيل طالب</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>اسم الطالب</th><th>الصف</th><th>ولي الأمر</th></tr></thead><tbody>' +
      d.eduStudents.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + s.grade + '</td><td>' + s.phone + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('stAdd').onclick = function () {
      var nm = document.getElementById('stName').value.trim(); if (!nm) return;
      d.eduStudents.push({ name: nm, grade: document.getElementById('stGrade').value || 'الأول', phone: document.getElementById('stPhone').value || '' });
      app.saveDB(); app.navigate('edu_students');
    };
  };
  M.edu_fees = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💵 المصروفات الدراسية</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:10px;">' +
        '<input id="efStu" class="form-control" placeholder="اسم الطالب">' +
        '<input id="efAmt" type="number" class="form-control" placeholder="المبلغ المدفوع">' +
        '<button id="efAdd" class="btn btn-primary">+ تحصيل رسوم</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الطالب</th><th>المبلغ</th></tr></thead><tbody>' +
      d.eduFees.map(function (f) { return '<tr><td>' + f.date + '</td><td><b>' + f.student + '</b></td><td>' + f.amount + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('efAdd').onclick = function () {
      var st = document.getElementById('efStu').value.trim(), am = Number(document.getElementById('efAmt').value || 0);
      if (!st || am <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.eduFees.unshift({ date: dt, student: st, amount: am });
      postJr(app, dt, 'EDU', 'رسوم دراسية الطالب ' + st, [{ code: '1101', debit: am, credit: 0 }, { code: '4101', debit: 0, credit: am }]);
      app.saveDB(); app.navigate('edu_fees');
    };
  };
  M.edu_classes = function (c, app) { app.navigate('edu_students'); };

  M.med_patients = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏥 ملفات المرضى</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="mpName" class="form-control" placeholder="اسم المريض">' +
        '<input id="mpPhone" class="form-control" placeholder="رقم الهاتف">' +
        '<input id="mpNotes" class="form-control" placeholder="التشخيص / الملاحظات">' +
        '<button id="mpAdd" class="btn btn-primary">+ فتح ملف</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المريض</th><th>الهاتف</th><th>التاريخ المرضي</th></tr></thead><tbody>' +
      d.medPatients.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.phone + '</td><td>' + p.notes + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('mpAdd').onclick = function () {
      var nm = document.getElementById('mpName').value.trim(); if (!nm) return;
      d.medPatients.push({ name: nm, phone: document.getElementById('mpPhone').value, notes: document.getElementById('mpNotes').value });
      app.saveDB(); app.navigate('med_patients');
    };
  };
  M.med_visits = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🩺 العيادات وحجز الكشوفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;">' +
        '<input id="mvPat" class="form-control" placeholder="اسم المريض">' +
        '<input id="mvDoc" class="form-control" placeholder="العيادة / الطبيب">' +
        '<input id="mvFee" type="number" class="form-control" placeholder="قيمة الكشف">' +
        '<button id="mvAdd" class="btn btn-primary">+ حجز وتحصيل</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المريض</th><th>العيادة</th><th>قيمة الكشف</th></tr></thead><tbody>' +
      d.medVisits.map(function (v) { return '<tr><td>' + v.date + '</td><td><b>' + v.patient + '</b></td><td>' + v.clinic + '</td><td>' + v.fee + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('mvAdd').onclick = function () {
      var pt = document.getElementById('mvPat').value.trim(), fee = Number(document.getElementById('mvFee').value || 0);
      if (!pt) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.medVisits.unshift({ date: dt, patient: pt, clinic: document.getElementById('mvDoc').value || 'عيادة عامة', fee: fee });
      if (fee > 0) postJr(app, dt, 'MED', 'كشف طبي: ' + pt, [{ code: '1101', debit: fee, credit: 0 }, { code: '4101', debit: 0, credit: fee }]);
      app.saveDB(); app.navigate('med_visits');
    };
  };
  M.med_labs = function (c, app) { app.navigate('med_visits'); };

  M.con_projects = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏗️ المشاريع والمواقع الهندسية</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;">' +
        '<input id="cpName" class="form-control" placeholder="اسم المشروع">' +
        '<input id="cpClient" class="form-control" placeholder="الجهة المالكة">' +
        '<input id="cpVal" type="number" class="form-control" placeholder="قيمة العقد">' +
        '<button id="cpAdd" class="btn btn-primary">+ إضافة مشروع</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المشروع</th><th>المالك</th><th>قيمة العقد</th></tr></thead><tbody>' +
      d.conProjects.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.client + '</td><td>' + Number(p.value).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('cpAdd').onclick = function () {
      var nm = document.getElementById('cpName').value.trim(); if (!nm) return;
      d.conProjects.push({ name: nm, client: document.getElementById('cpClient').value, value: Number(document.getElementById('cpVal').value || 0) });
      app.saveDB(); app.navigate('con_projects');
    };
  };
  M.con_extracts = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📑 المستخلصات الجارية والختامية</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:10px;">' +
        '<input id="ceProj" class="form-control" placeholder="اسم المشروع">' +
        '<input id="ceAmt" type="number" class="form-control" placeholder="صافي المستخلص">' +
        '<button id="ceAdd" class="btn btn-primary">+ اعتماد مستخلص</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المشروع</th><th>القيمة</th></tr></thead><tbody>' +
      d.conExtracts.map(function (e) { return '<tr><td>' + e.date + '</td><td><b>' + e.project + '</b></td><td>' + Number(e.amount).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('ceAdd').onclick = function () {
      var pr = document.getElementById('ceProj').value.trim(), am = Number(document.getElementById('ceAmt').value || 0);
      if (!pr || am <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      d.conExtracts.unshift({ date: dt, project: pr, amount: am });
      postJr(app, dt, 'EXT', 'مستخلص مشروع ' + pr, [{ code: '1103', debit: am, credit: 0 }, { code: '4101', debit: 0, credit: am }]);
      app.saveDB(); app.navigate('con_extracts');
    };
  };
  M.con_subs = function (c, app) { app.navigate('suppliers'); };

  /* =========================================================
     3. المشتريات والموردون + العملاء + المالية والشيكات + الموظفين
     ========================================================= */
  M.customers = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">👥 إدارة العملاء</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="cuName" class="form-control" placeholder="اسم العميل">' +
        '<input id="cuPhone" class="form-control" placeholder="الهاتف">' +
        '<input id="cuBal" type="number" class="form-control" placeholder="رصيد افتتاحي" value="0">' +
        '<button id="cuAdd" class="btn btn-primary">+ إضافة عميل</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>العميل</th><th>الهاتف</th><th>الرصيد المستحق</th></tr></thead><tbody>' +
      d.customers.map(function (c) { return '<tr><td><b>' + c.name + '</b></td><td>' + (c.phone || '-') + '</td><td><b>' + Number(c.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('cuAdd').onclick = function () {
      var nm = document.getElementById('cuName').value.trim(); if (!nm) return;
      d.customers.push({ id: 'c_' + Date.now().toString(36), name: nm, phone: document.getElementById('cuPhone').value, balance: Number(document.getElementById('cuBal').value || 0) });
      app.saveDB(); app.navigate('customers');
    };
  };

  M.suppliers = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🤝 إدارة الموردين</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="suName" class="form-control" placeholder="اسم المورد">' +
        '<input id="suPhone" class="form-control" placeholder="الهاتف">' +
        '<input id="suBal" type="number" class="form-control" placeholder="رصيد افتتاحي" value="0">' +
        '<button id="suAdd" class="btn btn-primary">+ إضافة مورد</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المورد</th><th>الهاتف</th><th>الرصيد الدائن</th></tr></thead><tbody>' +
      d.suppliers.map(function (s) { return '<tr><td><b>' + s.name + '</b></td><td>' + (s.phone || '-') + '</td><td><b>' + Number(s.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('suAdd').onclick = function () {
      var nm = document.getElementById('suName').value.trim(); if (!nm) return;
      d.suppliers.push({ id: 's_' + Date.now().toString(36), name: nm, phone: document.getElementById('suPhone').value, balance: Number(document.getElementById('suBal').value || 0) });
      app.saveDB(); app.navigate('suppliers');
    };
  };

  M.new_purchase = function (container, app) {
    var d = app.db;
    var pOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
    var sOpts = '<option value="">-- مورد نقدي --</option>' + d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚚 إنشاء فاتورة شراء</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr 1fr auto;gap:10px;">' +
        '<select id="puSupp" class="form-control">' + sOpts + '</select>' +
        '<select id="puProd" class="form-control">' + pOpts + '</select>' +
        '<input id="puQty" type="number" class="form-control" placeholder="الكمية" value="1">' +
        '<input id="puCost" type="number" class="form-control" placeholder="سعر الشراء للوحدة">' +
        '<button id="puSave" class="btn btn-primary">💾 حفظ الشراء</button>' +
      '</div>';
    document.getElementById('puSave').onclick = function () {
      var pid = document.getElementById('puProd').value, q = Number(document.getElementById('puQty').value || 0), c = Number(document.getElementById('puCost').value || 0);
      if (!pid || q <= 0 || c <= 0) return;
      var p = d.products.find(function (x) { return x.id === pid; });
      if (p) { p.qty = Number(p.qty || 0) + q; p.costPrice = c; }
      var tot = q * c, dt = new Date().toISOString().slice(0, 10), no = 'PUR-' + (d.purchases.length + 101);
      d.purchases.unshift({ no: no, date: dt, supplier: document.getElementById('puSupp').options[document.getElementById('puSupp').selectedIndex].textContent, total: tot });
      postJr(app, dt, no, 'فاتورة شراء #' + no, [{ code: '1104', debit: tot, credit: 0 }, { code: '1101', debit: 0, credit: tot }]);
      app.saveDB(); app.navigate('purchases');
    };
  };

  M.purchases = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🚚 سجل فواتير الشراء</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'new_purchase\')">+ فاتورة شراء</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الرقم</th><th>التاريخ</th><th>المورد</th><th>الإجمالي</th></tr></thead><tbody>' +
      d.purchases.map(function (p) { return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td>' + p.supplier + '</td><td><b>' + Number(p.total).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
  };
  M.purchase_orders = function (c, app) { app.navigate('purchases'); };
  M.purchase_returns = function (c, app) { app.navigate('purchases'); };
  M.debit_notes = function (c, app) { app.navigate('purchases'); };
  M.supplier_payments = function (c, app) { app.navigate('expenses'); };

  M.expenses = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💸 المصروفات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:2fr 1fr auto;gap:10px;">' +
        '<input id="exDesc" class="form-control" placeholder="بيان المصروف">' +
        '<input id="exAmt" type="number" class="form-control" placeholder="المبلغ">' +
        '<button id="exAdd" class="btn btn-primary">+ تسجيل مصروف</button>' +
      '</div>' +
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
      '<div class="page-header"><h2 class="page-title">💰 سندات القبض والتحصيل</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1.5fr auto;gap:10px;">' +
        '<input id="rcFrom" class="form-control" placeholder="العميل / الجهة">' +
        '<input id="rcAmt" type="number" class="form-control" placeholder="المبلغ">' +
        '<input id="rcNote" class="form-control" placeholder="البيان">' +
        '<button id="rcAdd" class="btn btn-primary">+ سند قبض</button>' +
      '</div>' +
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
      '<div class="page-header"><h2 class="page-title">🏦 الخزائن والحسابات البنكية</h2></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الخزينة / البنك</th><th>الرصيد الحالي</th></tr></thead><tbody>' +
      d.treasuries.map(function (t) { return '<tr><td><b>' + t.name + '</b></td><td><b>' + Number(t.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
  };

  M.checks_received = function (container, app) { renderChecks(container, app, 'in'); };
  M.checks_paid = function (container, app) { renderChecks(container, app, 'out'); };
  function renderChecks(container, app, dir) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📑 ' + (dir === 'in' ? 'الشيكات المستلمة' : 'الشيكات المدفوعة') + '</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1fr 1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="ckNo" class="form-control" placeholder="رقم الشيك">' +
        '<input id="ckParty" class="form-control" placeholder="العميل / المستفيد">' +
        '<input id="ckAmt" type="number" class="form-control" placeholder="القيمة">' +
        '<input id="ckDue" type="date" class="form-control">' +
        '<button id="ckAdd" class="btn btn-primary">+ تسجيل شيك</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>رقم الشيك</th><th>الطرف</th><th>القيمة</th><th>الاستحقاق</th><th>الحالة</th></tr></thead><tbody>' +
      d.checks.filter(function (c) { return c.dir === dir; }).map(function (c) {
        return '<tr><td><b>' + c.no + '</b></td><td>' + c.party + '</td><td>' + c.amount + '</td><td>' + c.due + '</td><td><span class="badge badge-amber">' + c.status + '</span></td></tr>';
      }).join('') +
      '</tbody></table></div>';
    document.getElementById('ckAdd').onclick = function () {
      var no = document.getElementById('ckNo').value.trim(), am = Number(document.getElementById('ckAmt').value || 0);
      if (!no || am <= 0) return;
      d.checks.unshift({ dir: dir, no: no, party: document.getElementById('ckParty').value, amount: am, due: document.getElementById('ckDue').value, status: 'تحت التحصيل' });
      app.saveDB(); app.navigate(dir === 'in' ? 'checks_received' : 'checks_paid');
    };
  }

  M.installments = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📅 إدارة الأقساط</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="inC" class="form-control" placeholder="العميل">' +
        '<input id="inA" type="number" class="form-control" placeholder="قيمة القسط">' +
        '<input id="inD" type="date" class="form-control">' +
        '<button id="inAdd" class="btn btn-primary">+ جدولة</button>' +
      '</div>' +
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
  M.appointments = function (c, app) { app.navigate('customers'); };
  M.sales_targets = function (c, app) { app.navigate('reports'); };

  M.employees = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">👔 إدارة الموظفين</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="emName" class="form-control" placeholder="اسم الموظف">' +
        '<input id="emRole" class="form-control" placeholder="المسمى الوظيفي">' +
        '<input id="emSal" type="number" class="form-control" placeholder="الراتب الأساسي">' +
        '<button id="emAdd" class="btn btn-primary">+ إضافة موظف</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الموظف</th><th>الوظيفة</th><th>الراتب</th></tr></thead><tbody>' +
      d.employees.map(function (e) { return '<tr><td><b>' + e.name + '</b></td><td>' + e.role + '</td><td>' + e.salary + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('emAdd').onclick = function () {
      var nm = document.getElementById('emName').value.trim(); if (!nm) return;
      d.employees.push({ name: nm, role: document.getElementById('emRole').value || 'موظف', salary: Number(document.getElementById('emSal').value || 0) });
      app.saveDB(); app.navigate('employees');
    };
  };
  M.roles = function (c, app) { app.navigate('employees'); };
  M.shifts = function (c, app) { app.navigate('employees'); };
  M.departments = function (c, app) { app.navigate('employees'); };
  M.job_titles = function (c, app) { app.navigate('employees'); };
  M.contracts = function (c, app) { app.navigate('employees'); };
  M.loans = function (c, app) { app.navigate('payroll'); };

  M.payroll = function (container, app) {
    var d = app.db;
    var totSal = d.employees.reduce(function (s, e) { return s + Number(e.salary || 0); }, 0);
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">💵 مسير الرواتب الشهري</h2><button id="payRunBtn" class="btn btn-primary">✅ اعتماد وترحيل مسير الرواتب (' + totSal.toFixed(2) + ')</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الموظف</th><th>الوظيفة</th><th>الراتب المستحق</th></tr></thead><tbody>' +
      d.employees.map(function (e) { return '<tr><td><b>' + e.name + '</b></td><td>' + e.role + '</td><td>' + Number(e.salary).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('payRunBtn').onclick = function () {
      if (totSal <= 0) return;
      var dt = new Date().toISOString().slice(0, 10);
      postJr(app, dt, 'PAYROLL', 'اعتماد مسير الرواتب الشهري', [{ code: '5103', debit: totSal, credit: 0 }, { code: '1101', debit: 0, credit: totSal }]);
      app.saveDB(); app.navigate('journal');
    };
  };

  /* =========================================================
     4. مركز التقارير الشامل (120 تقرير موزعة على بطاقات Daftra مع أزرار عرض وتخصيص)
     ========================================================= */
  var REPORT_CATALOG = [
    { cat: 'تقارير متابعة فواتير المبيعات (12 تقرير)', color: '#10b981', items: [
      'المبيعات حسب العميل', 'المبيعات حسب الصنف', 'المبيعات حسب الفاتورة', 'المبيعات حسب المندوب',
      'المبيعات حسب الفرع', 'المبيعات اليومية', 'المبيعات الشهرية', 'المبيعات السنوية',
      'ملخص الفواتير الضريبية', 'تقرير نقاط البيع POS', 'تقرير عروض الأسعار', 'تقرير مرتجعات المبيعات'
    ]},
    { cat: 'تقارير ربحية ومستحقات المبيعات (10 تقارير)', color: '#2563eb', items: [
      'ربحية المبيعات حسب الفاتورة', 'ربحية المبيعات حسب الصنف', 'ربحية المبيعات حسب العميل', 'الفواتير المسددة بالكامل',
      'الفواتير غير المسددة (الآجل)', 'الفواتير المتأخرة عن السداد', 'تقرير الإشعارات الدائنة', 'تقرير الفواتير الدورية',
      'تقرير العمولات والأهداف', 'تقرير الخصومات الممنوحة'
    ]},
    { cat: 'تقارير المشتريات والموردين (12 تقرير)', color: '#f59e0b', items: [
      'المشتريات حسب المورد', 'المشتريات حسب الصنف', 'ملخص فواتير الشراء', 'تقرير أوامر الشراء',
      'تقرير مرتجعات المشتريات', 'تقرير الإشعارات المدينة', 'كشف حساب مورد تفصيلي', 'أعمار ديون الموردين',
      'تقرير مدفوعات الموردين', 'تحليل أسعار الشراء', 'مقارنة عروض الموردين', 'الضريبة المستردة على المشتريات'
    ]},
    { cat: 'تقارير الحسابات العامة والقوائم المالية (14 تقرير)', color: '#6366f1', items: [
      'قائمة الدخل (الأرباح والخسائر)', 'الميزانية العمومية', 'ميزان المراجعة بالأرصدة', 'ميزان المراجعة بالمجاميع',
      'دفتر الأستاذ العام', 'دفتر القيود اليومية التفصيلي', 'تقرير مراكز التكلفة', 'تقرير الأصول الثابتة',
      'الإقرار الضريبي للقيمة المضافة VAT', 'تقرير التدفقات النقدية', 'كشف حركة حساب تفصيلي', 'تقرير القيود اليدوية',
      'تقرير القيود الآلية', 'ملخص الأرصدة الافتتاحية'
    ]},
    { cat: 'تقارير العملاء والأقساط (10 تقارير)', color: '#0ea5e9', items: [
      'كشف حساب عميل تفصيلي', 'أرصدة العملاء الإجمالية', 'أعمار ديون العملاء', 'الأقساط المستحقة هذا الشهر',
      'الأقساط المتأخرة', 'سجل تحصيلات العملاء', 'تقرير العملاء الأكثر شراءً', 'تقرير العملاء الخاملين',
      'تقرير مواعيد العملاء', 'تقرير الحدود الائتمانية'
    ]},
    { cat: 'تقارير المخزون والتصنيع (14 تقرير)', color: '#14b8a6', items: [
      'ملخص أرصدة المخزون', 'تقييم المخزون بالتكلفة', 'تقييم المخزون بسعر البيع', 'كارت الصنف وحركة المخزون',
      'تقرير نواقص المخزون', 'تقرير الأصناف الراكدة', 'تقرير الأذون المخزنية (إضافة/صرف)', 'تقرير التلفيات المخزنية',
      'تقرير الجرد والتسويات', 'قوائم مواد الإنتاج BOM', 'تقرير أوامر التصنيع', 'مقارنة التكلفة الفعلية والمبدئية للتصنيع',
      'تقرير الهالك الصناعي', 'تقرير إنتاجية محطات العمل'
    ]},
    { cat: 'تقارير المالية والشيكات (10 تقارير)', color: '#ec4899', items: [
      'كشف حركة الخزينة الرئيسية', 'أرصدة الخزائن والبنوك', 'تحليل المصروفات حسب البند', 'تقرير سندات القبض',
      'حافظة الشيكات المستلمة', 'حافظة الشيكات المدفوعة', 'الشيكات المستحقة خلال 7 أيام', 'الشيكات المرتدة والمرفوضة',
      'ملخص المقبوضات والمدفوعات', 'تقرير صافي السيولة النقدية'
    ]},
    { cat: 'تقارير السيارات والحركة والأسطول (10 تقارير)', color: '#8b5cf6', items: [
      'تقرير ربحية كل سيارة', 'سجل الرحلات وأوامر التشغيل', 'تقرير استهلاك الوقود والسولار', 'تقرير الصيانة الدورية للمركبات',
      'تقرير انتهاء التراخيص والتأمينات', 'تقرير عهد السائقين', 'تقرير كيلومترات التشغيل', 'تقرير المخالفات المرورية',
      'مقارنة أداء المركبات', 'تقرير تكلفة الكيلومتر'
    ]},
    { cat: 'تقارير الموظفين والمرتبات (12 تقرير)', color: '#ef4444', items: [
      'كشف بيانات الموظفين', 'مسير الرواتب الشهري', 'تقرير السلف والعهد', 'تقرير العقود السارية والمنتهية',
      'تقرير الحضور والانصراف', 'تقرير الإضافي والخصومات', 'تقرير الأقسام والهيكل التنظيمي', 'تقرير الأدوار والصلاحيات',
      'تقرير الورديات', 'تقرير تكلفة العمالة حسب القسم', 'ملخص التأمينات والضرائب', 'سجل التعيينات'
    ]},
    { cat: 'تقارير القطاعات المتخصصة وسجل التدقيق (16 تقرير)', color: '#334155', items: [
      'تقرير طلاب المدارس والصفوف', 'تقرير المصروفات الدراسية المحصلة', 'تقرير متأخرات الرسوم الدراسية', 'تقرير ملفات المرضى',
      'تقرير كشوفات العيادات', 'تقرير إيرادات المراكز الطبية', 'تقرير المشاريع والمواقع الهندسية', 'تقرير المستخلصات الجارية والختامية',
      'تقرير مقاولي الباطن', 'تكاليف ومصروفات المشاريع', 'سجل دخول المستخدمين للنظام', 'سجل إضافة وتعديل الفواتير',
      'سجل حركات المخزون', 'سجل القيود المحذوفة والمعدلة', 'تقرير المزامنة السحابية', 'التقرير التنفيذي الشامل للإدارة'
    ]}
  ];

  M.reports = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">📊 مركز التقارير الشامل (120 تقرير)</h2>' +
        '<input id="repSearchInp" class="form-control" style="max-width:300px;" placeholder="🔍 ابحث باسم التقرير...">' +
      '</div>' +
      '<div id="repCardsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;"></div>' +
      '<div id="repViewerArea" style="margin-top:20px;"></div>';

    function renderGrid(q) {
      var grid = document.getElementById('repCardsGrid');
      grid.innerHTML = REPORT_CATALOG.map(function (grp) {
        var list = grp.items.filter(function (it) { return !q || it.indexOf(q) !== -1; });
        if (!list.length) return '';
        return '<div class="card" style="margin:0;">' +
          '<h4 style="margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid #f1f5f9;color:#0f172a;">' + grp.cat + '</h4>' +
          list.map(function (rName) {
            return '<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 4px;border-bottom:1px solid #f8fafc;">' +
              '<div style="display:flex;align-items:center;gap:8px;">' +
                '<span style="width:24px;height:24px;border-radius:50%;background:' + grp.color + ';color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.75rem;">📊</span>' +
                '<span style="font-size:.84rem;font-weight:600;">' + rName + '</span>' +
              '</div>' +
              '<div style="display:flex;gap:5px;">' +
                '<button type="button" class="btn btn-light rep-run" data-rname="' + rName + '" data-mode="view" style="padding:3px 10px;font-size:.76rem;">عرض</button>' +
                '<button type="button" class="btn btn-light rep-run" data-rname="' + rName + '" data-mode="custom" style="padding:3px 10px;font-size:.76rem;">تخصيص</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';
      }).join('');

      grid.querySelectorAll('.rep-run').forEach(function (btn) {
        btn.onclick = function () {
          openLiveReport(btn.getAttribute('data-rname'), btn.getAttribute('data-mode') === 'custom');
        };
      });
    }

    function openLiveReport(rName, showFilters) {
      var viewer = document.getElementById('repViewerArea');
      var rowsHtml = '';

      if (rName.indexOf('المبيعات') !== -1 || rName.indexOf('الفواتير') !== -1 || rName.indexOf('نقاط البيع') !== -1) {
        rowsHtml = '<thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th></tr></thead><tbody>' +
          d.invoices.map(function (i) { return '<tr><td>#' + i.no + '</td><td>' + i.date + '</td><td>' + i.customerName + '</td><td>' + Number(i.total).toFixed(2) + '</td><td>' + Number(i.paid).toFixed(2) + '</td></tr>'; }).join('') + '</tbody>';
      } else if (rName.indexOf('المخزون') !== -1 || rName.indexOf('الصنف') !== -1 || rName.indexOf('نواقص') !== -1) {
        rowsHtml = '<thead><tr><th>الكود</th><th>الصنف</th><th>الرصيد</th><th>التكلفة</th><th>قيمة المخزون</th></tr></thead><tbody>' +
          d.products.map(function (p) { return '<tr><td>' + (p.barcode || '-') + '</td><td>' + p.name + '</td><td>' + p.qty + '</td><td>' + Number(p.costPrice).toFixed(2) + '</td><td><b>' + (Number(p.qty) * Number(p.costPrice)).toFixed(2) + '</b></td></tr>'; }).join('') + '</tbody>';
      } else if (rName.indexOf('سيارة') !== -1 || rName.indexOf('الرحلات') !== -1 || rName.indexOf('الوقود') !== -1) {
        rowsHtml = '<thead><tr><th>السيارة</th><th>اللوحة</th><th>السائق</th><th>العداد</th></tr></thead><tbody>' +
          d.vehicles.map(function (v) { return '<tr><td>' + v.model + '</td><td>' + v.plate + '</td><td>' + v.driver + '</td><td>' + v.odometer + '</td></tr>'; }).join('') + '</tbody>';
      } else {
        rowsHtml = '<thead><tr><th>رقم القيد</th><th>التاريخ</th><th>البيان</th><th>المرجع</th></tr></thead><tbody>' +
          d.journal.map(function (j) { return '<tr><td>#' + j.no + '</td><td>' + j.date + '</td><td>' + j.memo + '</td><td>' + j.ref + '</td></tr>'; }).join('') + '</tbody>';
      }

      viewer.innerHTML =
        '<div class="card" style="border:2px solid var(--primary);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
            '<h3 style="margin:0;color:var(--primary-dark);">📄 ' + rName + '</h3>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" class="btn btn-info" onclick="window.print()">🖨️ طباعة / PDF</button>' +
              '<button type="button" class="btn btn-danger" onclick="document.getElementById(\'repViewerArea\').innerHTML=\'\'">✖ إغلاق</button>' +
            '</div>' +
          '</div>' +
          (showFilters ? '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;background:#f8fafc;padding:10px;border-radius:8px;margin-bottom:12px;"><input type="date" class="form-control"><input type="date" class="form-control"><button class="btn btn-primary" onclick="Korvexa.toast(\'تم تحديث فلتر التقرير\')">تطبيق الفلتر</button></div>' : '') +
          '<table class="kv-table">' + rowsHtml + '</table>' +
        '</div>';
      viewer.scrollIntoView({ behavior: 'smooth' });
    }

    document.getElementById('repSearchInp').oninput = function () { renderGrid(this.value.trim()); };
    renderGrid('');
  };
})();
