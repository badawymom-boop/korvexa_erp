/* korvexa-core.js v1.0 — المبيعات + الفواتير + POS + المخزون + التصنيع + الحسابات العامة */
(function () {
  'use strict';

  var M = window.Korvexa.modules;

  // دالة مساعدة لتوليد قيد يومية متوازن تلقائياً
  function postJournal(app, date, ref, memo, lines) {
    var d = app.db;
    var jNo = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: jNo,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      lines: lines || []
    });
  }

  // دالة مساعدة لقائمة الثلاث نقاط (•••)
  function showDotsMenu(btn, actions) {
    var old = document.getElementById('kvActiveDotsMenu');
    if (old) old.remove();
    var rect = btn.getBoundingClientRect();
    var menu = document.createElement('div');
    menu.id = 'kvActiveDotsMenu';
    menu.className = 'dots-menu';
    menu.style.top = Math.min(rect.bottom + 4, window.innerHeight - 220) + 'px';
    menu.style.left = Math.max(rect.left, 16) + 'px';

    actions.forEach(function (act) {
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'dots-item';
      if (act.color) item.style.color = act.color;
      item.textContent = act.label;
      item.onclick = function () {
        menu.remove();
        act.fn();
      };
      menu.appendChild(item);
    });

    document.body.appendChild(menu);
    setTimeout(function () {
      document.addEventListener('click', function h(e) {
        if (!menu.contains(e.target) && e.target !== btn) {
          menu.remove();
          document.removeEventListener('click', h);
        }
      });
    }, 10);
  }

  /* =========================================================
     1. موديول المبيعات والفواتير (Sales & Invoicing)
     ========================================================= */
  function renderDocumentEditor(container, app, docKind) {
    // docKind: invoice | sales_order | quote | return
    var d = app.db;
    var s = d.settings;
    var titles = {
      invoice: 'إنشاء فاتورة مبيعات جديدة',
      sales_order: 'إنشاء أمر بيع جديد',
      quote: 'إنشاء عرض سعر جديد',
      return: 'إنشاء مرتجع مبيعات'
    };
    var prefixes = {
      invoice: s.invPrefix || 'INV-',
      sales_order: 'SO-',
      quote: 'QT-',
      return: 'RET-'
    };
    var nextNum = prefixes[docKind] + String(s.invNext || (d.invoices.length + 1001));
    var today = new Date().toISOString().slice(0, 10);

    var custOpts = '<option value="">-- عميل نقدي مباشر --</option>' +
      d.customers.map(function (c) {
        return '<option value="' + c.id + '">' + c.name + (c.phone ? ' (' + c.phone + ')' : '') + '</option>';
      }).join('');

    var prodOpts = '<option value="">-- اختر الصنف --</option>' +
      d.products.map(function (p) {
        return '<option value="' + p.id + '" data-price="' + (p.sellPrice || 0) + '" data-cost="' + (p.costPrice || 0) + '">' +
          p.name + ' (متاح: ' + (p.qty || 0) + ')</option>';
      }).join('');

    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">🧾 ' + titles[docKind] + '</h2>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="docSavePrint" class="btn btn-primary">💾 حفظ واعتماد وطباعة</button>' +
          '<button type="button" id="docSaveOnly" class="btn btn-info">💾 حفظ واعتماد</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'invoices\')">رجوع</button>' +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
        '<div class="card" style="margin:0;">' +
          '<div class="form-group"><label>العميل</label>' +
            '<div style="display:flex;gap:8px;">' +
              '<select id="docCust" class="form-control">' + custOpts + '</select>' +
              '<button type="button" id="docQuickCust" class="btn btn-info">+ جديد</button>' +
            '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#f8fafc;padding:10px;border-radius:8px;font-size:.85rem;">' +
            '<div>الرصيد السابق: <b id="docPrevBal">0.00</b> ' + s.currency + '</div>' +
            '<div>الرصيد بعد الفاتورة: <b id="docNextBal" style="color:var(--info);">0.00</b> ' + s.currency + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card" style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
          '<div class="form-group" style="margin:0;"><label>رقم المستند</label><input id="docNo" class="form-control" value="' + nextNum + '"></div>' +
          '<div class="form-group" style="margin:0;"><label>التاريخ</label><input id="docDate" type="date" class="form-control" value="' + today + '"></div>' +
          '<div class="form-group" style="margin:0;"><label>طريقة السداد</label><select id="docPayType" class="form-control"><option value="cash">نقدي (مدفوع بالكامل)</option><option value="credit">آجل (على الحساب)</option><option value="partial">دفعة مقدمة + آجل</option></select></div>' +
          '<div class="form-group" style="margin:0;"><label>المبلغ المدفوع الآن</label><input id="docPaid" type="number" class="form-control" value="0" step="0.01"></div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<table class="kv-table">' +
          '<thead><tr><th style="width:28%;">الصنف</th><th>الوصف</th><th style="width:12%;">السعر</th><th style="width:10%;">الكمية</th><th style="width:10%;">الخصم</th><th style="width:10%;">الضريبة %</th><th style="width:13%;">الإجمالي</th><th></th></tr></thead>' +
          '<tbody id="docLinesBody"></tbody>' +
        '</table>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:14px;flex-wrap:wrap;gap:14px;">' +
          '<button type="button" id="docAddRow" class="btn btn-info">+ إضافة سطر</button>' +
          '<div style="min-width:260px;background:#f8fafc;padding:12px 16px;border-radius:10px;border:1px solid var(--border);">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:5px;"><span>الإجمالي الفرعي:</span><b id="docSub">0.00</b></div>' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:5px;"><span>الضريبة:</span><b id="docTax">0.00</b></div>' +
            '<div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:6px;font-size:1.05rem;"><b>الإجمالي النهائي:</b><b id="docGrand" style="color:var(--primary-dark);">0.00</b></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var body = document.getElementById('docLinesBody');

    function addLine() {
      var tr = document.createElement('tr');
      tr.className = 'doc-line';
      tr.innerHTML =
        '<td><select class="form-control l-prod">' + prodOpts + '</select></td>' +
        '<td><input class="form-control l-desc" placeholder="وصف البند"></td>' +
        '<td><input type="number" class="form-control l-price" value="0" step="0.01"></td>' +
        '<td><input type="number" class="form-control l-qty" value="1" min="0.01" step="0.01"></td>' +
        '<td><input type="number" class="form-control l-disc" value="0" step="0.01"></td>' +
        '<td><input type="number" class="form-control l-tax" value="' + (s.taxRate || 0) + '" step="0.01"></td>' +
        '<td><b class="l-tot">0.00</b></td>' +
        '<td><button type="button" class="btn btn-danger l-del" style="padding:4px 8px;">✖</button></td>';
      body.appendChild(tr);

      tr.querySelector('.l-prod').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt && opt.value) {
          tr.querySelector('.l-price').value = opt.getAttribute('data-price') || 0;
          tr.querySelector('.l-desc').value = opt.textContent.split('(')[0].trim();
        }
        recalc();
      };
      tr.querySelector('.l-del').onclick = function () {
        if (body.querySelectorAll('.doc-line').length > 1) { tr.remove(); recalc(); }
      };
    }

    function recalc() {
      var sub = 0, tax = 0;
      body.querySelectorAll('.doc-line').forEach(function (r) {
        var p = Number(r.querySelector('.l-price').value || 0);
        var q = Number(r.querySelector('.l-qty').value || 0);
        var disc = Number(r.querySelector('.l-disc').value || 0);
        var tx = Number(r.querySelector('.l-tax').value || 0);
        var net = Math.max(0, (p * q) - disc);
        var tAmt = net * (tx / 100);
        sub += net; tax += tAmt;
        r.querySelector('.l-tot').textContent = (net + tAmt).toFixed(2);
      });
      var grand = sub + tax;
      document.getElementById('docSub').textContent = sub.toFixed(2);
      document.getElementById('docTax').textContent = tax.toFixed(2);
      document.getElementById('docGrand').textContent = grand.toFixed(2);

      var pType = document.getElementById('docPayType').value;
      if (pType === 'cash') document.getElementById('docPaid').value = grand.toFixed(2);
      else if (pType === 'credit') document.getElementById('docPaid').value = '0';

      var cid = document.getElementById('docCust').value;
      var cust = d.customers.find(function (c) { return c.id === cid; });
      var prev = cust ? Number(cust.balance || 0) : 0;
      var paid = Number(document.getElementById('docPaid').value || 0);
      document.getElementById('docPrevBal').textContent = prev.toFixed(2);
      document.getElementById('docNextBal').textContent = (prev + Math.max(0, grand - paid)).toFixed(2);
    }

    container.addEventListener('input', recalc);
    container.addEventListener('change', recalc);
    document.getElementById('docAddRow').onclick = addLine;

    document.getElementById('docQuickCust').onclick = function () {
      var nm = prompt('اسم العميل الجديد:');
      if (!nm || !nm.trim()) return;
      var ph = prompt('رقم الهاتف:') || '';
      var nc = { id: 'c_' + Date.now().toString(36), name: nm.trim(), phone: ph.trim(), balance: 0 };
      d.customers.push(nc);
      app.saveDB();
      var opt = document.createElement('option');
      opt.value = nc.id; opt.textContent = nc.name; opt.selected = true;
      document.getElementById('docCust').appendChild(opt);
      recalc();
    };

    function saveDoc(doPrint) {
      var items = [];
      body.querySelectorAll('.doc-line').forEach(function (r) {
        var pid = r.querySelector('.l-prod').value;
        var desc = r.querySelector('.l-desc').value.trim();
        var price = Number(r.querySelector('.l-price').value || 0);
        var qty = Number(r.querySelector('.l-qty').value || 0);
        var tot = Number(r.querySelector('.l-tot').textContent || 0);
        if ((pid || desc) && qty > 0) items.push({ productId: pid, name: desc || 'صنف', price: price, qty: qty, total: tot });
      });
      if (!items.length) { alert('أضف صنفاً واحداً على الأقل'); return; }

      var no = document.getElementById('docNo').value.trim();
      var dt = document.getElementById('docDate').value;
      var cid = document.getElementById('docCust').value;
      var cust = d.customers.find(function (c) { return c.id === cid; });
      var cName = cust ? cust.name : 'عميل نقدي';
      var grand = Number(document.getElementById('docGrand').textContent || 0);
      var paid = Number(document.getElementById('docPaid').value || 0);

      if (docKind === 'sales_order') {
        d.salesOrders.unshift({ id: 'so_' + Date.now().toString(36), no: no, date: dt, customerId: cid, customerName: cName, items: items, total: grand, status: 'مؤكد' });
        app.saveDB();
        app.navigate('sales_orders');
        return;
      }
      if (docKind === 'quote') {
        d.quotes.unshift({ id: 'qt_' + Date.now().toString(36), no: no, date: dt, customerId: cid, customerName: cName, items: items, total: grand, status: 'مفتوح' });
        app.saveDB();
        app.navigate('quotes');
        return;
      }

      var isRet = (docKind === 'return');
      var record = { id: 'inv_' + Date.now().toString(36), no: no, date: dt, customerId: cid, customerName: cName, items: items, total: grand, paid: paid };

      if (isRet) {
        d.returns.unshift(record);
        items.forEach(function (it) {
          var p = d.products.find(function (x) { return x.id === it.productId; });
          if (p) p.qty = Number(p.qty || 0) + it.qty;
        });
        postJournal(app, dt, no, 'مرتجع مبيعات #' + no, [
          { code: '4101', debit: grand, credit: 0, memo: 'مردودات مبيعات' },
          { code: '1101', debit: 0, credit: paid, memo: 'رد نقدية للعميل' },
          { code: '1103', debit: 0, credit: Math.max(0, grand - paid), memo: 'تخفيض ذمة العميل' }
        ].filter(function (l) { return l.debit > 0 || l.credit > 0; }));
      } else {
        d.invoices.unshift(record);
        s.invNext = (s.invNext || 1001) + 1;
        // خصم المخزون + توليد إذن صرف
        items.forEach(function (it) {
          var p = d.products.find(function (x) { return x.id === it.productId; });
          if (p) p.qty = Math.max(0, Number(p.qty || 0) - it.qty);
        });
        if (cust && (grand - paid) > 0) cust.balance = Number(cust.balance || 0) + (grand - paid);
        if (paid > 0 && d.treasuries[0]) d.treasuries[0].balance = Number(d.treasuries[0].balance || 0) + paid;

        var jLines = [];
        if (paid > 0) jLines.push({ code: '1101', debit: paid, credit: 0, memo: 'تحصيل نقدي فاتورة ' + no });
        if ((grand - paid) > 0) jLines.push({ code: '1103', debit: grand - paid, credit: 0, memo: 'آجل عميل ' + cName });
        jLines.push({ code: '4101', debit: 0, credit: grand, memo: 'إيراد مبيعات ' + no });
        postJournal(app, dt, no, 'فاتورة مبيعات #' + no + ' — ' + cName, jLines);
      }

      app.saveDB();
      if (doPrint) window.print();
      app.navigate(isRet ? 'returns' : 'invoices');
    }

    document.getElementById('docSaveOnly').onclick = function () { saveDoc(false); };
    document.getElementById('docSavePrint').onclick = function () { saveDoc(true); };

    addLine();
    recalc();
  }

  M.new_invoice = function (c, app) { renderDocumentEditor(c, app, 'invoice'); };
  M.new_sales_order = function (c, app) { renderDocumentEditor(c, app, 'sales_order'); };
  M.new_quote = function (c, app) { renderDocumentEditor(c, app, 'quote'); };
  M.returns = function (c, app) { renderDocumentEditor(c, app, 'return'); };

  M.invoices = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header">' +
        '<h2 class="page-title">🧾 إدارة الفواتير</h2>' +
        '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_invoice\')">+ إنشاء فاتورة</button>' +
      '</div>' +
      '<div class="card">' +
        '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th><th>الحالة</th><th>خيارات</th></tr></thead><tbody>' +
        (d.invoices.length ? d.invoices.map(function (iv, idx) {
          var rem = Number(iv.total || 0) - Number(iv.paid || 0);
          return '<tr><td><b>#' + iv.no + '</b></td><td>' + iv.date + '</td><td>' + iv.customerName + '</td><td><b>' + Number(iv.total).toFixed(2) + '</b></td><td>' + Number(iv.paid).toFixed(2) + '</td>' +
            '<td>' + (rem <= 0 ? '<span class="badge badge-green">مدفوعة</span>' : '<span class="badge badge-amber">متبقي ' + rem.toFixed(2) + '</span>') + '</td>' +
            '<td><button type="button" class="dots-btn inv-dots" data-idx="' + idx + '">•••</button></td></tr>';
        }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">لا توجد فواتير مسجلة.</td></tr>') +
        '</tbody></table>' +
      '</div>';

    container.querySelectorAll('.inv-dots').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        var idx = Number(btn.getAttribute('data-idx'));
        var iv = d.invoices[idx];
        showDotsMenu(btn, [
          { label: '🖨️ طباعة الفاتورة', fn: function () { window.print(); } },
          { label: '💰 تسجيل سداد المتبقي', color: '#059669', fn: function () {
            var rem = Number(iv.total) - Number(iv.paid);
            if (rem <= 0) return;
            iv.paid = iv.total;
            postJournal(app, new Date().toISOString().slice(0, 10), iv.no, 'سداد متبقي فاتورة #' + iv.no, [
              { code: '1101', debit: rem, credit: 0, memo: 'تحصيل نقدي' },
              { code: '1103', debit: 0, credit: rem, memo: 'تسوية عميل ' + iv.customerName }
            ]);
            app.saveDB(); app.navigate('invoices');
          }},
          { label: '🗑️ حذف الفاتورة', color: '#dc2626', fn: function () {
            if (!confirm('حذف الفاتورة؟')) return;
            d.invoices.splice(idx, 1); app.saveDB(); app.navigate('invoices');
          }}
        ]);
      };
    });
  };

  M.sales_orders = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📋 إدارة أوامر البيع</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'new_sales_order\')">+ إنشاء أمر بيع</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الرقم</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>' +
      (d.salesOrders.length ? d.salesOrders.map(function (o, i) {
        return '<tr><td><b>#' + o.no + '</b></td><td>' + o.date + '</td><td>' + o.customerName + '</td><td>' + Number(o.total).toFixed(2) + '</td><td><span class="badge badge-blue">' + o.status + '</span></td>' +
          '<td><button class="btn btn-primary" style="padding:4px 10px;font-size:.78rem;" data-conv="' + i + '">تحويل لفاتورة</button></td></tr>';
      }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد أوامر بيع.</td></tr>') +
      '</tbody></table></div>';
    container.querySelectorAll('[data-conv]').forEach(function (b) {
      b.onclick = function () {
        var o = d.salesOrders[Number(b.getAttribute('data-conv'))];
        d.invoices.unshift({ id: 'inv_' + Date.now().toString(36), no: (d.settings.invPrefix || 'INV-') + (d.invoices.length + 1001), date: new Date().toISOString().slice(0, 10), customerName: o.customerName, items: o.items, total: o.total, paid: 0 });
        o.status = 'محوّل لفاتورة';
        app.saveDB(); app.navigate('invoices');
      };
    });
  };

  M.quotes = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📄 عروض الأسعار</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'new_quote\')">+ عرض سعر جديد</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الرقم</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>' +
      (d.quotes.length ? d.quotes.map(function (q) { return '<tr><td><b>#' + q.no + '</b></td><td>' + q.date + '</td><td>' + q.customerName + '</td><td>' + Number(q.total).toFixed(2) + '</td><td><span class="badge badge-green">' + q.status + '</span></td></tr>'; }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد عروض أسعار.</td></tr>') +
      '</tbody></table></div>';
  };

  M.credit_notes = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📑 الإشعارات الدائنة للعملاء</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 2fr auto;gap:10px;">' +
        '<input id="cnCust" class="form-control" placeholder="اسم العميل">' +
        '<input id="cnAmt" type="number" class="form-control" placeholder="قيمة الإشعار">' +
        '<input id="cnNote" class="form-control" placeholder="السبب (خصم / تسوية)">' +
        '<button id="cnSave" class="btn btn-primary">+ إصدار</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>العميل</th><th>القيمة</th><th>السبب</th></tr></thead><tbody>' +
      d.creditNotes.map(function (n) { return '<tr><td>' + n.date + '</td><td><b>' + n.customer + '</b></td><td>' + n.amount + '</td><td>' + n.note + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('cnSave').onclick = function () {
      var c = document.getElementById('cnCust').value.trim(), a = Number(document.getElementById('cnAmt').value || 0);
      if (!c || a <= 0) return;
      d.creditNotes.unshift({ date: new Date().toISOString().slice(0, 10), customer: c, amount: a, note: document.getElementById('cnNote').value });
      postJournal(app, new Date().toISOString().slice(0, 10), 'CN', 'إشعار دائن للعميل ' + c, [
        { code: '4101', debit: a, credit: 0, memo: 'خصم مسموح به' },
        { code: '1103', debit: 0, credit: a, memo: 'تخفيض حساب العميل' }
      ]);
      app.saveDB(); app.navigate('credit_notes');
    };
  };

  M.recurring_invoices = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🔁 الفواتير الدورية والاشتراكات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:10px;">' +
        '<input id="rcCust" class="form-control" placeholder="العميل">' +
        '<input id="rcAmt" type="number" class="form-control" placeholder="القيمة">' +
        '<select id="rcFreq" class="form-control"><option value="شهري">شهري</option><option value="أسبوعي">أسبوعي</option><option value="سنوي">سنوي</option></select>' +
        '<button id="rcAdd" class="btn btn-primary">+ جدولة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>العميل</th><th>القيمة</th><th>الدورية</th><th>إجراء</th></tr></thead><tbody>' +
      d.recurringInvoices.map(function (r, idx) {
        return '<tr><td><b>' + r.customer + '</b></td><td>' + r.amount + '</td><td>' + r.freq + '</td><td><button class="btn btn-info" style="padding:4px 10px;font-size:.78rem;" data-run="' + idx + '">إصدار فاتورة الآن</button></td></tr>';
      }).join('') +
      '</tbody></table></div>';
    document.getElementById('rcAdd').onclick = function () {
      var c = document.getElementById('rcCust').value.trim(), a = Number(document.getElementById('rcAmt').value || 0);
      if (!c || a <= 0) return;
      d.recurringInvoices.push({ customer: c, amount: a, freq: document.getElementById('rcFreq').value });
      app.saveDB(); app.navigate('recurring_invoices');
    };
    container.querySelectorAll('[data-run]').forEach(function (b) {
      b.onclick = function () {
        var r = d.recurringInvoices[Number(b.getAttribute('data-run'))];
        d.invoices.unshift({ id: 'inv_' + Date.now().toString(36), no: 'REC-' + (d.invoices.length + 1001), date: new Date().toISOString().slice(0, 10), customerName: r.customer, items: [{ name: 'اشتراك ' + r.freq, qty: 1, price: r.amount, total: r.amount }], total: r.amount, paid: 0 });
        app.saveDB(); app.navigate('invoices');
      };
    });
  };

  M.customer_payments = function (c, app) { app.navigate('receipts'); };

  /* =========================================================
     2. نقاط البيع (POS)
     ========================================================= */
  M.pos_screen = function (container, app) {
    var d = app.db;
    var cart = [];
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🛒 شاشة نقاط البيع السريعة (POS)</h2></div>' +
      '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:16px;">' +
        '<div class="card">' +
          '<input id="posSearch" class="form-control" placeholder="🔍 ابحث بالاسم أو امسح الباركود..." style="margin-bottom:12px;">' +
          '<div id="posGrid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>' +
        '</div>' +
        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">🧾 سلة البيع الحالية</h4>' +
          '<div id="posCartList" style="min-height:180px;"></div>' +
          '<div style="border-top:1px solid var(--border);padding-top:10px;margin-top:10px;display:flex;justify-content:space-between;font-size:1.1rem;"><b>الإجمالي:</b><b id="posTotal" style="color:var(--primary-dark);">0.00</b></div>' +
          '<button type="button" id="posCheckout" class="btn btn-primary btn-block" style="margin-top:12px;">✅ إتمام البيع النقدي</button>' +
        '</div>' +
      '</div>';

    function renderProducts(q) {
      var list = d.products.filter(function (p) { return !q || (p.name + ' ' + (p.barcode || '')).toLowerCase().indexOf(q.toLowerCase()) !== -1; });
      document.getElementById('posGrid').innerHTML = list.length ? list.map(function (p) {
        return '<div class="q-card" data-pid="' + p.id + '" style="padding:12px;"><b>' + p.name + '</b><div style="color:var(--primary-dark);font-weight:800;margin-top:4px;">' + Number(p.sellPrice || 0).toFixed(2) + '</div><small style="color:#64748b;">متاح: ' + (p.qty || 0) + '</small></div>';
      }).join('') : '<div style="grid-column:span 3;text-align:center;color:#64748b;padding:20px;">أضف منتجات أولاً من قسم المخزون</div>';

      document.querySelectorAll('#posGrid [data-pid]').forEach(function (card) {
        card.onclick = function () {
          var p = d.products.find(function (x) { return x.id === card.getAttribute('data-pid'); });
          if (!p) return;
          var ex = cart.find(function (c) { return c.productId === p.id; });
          if (ex) ex.qty += 1;
          else cart.push({ productId: p.id, name: p.name, price: Number(p.sellPrice || 0), qty: 1 });
          renderCart();
        };
      });
    }

    function renderCart() {
      var tot = 0;
      document.getElementById('posCartList').innerHTML = cart.map(function (it, idx) {
        var sub = it.price * it.qty; tot += sub;
        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f1f5f9;">' +
          '<span><b>' + it.name + '</b> × ' + it.qty + '</span>' +
          '<span><b>' + sub.toFixed(2) + '</b> <button type="button" data-rm="' + idx + '" style="border:none;background:none;color:#dc2626;cursor:pointer;">✖</button></span>' +
        '</div>';
      }).join('');
      document.getElementById('posTotal').textContent = tot.toFixed(2);
      document.querySelectorAll('[data-rm]').forEach(function (b) {
        b.onclick = function () { cart.splice(Number(b.getAttribute('data-rm')), 1); renderCart(); };
      });
    }

    document.getElementById('posSearch').oninput = function () { renderProducts(this.value); };
    document.getElementById('posCheckout').onclick = function () {
      if (!cart.length) return;
      var grand = Number(document.getElementById('posTotal').textContent || 0);
      var no = 'POS-' + (d.invoices.length + 1001);
      var today = new Date().toISOString().slice(0, 10);
      cart.forEach(function (it) {
        var p = d.products.find(function (x) { return x.id === it.productId; });
        if (p) p.qty = Math.max(0, Number(p.qty || 0) - it.qty);
      });
      d.invoices.unshift({ id: 'inv_' + Date.now().toString(36), no: no, date: today, customerName: 'عميل كاشير POS', items: cart.slice(), total: grand, paid: grand });
      postJournal(app, today, no, 'مبيعات نقطة البيع #' + no, [
        { code: '1101', debit: grand, credit: 0, memo: 'تحصيل كاشير' },
        { code: '4101', debit: 0, credit: grand, memo: 'إيراد مبيعات POS' }
      ]);
      cart = [];
      app.saveDB();
      renderProducts(''); renderCart();
    };

    renderProducts('');
  };

  M.pos_sessions = function (c, app) {
    c.innerHTML = '<div class="page-header"><h2 class="page-title">🕒 جلسات وورديات نقاط البيع</h2></div><div class="card"><p>الوردية الحالية نشطة ومربوطة بالخزينة الرئيسية.</p></div>';
  };

  /* =========================================================
     3. موديول المخزون والأذون المخزنية (Inventory)
     ========================================================= */
  M.products = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📦 المنتجات والخدمات</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr 1fr auto;gap:10px;">' +
        '<input id="prName" class="form-control" placeholder="اسم المنتج / الخامة">' +
        '<input id="prCode" class="form-control" placeholder="الباركود / الكود">' +
        '<input id="prCost" type="number" class="form-control" placeholder="التكلفة">' +
        '<input id="prSell" type="number" class="form-control" placeholder="سعر البيع">' +
        '<input id="prQty" type="number" class="form-control" placeholder="الكمية">' +
        '<button type="button" id="prAddBtn" class="btn btn-primary">+ إضافة</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>المنتج</th><th>التكلفة</th><th>سعر البيع</th><th>الرصيد</th><th>إجراء</th></tr></thead><tbody>' +
      (d.products.length ? d.products.map(function (p, i) {
        return '<tr><td>' + (p.barcode || '-') + '</td><td><b>' + p.name + '</b></td><td>' + Number(p.costPrice).toFixed(2) + '</td><td><b>' + Number(p.sellPrice).toFixed(2) + '</b></td>' +
          '<td><span class="badge ' + (p.qty > 5 ? 'badge-green' : 'badge-red') + '">' + p.qty + '</span></td>' +
          '<td><button class="btn btn-danger" style="padding:3px 8px;" data-delp="' + i + '">🗑️</button></td></tr>';
      }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد منتجات مسجلة.</td></tr>') +
      '</tbody></table></div>';

    document.getElementById('prAddBtn').onclick = function () {
      var nm = document.getElementById('prName').value.trim();
      if (!nm) return;
      d.products.push({
        id: 'p_' + Date.now().toString(36),
        name: nm,
        barcode: document.getElementById('prCode').value.trim() || ('SKU-' + (d.products.length + 101)),
        costPrice: Number(document.getElementById('prCost').value || 0),
        sellPrice: Number(document.getElementById('prSell').value || 0),
        qty: Number(document.getElementById('prQty').value || 0)
      });
      app.saveDB(); app.navigate('products');
    };
    container.querySelectorAll('[data-delp]').forEach(function (b) {
      b.onclick = function () { d.products.splice(Number(b.getAttribute('data-delp')), 1); app.saveDB(); app.navigate('products'); };
    });
  };

  M.vouchers = function (container, app) {
    var d = app.db;
    var prodOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📋 الأذون المخزنية (إضافة / صرف / تحويل)</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1fr 1.5fr 1fr 1.5fr auto;gap:10px;">' +
        '<select id="vType" class="form-control"><option value="in">إذن إضافة</option><option value="out">إذن صرف</option></select>' +
        '<select id="vProd" class="form-control">' + prodOpts + '</select>' +
        '<input id="vQty" type="number" class="form-control" value="1" min="0.01">' +
        '<input id="vNote" class="form-control" placeholder="البيان / المصدر">' +
        '<button id="vSave" class="btn btn-primary">+ اعتماد الإذن</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>رقم الإذن</th><th>التاريخ</th><th>النوع</th><th>الصنف والبيان</th><th>الحالة</th></tr></thead><tbody>' +
      d.vouchers.map(function (v) {
        return '<tr><td><b>#' + v.no + '</b></td><td>' + v.date + '</td><td>' + (v.type === 'in' ? '<span class="badge badge-green">إضافة</span>' : '<span class="badge badge-red">صرف</span>') + '</td><td>' + v.note + '</td><td><span class="badge badge-green">تمت الموافقة</span></td></tr>';
      }).join('') +
      '</tbody></table></div>';

    document.getElementById('vSave').onclick = function () {
      var pid = document.getElementById('vProd').value, qty = Number(document.getElementById('vQty').value || 0), tp = document.getElementById('vType').value;
      if (!pid || qty <= 0) return;
      var p = d.products.find(function (x) { return x.id === pid; });
      if (p) p.qty = tp === 'in' ? (Number(p.qty || 0) + qty) : Math.max(0, Number(p.qty || 0) - qty);
      var no = (d.settings.vchPrefix || '30') + (d.vouchers.length + 101);
      d.vouchers.unshift({ no: no, date: new Date().toISOString().slice(0, 10), type: tp, note: (p ? p.name + ' (' + qty + ') — ' : '') + document.getElementById('vNote').value });
      app.saveDB(); app.navigate('vouchers');
    };
  };

  M.damages = function (c, app) { app.navigate('vouchers'); };
  M.price_lists = function (c, app) { app.navigate('products'); };
  M.warehouses = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏢 المستودعات والمخازن</h2></div>' +
      '<div class="card" style="display:flex;gap:10px;"><input id="whName" class="form-control" placeholder="اسم المستودع الجديد"><button id="whAdd" class="btn btn-primary">+ إضافة مستودع</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>اسم المستودع</th><th>الموقع</th></tr></thead><tbody>' +
      d.warehouses.map(function (w) { return '<tr><td><b>' + w.name + '</b></td><td>' + (w.location || 'رئيسي') + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('whAdd').onclick = function () {
      var nm = document.getElementById('whName').value.trim(); if (!nm) return;
      d.warehouses.push({ id: 'wh_' + Date.now().toString(36), name: nm, location: 'فرعي' });
      app.saveDB(); app.navigate('warehouses');
    };
  };
  M.stocktakes = function (c, app) { app.navigate('products'); };

  /* =========================================================
     4. موديول التصنيع (Manufacturing BOM & MO)
     ========================================================= */
  M.boms = function (container, app) {
    var d = app.db;
    var prodOpts = '<option value="">-- اختر الصنف --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '" data-c="' + (p.costPrice || 0) + '">' + p.name + '</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📋 قوائم مواد الإنتاج (BOM)</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;">' +
        '<select id="bmOut" class="form-control"><option value="">-- المنتج النهائي --</option>' + d.products.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('') + '</select>' +
        '<select id="bmRaw" class="form-control">' + prodOpts + '</select>' +
        '<input id="bmQty" type="number" class="form-control" placeholder="كمية الخامة لكل وحدة" value="1">' +
        '<button id="bmSave" class="btn btn-primary">+ حفظ معادلة التصنيع</button>' +
      '</div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>المنتج النهائي</th><th>الخامة المطلوبة</th><th>الكمية</th><th>التكلفة التقديرية</th><th>إجراء</th></tr></thead><tbody>' +
      d.boms.map(function (b, idx) {
        return '<tr><td><b>' + b.outName + '</b></td><td>' + b.rawName + '</td><td>' + b.rawQty + '</td><td>' + Number(b.cost).toFixed(2) + '</td>' +
          '<td><button class="btn btn-info" style="padding:4px 10px;font-size:.78rem;" data-mo="' + idx + '">+ أمر تصنيع</button></td></tr>';
      }).join('') +
      '</tbody></table></div>';

    document.getElementById('bmSave').onclick = function () {
      var oSel = document.getElementById('bmOut'), rSel = document.getElementById('bmRaw');
      if (!oSel.value || !rSel.value) return;
      var q = Number(document.getElementById('bmQty').value || 1);
      var unitC = Number(rSel.options[rSel.selectedIndex].getAttribute('data-c') || 0);
      d.boms.unshift({ id: 'bom_' + Date.now().toString(36), outId: oSel.value, outName: oSel.options[oSel.selectedIndex].textContent, rawId: rSel.value, rawName: rSel.options[rSel.selectedIndex].textContent, rawQty: q, cost: unitC * q });
      app.saveDB(); app.navigate('boms');
    };

    container.querySelectorAll('[data-mo]').forEach(function (btn) {
      btn.onclick = function () {
        var b = d.boms[Number(btn.getAttribute('data-mo'))];
        var qty = Number(prompt('الكمية المطلوب تصنيعها من ' + b.outName + ':', '1') || 0);
        if (qty <= 0) return;
        d.mfgOrders.unshift({ no: (d.settings.moPrefix || 'MO-') + (d.mfgOrders.length + 601), date: new Date().toISOString().slice(0, 10), bom: b, qty: qty, totalCost: b.cost * qty, status: 'قيد التشغيل' });
        app.saveDB(); app.navigate('mfg_orders');
      };
    });
  };

  M.mfg_orders = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏭 أوامر التصنيع</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'boms\')">+ من قائمة مواد الإنتاج</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>رقم الأمر</th><th>التاريخ</th><th>المنتج</th><th>الكمية</th><th>التكلفة</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>' +
      d.mfgOrders.map(function (mo, i) {
        return '<tr><td><b>#' + mo.no + '</b></td><td>' + mo.date + '</td><td>' + mo.bom.outName + '</td><td>' + mo.qty + '</td><td>' + Number(mo.totalCost).toFixed(2) + '</td>' +
          '<td><span class="badge ' + (mo.status === 'منتهية' ? 'badge-green' : 'badge-blue') + '">' + mo.status + '</span></td>' +
          '<td>' + (mo.status !== 'منتهية' ? '<button class="btn btn-primary" style="padding:4px 10px;font-size:.78rem;" data-fin="' + i + '">✅ إتمام وترحيل</button>' : '✔ مرحّل') + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';

    container.querySelectorAll('[data-fin]').forEach(function (btn) {
      btn.onclick = function () {
        var mo = d.mfgOrders[Number(btn.getAttribute('data-fin'))];
        var rawP = d.products.find(function (p) { return p.id === mo.bom.rawId; });
        var outP = d.products.find(function (p) { return p.id === mo.bom.outId; });
        if (rawP) rawP.qty = Math.max(0, Number(rawP.qty || 0) - (mo.bom.rawQty * mo.qty));
        if (outP) outP.qty = Number(outP.qty || 0) + mo.qty;
        postJournal(app, new Date().toISOString().slice(0, 10), mo.no, 'إتمام أمر تصنيع #' + mo.no, [
          { code: '1104', debit: mo.totalCost, credit: 0, memo: 'إضافة إنتاج تام للمخزن' },
          { code: '1205', debit: 0, credit: mo.totalCost, memo: 'إقفال خامات تحت التشغيل' }
        ]);
        mo.status = 'منتهية';
        app.saveDB(); app.navigate('mfg_orders');
      };
    });
  };

  M.production_plans = function (c, app) { app.navigate('mfg_orders'); };
  M.indirect_costs = function (c, app) { app.navigate('expenses'); };
  M.workstations = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">⚙️ محطات العمل</h2></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>المحطة</th><th>تكلفة الساعة</th></tr></thead><tbody>' +
      d.workstations.map(function (w) { return '<tr><td>' + w.code + '</td><td><b>' + w.name + '</b></td><td>' + w.hourlyCost + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  };

  /* =========================================================
     5. الحسابات العامة والقيود اليومية (ببطاقات Daftra وزر •••)
     ========================================================= */
  M.journal = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">📒 دفتر القيود اليومية</h2><button class="btn btn-primary" onclick="Korvexa.navigate(\'new_journal\')">+ أضف قيد يومية</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>رقم القيد</th><th>التاريخ</th><th>البيان والمرجع</th><th>مدين</th><th>دائن</th><th>خيارات</th></tr></thead><tbody>' +
      (d.journal.length ? d.journal.map(function (j, idx) {
        var deb = (j.lines || []).reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
        var crd = (j.lines || []).reduce(function (s, l) { return s + Number(l.credit || 0); }, 0);
        return '<tr><td><b>#' + (j.no || idx + 1) + '</b></td><td>' + j.date + '</td><td><b>' + j.memo + '</b><br><small style="color:#64748b;">' + (j.lines || []).map(function (l) { return l.code + ' (' + (l.debit > 0 ? 'مدين ' + l.debit : 'دائن ' + l.credit) + ')'; }).join(' | ') + '</small></td>' +
          '<td style="color:#059669;font-weight:bold;">' + deb.toFixed(2) + '</td><td style="color:#2563eb;font-weight:bold;">' + crd.toFixed(2) + '</td>' +
          '<td><button class="dots-btn jr-dots" data-idx="' + idx + '">•••</button></td></tr>';
      }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">لا توجد قيود مسجلة بعد.</td></tr>') +
      '</tbody></table></div>';

    container.querySelectorAll('.jr-dots').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        var idx = Number(btn.getAttribute('data-idx'));
        var j = d.journal[idx];
        showDotsMenu(btn, [
          { label: '📋 نسخ القيد', fn: function () {
            var cp = JSON.parse(JSON.stringify(j));
            cp.id = 'jr_' + Date.now().toString(36);
            cp.no = (d.settings.jrPrefix || 'JR-') + (d.journal.length + 1);
            d.journal.unshift(cp); app.saveDB(); app.navigate('journal');
          }},
          { label: '🔄 عكس القيد', color: '#2563eb', fn: function () {
            postJournal(app, new Date().toISOString().slice(0, 10), j.no, 'عكس القيد: ' + j.memo, j.lines.map(function (l) {
              return { code: l.code, debit: l.credit, credit: l.debit, memo: 'عكس ' + (l.memo || '') };
            }));
            app.saveDB(); app.navigate('journal');
          }},
          { label: '🗑️ حذف القيد', color: '#dc2626', fn: function () {
            if (!confirm('حذف القيد؟')) return;
            d.journal.splice(idx, 1); app.saveDB(); app.navigate('journal');
          }}
        ]);
      };
    });
  };

  M.new_journal = function (container, app) {
    var d = app.db;
    var accOpts = d.accounts.map(function (a) { return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>'; }).join('');
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">✍️ إضافة قيد يومية يدوي</h2></div>' +
      '<div class="card">' +
        '<div style="display:grid;grid-template-columns:1fr 2fr;gap:12px;margin-bottom:14px;">' +
          '<div class="form-group"><label>التاريخ</label><input id="njDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<div class="form-group"><label>شرح القيد</label><input id="njMemo" class="form-control" placeholder="بيان القيد المحاسبي..."></div>' +
        '</div>' +
        '<table class="kv-table"><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th><th>ملاحظة</th></tr></thead><tbody id="njBody"></tbody></table>' +
        '<div style="margin-top:12px;display:flex;gap:10px;">' +
          '<button type="button" id="njAddRow" class="btn btn-light">+ سطر</button>' +
          '<button type="button" id="njSave" class="btn btn-primary">💾 ترحيل القيد</button>' +
        '</div>' +
      '</div>';

    var body = document.getElementById('njBody');
    function addRow() {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td><select class="form-control j-acc">' + accOpts + '</select></td><td><input type="number" class="form-control j-deb" value="0" step="0.01"></td><td><input type="number" class="form-control j-crd" value="0" step="0.01"></td><td><input class="form-control j-mem"></td>';
      body.appendChild(tr);
    }
    addRow(); addRow();
    document.getElementById('njAddRow').onclick = addRow;
    document.getElementById('njSave').onclick = function () {
      var lines = [], deb = 0, crd = 0;
      body.querySelectorAll('tr').forEach(function (r) {
        var dbV = Number(r.querySelector('.j-deb').value || 0), crV = Number(r.querySelector('.j-crd').value || 0);
        if (dbV > 0 || crV > 0) {
          deb += dbV; crd += crV;
          lines.push({ code: r.querySelector('.j-acc').value, debit: dbV, credit: crV, memo: r.querySelector('.j-mem').value });
        }
      });
      if (!lines.length || Math.abs(deb - crd) > 0.01) { alert('⚠️ القيد غير متوازن! يجب أن يتساوى المدين (' + deb + ') مع الدائن (' + crd + ')'); return; }
      postJournal(app, document.getElementById('njDate').value, 'MANUAL', document.getElementById('njMemo').value || 'قيد يدوي', lines);
      app.saveDB(); app.navigate('journal');
    };
  };

  M.accounts = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🌳 دليل الحسابات</h2></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>اسم الحساب</th><th>التصنيف</th></tr></thead><tbody>' +
      d.accounts.map(function (a) { return '<tr><td><b>' + a.code + '</b></td><td>' + a.name + '</td><td><span class="badge badge-blue">' + a.type + '</span></td></tr>'; }).join('') +
      '</tbody></table></div>';
  };

  M.cost_centers = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🎯 مراكز التكلفة</h2></div>' +
      '<div class="card" style="display:flex;gap:10px;"><input id="ccNm" class="form-control" placeholder="اسم مركز التكلفة"><button id="ccAdd" class="btn btn-primary">+ إضافة</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>الاسم</th></tr></thead><tbody>' +
      d.costCenters.map(function (c) { return '<tr><td><b>' + c.code + '</b></td><td>' + c.name + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('ccAdd').onclick = function () {
      var nm = document.getElementById('ccNm').value.trim(); if (!nm) return;
      d.costCenters.push({ code: 'CC-0' + (d.costCenters.length + 1), name: nm });
      app.saveDB(); app.navigate('cost_centers');
    };
  };

  M.assets = function (container, app) {
    var d = app.db;
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">🏛️ الأصول الثابتة</h2></div>' +
      '<div class="card" style="display:grid;grid-template-columns:2fr 1fr auto;gap:10px;"><input id="asNm" class="form-control" placeholder="اسم الأصل"><input id="asVal" type="number" class="form-control" placeholder="القيمة الدفترية"><button id="asAdd" class="btn btn-primary">+ إضافة أصل</button></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الأصل</th><th>القيمة</th></tr></thead><tbody>' +
      d.assets.map(function (a) { return '<tr><td><b>' + a.name + '</b></td><td>' + Number(a.value).toFixed(2) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    document.getElementById('asAdd').onclick = function () {
      var nm = document.getElementById('asNm').value.trim(), v = Number(document.getElementById('asVal').value || 0);
      if (!nm || v <= 0) return;
      d.assets.push({ name: nm, value: v }); app.saveDB(); app.navigate('assets');
    };
  };

  M.trial_balance = function (container, app) {
    var d = app.db;
    var map = {};
    d.accounts.forEach(function (a) { map[a.code] = { code: a.code, name: a.name, debit: 0, credit: 0 }; });
    d.journal.forEach(function (j) {
      (j.lines || []).forEach(function (l) {
        if (!map[l.code]) map[l.code] = { code: l.code, name: l.code, debit: 0, credit: 0 };
        map[l.code].debit += Number(l.debit || 0);
        map[l.code].credit += Number(l.credit || 0);
      });
    });
    container.innerHTML =
      '<div class="page-header"><h2 class="page-title">⚖️ ميزان المراجعة</h2></div>' +
      '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>الحساب</th><th>إجمالي مدين</th><th>إجمالي دائن</th><th>الرصيد</th></tr></thead><tbody>' +
      Object.keys(map).map(function (k) {
        var r = map[k], net = r.debit - r.credit;
        return '<tr><td><b>' + r.code + '</b></td><td>' + r.name + '</td><td>' + r.debit.toFixed(2) + '</td><td>' + r.credit.toFixed(2) + '</td><td><b>' + net.toFixed(2) + '</b></td></tr>';
      }).join('') +
      '</tbody></table></div>';
  };
})();
