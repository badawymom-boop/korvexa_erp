/* korvexa-accounting-pro.js v2.0 — منظومة الحسابات العامة المتكاملة (شجرة الحسابات + الأستاذ العام + ميزان المراجعة + قائمة الدخل والميزانية العمومية + Audit Log) */
(function () {
  'use strict';

  function computeAccountBalances(d, dateFrom, dateTo) {
    var map = {};
    (d.accounts || []).forEach(function (a) {
      map[a.code] = { code: a.code, name: a.name, type: a.type || 'أصول', debit: 0, credit: 0 };
    });
    (d.journal || []).forEach(function (j) {
      if (dateFrom && j.date < dateFrom) return;
      if (dateTo && j.date > dateTo) return;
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
    if (!app || app._accProV2Done) return;
    app._accProV2Done = true;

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
          { id: 'cost_centers', title: 'مراكز التكلفة' },
          { id: 'assets', title: 'الأصول الثابتة والإهلاك' },
          { id: 'audit_trail', title: 'سجل المراقبة والتدقيق (Audit Log)' }
        ];
      }
      origBuildSb();
    };

    // 2. شاشة شجرة الحسابات الحية بتصميم احترافي مريح للعين
    app.modules.coa = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var balMap = computeAccountBalances(d);
      var rows = Object.keys(balMap).sort().map(function (k) { return balMap[k]; });

      var totAssets = rows.filter(function (r) { return r.type === 'أصول'; }).reduce(function (s, r) { return s + (r.debit - r.credit); }, 0);
      var totLiab = rows.filter(function (r) { return r.type === 'خصوم'; }).reduce(function (s, r) { return s + (r.credit - r.debit); }, 0);
      var totRev = rows.filter(function (r) { return r.type === 'إيرادات'; }).reduce(function (s, r) { return s + (r.credit - r.debit); }, 0);
      var totExp = rows.filter(function (r) { return r.type === 'مصروفات'; }).reduce(function (s, r) { return s + (r.debit - r.credit); }, 0);

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🌳 دليل الحسابات (الشجرة المحاسبية الحية)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">إدارة شجرة الحسابات ومتابعة الأرصدة المدينة والدائنة لحظياً</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'new_journal\')">✍️ قيد يومية جديد</button>' +
            '<button type="button" class="btn btn-light" onclick="KorvexaPrint.printHTML(\'دليل الحسابات وأرصدتها\', document.getElementById(\'coaTableWrap\').innerHTML)">🖨️ طباعة الدليل</button>' +
          '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;border-right:4px solid #0284c7;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي الأصول</div><div style="font-size:1.25rem;font-weight:900;color:#0284c7;margin-top:4px;">' + totAssets.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #f59e0b;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي الخصوم والالتزامات</div><div style="font-size:1.25rem;font-weight:900;color:#d97706;margin-top:4px;">' + totLiab.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #10b981;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي الإيرادات</div><div style="font-size:1.25rem;font-weight:900;color:#059669;margin-top:4px;">' + totRev.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #ef4444;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي المصروفات</div><div style="font-size:1.25rem;font-weight:900;color:#dc2626;margin-top:4px;">' + totExp.toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>' +

        '<div class="card" style="display:grid;grid-template-columns:1fr 2fr 1.2fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">كود الحساب *</label><input id="coaNewCode" class="form-control" placeholder="مثال: 1105"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">اسم الحساب *</label><input id="coaNewName" class="form-control" placeholder="مثال: عهد موظفين / بنك CIB"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">التصنيف الرئيسي</label><select id="coaNewType" class="form-control"><option value="أصول">أصول</option><option value="خصوم">خصوم</option><option value="حقوق ملكية">حقوق ملكية</option><option value="إيرادات">إيرادات</option><option value="مصروفات">مصروفات</option></select></div>' +
          '<button type="button" id="coaAddBtn" class="btn btn-primary">+ إضافة حساب</button>' +
        '</div>' +

        '<div class="card" id="coaTableWrap">' +
          '<div style="margin-bottom:12px;"><input id="coaFilterInp" class="form-control" style="max-width:320px;" placeholder="🔍 ابحث بكود الحساب أو اسمه..."></div>' +
          '<table class="kv-table"><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>التصنيف</th><th>إجمالي المدين</th><th>إجمالي الدائن</th><th>الرصيد الصافي</th></tr></thead><tbody id="coaRowsBody">' +
            rows.map(function (r) {
              var net = r.debit - r.credit;
              var badgeCls = r.type === 'أصول' ? 'badge-blue' : (r.type === 'إيرادات' ? 'badge-green' : (r.type === 'مصروفات' ? 'badge-red' : 'badge-amber'));
              return '<tr class="coa-row"><td><b><code>' + r.code + '</code></b></td><td><b>' + r.name + '</b></td><td><span class="badge ' + badgeCls + '">' + r.type + '</span></td>' +
                '<td>' + r.debit.toFixed(2) + '</td><td>' + r.credit.toFixed(2) + '</td>' +
                '<td><b style="color:' + (net >= 0 ? '#059669' : '#dc2626') + ';">' + Math.abs(net).toFixed(2) + (net >= 0 ? ' مدين' : ' دائن') + '</b></td></tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('coaFilterInp').oninput = function () {
        var q = this.value.trim().toLowerCase();
        document.querySelectorAll('.coa-row').forEach(function (tr) {
          tr.style.display = (!q || tr.textContent.toLowerCase().indexOf(q) !== -1) ? '' : 'none';
        });
      };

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

    // 3. شاشة دفتر الأستاذ العام (General Ledger) مع فلترة التاريخ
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
        '<div class="card" style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">اختر الحساب</label><select id="glAccSel" class="form-control">' + opts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">من تاريخ</label><input id="glFrom" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">إلى تاريخ</label><input id="glTo" type="date" class="form-control"></div>' +
        '</div>' +
        '<div class="card" id="glBodyWrap"></div>';

      function drawGL() {
        var code = document.getElementById('glAccSel').value;
        var fFrom = document.getElementById('glFrom').value;
        var fTo = document.getElementById('glTo').value;
        var running = 0, totD = 0, totC = 0;
        var lines = [];

        (d.journal || []).slice().reverse().forEach(function (j) {
          if (fFrom && j.date < fFrom) return;
          if (fTo && j.date > fTo) return;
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
              '<td style="color:#059669;font-weight:700;">' + (x.debit > 0 ? x.debit.toFixed(2) : '-') + '</td>' +
              '<td style="color:#dc2626;font-weight:700;">' + (x.credit > 0 ? x.credit.toFixed(2) : '-') + '</td>' +
              '<td><b>' + x.bal.toFixed(2) + '</b></td></tr>';
          }).join('') + '<tr style="background:#0f172a;color:#fff;font-weight:800;"><td colspan="3">الإجمالي</td><td>' + totD.toFixed(2) + '</td><td>' + totC.toFixed(2) + '</td><td>' + running.toFixed(2) + '</td></tr>'
          : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">لا توجد قيود مسجلة على هذا الحساب في الفترة المحددة.</td></tr>') +
          '</tbody></table>';
      }

      document.getElementById('glAccSel').onchange = drawGL;
      document.getElementById('glFrom').onchange = drawGL;
      document.getElementById('glTo').onchange = drawGL;
      drawGL();
    };
    // 4. شاشة ميزان المراجعة بالأرصدة (Trial Balance) مع مؤشر التوازن
    app.modules.trial_balance = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">⚖️ ميزان المراجعة بالأرصدة (Trial Balance)</h2>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'ميزان المراجعة بالأرصدة\', document.getElementById(\'tbWrap\').innerHTML)">🖨️ طباعة الميزان</button>' +
        '</div>' +
        '<div class="card" style="display:flex;gap:10px;align-items:end;flex-wrap:wrap;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">من تاريخ</label><input id="tbFrom" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">إلى تاريخ</label><input id="tbTo" type="date" class="form-control"></div>' +
          '<button type="button" id="tbFilterBtn" class="btn btn-info">🔍 تحديث الميزان</button>' +
        '</div>' +
        '<div id="tbStatusBanner" style="margin-bottom:14px;"></div>' +
        '<div class="card" id="tbWrap"></div>';

      function renderTB() {
        var balMap = computeAccountBalances(d, document.getElementById('tbFrom').value, document.getElementById('tbTo').value);
        var rows = Object.keys(balMap).sort().map(function (k) { return balMap[k]; });
        var sumDeb = 0, sumCred = 0;

        var bodyHtml = rows.map(function (r) {
          var net = r.debit - r.credit;
          var dbBal = net > 0 ? net : 0;
          var crBal = net < 0 ? Math.abs(net) : 0;
          sumDeb += dbBal;
          sumCred += crBal;
          return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td><span class="badge badge-blue">' + r.type + '</span></td>' +
            '<td style="color:#059669;font-weight:700;">' + dbBal.toFixed(2) + '</td>' +
            '<td style="color:#dc2626;font-weight:700;">' + crBal.toFixed(2) + '</td></tr>';
        }).join('');

        var isBalanced = Math.abs(sumDeb - sumCred) <= 0.01;
        document.getElementById('tbStatusBanner').innerHTML = isBalanced
          ? '<div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:10px 16px;border-radius:10px;font-weight:800;font-size:.86rem;">✅ ميزان المراجعة متوازن تماماً (إجمالي الأرصدة المدينة = إجمالي الأرصدة الدائنة = ' + sumDeb.toFixed(2) + ' ' + cur + ')</div>'
          : '<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:10px 16px;border-radius:10px;font-weight:800;font-size:.86rem;">⚠️ تنبيه: يوجد فرق في توازن الميزان بقيمة ' + Math.abs(sumDeb - sumCred).toFixed(2) + ' ' + cur + '</div>';

        document.getElementById('tbWrap').innerHTML =
          '<table class="kv-table"><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>التصنيف</th><th>أرصدة مدينة</th><th>أرصدة دائنة</th></tr></thead><tbody>' +
            bodyHtml +
            '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="3">إجمالي ميزان المراجعة</td><td>' + sumDeb.toFixed(2) + '</td><td>' + sumCred.toFixed(2) + '</td></tr>' +
          '</tbody></table>';
      }

      document.getElementById('tbFilterBtn').onclick = renderTB;
      renderTB();
    };

    // 5. شاشة القوائم المالية الختامية (قائمة الدخل + الميزانية العمومية)
    app.modules.financial_statements = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var activeStatement = 'pnl'; // 'pnl' | 'bs'

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🏛️ القوائم المالية الختامية</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="tabPnlBtn" class="btn btn-primary">📈 قائمة الدخل (الأرباح والخسائر)</button>' +
            '<button type="button" id="tabBsBtn" class="btn btn-light">🏛️ الميزانية العمومية (المركز المالي)</button>' +
            '<button type="button" class="btn btn-info" onclick="KorvexaPrint.printHTML(\'القوائم المالية الختامية\', document.getElementById(\'fsPrintWrap\').innerHTML)">🖨️ طباعة القائمة</button>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="display:flex;gap:10px;align-items:end;flex-wrap:wrap;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">من تاريخ</label><input id="fsFrom" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">إلى تاريخ</label><input id="fsTo" type="date" class="form-control"></div>' +
          '<button type="button" id="fsRefreshBtn" class="btn btn-primary">🔍 تحديث التقرير</button>' +
        '</div>' +
        '<div id="fsPrintWrap"></div>';

      function drawStatements() {
        var balMap = computeAccountBalances(d, document.getElementById('fsFrom').value, document.getElementById('fsTo').value);
        var all = Object.keys(balMap).sort().map(function (k) { return balMap[k]; });

        var revs = all.filter(function (r) { return r.type === 'إيرادات'; });
        var exps = all.filter(function (r) { return r.type === 'مصروفات'; });
        var totRev = revs.reduce(function (s, r) { return s + (r.credit - r.debit); }, 0);
        var totExp = exps.reduce(function (s, r) { return s + (r.debit - r.credit); }, 0);
        var netIncome = totRev - totExp;

        var wrap = document.getElementById('fsPrintWrap');

        if (activeStatement === 'pnl') {
          wrap.innerHTML =
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px;">' +
              '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.8rem;color:#64748b;font-weight:700;">إجمالي الإيرادات</div><div style="font-size:1.35rem;font-weight:900;color:#059669;margin-top:4px;">' + totRev.toFixed(2) + ' ' + cur + '</div></div>' +
              '<div class="card" style="margin:0;text-align:center;"><div style="font-size:.8rem;color:#64748b;font-weight:700;">إجمالي التكاليف والمصروفات</div><div style="font-size:1.35rem;font-weight:900;color:#dc2626;margin-top:4px;">' + totExp.toFixed(2) + ' ' + cur + '</div></div>' +
              '<div class="card" style="margin:0;text-align:center;background:' + (netIncome >= 0 ? '#ecfdf5' : '#fef2f2') + ';"><div style="font-size:.8rem;color:#334155;font-weight:700;">' + (netIncome >= 0 ? 'صافي الربح' : 'صافي الخسارة') + '</div><div style="font-size:1.35rem;font-weight:900;color:' + (netIncome >= 0 ? '#059669' : '#dc2626') + ';margin-top:4px;">' + netIncome.toFixed(2) + ' ' + cur + '</div></div>' +
            '</div>' +
            '<div class="card">' +
              '<h4 style="margin:0 0 10px;color:#059669;">أولاً: الإيرادات</h4>' +
              '<table class="kv-table" style="margin-bottom:18px;"><thead><tr><th>الكود</th><th>البند</th><th>القيمة</th></tr></thead><tbody>' +
                revs.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td><b>' + (r.credit - r.debit).toFixed(2) + '</b></td></tr>'; }).join('') +
                '<tr style="background:#f1f5f9;font-weight:800;"><td colspan="2">إجمالي الإيرادات</td><td>' + totRev.toFixed(2) + ' ' + cur + '</td></tr>' +
              '</tbody></table>' +
              '<h4 style="margin:0 0 10px;color:#dc2626;">ثانياً: التكاليف والمصروفات</h4>' +
              '<table class="kv-table"><thead><tr><th>الكود</th><th>البند</th><th>القيمة</th></tr></thead><tbody>' +
                exps.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td><b>' + (r.debit - r.credit).toFixed(2) + '</b></td></tr>'; }).join('') +
                '<tr style="background:#f1f5f9;font-weight:800;"><td colspan="2">إجمالي المصروفات</td><td>' + totExp.toFixed(2) + ' ' + cur + '</td></tr>' +
                '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="2">' + (netIncome >= 0 ? 'صافي الربح المحقق' : 'صافي الخسارة') + '</td><td>' + netIncome.toFixed(2) + ' ' + cur + '</td></tr>' +
              '</tbody></table>' +
            '</div>';
        } else {
          var assets = all.filter(function (r) { return r.type === 'أصول'; });
          var liabs = all.filter(function (r) { return r.type === 'خصوم'; });
          var equity = all.filter(function (r) { return r.type === 'حقوق ملكية'; });

          var sumAssets = assets.reduce(function (s, r) { return s + (r.debit - r.credit); }, 0);
          var sumLiabs = liabs.reduce(function (s, r) { return s + (r.credit - r.debit); }, 0);
          var sumEquity = equity.reduce(function (s, r) { return s + (r.credit - r.debit); }, 0) + netIncome;

          wrap.innerHTML =
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">' +
              '<div class="card">' +
                '<h4 style="margin:0 0 10px;color:#0284c7;">جانب الأصول (الموجودات)</h4>' +
                '<table class="kv-table"><thead><tr><th>الكود</th><th>الأصل</th><th>الرصيد</th></tr></thead><tbody>' +
                  assets.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td><b>' + (r.debit - r.credit).toFixed(2) + '</b></td></tr>'; }).join('') +
                  '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="2">إجمالي الأصول</td><td>' + sumAssets.toFixed(2) + ' ' + cur + '</td></tr>' +
                '</tbody></table>' +
              '</div>' +
              '<div class="card">' +
                '<h4 style="margin:0 0 10px;color:#d97706;">جانب الخصوم وحقوق الملكية</h4>' +
                '<table class="kv-table"><thead><tr><th>الكود</th><th>البند</th><th>الرصيد</th></tr></thead><tbody>' +
                  liabs.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td><b>' + (r.credit - r.debit).toFixed(2) + '</b></td></tr>'; }).join('') +
                  equity.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td><b>' + (r.credit - r.debit).toFixed(2) + '</b></td></tr>'; }).join('') +
                  '<tr><td><code>PL-NET</code></td><td><b>أرباح / (خسائر) الفترة المرحلة</b></td><td><b>' + netIncome.toFixed(2) + '</b></td></tr>' +
                  '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="2">إجمالي الخصوم وحقوق الملكية</td><td>' + (sumLiabs + sumEquity).toFixed(2) + ' ' + cur + '</td></tr>' +
                '</tbody></table>' +
              '</div>' +
            '</div>';
        }
      }

      document.getElementById('tabPnlBtn').onclick = function () {
        activeStatement = 'pnl';
        this.className = 'btn btn-primary';
        document.getElementById('tabBsBtn').className = 'btn btn-light';
        drawStatements();
      };
      document.getElementById('tabBsBtn').onclick = function () {
        activeStatement = 'bs';
        this.className = 'btn btn-primary';
        document.getElementById('tabPnlBtn').className = 'btn btn-light';
        drawStatements();
      };
      document.getElementById('fsRefreshBtn').onclick = drawStatements;
      drawStatements();
    };

    // 6. سجل المراقبة والتدقيق التلقائي (Audit Trail)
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
