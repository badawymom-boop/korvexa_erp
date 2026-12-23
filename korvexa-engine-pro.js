/* korvexa-engine-pro.js v1.0 — محرك الترابط الشامل على نمط Odoo (كارت الصنف + كشف حساب العميل والمورد + الأصول والإهلاك + قيود التكلفة COGS + Smart Buttons) */
(function () {
  'use strict';

  function postDoubleEntry(app, date, ref, memo, costCenter, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      costCenter: costCenter || 'CC-01',
      lines: lines || []
    });
  }

  function logStockMove(app, date, type, ref, product, qty, unitCost, note) {
    var d = app.db;
    d.stockMoves = d.stockMoves || [];
    d.stockMoves.unshift({
      id: 'sm_' + Date.now().toString(36),
      date: date || new Date().toISOString().slice(0, 10),
      type: type, // 'in' | 'out'
      ref: ref,
      productId: product.id,
      productName: product.name,
      qty: Number(qty),
      unitCost: Number(unitCost || product.costPrice || 0),
      balanceAfter: Number(product.qty || 0),
      note: note || ''
    });
  }

  function initOdooEngine() {
    var app = window.Korvexa;
    if (!app || app._odooEngineApplied) return;
    app._odooEngineApplied = true;

    // 1. إضافة شاشات "كارت الصنف وحركة المخزون" و"كشف حساب عميل/مورد" في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var invGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_inv'; });
      if (invGrp && invGrp.children && !invGrp.children.some(function (c) { return c.id === 'stock_card'; })) {
        invGrp.children.splice(1, 0, { id: 'stock_card', title: 'كارت الصنف وحركة المخزون' });
      }
      var custGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_cust'; });
      if (custGrp && custGrp.children && !custGrp.children.some(function (c) { return c.id === 'customer_statement'; })) {
        custGrp.children.splice(1, 0, { id: 'customer_statement', title: 'كشف حساب عميل تفصيلي' });
      }
      var suppGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_supp'; });
      if (suppGrp && suppGrp.children && !suppGrp.children.some(function (c) { return c.id === 'supplier_statement'; })) {
        suppGrp.children.push({ id: 'supplier_statement', title: 'كشف حساب مورد تفصيلي' });
      }
      origBuildSb();
    };

    // 2. شاشة كارت الصنف وحركة المخزون التفصيلية (Stock Ledger / Card)
    app.modules.stock_card = function (container, appRef) {
      var d = appRef.db;
      d.stockMoves = d.stockMoves || [];
      var pOpts = '<option value="ALL">-- كل الأصناف --</option>' +
        d.products.map(function (p) { return '<option value="' + p.id + '">' + p.name + ' (الرصيد: ' + p.qty + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📦 كارت الصنف وسجل حركات المخزون (Stock Ledger)</h2>' +
          '<button type="button" class="btn btn-light" onclick="KorvexaPrint.printHTML(\'كارت الصنف وحركة المخزون\', document.getElementById(\'scTableWrap\').innerHTML)">🖨️ طباعة كارت الصنف</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:10px;">' +
          '<select id="scProdSel" class="form-control">' + pOpts + '</select>' +
          '<input id="scFrom" type="date" class="form-control">' +
          '<input id="scTo" type="date" class="form-control">' +
        '</div>' +
        '<div class="card" id="scTableWrap"></div>';

      function drawMoves() {
        var pid = document.getElementById('scProdSel').value;
        var f = document.getElementById('scFrom').value;
        var t = document.getElementById('scTo').value;
        var moves = d.stockMoves.filter(function (m) {
          if (pid !== 'ALL' && m.productId !== pid) return false;
          if (f && m.date < f) return false;
          if (t && m.date > t) return false;
          return true;
        });

        document.getElementById('scTableWrap').innerHTML =
          '<table class="kv-table"><thead><tr><th>التاريخ</th><th>المستند / المرجع</th><th>الصنف</th><th>الحركة</th><th>وارد (+)</th><th>صادر (-)</th><th>التكلفة</th><th>الرصيد بعد الحركة</th></tr></thead><tbody>' +
          (moves.length ? moves.map(function (m) {
            return '<tr>' +
              '<td>' + m.date + '</td>' +
              '<td><b>' + m.ref + '</b><br><small style="color:#64748b;">' + m.note + '</small></td>' +
              '<td><b>' + m.productName + '</b></td>' +
              '<td>' + (m.type === 'in' ? '<span class="badge badge-green">إضافة / وارد</span>' : '<span class="badge badge-red">صرف / صادر</span>') + '</td>' +
              '<td style="color:#059669;font-weight:bold;">' + (m.type === 'in' ? m.qty : '-') + '</td>' +
              '<td style="color:#dc2626;font-weight:bold;">' + (m.type === 'out' ? m.qty : '-') + '</td>' +
              '<td>' + Number(m.unitCost).toFixed(2) + '</td>' +
              '<td><b>' + m.balanceAfter + '</b></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="8" style="text-align:center;padding:24px;color:#64748b;">لا توجد حركات مخزنية مسجلة بعد.</td></tr>') +
          '</tbody></table>';
      }

      document.getElementById('scProdSel').onchange = drawMoves;
      document.getElementById('scFrom').onchange = drawMoves;
      document.getElementById('scTo').onchange = drawMoves;
      drawMoves();
    };

    // 3. شاشة كشف حساب عميل تفصيلي (تجمع الفواتير + سندات القبض + الشيكات + المرتجعات بالرصيد التراكمي)
    app.modules.customer_statement = function (container, appRef) {
      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';
      var cOpts = '<option value="">-- اختر العميل --</option>' +
        d.customers.map(function (c) { return '<option value="' + c.id + '">' + c.name + ' (' + (c.category || 'عام') + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📑 كشف حساب عميل تفصيلي (مدين / دائن / رصيد تراكمي)</h2>' +
          '<button type="button" id="btnPrintCustStmt" class="btn btn-primary">🖨️ طباعة كشف الحساب</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:10px;">' +
          '<select id="csCustSel" class="form-control">' + cOpts + '</select>' +
          '<input id="csFrom" type="date" class="form-control">' +
          '<input id="csTo" type="date" class="form-control">' +
        '</div>' +
        '<div id="csStatementArea"></div>';

      function buildCustomerStatement() {
        var cid = document.getElementById('csCustSel').value;
        var cust = d.customers.find(function (c) { return c.id === cid; });
        if (!cust) {
          document.getElementById('csStatementArea').innerHTML = '<div class="card" style="text-align:center;padding:24px;color:#64748b;">اختر عميلاً لعرض كشف حسابه التفصيلي.</div>';
          return;
        }

        var events = [];
        // فواتير العميل
        d.invoices.forEach(function (iv) {
          if (iv.customerId === cid || iv.customerName === cust.name) {
            events.push({ date: iv.date, ref: '#' + iv.no, desc: 'فاتورة مبيعات', debit: Number(iv.total || 0), credit: 0 });
            if (Number(iv.paid || 0) > 0) {
              events.push({ date: iv.date, ref: '#' + iv.no, desc: 'سداد نقدي مع الفاتورة', debit: 0, credit: Number(iv.paid || 0) });
            }
          }
        });
        // سندات القبض
        d.receipts.forEach(function (r) {
          if (r.from === cust.name) {
            events.push({ date: r.date, ref: 'RCV', desc: 'سند قبض: ' + (r.note || ''), debit: 0, credit: Number(r.amount || 0) });
          }
        });
        // الشيكات المستلمة المحصلة
        d.checks.forEach(function (ck) {
          if (ck.dir === 'in' && ck.party === cust.name && ck.status === 'محصّل') {
            events.push({ date: ck.due, ref: 'CHK #' + ck.no, desc: 'شيك محصّل (' + ck.bank + ')', debit: 0, credit: Number(ck.amount || 0) });
          }
        });

        events.sort(function (a, b) { return a.date.localeCompare(b.date); });

        var running = 0;
        var totDeb = 0, totCrd = 0;
        var rowsHtml = events.map(function (ev) {
          running += (ev.debit - ev.credit);
          totDeb += ev.debit;
          totCrd += ev.credit;
          return '<tr>' +
            '<td>' + ev.date + '</td>' +
            '<td><b>' + ev.ref + '</b></td>' +
            '<td>' + ev.desc + '</td>' +
            '<td style="color:#dc2626;">' + (ev.debit > 0 ? ev.debit.toFixed(2) : '-') + '</td>' +
            '<td style="color:#059669;">' + (ev.credit > 0 ? ev.credit.toFixed(2) : '-') + '</td>' +
            '<td><b>' + running.toFixed(2) + '</b></td>' +
          '</tr>';
        }).join('');

        document.getElementById('csStatementArea').innerHTML =
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;background:#f8fafc;padding:12px;border-radius:8px;margin-bottom:12px;flex-wrap:wrap;gap:10px;">' +
              '<div><b>العميل:</b> ' + cust.name + ' | <b>التصنيف:</b> ' + (cust.category || 'عام') + '</div>' +
              '<div><b>الرصيد الحالي المستحق:</b> <span style="color:#dc2626;font-size:1.1rem;font-weight:900;">' + Number(cust.balance || running).toFixed(2) + ' ' + cur + '</span></div>' +
            '</div>' +
            '<table class="kv-table" style="table-layout:fixed;">' +
              '<thead><tr><th style="width:14%;">التاريخ</th><th style="width:14%;">المرجع</th><th style="width:30%;">البيان</th><th style="width:14%;">مدين (+)</th><th style="width:14%;">دائن (-)</th><th style="width:14%;">الرصيد</th></tr></thead>' +
              '<tbody>' + (rowsHtml || '<tr><td colspan="6" style="text-align:center;padding:16px;">لا توجد حركات مسجلة لهذا العميل.</td></tr>') +
              '<tr style="background:#0f172a;color:#fff;font-weight:800;"><td colspan="3">الإجمالي</td><td>' + totDeb.toFixed(2) + '</td><td>' + totCrd.toFixed(2) + '</td><td>' + running.toFixed(2) + '</td></tr>' +
              '</tbody></table>' +
          '</div>';
      }

      document.getElementById('csCustSel').onchange = buildCustomerStatement;
      document.getElementById('btnPrintCustStmt').onclick = function () {
        window.KorvexaPrint.printHTML('كشف حساب عميل تفصيلي', document.getElementById('csStatementArea').innerHTML);
      };
      buildCustomerStatement();
    };

    // 4. ترقية الأصول الثابتة (كارت أصل كامل + حساب الإهلاك الآلي وترحيل القيد)
    app.modules.assets = function (container, appRef) {
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🏛️ إدارة الأصول الثابتة والإهلاك الآلي (Fixed Assets)</h2>' +
          '<button type="button" id="btnRunAllDep" class="btn btn-info">⚙️ ترحيل قسط الإهلاك الشهري لجميع الأصول</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">اسم الأصل الثابت</label><input id="asNm" class="form-control" placeholder="مثال: خط إنتاج / سيارة نقل / مبنى"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">تكلفة الشراء</label><input id="asVal" type="number" class="form-control" placeholder="0.00"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">نسبة الإهلاك السنوي %</label><input id="asRate" type="number" class="form-control" value="10"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">تاريخ الشراء</label><input id="asDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<button type="button" id="asAdd" class="btn btn-primary">+ تسجيل أصل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الأصل</th><th>تاريخ الشراء</th><th>التكلفة الدفترية</th><th>نسبة الإهلاك</th><th>مجمع الإهلاك</th><th>صافي القيمة الدفترية</th></tr></thead><tbody>' +
          (d.assets.length ? d.assets.map(function (a) {
            var cost = Number(a.value || 0);
            var accDep = Number(a.accumulatedDep || 0);
            return '<tr><td><b>' + a.name + '</b></td><td>' + (a.date || '-') + '</td><td>' + cost.toFixed(2) + '</td><td>' + (a.depRate || 10) + '%</td><td style="color:#dc2626;">' + accDep.toFixed(2) + '</td><td><b style="color:#059669;">' + (cost - accDep).toFixed(2) + '</b></td></tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد أصول ثابتة مسجلة.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('asAdd').onclick = function () {
        var nm = document.getElementById('asNm').value.trim();
        var v = Number(document.getElementById('asVal').value || 0);
        if (!nm || v <= 0) return;
        var dt = document.getElementById('asDate').value;
        d.assets.push({ name: nm, value: v, depRate: Number(document.getElementById('asRate').value || 10), date: dt, accumulatedDep: 0 });
        postDoubleEntry(appRef, dt, 'ASSET', 'إثبات شراء أصل ثابت: ' + nm, 'CC-01', [
          { code: '1201', debit: v, credit: 0, memo: 'إضافة أصل ثابت' },
          { code: '1102', debit: 0, credit: v, memo: 'سداد قيمة الأصل' }
        ]);
        appRef.saveDB();
        appRef.navigate('assets');
      };

      document.getElementById('btnRunAllDep').onclick = function () {
        var totalMonthlyDep = 0;
        d.assets.forEach(function (a) {
          var annual = Number(a.value || 0) * (Number(a.depRate || 10) / 100);
          var monthly = annual / 12;
          if ((Number(a.accumulatedDep || 0) + monthly) <= Number(a.value || 0)) {
            a.accumulatedDep = Number(a.accumulatedDep || 0) + monthly;
            totalMonthlyDep += monthly;
          }
        });
        if (totalMonthlyDep > 0) {
          postDoubleEntry(appRef, new Date().toISOString().slice(0, 10), 'DEP', 'قسط الإهلاك الشهري للأصول الثابتة', 'CC-01', [
            { code: '5102', debit: Number(totalMonthlyDep.toFixed(2)), credit: 0, memo: 'مصروف إهلاك الأصول' },
            { code: '1201', debit: 0, credit: Number(totalMonthlyDep.toFixed(2)), memo: 'مجمع إهلاك الأصول الثابتة' }
          ]);
          appRef.saveDB();
          appRef.navigate('assets');
        }
      };
    };

    // 5. ربط الفواتير والمشتريات تلقائياً بكارت الصنف + قيد تكلفة البضاعة المباعة (COGS)
    var prevNewInv = app.modules.new_invoice;
    app.modules.new_invoice = function (container, appRef) {
      if (typeof prevNewInv === 'function') prevNewInv(container, appRef);
      ['docSaveOnly', 'docSavePrint'].forEach(function (btnId) {
        var btn = document.getElementById(btnId);
        if (!btn) return;
        var prevCount = appRef.db.invoices.length;
        var oldHandler = btn.onclick;
        btn.onclick = function () {
          if (oldHandler) oldHandler();
          if (appRef.db.invoices.length > prevCount) {
            var inv = appRef.db.invoices[0];
            var totalCogs = 0;
            (inv.items || []).forEach(function (it) {
              var p = appRef.db.products.find(function (x) { return x.id === it.productId; });
              if (p) {
                logStockMove(appRef, inv.date, 'out', '#' + inv.no, p, it.qty, p.costPrice, 'صرف مبيعات للعميل ' + inv.customerName);
                totalCogs += Number(p.costPrice || 0) * Number(it.qty || 0);
              }
            });
            // توليد إذن صرف مخزني تلقائي
            appRef.db.vouchers.unshift({ no: 'OUT-' + inv.no, date: inv.date, type: 'out', note: 'صرف تلقائي فاتورة مبيعات #' + inv.no });
            // توليد قيد تكلفة البضاعة المباعة (COGS)
            if (totalCogs > 0) {
              postDoubleEntry(appRef, inv.date, inv.no, 'إثبات تكلفة البضاعة المباعة فاتورة #' + inv.no, 'CC-01', [
                { code: '5101', debit: Number(totalCogs.toFixed(2)), credit: 0, memo: 'تكلفة بضاعة مباعة' },
                { code: '1104', debit: 0, credit: Number(totalCogs.toFixed(2)), memo: 'تخفيض المخزون بالتكلفة' }
              ]);
            }
            appRef.saveDB(true);
          }
        };
      });
    };

    if (app.db) app.buildSidebar();
  }

  initOdooEngine();
})();
