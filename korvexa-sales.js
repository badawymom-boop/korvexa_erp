/* korvexa-sales.js v1.0 — شاشة الفواتير الاحترافية + استكمال موديول المبيعات (أوامر بيع، إشعارات دائنة، فواتير دورية) */
(function () {
  'use strict';

  function G(id) { return document.getElementById(id); }

  // 1. الوصول لقاعدة البيانات الحية والمحلية
  function getLiveDB() {
    var res = { dbObj: null, lsKey: null, isLive: false };
    if (typeof db !== 'undefined' && db && typeof db === 'object') {
      res.dbObj = db; res.isLive = true;
    } else if (window.db && typeof window.db === 'object') {
      res.dbObj = window.db; res.isLive = true;
    }
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var raw = localStorage.getItem(k);
        if (raw && raw.indexOf('"invoices"') !== -1 && raw.indexOf('"journal"') !== -1) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.invoices)) {
            res.lsKey = k;
            if (!res.dbObj) res.dbObj = parsed;
            break;
          }
        }
      }
    } catch (e) {}
    return res;
  }

  function saveAll(live, msg) {
    if (live.lsKey && live.dbObj) {
      live.dbObj.updatedAt = new Date().toISOString();
      localStorage.setItem(live.lsKey, JSON.stringify(live.dbObj));
    }
    if (typeof db !== 'undefined' && db) {
      if (!live.isLive && live.dbObj) Object.assign(db, live.dbObj);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
    }
    if (typeof toast === 'function') toast('✅ ' + msg);
  }

  // 2. استكمال عناصر موديول المبيعات في السايدبار تلقائياً
  function upgradeSalesSidebar() {
    var navWrap = G('kvGroupedNav');
    if (!navWrap || navWrap.dataset.salesUpgraded === '1') return;

    var groups = navWrap.querySelectorAll('.kv-nav-group');
    groups.forEach(function (grp) {
      var titleEl = grp.querySelector('.kv-grp-title-txt');
      if (!titleEl || titleEl.textContent.trim() !== 'المبيعات') return;

      var subBox = grp.querySelector('.kv-grp-items');
      if (!subBox) return;

      subBox.innerHTML = '';
      var salesMenu = [
        { label: 'إدارة أوامر البيع', fn: function () { openSalesDocsModal('salesOrders', 'إدارة أوامر البيع'); } },
        { label: 'إنشاء أمر بيع', fn: function () { openInvoiceDesigner('order'); } },
        { label: 'إدارة الفواتير', go: 'invoices' },
        { label: 'إنشاء فاتورة', fn: function () { openInvoiceDesigner('invoice'); }, highlight: true },
        { label: 'إدارة عروض الأسعار', go: 'quotes' },
        { label: 'إنشاء عرض سعر', fn: function () { openInvoiceDesigner('quote'); } },
        { label: 'إشعارات دائنة', fn: function () { openCreditNotesModal(); } },
        { label: 'الفواتير المرتجعة', go: 'returns' },
        { label: 'الفواتير الدورية', fn: function () { openRecurringInvoicesModal(); } },
        { label: 'مدفوعات العملاء', go: 'receivables' },
        { label: 'إعدادات المبيعات', isSettings: true, fn: function () { openSalesSettings(); } }
      ];

      salesMenu.forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kv-sub-item' + (item.isSettings ? ' is-settings' : '');
        if (item.highlight) btn.style.color = '#059669';
        btn.innerHTML = '<span>' + (item.isSettings ? '⚙️ ' : '• ') + item.label + '</span>';
        btn.onclick = function () {
          if (item.fn) item.fn();
          else if (typeof go === 'function') go(item.go);
          else location.hash = '#' + item.go;
        };
        subBox.appendChild(btn);
      });

      navWrap.dataset.salesUpgraded = '1';
    });
  }

  function openSalesSettings() {
    var old = G('kvSalesModal'); if (old) old.remove();
    var cfg = JSON.parse(localStorage.getItem('kv_mod_cfg_sales') || '{"prefix":"INV-","taxRate":"14","footerNote":"شكراً لتعاملكم معنا","defaultTerms":"0"}');
    var modal = document.createElement('div');
    modal.id = 'kvSalesModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:480px;border-radius:14px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.25);">' +
      '<h3 style="margin:0 0 14px;">⚙️ إعدادات المبيعات والفواتير</h3>' +
      '<label style="display:block;margin-bottom:10px;font-size:.85rem;font-weight:bold;">بادئة ترقيم الفواتير<input id="ssPref" value="' + cfg.prefix + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<label style="display:block;margin-bottom:10px;font-size:.85rem;font-weight:bold;">نسبة ضريبة القيمة المضافة الافتراضية (%)<input id="ssTax" type="number" value="' + cfg.taxRate + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<label style="display:block;margin-bottom:10px;font-size:.85rem;font-weight:bold;">شروط الدفع الافتراضية (أيام)<input id="ssTerms" type="number" value="' + (cfg.defaultTerms || 0) + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<label style="display:block;margin-bottom:14px;font-size:.85rem;font-weight:bold;">تذييل الفاتورة المطبوعة<input id="ssFoot" value="' + cfg.footerNote + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<div style="display:flex;gap:10px;">' +
      '<button type="button" id="ssSave" style="flex:2;padding:10px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ الإعدادات</button>' +
      '<button type="button" id="ssClose" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div></div>';
    document.body.appendChild(modal);
    G('ssClose').onclick = function () { modal.remove(); };
    G('ssSave').onclick = function () {
      localStorage.setItem('kv_mod_cfg_sales', JSON.stringify({
        prefix: G('ssPref').value, taxRate: G('ssTax').value, defaultTerms: G('ssTerms').value, footerNote: G('ssFoot').value
      }));
      if (typeof toast === 'function') toast('✅ تم حفظ إعدادات المبيعات');
      modal.remove();
    };
  }

  // 3. شاشة إنشاء فاتورة / أمر بيع / عرض سعر بتصميم Daftra الاحترافي
  function openInvoiceDesigner(docType) {
    docType = docType || 'invoice'; // invoice | order | quote
    var old = G('kvInvoiceScreen'); if (old) old.remove();

    var live = getLiveDB();
    var dbObj = live.dbObj || { customers: [], products: [], invoices: [], journal: [] };
    var salesCfg = JSON.parse(localStorage.getItem('kv_mod_cfg_sales') || '{"prefix":"INV-","taxRate":"14","defaultTerms":"0"}');

    var titles = { invoice: 'فاتورة جديدة', order: 'إنشاء أمر بيع جديد', quote: 'إنشاء عرض سعر جديد' };
    var prefixes = { invoice: salesCfg.prefix || 'INV-', order: 'SO-', quote: 'QT-' };
    var nextNo = prefixes[docType] + String((dbObj.invoices || []).length + 1001);
    var todayStr = new Date().toISOString().slice(0, 10);

    var custOptions = '<option value="">(اختر عميل / عميل نقدي)</option>' +
      (dbObj.customers || []).map(function (c) {
        return '<option value="' + c.id + '">' + c.name + (c.phone ? ' — ' + c.phone : '') + '</option>';
      }).join('');

    var prodOptions = '<option value="">-- اختر البند / المنتج --</option>' +
      (dbObj.products || []).map(function (p) {
        return '<option value="' + p.id + '" data-price="' + (p.sellPrice || p.price || 0) + '" data-cost="' + (p.costPrice || p.cost || 0) + '">' +
          p.name + ' (متاح: ' + (p.qty || p.stock || 0) + ')</option>';
      }).join('');

    var screen = document.createElement('div');
    screen.id = 'kvInvoiceScreen';
    screen.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99990;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';

    screen.innerHTML =
      // الشريط العلوي للأزرار (أخضر وأزرق مثل دفترة)
      '<div style="background:#ffffff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;box-shadow:0 2px 6px rgba(0,0,0,.04);">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<button type="button" id="invSavePrint" style="background:#10b981;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:bold;cursor:pointer;font-size:.9rem;">💾 حفظ وطباعة</button>' +
          '<button type="button" id="invSaveDraft" style="background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;font-size:.88rem;">📝 حفظ كمسودة</button>' +
          '<button type="button" id="invCloseBtn" style="background:#fee2e2;color:#dc2626;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;font-size:.88rem;">✖ إغلاق</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<span style="font-size:.82rem;color:#64748b;">قالب الفاتورة:</span>' +
          '<select id="invTemplate" style="padding:6px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:.85rem;">' +
            '<option value="a4">التصميم القياسي للفاتورة (A4)</option>' +
            '<option value="pos80">تصميم إيصال حراري (80mm)</option>' +
          '</select>' +
          '<h3 style="margin:0;color:#0f172a;font-size:1.15rem;">🧾 ' + titles[docType] + '</h3>' +
        '</div>' +
      '</div>' +

      // حاوية الفاتورة الرئيسية
      '<div style="max-width:1180px;margin:20px auto;padding:0 16px 40px;">' +

        // القسم العلوي المزدوج (بيانات العميل يمين + بيانات الفاتورة وأرصدة العميل يسار)
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:18px;">' +

          // بطاقة العميل (يمين)
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;">' +
            '<div style="font-size:.88rem;font-weight:700;color:#475569;margin-bottom:10px;">بيانات العميل</div>' +
            '<div style="display:flex;gap:8px;align-items:center;margin-bottom:14px;">' +
              '<select id="invCustomer" style="flex:1;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:.9rem;">' + custOptions + '</select>' +
              '<button type="button" id="invNewCustBtn" style="background:#2563eb;color:#fff;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;white-space:nowrap;">+ جديد</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;display:flex;justify-content:space-between;align-items:center;">' +
                '<span style="font-size:.82rem;color:#64748b;">الرصيد السابق:</span>' +
                '<b id="invPrevBal" style="color:#0f172a;font-size:.92rem;">0.00 ج.م</b>' +
              '</div>' +
              '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px;display:flex;justify-content:space-between;align-items:center;">' +
                '<span style="font-size:.82rem;color:#1d4ed8;">الرصيد الحالي:</span>' +
                '<b id="invCurrBal" style="color:#1e40af;font-size:.92rem;">0.00 ج.م</b>' +
              '</div>' +
            '</div>' +
          '</div>' +

          // بطاقة بيانات المستند (يسار)
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;">' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
              '<label style="font-size:.83rem;font-weight:700;color:#475569;">رقم المستند<input id="invNo" value="' + nextNo + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-weight:bold;"></label>' +
              '<label style="font-size:.83rem;font-weight:700;color:#475569;">تاريخ الفاتورة<input id="invDate" type="date" value="' + todayStr + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
              '<label style="font-size:.83rem;font-weight:700;color:#475569;">تاريخ الاستحقاق<input id="invDueDate" type="date" value="' + todayStr + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
              '<label style="font-size:.83rem;font-weight:700;color:#475569;">شروط الدفع (أيام)<input id="invTerms" type="number" value="' + (salesCfg.defaultTerms || 0) + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
            '</div>' +
          '</div>' +

        '</div>' +

        // جدول البنود والأصناف
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-bottom:18px;">' +
          '<div style="overflow-x:auto;">' +
            '<table style="width:100%;border-collapse:collapse;font-size:.88rem;">' +
              '<thead>' +
                '<tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;color:#475569;">' +
                  '<th style="padding:10px;text-align:right;min-width:210px;">البند</th>' +
                  '<th style="padding:10px;text-align:right;min-width:160px;">الوصف</th>' +
                  '<th style="padding:10px;text-align:center;width:110px;">سعر الوحدة</th>' +
                  '<th style="padding:10px;text-align:center;width:90px;">الكمية</th>' +
                  '<th style="padding:10px;text-align:center;width:95px;">الخصم</th>' +
                  '<th style="padding:10px;text-align:center;width:100px;">الضريبة %</th>' +
                  '<th style="padding:10px;text-align:left;width:120px;">الإجمالي</th>' +
                  '<th style="padding:10px;width:40px;"></th>' +
                '</tr>' +
              '</thead>' +
              '<tbody id="invItemsBody"></tbody>' +
            '</table>' +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:14px;flex-wrap:wrap;gap:14px;">' +
            '<button type="button" id="invAddLineBtn" style="background:#2563eb;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:bold;cursor:pointer;">+ إضافة بند</button>' +

            '<div style="min-width:280px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;">' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.88rem;color:#475569;">' +
                '<span>الإجمالي الفرعي:</span><b id="invSubTotal">0.00 ج.م</b>' +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.88rem;color:#475569;">' +
                '<span>إجمالي الضريبة:</span><b id="invTaxTotal">0.00 ج.م</b>' +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:8px;font-size:1.05rem;color:#0f172a;">' +
                '<b>الإجمالي:</b><b id="invGrandTotal" style="color:#10b981;">0.00 ج.م</b>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // تبويبات أسفل الفاتورة (الخصم والتسوية / الدفع / بيانات الشحن / الملاحظات)
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px 18px;">' +
          '<div style="display:flex;gap:16px;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:14px;">' +
            '<button type="button" class="inv-ftab active" data-ft="disc" style="background:none;border:none;font-weight:bold;color:#2563eb;cursor:pointer;">الخصم والتسوية</button>' +
            '<button type="button" class="inv-ftab" data-ft="pay" style="background:none;border:none;font-weight:bold;color:#64748b;cursor:pointer;">الدفع والتحصيل</button>' +
            '<button type="button" class="inv-ftab" data-ft="ship" style="background:none;border:none;font-weight:bold;color:#64748b;cursor:pointer;">بيانات الشحن</button>' +
            '<button type="button" class="inv-ftab" data-ft="note" style="background:none;border:none;font-weight:bold;color:#64748b;cursor:pointer;">ملاحظات الفاتورة</button>' +
          '</div>' +

          '<div id="ft_disc" class="inv-fpanel" style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
            '<label style="font-size:.85rem;font-weight:bold;">خصم إضافي على الفاتورة<input id="invExtraDisc" type="number" value="0" step="0.01" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
            '<label style="font-size:.85rem;font-weight:bold;">نوع الخصم<select id="invDiscType" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"><option value="flat">مبلغ ثابت (ج.م)</option><option value="pct">نسبة مئوية (%)</option></select></label>' +
          '</div>' +

          '<div id="ft_pay" class="inv-fpanel" style="display:none;grid-template-columns:1fr 1fr 1fr;gap:14px;">' +
            '<label style="font-size:.85rem;font-weight:bold;">طريقة الدفع<select id="invPayMethod" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"><option value="cash">نقدي (مدفوع بالكامل)</option><option value="credit">آجل (على حساب العميل)</option><option value="partial">دفعة مقدمة + آجل</option></select></label>' +
            '<label style="font-size:.85rem;font-weight:bold;">المبلغ المدفوع الآن<input id="invPaidAmt" type="number" value="0" step="0.01" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
            '<label style="font-size:.85rem;font-weight:bold;">خزينة الإيداع<select id="invTreasury" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;">' +
              (dbObj.treasuries || [{ id: 'main', name: 'الخزينة الرئيسية' }]).map(function (t) { return '<option value="' + t.id + '">' + t.name + '</option>'; }).join('') +
            '</select></label>' +
          '</div>' +

          '<div id="ft_ship" class="inv-fpanel" style="display:none;grid-template-columns:1fr 1fr;gap:14px;">' +
            '<label style="font-size:.85rem;font-weight:bold;">عنوان التسليم<input id="invShipAddr" placeholder="عنوان العميل أو موقع التسليم" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
            '<label style="font-size:.85rem;font-weight:bold;">مصاريف الشحن<input id="invShipCost" type="number" value="0" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
          '</div>' +

          '<div id="ft_note" class="inv-fpanel" style="display:none;">' +
            '<textarea id="invNotes" rows="2" placeholder="اكتب أي شروط أو ملاحظات تظهر أسفل الفاتورة..." style="width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;">' + (salesCfg.footerNote || '') + '</textarea>' +
          '</div>' +
        '</div>' +

      '</div>';

    document.body.appendChild(screen);

    // تبديل التبويبات السفلية
    screen.querySelectorAll('.inv-ftab').forEach(function (tab) {
      tab.onclick = function () {
        screen.querySelectorAll('.inv-ftab').forEach(function (t) { t.style.color = '#64748b'; });
        tab.style.color = '#2563eb';
        screen.querySelectorAll('.inv-fpanel').forEach(function (p) { p.style.display = 'none'; });
        G('ft_' + tab.getAttribute('data-ft')).style.display = tab.getAttribute('data-ft') === 'note' ? 'block' : 'grid';
      };
    });

    // حساب رصيد العميل السابق والحالي تلقائياً
    function updateCustomerBalance() {
      var cid = G('invCustomer').value;
      var prev = 0;
      if (cid) {
        var cust = (dbObj.customers || []).find(function (c) { return String(c.id) === String(cid); });
        if (cust) prev = Number(cust.balance || 0);
      }
      var grand = parseFloat((G('invGrandTotal').textContent || '0').replace(/[^\d.-]/g, '')) || 0;
      var method = G('invPayMethod').value;
      var paid = method === 'cash' ? grand : (method === 'credit' ? 0 : Number(G('invPaidAmt').value || 0));
      var curr = prev + (grand - paid);

      G('invPrevBal').textContent = prev.toFixed(2) + ' ج.م';
      G('invCurrBal').textContent = curr.toFixed(2) + ' ج.م';
    }

    G('invCustomer').onchange = updateCustomerBalance;

    // إضافة سطر صنف جديد
    function addItemRow() {
      var tr = document.createElement('tr');
      tr.className = 'inv-row';
      tr.style.borderBottom = '1px solid #f1f5f9';
      var inp = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:6px;font-size:.85rem;box-sizing:border-box;';
      tr.innerHTML =
        '<td style="padding:6px;"><select class="r-prod" style="' + inp + '">' + prodOptions + '</select></td>' +
        '<td style="padding:6px;"><input type="text" class="r-desc" placeholder="وصف البند" style="' + inp + '"></td>' +
        '<td style="padding:6px;"><input type="number" class="r-price" value="0" step="0.01" style="' + inp + 'text-align:center;"></td>' +
        '<td style="padding:6px;"><input type="number" class="r-qty" value="1" min="0.01" step="0.01" style="' + inp + 'text-align:center;"></td>' +
        '<td style="padding:6px;"><input type="number" class="r-disc" value="0" step="0.01" style="' + inp + 'text-align:center;"></td>' +
        '<td style="padding:6px;"><input type="number" class="r-tax" value="' + (salesCfg.taxRate || 0) + '" step="0.01" style="' + inp + 'text-align:center;"></td>' +
        '<td style="padding:6px;text-align:left;font-weight:bold;color:#0f172a;" class="r-total">0.00</td>' +
        '<td style="padding:6px;text-align:center;"><button type="button" class="r-del" style="background:none;border:none;color:#ef4444;font-weight:bold;cursor:pointer;font-size:1.1rem;">✖</button></td>';

      G('invItemsBody').appendChild(tr);

      tr.querySelector('.r-prod').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt && opt.value) {
          tr.querySelector('.r-price').value = opt.getAttribute('data-price') || 0;
          tr.querySelector('.r-desc').value = opt.textContent.split('(')[0].trim();
        }
        recalcInvoice();
      };

      tr.querySelector('.r-del').onclick = function () {
        if (G('invItemsBody').querySelectorAll('.inv-row').length > 1) {
          tr.remove();
          recalcInvoice();
        }
      };
    }

    function recalcInvoice() {
      var sub = 0, taxSum = 0;
      G('invItemsBody').querySelectorAll('.inv-row').forEach(function (r) {
        var price = Number(r.querySelector('.r-price').value || 0);
        var qty = Number(r.querySelector('.r-qty').value || 0);
        var disc = Number(r.querySelector('.r-disc').value || 0);
        var taxPct = Number(r.querySelector('.r-tax').value || 0);

        var lineNet = Math.max(0, (price * qty) - disc);
        var lineTax = lineNet * (taxPct / 100);
        var lineTot = lineNet + lineTax;

        sub += lineNet;
        taxSum += lineTax;
        r.querySelector('.r-total').textContent = lineTot.toFixed(2);
      });

      var extraDisc = Number(G('invExtraDisc').value || 0);
      if (G('invDiscType').value === 'pct') extraDisc = sub * (extraDisc / 100);
      var ship = Number(G('invShipCost').value || 0);
      var grand = Math.max(0, sub + taxSum - extraDisc + ship);

      G('invSubTotal').textContent = sub.toFixed(2) + ' ج.م';
      G('invTaxTotal').textContent = taxSum.toFixed(2) + ' ج.م';
      G('invGrandTotal').textContent = grand.toFixed(2) + ' ج.م';

      if (G('invPayMethod').value === 'cash') G('invPaidAmt').value = grand.toFixed(2);
      updateCustomerBalance();
    }

    screen.addEventListener('input', recalcInvoice);
    screen.addEventListener('change', recalcInvoice);
    G('invAddLineBtn').onclick = addItemRow;
    G('invCloseBtn').onclick = function () { screen.remove(); };

    // إضافة عميل جديد سريع (+ جديد)
    G('invNewCustBtn').onclick = function () {
      var name = prompt('اكتب اسم العميل الجديد:');
      if (!name || !name.trim()) return;
      var phone = prompt('رقم هاتف العميل (اختياري):') || '';
      var freshLive = getLiveDB();
      var newC = { id: 'cust_' + Date.now().toString(36), name: name.trim(), phone: phone.trim(), balance: 0 };
      freshLive.dbObj.customers = freshLive.dbObj.customers || [];
      freshLive.dbObj.customers.push(newC);
      saveAll(freshLive, 'تم إضافة العميل: ' + newC.name);

      var opt = document.createElement('option');
      opt.value = newC.id;
      opt.textContent = newC.name + (newC.phone ? ' — ' + newC.phone : '');
      opt.selected = true;
      G('invCustomer').appendChild(opt);
      updateCustomerBalance();
    };

    // حفظ المستند (فاتورة / أمر بيع / عرض سعر)
    function commitDocument(isDraft, shouldPrint) {
      var items = [];
      G('invItemsBody').querySelectorAll('.inv-row').forEach(function (r) {
        var pid = r.querySelector('.r-prod').value;
        var desc = r.querySelector('.r-desc').value.trim();
        var price = Number(r.querySelector('.r-price').value || 0);
        var qty = Number(r.querySelector('.r-qty').value || 0);
        var total = Number(r.querySelector('.r-total').textContent || 0);
        if ((pid || desc) && qty > 0) {
          items.push({ productId: pid, name: desc || 'بند', price: price, qty: qty, total: total });
        }
      });

      if (!items.length) { alert('⚠️ يرجى إضافة بند واحد على الأقل.'); return; }

      var freshLive = getLiveDB();
      var d = freshLive.dbObj;
      var cid = G('invCustomer').value;
      var custObj = (d.customers || []).find(function (c) { return String(c.id) === String(cid); });
      var custName = custObj ? custObj.name : 'عميل نقدي';
      var grand = parseFloat((G('invGrandTotal').textContent || '0').replace(/[^\d.-]/g, '')) || 0;
      var payMethod = G('invPayMethod').value;
      var paid = payMethod === 'cash' ? grand : (payMethod === 'credit' ? 0 : Number(G('invPaidAmt').value || 0));
      var docNo = G('invNo').value.trim() || nextNo;
      var docDate = G('invDate').value || todayStr;

      if (docType === 'order') {
        var orders = JSON.parse(localStorage.getItem('kv_sales_orders') || '[]');
        orders.unshift({ id: 'so_' + Date.now().toString(36), no: docNo, date: docDate, customer: custName, customerId: cid, items: items, total: grand, status: isDraft ? 'مسودة' : 'مؤكد' });
        localStorage.setItem('kv_sales_orders', JSON.stringify(orders));
        if (typeof toast === 'function') toast('✅ تم حفظ أمر البيع #' + docNo);
        screen.remove();
        return;
      }

      if (docType === 'quote') {
        d.quotes = d.quotes || [];
        d.quotes.unshift({ id: 'qt_' + Date.now().toString(36), no: docNo, date: docDate, customer: custName, items: items, total: grand, status: 'مفتوح' });
        saveAll(freshLive, 'تم حفظ عرض السعر #' + docNo);
        screen.remove();
        return;
      }

      // حفظ كفاتورة بيع فعلية + خصم المخزون + قيد يومية آلي
      var invObj = {
        id: 'inv_' + Date.now().toString(36),
        no: docNo,
        date: docDate,
        dueDate: G('invDueDate').value || docDate,
        customerId: cid,
        customerName: custName,
        items: items,
        total: grand,
        paid: paid,
        payMethod: payMethod,
        notes: G('invNotes').value,
        status: isDraft ? 'draft' : 'posted'
      };

      d.invoices = d.invoices || [];
      d.invoices.unshift(invObj);

      if (!isDraft) {
        // 1. خصم المخزون
        items.forEach(function (it) {
          if (it.productId && Array.isArray(d.products)) {
            var prod = d.products.find(function (p) { return String(p.id) === String(it.productId); });
            if (prod) {
              if (typeof prod.qty === 'number') prod.qty = Math.max(0, prod.qty - it.qty);
              if (typeof prod.stock === 'number') prod.stock = Math.max(0, prod.stock - it.qty);
            }
          }
        });

        // 2. تحديث رصيد العميل الآجل
        if (custObj && (grand - paid) > 0) {
          custObj.balance = Number(custObj.balance || 0) + (grand - paid);
        }

        // 3. توليد قيد يومية متوازن
        d.journal = d.journal || [];
        var jrLines = [];
        if (paid > 0) jrLines.push({ code: '1101', debit: paid, credit: 0, memo: 'تحصيل نقدي فاتورة ' + docNo });
        if ((grand - paid) > 0) jrLines.push({ code: '1103', debit: (grand - paid), credit: 0, memo: 'آجل عميل ' + custName });
        jrLines.push({ code: '4101', debit: 0, credit: grand, memo: 'إيراد مبيعات فاتورة ' + docNo });

        d.journal.unshift({
          id: 'jr_' + Date.now().toString(36),
          date: docDate,
          ref: docNo,
          src: 'inv',
          memo: 'فاتورة مبيعات #' + docNo + ' — ' + custName,
          lines: jrLines
        });
      }

      saveAll(freshLive, isDraft ? 'تم حفظ الفاتورة كمسودة' : 'تم حفظ وترحيل الفاتورة #' + docNo);
      if (shouldPrint) window.print();
      screen.remove();
    }

    G('invSavePrint').onclick = function () { commitDocument(false, true); };
    G('invSaveDraft').onclick = function () { commitDocument(true, false); };

    addItemRow();
    recalcInvoice();
  }

  // 4. إدارة أوامر البيع (Sales Orders) وتحويلها لفواتير
  function openSalesDocsModal(storageKey, title) {
    var old = G('kvSalesModal'); if (old) old.remove();
    var orders = JSON.parse(localStorage.getItem('kv_sales_orders') || '[]');

    var modal = document.createElement('div');
    modal.id = 'kvSalesModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';

    var rows = orders.length ? orders.map(function (o, idx) {
      return '<tr style="border-bottom:1px solid #f1f5f9;">' +
        '<td style="padding:9px;font-weight:bold;">#' + o.no + '</td>' +
        '<td style="padding:9px;">' + o.date + '</td>' +
        '<td style="padding:9px;">' + o.customer + '</td>' +
        '<td style="padding:9px;font-weight:bold;color:#10b981;">' + Number(o.total || 0).toFixed(2) + '</td>' +
        '<td style="padding:9px;"><span style="background:#eff6ff;color:#2563eb;padding:3px 8px;border-radius:6px;font-size:.78rem;">' + o.status + '</span></td>' +
        '<td style="padding:9px;display:flex;gap:6px;">' +
          '<button type="button" data-conv="' + idx + '" style="background:#10b981;color:#fff;border:none;border-radius:6px;padding:4px 9px;cursor:pointer;font-size:.78rem;">تحويل لفاتورة</button>' +
          '<button type="button" data-del-so="' + idx + '" style="background:#fee2e2;color:#dc2626;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:.78rem;">🗑️</button>' +
        '</td></tr>';
    }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد أوامر بيع مسجلة حالياً.</td></tr>';

    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:740px;border-radius:14px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.25);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
        '<h3 style="margin:0;">📋 ' + title + '</h3>' +
        '<button type="button" id="soNewBtn" style="background:#10b981;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">+ أمر بيع جديد</button>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
        '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الرقم</th><th style="padding:8px;text-align:right;">التاريخ</th><th style="padding:8px;text-align:right;">العميل</th><th style="padding:8px;text-align:right;">القيمة</th><th style="padding:8px;text-align:right;">الحالة</th><th>إجراءات</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>' +
      '<button type="button" id="soClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button></div>';

    document.body.appendChild(modal);
    G('soClose').onclick = function () { modal.remove(); };
    G('soNewBtn').onclick = function () { modal.remove(); openInvoiceDesigner('order'); };

    modal.querySelectorAll('[data-del-so]').forEach(function (b) {
      b.onclick = function () {
        orders.splice(Number(b.getAttribute('data-del-so')), 1);
        localStorage.setItem('kv_sales_orders', JSON.stringify(orders));
        openSalesDocsModal(storageKey, title);
      };
    });

    modal.querySelectorAll('[data-conv]').forEach(function (b) {
      b.onclick = function () {
        var ord = orders[Number(b.getAttribute('data-conv'))];
        var freshLive = getLiveDB();
        freshLive.dbObj.invoices = freshLive.dbObj.invoices || [];
        freshLive.dbObj.invoices.unshift({
          id: 'inv_' + Date.now().toString(36),
          no: 'INV-' + (freshLive.dbObj.invoices.length + 1001),
          date: new Date().toISOString().slice(0, 10),
          customerName: ord.customer,
          items: ord.items,
          total: ord.total,
          paid: 0,
          payMethod: 'credit'
        });
        ord.status = 'محوّل لفاتورة';
        localStorage.setItem('kv_sales_orders', JSON.stringify(orders));
        saveAll(freshLive, 'تم تحويل أمر البيع إلى فاتورة بنجاح');
        modal.remove();
      };
    });
  }

  // 5. الإشعارات الدائنة (Credit Notes)
  function openCreditNotesModal() {
    var old = G('kvSalesModal'); if (old) old.remove();
    var notes = JSON.parse(localStorage.getItem('kv_credit_notes') || '[]');
    var live = getLiveDB();
    var custOpts = (live.dbObj && live.dbObj.customers || []).map(function (c) {
      return '<option value="' + c.id + '">' + c.name + '</option>';
    }).join('');

    var modal = document.createElement('div');
    modal.id = 'kvSalesModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:600px;border-radius:14px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.25);">' +
      '<h3 style="margin:0 0 14px;">📑 الإشعارات الدائنة للعملاء (Credit Notes)</h3>' +
      '<div style="display:grid;grid-template-columns:1.4fr 1fr 1.5fr auto;gap:8px;margin-bottom:14px;">' +
        '<select id="cnCust" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' + (custOpts || '<option value="">اختر عميل</option>') + '</select>' +
        '<input id="cnAmt" type="number" placeholder="المبلغ" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
        '<input id="cnReason" placeholder="السبب (خصم / تسوية)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
        '<button type="button" id="cnAdd" style="padding:8px 14px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">+ إصدار</button>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
        '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">التاريخ</th><th style="padding:8px;text-align:right;">العميل</th><th style="padding:8px;text-align:right;">القيمة</th><th style="padding:8px;text-align:right;">السبب</th></tr></thead>' +
        '<tbody>' + (notes.length ? notes.map(function (n) {
          return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;">' + n.date + '</td><td style="padding:8px;font-weight:bold;">' + n.customer + '</td><td style="padding:8px;color:#dc2626;font-weight:bold;">' + n.amount + ' ج.م</td><td style="padding:8px;">' + n.reason + '</td></tr>';
        }).join('') : '<tr><td colspan="4" style="text-align:center;padding:16px;color:#64748b;">لا توجد إشعارات دائنة مسجلة.</td></tr>') + '</tbody>' +
      '</table>' +
      '<button type="button" id="cnClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button></div>';

    document.body.appendChild(modal);
    G('cnClose').onclick = function () { modal.remove(); };
    G('cnAdd').onclick = function () {
      var sel = G('cnCust');
      var amt = Number(G('cnAmt').value || 0);
      if (amt <= 0) { alert('أدخل قيمة صحيحة للإشعار'); return; }
      var cName = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : 'عميل';
      notes.unshift({ date: new Date().toISOString().slice(0, 10), customer: cName, amount: amt, reason: G('cnReason').value || 'تسوية رصيد' });
      localStorage.setItem('kv_credit_notes', JSON.stringify(notes));

      // خصم قيمة الإشعار من رصيد العميل
      var freshLive = getLiveDB();
      var cObj = (freshLive.dbObj.customers || []).find(function (c) { return String(c.id) === String(sel.value); });
      if (cObj) cObj.balance = Math.max(0, Number(cObj.balance || 0) - amt);
      saveAll(freshLive, 'تم إصدار الإشعار الدائن وتحديث رصيد العميل');
      modal.remove();
    };
  }

  // 6. الفواتير الدورية (Recurring Invoices)
  function openRecurringInvoicesModal() {
    var old = G('kvSalesModal'); if (old) old.remove();
    var rec = JSON.parse(localStorage.getItem('kv_recurring_invoices') || '[]');

    var modal = document.createElement('div');
    modal.id = 'kvSalesModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:620px;border-radius:14px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.25);">' +
      '<h3 style="margin:0 0 14px;">🔁 الفواتير الدورية والاشتراكات</h3>' +
      '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:8px;margin-bottom:14px;">' +
        '<input id="rcCust" placeholder="اسم العميل" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
        '<input id="rcAmt" type="number" placeholder="قيمة الفاتورة" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
        '<select id="rcFreq" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;"><option value="شهرياً">شهرياً</option><option value="أسبوعياً">أسبوعياً</option><option value="سنوياً">سنوياً</option></select>' +
        '<button type="button" id="rcAdd" style="padding:8px 14px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">+ جدولة</button>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
        '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">العميل</th><th style="padding:8px;text-align:right;">القيمة</th><th style="padding:8px;text-align:right;">التكرار</th><th style="padding:8px;text-align:right;">إجراء</th></tr></thead>' +
        '<tbody>' + (rec.length ? rec.map(function (r, idx) {
          return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-weight:bold;">' + r.customer + '</td><td style="padding:8px;">' + r.amount + ' ج.م</td><td style="padding:8px;">' + r.freq + '</td>' +
            '<td style="padding:8px;"><button type="button" data-gen-rc="' + idx + '" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:4px 9px;cursor:pointer;font-size:.78rem;">إصدار فاتورة الآن</button></td></tr>';
        }).join('') : '<tr><td colspan="4" style="text-align:center;padding:16px;color:#64748b;">لا توجد فواتير دورية مجدولة.</td></tr>') + '</tbody>' +
      '</table>' +
      '<button type="button" id="rcClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button></div>';

    document.body.appendChild(modal);
    G('rcClose').onclick = function () { modal.remove(); };
    G('rcAdd').onclick = function () {
      var c = G('rcCust').value.trim(), a = Number(G('rcAmt').value || 0);
      if (!c || a <= 0) return;
      rec.push({ customer: c, amount: a, freq: G('rcFreq').value });
      localStorage.setItem('kv_recurring_invoices', JSON.stringify(rec));
      openRecurringInvoicesModal();
    };
    modal.querySelectorAll('[data-gen-rc]').forEach(function (b) {
      b.onclick = function () {
        var r = rec[Number(b.getAttribute('data-gen-rc'))];
        var freshLive = getLiveDB();
        freshLive.dbObj.invoices = freshLive.dbObj.invoices || [];
        freshLive.dbObj.invoices.unshift({
          id: 'inv_' + Date.now().toString(36),
          no: 'REC-' + (freshLive.dbObj.invoices.length + 1001),
          date: new Date().toISOString().slice(0, 10),
          customerName: r.customer,
          items: [{ name: 'اشتراك دوري (' + r.freq + ')', qty: 1, price: r.amount, total: r.amount }],
          total: r.amount,
          paid: 0,
          payMethod: 'credit'
        });
        saveAll(freshLive, 'تم إصدار الفاتورة الدورية للعميل ' + r.customer);
        modal.remove();
      };
    });
  }

  // إتاحة الدوال عالمياً لاستدعائها من لوحة التحكم أو أي زر
  window.openKorvexaInvoiceDesigner = openInvoiceDesigner;

  setInterval(upgradeSalesSidebar, 600);
  setTimeout(upgradeSalesSidebar, 300);

  console.log('[Korvexa] ✅ Sales & Daftra Invoice Designer v1.0 Active');
})();
