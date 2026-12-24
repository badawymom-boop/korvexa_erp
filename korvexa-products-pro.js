/* korvexa-products-pro.js v4.0 — منظومة المخزون المتقدمة (IAS 2: WAC & FIFO + الوحدات المتعددة + حماية الحذف + التوليد التلقائي) */
(function () {
  'use strict';

  var DEFAULT_UNITS = ['قطعة', 'عدد', 'كيلو', 'جرام', 'طن', 'فرخ', 'كرتونة', 'علبة', 'دستة', 'متر', 'لتر'];

  // محرك معايير المحاسبة الدولية لتقييم المخزون (IAS 2)
  window.KorvexaInventoryMath = {
    // عند الشراء / الإضافة: تحديث المتوسط المرجح وطبقات FIFO
    receiveStock: function (product, qtyIn, unitCostIn, dateStr) {
      var qIn = Number(qtyIn || 0);
      var cIn = Number(unitCostIn || 0);
      if (qIn <= 0) return;

      var oldQty = Number(product.qty || 0);
      var oldCost = Number(product.costPrice || 0);

      // 1. تحديث المتوسط المرجح (Weighted Average Cost)
      var totalVal = (oldQty * oldCost) + (qIn * cIn);
      var newQty = oldQty + qIn;
      product.wacCost = newQty > 0 ? (totalVal / newQty) : cIn;

      // 2. تسجيل طبقة جديدة لنظام FIFO
      product.fifoLayers = product.fifoLayers || [];
      if (oldQty > 0 && product.fifoLayers.length === 0) {
        product.fifoLayers.push({ date: 'رصيد سابق', qty: oldQty, cost: oldCost });
      }
      product.fifoLayers.push({
        date: dateStr || new Date().toISOString().slice(0, 10),
        qty: qIn,
        cost: cIn
      });

      product.qty = newQty;
      if ((product.valuationMethod || 'WAC') === 'WAC') {
        product.costPrice = Number(product.wacCost.toFixed(4));
      } else {
        // في FIFO تكلفة الصرف القادمة هي تكلفة أقدم طبقة متاحة
        var oldest = product.fifoLayers.find(function (l) { return l.qty > 0; });
        product.costPrice = oldest ? Number(oldest.cost) : cIn;
      }
    },

    // عند البيع / الصرف: حساب تكلفة البضاعة المباعة (COGS) حسب WAC أو FIFO
    issueStock: function (product, qtyOut) {
      var qOut = Number(qtyOut || 0);
      if (qOut <= 0) return 0;

      var method = product.valuationMethod || 'WAC';
      var cogs = 0;

      if (method === 'FIFO') {
        product.fifoLayers = product.fifoLayers || [];
        if (product.fifoLayers.length === 0 && Number(product.qty || 0) > 0) {
          product.fifoLayers.push({ date: 'رصيد سابق', qty: Number(product.qty || 0), cost: Number(product.costPrice || 0) });
        }
        var remainingToIssue = qOut;
        for (var i = 0; i < product.fifoLayers.length && remainingToIssue > 0; i++) {
          var layer = product.fifoLayers[i];
          if (layer.qty <= 0) continue;
          var take = Math.min(layer.qty, remainingToIssue);
          cogs += (take * Number(layer.cost || 0));
          layer.qty -= take;
          remainingToIssue -= take;
        }
        if (remainingToIssue > 0) {
          cogs += (remainingToIssue * Number(product.costPrice || 0));
        }
        product.qty = Math.max(0, Number(product.qty || 0) - qOut);
        var nextLayer = product.fifoLayers.find(function (l) { return l.qty > 0; });
        if (nextLayer) product.costPrice = Number(nextLayer.cost);
      } else {
        // المتوسط المرجح (WAC)
        var unitCost = Number(product.wacCost || product.costPrice || 0);
        cogs = qOut * unitCost;
        product.qty = Math.max(0, Number(product.qty || 0) - qOut);
        product.costPrice = unitCost;
      }

      return Number(cogs.toFixed(2));
    }
  };

  function hasProductTransactions(d, product) {
    if (!product) return false;
    var pid = product.id;
    var pname = product.name;

    // 1. فحص سجل حركات المخزون
    if ((d.stockMoves || []).some(function (m) { return m.productId === pid || m.productName === pname; })) return true;
    // 2. فحص فواتير المبيعات
    if ((d.invoices || []).some(function (iv) {
      return (iv.items || []).some(function (it) { return it.productId === pid || it.name === pname; });
    })) return true;
    // 3. فحص فواتير المشتريات
    if ((d.purchases || []).some(function (pu) {
      return (pu.items || []).some(function (it) { return it.productId === pid || it.name === pname; });
    })) return true;

    return false;
  }

  function initProductsPro() {
    var app = window.Korvexa;
    if (!app || app._productsProV4Done) return;
    app._productsProV4Done = true;

    app.modules.products = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      if (!Array.isArray(d.products)) d.products = [];
      d.productCategories = d.productCategories || ['عام', 'خامات', 'منتج تام', 'ورق وأفرخ', 'مستلزمات تشغيل'];
      d.productBrands = d.productBrands || ['بدون ماركة', 'محلي', 'مستورد'];
      d.customUnits = d.customUnits || DEFAULT_UNITS.slice();

      var activeTab = 'ALL';
      var editIdx = -1;

      function generateNextSkuAndBarcode() {
        var maxNum = 100;
        d.products.forEach(function (p) {
          var m = String(p.code || '').match(/(\d+)$/);
          if (m && Number(m[1]) > maxNum) maxNum = Number(m[1]);
        });
        return {
          sku: 'PRD-' + (maxNum + 1),
          barcode: '622' + String(100000000 + maxNum + 1)
        };
      }

      function renderProductsScreen() {
        var cntAll = d.products.length;
        var cntProd = d.products.filter(function (p) { return (p.itemType || 'product') === 'product'; }).length;
        var cntServ = d.products.filter(function (p) { return p.itemType === 'service'; }).length;
        var cntBund = d.products.filter(function (p) { return p.itemType === 'bundle'; }).length;

        var totQty = d.products.reduce(function (s, p) { return s + Number(p.qty || 0); }, 0);
        var totCostVal = d.products.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);
        var lowCount = d.products.filter(function (p) {
          return (p.itemType || 'product') === 'product' && Number(p.qty || 0) <= Number(p.minQty || 5);
        }).length;

        var catOpts = '<option value="ALL">جميع التصنيفات</option>' + d.productCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
        var brandOpts = '<option value="ALL">جميع الماركات</option>' + d.productBrands.map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('');
        var suppOpts = '<option value="ALL">جميع الموردين</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('');
        var whOpts = (d.warehouses || [{ name: 'المخزن الرئيسي' }]).map(function (w) { return '<option value="' + w.name + '">' + w.name + '</option>'; }).join('');
        var unitOptsHtml = d.customUnits.map(function (u) { return '<option value="' + u + '">' + u + '</option>'; }).join('');

        container.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h2 class="page-title">📦 إدارة الأصناف والمخزون (IAS 2 + الوحدات المتعددة)</h2>' +
              '<div style="font-size:.82rem;color:#64748b;">توليد تلقائي للأكواد، تقييم المخزون (المتوسط المرجح / FIFO)، وحدات قياس متعددة، وحد إعادة الطلب</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<button type="button" id="btnProAddItem" class="btn btn-primary">+ إضافة صنف جديد</button>' +
              '<button type="button" id="btnProGroups" class="btn btn-info">🗂️ إضافة تصنيف</button>' +
              '<button type="button" id="btnProAddUnit" class="btn btn-light">⚖️ إضافة وحدة</button>' +
              '<button type="button" id="btnProAnalytics" class="btn btn-light">📈 تقارير المخزون</button>' +
              '<button type="button" id="btnProBarcodePrint" class="btn btn-light">🏷️ طباعة باركود</button>' +
            '</div>' +
          '</div>' +

          /* بطاقات مؤشرات المخزون */
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
            '<div class="card" style="margin:0;border-right:4px solid #0284c7;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي الأصناف المسجلة</div><div style="font-size:1.25rem;font-weight:900;color:#0284c7;margin-top:4px;">' + cntAll + ' صنف</div></div>' +
            '<div class="card" style="margin:0;border-right:4px solid #10b981;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">إجمالي الأرصدة (الوحدة الأساسية)</div><div style="font-size:1.25rem;font-weight:900;color:#059669;margin-top:4px;">' + totQty + ' وحدة</div></div>' +
            '<div class="card" style="margin:0;border-right:4px solid #6366f1;"><div style="font-size:.78rem;color:#64748b;font-weight:700;">تقييم المخزون المحاسبي</div><div style="font-size:1.25rem;font-weight:900;color:#4f46e5;margin-top:4px;">' + totCostVal.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div class="card" style="margin:0;border-right:4px solid ' + (lowCount > 0 ? '#ef4444' : '#10b981') + ';"><div style="font-size:.78rem;color:#64748b;font-weight:700;">أصناف وصلت لحد الطلب</div><div style="font-size:1.25rem;font-weight:900;color:' + (lowCount > 0 ? '#dc2626' : '#059669') + ';margin-top:4px;">' + lowCount + ' صنف</div></div>' +
          '</div>' +

          /* بطاقة إضافة / تعديل الصنف المتكاملة */
          '<div id="proItemFormCard" style="display:none;margin-bottom:18px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;background:#fff;padding:12px 18px;border-radius:10px;border:2px solid var(--primary);margin-bottom:14px;">' +
              '<h3 style="margin:0;color:var(--primary-dark);" id="proFormHeading">➕ إضافة صنف جديد</h3>' +
              '<div style="display:flex;gap:8px;">' +
                '<button type="button" id="btnPiSave" class="btn btn-primary">💾 حفظ واعتماد الصنف</button>' +
                '<button type="button" class="btn btn-light" onclick="document.getElementById(\'proItemFormCard\').style.display=\'none\'">✖ إلغاء</button>' +
              '</div>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
              /* البطاقة 1: البيانات الأساسية والتصنيف والأكواد */
              '<div class="card" style="margin:0;">' +
                '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">📦 البيانات الأساسية والتصنيف والأكواد</h4>' +
                '<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:10px;margin-bottom:10px;">' +
                  '<div><label style="font-size:.78rem;font-weight:700;">اسم الصنف *</label><input id="piName" class="form-control" placeholder="أدخل اسم الصنف"></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">الكود التلقائي (SKU)</label><div style="display:flex;gap:4px;"><input id="piCode" class="form-control" readonly style="background:#f8fafc;font-weight:800;"><button type="button" id="btnGenSku" class="btn btn-light" style="padding:0 10px;">🔄</button></div></div>' +
                '</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
                  '<div><label style="font-size:.78rem;font-weight:700;">تصنيف الصنف</label><div style="display:flex;gap:4px;"><select id="piCat" class="form-control">' + d.productCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('') + '</select><button type="button" id="btnQuickAddCat" class="btn btn-light" style="padding:0 10px;" title="إضافة تصنيف">+</button></div></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">الماركة / العلامة</label><select id="piBrand" class="form-control">' + d.productBrands.map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('') + '</select></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">نوع البند</label><select id="piType" class="form-control"><option value="product">منتج مخزني</option><option value="service">خدمة (غير مخزنية)</option><option value="bundle">منتج مجمّع (BOM)</option></select></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">الباركود التلقائي / قارئ</label><div style="display:flex;gap:4px;"><input id="piBarcode" class="form-control"><button type="button" id="btnGenBc" class="btn btn-light" style="padding:0 10px;">🔄</button></div></div>' +
                '</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
                  '<div><label style="font-size:.78rem;font-weight:700;">المورد الافتراضي</label><select id="piSupp" class="form-control"><option value="">-- بدون --</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('') + '</select></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">حالة الصنف</label><select id="piStatus" class="form-control"><option value="active">نشط</option><option value="inactive">موقوف مؤقتاً</option></select></div>' +
                '</div>' +
              '</div>' +

              /* البطاقة 2: نظام الوحدات المتعددة (وحدة صغرى + وحدة كبرى) */
              '<div class="card" style="margin:0;">' +
                '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">⚖️ نظام الوحدات المتعددة (Multi-UOM)</h4>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
                  '<div><label style="font-size:.78rem;font-weight:700;">الوحدة الأساسية (الصغرى) *</label><select id="piBaseUnit" class="form-control">' + unitOptsHtml + '</select></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">الوحدة الكبرى (التعبئة/الشراء)</label><select id="piMajorUnit" class="form-control"><option value="">-- بدون وحدة كبرى --</option>' + unitOptsHtml + '</select></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">معامل التحويل (كم وحدة صغرى بالكبرى؟)</label><input id="piConvFactor" type="number" class="form-control" value="1" min="1" step="0.001"></div>' +
                  '<div><label style="font-size:.78rem;font-weight:700;">وحدة التعامل الافتراضية</label><select id="piDefaultSaleUnit" class="form-control"><option value="base">الوحدة الصغرى (الأساسية)</option><option value="major">الوحدة الكبرى</option></select></div>' +
                '</div>' +
                '<div id="uomFormulaPreview" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;padding:10px 12px;border-radius:8px;font-size:.82rem;font-weight:700;">' +
                  'ℹ️ معادلة التحويل: 1 وحدة كبرى = 1 وحدة صغرى' +
                '</div>' +
              '</div>' +
            '</div>' +

            /* البطاقة 3: التسعير والمعيار المحاسبي للتقييم (IAS 2) وحد الطلب */
            '<div class="card" style="margin-bottom:0;">' +
              '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">🏛️ المعيار المحاسبي للتقييم (IAS 2) والتسعير وحد الطلب</h4>' +
              '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:10px;">' +
                '<div><label style="font-size:.78rem;font-weight:700;">سياسة تقييم المخزون (IAS 2) *</label><select id="piValuation" class="form-control" style="font-weight:700;color:#059669;"><option value="WAC">المتوسط المرجح للتكلفة (WAC)</option><option value="FIFO">الوارد أولاً يُصرف أولاً (FIFO)</option></select></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;">تكلفة الشراء (للوحدة الصغرى)</label><input id="piCost" type="number" class="form-control" value="0" step="0.0001"></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;">سعر البيع (للوحدة الصغرى) *</label><input id="piSell" type="number" class="form-control" value="0" step="0.01"></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;">سعر بيع الوحدة الكبرى (تلقائي/يدوي)</label><input id="piMajorSell" type="number" class="form-control" value="0" step="0.01"></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;">المخزن الافتراضي</label><select id="piWh" class="form-control">' + whOpts + '</select></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الافتتاحي (بالوحدة الصغرى)</label><input id="piQty" type="number" class="form-control" value="0" step="0.001"></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;color:#dc2626;">حد إعادة الطلب (Reorder Level) *</label><input id="piMin" type="number" class="form-control" value="5" step="0.001"></div>' +
                '<div><label style="font-size:.78rem;font-weight:700;">ملاحظات</label><input id="piNotes" class="form-control" placeholder="ملاحظات الصنف..."></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          /* صندوق البحث والفلترة المتقدمة */
          '<div class="card">' +
            '<div style="font-weight:800;font-size:.86rem;color:#475569;margin-bottom:10px;">🔍 بحث وفلترة متقدمة</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">البحث بكلمة مفتاحية</label><input id="fpKey" class="form-control" placeholder="أدخل الاسم أو الكود..."></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><select id="fpCat" class="form-control">' + catOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">الماركة</label><select id="fpBrand" class="form-control">' + brandOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">الباركود</label><input id="fpBarcode" class="form-control" placeholder="رقم الباركود"></div>' +
            '</div>' +
            '<div id="fpExtraRow" style="display:none;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">حالة التوفر وحد الطلب</label><select id="fpStockStatus" class="form-control"><option value="ALL">الكل</option><option value="in">متوفر بالمخزن</option><option value="low">وصل لحد إعادة الطلب</option><option value="out">نفد الرصيد (0)</option></select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">المورد</label><select id="fpSupp" class="form-control">' + suppOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">السعر من</label><input id="fpMinPrice" type="number" class="form-control" placeholder="0"></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">السعر إلى</label><input id="fpMaxPrice" type="number" class="form-control" placeholder="99999"></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" id="btnToggleAdvFilter" class="btn btn-light" style="font-size:.8rem;">⚙️ بحث متقدم</button>' +
              '<div style="display:flex;gap:8px;">' +
                '<button type="button" id="btnResetProFilters" class="btn btn-light" style="font-size:.8rem;">إلغاء الفلتر</button>' +
                '<button type="button" id="btnApplyProFilters" class="btn btn-primary" style="font-size:.8rem;">بحث</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* تبويبات التصفية السريعة */
          '<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
            '<button type="button" class="btn ' + (activeTab === 'ALL' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="ALL">الكل (' + cntAll + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'product' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="product">المنتجات (' + cntProd + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'service' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="service">الخدمات (' + cntServ + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'bundle' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="bundle">المنتجات المجمّعة (' + cntBund + ')</button>' +
          '</div>' +

          /* قائمة الأصناف */
          '<div id="proItemsListWrap"></div>';

        // تحديث معادلة الوحدات وسعر الوحدة الكبرى تلقائياً
        function syncUomPreview() {
          var bUnit = document.getElementById('piBaseUnit').value;
          var mUnit = document.getElementById('piMajorUnit').value;
          var factor = Math.max(1, Number(document.getElementById('piConvFactor').value || 1));
          var baseSell = Number(document.getElementById('piSell').value || 0);
          var box = document.getElementById('uomFormulaPreview');

          if (!mUnit) {
            box.innerHTML = 'ℹ️ التعامل بوحدة واحدة فقط: <b>' + bUnit + '</b>';
            document.getElementById('piMajorSell').value = baseSell.toFixed(2);
          } else {
            box.innerHTML = '✅ معادلة التحويل المعتمدة: <b>1 ' + mUnit + ' = ' + factor + ' ' + bUnit + '</b>';
            document.getElementById('piMajorSell').value = (baseSell * factor).toFixed(2);
          }
        }

        ['piBaseUnit', 'piMajorUnit', 'piConvFactor', 'piSell'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) {
            el.onchange = syncUomPreview;
            el.oninput = syncUomPreview;
          }
        });

        document.getElementById('btnGenSku').onclick = function () {
          document.getElementById('piCode').value = generateNextSkuAndBarcode().sku;
        };
        document.getElementById('btnGenBc').onclick = function () {
          document.getElementById('piBarcode').value = generateNextSkuAndBarcode().barcode;
        };
        document.getElementById('btnQuickAddCat').onclick = function () {
          var nc = prompt('أدخل اسم التصنيف الجديد:');
          if (nc && nc.trim()) {
            d.productCategories.push(nc.trim());
            appRef.saveDB(true);
            var sel = document.getElementById('piCat');
            var opt = document.createElement('option');
            opt.value = nc.trim(); opt.textContent = nc.trim(); opt.selected = true;
            sel.appendChild(opt);
          }
        };

        function drawFilteredItems() {
          var key = (document.getElementById('fpKey').value || '').toLowerCase();
          var cat = document.getElementById('fpCat').value;
          var br = document.getElementById('fpBrand').value;
          var bc = (document.getElementById('fpBarcode').value || '').toLowerCase();
          var st = document.getElementById('fpStockStatus').value;
          var sp = document.getElementById('fpSupp').value;
          var minP = Number(document.getElementById('fpMinPrice').value || 0);
          var maxP = Number(document.getElementById('fpMaxPrice').value || 0);

          var list = d.products.filter(function (p) {
            var tp = p.itemType || 'product';
            if (activeTab !== 'ALL' && tp !== activeTab) return false;
            if (cat !== 'ALL' && (p.category || 'عام') !== cat) return false;
            if (br !== 'ALL' && (p.brand || 'بدون ماركة') !== br) return false;
            if (sp !== 'ALL' && (p.supplier || '') !== sp) return false;
            if (bc && (p.barcode || '').toLowerCase().indexOf(bc) === -1) return false;
            if (key && ((p.name || '') + ' ' + (p.code || '') + ' ' + (p.barcode || '')).toLowerCase().indexOf(key) === -1) return false;
            var q = Number(p.qty || 0);
            if (st === 'out' && q > 0) return false;
            if (st === 'in' && q <= 0) return false;
            if (st === 'low' && q > Number(p.minQty || 5)) return false;
            var sell = Number(p.sellPrice || 0);
            if (minP > 0 && sell < minP) return false;
            if (maxP > 0 && sell > maxP) return false;
            return true;
          });

          document.getElementById('proItemsListWrap').innerHTML = list.length ? list.map(function (p) {
            var realIdx = d.products.indexOf(p);
            var q = Number(p.qty || 0);
            var minQ = Number(p.minQty || 5);
            var isService = (p.itemType === 'service');
            var bUnit = p.baseUnit || p.unit || 'قطعة';
            var mUnit = p.majorUnit || '';
            var factor = Number(p.convFactor || 1);
            var valMethod = p.valuationMethod || 'WAC';
            var hasMoves = hasProductTransactions(d, p);

            // حساب الرصيد بالوحدة الكبرى والصغرى معاً
            var qtyDisplay = q + ' ' + bUnit;
            if (mUnit && factor > 1 && q > 0) {
              var majorCount = Math.floor(q / factor);
              var remMinor = Number((q % factor).toFixed(3));
              qtyDisplay += ' (' + majorCount + ' ' + mUnit + (remMinor > 0 ? ' + ' + remMinor + ' ' + bUnit : '') + ')';
            }

            var statusHtml = isService
              ? '<span class="badge badge-blue">خدمة نشطة</span>'
              : (q <= 0
                  ? '<span class="badge badge-red">نفد الرصيد (0)</span>'
                  : (q <= minQ
                      ? '<span class="badge badge-amber">⚠️ حد الطلب: ' + qtyDisplay + '</span>'
                      : '<span class="badge badge-green">متاح: ' + qtyDisplay + '</span>'));

            return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;margin-bottom:10px;">' +
              '<div>' +
                '<div style="font-size:1rem;font-weight:800;color:#0f172a;">' + p.name +
                  ' <span class="badge badge-blue" style="margin-right:6px;">' + (p.code || ('PRD-' + (realIdx + 101))) + '</span>' +
                  ' <span class="badge ' + (valMethod === 'FIFO' ? 'badge-amber' : 'badge-green') + '" style="font-size:.7rem;">' + (valMethod === 'FIFO' ? 'FIFO' : 'المتوسط المرجح WAC') + '</span>' +
                '</div>' +
                '<div style="font-size:.78rem;color:#64748b;margin-top:4px;">' +
                  'التصنيف: <b>' + (p.category || 'عام') + '</b> | الوحدة: <b>' + bUnit + (mUnit ? (' / ' + mUnit + ' (' + factor + ')') : '') + '</b> | حد الطلب: <b>' + minQ + '</b> | باركود: <code>' + (p.barcode || '-') + '</code>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:18px;">' +
                '<div style="text-align:center;">' + statusHtml + '</div>' +
                '<div style="text-align:left;line-height:1.35;">' +
                  '<div style="font-weight:900;font-size:.98rem;color:#059669;">' + Number(p.sellPrice || 0).toFixed(2) + ' ' + cur + ' / ' + bUnit + '</div>' +
                  (mUnit && factor > 1 ? '<div style="font-size:.76rem;color:#2563eb;font-weight:700;">' + Number(p.majorSellPrice || (p.sellPrice * factor)).toFixed(2) + ' ' + cur + ' / ' + mUnit + '</div>' : '') +
                  '<div style="font-size:.74rem;color:#64748b;">التكلفة المحاسبية: ' + Number(p.costPrice || 0).toFixed(2) + ' ' + cur + '</div>' +
                '</div>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button type="button" class="btn btn-light" style="padding:5px 9px;font-size:.76rem;" title="كارت الصنف" onclick="Korvexa.navigate(\'stock_card\')">📊</button>' +
                  '<button type="button" class="btn btn-info" style="padding:5px 9px;font-size:.76rem;" data-pedit="' + realIdx + '">✏️ تعديل</button>' +
                  '<button type="button" class="btn btn-danger" style="padding:5px 9px;font-size:.76rem;' + (hasMoves ? 'opacity:0.45;' : '') + '" title="' + (hasMoves ? 'مقفل: له حركات سابقة' : 'حذف الصنف') + '" data-pdel="' + realIdx + '">🗑️</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('') : '<div class="card" style="text-align:center;padding:30px;color:#64748b;">لا توجد منتجات أو خدمات مطابقة لخيارات البحث.</div>';

          // تعديل صنف
          document.querySelectorAll('[data-pedit]').forEach(function (b) {
            b.onclick = function () {
              editIdx = Number(b.getAttribute('data-pedit'));
              var p = d.products[editIdx];
              document.getElementById('proFormHeading').textContent = '✏️ تعديل بيانات الصنف: ' + p.name;
              document.getElementById('piName').value = p.name;
              document.getElementById('piType').value = p.itemType || 'product';
              document.getElementById('piCode').value = p.code || generateNextSkuAndBarcode().sku;
              document.getElementById('piBarcode').value = p.barcode || '';
              document.getElementById('piCat').value = p.category || 'عام';
              document.getElementById('piBrand').value = p.brand || 'بدون ماركة';
              document.getElementById('piSupp').value = p.supplier || '';
              document.getElementById('piStatus').value = p.status || 'active';
              document.getElementById('piBaseUnit').value = p.baseUnit || p.unit || 'قطعة';
              document.getElementById('piMajorUnit').value = p.majorUnit || '';
              document.getElementById('piConvFactor').value = p.convFactor || 1;
              document.getElementById('piDefaultSaleUnit').value = p.defaultSaleUnit || 'base';
              document.getElementById('piValuation').value = p.valuationMethod || 'WAC';
              document.getElementById('piSell').value = p.sellPrice || 0;
              document.getElementById('piCost').value = p.costPrice || 0;
              document.getElementById('piMajorSell').value = p.majorSellPrice || 0;
              document.getElementById('piQty').value = p.qty || 0;
              document.getElementById('piMin').value = p.minQty || 5;
              document.getElementById('piNotes').value = p.notes || '';
              syncUomPreview();
              document.getElementById('proItemFormCard').style.display = 'block';
              window.scrollTo({ top: 0, behavior: 'smooth' });
            };
          });

          // حذف صنف (ممنوع إذا كان له أي حركة سابقة)
          document.querySelectorAll('[data-pdel]').forEach(function (b) {
            b.onclick = function () {
              var idx = Number(b.getAttribute('data-pdel'));
              var targetProd = d.products[idx];
              if (hasProductTransactions(d, targetProd)) {
                alert('⛔ لا يمكن حذف الصنف [' + targetProd.name + '] لوجود حركات مخزنية أو فواتير مبيعات/مشتريات سابقة مرتبطة به وفقاً للمعايير المحاسبية!\n\nيمكنك تعديل بياناته أو تغيير حالته إلى "موقوف مؤقتاً".');
                return;
              }
              if (!confirm('تأكيد حذف الصنف [' + targetProd.name + ']؟ (لا توجد له أي حركات سابقة)')) return;
              d.products.splice(idx, 1);
              appRef.saveDB();
              renderProductsScreen();
            };
          });
        }

        // فتح نموذج إضافة صنف جديد
        document.getElementById('btnProAddItem').onclick = function () {
          editIdx = -1;
          var autoIds = generateNextSkuAndBarcode();
          document.getElementById('proFormHeading').textContent = '➕ إضافة صنف جديد';
          document.getElementById('piName').value = '';
          document.getElementById('piCode').value = autoIds.sku;
          document.getElementById('piBarcode').value = autoIds.barcode;
          document.getElementById('piMajorUnit').value = '';
          document.getElementById('piConvFactor').value = 1;
          document.getElementById('piSell').value = 0;
          document.getElementById('piCost').value = 0;
          document.getElementById('piMajorSell').value = 0;
          document.getElementById('piQty').value = 0;
          document.getElementById('piMin').value = 5;
          syncUomPreview();
          document.getElementById('proItemFormCard').style.display = 'block';
          document.getElementById('piName').focus();
        };

        // حفظ الصنف الجديد أو التعديل
        document.getElementById('btnPiSave').onclick = function () {
          var nm = document.getElementById('piName').value.trim();
          if (!nm) { alert('يرجى إدخال اسم الصنف'); return; }

          var autoIds = generateNextSkuAndBarcode();
          var baseUnit = document.getElementById('piBaseUnit').value;
          var majorUnit = document.getElementById('piMajorUnit').value;
          var convFactor = majorUnit ? Math.max(1, Number(document.getElementById('piConvFactor').value || 1)) : 1;
          var costVal = Number(document.getElementById('piCost').value || 0);
          var sellVal = Number(document.getElementById('piSell').value || 0);
          var qtyVal = Number(document.getElementById('piQty').value || 0);
          var valMethod = document.getElementById('piValuation').value;

          var existing = (editIdx >= 0 && d.products[editIdx]) ? d.products[editIdx] : null;
          var obj = {
            id: existing ? existing.id : ('p_' + Date.now().toString(36)),
            name: nm,
            itemType: document.getElementById('piType').value,
            code: document.getElementById('piCode').value.trim() || autoIds.sku,
            barcode: document.getElementById('piBarcode').value.trim() || autoIds.barcode,
            category: document.getElementById('piCat').value,
            brand: document.getElementById('piBrand').value,
            supplier: document.getElementById('piSupp').value,
            status: document.getElementById('piStatus').value,
            unit: baseUnit,
            baseUnit: baseUnit,
            majorUnit: majorUnit,
            convFactor: convFactor,
            defaultSaleUnit: document.getElementById('piDefaultSaleUnit').value,
            valuationMethod: valMethod,
            costPrice: costVal,
            wacCost: existing ? (existing.wacCost || costVal) : costVal,
            fifoLayers: existing ? (existing.fifoLayers || []) : (qtyVal > 0 ? [{ date: new Date().toISOString().slice(0, 10), qty: qtyVal, cost: costVal }] : []),
            sellPrice: sellVal,
            majorSellPrice: Number(document.getElementById('piMajorSell').value || (sellVal * convFactor)),
            qty: qtyVal,
            minQty: Number(document.getElementById('piMin').value || 5),
            notes: document.getElementById('piNotes').value.trim()
          };

          if (editIdx >= 0) d.products[editIdx] = obj;
          else d.products.unshift(obj);

          appRef.saveDB();
          renderProductsScreen();
        };

        document.getElementById('btnToggleAdvFilter').onclick = function () {
          var r = document.getElementById('fpExtraRow');
          r.style.display = (r.style.display === 'none') ? 'grid' : 'none';
        };
        document.getElementById('btnApplyProFilters').onclick = drawFilteredItems;
        document.getElementById('fpKey').oninput = drawFilteredItems;
        document.getElementById('fpCat').onchange = drawFilteredItems;
        document.getElementById('fpBrand').onchange = drawFilteredItems;
        document.getElementById('btnResetProFilters').onclick = function () {
          document.getElementById('fpKey').value = '';
          document.getElementById('fpCat').value = 'ALL';
          document.getElementById('fpBrand').value = 'ALL';
          document.getElementById('fpBarcode').value = '';
          document.getElementById('fpStockStatus').value = 'ALL';
          document.getElementById('fpSupp').value = 'ALL';
          document.getElementById('fpMinPrice').value = '';
          document.getElementById('fpMaxPrice').value = '';
          drawFilteredItems();
        };

        container.querySelectorAll('.pro-tab').forEach(function (t) {
          t.onclick = function () { activeTab = t.getAttribute('data-ptab'); renderProductsScreen(); };
        });

        document.getElementById('btnProGroups').onclick = function () {
          var newCat = prompt('أضف اسم تصنيف جديد للأصناف (التصنيفات الحالية: ' + d.productCategories.join('، ') + '):');
          if (newCat && newCat.trim()) { d.productCategories.push(newCat.trim()); appRef.saveDB(); renderProductsScreen(); }
        };

        document.getElementById('btnProAddUnit').onclick = function () {
          var newU = prompt('أضف اسم وحدة قياس جديدة (الوحدات الحالية: ' + d.customUnits.join('، ') + '):');
          if (newU && newU.trim()) { d.customUnits.push(newU.trim()); appRef.saveDB(); renderProductsScreen(); }
        };

        document.getElementById('btnProAnalytics').onclick = function () { appRef.navigate('rep_sec_inventory'); };

        document.getElementById('btnProBarcodePrint').onclick = function () {
          var html = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">' +
            d.products.slice(0, 24).map(function (p) {
              return '<div style="border:1px dashed #64748b;padding:10px;text-align:center;border-radius:6px;">' +
                '<div style="font-weight:800;font-size:12px;">' + p.name + '</div>' +
                '<div style="font-family:monospace;font-size:15px;letter-spacing:3px;margin:4px 0;">||||| ' + (p.barcode || p.code || '10001') + ' |||||</div>' +
                '<div style="font-weight:900;color:#059669;">' + Number(p.sellPrice || 0).toFixed(2) + ' ' + cur + '</div>' +
              '</div>';
            }).join('') +
          '</div>';
          if (window.KorvexaPrint) window.KorvexaPrint.printHTML('طباعة ملصقات الباركود والأسعار', html);
        };

        drawFilteredItems();
      }

      renderProductsScreen();
    };

    if (app.db && localStorage.getItem('kv_last_route') === 'products') {
      app.navigate('products');
    }
  }

  initProductsPro();
})();
