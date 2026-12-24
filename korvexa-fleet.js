/* korvexa-fleet.js v1.0 — منظومة إدارة الأسطول والسيارات ومراكز تكلفة التشغيل (وقود + زيت + صيانة + كاوتش + ربط شجرة الحسابات) */
(function () {
  'use strict';

  var FLEET_EXPENSE_ACCOUNTS = [
    { code: '51041', name: 'مصروفات وقود وسولار وبنزين (الأسطول)', type: 'مصروفات', cat: 'وقود' },
    { code: '51042', name: 'مصروفات زيوت وفلاتر وتشحيم (الأسطول)', type: 'مصروفات', cat: 'زيت وفلاتر' },
    { code: '51043', name: 'مصروفات صيانة وقطع غيار وإصلاح (الأسطول)', type: 'مصروفات', cat: 'صيانة وقطع غيار' },
    { code: '51044', name: 'مصروفات كاوتش وإطارات وبطاريات (الأسطول)', type: 'مصروفات', cat: 'كاوتش وإطارات' },
    { code: '51045', name: 'مصروفات تراخيص وتأمينات ومخالفات (الأسطول)', type: 'مصروفات', cat: 'تراخيص ومخالفات' }
  ];

  function ensureFleetAccountsAndData(app) {
    var d = app.db;
    if (!Array.isArray(d.vehicles)) d.vehicles = [];
    if (!Array.isArray(d.fleetMaintenance)) d.fleetMaintenance = [];
    if (!Array.isArray(d.fleetTrips)) d.fleetTrips = [];
    if (!Array.isArray(d.fleetLicenses)) d.fleetLicenses = [];
    if (!Array.isArray(d.accounts)) d.accounts = [];
    if (!Array.isArray(d.costCenters)) d.costCenters = [];

    // حقن حسابات مصروفات التشغيل في شجرة الحسابات تلقائياً (منفصلة عن الأصل الثابت 1201)
    FLEET_EXPENSE_ACCOUNTS.forEach(function (acc) {
      if (!d.accounts.some(function (a) { return a.code === acc.code; })) {
        d.accounts.push({ code: acc.code, name: acc.name, type: acc.type });
      }
    });
  }

  function postFleetJournal(app, date, ref, memo, costCenter, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      costCenter: costCenter || 'CC-FLEET',
      lines: lines || []
    });
  }

  function nextVehCode(arr) {
    var max = 100;
    (arr || []).forEach(function (v) {
      var m = String(v.code || '').match(/(\d+)$/);
      if (m && Number(m[1]) > max) max = Number(m[1]);
    });
    return 'VEH-' + (max + 1);
  }

  function initFleetSuite() {
    var app = window.Korvexa;
    if (!app || app._fleetSuiteV1Done) return;
    app._fleetSuiteV1Done = true;

    // =========================================================
    // 1. شاشة إدارة المركبات والسائقين ومراكز التكلفة (fleet_vehicles)
    // =========================================================
    app.modules.fleet_vehicles = function (container, appRef) {
      ensureFleetAccountsAndData(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';

      var totalFleetExpense = d.fleetMaintenance.reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
      var truckCount = d.vehicles.filter(function (v) { return (v.vehType || '').indexOf('نقل') !== -1; }).length;
      var passengerCount = d.vehicles.filter(function (v) { return (v.vehType || '').indexOf('ملاكي') !== -1; }).length;

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🚛 إدارة المركبات والأسطول ومراكز التكلفة</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">تعريف سيارات النقل والملاكي كوحدات تكلفة مستقلة في شجرة الحسابات (منفصلة عن حساب الأصل الثابت 1201)</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'fleet_maint\')">⛽ تسجيل مصروف (وقود/زيت/صيانة/كاوتش)</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'fleet_profit\')">📊 تقرير تكلفة كل سيارة</button>' +
          '</div>' +
        '</div>' +

        /* بطاقات مؤشرات الأسطول */
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;border-right:4px solid #0284c7;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي وحدات الأسطول</div><div style="font-size:1.25rem;font-weight:900;color:#0284c7;margin-top:4px;">' + d.vehicles.length + ' مركبة</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #10b981;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">سيارات نقل وتوزيع</div><div style="font-size:1.25rem;font-weight:900;color:#059669;margin-top:4px;">' + truckCount + ' سيارة</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #6366f1;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">سيارات ملاكي وإدارية</div><div style="font-size:1.25rem;font-weight:900;color:#4f46e5;margin-top:4px;">' + passengerCount + ' سيارة</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #ef4444;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي مصروفات التشغيل التراكمية</div><div style="font-size:1.25rem;font-weight:900;color:#dc2626;margin-top:4px;">' + totalFleetExpense.toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>' +

        /* نموذج إضافة مركبة جديدة */
        '<div class="card" style="background:#f8fafc;">' +
          '<h4 style="margin:0 0 12px;">➕ إضافة مركبة / سيارة جديدة للأسطول</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1.4fr 1fr 1fr 1.2fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.76rem;font-weight:700;">كود الوحدة (تلقائي)</label><input id="fvCode" class="form-control" value="' + nextVehCode(d.vehicles) + '" readonly style="background:#fff;font-weight:800;"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">الماركة والموديل *</label><input id="fvModel" class="form-control" placeholder="مثال: شيفروليه جامبو / نيسان صني"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">نوع السيارة *</label><select id="fvType" class="form-control"><option value="سيارة نقل ثقيل / جامبو">نقل / جامبو</option><option value="سيارة ربع نقل / بيك أب">ربع نقل</option><option value="سيارة ملاكي / إدارية">ملاكي / إدارية</option><option value="معدة / كلارك / ونش">معدة / ونش</option></select></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">رقم اللوحة *</label><input id="fvPlate" class="form-control" placeholder="أ ب ج 1234"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">السائق المسؤول</label><input id="fvDriver" class="form-control" placeholder="اسم السائق"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">قراءة العداد الحالية (كم)</label><input id="fvOdo" type="number" class="form-control" value="0"></div>' +
            '<button type="button" id="fvAddBtn" class="btn btn-primary">+ إضافة</button>' +
          '</div>' +
        '</div>' +

        /* جدول المركبات مع إجمالي تكلفة كل سيارة */
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>كود الوحدة</th><th>السيارة والنوع</th><th>رقم اللوحة</th><th>السائق</th><th>قراءة العداد</th><th>إجمالي مصروفات التشغيل</th><th>إجراءات</th></tr></thead><tbody>' +
          (d.vehicles.length ? d.vehicles.map(function (v, idx) {
            var vehCost = d.fleetMaintenance.filter(function (m) { return m.vehicleId === v.id; }).reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
            return '<tr>' +
              '<td><b><code>' + (v.code || ('VEH-' + (idx + 101))) + '</code></b></td>' +
              '<td><b>' + v.model + '</b><br><span class="badge badge-blue" style="font-size:.7rem;">' + (v.vehType || 'نقل') + '</span></td>' +
              '<td><b>' + v.plate + '</b></td>' +
              '<td>' + (v.driver || '-') + '</td>' +
              '<td>' + Number(v.odometer || 0).toLocaleString() + ' كم</td>' +
              '<td><b style="color:#dc2626;">' + vehCost.toFixed(2) + ' ' + cur + '</b></td>' +
              '<td style="display:flex;gap:5px;">' +
                '<button type="button" class="btn btn-info" style="padding:4px 9px;font-size:.75rem;" onclick="Korvexa.navigate(\'fleet_maint\')">⛽ صرف مصروف</button>' +
                '<button type="button" class="btn btn-light" style="padding:4px 9px;font-size:.75rem;" onclick="Korvexa.navigate(\'fleet_profit\')">📊 التقرير</button>' +
                '<button type="button" class="btn btn-danger" style="padding:4px 8px;font-size:.75rem;" data-delveh="' + idx + '">🗑️</button>' +
              '</td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">لا توجد سيارات مسجلة بالأسطول بعد. أضف أول سيارة من النموذج أعلاه.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('fvAddBtn').onclick = function () {
        var model = document.getElementById('fvModel').value.trim();
        var plate = document.getElementById('fvPlate').value.trim();
        if (!model || !plate) { alert('يرجى إدخال ماركة/موديل السيارة ورقم اللوحة'); return; }

        var code = document.getElementById('fvCode').value;
        var vType = document.getElementById('fvType').value;
        var vehId = 'veh_' + Date.now().toString(36);

        d.vehicles.push({
          id: vehId,
          code: code,
          model: model,
          vehType: vType,
          plate: plate,
          driver: document.getElementById('fvDriver').value.trim() || '-',
          odometer: Number(document.getElementById('fvOdo').value || 0)
        });

        // تسجيل مركز تكلفة مستقل للسيارة لربطه بالقيود المحاسبية
        d.costCenters.push({ code: code, name: 'سيارة: ' + model + ' (' + plate + ')' });

        appRef.saveDB();
        appRef.toast('✅ تم تسجيل السيارة وربطها بمركز تكلفة ' + code);
        appRef.navigate('fleet_vehicles');
      };

      container.querySelectorAll('[data-delveh]').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-delveh'));
          var v = d.vehicles[idx];
          if (d.fleetMaintenance.some(function (m) { return m.vehicleId === v.id; })) {
            alert('⛔ لا يمكن حذف السيارة لوجود مصروفات وحركات مالية مسجلة عليها!');
            return;
          }
          if (!confirm('حذف السيارة [' + v.model + ' - ' + v.plate + ']؟')) return;
          d.vehicles.splice(idx, 1);
          appRef.saveDB();
          appRef.navigate('fleet_vehicles');
        };
      });
    };
    // =========================================================
    // 2. شاشة تسجيل مصروفات السيارات (وقود + زيت + صيانة + كاوتش + تراخيص) + القيد المحاسبي الفوري
    // =========================================================
    app.modules.fleet_maint = function (container, appRef) {
      ensureFleetAccountsAndData(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';

      var vehOpts = '<option value="">-- اختر السيارة / الوحدة --</option>' +
        d.vehicles.map(function (v) {
          return '<option value="' + v.id + '">' + v.code + ' — ' + v.model + ' (' + v.plate + ')</option>';
        }).join('');

      var catOpts = FLEET_EXPENSE_ACCOUNTS.map(function (a) {
        return '<option value="' + a.code + '">' + a.cat + ' (حساب ' + a.code + ')</option>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">⛽ سجل مصروفات تشغيل السيارات (وقود / زيت / صيانة / كاوتش)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">كل مصروف يُحمّل على السيارة كمركز تكلفة ويُرحّل مباشرة لحسابه المختص في شجرة الحسابات</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'fleet_profit\')">📊 تقرير تكلفة كل سيارة</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'fleet_vehicles\')">🚛 المركبات</button>' +
          '</div>' +
        '</div>' +

        /* نموذج تسجيل مصروف تشغيل سيارة */
        '<div class="card" style="border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 12px;color:var(--primary-dark);">➕ تسجيل مصروف تشغيل جديد على سيارة</h4>' +
          '<div style="display:grid;grid-template-columns:1.5fr 1.3fr 1fr 1fr;gap:10px;margin-bottom:10px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">السيارة / الوحدة *</label><select id="fmVeh" class="form-control">' + vehOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">بند المصروف وحسابه *</label><select id="fmAccCode" class="form-control">' + catOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">تاريخ الصرف *</label><input id="fmDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">المبلغ الإجمالي *</label><input id="fmAmt" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">قراءة العداد عند الصرف (كم)</label><input id="fmOdo" type="number" class="form-control" placeholder="تحديث العداد"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الكمية / التفاصيل (مثال: 45 لتر / 4 فرد كاوتش)</label><input id="fmQtyDetail" class="form-control" placeholder="تفاصيل الصرف"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">طريقة السداد</label><select id="fmPayAcc" class="form-control"><option value="1101">نقدي من الخزينة (1101)</option><option value="1102">تحويل / فيزا بنك (1102)</option><option value="2101">آجل على حساب الورشة/المورد (2101)</option></select></div>' +
            '<div style="display:flex;align-items:end;"><button type="button" id="fmSaveBtn" class="btn btn-primary" style="width:100%;">💾 حفظ وترحيل القيد</button></div>' +
          '</div>' +
        '</div>' +

        /* سجل المصروفات المسجلة مع فلتر بالسيارة */
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
            '<h4 style="margin:0;">📋 سجل حركات التشغيل والصيانة والوقود</h4>' +
            '<select id="fmFilterVeh" class="form-control" style="max-width:260px;"><option value="ALL">جميع سيارات الأسطول</option>' +
              d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div id="fmListTableWrap"></div>' +
        '</div>';

      document.getElementById('fmVeh').onchange = function () {
        var v = d.vehicles.find(function (x) { return x.id === this.value; }.bind(this));
        if (v) document.getElementById('fmOdo').value = v.odometer || 0;
      };

      document.getElementById('fmSaveBtn').onclick = function () {
        var vid = document.getElementById('fmVeh').value;
        var accCode = document.getElementById('fmAccCode').value;
        var dt = document.getElementById('fmDate').value;
        var amt = Number(document.getElementById('fmAmt').value || 0);
        if (!vid || amt <= 0 || !dt) { alert('يرجى اختيار السيارة وإدخال التاريخ والمبلغ'); return; }

        var veh = d.vehicles.find(function (v) { return v.id === vid; });
        var accObj = FLEET_EXPENSE_ACCOUNTS.find(function (a) { return a.code === accCode; });
        var newOdo = Number(document.getElementById('fmOdo').value || 0);
        var detail = document.getElementById('fmQtyDetail').value.trim();
        var payAcc = document.getElementById('fmPayAcc').value;

        if (veh && newOdo > Number(veh.odometer || 0)) {
          veh.odometer = newOdo;
        }

        var recId = 'FM-' + (d.fleetMaintenance.length + 101);
        d.fleetMaintenance.unshift({
          id: recId,
          date: dt,
          vehicleId: vid,
          vehicleCode: veh ? veh.code : '',
          vehicleName: veh ? (veh.model + ' (' + veh.plate + ')') : '',
          accCode: accCode,
          category: accObj ? accObj.cat : 'صيانة',
          amount: amt,
          odometer: newOdo,
          detail: detail
        });

        // ترحيل القيد المحاسبي المباشر على الحساب المختص ومركز تكلفة السيارة
        var memo = (accObj ? accObj.cat : 'مصروف') + ' — ' + (veh ? (veh.model + ' [' + veh.plate + ']') : '') + (detail ? (' (' + detail + ')') : '');
        postFleetJournal(appRef, dt, recId, memo, veh ? veh.code : 'CC-FLEET', [
          { code: accCode, debit: amt, credit: 0, memo: memo },
          { code: payAcc, debit: 0, credit: amt, memo: 'سداد مصروف تشغيل سيارة ' + (veh ? veh.plate : '') }
        ]);

        appRef.saveDB();
        appRef.toast('✅ تم تسجيل المصروف وترحيل القيد لحساب ' + accCode);
        appRef.navigate('fleet_maint');
      };

      function drawMaintTable() {
        var fVid = document.getElementById('fmFilterVeh').value;
        var rows = d.fleetMaintenance.filter(function (m) {
          return fVid === 'ALL' || m.vehicleId === fVid;
        });

        document.getElementById('fmListTableWrap').innerHTML =
          '<table class="kv-table"><thead><tr><th>المرجع</th><th>التاريخ</th><th>السيارة</th><th>البند والحساب</th><th>التفاصيل والعداد</th><th>المبلغ</th></tr></thead><tbody>' +
          (rows.length ? rows.map(function (m) {
            var bg = m.category === 'وقود' ? 'badge-amber' : (m.category === 'كاوتش وإطارات' ? 'badge-red' : 'badge-blue');
            return '<tr>' +
              '<td><b>#' + m.id + '</b></td>' +
              '<td>' + m.date + '</td>' +
              '<td><b>' + m.vehicleName + '</b></td>' +
              '<td><span class="badge ' + bg + '">' + m.category + '</span> <small style="color:#64748b;">(' + m.accCode + ')</small></td>' +
              '<td>' + (m.detail || '-') + (m.odometer ? (' | عداد: ' + Number(m.odometer).toLocaleString() + ' كم') : '') + '</td>' +
              '<td><b style="color:#dc2626;">' + Number(m.amount).toFixed(2) + ' ' + cur + '</b></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد مصروفات مسجلة.</td></tr>') +
          '</tbody></table>';
      }

      document.getElementById('fmFilterVeh').onchange = drawMaintTable;
      drawMaintTable();
    };

    // =========================================================
    // 3. التقرير التحليلي لتكلفة كل سيارة خلال الفترة المحددة (وقود / زيت / صيانة / كاوتش / تراخيص)
    // =========================================================
    app.modules.fleet_profit = function (container, appRef) {
      ensureFleetAccountsAndData(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';

      var firstDayOfMonth = new Date().toISOString().slice(0, 8) + '01';
      var today = new Date().toISOString().slice(0, 10);

      var vehFilterOpts = '<option value="ALL">جميع سيارات الأسطول (مقارنة شاملة)</option>' +
        d.vehicles.map(function (v) {
          return '<option value="' + v.id + '">' + v.code + ' — ' + v.model + ' (' + v.plate + ')</option>';
        }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">📊 تقرير تحليل تكاليف تشغيل كل سيارة (حسب الفترة الزمنية)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">تفصيل دقيق لتكلفة الوقود، الزيت، الصيانة، الكاوتش، والتراخيص لكل وحدة خلال الفترة المختارة</div>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'تقرير تكاليف تشغيل سيارات الأسطول\', document.getElementById(\'fleetReportPrintArea\').innerHTML)">🖨️ طباعة التقرير</button>' +
        '</div>' +

        /* شريط اختيار الفترة والسيارة */
        '<div class="card" style="display:grid;grid-template-columns:1fr 1fr 1.6fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">من تاريخ *</label><input id="frFrom" type="date" class="form-control" value="' + firstDayOfMonth + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">إلى تاريخ *</label><input id="frTo" type="date" class="form-control" value="' + today + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">تحديد السيارة</label><select id="frVeh" class="form-control">' + vehFilterOpts + '</select></div>' +
          '<button type="button" id="frRunBtn" class="btn btn-primary">🔍 عرض التقرير</button>' +
        '</div>' +

        '<div id="fleetReportPrintArea"></div>';

      function buildFleetCostReport() {
        var fFrom = document.getElementById('frFrom').value;
        var fTo = document.getElementById('frTo').value;
        var fVeh = document.getElementById('frVeh').value;

        var filteredRecords = d.fleetMaintenance.filter(function (m) {
          if (fFrom && m.date < fFrom) return false;
          if (fTo && m.date > fTo) return false;
          if (fVeh !== 'ALL' && m.vehicleId !== fVeh) return false;
          return true;
        });

        var targetVehicles = d.vehicles.filter(function (v) {
          return fVeh === 'ALL' || v.id === fVeh;
        });

        var sumFuel = 0, sumOil = 0, sumMaint = 0, sumTires = 0, sumLic = 0, grandTotal = 0;

        var rowsHtml = targetVehicles.map(function (v) {
          var vRecs = filteredRecords.filter(function (m) { return m.vehicleId === v.id; });
          var fuel = vRecs.filter(function (m) { return m.accCode === '51041'; }).reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
          var oil = vRecs.filter(function (m) { return m.accCode === '51042'; }).reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
          var maint = vRecs.filter(function (m) { return m.accCode === '51043'; }).reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
          var tires = vRecs.filter(function (m) { return m.accCode === '51044'; }).reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
          var lic = vRecs.filter(function (m) { return m.accCode === '51045'; }).reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
          var rowTot = fuel + oil + maint + tires + lic;

          sumFuel += fuel; sumOil += oil; sumMaint += maint; sumTires += tires; sumLic += lic; grandTotal += rowTot;

          return '<tr>' +
            '<td><b>' + v.code + '</b></td>' +
            '<td><b>' + v.model + '</b> (' + v.plate + ')<br><small style="color:#64748b;">' + (v.vehType || '') + ' | السائق: ' + (v.driver || '-') + '</small></td>' +
            '<td>' + fuel.toFixed(2) + '</td>' +
            '<td>' + oil.toFixed(2) + '</td>' +
            '<td>' + maint.toFixed(2) + '</td>' +
            '<td>' + tires.toFixed(2) + '</td>' +
            '<td>' + lic.toFixed(2) + '</td>' +
            '<td style="background:#fef2f2;color:#dc2626;font-weight:900;font-size:.95rem;">' + rowTot.toFixed(2) + ' ' + cur + '</td>' +
          '</tr>';
        }).join('');

        document.getElementById('fleetReportPrintArea').innerHTML =
          '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:16px;">' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.76rem;color:#64748b;font-weight:700;">⛽ الوقود (51041)</div><div style="font-size:1.15rem;font-weight:900;color:#d97706;margin-top:4px;">' + sumFuel.toFixed(2) + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.76rem;color:#64748b;font-weight:700;">🛢️ الزيوت (51042)</div><div style="font-size:1.15rem;font-weight:900;color:#0284c7;margin-top:4px;">' + sumOil.toFixed(2) + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.76rem;color:#64748b;font-weight:700;">🔧 الصيانة (51043)</div><div style="font-size:1.15rem;font-weight:900;color:#4f46e5;margin-top:4px;">' + sumMaint.toFixed(2) + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.76rem;color:#64748b;font-weight:700;">🛞 الكاوتش (51044)</div><div style="font-size:1.15rem;font-weight:900;color:#dc2626;margin-top:4px;">' + sumTires.toFixed(2) + '</div></div>' +
            '<div class="card" style="margin:0;text-align:center;background:#0f172a;color:#fff;"><div style="font-size:.76rem;color:#cbd5e1;font-weight:700;">💰 الإجمالي الكلي</div><div style="font-size:1.2rem;font-weight:900;color:#10b981;margin-top:4px;">' + grandTotal.toFixed(2) + ' ' + cur + '</div></div>' +
          '</div>' +

          '<div class="card">' +
            '<h4 style="margin:0 0 12px;">📋 بيان تكلفة كل وحدة خلال الفترة من (' + (fFrom || 'البداية') + ') إلى (' + (fTo || 'اليوم') + ')</h4>' +
            '<table class="kv-table">' +
              '<thead><tr><th>الكود</th><th>السيارة ورقم اللوحة</th><th>الوقود</th><th>الزيوت</th><th>الصيانة وقطع الغيار</th><th>الكاوتش</th><th>التراخيص</th><th>إجمالي تكلفة السيارة</th></tr></thead>' +
              '<tbody>' +
                (rowsHtml || '<tr><td colspan="8" style="text-align:center;padding:20px;">لا توجد سيارات مسجلة.</td></tr>') +
                '<tr style="background:#0f172a;color:#fff;font-weight:900;">' +
                  '<td colspan="2">الإجمالي العام للأسطول</td>' +
                  '<td>' + sumFuel.toFixed(2) + '</td>' +
                  '<td>' + sumOil.toFixed(2) + '</td>' +
                  '<td>' + sumMaint.toFixed(2) + '</td>' +
                  '<td>' + sumTires.toFixed(2) + '</td>' +
                  '<td>' + sumLic.toFixed(2) + '</td>' +
                  '<td>' + grandTotal.toFixed(2) + ' ' + cur + '</td>' +
                '</tr>' +
              '</tbody>' +
            '</table>' +
          '</div>';
      }

      document.getElementById('frRunBtn').onclick = buildFleetCostReport;
      buildFleetCostReport();
    };

    // =========================================================
    // 4. أوامر التشغيل والرحلات + التراخيص والتأمينات
    // =========================================================
    app.modules.fleet_trips = function (container, appRef) {
      ensureFleetAccountsAndData(appRef);
      var d = appRef.db;
      var vehOpts = d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('');
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🗺️ أوامر التشغيل والرحلات وخطوط السير</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.3fr 1.5fr 1fr 1fr auto;gap:10px;">' +
          '<select id="ftVeh" class="form-control">' + vehOpts + '</select>' +
          '<input id="ftRoute" class="form-control" placeholder="خط السير / المهمة">' +
          '<input id="ftDist" type="number" class="form-control" placeholder="المسافة (كم)">' +
          '<input id="ftDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '">' +
          '<button type="button" id="ftAdd" class="btn btn-primary">+ تسجيل رحلة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>السيارة</th><th>خط السير</th><th>المسافة المقطوعة</th></tr></thead><tbody>' +
          d.fleetTrips.map(function (t) { return '<tr><td>' + t.date + '</td><td><b>' + t.vehName + '</b></td><td>' + t.route + '</td><td>' + t.distance + ' كم</td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('ftAdd').onclick = function () {
        var sel = document.getElementById('ftVeh');
        var rt = document.getElementById('ftRoute').value.trim();
        if (!sel || !sel.value || !rt) return;
        var dist = Number(document.getElementById('ftDist').value || 0);
        var v = d.vehicles.find(function (x) { return x.id === sel.value; });
        if (v && dist > 0) v.odometer = Number(v.odometer || 0) + dist;
        d.fleetTrips.unshift({ date: document.getElementById('ftDate').value, vehName: sel.options[sel.selectedIndex].textContent, route: rt, distance: dist });
        appRef.saveDB(); appRef.navigate('fleet_trips');
      };
    };

    app.modules.fleet_licenses = function (container, appRef) {
      ensureFleetAccountsAndData(appRef);
      var d = appRef.db;
      var vehOpts = d.vehicles.map(function (v) { return '<option value="' + v.id + '">' + v.model + ' (' + v.plate + ')</option>'; }).join('');
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🪪 متابعة تراخيص وتأمينات السيارات</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.2fr 1fr auto;gap:10px;">' +
          '<select id="flVeh" class="form-control">' + vehOpts + '</select>' +
          '<input id="flType" class="form-control" placeholder="نوع الوثيقة (رخصة تسيير / تأمين شامل)">' +
          '<input id="flExp" type="date" class="form-control">' +
          '<button type="button" id="flAdd" class="btn btn-primary">+ إضافة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>السيارة</th><th>الوثيقة</th><th>تاريخ الانتهاء</th></tr></thead><tbody>' +
          d.fleetLicenses.map(function (l) { return '<tr><td><b>' + l.vehName + '</b></td><td>' + l.type + '</td><td><b style="color:#dc2626;">' + l.expiry + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('flAdd').onclick = function () {
        var sel = document.getElementById('flVeh');
        var tp = document.getElementById('flType').value.trim();
        if (!sel || !sel.value || !tp) return;
        d.fleetLicenses.unshift({ vehName: sel.options[sel.selectedIndex].textContent, type: tp, expiry: document.getElementById('flExp').value });
        appRef.saveDB(); appRef.navigate('fleet_licenses');
      };
    };

    if (app.db) {
      ensureFleetAccountsAndData(app);
      var curR = localStorage.getItem('kv_last_route');
      if (['fleet_vehicles', 'fleet_maint', 'fleet_profit', 'fleet_trips', 'fleet_licenses'].indexOf(curR) !== -1) {
        app.navigate(curR);
      }
    }
  }

  initFleetSuite();
})();
