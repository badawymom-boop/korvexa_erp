/* korvexa-documents-actions-pro.js v2.0 — إدارة الفواتير الاحترافية (البحث المتقدم الشامل + تبويبات الحالة + قائمة الخيارات الـ 8) */
(function () {
  'use strict';

  function getFull8ActionsMenuHtml(docType, docIdOrNo, idx) {
    return '<div style="position:relative;display:inline-block;">' +
      '<button type="button" class="btn btn-light kv-doc8-toggle" data-idx="' + idx + '" style="padding:4px 11px;font-weight:900;">•••</button>' +
      '<div class="kv-doc8-menu" id="kvDoc8Menu_' + idx + '" style="display:none;position:absolute;left:0;top:110%;min-width:195px;background:#fff;border:1px solid #cbd5e1;border-radius:12px;box-shadow:0 16px 36px rgba(15,23,42,0.22);z-index:9999;overflow:hidden;text-align:right;">' +
        '<div class="kv-d8-item" data-act="view" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">👁️ عرض التفاصيل</div>' +
        '<div class="kv-d8-item" data-act="edit" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;color:#1D4ED8;">✏️ تعديل</div>' +
        '<div class="kv-d8-item" data-act="pdf" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">📄 تصدير PDF</div>' +
        '<div class="kv-d8-item" data-act="print" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">🖨️ طباعة</div>' +
        '<div class="kv-d8-item" data-act="send" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;color:#059669;">💬 إرسال إلى العميل</div>' +
        '<div class="kv-d8-item" data-act="pay" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;color:#0284C7;">💰 إضافة عملية دفع</div>' +
        '<div class="kv-d8-item" data-act="clone" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">📋 نسخ المستند</div>' +
        '<div class="kv-d8-item" data-act="delete" data-type="' + docType + '" data-id="' + docIdOrNo + '" style="padding:8px 14px;font-size:.82rem;font-weight:700;cursor:pointer;color:#DC2626;">🗑️ حذف</div>' +
      '</div>' +
    '</div>';
  }

  function executeDocument8Action(act, docType, docIdOrNo, appRef) {
    var d = appRef.db;
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    if (docType === 'invoice') {
      var inv = (d.invoices || []).find(function (i) { return String(i.no) === String(docIdOrNo); });
      if (!inv) return;

      if (act === 'view') {
        if (window.Korvexa360) window.Korvexa360.openInvoice(inv.no);
      } else if (act === 'edit') {
        openInvoiceQuickEditModal(inv, appRef);
      } else if (act === 'pdf' || act === 'print') {
        var rowsHtml = (inv.items || []).map(function (it) {
          return '<tr><td>' + it.name + '</td><td>' + it.qty + '</td><td>' + Number(it.price).toFixed(2) + '</td><td>' + Number(it.total).toFixed(2) + '</td></tr>';
        }).join('');
        var docHtml =
          '<div style="margin-bottom:12px;"><b>العميل:</b> ' + inv.customerName + ' | <b>التاريخ:</b> ' + inv.date + '</div>' +
          '<table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
          '<div style="margin-top:14px;text-align:left;font-size:15px;"><b>الإجمالي: ' + Number(inv.total).toFixed(2) + ' ' + cur + '</b> | المدفوع: ' + Number(inv.paid || 0).toFixed(2) + '</div>';
        if (window.KorvexaPrint && typeof window.KorvexaPrint.printHTML === 'function') {
          window.KorvexaPrint.printHTML('فاتورة مبيعات #' + inv.no, docHtml);
        }
      } else if (act === 'send') {
        var cust = (d.customers || []).find(function (c) { return c.name === inv.customerName || c.id === inv.customerId; });
        var phone = (cust && cust.phone) ? cust.phone.replace(/\D/g, '') : '';
        var msg = encodeURIComponent('مرحباً ' + inv.customerName + '، مرفق تفاصيل فاتورة رقم #' + inv.no + ' بتاريخ ' + inv.date + ' بإجمالي: ' + Number(inv.total).toFixed(2) + ' ' + cur);
        window.open('https://wa.me' + phone + '?text=' + msg, '_blank');
      } else if (act === 'pay') {
        var rem = Math.max(0, Number(inv.total || 0) - Number(inv.paid || 0));
        if (rem <= 0) { alert('هذه الفاتورة مسددة بالكامل بالفعل!'); return; }
        var payVal = Number(prompt('المتبقي على الفاتورة: ' + rem.toFixed(2) + ' ' + cur + '\nأدخل مبلغ الدفعة المحصّلة الآن:', String(rem)) || 0);
        if (payVal <= 0) return;
        inv.paid = Number((Number(inv.paid || 0) + payVal).toFixed(2));
        if (cust) cust.balance = Math.max(0, Number(cust.balance || 0) - payVal);
        appRef.saveDB();
        appRef.toast('✅ تم تسجيل دفعة بقيمة ' + payVal.toFixed(2) + ' ' + cur + ' على الفاتورة #' + inv.no);
        appRef.navigate('invoices');
      } else if (act === 'clone') {
        var newNo = 'INV-' + (d.invoices.length + 101);
        var copyInv = JSON.parse(JSON.stringify(inv));
        copyInv.no = newNo;
        copyInv.date = new Date().toISOString().slice(0, 10);
        copyInv.paid = 0;
        d.invoices.unshift(copyInv);
        appRef.saveDB();
        appRef.toast('📋 تم نسخ الفاتورة برقم جديد #' + newNo);
        appRef.navigate('invoices');
      } else if (act === 'delete') {
        if (!confirm('هل أنت متأكد من حذف الفاتورة #' + inv.no + '؟')) return;
        d.invoices = d.invoices.filter(function (i) { return String(i.no) !== String(inv.no); });
        appRef.saveDB();
        appRef.toast('🗑️ تم حذف الفاتورة #' + inv.no);
        appRef.navigate('invoices');
      }
    }
  }

  function openInvoiceQuickEditModal(inv, appRef) {
    var oldM = document.getElementById('kvInvQuickEditModal');
    if (oldM) oldM.remove();

    var m = document.createElement('div');
    m.id = 'kvInvQuickEditModal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(11,17,32,0.85);z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;';
    m.innerHTML =
      '<div style="background:#fff;max-width:650px;width:100%;border-radius:16px;padding:22px;box-shadow:0 25px 50px rgba(0,0,0,0.4);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:14px;">' +
          '<h3 style="margin:0;">✏️ تعديل الفاتورة #' + inv.no + '</h3>' +
          '<button type="button" onclick="document.getElementById(\'kvInvQuickEditModal\').remove()" class="btn btn-light">✖</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:10px;margin-bottom:14px;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">اسم العميل</label><input id="qeInvCust" class="form-control" value="' + inv.customerName + '"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">تاريخ الفاتورة</label><input id="qeInvDate" type="date" class="form-control" value="' + inv.date + '"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">المبلغ المدفوع</label><input id="qeInvPaid" type="number" class="form-control" value="' + (inv.paid || 0) + '" step="0.01"></div>' +
        '</div>' +
        '<div style="text-align:left;">' +
          '<button type="button" id="qeInvSaveBtn" class="btn btn-primary">💾 حفظ التعديلات</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(m);
    document.getElementById('qeInvSaveBtn').onclick = function () {
      inv.customerName = document.getElementById('qeInvCust').value.trim() || inv.customerName;
      inv.date = document.getElementById('qeInvDate').value || inv.date;
      inv.paid = Number(document.getElementById('qeInvPaid').value || 0);
      appRef.saveDB();
      m.remove();
      appRef.toast('✅ تم تعديل الفاتورة #' + inv.no + ' بنجاح');
      appRef.navigate('invoices');
    };
  }

  // شاشة إدارة الفواتير المطابقة لتصميم البحث المتقدم الكامل في دفترة
  function renderInvoicesProScreen(container, appRef) {
    var d = appRef.db;
    d.invoices = d.invoices || [];
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var activeStatusTab = 'ALL';

    var custOpts = '<option value="ALL">أي عميل</option>' +
      (d.customers || []).map(function (c) {
        return '<option value="' + c.name + '">' + c.name + ' (#' + (c.code || 'C') + ')</option>';
      }).join('');

    var prodOpts = '<option value="ALL">أي بند / منتج</option>' +
      (d.products || []).map(function (p) {
        return '<option value="' + p.name + '">' + p.name + '</option>';
      }).join('');

    container.innerHTML =
      /* 1. شريط الترويسة */
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">🧾 إدارة الفواتير</h2><div style="font-size:.8rem;color:#64748b;">البحث المتقدم في فواتير المبيعات ونقاط البيع وحالات الدفع والتسليم</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_invoice\')">+ إضافة فاتورة</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'pos\')">🛒 نقطة البيع POS</button>' +
        '</div>' +
      '</div>' +

      /* 2. بطاقة البحث والبحث المتقدم القابلة للطي (مطابقة لصورة دفترة الثانية بالكامل) */
      '<div class="card" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<b style="font-size:.88rem;color:#0F172A;">🔍 بحث وتصفية الفواتير</b>' +
          '<button type="button" id="btnToggleAdvInvSearch" class="btn btn-light" style="font-size:.78rem;padding:4px 12px;">⚙️ بحث متقدم ▾</button>' +
        '</div>' +

        /* الصف الأول: الفلاتر الأساسية */
        '<div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr;gap:10px;margin-bottom:10px;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">العميل</label><select id="invAdvCust" class="form-control">' + custOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">رقم الفاتورة</label><input id="invAdvNo" class="form-control" placeholder="INV-..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">حالة الدفع</label><select id="invAdvPaySt" class="form-control"><option value="ALL">الكل</option><option value="PAID">مدفوعة بالكامل</option><option value="PARTIAL">مدفوعة جزئياً</option><option value="UNPAID">غير مدفوعة</option></select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">تحتوي على البند / الصنف</label><select id="invAdvProd" class="form-control">' + prodOpts + '</select></div>' +
        '</div>' +

        /* القسم المتقدم القابل للطي */
        '<div id="invAdvExtraFields" style="display:none;border-top:1px dashed #CBD5E1;padding-top:12px;margin-bottom:10px;">' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">الإجمالي أكبر من</label><input id="invAdvMinTot" type="number" class="form-control" placeholder="0.00"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الإجمالي أقل من</label><input id="invAdvMaxTot" type="number" class="form-control" placeholder="∞"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">من تاريخ</label><input id="invAdvFromDate" type="date" class="form-control"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">إلى تاريخ</label><input id="invAdvToDate" type="date" class="form-control"></div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">المصدر</label><select id="invAdvSource" class="form-control"><option value="ALL">الكل</option><option value="POS">نقطة البيع POS</option><option value="INV">فاتورة مبيعات</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">حالة التسليم المخزني</label><select id="invAdvDelivery" class="form-control"><option value="ALL">الكل</option><option value="DELIVERED">تم التسليم</option><option value="PENDING">تحت التسليم</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">مسؤول المبيعات</label><input id="invAdvRep" class="form-control" placeholder="المدير العام"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">حقل مخصص / ملاحظات</label><input id="invAdvNotes" class="form-control" placeholder="بحث في الملاحظات..."></div>' +
          '</div>' +
        '</div>' +

        /* أزرار البحث وإلغاء الفلتر */
        '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
          '<button type="button" id="invAdvResetBtn" class="btn btn-light">إلغاء الفلتر</button>' +
          '<button type="button" id="invAdvRunBtn" class="btn btn-primary">🔍 بحث</button>' +
        '</div>' +
      '</div>' +

      /* 3. شريط تبويبات النتائج */
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<button type="button" class="btn btn-primary inv-st-tab" data-st="ALL">الكل (' + d.invoices.length + ')</button>' +
        '<button type="button" class="btn btn-light inv-st-tab" data-st="PAID">مدفوعة</button>' +
        '<button type="button" class="btn btn-light inv-st-tab" data-st="PARTIAL">مدفوعة جزئياً</button>' +
        '<button type="button" class="btn btn-light inv-st-tab" data-st="UNPAID">غير مدفوعة</button>' +
        '<button type="button" class="btn btn-light inv-st-tab" data-st="OVERPAID">مدفوع بالزيادة</button>' +
      '</div>' +

      '<div id="invProListWrap"></div>';

    document.getElementById('btnToggleAdvInvSearch').onclick = function () {
      var box = document.getElementById('invAdvExtraFields');
      box.style.display = (box.style.display === 'none') ? 'block' : 'none';
    };

    function renderInvCards() {
      var fCust = document.getElementById('invAdvCust').value;
      var fNo = (document.getElementById('invAdvNo').value || '').trim().toLowerCase();
      var fPaySt = document.getElementById('invAdvPaySt').value;
      var fProd = document.getElementById('invAdvProd').value;
      var fMin = document.getElementById('invAdvMinTot').value !== '' ? Number(document.getElementById('invAdvMinTot').value) : null;
      var fMax = document.getElementById('invAdvMaxTot').value !== '' ? Number(document.getElementById('invAdvMaxTot').value) : null;
      var fFrom = document.getElementById('invAdvFromDate').value;
      var fTo = document.getElementById('invAdvToDate').value;
      var fSrc = document.getElementById('invAdvSource').value;

      var list = d.invoices.filter(function (iv) {
        var tot = Number(iv.total || 0);
        var paid = Number(iv.paid || 0);
        var rem = tot - paid;

        var stFilter = (activeStatusTab !== 'ALL') ? activeStatusTab : fPaySt;
        if (stFilter === 'PAID' && rem > 0.01) return false;
        if (stFilter === 'PARTIAL' && (paid <= 0 || rem <= 0.01)) return false;
        if (stFilter === 'UNPAID' && paid > 0.01) return false;
        if (stFilter === 'OVERPAID' && rem >= -0.01) return false;

        if (fCust !== 'ALL' && iv.customerName !== fCust) return false;
        if (fNo && String(iv.no || '').toLowerCase().indexOf(fNo) === -1) return false;
        if (fProd !== 'ALL' && !(iv.items || []).some(function (it) { return it.name === fProd; })) return false;
        if (fMin !== null && tot < fMin) return false;
        if (fMax !== null && tot > fMax) return false;
        if (fFrom && iv.date < fFrom) return false;
        if (fTo && iv.date > fTo) return false;
        if (fSrc === 'POS' && String(iv.no || '').indexOf('POS') === -1) return false;
        if (fSrc === 'INV' && String(iv.no || '').indexOf('POS') !== -1) return false;

        return true;
      });

      var wrap = document.getElementById('invProListWrap');
      if (!list.length) {
        wrap.innerHTML = '<div class="card" style="text-align:center;padding:28px;color:#64748b;">لا توجد فواتير مطابقة لمعايير البحث الحالية.</div>';
        return;
      }

      wrap.innerHTML = list.map(function (iv, idx) {
        var tot = Number(iv.total || 0);
        var paid = Number(iv.paid || 0);
        var rem = Math.max(0, tot - paid);
        var stBadge = rem <= 0.01
          ? '<span class="badge badge-green">● مدفوعة</span>'
          : (paid > 0 ? '<span class="badge badge-amber">● مدفوعة جزئياً</span>' : '<span class="badge badge-red">● غير مدفوعة</span>');

        return '<div class="card" style="margin:0 0 10px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:14px;">' +
          '<div style="min-width:240px;">' +
            '<div style="font-weight:900;font-size:.96rem;color:#0f172a;cursor:pointer;" onclick="Korvexa360.openCustomer(\'' + iv.customerName + '\')">' + iv.customerName + '</div>' +
            '<div style="font-size:.78rem;color:#64748b;font-weight:700;">' + iv.date + ' • <a href="javascript:void(0)" onclick="Korvexa360.openInvoice(\'' + iv.no + '\')" style="color:#1D4ED8;font-weight:800;">#' + iv.no + '</a></div>' +
          '</div>' +

          '<div style="font-size:.8rem;color:#475569;">' +
            '<span>أُنشئت بواسطة: <b>المدير العام</b></span>' +
          '</div>' +

          '<div style="display:flex;align-items:center;gap:16px;">' +
            '<div style="text-align:left;">' +
              '<div style="font-size:1.08rem;font-weight:900;color:#0f172a;">' + tot.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small>' + cur + '</small></div>' +
              stBadge +
            '</div>' +
            getFull8ActionsMenuHtml('invoice', iv.no, idx) +
          '</div>' +
        '</div>';
      }).join('');

      bindDoc8MenuEvents(wrap, appRef);
    }

    container.querySelectorAll('.inv-st-tab').forEach(function (tb) {
      tb.onclick = function () {
        container.querySelectorAll('.inv-st-tab').forEach(function (b) { b.className = 'btn btn-light inv-st-tab'; });
        tb.className = 'btn btn-primary inv-st-tab';
        activeStatusTab = tb.getAttribute('data-st');
        renderInvCards();
      };
    });

    document.getElementById('invAdvRunBtn').onclick = renderInvCards;
    document.getElementById('invAdvResetBtn').onclick = function () {
      ['invAdvCust', 'invAdvPaySt', 'invAdvProd', 'invAdvSource', 'invAdvDelivery'].forEach(function (id) { document.getElementById(id).value = 'ALL'; });
      ['invAdvNo', 'invAdvMinTot', 'invAdvMaxTot', 'invAdvFromDate', 'invAdvToDate', 'invAdvRep', 'invAdvNotes'].forEach(function (id) { document.getElementById(id).value = ''; });
      activeStatusTab = 'ALL';
      renderInvCards();
    };

    renderInvCards();
  }

  function bindDoc8MenuEvents(rootEl, appRef) {
    rootEl.querySelectorAll('.kv-doc8-toggle').forEach(function (btn) {
      btn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        var m = document.getElementById('kvDoc8Menu_' + btn.getAttribute('data-idx'));
        var wasOpen = (m.style.display === 'block');
        rootEl.querySelectorAll('.kv-doc8-menu').forEach(function (x) { x.style.display = 'none'; });
        m.style.display = wasOpen ? 'none' : 'block';
      };
    });

    rootEl.querySelectorAll('.kv-d8-item').forEach(function (it) {
      it.onmouseover = function () { it.style.background = '#F8FAFC'; };
      it.onmouseout = function () { it.style.background = '#FFFFFF'; };
      it.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        rootEl.querySelectorAll('.kv-doc8-menu').forEach(function (x) { x.style.display = 'none'; });
        executeDocument8Action(it.getAttribute('data-act'), it.getAttribute('data-type'), it.getAttribute('data-id'), appRef);
      };
    });

    document.addEventListener('click', function () {
      rootEl.querySelectorAll('.kv-doc8-menu').forEach(function (x) { x.style.display = 'none'; });
    });
  }

  function initDocumentsActionsPro() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initDocumentsActionsPro, 200); return; }

    app.modules.invoices = renderInvoicesProScreen;
    if (app.db && localStorage.getItem('kv_last_route') === 'invoices') {
      app.navigate('invoices');
    }
  }

  initDocumentsActionsPro();
})();
