/* korvexa-accounting-pro.js v1.0 — شجرة الحسابات الحية + دفتر الأستاذ العام + ميزان المراجعة + سجل المراقبة والتدقيق */
(function () {
  'use strict';

  function computeAccountBalances(d) {
    var map = {};
    (d.accounts || []).forEach(function (a) {
      map[a.code] = { code: a.code, name: a.name, type: a.type || 'أصول', debit: 0, credit: 0 };
    });
    (d.journal || []).forEach(function (j) {
      (j.lines || []).forEach(function (l) {
        if (!map[l.code]) {
          map[l.code] = { code: l.code, name: 'حساب ' + l.code, type: 'أخرى', debit: 0, credit: 0 };
        }
        map[l.code].debit += Number(l.debit || 0);
        map[l.code].credit += Number(l.credit || 0);
      });
    });
    return map;
  }

  function initAccountingPro() {
    var app = window.Korvexa;
    if (!app || app._accProV1Done) return;
    app._accProV1Done = true;

    // 1. تحديث قائمة الحسابات العامة في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var accGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_acc'; });
      if (accGrp) {
        accGrp.children = [
          { id: 'coa', title: 'دليل الحسابات (الشجرة الحية)' },
          { id: 'journal', title: 'دفتر القيود اليومية' },
          { id: 'new_journal', title: 'إضافة قيد يومية يدوي' },
          { id: 'general_ledger', title: 'دفتر الأستاذ العام (كشف حساب)' },
          { id: 'trial_balance', title: 'ميزان المراجعة بالأرصدة' },
          { id: 'financial_statements', title: 'قائمة الدخل والميزانية العمومية' },
          { id: 'assets', title: 'الأصول الثابتة والإهلاك' },
          { id: 'audit_trail', title: 'سجل المراقبة والتدقيق (Audit Log)' }
        ];
      }
      origBuildSb();
    };

    // 2. شاشة شجرة الحسابات الحية مع إضافة حسابات جديدة وعرض الرصيد الفعلي لكل حساب
    app.modules.coa = function (container, appRef) {
      var d = appRef.db;
      var balMap = computeAccountBalances(d);
      var rows = Object.keys(balMap).sort().map(function (k) { return balMap[k]; });

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🌳 دليل الحسابات (الشجرة المحاسبية الحية)</h2>' +
          '<button type="button" class="btn btn-light" onclick="KorvexaPrint.printHTML(\'دليل الحسابات وأرصدتها\', document.getElementById(\'coaTableWrap\').innerHTML)">🖨️ طباعة الدليل</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 2fr 1.2fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">كود الحساب *</label><input id="coaNewCode" class="form-control" placeholder="مثال: 1105"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">اسم الحساب *</label><input id="coaNewName" class="form-control" placeholder="مثال: عهد موظفين / بنك CIB"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">التصنيف الرئيسي</label><select id="coaNewType" class="form-control"><option value="أصول">أصول</option><option value="خصوم">خصوم</option><option value="حقوق ملكية">حقوق ملكية</option><option value="إيرادات">إيرادات</option><option value="مصروفات">مصروفات</option></select></div>' +
          '<button type="button" id="coaAddBtn" class="btn btn-primary">+ إضافة حساب</button>' +
        '</div>' +
        '<div class="card" id="coaTableWrap">' +
          '<table class="kv-table"><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>التصنيف</th><th>إجمالي المدين</th><th>إجمالي الدائن</th><th>الرصيد الصافي</th></tr></thead><tbody>' +
            rows.map(function (r) {
              var net = r.debit - r.credit;
              return '<tr><td><b><code>' + r.code + '</code></b></td><td><b>' + r.name + '</b></td><td><span class="badge badge-blue">' + r.type + '</span></td>' +
                '<td>' + r.debit.toFixed(2) + '</td><td>' + r.credit.toFixed(2) + '</td>' +
                '<td><b style="color:' + (net >= 0 ? '#059669' : '#dc2626') + ';">' + Math.abs(net).toFixed(2) + (net >= 0 ? ' مدين' : ' دائن') + '</b></td></tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('coaAddBtn').onclick = function () {
        var code = document.getElementById('coaNewCode').value.trim();
        var name = document.getElementById('coaNewName').value.trim();
        if (!code || !name) { alert('يرجى إدخال كود واسم الحساب'); return; }
        d.accounts = d.accounts || [];
        if (d.accounts.some(function (a) { return a.code === code; })) { alert('كود الحساب موجود بالفعل'); return; }
        d.accounts.push({ code: code, name: name, type: document.getElementById('coaNewType').value });
        appRef.saveDB();
        appRef.navigate('coa');
      };
    };

    // 3. شاشة دفتر الأستاذ العام (General Ledger) لأي حساب
    app.modules.general_ledger = function (container, appRef) {
      var d = appRef.db;
      var balMap = computeAccountBalances(d);
      var opts = Object.keys(balMap).sort().map(function (k) {
        return '<option value="' + k + '">' + k + ' — ' + balMap[k].name + '</option>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📖 دفتر الأستاذ العام (كشف حركة حساب)</h2>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'دفتر الأستاذ العام\', document.getElementById(\'glBodyWrap\').innerHTML)">🖨️ طباعة كشف الحساب</button>' +
        '</div>' +
        '<div class="card"><select id="glAccSel" class="form-control" style="max-width:420px;">' + opts + '</select></div>' +
        '<div class="card" id="glBodyWrap"></div>';

      function drawGL() {
        var code = document.getElementById('glAccSel').value;
        var running = 0, totD = 0, totC = 0;
        var lines = [];

        (d.journal || []).slice().reverse().forEach(function (j) {
          (j.lines || []).forEach(function (l) {
            if (l.code === code) {
              var db = Number(l.debit || 0), cr = Number(l.credit || 0);
              running += (db - cr);
              totD += db;
              totC += cr;
              lines.push({ date: j.date, no: j.no, memo: l.memo || j.memo, debit: db, credit: cr, bal: running });
            }
          });
        });

        document.getElementById('glBodyWrap').innerHTML =
          '<table class="kv-table"><thead><tr><th>التاريخ</th><th>رقم القيد</th><th>البيان</th><th>مدين (+)</th><th>دائن (-)</th><th>الرصيد التراكمي</th></tr></thead><tbody>' +
          (lines.length ? lines.map(function (x) {
            return '<tr><td>' + x.date + '</td><td><b>#' + x.no + '</b></td><td>' + x.memo + '</td>' +
              '<td style="color:#059669;">' + (x.debit > 0 ? x.debit.toFixed(2) : '-') + '</td>' +
              '<td style="color:#dc2626;">' + (x.credit > 0 ? x.credit.toFixed(2) : '-') + '</td>' +
              '<td><b>' + x.bal.toFixed(2) + '</b></td></tr>';
          }).join('') + '<tr style="background:#0f172a;color:#fff;font-weight:800;"><td colspan="3">الإجمالي</td><td>' + totD.toFixed(2) + '</td><td>' + totC.toFixed(2) + '</td><td>' + running.toFixed(2) + '</td></tr>'
          : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد قيود مسجلة على هذا الحساب حتى الآن.</td></tr>') +
          '</tbody></table>';
      }

      document.getElementById('glAccSel').onchange = drawGL;
      drawGL();
    };

    // 4. شاشة ميزان المراجعة بالأرصدة (Trial Balance)
    app.modules.trial_balance = function (container, appRef) {
      var balMap = computeAccountBalances(appRef.db);
      var rows = Object.keys(balMap).sort().map(function (k) { return balMap[k]; });
      var sumDeb = 0, sumCred = 0;

      var bodyHtml = rows.map(function (r) {
        var net = r.debit - r.credit;
        var dbBal = net > 0 ? net : 0;
        var crBal = net < 0 ? Math.abs(net) : 0;
        sumDeb += dbBal;
        sumCred += crBal;
        return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td>' + dbBal.toFixed(2) + '</td><td>' + crBal.toFixed(2) + '</td></tr>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">⚖️ ميزان المراجعة بالأرصدة (Trial Balance)</h2>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'ميزان المراجعة بالأرصدة\', document.getElementById(\'tbWrap\').innerHTML)">🖨️ طباعة الميزان</button>' +
        '</div>' +
        '<div class="card" id="tbWrap">' +
          '<table class="kv-table"><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>أرصدة مدينة</th><th>أرصدة دائنة</th></tr></thead><tbody>' +
            bodyHtml +
            '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="2">إجمالي ميزان المراجعة</td><td>' + sumDeb.toFixed(2) + '</td><td>' + sumCred.toFixed(2) + '</td></tr>' +
          '</tbody></table>' +
        '</div>';
    };

    // 5. سجل المراقبة والتدقيق التلقائي (Audit Trail)
    var origSave = app.saveDB.bind(app);
    app.saveDB = function (silent) {
      if (app.db && app.session && !silent) {
        app.db.auditTrail = app.db.auditTrail || [];
        var route = localStorage.getItem('kv_last_route') || 'system';
        app.db.auditTrail.unshift({
          time: new Date().toISOString().replace('T', ' ').slice(0, 19),
          user: app.session.fullName || app.session.user || 'admin',
          action: 'تحديث / حفظ بيانات في قسم (' + route + ')'
        });
        if (app.db.auditTrail.length > 200) app.db.auditTrail.length = 200;
      }
      origSave(silent);
    };

    app.modules.audit_trail = function (container, appRef) {
      var logs = appRef.db.auditTrail || [];
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🕵️ سجل المراقبة والتدقيق وحركات المستخدمين (Audit Trail)</h2></div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ والوقت</th><th>المستخدم</th><th>العملية المنفذة</th></tr></thead><tbody>' +
          (logs.length ? logs.map(function (l) {
            return '<tr><td style="direction:ltr;text-align:right;">' + l.time + '</td><td><b>' + l.user + '</b></td><td>' + l.action + '</td></tr>';
          }).join('') : '<tr><td colspan="3" style="text-align:center;padding:20px;color:#64748b;">لا توجد حركات مسجلة في سجل المراقبة بعد.</td></tr>') +
        '</tbody></table></div>';
    };

    if (app.db) app.buildSidebar();
  }

  initAccountingPro();
})();
