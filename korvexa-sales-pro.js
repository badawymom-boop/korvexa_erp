/* korvexa-sales-pro.js v1.0 — منظومة الفواتير والأذون الاحترافية (تصميم Daftra المتكامل + هوية Korvexa + الوحدات المتعددة + WAC/FIFO + طرق الدفع) */
(function () {
  'use strict';

  function postSalesJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no, date: date || new Date().toISOString().slice(0, 10), ref: ref || '', memo: memo || '', lines: lines || []
    });
  }

  function initSalesProModule() {
    var app = window.Korvexa;
    if (!app || app._salesProV1Done) return;
    app._salesProV1Done = true;

    // 1. شاشة إنشاء فاتورة مبيعات احترافية (new_invoice)
    app.modules.new_invoice = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var defaultTax = Number((d.settings && d.settings.taxRate) || 0);
      var today = new Date().toISOString().slice(0, 10);
      var nextInvNo = (d.settings.invPrefix || 'INV-') + String(d.settings.invNext || (d.invoices.length + 101));

      var custOpts = '<option value="">-- اختر العميل (أو عميل نقدي مباشر) --</option>' +
        (d.customers || []).map(function (c) {
          return '<option value="' + c.id + '" data-bal="' + (c.balance || 0) + '" data-pl="' + (c.priceListId || '') + '">' + (c.code ? (c.code + ' — ') : '') + c.name + '</option>';
        }).join('');

      var prodOpts = '<option value="">-- اختر الصنف / الخدمة --</option>' +
        (d.products || []).map(function (p) {
          return '<option value="' + p.id + '">' + p.name + ' (' + (p.code || '') + ' — متاح: ' + p.qty + ')</option>';
        }).join('');

      var pmOpts = (d.paymentMethods || [{ id: 'pm_cash', name: 'نقدي (كاش)', treasuryId: 'tr_cash_main' }]).map(function (pm) {
        return '<option value="' + pm.id + '" data-tr="' + (pm.treasuryId || 'tr_cash_main') + '">' + pm.name + '</option>';
      }).join('');

      var whOpts = (d.warehouses || [{ name: 'المخزن الرئيسي' }]).map(function (w) {
        return '<option value="' + w.name + '">' + w.name + '</option>';
      }).join('');

      container.innerHTML =
        /* 1. شريط الإجراءات العلوي الاحترافي */
        '<div class="page-header" style="background:#fff;padding:12px 18px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<div class="btn-group" style="display:inline-flex;">' +
              '<button type="button" id="btnInvSaveAndPrint" class="btn btn-primary" style="border-radius:0 8px 8px 0;">💾 حفظ وطباعة</button>' +
              '<button type="button" id="btnInvSaveOnly" class="btn btn-primary" style="border-radius:8px 0 0 8px;border-right:1px solid rgba(255,255,255,0.25);background:#047857;">حفظ دون طباعة</button>' +
            '</div>' +
            '<button type="button" id="btnInvSaveDraft" class="btn btn-light">📝 حفظ كمسودة</button>' +
            '<button type="button" id="btnInvPreview" class="btn btn-info">👁️ معاينة</button>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<span style="font-weight:900;font-size:1.05rem;color:#0f172a;">🧾 فاتورة مبيعات جديدة</span>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'invoices\')">← سجل الفواتير</button>' +
          '</div>' +
        '</div>' +

        /* نافذة إضافة عميل سريع داخل الفاتورة */
        '<div id="quickCustBox" class="card" style="display:none;border:2px solid #0284c7;background:#f0f9ff;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<b style="color:#0369a1;">➕ إضافة عميل جديد سريع</b>' +
            '<button type="button" class="btn btn-light" style="padding:2px 8px;" onclick="document.getElementById(\'quickCustBox\').style.display=\'none\'">✖</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:8px;">' +
            '<input id="qcName" class="form-control" placeholder="اسم العميل *">' +
            '<input id="qcPhone" class="form-control" placeholder="رقم الهاتف">' +
            '<input id="qcCat" class="form-control" value="عام" placeholder="التصنيف">' +
            '<button type="button" id="qcSaveBtn" class="btn btn-primary">حفظ واختيار</button>' +
          '</div>' +
        '</div>' +

        /* 2. بطاقتا رأس الفاتورة (العميل يمين + بيانات المستند يسار) */
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          /* الجانب الأيمن: العميل والأرصدة */
          '<div class="card" style="margin:0;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '<label style="font-weight:800;font-size:.86rem;color:#0f172a;">👤 العميل *</label>' +
              '<button type="button" id="btnOpenQuickCust" class="btn btn-info" style="padding:3px 10px;font-size:.76rem;">+ جديد</button>' +
            '</div>' +
            '<select id="invCustSel" class="form-control" style="margin-bottom:12px;">' + custOpts + '</select>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#f8fafc;padding:10px;border-radius:8px;border:1px solid #e2e8f0;">' +
              '<div><span style="font-size:.75rem;color:#64748b;display:block;">الرصيد السابق للعميل</span><b id="invPrevBal" style="font-size:.95rem;color:#0f172a;">0.00 ' + cur + '</b></div>' +
              '<div><span style="font-size:.75rem;color:#64748b;display:block;">الرصيد الحالي بعد الفاتورة</span><b id="invAfterBal" style="font-size:.95rem;color:#dc2626;">0.00 ' + cur + '</b></div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">المخزن المنصرف منه</label><select id="invWhSel" class="form-control">' + whOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">قائمة الأسعار المطبقة</label><input id="invPriceListLabel" class="form-control" value="السعر الافتراضي" readonly style="background:#f8fafc;"></div>' +
            '</div>' +
          '</div>' +

          /* الجانب الأيسر: رقم الفاتورة والتواريخ وشروط الدفع */
          '<div class="card" style="margin:0;">' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.76rem;font-weight:700;">رقم الفاتورة *</label><input id="invNoInp" class="form-control" value="' + nextInvNo + '" style="font-weight:800;"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">تاريخ الفاتورة *</label><input id="invDateInp" type="date" class="form-control" value="' + today + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">تاريخ الاستحقاق</label><input id="invDueDateInp" type="date" class="form-control" value="' + today + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">شروط الدفع (أيام)</label><input id="invPayTerms" type="number" class="form-control" value="0" min="0"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">مصدر الطلب</label><select id="invSource" class="form-control"><option value="مباشر">بيع مباشر</option><option value="عرض سعر">تحويل من عرض سعر</option><option value="أمر بيع">أمر بيع عميل</option><option value="هاتف / أونلاين">هاتف / أونلاين</option></select></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">قالب الطباعة</label><select id="invTemplate" class="form-control"><option value="A4">التصميم الافتراضي (A4)</option><option value="80mm">إيصال حراري (80mm)</option></select></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 3. جدول البنود الاحترافي متعدد الأعمدة */
        '<div class="card" style="padding:14px;">' +
          '<div style="overflow-x:auto;">' +
            '<table class="kv-table" style="min-width:850px;">' +
              '<thead><tr>' +
                '<th style="width:24%;">البند (الصنف)</th>' +
                '<th style="width:14%;">الوحدة</th>' +
                '<th style="width:16%;">الوصف</th>' +
                '<th style="width:9%;">الكمية</th>' +
                '<th style="width:11%;">سعر الوحدة</th>' +
                '<th style="width:8%;">الخصم</th>' +
                '<th style="width:7%;">الضريبة %</th>' +
                '<th style="width:11%;">المجموع</th>' +
                '<th style="width:4%;"></th>' +
              '</tr></thead>' +
              '<tbody id="invItemsTbody"></tbody>' +
            '</table>' +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:14px;flex-wrap:wrap;gap:16px;">' +
            '<div>' +
              '<button type="button" id="btnAddInvRow" class="btn btn-info">+ إضافة بند</button>' +
              '<div id="invProfitHint" style="margin-top:10px;font-size:.8rem;color:#059669;font-weight:700;"></div>' +
            '</div>' +

            /* ملخص الإجماليات والدفع */
            '<div style="min-width:340px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;">' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.86rem;"><span>المجموع الفرعي:</span><b id="invSubTot">0.00 ' + cur + '</b></div>' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.86rem;"><span>إجمالي الخصومات:</span><b id="invDiscTot" style="color:#d97706;">0.00 ' + cur + '</b></div>' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:.86rem;"><span>ضريبة القيمة المضافة:</span><b id="invTaxTot" style="color:#0284c7;">0.00 ' + cur + '</b></div>' +
              '<div style="display:flex;justify-content:space-between;padding-top:8px;border-top:2px solid #cbd5e1;font-size:1.1rem;font-weight:900;color:#0f172a;margin-bottom:12px;"><span>الإجمالي النهائي:</span><span id="invGrandTot" style="color:#059669;">0.00 ' + cur + '</span></div>' +

              '<div style="border-top:1px dashed #cbd5e1;padding-top:10px;">' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                  '<div><label style="font-size:.74rem;font-weight:700;">طريقة الدفع</label><select id="invPayMethod" class="form-control">' + pmOpts + '</select></div>' +
                  '<div><label style="font-size:.74rem;font-weight:700;">المبلغ المدفوع الآن</label><input id="invPaidInp" type="number" class="form-control" value="0" step="0.01"></div>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;font-size:.84rem;font-weight:800;"><span>المتبقي الآجل:</span><span id="invRemDue" style="color:#dc2626;">0.00 ' + cur + '</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 4. ملاحظات وشروط الفاتورة */
        '<div class="card">' +
          '<label style="font-size:.78rem;font-weight:700;">ملاحظات / شروط التوريد والضمان (تظهر في الطباعة)</label>' +
          '<textarea id="invNotesInp" class="form-control" rows="2" placeholder="أدخل أي ملاحظات إضافية للفاتورة..."></textarea>' +
        '</div>';
      var custSel = document.getElementById('invCustSel');
      var paidInp = document.getElementById('invPaidInp');
      var paidManuallyEdited = false;
      var currentDiscountPct = 0;

      // إضافة عميل سريع دون مغادرة الفاتورة
      document.getElementById('btnOpenQuickCust').onclick = function () {
        var box = document.getElementById('quickCustBox');
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
      };

      document.getElementById('qcSaveBtn').onclick = function () {
        var nm = document.getElementById('qcName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم العميل'); return; }
        var newId = 'c_' + Date.now().toString(36);
        var newCode = 'C-' + (d.customers.length + 101);
        d.customers.push({
          id: newId, code: newCode, name: nm,
          phone: document.getElementById('qcPhone').value.trim(),
          category: document.getElementById('qcCat').value.trim() || 'عام',
          balance: 0
        });
        appRef.saveDB(true);

        var opt = document.createElement('option');
        opt.value = newId;
        opt.textContent = newCode + ' — ' + nm;
        opt.setAttribute('data-bal', '0');
        opt.setAttribute('data-pl', '');
        opt.selected = true;
        custSel.appendChild(opt);

        document.getElementById('quickCustBox').style.display = 'none';
        custSel.onchange();
      };

      // تحديث الرصيد السابق وقائمة الأسعار عند اختيار العميل
      custSel.onchange = function () {
        var opt = custSel.options[custSel.selectedIndex];
        var prevBal = opt && opt.value ? Number(opt.getAttribute('data-bal') || 0) : 0;
        var plId = opt ? opt.getAttribute('data-pl') : '';
        var plObj = (d.priceLists || []).find(function (p) { return p.id === plId; });

        currentDiscountPct = plObj ? Number(plObj.discountPct || 0) : 0;
        document.getElementById('invPriceListLabel').value = plObj ? (plObj.name + ' (خصم ' + currentDiscountPct + '%)') : 'السعر الافتراضي';
        document.getElementById('invPrevBal').textContent = prevBal.toFixed(2) + ' ' + cur;

        // إعادة تسعير البنود الحالية حسب قائمة أسعار العميل
        document.querySelectorAll('.inv-line-row').forEach(function (tr) {
          var pSel = tr.querySelector('.il-prod');
          var uSel = tr.querySelector('.il-unit');
          var pObj = (d.products || []).find(function (x) { return x.id === pSel.value; });
          if (pObj) {
            var uOpt = uSel.options[uSel.selectedIndex];
            var factor = uOpt ? Number(uOpt.getAttribute('data-factor') || 1) : 1;
            var basePrice = Number(pObj.sellPrice || 0) * factor;
            var finalPrice = basePrice * (1 - (currentDiscountPct / 100));
            tr.querySelector('.il-price').value = finalPrice.toFixed(2);
          }
        });
        recalcInvoiceTotals();
      };

      // تحديث تاريخ الاستحقاق عند تغيير شروط الدفع
      document.getElementById('invPayTerms').oninput = function () {
        var days = Number(this.value || 0);
        var baseDt = new Date(document.getElementById('invDateInp').value || today);
        baseDt.setDate(baseDt.getDate() + days);
        document.getElementById('invDueDateInp').value = baseDt.toISOString().slice(0, 10);
      };

      paidInp.oninput = function () {
        paidManuallyEdited = true;
        recalcInvoiceTotals();
      };

      function addInvoiceLine() {
        var tr = document.createElement('tr');
        tr.className = 'inv-line-row';
        tr.innerHTML =
          '<td><select class="form-control il-prod">' + prodOpts + '</select></td>' +
          '<td><select class="form-control il-unit"><option value="base" data-factor="1">قطعة</option></select></td>' +
          '<td><input class="form-control il-desc" placeholder="وصف إضافي"></td>' +
          '<td><input type="number" class="form-control il-qty" value="1" min="0.001" step="0.001"></td>' +
          '<td><input type="number" class="form-control il-price" value="0" step="0.01"></td>' +
          '<td><input type="number" class="form-control il-disc" value="0" step="0.01"></td>' +
          '<td><input type="number" class="form-control il-tax" value="' + defaultTax + '" step="0.1"></td>' +
          '<td><b class="il-total">0.00</b></td>' +
          '<td><button type="button" class="btn btn-danger il-del" style="padding:4px 8px;">✖</button></td>';

        document.getElementById('invItemsTbody').appendChild(tr);

        var pSel = tr.querySelector('.il-prod');
        var uSel = tr.querySelector('.il-unit');
        var priceInp = tr.querySelector('.il-price');

        pSel.onchange = function () {
          var pObj = (d.products || []).find(function (x) { return x.id === pSel.value; });
          if (!pObj) {
            uSel.innerHTML = '<option value="base" data-factor="1">قطعة</option>';
            priceInp.value = 0;
            recalcInvoiceTotals();
            return;
          }
          var bUnit = pObj.baseUnit || pObj.unit || 'قطعة';
          var mUnit = pObj.majorUnit || '';
          var factor = Number(pObj.convFactor || 1);
          var uHtml = '<option value="base" data-factor="1">' + bUnit + '</option>';
          if (mUnit && factor > 1) {
            uHtml += '<option value="major" data-factor="' + factor + '">' + mUnit + ' (' + factor + ' ' + bUnit + ')</option>';
          }
          uSel.innerHTML = uHtml;
          if (pObj.defaultSaleUnit === 'major' && mUnit && factor > 1) {
            uSel.value = 'major';
          }

          var activeFactor = (uSel.value === 'major') ? factor : 1;
          var unitPrice = (Number(pObj.sellPrice || 0) * activeFactor) * (1 - (currentDiscountPct / 100));
          priceInp.value = unitPrice.toFixed(2);
          tr.querySelector('.il-desc').value = pObj.desc || '';
          recalcInvoiceTotals();
        };

        uSel.onchange = function () {
          var pObj = (d.products || []).find(function (x) { return x.id === pSel.value; });
          if (!pObj) return;
          var opt = uSel.options[uSel.selectedIndex];
          var factor = opt ? Number(opt.getAttribute('data-factor') || 1) : 1;
          var unitPrice = (Number(pObj.sellPrice || 0) * factor) * (1 - (currentDiscountPct / 100));
          priceInp.value = unitPrice.toFixed(2);
          recalcInvoiceTotals();
        };

        ['.il-qty', '.il-price', '.il-disc', '.il-tax'].forEach(function (cls) {
          tr.querySelector(cls).oninput = recalcInvoiceTotals;
        });

        tr.querySelector('.il-del').onclick = function () {
          tr.remove();
          recalcInvoiceTotals();
        };
      }

      function recalcInvoiceTotals() {
        var subSum = 0, discSum = 0, taxSum = 0, grandSum = 0, estCostSum = 0;

        document.querySelectorAll('.inv-line-row').forEach(function (tr) {
          var pSel = tr.querySelector('.il-prod');
          var uSel = tr.querySelector('.il-unit');
          var uOpt = uSel.options[uSel.selectedIndex];
          var factor = uOpt ? Number(uOpt.getAttribute('data-factor') || 1) : 1;

          var q = Number(tr.querySelector('.il-qty').value || 0);
          var pr = Number(tr.querySelector('.il-price').value || 0);
          var dc = Number(tr.querySelector('.il-disc').value || 0);
          var tx = Number(tr.querySelector('.il-tax').value || 0);

          var lineGross = q * pr;
          var lineNet = Math.max(0, lineGross - dc);
          var lineTax = lineNet * (tx / 100);
          var lineTot = lineNet + lineTax;

          tr.querySelector('.il-total').textContent = lineTot.toFixed(2);
          subSum += lineGross;
          discSum += dc;
          taxSum += lineTax;
          grandSum += lineTot;

          var pObj = (d.products || []).find(function (x) { return x.id === pSel.value; });
          if (pObj) {
            estCostSum += (q * factor * Number(pObj.costPrice || 0));
          }
        });

        document.getElementById('invSubTot').textContent = subSum.toFixed(2) + ' ' + cur;
        document.getElementById('invDiscTot').textContent = discSum.toFixed(2) + ' ' + cur;
        document.getElementById('invTaxTot').textContent = taxSum.toFixed(2) + ' ' + cur;
        document.getElementById('invGrandTot').textContent = grandSum.toFixed(2) + ' ' + cur;

        if (!paidManuallyEdited) {
          paidInp.value = grandSum.toFixed(2);
        }

        var paidVal = Number(paidInp.value || 0);
        var remVal = Math.max(0, grandSum - paidVal);
        document.getElementById('invRemDue').textContent = remVal.toFixed(2) + ' ' + cur;

        var opt = custSel.options[custSel.selectedIndex];
        var prevBal = opt && opt.value ? Number(opt.getAttribute('data-bal') || 0) : 0;
        document.getElementById('invAfterBal').textContent = (prevBal + remVal).toFixed(2) + ' ' + cur;

        var estProfit = (subSum - discSum) - estCostSum;
        document.getElementById('invProfitHint').textContent = grandSum > 0
          ? ('📈 صافي ربح الفاتورة التقديري (وفق تكلفة WAC/FIFO): ' + estProfit.toFixed(2) + ' ' + cur)
          : '';
      }

      document.getElementById('btnAddInvRow').onclick = addInvoiceLine;
      addInvoiceLine();

      function buildInvoicePrintableHTML(invObj) {
        var rowsHtml = (invObj.items || []).map(function (it, idx) {
          return '<tr><td>' + (idx + 1) + '</td><td><b>' + it.name + '</b></td><td>' + (it.unit || 'قطعة') + '</td><td>' + it.qty + '</td><td>' + Number(it.price).toFixed(2) + '</td><td>' + Number(it.discount || 0).toFixed(2) + '</td><td><b>' + Number(it.total).toFixed(2) + '</b></td></tr>';
        }).join('');

        return '<div style="display:flex;justify-content:space-between;margin-bottom:14px;background:#f8fafc;padding:12px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<div><b>العميل:</b> ' + invObj.customerName + '<br><b>المخزن:</b> ' + (invObj.warehouse || 'الرئيسي') + '</div>' +
          '<div style="text-align:left;"><b>رقم الفاتورة:</b> #' + invObj.no + '<br><b>التاريخ:</b> ' + invObj.date + '</div>' +
        '</div>' +
        '<table><thead><tr><th>م</th><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th>السعر</th><th>الخصم</th><th>الإجمالي</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
        '<div style="text-align:left;margin-top:12px;font-size:14px;">' +
          '<div>الإجمالي النهائي: <b>' + Number(invObj.total).toFixed(2) + ' ' + cur + '</b></div>' +
          '<div>المدفوع: <b>' + Number(invObj.paid).toFixed(2) + ' ' + cur + '</b> | المتبقي: <b>' + Math.max(0, invObj.total - invObj.paid).toFixed(2) + ' ' + cur + '</b></div>' +
        '</div>';
      }

      function saveInvoiceAction(mode) {
        // mode: 'print' | 'save' | 'draft' | 'preview'
        var items = [];
        var subSum = 0, discSum = 0, taxSum = 0, grandSum = 0;

        document.querySelectorAll('.inv-line-row').forEach(function (tr) {
          var pSel = tr.querySelector('.il-prod');
          if (!pSel.value) return;
          var pObj = (d.products || []).find(function (x) { return x.id === pSel.value; });
          var uSel = tr.querySelector('.il-unit');
          var uOpt = uSel.options[uSel.selectedIndex];
          var factor = uOpt ? Number(uOpt.getAttribute('data-factor') || 1) : 1;

          var q = Number(tr.querySelector('.il-qty').value || 0);
          var pr = Number(tr.querySelector('.il-price').value || 0);
          var dc = Number(tr.querySelector('.il-disc').value || 0);
          var tx = Number(tr.querySelector('.il-tax').value || 0);
          if (q <= 0) return;

          var lineGross = q * pr;
          var lineNet = Math.max(0, lineGross - dc);
          var lineTax = lineNet * (tx / 100);
          var lineTot = lineNet + lineTax;

          items.push({
            productId: pObj ? pObj.id : '',
            name: pObj ? pObj.name : 'صنف',
            unit: uOpt ? uOpt.textContent : 'قطعة',
            factor: factor,
            qty: q,
            price: pr,
            discount: dc,
            taxPct: tx,
            total: Number(lineTot.toFixed(2))
          });

          subSum += lineGross;
          discSum += dc;
          taxSum += lineTax;
          grandSum += lineTot;
        });

        if (!items.length) { alert('يرجى إضافة صنف واحد على الأقل للفاتورة'); return; }

        var invNo = document.getElementById('invNoInp').value.trim();
        var invDate = document.getElementById('invDateInp').value;
        var custId = custSel.value;
        var custName = custId ? custSel.options[custSel.selectedIndex].textContent.replace(/^C-\d+\s—\s/, '') : 'عميل نقدي مباشر';
        var paidVal = Number(paidInp.value || 0);
        var remVal = Math.max(0, Number((grandSum - paidVal).toFixed(2)));

        var invData = {
          id: 'inv_' + Date.now().toString(36),
          no: invNo,
          date: invDate,
          dueDate: document.getElementById('invDueDateInp').value,
          customerId: custId,
          customerName: custName,
          warehouse: document.getElementById('invWhSel').value,
          source: document.getElementById('invSource').value,
          items: items,
          subtotal: Number(subSum.toFixed(2)),
          discount: Number(discSum.toFixed(2)),
          tax: Number(taxSum.toFixed(2)),
          total: Number(grandSum.toFixed(2)),
          paid: Number(paidVal.toFixed(2)),
          status: mode === 'draft' ? 'مسودة' : (remVal <= 0 ? 'مدفوعة' : (paidVal > 0 ? 'مدفوعة جزئياً' : 'آجلة')),
          notes: document.getElementById('invNotesInp').value.trim()
        };

        if (mode === 'preview') {
          if (window.KorvexaPrint) window.KorvexaPrint.printHTML('معاينة فاتورة مبيعات #' + invNo, buildInvoicePrintableHTML(invData));
          return;
        }

        if (mode === 'draft') {
          d.quotes = d.quotes || [];
          d.quotes.unshift(invData);
          appRef.saveDB();
          appRef.toast('📝 تم حفظ الفاتورة كمسودة / عرض سعر');
          appRef.navigate('quotes');
          return;
        }

        // خصم الكميات من المخزن وحساب تكلفة البضاعة المباعة وفق WAC / FIFO
        var totalCogs = 0;
        items.forEach(function (it) {
          var pObj = (d.products || []).find(function (x) { return x.id === it.productId; });
          if (pObj && (pObj.itemType || 'product') !== 'service') {
            var qtyInBase = it.qty * (it.factor || 1);
            var itemCogs = 0;
            if (window.KorvexaInventoryMath && typeof window.KorvexaInventoryMath.issueStock === 'function') {
              itemCogs = window.KorvexaInventoryMath.issueStock(pObj, qtyInBase);
            } else {
              pObj.qty = Math.max(0, Number(pObj.qty || 0) - qtyInBase);
              itemCogs = qtyInBase * Number(pObj.costPrice || 0);
            }
            totalCogs += itemCogs;

            d.stockMoves = d.stockMoves || [];
            d.stockMoves.unshift({
              date: invDate, type: 'out', ref: '#' + invNo,
              productId: pObj.id, productName: pObj.name,
              qty: qtyInBase, unitCost: Number(pObj.costPrice || 0), balanceAfter: pObj.qty,
              note: 'فاتورة مبيعات #' + invNo + ' (' + custName + ')'
            });
          }
        });

        // تحديث رصيد العميل الآجل
        if (custId && remVal > 0) {
          var cObj = (d.customers || []).find(function (c) { return c.id === custId; });
          if (cObj) cObj.balance = Number(cObj.balance || 0) + remVal;
        }

        // تحديد حساب الخزينة/البنك المستلم حسب طريقة الدفع
        var pmSel = document.getElementById('invPayMethod');
        var pmOpt = pmSel.options[pmSel.selectedIndex];
        var trId = pmOpt ? pmOpt.getAttribute('data-tr') : 'tr_cash_main';
        var trObj = (d.treasuries || []).find(function (t) { return t.id === trId; });
        var cashAccCode = trObj ? trObj.code : '1101';

        // ترحيل القيد المحاسبي المزدوج للفاتورة
        var netRevenue = Number((grandSum - taxSum).toFixed(2));
        var jrLines = [];
        if (paidVal > 0) jrLines.push({ code: cashAccCode, debit: paidVal, credit: 0, memo: 'تحصيل فاتورة #' + invNo });
        if (remVal > 0) jrLines.push({ code: '1103', debit: remVal, credit: 0, memo: 'مديونية العميل ' + custName });
        jrLines.push({ code: '4101', debit: 0, credit: netRevenue, memo: 'إيراد مبيعات فاتورة #' + invNo });
        if (taxSum > 0) jrLines.push({ code: '2104', debit: 0, credit: Number(taxSum.toFixed(2)), memo: 'ضريبة مبيعات #' + invNo });

        if (totalCogs > 0) {
          jrLines.push({ code: '5101', debit: Number(totalCogs.toFixed(2)), credit: 0, memo: 'تكلفة بضاعة مباعة #' + invNo });
          jrLines.push({ code: '1104', debit: 0, credit: Number(totalCogs.toFixed(2)), memo: 'صرف مخزون فاتورة #' + invNo });
        }

        postSalesJr(appRef, invDate, invNo, 'فاتورة مبيعات #' + invNo + ' — ' + custName, jrLines);

        d.settings.invNext = (Number(d.settings.invNext || 101)) + 1;
        d.invoices.unshift(invData);
        appRef.saveDB();

        if (mode === 'print' && window.KorvexaPrint) {
          window.KorvexaPrint.printHTML('فاتورة مبيعات ضريبية #' + invNo, buildInvoicePrintableHTML(invData));
        }

        appRef.toast('✅ تم اعتماد الفاتورة #' + invNo + ' وترحيل القيود والمخزون');
        appRef.navigate('invoices');
      }

      document.getElementById('btnInvSaveAndPrint').onclick = function () { saveInvoiceAction('print'); };
      document.getElementById('btnInvSaveOnly').onclick = function () { saveInvoiceAction('save'); };
      document.getElementById('btnInvSaveDraft').onclick = function () { saveInvoiceAction('draft'); };
      document.getElementById('btnInvPreview').onclick = function () { saveInvoiceAction('preview'); };
    };

    if (app.db && localStorage.getItem('kv_last_route') === 'new_invoice') {
      app.navigate('new_invoice');
    }
  }

  initSalesProModule();
})();
