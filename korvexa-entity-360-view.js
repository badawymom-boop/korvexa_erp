/* korvexa-entity-360-view.js v1.0 — نظام العرض الشامل 360° (العملاء، الموردون، الفواتير، الأصناف، والقيود) مع صلاحيات التعديل المباشر */
(function () {
  'use strict';

  function canUserEdit() {
    var app = window.Korvexa;
    if (!app || !app.session) return true;
    var role = app.session.role || 'admin';
    return role !== 'viewer' && role !== 'readonly';
  }

  window.Korvexa360 = {
    // 1. فتح الملف الشامل للعميل (Customer 360 View)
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
      var rets = (d.salesReturns || []).filter(function (r) { return r.customer === cust.name; });
      var rcvs = (d.receipts || []).filter(function (r) { return (r.from || r.customerName || '') === cust.name; });

      var totSales = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var totPaid = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0) + rcvs.reduce(function (s, r) { return s + Number(r.amount || 0); }, 0);
      var totRet = rets.reduce(function (s, r) { return s + Number(r.total || 0); }, 0);
      var dueBal = Number(cust.balance || 0);
      var editable = canUserEdit();

      mainEl.innerHTML =
        /* ترويسة الملف الشامل */
        '<div class="page-header" style="background:#fff;padding:16px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<h2 class="page-title" style="margin:0;">👤 ' + cust.name + '</h2>' +
              '<span class="badge badge-blue">#' + (cust.code || 'C-101') + '</span>' +
              '<span class="badge badge-green">نشط</span>' +
            '</div>' +
            '<div style="font-size:.8rem;color:#64748b;margin-top:4px;">حساب الأستاذ التحليلي: <code>1103-' + (cust.code || '101') + '</code> | التصنيف: <b>' + (cust.category || 'عام') + '</b></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'customers\')">➡️ عودة لقائمة العملاء</button>' +
            '<button type="button" class="btn btn-primary" onclick="KorvexaExportHub.printNow(false)">🖨️ طباعة الملف</button>' +
          '</div>' +
        '</div>' +

        /* شريط الإجراءات السريعة على العميل */
        '<div class="card" style="padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#f8fafc;">' +
          (editable ? '<button type="button" id="c360EditToggleBtn" class="btn btn-info">✏️ تعديل بيانات العميل</button>' : '') +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_invoice\')">🧾 إنشاء فاتورة</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'receipts\')">💰 إضافة سند قبض / دفعة</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'quotes\')">📝 إنشاء عرض سعر</button>' +
          (cust.phone ? '<a href="https://wa.me' + cust.phone.replace(/\D/g, '') + '" target="_blank" rel="noopener" class="btn btn-light" style="color:#059669;">💬 إرسال عبر WhatsApp</a>' : '') +
        '</div>' +

        /* نموذج التعديل المباشر (يظهر عند الضغط على تعديل لمن يملك الصلاحية) */
        '<div id="c360EditFormBox" class="card" style="display:none;border:2px solid #0284c7;background:#f0f9ff;">' +
          '<h4 style="margin:0 0 12px;color:#0369a1;">✏️ تعديل بيانات الملف الشخصي والمالي للعميل</h4>' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم العميل *</label><input id="e360Name" class="form-control" value="' + cust.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">رقم الهاتف</label><input id="e360Phone" class="form-control" value="' + (cust.phone || '') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><input id="e360Cat" class="form-control" value="' + (cust.category || 'عام') + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الحد الائتماني</label><input id="e360Limit" type="number" class="form-control" value="' + (cust.creditLimit || 0) + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">العنوان</label><input id="e360Addr" class="form-control" value="' + (cust.address || '') + '"></div>' +
            '<button type="button" id="e360SaveBtn" class="btn btn-primary">💾 حفظ التعديلات</button>' +
          '</div>' +
        '</div>' +

        /* تبويبات الملف */
        '<div style="display:flex;gap:8px;margin-bottom:14px;border-bottom:2px solid #e2e8f0;padding-bottom:8px;">' +
          '<button type="button" class="btn btn-primary c360-tab" data-tab="details">📋 التفاصيل ومختصر الحساب</button>' +
          '<button type="button" class="btn btn-light c360-tab" data-tab="invoices">🧾 الفواتير (' + invs.length + ')</button>' +
          '<button type="button" class="btn btn-light c360-tab" data-tab="payments">💳 المدفوعات (' + rcvs.length + ')</button>' +
          '<button type="button" class="btn btn-light c360-tab" data-tab="ledger">📖 حركة الحساب</button>' +
        '</div>' +

        /* محتوى التبويب 1: التفاصيل ومختصر الحساب */
        '<div id="c360Tab_details" class="c360-pane">' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
            '<div class="card" style="margin:0;">' +
              '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">📌 البيانات الأساسية للعميل</h4>' +
              '<table class="kv-table"><tbody>' +
                '<tr><td style="color:#64748b;width:35%;">الاسم التجاري</td><td><b>' + cust.name + '</b></td></tr>' +
                '<tr><td style="color:#64748b;">رقم الهاتف</td><td><b>' + (cust.phone || 'غير مسجل') + '</b></td></tr>' +
                '<tr><td style="color:#64748b;">العنوان / المدينة</td><td>' + (cust.address || 'غير مسجل') + '</td></tr>' +
                '<tr><td style="color:#64748b;">التصنيف</td><td><span class="badge badge-blue">' + (cust.category || 'عام') + '</span></td></tr>' +
                '<tr><td style="color:#64748b;">الحد الائتماني</td><td>' + Number(cust.creditLimit || 0).toFixed(2) + ' ' + cur + '</td></tr>' +
              '</tbody></table>' +
            '</div>' +
            '<div class="card" style="margin:0;">' +
              '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">📊 معلومات سريعة</h4>' +
              '<table class="kv-table"><tbody>' +
                '<tr><td style="color:#64748b;width:45%;">عدد الفواتير المصدرة</td><td><b>' + invs.length + ' فاتورة</b></td></tr>' +
                '<tr><td style="color:#64748b;">آخر فاتورة مسجلة</td><td>' + (invs[0] ? ('#' + invs[0].no + ' بقيمة ' + Number(invs[0].total).toFixed(2) + ' ' + cur) : 'لا يوجد') + '</td></tr>' +
                '<tr><td style="color:#64748b;">عدد المرتجعات</td><td>' + rets.length + '</td></tr>' +
                '<tr><td style="color:#64748b;">العملة الافتراضية</td><td><b>' + cur + '</b></td></tr>' +
              '</tbody></table>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h4 style="margin:0 0 12px;">💰 مختصر الحساب المالي للعميل</h4>' +
            '<table class="kv-table"><thead><tr><th>العملة</th><th>إجمالي المبيعات</th><th>مرتجع</th><th>المدفوع حتى تاريخه</th><th>المبلغ المستحق (الرصيد)</th></tr></thead><tbody>' +
              '<tr><td><b>' + cur + '</b></td><td><b>' + totSales.toFixed(2) + '</b></td><td style="color:#d97706;">' + totRet.toFixed(2) + '</td><td style="color:#059669;"><b>' + totPaid.toFixed(2) + '</b></td><td style="color:' + (dueBal > 0 ? '#dc2626' : '#059669') + ';font-size:1.05rem;"><b>' + dueBal.toFixed(2) + ' ' + cur + '</b></td></tr>' +
            '</tbody></table>' +
          '</div>' +
        '</div>' +

        /* محتوى التبويب 2: الفواتير */
        '<div id="c360Tab_invoices" class="c360-pane" style="display:none;">' +
          '<div class="card"><table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th></tr></thead><tbody>' +
            (invs.length ? invs.map(function (iv) {
              return '<tr><td><a href="javascript:void(0)" onclick="Korvexa360.openInvoice(\'' + iv.no + '\')" style="color:#0284c7;font-weight:800;text-decoration:underline;">#' + iv.no + '</a></td><td>' + iv.date + '</td><td><b>' + Number(iv.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(iv.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + Math.max(0, iv.total - (iv.paid || 0)).toFixed(2) + '</td><td>' + (iv.status || 'معتمدة') + '</td></tr>';
            }).join('') : '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد فواتير مسجلة لهذا العميل.</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +

        /* محتوى التبويب 3: المدفوعات */
        '<div id="c360Tab_payments" class="c360-pane" style="display:none;">' +
          '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ المحصّل</th></tr></thead><tbody>' +
            (rcvs.length ? rcvs.map(function (r) {
              return '<tr><td>' + r.date + '</td><td>' + (r.note || 'سند قبض') + '</td><td style="color:#059669;"><b>' + Number(r.amount).toFixed(2) + ' ' + cur + '</b></td></tr>';
            }).join('') : '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد سندات قبض مستقلة مسجلة.</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +

        /* محتوى التبويب 4: حركة الحساب */
        '<div id="c360Tab_ledger" class="c360-pane" style="display:none;">' +
          '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th>مدين (+)</th><th>دائن (-)</th></tr></thead><tbody>' +
            invs.map(function (iv) {
              return '<tr><td>' + iv.date + '</td><td>#' + iv.no + '</td><td>فاتورة مبيعات</td><td style="color:#dc2626;">' + Number(iv.total).toFixed(2) + '</td><td style="color:#059669;">' + Number(iv.paid || 0).toFixed(2) + '</td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>';

      // تبديل التبويبات
      mainEl.querySelectorAll('.c360-tab').forEach(function (tBtn) {
        tBtn.onclick = function () {
          mainEl.querySelectorAll('.c360-tab').forEach(function (b) { b.className = 'btn btn-light c360-tab'; });
          tBtn.className = 'btn btn-primary c360-tab';
          mainEl.querySelectorAll('.c360-pane').forEach(function (p) { p.style.display = 'none'; });
          var targetPane = document.getElementById('c360Tab_' + tBtn.getAttribute('data-tab'));
          if (targetPane) targetPane.style.display = 'block';
        };
      });

      // تفعيل التعديل وحفظه
      var editBtn = document.getElementById('c360EditToggleBtn');
      if (editBtn) {
        editBtn.onclick = function () {
          var box = document.getElementById('c360EditFormBox');
          box.style.display = (box.style.display === 'none') ? 'block' : 'none';
        };
      }
      var saveBtn = document.getElementById('e360SaveBtn');
      if (saveBtn) {
        saveBtn.onclick = function () {
          var newNm = document.getElementById('e360Name').value.trim();
          if (!newNm) return;
          cust.name = newNm;
          cust.phone = document.getElementById('e360Phone').value.trim();
          cust.category = document.getElementById('e360Cat').value.trim() || 'عام';
          cust.creditLimit = Number(document.getElementById('e360Limit').value || 0);
          cust.address = document.getElementById('e360Addr').value.trim();
          app.saveDB();
          app.toast('✅ تم تحديث بيانات العميل بنجاح');
          window.Korvexa360.openCustomer(cust.id);
        };
      }
    },

    // 2. فتح الملف الشامل للمورد (Supplier 360 View)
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
        '<div class="page-header" style="background:#fff;padding:16px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<div><h2 class="page-title" style="margin:0;">🚚 ملف المورد: ' + supp.name + ' <span class="badge badge-blue">#' + (supp.code || 'S-101') + '</span></h2></div>' +
          '<div style="display:flex;gap:8px;">' +
            (editable ? '<button type="button" id="s360EditBtn" class="btn btn-info">✏️ تعديل المورد</button>' : '') +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'suppliers\')">➡️ عودة للموردين</button>' +
          '</div>' +
        '</div>' +
        '<div id="s360EditBox" class="card" style="display:none;border:2px solid #0284c7;">' +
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
            '<div><b>الرصيد الدائن المستحق للمورد:</b> <b style="color:#dc2626;font-size:1.1rem;">' + Number(supp.balance || 0).toFixed(2) + ' ' + cur + '</b></div>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th><th>السداد</th></tr></thead><tbody>' +
            (purs.length ? purs.map(function (p) {
              return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td><b>' + Number(p.total).toFixed(2) + ' ' + cur + '</b></td><td>' + (p.payMode === 'credit' ? 'آجل' : 'نقدي') + '</td></tr>';
            }).join('') : '<tr><td colspan="4" style="text-align:center;padding:18px;">لا توجد فواتير شراء مسجلة لهذا المورد.</td></tr>') +
          '</tbody></table>' +
        '</div>';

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

    // 3. فتح تفاصيل الفاتورة كاملة (Invoice 360 View)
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
        '<div class="page-header">' +
          '<h2 class="page-title">🧾 تفاصيل فاتورة مبيعات #' + inv.no + '</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'invoices\')">➡️ سجل الفواتير</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:14px;background:#f8fafc;padding:12px;border-radius:8px;">' +
            '<div><b>العميل:</b> <a href="javascript:void(0)" onclick="Korvexa360.openCustomer(\'' + inv.customerName + '\')" style="color:#0284c7;text-decoration:underline;">' + inv.customerName + '</a><br><b>التاريخ:</b> ' + inv.date + '</div>' +
            '<div style="text-align:left;"><b>الإجمالي:</b> <b style="color:#059669;font-size:1.1rem;">' + Number(inv.total).toFixed(2) + ' ' + cur + '</b><br><b>المدفوع:</b> ' + Number(inv.paid || 0).toFixed(2) + ' | <b>المتبقي:</b> ' + Math.max(0, inv.total - (inv.paid || 0)).toFixed(2) + '</div>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
            (inv.items || []).map(function (it) {
              return '<tr><td><b>' + it.name + '</b></td><td>' + (it.unit || 'قطعة') + '</td><td>' + it.qty + '</td><td>' + Number(it.price).toFixed(2) + '</td><td><b>' + Number(it.total).toFixed(2) + '</b></td></tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>';
    }
  };

  // تحويل أكواد وأسماء العملاء والموردين والفواتير في الجداول إلى روابط تفاعلية تلقائياً
  function enhanceTablesWith360Links() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) return;
    var route = localStorage.getItem('kv_last_route') || '';

    mainEl.querySelectorAll('table.kv-table tbody tr').forEach(function (tr) {
      if (tr.getAttribute('data-360-bound')) return;
      tr.setAttribute('data-360-bound', '1');

      var cells = tr.querySelectorAll('td');
      if (cells.length < 2) return;

      if (route === 'customers') {
        var cCode = cells[0].textContent.trim();
        [cells[0], cells[1]].forEach(function (td) {
          td.style.cursor = 'pointer';
          td.style.color = '#0284c7';
          td.title = 'اضغط لفتح الملف الشامل للعميل وتعديل بياناته';
          td.onclick = function () { window.Korvexa360.openCustomer(cCode); };
        });
      } else if (route === 'suppliers') {
        var sCode = cells[0].textContent.trim();
        [cells[0], cells[1]].forEach(function (td) {
          td.style.cursor = 'pointer';
          td.style.color = '#0284c7';
          td.title = 'اضغط لفتح ملف المورد الكامل';
          td.onclick = function () { window.Korvexa360.openSupplier(sCode); };
        });
      } else if (route === 'invoices') {
        var invCode = cells[0].textContent.trim();
        cells[0].style.cursor = 'pointer';
        cells[0].style.color = '#0284c7';
        cells[0].title = 'اضغط لعرض تفاصيل الفاتورة';
        cells[0].onclick = function () { window.Korvexa360.openInvoice(invCode); };
      }
    });
  }

  function init360Observer() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) { setTimeout(init360Observer, 300); return; }

    var obs = new MutationObserver(function () {
      enhanceTablesWith360Links();
    });
    obs.observe(mainEl, { childList: true, subtree: true });
    enhanceTablesWith360Links();
  }

  init360Observer();
})();
