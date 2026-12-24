/* korvexa-contracting.js v1.0 — منظومة المقاولات والإنشاءات (المشاريع + مراكز التكلفة + المستخلصات الجارية والختامية + محجوز الضمان + مقاولي الباطن) */
(function () {
  'use strict';

  var CON_ACCOUNTS = [
    { code: '11035', name: 'مستخلصات عملاء المقاولات تحت التحصيل', type: 'أصول' },
    { code: '11036', name: 'محجوز ضمان أعمال لدى العملاء (Retention)', type: 'أصول' },
    { code: '4103', name: 'إيرادات عقود المقاولات والمستخلصات', type: 'إيرادات' },
    { code: '5105', name: 'تكاليف المقاولات ومقاولي الباطن والمواقع', type: 'مصروفات' }
  ];

  function ensureContractingSetup(app) {
    var d = app.db;
    if (!Array.isArray(d.conProjects)) d.conProjects = [];
    if (!Array.isArray(d.conExtracts)) d.conExtracts = [];
    if (!Array.isArray(d.conSubcontractors)) d.conSubcontractors = [];
    if (!Array.isArray(d.accounts)) d.accounts = [];
    if (!Array.isArray(d.costCenters)) d.costCenters = [];

    CON_ACCOUNTS.forEach(function (acc) {
      if (!d.accounts.some(function (a) { return a.code === acc.code; })) {
        d.accounts.push({ code: acc.code, name: acc.name, type: acc.type });
      }
    });
  }

  function postConJournal(app, date, ref, memo, costCenter, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      costCenter: costCenter || 'CC-CON',
      lines: lines || []
    });
  }

  function nextConCode(arr, prefix, startNum) {
    var max = startNum || 100;
    (arr || []).forEach(function (item) {
      var m = String(item.code || item.no || '').match(/(\d+)$/);
      if (m && Number(m[1]) > max) max = Number(m[1]);
    });
    return prefix + (max + 1);
  }

  function initContractingSuite() {
    var app = window.Korvexa;
    if (!app || app._contractingV1Done) return;
    app._contractingV1Done = true;

    // =========================================================
    // 1. شاشة المشاريع والمواقع الهندسية ومراكز التكلفة (con_projects)
    // =========================================================
    app.modules.con_projects = function (container, appRef) {
      ensureContractingSetup(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';

      var totalContractsVal = d.conProjects.reduce(function (s, p) { return s + Number(p.value || 0); }, 0);
      var totalBilledVal = d.conExtracts.reduce(function (s, e) { return s + Number(e.grossAmount || 0); }, 0);
      var totalSubCostVal = d.conSubcontractors.reduce(function (s, sub) { return s + Number(sub.amount || 0); }, 0);
      var totalRetentionVal = d.conExtracts.reduce(function (s, e) { return s + Number(e.retentionAmount || 0); }, 0);

      var custOpts = '<option value="">-- اختر العميل / الجهة المالكة --</option>' +
        (d.customers || []).map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🏗️ إدارة المشاريع والمواقع الهندسية ومراكز التكلفة</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">متابعة عقود المقاولات، نسب الإنجاز، محجوز الضمان، وصافي ربح كل مشروع في شجرة الحسابات</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'con_extracts\')">📑 المستخلصات الجارية والختامية</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'con_subs\')">👷 مقاولي الباطن</button>' +
          '</div>' +
        '</div>' +

        /* بطاقات مؤشرات قطاع المقاولات */
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;border-right:4px solid #0284c7;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي عقود المشاريع</div><div style="font-size:1.2rem;font-weight:900;color:#0284c7;margin-top:4px;">' + totalContractsVal.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #10b981;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">الأعمال المعتمدة بالمستخلصات</div><div style="font-size:1.2rem;font-weight:900;color:#059669;margin-top:4px;">' + totalBilledVal.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #f59e0b;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">محجوز ضمان الأعمال (11036)</div><div style="font-size:1.2rem;font-weight:900;color:#d97706;margin-top:4px;">' + totalRetentionVal.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #ef4444;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">تكاليف مقاولي الباطن</div><div style="font-size:1.2rem;font-weight:900;color:#dc2626;margin-top:4px;">' + totalSubCostVal.toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>' +

        /* نموذج تسجيل مشروع جديد */
        '<div class="card" style="background:#f8fafc;">' +
          '<h4 style="margin:0 0 12px;">➕ تسجيل مشروع / موقع هندسي جديد</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1.6fr 1.4fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.76rem;font-weight:700;">كود المشروع (تلقائي)</label><input id="cpCode" class="form-control" value="' + nextConCode(d.conProjects, 'PRJ-', 100) + '" readonly style="background:#fff;font-weight:800;"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">اسم المشروع / العملية *</label><input id="cpName" class="form-control" placeholder="مثال: إنشاء مبنى إداري / تشطيبات"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">العميل / المالك *</label><select id="cpCust" class="form-control">' + custOpts + '</select></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">قيمة العقد الإجمالية *</label><input id="cpValue" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">محجوز الضمان %</label><input id="cpRetentionPct" type="number" class="form-control" value="5" min="0" max="50"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">تاريخ البدء</label><input id="cpStart" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<button type="button" id="cpAddBtn" class="btn btn-primary">+ إنشاء المشروع</button>' +
          '</div>' +
        '</div>' +

        /* جدول المشاريع مع نسبة الإنجاز وصافي الربح لكل مشروع */
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>كود المشروع</th><th>اسم المشروع والعميل</th><th>قيمة العقد</th><th>المنفذ بالمستخلصات</th><th>نسبة الإنجاز</th><th>تكاليف الباطن</th><th>صافي ربح المشروع</th><th>إجراءات</th></tr></thead><tbody>' +
          (d.conProjects.length ? d.conProjects.map(function (p, idx) {
            var billed = d.conExtracts.filter(function (e) { return e.projectId === p.id; }).reduce(function (s, e) { return s + Number(e.grossAmount || 0); }, 0);
            var subCost = d.conSubcontractors.filter(function (sub) { return sub.projectId === p.id; }).reduce(function (s, sub) { return s + Number(sub.amount || 0); }, 0);
            var contractVal = Number(p.value || 0);
            var progress = contractVal > 0 ? Math.min(100, Math.round((billed / contractVal) * 100)) : 0;
            var netProfit = billed - subCost;

            return '<tr>' +
              '<td><b><code>' + (p.code || ('PRJ-' + (idx + 101))) + '</code></b></td>' +
              '<td><b>' + p.name + '</b><br><small style="color:#64748b;">المالك: ' + (p.customerName || '-') + ' | ضمان: ' + (p.retentionPct || 5) + '%</small></td>' +
              '<td><b>' + contractVal.toFixed(2) + '</b></td>' +
              '<td style="color:#0284c7;font-weight:700;">' + billed.toFixed(2) + '</td>' +
              '<td><span class="badge badge-blue">' + progress + '%</span></td>' +
              '<td style="color:#dc2626;">' + subCost.toFixed(2) + '</td>' +
              '<td><b style="color:' + (netProfit >= 0 ? '#059669' : '#dc2626') + ';">' + netProfit.toFixed(2) + ' ' + cur + '</b></td>' +
              '<td style="display:flex;gap:5px;">' +
                '<button type="button" class="btn btn-primary" style="padding:4px 9px;font-size:.75rem;" onclick="Korvexa.navigate(\'con_extracts\')">📑 مستخلص</button>' +
                '<button type="button" class="btn btn-danger" style="padding:4px 8px;font-size:.75rem;" data-delprj="' + idx + '">🗑️</button>' +
              '</td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="8" style="text-align:center;padding:24px;color:#64748b;">لا توجد مشاريع مسجلة. أضف أول مشروع هندسي من النموذج أعلاه.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('cpAddBtn').onclick = function () {
        var nm = document.getElementById('cpName').value.trim();
        var val = Number(document.getElementById('cpValue').value || 0);
        var custSel = document.getElementById('cpCust');
        if (!nm || val <= 0) { alert('يرجى إدخال اسم المشروع وقيمة العقد'); return; }

        var code = document.getElementById('cpCode').value;
        var custName = custSel.value ? custSel.options[custSel.selectedIndex].textContent : 'عميل عام';

        d.conProjects.unshift({
          id: 'prj_' + Date.now().toString(36),
          code: code,
          name: nm,
          customerId: custSel.value,
          customerName: custName,
          value: val,
          retentionPct: Number(document.getElementById('cpRetentionPct').value || 5),
          startDate: document.getElementById('cpStart').value,
          status: 'جاري التنفيذ'
        });

        // ربط المشروع كمركز تكلفة مستقل
        d.costCenters.push({ code: code, name: 'مشروع: ' + nm });

        appRef.saveDB();
        appRef.toast('✅ تم إنشاء المشروع وربطه بمركز تكلفة ' + code);
        appRef.navigate('con_projects');
      };

      container.querySelectorAll('[data-delprj]').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-delprj'));
          var prj = d.conProjects[idx];
          if (d.conExtracts.some(function (e) { return e.projectId === prj.id; }) || d.conSubcontractors.some(function (s) { return s.projectId === prj.id; })) {
            alert('⛔ لا يمكن حذف المشروع لوجود مستخلصات أو معاملات مالية مرتبطة به!');
            return;
          }
          if (!confirm('حذف المشروع [' + prj.name + ']؟')) return;
          d.conProjects.splice(idx, 1);
          appRef.saveDB();
          appRef.navigate('con_projects');
        };
      });
    };
    // =========================================================
    // 2. المستخلصات الجارية والختامية (con_extracts)
    // =========================================================
    app.modules.con_extracts = function (container, appRef) {
      ensureContractingSetup(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';

      var prjOpts = '<option value="">-- اختر المشروع --</option>' +
        d.conProjects.map(function (p) {
          return '<option value="' + p.id + '" data-ret="' + (p.retentionPct || 5) + '">' + p.code + ' — ' + p.name + ' (' + p.customerName + ')</option>';
        }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">📑 المستخلصات الجارية والختامية (محجوز الضمان + القيود الآلية)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">إصدار مستخلصات الأعمال المعتمدة وحساب محجوز الضمان والضريبة وترحيلها لشجرة الحسابات</div>' +
          '</div>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'con_projects\')">← المشاريع والمواقع</button>' +
        '</div>' +

        '<div class="card" style="border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 12px;color:var(--primary-dark);">➕ إصدار مستخلص أعمال جديد</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1.6fr 1fr 1fr 1fr 1fr;gap:10px;margin-bottom:10px;">' +
            '<div><label style="font-size:.76rem;font-weight:700;">رقم المستخلص</label><input id="ceNo" class="form-control" value="' + nextConCode(d.conExtracts, 'EXT-', 100) + '" readonly style="background:#f8fafc;font-weight:800;"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">المشروع *</label><select id="cePrj" class="form-control">' + prjOpts + '</select></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">نوع المستخلص</label><select id="ceType" class="form-control"><option value="مستخلص جاري">مستخلص جاري</option><option value="مستخلص ختامي">مستخلص ختامي</option></select></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">تاريخ الاعتماد *</label><input id="ceDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">قيمة الأعمال المنفذة *</label><input id="ceGross" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">ضريبة القيمة المضافة %</label><input id="ceVatPct" type="number" class="form-control" value="14"></div>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;padding:10px 14px;border-radius:8px;border:1px solid #e2e8f0;flex-wrap:wrap;gap:10px;">' +
            '<div id="ceCalcSummary" style="font-size:.84rem;font-weight:700;color:#1e293b;">أدخل قيمة الأعمال لحساب محجوز الضمان والضريبة وصافي المستحق للتحصيل</div>' +
            '<button type="button" id="ceSaveBtn" class="btn btn-primary">💾 اعتماد المستخلص وترحيل القيد</button>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>رقم المستخلص</th><th>التاريخ</th><th>المشروع والنوع</th><th>قيمة الأعمال</th><th>محجوز الضمان</th><th>الضريبة</th><th>صافي المستحق</th></tr></thead><tbody>' +
          (d.conExtracts.length ? d.conExtracts.map(function (e) {
            return '<tr>' +
              '<td><b>#' + e.no + '</b></td>' +
              '<td>' + e.date + '</td>' +
              '<td><b>' + e.projectName + '</b><br><span class="badge badge-blue">' + e.type + '</span></td>' +
              '<td><b>' + Number(e.grossAmount).toFixed(2) + '</b></td>' +
              '<td style="color:#d97706;">-' + Number(e.retentionAmount).toFixed(2) + '</td>' +
              '<td style="color:#0284c7;">+' + Number(e.vatAmount).toFixed(2) + '</td>' +
              '<td><b style="color:#059669;">' + Number(e.netReceivable).toFixed(2) + ' ' + cur + '</b></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:22px;color:#64748b;">لا توجد مستخلصات مسجلة بعد.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      function calcExtPreview() {
        var sel = document.getElementById('cePrj');
        var opt = sel.options[sel.selectedIndex];
        var retPct = opt ? Number(opt.getAttribute('data-ret') || 5) : 5;
        var gross = Number(document.getElementById('ceGross').value || 0);
        var vatPct = Number(document.getElementById('ceVatPct').value || 0);
        var retAmt = gross * (retPct / 100);
        var vatAmt = gross * (vatPct / 100);
        var net = (gross - retAmt) + vatAmt;
        document.getElementById('ceCalcSummary').innerHTML =
          'محجوز الضمان (' + retPct + '%): <b style="color:#d97706;">' + retAmt.toFixed(2) + '</b> | ' +
          'الضريبة (' + vatPct + '%): <b style="color:#0284c7;">' + vatAmt.toFixed(2) + '</b> | ' +
          'صافي المستحق للتحصيل: <b style="color:#059669;font-size:1rem;">' + net.toFixed(2) + ' ' + cur + '</b>';
        return { retPct: retPct, gross: gross, vatPct: vatPct, retAmt: retAmt, vatAmt: vatAmt, net: net };
      }

      ['cePrj', 'ceGross', 'ceVatPct'].forEach(function (id) {
        document.getElementById(id).oninput = calcExtPreview;
        document.getElementById(id).onchange = calcExtPreview;
      });

      document.getElementById('ceSaveBtn').onclick = function () {
        var pid = document.getElementById('cePrj').value;
        var calc = calcExtPreview();
        if (!pid || calc.gross <= 0) { alert('يرجى اختيار المشروع وإدخال قيمة الأعمال'); return; }

        var prj = d.conProjects.find(function (p) { return p.id === pid; });
        var extNo = document.getElementById('ceNo').value;
        var dt = document.getElementById('ceDate').value;
        var extType = document.getElementById('ceType').value;

        d.conExtracts.unshift({
          id: 'ext_' + Date.now().toString(36),
          no: extNo,
          date: dt,
          projectId: pid,
          projectName: prj ? prj.name : '',
          type: extType,
          grossAmount: calc.gross,
          retentionAmount: Number(calc.retAmt.toFixed(2)),
          vatAmount: Number(calc.vatAmt.toFixed(2)),
          netReceivable: Number(calc.net.toFixed(2))
        });

        if (prj && prj.customerId) {
          var cObj = (d.customers || []).find(function (c) { return c.id === prj.customerId; });
          if (cObj) cObj.balance = Number(cObj.balance || 0) + Number(calc.net.toFixed(2));
        }

        var lines = [
          { code: '11035', debit: Number(calc.net.toFixed(2)), credit: 0, memo: 'مستخلص #' + extNo + ' — ' + (prj ? prj.name : '') },
          { code: '4103', debit: 0, credit: Number(calc.gross.toFixed(2)), memo: 'إيراد أعمال معتمدة #' + extNo }
        ];
        if (calc.retAmt > 0) lines.push({ code: '11036', debit: Number(calc.retAmt.toFixed(2)), credit: 0, memo: 'محجوز ضمان مستخلص #' + extNo });
        if (calc.vatAmt > 0) lines.push({ code: '2104', debit: 0, credit: Number(calc.vatAmt.toFixed(2)), memo: 'ضريبة قيمة مضافة مستخلص #' + extNo });

        postConJournal(appRef, dt, extNo, extType + ' #' + extNo + ' (' + (prj ? prj.name : '') + ')', prj ? prj.code : 'CC-CON', lines);
        appRef.saveDB();
        appRef.toast('✅ تم اعتماد المستخلص وترحيل قيده المحاسبي');
        appRef.navigate('con_extracts');
      };
    };

    // =========================================================
    // 3. مقاولي الباطن ومستخلصاتهم (con_subs)
    // =========================================================
    app.modules.con_subs = function (container, appRef) {
      ensureContractingSetup(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var prjOpts = '<option value="">-- اختر المشروع --</option>' + d.conProjects.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var suppOpts = '<option value="">-- اختر مقاول الباطن --</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👷 مقاولي الباطن وأعمال التنفيذ بالمواقع</h2>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'con_projects\')">← المشاريع والمواقع</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.3fr 1.4fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.76rem;font-weight:700;">المشروع *</label><select id="csPrj" class="form-control">' + prjOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">مقاول الباطن *</label><select id="csSub" class="form-control">' + suppOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">بيان الأعمال *</label><input id="csWork" class="form-control" placeholder="أعمال كهرباء / سباكة / خرسانة"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">القيمة المعتمدة *</label><input id="csAmt" type="number" class="form-control" placeholder="0.00"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">التاريخ</label><input id="csDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<button type="button" id="csAddBtn" class="btn btn-primary">+ اعتماد وترحيل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المشروع</th><th>مقاول الباطن</th><th>بيان الأعمال</th><th>التكلفة المحملة</th></tr></thead><tbody>' +
          (d.conSubcontractors.length ? d.conSubcontractors.map(function (s) {
            return '<tr><td>' + s.date + '</td><td><b>' + s.projectName + '</b></td><td>' + s.subName + '</td><td>' + s.work + '</td><td style="color:#dc2626;"><b>' + Number(s.amount).toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد مستخلصات مقاولي باطن مسجلة.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('csAddBtn').onclick = function () {
        var pid = document.getElementById('csPrj').value;
        var sid = document.getElementById('csSub').value;
        var work = document.getElementById('csWork').value.trim();
        var amt = Number(document.getElementById('csAmt').value || 0);
        if (!pid || !sid || !work || amt <= 0) { alert('يرجى استكمال بيانات مقاول الباطن والقيمة'); return; }

        var prj = d.conProjects.find(function (p) { return p.id === pid; });
        var sub = d.suppliers.find(function (s) { return s.id === sid; });
        var dt = document.getElementById('csDate').value;

        d.conSubcontractors.unshift({ date: dt, projectId: pid, projectName: prj ? prj.name : '', subId: sid, subName: sub ? sub.name : '', work: work, amount: amt });
        if (sub) sub.balance = Number(sub.balance || 0) + amt;

        postConJournal(appRef, dt, 'SUB-CON', 'أعمال مقاول باطن (' + (sub ? sub.name : '') + ') — مشروع ' + (prj ? prj.name : ''), prj ? prj.code : 'CC-CON', [
          { code: '51051', debit: amt, credit: 0, memo: work + ' — ' + (prj ? prj.name : '') },
          { code: '2101', debit: 0, credit: amt, memo: 'مستحقات مقاول الباطن ' + (sub ? sub.name : '') }
        ]);
        appRef.saveDB(); appRef.navigate('con_subs');
      };
    };

    // =========================================================
    // 4. مخازن وخامات كل موقع وقيمتها حسب التوريد (con_site_materials)
    // =========================================================
    app.modules.con_site_materials = function (container, appRef) {
      ensureContractingSetup(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      d.conSiteMaterials = d.conSiteMaterials || [];

      var prjOpts = '<option value="">-- اختر الموقع / المشروع --</option>' + d.conProjects.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var prodOpts = '<option value="">-- اختر الخامة / الصنف --</option>' + (d.products || []).map(function (p) { return '<option value="' + p.id + '" data-cost="' + (p.costPrice || 0) + '">' + p.name + ' (متاح بالمخزن: ' + p.qty + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🧱 مخازن وخامات المواقع الهندسية وقيمة التوريدات</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">توريد الخامات من المخزن الرئيسي أو من مورد مباشر لكل موقع على حدة وتحميل قيمتها على مركز تكلفة الموقع (51052)</div>' +
          '</div>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'con_projects\')">← المشاريع والمواقع</button>' +
        '</div>' +

        '<div class="card" style="border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 12px;color:var(--primary-dark);">➕ تسجيل توريد خامات / مون لموقع مشروع</h4>' +
          '<div style="display:grid;grid-template-columns:1.4fr 1.2fr 1.4fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">الموقع / المشروع *</label><select id="smPrj" class="form-control">' + prjOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">مصدر التوريد *</label><select id="smSource" class="form-control"><option value="warehouse">صرف من المخزن الرئيسي</option><option value="direct_cash">توريد مباشر (نقدي/عهدة)</option><option value="direct_supp">توريد مباشر من مورد (آجل)</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الخامة / الصنف *</label><select id="smProd" class="form-control">' + prodOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الكمية الموردة *</label><input id="smQty" type="number" class="form-control" value="1" min="0.001" step="0.001"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">سعر الوحدة *</label><input id="smCost" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">تاريخ التوريد</label><input id="smDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<button type="button" id="smSaveBtn" class="btn btn-primary">+ توريد للموقع</button>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
            '<h4 style="margin:0;">📋 سجل توريدات الخامات وعهدة كل موقع</h4>' +
            '<select id="smFilterPrj" class="form-control" style="max-width:260px;"><option value="ALL">جميع المواقع</option>' +
              d.conProjects.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div id="smTableWrap"></div>' +
        '</div>';

      document.getElementById('smProd').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt) document.getElementById('smCost').value = opt.getAttribute('data-cost') || 0;
      };

      document.getElementById('smSaveBtn').onclick = function () {
        var pid = document.getElementById('smPrj').value;
        var prodId = document.getElementById('smProd').value;
        var src = document.getElementById('smSource').value;
        var qty = Number(document.getElementById('smQty').value || 0);
        var cost = Number(document.getElementById('smCost').value || 0);
        if (!pid || !prodId || qty <= 0 || cost <= 0) { alert('يرجى اختيار الموقع والصنف وإدخال الكمية والسعر'); return; }

        var prj = d.conProjects.find(function (p) { return p.id === pid; });
        var prod = d.products.find(function (p) { return p.id === prodId; });
        var dt = document.getElementById('smDate').value;
        var total = Number((qty * cost).toFixed(2));
        var refNo = 'SITE-MAT-' + (d.conSiteMaterials.length + 101);

        if (src === 'warehouse' && prod) {
          if (window.KorvexaInventoryMath && typeof window.KorvexaInventoryMath.issueStock === 'function') {
            var cogs = window.KorvexaInventoryMath.issueStock(prod, qty);
            total = cogs > 0 ? cogs : total;
          } else {
            prod.qty = Math.max(0, Number(prod.qty || 0) - qty);
          }
          d.stockMoves = d.stockMoves || [];
          d.stockMoves.unshift({
            id: 'sm_' + Date.now().toString(36), date: dt, type: 'out', ref: refNo,
            productId: prod.id, productName: prod.name, qty: qty, unitCost: cost, balanceAfter: prod.qty,
            note: 'توريد لموقع مشروع: ' + (prj ? prj.name : '')
          });
        }

        d.conSiteMaterials.unshift({
          ref: refNo, date: dt, projectId: pid, projectName: prj ? prj.name : '',
          productName: prod ? prod.name : '', qty: qty, unitCost: cost, total: total,
          sourceLabel: src === 'warehouse' ? 'المخزن الرئيسي' : (src === 'direct_cash' ? 'توريد مباشر نقدي' : 'مورد مباشر آجل')
        });

        var creditAcc = (src === 'warehouse') ? '1104' : (src === 'direct_cash' ? '1101' : '2101');
        postConJournal(appRef, dt, refNo, 'توريد خامات (' + (prod ? prod.name : '') + ') لموقع ' + (prj ? prj.name : ''), prj ? prj.code : 'CC-CON', [
          { code: '51052', debit: total, credit: 0, memo: 'خامات موقع: ' + (prj ? prj.name : '') },
          { code: creditAcc, debit: 0, credit: total, memo: 'توريد خامات للموقع #' + refNo }
        ]);

        appRef.saveDB();
        appRef.toast('✅ تم توريد الخامات للموقع وترحيل التكلفة');
        drawSiteMats();
      };

      function drawSiteMats() {
        var fPid = document.getElementById('smFilterPrj').value;
        var rows = d.conSiteMaterials.filter(function (x) { return fPid === 'ALL' || x.projectId === fPid; });
        var sum = rows.reduce(function (s, x) { return s + Number(x.total || 0); }, 0);
        document.getElementById('smTableWrap').innerHTML =
          '<table class="kv-table"><thead><tr><th>المرجع</th><th>التاريخ</th><th>الموقع</th><th>المصدر</th><th>الخامة</th><th>الكمية</th><th>التكلفة</th><th>الإجمالي</th></tr></thead><tbody>' +
          (rows.length ? rows.map(function (r) {
            return '<tr><td><b>#' + r.ref + '</b></td><td>' + r.date + '</td><td><b>' + r.projectName + '</b></td><td><span class="badge badge-blue">' + r.sourceLabel + '</span></td><td>' + r.productName + '</td><td><b>' + r.qty + '</b></td><td>' + Number(r.unitCost).toFixed(2) + '</td><td style="color:#dc2626;"><b>' + Number(r.total).toFixed(2) + '</b></td></tr>';
          }).join('') + '<tr style="background:#0f172a;color:#fff;font-weight:800;"><td colspan="7">إجمالي قيمة خامات المواقع</td><td>' + sum.toFixed(2) + ' ' + cur + '</td></tr>'
          : '<tr><td colspan="8" style="text-align:center;padding:20px;color:#64748b;">لا توجد توريدات خامات مسجلة للمواقع.</td></tr>') +
          '</tbody></table>';
      }

      document.getElementById('smFilterPrj').onchange = drawSiteMats;
      drawSiteMats();
    };

    // =========================================================
    // 5. عمالة المواقع بتخصصاتهم ومرتباتهم وامتيازاتهم (con_site_labor)
    // =========================================================
    app.modules.con_site_labor = function (container, appRef) {
      ensureContractingSetup(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      d.conSiteLabor = d.conSiteLabor || [];

      var prjOpts = '<option value="">-- اختر الموقع / المشروع --</option>' + d.conProjects.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">👷 عمالة المواقع حسب التخصص والمرتبات والامتيازات</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">متابعة طواقم العمل بكل موقع (مهندسين، فنيين، عمالة) وأجورهم وبدلات الإقامة والانتقال والوجبات (51053)</div>' +
          '</div>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'con_projects\')">← المشاريع والمواقع</button>' +
        '</div>' +

        '<div class="card" style="border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 12px;color:var(--primary-dark);">➕ تسجيل مستحقات ومصروفات عمالة لموقع</h4>' +
          '<div style="display:grid;grid-template-columns:1.4fr 1.2fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">الموقع / المشروع *</label><select id="slPrj" class="form-control">' + prjOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">التخصص / الفئة *</label><select id="slSpec" class="form-control"><option value="مهندس موقع / إشراف">مهندس موقع / إشراف</option><option value="نجار مسلح">نجار مسلح</option><option value="حداد مسلح">حداد مسلح</option><option value="بناء / مبيض محارة">بناء / مبيض محارة</option><option value="كهربائي / سباك">كهربائي / سباك</option><option value="عمالة عادية / خدمات">عمالة عادية / خدمات</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">عدد العمال</label><input id="slCount" type="number" class="form-control" value="1" min="1"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">إجمالي الأجور / المرتبات *</label><input id="slWages" type="number" class="form-control" placeholder="0.00"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الامتيازات (انتقال/وجبات/إقامة)</label><input id="slPerks" type="number" class="form-control" value="0"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">التاريخ</label><input id="slDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<button type="button" id="slSaveBtn" class="btn btn-primary">+ ترحيل للموقع</button>' +
          '</div>' +
        '</div>' +

        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الموقع</th><th>التخصص</th><th>حجم العمالة</th><th>المرتبات / الأجور</th><th>الامتيازات والبدلات</th><th>الإجمالي المحمّل</th></tr></thead><tbody>' +
          (d.conSiteLabor.length ? d.conSiteLabor.map(function (l) {
            return '<tr><td>' + l.date + '</td><td><b>' + l.projectName + '</b></td><td><span class="badge badge-blue">' + l.spec + '</span></td><td><b>' + l.count + ' فرد</b></td><td>' + Number(l.wages).toFixed(2) + '</td><td>' + Number(l.perks).toFixed(2) + '</td><td style="color:#dc2626;"><b>' + Number(l.total).toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">لا توجد سجلات عمالة مواقع بعد.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('slSaveBtn').onclick = function () {
        var pid = document.getElementById('slPrj').value;
        var wages = Number(document.getElementById('slWages').value || 0);
        var perks = Number(document.getElementById('slPerks').value || 0);
        var tot = wages + perks;
        if (!pid || tot <= 0) { alert('يرجى اختيار الموقع وإدخال قيمة الأجور أو الامتيازات'); return; }

        var prj = d.conProjects.find(function (p) { return p.id === pid; });
        var spec = document.getElementById('slSpec').value;
        var cnt = Number(document.getElementById('slCount').value || 1);
        var dt = document.getElementById('slDate').value;

        d.conSiteLabor.unshift({ date: dt, projectId: pid, projectName: prj ? prj.name : '', spec: spec, count: cnt, wages: wages, perks: perks, total: tot });

        postConJournal(appRef, dt, 'SITE-LAB', 'أجور وامتيازات عمالة (' + spec + ' - ' + cnt + ' فرد) موقع ' + (prj ? prj.name : ''), prj ? prj.code : 'CC-CON', [
          { code: '51053', debit: tot, credit: 0, memo: 'عمالة موقع: ' + (prj ? prj.name : '') },
          { code: '1101', debit: 0, credit: tot, memo: 'صرف أجور وامتيازات عمالة الموقع' }
        ]);

        appRef.saveDB(); appRef.navigate('con_site_labor');
      };
    };

    // =========================================================
    // 6. المعدات الهندسية ومواقعها ونقلها ووقت خدمتها ومصروفاتها (con_site_equip)
    // =========================================================
    app.modules.con_site_equip = function (container, appRef) {
      ensureContractingSetup(appRef);
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      d.conEquipments = d.conEquipments || [];
      d.conEquipLogs = d.conEquipLogs || [];

      var prjOpts = '<option value="">-- اختر الموقع / المشروع --</option>' + d.conProjects.map(function (p) { return '<option value="' + p.id + '">' + p.code + ' — ' + p.name + '</option>'; }).join('');
      var eqOpts = '<option value="">-- اختر المعدة الهندسية --</option>' + d.conEquipments.map(function (e) { return '<option value="' + e.id + '">' + e.code + ' — ' + e.name + ' (الموقع الحالي: ' + (e.currentSite || 'المخزن') + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🚜 المعدات الهندسية ومواقعها ونقلها ووقت خدمتها ومصروفاتها</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">تتبع موقع كل معدة، تكلفة نقلها بين المواقع، ساعات/أيام خدمتها بالموقع، ومصروفات تشغيلها (51054)</div>' +
          '</div>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'con_projects\')">← المشاريع والمواقع</button>' +
        '</div>' +

        /* 1. تعريف معدة هندسية جديدة */
        '<div class="card" style="background:#f8fafc;">' +
          '<h4 style="margin:0 0 10px;">➕ إضافة معدة هندسية لأسطول المقاولات</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1.5fr 1.2fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">كود المعدة</label><input id="eqCode" class="form-control" value="' + nextConCode(d.conEquipments, 'EQP-', 100) + '" readonly style="background:#fff;font-weight:800;"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم / نوع المعدة *</label><input id="eqName" class="form-control" placeholder="حفار كاتربيلر / لودر / خلاطة خرسانة"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الموقع الحالي</label><select id="eqInitSite" class="form-control"><option value="المقر / مخزن المعدات">المقر / مخزن المعدات</option>' + d.conProjects.map(function (p) { return '<option value="' + p.name + '">' + p.name + '</option>'; }).join('') + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">أجر الساعة / اليوم التقديري</label><input id="eqRate" type="number" class="form-control" value="0"></div>' +
            '<button type="button" id="eqAddBtn" class="btn btn-info">+ تسجيل معدة</button>' +
          '</div>' +
        '</div>' +

        /* 2. تسجيل خدمة معدة في موقع / نقل معدة / مصروفات تشغيل */
        '<div class="card" style="border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 10px;color:var(--primary-dark);">⚙️ تسجيل تشغيل / نقل / مصروفات معدة على موقع مشروع</h4>' +
          '<div style="display:grid;grid-template-columns:1.4fr 1.4fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">المعدة *</label><select id="elEq" class="form-control">' + eqOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الموقع المستفيد *</label><select id="elPrj" class="form-control">' + prjOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">وقت الخدمة (ساعة/يوم)</label><input id="elServiceTime" class="form-control" placeholder="مثال: 15 يوم / 80 ساعة"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">تكلفة نقل المعدة للموقع</label><input id="elMoveCost" type="number" class="form-control" value="0"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">مصروفات تشغيل وصيانة</label><input id="elOpCost" type="number" class="form-control" value="0"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">التاريخ</label><input id="elDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<button type="button" id="elSaveBtn" class="btn btn-primary">+ اعتماد وترحيل</button>' +
          '</div>' +
        '</div>' +

        /* جدول حركات المعدات بالمواقع */
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المعدة</th><th>الموقع الحالي / المنقول إليه</th><th>وقت الخدمة بالموقع</th><th>تكلفة النقل</th><th>مصروفات التشغيل</th><th>الإجمالي المحمّل</th></tr></thead><tbody>' +
          (d.conEquipLogs.length ? d.conEquipLogs.map(function (lg) {
            return '<tr><td>' + lg.date + '</td><td><b>' + lg.eqName + '</b></td><td><span class="badge badge-green">' + lg.projectName + '</span></td><td>' + (lg.serviceTime || '-') + '</td><td>' + Number(lg.moveCost).toFixed(2) + '</td><td>' + Number(lg.opCost).toFixed(2) + '</td><td style="color:#dc2626;"><b>' + Number(lg.total).toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">لا توجد حركات تشغيل أو نقل معدات مسجلة.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('eqAddBtn').onclick = function () {
        var nm = document.getElementById('eqName').value.trim();
        if (!nm) return;
        d.conEquipments.push({ id: 'eq_' + Date.now().toString(36), code: document.getElementById('eqCode').value, name: nm, currentSite: document.getElementById('eqInitSite').value, rate: Number(document.getElementById('eqRate').value || 0) });
        appRef.saveDB(); appRef.navigate('con_site_equip');
      };

      document.getElementById('elSaveBtn').onclick = function () {
        var eid = document.getElementById('elEq').value;
        var pid = document.getElementById('elPrj').value;
        var moveC = Number(document.getElementById('elMoveCost').value || 0);
        var opC = Number(document.getElementById('elOpCost').value || 0);
        var tot = moveC + opC;
        if (!eid || !pid) { alert('يرجى اختيار المعدة والموقع'); return; }

        var eq = d.conEquipments.find(function (x) { return x.id === eid; });
        var prj = d.conProjects.find(function (p) { return p.id === pid; });
        var dt = document.getElementById('elDate').value;
        var sTime = document.getElementById('elServiceTime').value.trim();

        // تحديث موقع المعدة الحالي تلقائياً إلى المشروع المنقول إليه
        if (eq && prj) eq.currentSite = prj.name;

        d.conEquipLogs.unshift({
          date: dt, eqId: eid, eqName: eq ? eq.name : '', projectId: pid, projectName: prj ? prj.name : '',
          serviceTime: sTime, moveCost: moveC, opCost: opC, total: tot
        });

        if (tot > 0) {
          postConJournal(appRef, dt, 'SITE-EQP', 'تشغيل ونقل معدة (' + (eq ? eq.name : '') + ') لموقع ' + (prj ? prj.name : ''), prj ? prj.code : 'CC-CON', [
            { code: '51054', debit: tot, credit: 0, memo: 'نقل وتشغيل معدات موقع: ' + (prj ? prj.name : '') },
            { code: '1101', debit: 0, credit: tot, memo: 'سداد نقل ومصروفات المعدة' }
          ]);
        }

        appRef.saveDB(); appRef.navigate('con_site_equip');
      };
    };

    // إضافة روابط التشغيل الجديدة في قائمة المقاولات بالسايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var conGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_con'; });
      if (conGrp) {
        conGrp.children = [
          { id: 'con_projects', title: 'المشاريع والمواقع الهندسية' },
          { id: 'con_extracts', title: 'المستخلصات الجارية والختامية' },
          { id: 'con_subs', title: 'مقاولو الباطن والعقود' },
          { id: 'con_site_materials', title: 'مخازن وخامات المواقع' },
          { id: 'con_site_labor', title: 'عمالة المواقع والامتيازات' },
          { id: 'con_site_equip', title: 'المعدات ونقلها ووقت خدمتها' }
        ];
      }
      origBuildSb();
    };

    if (app.db) {
      ensureContractingSetup(app);
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (['con_projects', 'con_extracts', 'con_subs', 'con_site_materials', 'con_site_labor', 'con_site_equip'].indexOf(curR) !== -1) {
        app.navigate(curR);
      }
    }
  }

  initContractingSuite();
})();
