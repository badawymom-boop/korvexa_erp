/* korvexa-entity-360-view.js v2.0 — منظومة العرض الشامل 360° الموحدة (المنتجات، المخازن، العملاء، الموردون، الخزائن، الفواتير، الأذون المخزنية، والقيود) */
(function () {
  'use strict';

  function canUserEdit() {
    var app = window.Korvexa;
    if (!app || !app.session) return true;
    var role = app.session.role || 'admin';
    return role !== 'viewer' && role !== 'readonly';
  }

  function renderHeader360(title, code, badgeHtml, backRoute, backLabel, rightExtraHtml) {
    return '<div class="page-header" style="background:#fff;padding:16px 22px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
      '<div>' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<h2 class="page-title" style="margin:0;">' + title + '</h2>' +
          (code ? '<span class="badge badge-blue">#' + code + '</span>' : '') +
          (badgeHtml || '') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">' +
        (rightExtraHtml || '') +
        '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'' + backRoute + '\')">➡️ ' + backLabel + '</button>' +
        '<button type="button" class="btn btn-primary" onclick="KorvexaExportHub.printNow(false, event)">🖨️ طباعة الملف</button>' +
      '</div>' +
    '</div>';
  }

  window.Korvexa360 = {
    // 1. ملف المنتج الشامل (Product 360°)
    openProduct: function (idOrCodeOrName) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var prod = (d.products || []).find(function (p) {
        return p.id === idOrCodeOrName || p.code === idOrCodeOrName || p.name === idOrCodeOrName;
      });
      if (!prod) return;

      var mainEl = document.getElementById('mainContent');
      var editable = canUserEdit();
      var qty = Number(prod.qty || 0);
      var cost = Number(prod.costPrice || 0);
      var price = Number(prod.salePrice || 0);
      var stockVal = qty * cost;

      // استخراج حركات الصنف من الفواتير والمشتريات والأذون
      var moves = [];
      (d.invoices || []).forEach(function (iv) {
        (iv.items || []).forEach(function (it) {
          if (it.name === prod.name || it.productId === prod.id) {
            moves.push({ date: iv.date, type: 'فاتورة مبيعات', ref: '#' + iv.no, inQty: 0, outQty: Number(it.qty || 0), price: Number(it.price || 0) });
          }
        });
      });
      (d.invVouchers || []).forEach(function (v) {
        if (v.productName === prod.name || v.productId === prod.id) {
          var isIn = (v.dir === 'in' || v.type === 'in');
          moves.push({ date: v.date, type: isIn ? 'إذن إضافة مخزني' : 'إذن صرف مخزني', ref: '#' + v.no, inQty: isIn ? Number(v.qty || 0) : 0, outQty: !isIn ? Number(v.qty || 0) : 0, price: cost });
        }
      });

      mainEl.innerHTML =
        renderHeader360(
          '📦 ' + prod.name,
          prod.code || 'PRD',
          qty > 0 ? '<span class="badge badge-green">متوفر بالمخزون</span>' : '<span class="badge badge-red">نفد الرصيد</span>',
          'products',
          'عودة للمنتجات',
          '<div style="text-align:left;background:#f8fafc;padding:6px 14px;border-radius:10px;border:1px solid #cbd5e1;"><div style="font-size:1.25rem;font-weight:900;color:#059669;">' + qty + ' <small>' + (prod.unit || 'قطعة') + '</small></div><div style="font-size:.7rem;color:#64748b;">الرصيد المتاح</div></div>'
        ) +
        '<div class="card" style="padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;background:#f8fafc;margin-bottom:14px;">' +
          (editable ? '<button type="button" id="p360EditBtn" class="btn btn-info">✏️ تعديل الصنف والأسعار</button>' : '') +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_invoice\')">🧾 بيع الصنف</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'stock_vouchers\')">📋 إذن إضافة / صرف</button>' +
        '</div>' +
        '<div id="p360EditBox" class="card" style="display:none;border:2px solid #0284c7;background:#f0f9ff;margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم الصنف</label><input id="p360Name" class="form-control" value="' + prod.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الباركود</label><input id="p360Barcode" class="form-control" value="' + (prod.barcode || '') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">سعر التكلفة</label><input id="p360Cost" type="number" class="form-control" value="' + cost + '" step="0.01"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">سعر البيع</label><input id="p360Price" type="number" class="form-control" value="' + price + '" step="0.01"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">حد الطلب</label><input id="p360Min" type="number" class="form-control" value="' + (prod.minQty || 0) + '"></div>' +
            '<button type="button" id="p360SaveBtn" class="btn btn-primary">💾 حفظ</button>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;text-align:center;">' +
            '<div style="padding:12px;background:#f8fafc;border-radius:10px;"><div style="font-size:.76rem;color:#64748b;">سعر الشراء / التكلفة</div><div style="font-size:1.25rem;font-weight:900;">' + cost.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div style="padding:12px;background:#ecfdf5;border-radius:10px;"><div style="font-size:.76rem;color:#065f46;">سعر البيع الافتراضي</div><div style="font-size:1.25rem;font-weight:900;color:#059669;">' + price.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div style="padding:12px;background:#eff6ff;border-radius:10px;"><div style="font-size:.76rem;color:#1e40af;">إجمالي قيمة المخزون</div><div style="font-size:1.25rem;font-weight:900;color:#0284c7;">' + stockVal.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div style="padding:12px;background:#fef3c7;border-radius:10px;"><div style="font-size:.76rem;color:#92400e;">التصنيف والباركود</div><div style="font-size:1rem;font-weight:800;">' + (prod.category || 'عام') + ' | ' + (prod.barcode || '-') + '</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="card"><h4 style="margin:0 0 10px;">📋 كارت الصنف وحركات الدخول والخروج (' + moves.length + ')</h4>' +
          '<table class="kv-table"><thead><tr><th>التاريخ</th><th>نوع الحركة</th><th>المرجع</th><th>وارد (+)</th><th>منصرف (-)</th><th>السعر</th></tr></thead><tbody>' +
          (moves.length ? moves.map(function (m) {
            return '<tr><td>' + m.date + '</td><td><b>' + m.type + '</b></td><td>' + m.ref + '</td><td style="color:#059669;"><b>' + (m.inQty || '-') + '</b></td><td style="color:#dc2626;"><b>' + (m.outQty || '-') + '</b></td><td>' + m.price.toFixed(2) + '</td></tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:18px;color:#64748b;">لا توجد حركات مسجلة لهذا الصنف حتى الآن.</td></tr>') +
          '</tbody></table></div>';

      if (document.getElementById('p360EditBtn')) {
        document.getElementById('p360EditBtn').onclick = function () {
          var b = document.getElementById('p360EditBox');
          b.style.display = (b.style.display === 'none') ? 'block' : 'none';
        };
        document.getElementById('p360SaveBtn').onclick = function () {
          prod.name = document.getElementById('p360Name').value.trim() || prod.name;
          prod.barcode = document.getElementById('p360Barcode').value.trim();
          prod.costPrice = Number(document.getElementById('p360Cost').value || 0);
          prod.salePrice = Number(document.getElementById('p360Price').value || 0);
          prod.minQty = Number(document.getElementById('p360Min').value || 0);
          app.saveDB(); app.toast('✅ تم تحديث بيانات الصنف بنجاح');
          window.Korvexa360.openProduct(prod.id);
        };
      }
    },

    // 2. ملف المخزن / المستودع الشامل (Warehouse 360°)
    openWarehouse: function (whIdOrName) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var wh = (d.warehouses || []).find(function (w) { return w.id === whIdOrName || w.code === whIdOrName || w.name === whIdOrName; });
      if (!wh) return;

      var mainEl = document.getElementById('mainContent');
      var editable = canUserEdit();
      var prods = d.products || [];
      var totStockVal = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);

      mainEl.innerHTML =
        renderHeader360('🏭 المستودع: ' + wh.name, wh.code || 'WH-1', '<span class="badge badge-green">نشط</span>', 'warehouses', 'عودة للمخازن') +
        '<div class="card" style="padding:12px 16px;display:flex;gap:8px;background:#f8fafc;margin-bottom:14px;">' +
          (editable ? '<button type="button" id="w360EditBtn" class="btn btn-info">✏️ تعديل بيانات المخزن</button>' : '') +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'stock_vouchers\')">📋 إذن إضافة / صرف مخزني</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'stock_transfers\')">🔄 تحويل بين المخازن</button>' +
        '</div>' +
        '<div id="w360EditBox" class="card" style="display:none;border:2px solid #0284c7;margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم المخزن</label><input id="w360Name" class="form-control" value="' + wh.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">العنوان / الموقع</label><input id="w360Loc" class="form-control" value="' + (wh.location || '') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">أمين المخزن</label><input id="w360Mgr" class="form-control" value="' + (wh.manager || '') + '"></div>' +
            '<button type="button" id="w360SaveBtn" class="btn btn-primary">💾 حفظ</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:12px;">' +
            '<div><b>الموقع:</b> ' + (wh.location || 'الفرع الرئيسي') + ' | <b>أمين المخزن:</b> ' + (wh.manager || '-') + '</div>' +
            '<div><b>إجمالي قيمة المخزون:</b> <b style="color:#059669;">' + totStockVal.toFixed(2) + ' ' + cur + '</b></div>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>كود الصنف</th><th>اسم الصنف</th><th>الرصيد المتاح</th><th>التكلفة</th><th>إجمالي القيمة</th></tr></thead><tbody>' +
            prods.map(function (p) {
              return '<tr><td><a href="javascript:void(0)" onclick="Korvexa360.openProduct(\'' + p.id + '\')" style="color:#0284c7;font-weight:800;">' + (p.code || '-') + '</a></td><td><b>' + p.name + '</b></td><td>' + p.qty + ' ' + (p.unit || '') + '</td><td>' + Number(p.costPrice || 0).toFixed(2) + '</td><td><b>' + (Number(p.qty || 0) * Number(p.costPrice || 0)).toFixed(2) + '</b></td></tr>';
            }).join('') +
          '</tbody></table></div>';

      if (document.getElementById('w360EditBtn')) {
        document.getElementById('w360EditBtn').onclick = function () {
          var b = document.getElementById('w360EditBox');
          b.style.display = (b.style.display === 'none') ? 'block' : 'none';
        };
        document.getElementById('w360SaveBtn').onclick = function () {
          wh.name = document.getElementById('w360Name').value.trim() || wh.name;
          wh.location = document.getElementById('w360Loc').value.trim();
          wh.manager = document.getElementById('w360Mgr').value.trim();
          app.saveDB(); app.toast('✅ تم تحديث بيانات المخزن');
          window.Korvexa360.openWarehouse(wh.id);
        };
      }
    },

    // 3. ملف الإذن المخزني الشامل (Stock Voucher 360°)
    openStockVoucher: function (vNo) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cleanNo = String(vNo).replace(/^#/, '');
      var v = (d.invVouchers || []).find(function (x) { return String(x.no) === cleanNo; });
      if (!v) return;

      var isIn = (v.dir === 'in' || v.type === 'in');
      var mainEl = document.getElementById('mainContent');
      mainEl.innerHTML =
        renderHeader360((isIn ? '📥 إذن إضافة مخزني #' : '📤 إذن صرف مخزني #') + v.no, v.no, '<span class="badge ' + (isIn ? 'badge-green' : 'badge-amber') + '">' + (isIn ? 'إذن إضافة' : 'إذن صرف') + '</span>', 'stock_vouchers', 'عودة للأذون المخزنية') +
        '<div class="card">' +
          '<table class="kv-table"><tbody>' +
            '<tr><td style="width:30%;color:#64748b;">رقم الإذن والتاريخ</td><td><b>#' + v.no + '</b> بتاريخ <b>' + v.date + '</b></td></tr>' +
            '<tr><td style="color:#64748b;">الصنف</td><td><a href="javascript:void(0)" onclick="Korvexa360.openProduct(\'' + v.productName + '\')" style="color:#0284c7;font-weight:800;">' + v.productName + '</a></td></tr>' +
            '<tr><td style="color:#64748b;">الكمية</td><td><b>' + v.qty + '</b></td></tr>' +
            '<tr><td style="color:#64748b;">المستودع / الجهة</td><td>' + (v.warehouse || 'المخزن الرئيسي') + ' — ' + (v.note || '-') + '</td></tr>' +
          '</tbody></table>' +
        '</div>';
    },

    // 4. ملف العميل الشامل (Customer 360°)
    openCustomer: function (custIdOrName) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var cust = (d.customers || []).find(function (c) {
        return c.id === custIdOrName || c.code === custIdOrName || c.name === custIdOrName;
      });
      if (!cust) return;

      var mainEl = document.getElementById('mainContent');
      var invs = (d.invoices || []).filter(function (i) { return i.customerId === cust.id || i.customerName === cust.name; });
      var rcvs = (d.receipts || []).filter(function (r) { return (r.from || r.customerName || '') === cust.name; });
      var dueBal = Number(cust.balance || 0);
      var editable = canUserEdit();

      mainEl.innerHTML =
        renderHeader360(
          '👤 ' + cust.name,
          cust.code || 'C-101',
          '<span class="badge badge-green">نشط</span>',
          'customers',
          'عودة للعملاء',
          '<div style="text-align:left;background:#f8fafc;padding:6px 14px;border-radius:10px;border:1px solid #cbd5e1;"><div style="font-size:1.25rem;font-weight:900;color:' + (dueBal > 0 ? '#dc2626' : '#059669') + ';">' + dueBal.toFixed(2) + ' <small>' + cur + '</small></div><div style="font-size:.7rem;color:#64748b;">الرصيد المستحق</div></div>'
        ) +
        '<div class="card" style="padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;background:#f8fafc;margin-bottom:14px;">' +
          (editable ? '<button type="button" id="c360EditToggleBtn" class="btn btn-info">✏️ تعديل بيانات العميل</button>' : '') +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_invoice\')">🧾 إنشاء فاتورة</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'receipts\')">💰 إضافة سند قبض</button>' +
          (cust.phone ? '<a href="https://wa.me' + cust.phone.replace(/\D/g, '') + '" target="_blank" rel="noopener" class="btn btn-light" style="color:#059669;">💬 WhatsApp</a>' : '') +
        '</div>' +
        '<div id="c360EditFormBox" class="card" style="display:none;border:2px solid #0284c7;background:#f0f9ff;margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم العميل *</label><input id="e360Name" class="form-control" value="' + cust.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الهاتف</label><input id="e360Phone" class="form-control" value="' + (cust.phone || '') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><input id="e360Cat" class="form-control" value="' + (cust.category || 'عام') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الحد الائتماني</label><input id="e360Limit" type="number" class="form-control" value="' + (cust.creditLimit || 0) + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">العنوان</label><input id="e360Addr" class="form-control" value="' + (cust.address || '') + '"></div>' +
            '<button type="button" id="e360SaveBtn" class="btn btn-primary">💾 حفظ</button>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="margin-bottom:14px;">' +
          '<table class="kv-table"><tbody>' +
            '<tr><td style="width:25%;color:#64748b;">الهاتف والعنوان</td><td><b>' + (cust.phone || '-') + '</b> — ' + (cust.address || '-') + '</td></tr>' +
            '<tr><td style="color:#64748b;">التصنيف والحد الائتماني</td><td><span class="badge badge-blue">' + (cust.category || 'عام') + '</span> | الحد الائتماني: <b>' + Number(cust.creditLimit || 0).toFixed(2) + ' ' + cur + '</b></td></tr>' +
          '</tbody></table>' +
        '</div>' +
        '<div class="card"><h4 style="margin:0 0 10px;">🧾 فواتير العميل (' + invs.length + ')</h4>' +
          '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' +
          (invs.length ? invs.map(function (iv) {
            return '<tr><td><a href="javascript:void(0)" onclick="Korvexa360.openInvoice(\'' + iv.no + '\')" style="color:#0284c7;font-weight:800;">#' + iv.no + '</a></td><td>' + iv.date + '</td><td><b>' + Number(iv.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(iv.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + Math.max(0, iv.total - (iv.paid || 0)).toFixed(2) + '</td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد فواتير مسجلة لهذا العميل.</td></tr>') +
          '</tbody></table></div>';

      if (document.getElementById('c360EditToggleBtn')) {
        document.getElementById('c360EditToggleBtn').onclick = function () {
          var box = document.getElementById('c360EditFormBox');
          box.style.display = (box.style.display === 'none') ? 'block' : 'none';
        };
        document.getElementById('e360SaveBtn').onclick = function () {
          cust.name = document.getElementById('e360Name').value.trim() || cust.name;
          cust.phone = document.getElementById('e360Phone').value.trim();
          cust.category = document.getElementById('e360Cat').value.trim() || 'عام';
          cust.creditLimit = Number(document.getElementById('e360Limit').value || 0);
          cust.address = document.getElementById('e360Addr').value.trim();
          app.saveDB(); app.toast('✅ تم تحديث بيانات العميل');
          window.Korvexa360.openCustomer(cust.id);
        };
      }
    },

    // 5. ملف المورد الشامل (Supplier 360°)
    openSupplier: function (suppIdOrName) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var supp = (d.suppliers || []).find(function (s) {
        return s.id === suppIdOrName || s.code === suppIdOrName || s.name === suppIdOrName;
      });
      if (!supp) return;

      var mainEl = document.getElementById('mainContent');
      var purs = (d.purchases || []).filter(function (p) { return p.supplier === supp.name; });
      var editable = canUserEdit();

      mainEl.innerHTML =
        renderHeader360('🚚 المورد: ' + supp.name, supp.code || 'S-101', '<span class="badge badge-green">نشط</span>', 'suppliers', 'عودة للموردين') +
        '<div class="card" style="padding:12px 16px;display:flex;gap:8px;background:#f8fafc;margin-bottom:14px;">' +
          (editable ? '<button type="button" id="s360EditBtn" class="btn btn-info">✏️ تعديل بيانات المورد</button>' : '') +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_purchase\')">📦 فاتورة مشتريات جديدة</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'expenses\')">💸 سند صرف للمورد</button>' +
        '</div>' +
        '<div id="s360EditBox" class="card" style="display:none;border:2px solid #0284c7;margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم المورد</label><input id="s360Name" class="form-control" value="' + supp.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الهاتف</label><input id="s360Phone" class="form-control" value="' + (supp.phone || '') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">العنوان</label><input id="s360Addr" class="form-control" value="' + (supp.address || '') + '"></div>' +
            '<button type="button" id="s360SaveBtn" class="btn btn-primary">💾 حفظ</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:12px;">' +
            '<div><b>الهاتف:</b> ' + (supp.phone || '-') + ' | <b>العنوان:</b> ' + (supp.address || '-') + '</div>' +
            '<div><b>الرصيد الدائن المستحق:</b> <b style="color:#dc2626;font-size:1.1rem;">' + Number(supp.balance || 0).toFixed(2) + ' ' + cur + '</b></div>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th><th>السداد</th></tr></thead><tbody>' +
            (purs.length ? purs.map(function (p) {
              return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td><b>' + Number(p.total).toFixed(2) + ' ' + cur + '</b></td><td>' + (p.payMode === 'credit' ? 'آجل' : 'نقدي') + '</td></tr>';
            }).join('') : '<tr><td colspan="4" style="text-align:center;padding:18px;">لا توجد فواتير شراء مسجلة لهذا المورد.</td></tr>') +
          '</tbody></table></div>';

      if (document.getElementById('s360EditBtn')) {
        document.getElementById('s360EditBtn').onclick = function () {
          var b = document.getElementById('s360EditBox');
          b.style.display = (b.style.display === 'none') ? 'block' : 'none';
        };
        document.getElementById('s360SaveBtn').onclick = function () {
          supp.name = document.getElementById('s360Name').value.trim() || supp.name;
          supp.phone = document.getElementById('s360Phone').value.trim();
          supp.address = document.getElementById('s360Addr').value.trim();
          app.saveDB(); app.toast('✅ تم تحديث بيانات المورد');
          window.Korvexa360.openSupplier(supp.id);
        };
      }
    },

    // 6. ملف الفاتورة الشامل (Invoice 360°)
    openInvoice: function (invNo) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var cleanNo = String(invNo).replace(/^#/, '');
      var inv = (d.invoices || []).find(function (i) { return String(i.no) === cleanNo; });
      if (!inv) return;

      var mainEl = document.getElementById('mainContent');
      mainEl.innerHTML =
        renderHeader360('🧾 فاتورة مبيعات #' + inv.no, inv.no, '<span class="badge badge-green">معتمدة</span>', 'invoices', 'عودة للفواتير') +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:14px;background:#f8fafc;padding:12px;border-radius:8px;">' +
            '<div><b>العميل:</b> <a href="javascript:void(0)" onclick="Korvexa360.openCustomer(\'' + inv.customerName + '\')" style="color:#0284c7;text-decoration:underline;font-weight:800;">' + inv.customerName + '</a><br><b>التاريخ:</b> ' + inv.date + '</div>' +
            '<div style="text-align:left;"><b>الإجمالي:</b> <b style="color:#059669;font-size:1.1rem;">' + Number(inv.total).toFixed(2) + ' ' + cur + '</b><br><b>المدفوع:</b> ' + Number(inv.paid || 0).toFixed(2) + ' | <b>المتبقي:</b> ' + Math.max(0, inv.total - (inv.paid || 0)).toFixed(2) + '</div>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
            (inv.items || []).map(function (it) {
              return '<tr><td><a href="javascript:void(0)" onclick="Korvexa360.openProduct(\'' + it.name + '\')" style="color:#0284c7;font-weight:800;">' + it.name + '</a></td><td>' + (it.unit || 'قطعة') + '</td><td>' + it.qty + '</td><td>' + Number(it.price).toFixed(2) + '</td><td><b>' + Number(it.total).toFixed(2) + '</b></td></tr>';
            }).join('') +
          '</tbody></table></div>';
    }
  };

  // ربط تلقائي شامل لأي جدول في النظام (المنتجات، المخازن، العملاء، الموردون، الفواتير، الأذون المخزنية)
  function bindUniversal360TableLinks() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) return;
    var route = localStorage.getItem('kv_last_route') || '';

    mainEl.querySelectorAll('table.kv-table tbody tr').forEach(function (tr) {
      if (tr.getAttribute('data-u360-bound')) return;
      var cells = tr.querySelectorAll('td');
      if (cells.length < 2) return;
      tr.setAttribute('data-u360-bound', '1');

      var col0 = cells[0].textContent.trim();
      var col1 = cells[1].textContent.trim();

      function makeClickable(td, fn) {
        td.style.cursor = 'pointer';
        td.style.color = '#0284c7';
        td.style.fontWeight = '800';
        td.title = 'اضغط لفتح صفحة التفاصيل الشاملة 360°';
        td.onclick = function (e) {
          e.stopPropagation();
          fn();
        };
      }

      if (route === 'products' || route === 'inventory') {
        makeClickable(cells[0], function () { window.Korvexa360.openProduct(col0); });
        makeClickable(cells[1], function () { window.Korvexa360.openProduct(col1); });
      } else if (route === 'warehouses') {
        makeClickable(cells[0], function () { window.Korvexa360.openWarehouse(col0); });
        makeClickable(cells[1], function () { window.Korvexa360.openWarehouse(col1); });
      } else if (route === 'customers') {
        makeClickable(cells[0], function () { window.Korvexa360.openCustomer(col0); });
        makeClickable(cells[1], function () { window.Korvexa360.openCustomer(col1); });
      } else if (route === 'suppliers') {
        makeClickable(cells[0], function () { window.Korvexa360.openSupplier(col0); });
        makeClickable(cells[1], function () { window.Korvexa360.openSupplier(col1); });
      } else if (route === 'invoices') {
        makeClickable(cells[0], function () { window.Korvexa360.openInvoice(col0); });
      } else if (route === 'stock_vouchers') {
        makeClickable(cells[0], function () { window.Korvexa360.openStockVoucher(col0); });
      }
    });
  }

  function initUniversal360Observer() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) { setTimeout(initUniversal360Observer, 300); return; }

    var obs = new MutationObserver(function () {
      bindUniversal360TableLinks();
    });
    obs.observe(mainEl, { childList: true, subtree: true });
    bindUniversal360TableLinks();
  }

  initUniversal360Observer();
})();
