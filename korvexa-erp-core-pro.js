/* korvexa-erp-core-pro.js v2.0 — منظومة المخازن المتعددة + المشتريات متعددة الأصناف (WAC & FIFO + Multi-UOM + طرق الدفع) + المرتجعات */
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
    if (!app || app._coreProV2Done) return;
    app._coreProV2Done = true;

    // 1. تحديث قوائم السايدبار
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
          { id: 'purchase_returns', title: 'مرتجعات المشتريات (إشعار مدين)' }
        ];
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
        if (fWh === tWh) { alert('لا يمكن التحويل إلى نفس المخزن!'); return; }
        d.warehouseTransfers.unshift({ date: dt, productName: p.name, qty: q, fromWh: fWh, toWh: tWh });
        d.vouchers.unshift({ no: 'TRN-' + (d.vouchers.length + 101), date: dt, type: 'in', note: 'تحويل ' + q + ' ' + p.name + ' من ' + fWh + ' إلى ' + tWh });
        appRef.saveDB(); appRef.navigate('warehouses_mgr');
      };
    };

    // 3. فاتورة شراء احترافية متعددة الأصناف + الوحدات المتعددة + معايير WAC/FIFO + طرق الدفع والخزائن
    app.modules.new_purchase = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var sOpts = '<option value="">-- مورد نقدي --</option>' + d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');
      var pOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '" data-cost="' + (p.costPrice || 0) + '">' + p.name + ' (' + (p.code || '') + ')</option>'; }).join('');
      var purNo = 'PUR-' + (d.purchases.length + 101);

      var payOpts = '<option value="credit">آجل على حساب المورد (2101)</option>' +
        (d.treasuries || [{ code: '1101', name: 'الخزينة الرئيسية' }]).map(function (t) {
          return '<option value="tr_' + t.code + '">سداد من: ' + t.name + ' (' + t.code + ')</option>';
        }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🚚 إنشاء فاتورة مشتريات (متعددة الأصناف + WAC / FIFO + الوحدات المتعددة)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">تحديث المتوسط المرجح للتكلفة وطبقات FIFO وإضافة الكميات للمخزن تلقائياً</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="purSaveBtn" class="btn btn-primary">💾 اعتماد الفاتورة وإضافة للمخزن</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'purchases\')">سجل المشتريات</button>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1.4fr;gap:10px;margin-bottom:14px;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">المورد</label><select id="purSuppSel" class="form-control">' + sOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">رقم الفاتورة</label><input id="purNoInp" class="form-control" value="' + purNo + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">التاريخ</label><input id="purDateInp" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">طريقة السداد والخزينة</label><select id="purPayMode" class="form-control">' + payOpts + '</select></div>' +
        '</div>' +
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th style="width:32%;">الصنف</th><th style="width:18%;">وحدة الشراء</th><th style="width:13%;">الكمية</th><th style="width:15%;">سعر الوحدة</th><th style="width:15%;">الإجمالي</th><th style="width:7%;">حذف</th></tr></thead><tbody id="purLinesBody"></tbody></table>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">' +
            '<button type="button" id="purAddLineBtn" class="btn btn-info">+ إضافة صنف</button>' +
            '<div style="font-size:1.2rem;font-weight:900;color:#059669;">الإجمالي الكلي: <span id="purGrandTotal">0.00</span> ' + cur + '</div>' +
          '</div>' +
        '</div>';

      function addPurLine() {
        var tr = document.createElement('tr');
        tr.className = 'pur-line';
        tr.innerHTML =
          '<td><select class="form-control pl-prod">' + pOpts + '</select></td>' +
          '<td><select class="form-control pl-unit"><option value="base">الوحدة الأساسية</option></select></td>' +
          '<td><input type="number" class="form-control pl-qty" value="1" min="0.001" step="0.001"></td>' +
          '<td><input type="number" class="form-control pl-cost" value="0" step="0.01"></td>' +
          '<td><b class="pl-tot">0.00</b></td>' +
          '<td><button type="button" class="btn btn-danger pl-del" style="padding:3px 8px;">✖</button></td>';
        document.getElementById('purLinesBody').appendChild(tr);

        var prodSel = tr.querySelector('.pl-prod');
        var unitSel = tr.querySelector('.pl-unit');
        var costInp = tr.querySelector('.pl-cost');

        prodSel.onchange = function () {
          var p = d.products.find(function (x) { return x.id === prodSel.value; });
          if (!p) { unitSel.innerHTML = '<option value="base">الوحدة الأساسية</option>'; costInp.value = 0; calcPur(); return; }
          var bUnit = p.baseUnit || p.unit || 'قطعة';
          var mUnit = p.majorUnit || '';
          var factor = Number(p.convFactor || 1);
          var uHtml = '<option value="base" data-factor="1">' + bUnit + '</option>';
          if (mUnit && factor > 1) {
            uHtml += '<option value="major" data-factor="' + factor + '">' + mUnit + ' (' + factor + ' ' + bUnit + ')</option>';
          }
          unitSel.innerHTML = uHtml;
          costInp.value = Number(p.costPrice || 0);
          calcPur();
        };

        unitSel.onchange = function () {
          var p = d.products.find(function (x) { return x.id === prodSel.value; });
          if (!p) return;
          var opt = unitSel.options[unitSel.selectedIndex];
          var factor = opt ? Number(opt.getAttribute('data-factor') || 1) : 1;
          costInp.value = (Number(p.costPrice || 0) * factor).toFixed(2);
          calcPur();
        };

        tr.querySelector('.pl-qty').oninput = calcPur;
        costInp.oninput = calcPur;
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
        var dt = document.getElementById('purDateInp').value;
        var no = document.getElementById('purNoInp').value;
        var suppSel = document.getElementById('purSuppSel');
        var suppName = suppSel.options[suppSel.selectedIndex].textContent;

        document.querySelectorAll('.pur-line').forEach(function (r) {
          var sel = r.querySelector('.pl-prod');
          if (!sel.value) return;
          var uSel = r.querySelector('.pl-unit');
          var uOpt = uSel.options[uSel.selectedIndex];
          var factor = uOpt ? Number(uOpt.getAttribute('data-factor') || 1) : 1;
          var q = Number(r.querySelector('.pl-qty').value || 0);
          var c = Number(r.querySelector('.pl-cost').value || 0);
          var p = d.products.find(function (x) { return x.id === sel.value; });
          if (p && q > 0) {
            var qtyInBase = q * factor;
            var unitCostInBase = c / factor;

            if (window.KorvexaInventoryMath && typeof window.KorvexaInventoryMath.receiveStock === 'function') {
              window.KorvexaInventoryMath.receiveStock(p, qtyInBase, unitCostInBase, dt);
            } else {
              p.qty = Number(p.qty || 0) + qtyInBase;
              p.costPrice = unitCostInBase;
            }

            d.stockMoves = d.stockMoves || [];
            d.stockMoves.unshift({
              date: dt, type: 'in', ref: no, productId: p.id, productName: p.name,
              qty: qtyInBase, unitCost: Number(unitCostInBase.toFixed(4)), balanceAfter: p.qty,
              note: 'شراء (' + q + ' ' + uOpt.textContent + ') من ' + suppName
            });
            items.push({ productId: p.id, name: p.name, qty: q, unit: uOpt.textContent, cost: c, total: q * c });
            grand += (q * c);
          }
        });
        if (!items.length) { alert('أضف صنفاً واحداً على الأقل'); return; }

        var payVal = document.getElementById('purPayMode').value;
        var isCredit = (payVal === 'credit');
        var creditAccCode = isCredit ? '2101' : payVal.replace('tr_', '');

        if (isCredit && suppSel.value) {
          var sObj = d.suppliers.find(function (x) { return x.id === suppSel.value; });
          if (sObj) sObj.balance = Number(sObj.balance || 0) + grand;
        }

        d.purchases.unshift({ no: no, date: dt, supplier: suppName, items: items, total: grand, payMode: payVal });
        d.vouchers.unshift({ no: 'IN-' + no, date: dt, type: 'in', note: 'إذن إضافة مشتريات #' + no });
        postJrEntry(appRef, dt, no, 'فاتورة مشتريات #' + no + ' (' + suppName + ')', [
          { code: '1104', debit: Number(grand.toFixed(2)), credit: 0, memo: 'إضافة للمخزون' },
          { code: creditAccCode, debit: 0, credit: Number(grand.toFixed(2)), memo: suppName }
        ]);

        appRef.saveDB();
        appRef.toast('✅ تم اعتماد فاتورة الشراء وتحديث التكلفة المحاسبية');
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

        var dt = new Date().toISOString().slice(0, 10);
        var p = d.products.find(function (x) { return x.id === pSel.value; });
        if (p) {
          if (window.KorvexaInventoryMath) window.KorvexaInventoryMath.receiveStock(p, q, Number(p.costPrice || 0), dt);
          else p.qty = Number(p.qty || 0) + q;
        }

        var cSel = document.getElementById('srCust');
        var custName = cSel.options[cSel.selectedIndex].textContent;
        var tot = q * pr;
        if (cSel.value) {
          var cObj = d.customers.find(function (x) { return x.id === cSel.value; });
          if (cObj) cObj.balance = Number(cObj.balance || 0) - tot;
        }

        d.salesReturns.unshift({ date: dt, customer: custName, product: p ? p.name : '', qty: q, total: tot });
        postJrEntry(appRef, dt, 'SRTN', 'مرتجع مبيعات من ' + custName, [
          { code: '4101', debit: tot, credit: 0, memo: 'مردودات مبيعات' },
          { code: cSel.value ? '1103' : '1101', debit: 0, credit: tot, memo: custName }
        ]);
        appRef.saveDB(); appRef.navigate('sales_returns');
      };
    };

    app.modules.purchase_returns = function (container, appRef) {
      var d = appRef.db;
      d.purchaseReturns = d.purchaseReturns || [];
      var pOpts = d.products.map(function (p) { return '<option value="' + p.id + '" data-cost="' + (p.costPrice || 0) + '">' + p.name + ' (متاح: ' + p.qty + ')</option>'; }).join('');
      var sOpts = '<option value="">-- مورد نقدي --</option>' + d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">↩️ مرتجعات المشتريات (إشعار مدين للمورد)</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.4fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">المورد</label><select id="prSupp" class="form-control">' + sOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">الصنف المرتجع للمورد</label><select id="prProd" class="form-control">' + pOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">الكمية</label><input id="prQty" type="number" class="form-control" value="1" min="1"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">سعر الإرجاع</label><input id="prCost" type="number" class="form-control" value="0"></div>' +
          '<button type="button" id="prSaveBtn" class="btn btn-primary">+ اعتماد المرتجع</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المورد</th><th>الصنف</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>' +
          (d.purchaseReturns.length ? d.purchaseReturns.map(function (r) {
            return '<tr><td>' + r.date + '</td><td><b>' + r.supplier + '</b></td><td>' + r.product + '</td><td>' + r.qty + '</td><td><b>' + Number(r.total).toFixed(2) + '</b></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;color:#64748b;">لا توجد مرتجعات مشتريات مسجلة.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('prSaveBtn').onclick = function () {
        var pSel = document.getElementById('prProd');
        var q = Number(document.getElementById('prQty').value || 0);
        var cs = Number(document.getElementById('prCost').value || 0);
        if (!pSel || !pSel.value || q <= 0 || cs <= 0) return;

        var dt = new Date().toISOString().slice(0, 10);
        var p = d.products.find(function (x) { return x.id === pSel.value; });
        if (p) p.qty = Math.max(0, Number(p.qty || 0) - q);

        var sSel = document.getElementById('prSupp');
        var suppName = sSel.options[sSel.selectedIndex].textContent;
        var tot = q * cs;
        if (sSel.value) {
          var sObj = d.suppliers.find(function (x) { return x.id === sSel.value; });
          if (sObj) sObj.balance = Number(sObj.balance || 0) - tot;
        }

        d.purchaseReturns.unshift({ date: dt, supplier: suppName, product: p ? p.name : '', qty: q, total: tot });
        postJrEntry(appRef, dt, 'PRTN', 'مرتجع مشتريات إلى ' + suppName, [
          { code: sSel.value ? '2101' : '1101', debit: tot, credit: 0, memo: suppName },
          { code: '1104', debit: 0, credit: tot, memo: 'تخفيض المخزون بمرتجع شراء' }
        ]);
        appRef.saveDB(); appRef.navigate('purchase_returns');
      };
    };

    if (app.db) app.buildSidebar();
  }

  initCoreProModules();
})();
