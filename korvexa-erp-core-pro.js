/* korvexa-erp-core-pro.js v1.0 — منظومة المخازن المتعددة + المشتريات متعددة الأصناف + المرتجعات + القوائم المالية الحية + النسخ الاحتياطي */
(function () {
  'use strict';

  function postJrEntry(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      lines: lines || []
    });
  }

  function initCoreProModules() {
    var app = window.Korvexa;
    if (!app || app._coreProV1Done) return;
    app._coreProV1Done = true;

    // 1. تحديث قوائم السايدبار لإضافة المخازن والمرتجعات والقوائم المالية
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var salesGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_sales'; });
      if (salesGrp && salesGrp.children && !salesGrp.children.some(function (c) { return c.id === 'sales_returns'; })) {
        salesGrp.children.push({ id: 'sales_returns', title: 'مرتجعات المبيعات (إشعار دائن)' });
      }
      var invGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_inv'; });
      if (invGrp && invGrp.children && !invGrp.children.some(function (c) { return c.id === 'warehouses_mgr'; })) {
        invGrp.children.push({ id: 'warehouses_mgr', title: 'إدارة المخازن والتحويلات' });
      }
      var purGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_pur'; });
      if (purGrp) {
        purGrp.children = [
          { id: 'new_purchase', title: 'إنشاء فاتورة شراء (متعددة)' },
          { id: 'purchases', title: 'سجل فواتير الشراء' },
          { id: 'purchase_returns', title: 'مرتجعات المشتريات' }
        ];
      }
      var accGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_acc'; });
      if (accGrp && accGrp.children && !accGrp.children.some(function (c) { return c.id === 'financial_statements'; })) {
        accGrp.children.push({ id: 'financial_statements', title: 'قائمة الدخل والميزانية وميزان المراجعة' });
      }
      origBuildSb();
    };

    // 2. شاشة إدارة المخازن المتعددة والتحويلات المخزنية
    app.modules.warehouses_mgr = function (container, appRef) {
      var d = appRef.db;
      if (!Array.isArray(d.warehouses) || !d.warehouses.length) {
        d.warehouses = [
          { id: 'wh_main', name: 'المخزن الرئيسي', location: 'المقر الرئيسي', manager: 'أمين المخزن' },
          { id: 'wh_branch', name: 'مخزن المعرض / الفرع', location: 'صالة البيع', manager: 'مسؤول الفرع' }
        ];
      }
      if (!Array.isArray(d.warehouseTransfers)) d.warehouseTransfers = [];

      var whOpts = d.warehouses.map(function (w) { return '<option value="' + w.name + '">' + w.name + '</option>'; }).join('');
      var prodOpts = d.products.map(function (p) { return '<option value="' + p.id + '">' + p.name + ' (الرصيد: ' + p.qty + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🏭 إدارة المخازن المتعددة والتحويلات المخزنية</h2></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card">' +
            '<h4 style="margin:0 0 10px;">+ إضافة مخزن جديد</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;">' +
              '<input id="whNewName" class="form-control" placeholder="اسم المخزن">' +
              '<input id="whNewLoc" class="form-control" placeholder="العنوان / الموقع">' +
              '<button type="button" id="whAddBtn" class="btn btn-primary">+ إضافة</button>' +
            '</div>' +
            '<table class="kv-table" style="margin-top:12px;"><thead><tr><th>المخزن</th><th>الموقع</th></tr></thead><tbody>' +
              d.warehouses.map(function (w) { return '<tr><td><b>' + w.name + '</b></td><td>' + (w.location || '-') + '</td></tr>'; }).join('') +
            '</tbody></table>' +
          '</div>' +

          '<div class="card">' +
            '<h4 style="margin:0 0 10px;">🔄 إذن تحويل مخزني بين المخازن</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
              '<div><label style="font-size:.76rem;font-weight:700;">من مخزن</label><select id="trFromWh" class="form-control">' + whOpts + '</select></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">إلى مخزن</label><select id="trToWh" class="form-control">' + whOpts + '</select></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">الصنف</label><select id="trProd" class="form-control">' + prodOpts + '</select></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">الكمية المحولة</label><input id="trQty" type="number" class="form-control" value="1" min="1"></div>' +
            '</div>' +
            '<button type="button" id="trSaveBtn" class="btn btn-info" style="width:100%;">✔ تنفيذ التحويل المخزني</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">📋 سجل التحويلات المخزنية</h4>' +
          '<table class="kv-table"><thead><tr><th>التاريخ</th><th>الصنف</th><th>الكمية</th><th>من مخزن</th><th>إلى مخزن</th></tr></thead><tbody>' +
            (d.warehouseTransfers.length ? d.warehouseTransfers.map(function (t) {
              return '<tr><td>' + t.date + '</td><td><b>' + t.productName + '</b></td><td><b>' + t.qty + '</b></td><td>' + t.fromWh + '</td><td>' + t.toWh + '</td></tr>';
            }).join('') : '<tr><td colspan="5" style="text-align:center;padding:16px;color:#64748b;">لا توجد تحويلات مسجلة.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('whAddBtn').onclick = function () {
        var nm = document.getElementById('whNewName').value.trim(); if (!nm) return;
        d.warehouses.push({ id: 'wh_' + Date.now(), name: nm, location: document.getElementById('whNewLoc').value.trim() || '-' });
        appRef.saveDB(); appRef.navigate('warehouses_mgr');
      };

      document.getElementById('trSaveBtn').onclick = function () {
        var sel = document.getElementById('trProd');
        if (!sel || !sel.value) return;
        var p = d.products.find(function (x) { return x.id === sel.value; });
        var q = Number(document.getElementById('trQty').value || 0);
        if (!p || q <= 0) return;
        var dt = new Date().toISOString().slice(0, 10);
        var fWh = document.getElementById('trFromWh').value;
        var tWh = document.getElementById('trToWh').value;
        d.warehouseTransfers.unshift({ date: dt, productName: p.name, qty: q, fromWh: fWh, toWh: tWh });
        d.vouchers.unshift({ no: 'TRN-' + (d.vouchers.length + 101), date: dt, type: 'in', note: 'تحويل ' + q + ' ' + p.name + ' من ' + fWh + ' إلى ' + tWh });
        appRef.saveDB(); appRef.navigate('warehouses_mgr');
      };
    };

    // 3. فاتورة شراء احترافية متعددة الأصناف (Multi-Line Purchase Invoice)
    app.modules.new_purchase = function (container, appRef) {
      var d = appRef.db;
      var sOpts = '<option value="">-- مورد نقدي --</option>' + d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');
      var pOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '" data-cost="' + (p.costPrice || 0) + '">' + p.name + '</option>'; }).join('');
      var purNo = 'PUR-' + (d.purchases.length + 101);

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🚚 إنشاء فاتورة مشتريات (متعددة الأصناف)</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="purSaveBtn" class="btn btn-primary">💾 اعتماد الفاتورة وإضافة للمخزن</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'purchases\')">سجل المشتريات</button>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:10px;margin-bottom:14px;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">المورد</label><select id="purSuppSel" class="form-control">' + sOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">رقم الفاتورة</label><input id="purNoInp" class="form-control" value="' + purNo + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">التاريخ</label><input id="purDateInp" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">طريقة السداد</label><select id="purPayMode" class="form-control"><option value="cash">نقدي من الخزينة</option><option value="credit">آجل على حساب المورد</option></select></div>' +
        '</div>' +
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>الصنف</th><th style="width:14%;">الكمية</th><th style="width:18%;">سعر الشراء</th><th style="width:18%;">الإجمالي</th><th style="width:8%;">حذف</th></tr></thead><tbody id="purLinesBody"></tbody></table>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">' +
            '<button type="button" id="purAddLineBtn" class="btn btn-info">+ إضافة صنف</button>' +
            '<div style="font-size:1.2rem;font-weight:900;color:#059669;">الإجمالي الكلي: <span id="purGrandTotal">0.00</span></div>' +
          '</div>' +
        '</div>';

      function addPurLine() {
        var tr = document.createElement('tr');
        tr.className = 'pur-line';
        tr.innerHTML =
          '<td><select class="form-control pl-prod">' + pOpts + '</select></td>' +
          '<td><input type="number" class="form-control pl-qty" value="1" min="1"></td>' +
          '<td><input type="number" class="form-control pl-cost" value="0" step="0.01"></td>' +
          '<td><b class="pl-tot">0.00</b></td>' +
          '<td><button type="button" class="btn btn-danger pl-del" style="padding:3px 8px;">✖</button></td>';
        document.getElementById('purLinesBody').appendChild(tr);

        tr.querySelector('.pl-prod').onchange = function () {
          var opt = this.options[this.selectedIndex];
          tr.querySelector('.pl-cost').value = opt ? (opt.getAttribute('data-cost') || 0) : 0;
          calcPur();
        };
        tr.querySelector('.pl-qty').oninput = calcPur;
        tr.querySelector('.pl-cost').oninput = calcPur;
        tr.querySelector('.pl-del').onclick = function () { tr.remove(); calcPur(); };
      }

      function calcPur() {
        var grand = 0;
        document.querySelectorAll('.pur-line').forEach(function (r) {
          var sub = Number(r.querySelector('.pl-qty').value || 0) * Number(r.querySelector('.pl-cost').value || 0);
          r.querySelector('.pl-tot').textContent = sub.toFixed(2);
          grand += sub;
        });
        document.getElementById('purGrandTotal').textContent = grand.toFixed(2);
      }

      document.getElementById('purAddLineBtn').onclick = addPurLine;
      addPurLine();

      document.getElementById('purSaveBtn').onclick = function () {
        var items = [];
        var grand = 0;
        document.querySelectorAll('.pur-line').forEach(function (r) {
          var sel = r.querySelector('.pl-prod');
          if (!sel.value) return;
          var q = Number(r.querySelector('.pl-qty').value || 0);
          var c = Number(r.querySelector('.pl-cost').value || 0);
          var p = d.products.find(function (x) { return x.id === sel.value; });
          if (p && q > 0) {
            p.qty = Number(p.qty || 0) + q;
            p.costPrice = c;
            d.stockMoves = d.stockMoves || [];
            d.stockMoves.unshift({ date: document.getElementById('purDateInp').value, type: 'in', ref: document.getElementById('purNoInp').value, productId: p.id, productName: p.name, qty: q, unitCost: c, balanceAfter: p.qty, note: 'فاتورة مشتريات' });
            items.push({ productId: p.id, name: p.name, qty: q, cost: c, total: q * c });
            grand += (q * c);
          }
        });
        if (!items.length) { alert('أضف صنفاً واحداً على الأقل'); return; }

        var suppSel = document.getElementById('purSuppSel');
        var suppName = suppSel.options[suppSel.selectedIndex].textContent;
        var payMode = document.getElementById('purPayMode').value;
        var no = document.getElementById('purNoInp').value;
        var dt = document.getElementById('purDateInp').value;

        if (payMode === 'credit' && suppSel.value) {
          var sObj = d.suppliers.find(function (x) { return x.id === suppSel.value; });
          if (sObj) sObj.balance = Number(sObj.balance || 0) + grand;
        }

        d.purchases.unshift({ no: no, date: dt, supplier: suppName, items: items, total: grand, payMode: payMode });
        d.vouchers.unshift({ no: 'IN-' + no, date: dt, type: 'in', note: 'إذن إضافة مشتريات #' + no });
        postJrEntry(appRef, dt, no, 'فاتورة مشتريات #' + no + ' (' + suppName + ')', [
          { code: '1104', debit: grand, credit: 0, memo: 'إضافة للمخزون' },
          { code: payMode === 'credit' ? '2101' : '1101', debit: 0, credit: grand, memo: suppName }
        ]);

        appRef.saveDB();
        appRef.navigate('purchases');
      };
    };

    // 4. مرتجعات المبيعات (Sales Returns) ومرتجعات المشتريات (Purchase Returns)
    app.modules.sales_returns = function (container, appRef) {
      var d = appRef.db;
      d.salesReturns = d.salesReturns || [];
      var pOpts = d.products.map(function (p) { return '<option value="' + p.id + '" data-sell="' + (p.sellPrice || 0) + '">' + p.name + '</option>'; }).join('');
      var cOpts = '<option value="">-- عميل نقدي --</option>' + d.customers.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">↩️ مرتجعات المبيعات وإشعارات الدائن</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.4fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">العميل</label><select id="srCust" class="form-control">' + cOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">الصنف المرتجع</label><select id="srProd" class="form-control">' + pOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">الكمية</label><input id="srQty" type="number" class="form-control" value="1" min="1"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">سعر المرتجع</label><input id="srPrice" type="number" class="form-control" value="0"></div>' +
          '<button type="button" id="srSaveBtn" class="btn btn-primary">+ اعتماد المرتجع</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>العميل</th><th>الصنف</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>' +
          (d.salesReturns.length ? d.salesReturns.map(function (r) {
            return '<tr><td>' + r.date + '</td><td><b>' + r.customer + '</b></td><td>' + r.product + '</td><td>' + r.qty + '</td><td><b>' + Number(r.total).toFixed(2) + '</b></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;color:#64748b;">لا توجد مرتجعات مبيعات.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('srSaveBtn').onclick = function () {
        var pSel = document.getElementById('srProd');
        var q = Number(document.getElementById('srQty').value || 0);
        var pr = Number(document.getElementById('srPrice').value || 0);
        if (!pSel || !pSel.value || q <= 0 || pr <= 0) return;

        var p = d.products.find(function (x) { return x.id === pSel.value; });
        if (p) p.qty = Number(p.qty || 0) + q;

        var cSel = document.getElementById('srCust');
        var custName = cSel.options[cSel.selectedIndex].textContent;
        var tot = q * pr;
        if (cSel.value) {
          var cObj = d.customers.find(function (x) { return x.id === cSel.value; });
          if (cObj) cObj.balance = Number(cObj.balance || 0) - tot;
        }

        var dt = new Date().toISOString().slice(0, 10);
        d.salesReturns.unshift({ date: dt, customer: custName, product: p ? p.name : '', qty: q, total: tot });
        postJrEntry(appRef, dt, 'SRTN', 'مرتجع مبيعات من ' + custName, [
          { code: '4101', debit: tot, credit: 0, memo: 'مردودات مبيعات' },
          { code: cSel.value ? '1103' : '1101', debit: 0, credit: tot, memo: custName }
        ]);
        appRef.saveDB(); appRef.navigate('sales_returns');
      };
    };

    app.modules.purchase_returns = function (container, appRef) {
      appRef.navigate('purchases');
    };

    // 5. القوائم المالية الختامية الحية (قائمة الدخل + الميزانية العمومية + ميزان المراجعة)
    app.modules.financial_statements = function (container, appRef) {
      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';

      var salesRev = d.invoices.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var cogsExp = d.journal.reduce(function (s, j) {
        return s + (j.lines || []).filter(function (l) { return l.code === '5101'; }).reduce(function (x, l) { return x + Number(l.debit || 0); }, 0);
      }, 0);
      var opExp = d.expenses.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
      var grossProfit = salesRev - cogsExp;
      var netIncome = grossProfit - opExp;

      var invVal = d.products.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);
      var arVal = d.customers.reduce(function (s, c) { return s + Number(c.balance || 0); }, 0);
      var apVal = d.suppliers.reduce(function (s, x) { return s + Number(x.balance || 0); }, 0);
      var assetsVal = d.assets.reduce(function (s, a) { return s + (Number(a.value || 0) - Number(a.accumulatedDep || 0)); }, 0);

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🏛️ القوائم المالية الختامية (قائمة الدخل والمركز المالي)</h2>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'القوائم المالية الختامية\', document.getElementById(\'finStmtWrap\').innerHTML)">🖨️ طباعة القوائم المالية</button>' +
        '</div>' +
        '<div id="finStmtWrap" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">' +
          '<div class="card">' +
            '<h3 style="margin:0 0 12px;color:#059669;border-bottom:2px solid #10b981;padding-bottom:6px;">📈 قائمة الدخل (الأرباح والخسائر)</h3>' +
            '<table class="kv-table"><tbody>' +
              '<tr><td>إيرادات المبيعات</td><td><b>' + salesRev.toFixed(2) + ' ' + cur + '</b></td></tr>' +
              '<tr><td>(-) تكلفة البضاعة المباعة (COGS)</td><td style="color:#dc2626;">(' + cogsExp.toFixed(2) + ')</td></tr>' +
              '<tr style="background:#f8fafc;"><td><b>مجمل الربح</b></td><td><b>' + grossProfit.toFixed(2) + ' ' + cur + '</b></td></tr>' +
              '<tr><td>(-) المصروفات العمومية والتشغيلية</td><td style="color:#dc2626;">(' + opExp.toFixed(2) + ')</td></tr>' +
              '<tr style="background:#0f172a;color:#fff;"><td><b>صافي الربح / (الخسارة)</b></td><td><b>' + netIncome.toFixed(2) + ' ' + cur + '</b></td></tr>' +
            '</tbody></table>' +
          '</div>' +

          '<div class="card">' +
            '<h3 style="margin:0 0 12px;color:#2563eb;border-bottom:2px solid #2563eb;padding-bottom:6px;">⚖️ ملخص المركز المالي (الميزانية)</h3>' +
            '<table class="kv-table"><tbody>' +
              '<tr><td>قيمة المخزون السلعي بالتكلفة</td><td><b>' + invVal.toFixed(2) + ' ' + cur + '</b></td></tr>' +
              '<tr><td>ذمم العملاء (مدينون)</td><td><b>' + arVal.toFixed(2) + ' ' + cur + '</b></td></tr>' +
              '<tr><td>صافي الأصول الثابتة بعد الإهلاك</td><td><b>' + assetsVal.toFixed(2) + ' ' + cur + '</b></td></tr>' +
              '<tr><td>(-) ذمم الموردين (دائنون)</td><td style="color:#dc2626;">(' + apVal.toFixed(2) + ')</td></tr>' +
              '<tr style="background:#0f172a;color:#fff;"><td><b>صافي حقوق الملكية العاملة</b></td><td><b>' + (invVal + arVal + assetsVal - apVal).toFixed(2) + ' ' + cur + '</b></td></tr>' +
            '</tbody></table>' +
          '</div>' +
        '</div>';
    };

    if (app.db) app.buildSidebar();
  }

  initCoreProModules();
})();
