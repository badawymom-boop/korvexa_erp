/* korvexa-products-pro.js v1.0 — منظومة المنتجات والخدمات والمنتجات المجمعة الاحترافية (فلاتر متقدمة + استيراد/تصدير + باركود + تحليلات) */
(function () {
  'use strict';

  function initProductsPro() {
    var app = window.Korvexa;
    if (!app || app._productsProDone) return;
    app._productsProDone = true;

    app.modules.products = function (container, appRef) {
      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';
      if (!Array.isArray(d.products)) d.products = [];
      d.productCategories = d.productCategories || ['عام', 'خامات', 'منتج تام', 'إلكترونيات', 'مستلزمات'];
      d.productBrands = d.productBrands || ['بدون ماركة', 'محلي', 'مستورد'];

      var activeTab = 'ALL'; // ALL | product | service | bundle
      var editIdx = -1;

      function renderProductsScreen() {
        var cntAll = d.products.length;
        var cntProd = d.products.filter(function (p) { return (p.itemType || 'product') === 'product'; }).length;
        var cntServ = d.products.filter(function (p) { return p.itemType === 'service'; }).length;
        var cntBund = d.products.filter(function (p) { return p.itemType === 'bundle'; }).length;

        var catOpts = '<option value="ALL">جميع التصنيفات</option>' + d.productCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
        var brandOpts = '<option value="ALL">جميع الماركات</option>' + d.productBrands.map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('');
        var suppOpts = '<option value="ALL">جميع الموردين</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('');

        container.innerHTML =
          /* 1. الشريط العلوي للأدوات (مطابق للصورة + أيقونات التحليل والاستيراد والتصدير) */
          '<div class="page-header">' +
            '<h2 class="page-title">📦 المنتجات والخدمات والمنتجات المجمّعة</h2>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<button type="button" id="btnProAddItem" class="btn btn-primary">+ إضافة صنف / خدمة</button>' +
              '<button type="button" id="btnProGroups" class="btn btn-info">🗂️ التصنيفات والماركات</button>' +
              '<button type="button" id="btnProAnalytics" class="btn btn-light" title="تحليلات المخزون والربحية">📈 تحليلات</button>' +
              '<button type="button" id="btnProImport" class="btn btn-light" title="استيراد من CSV / Excel">📥 استيراد</button>' +
              '<button type="button" id="btnProExport" class="btn btn-light" title="تصدير Excel">📤 تصدير</button>' +
              '<button type="button" id="btnProBarcodePrint" class="btn btn-light" title="طباعة ملصقات الباركود">🏷️ باركود</button>' +
            '</div>' +
          '</div>' +

          /* 2. بطاقة إضافة / تعديل صنف شامل (تظهر عند الضغط على + إضافة) */
          '<div id="proItemFormCard" class="card" style="display:none;border:2px solid var(--primary);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;">' +
              '<h3 style="margin:0;color:var(--primary-dark);" id="proFormHeading">➕ إضافة منتج / خدمة جديدة</h3>' +
              '<button type="button" class="btn btn-light" onclick="document.getElementById(\'proItemFormCard\').style.display=\'none\'">✖ إغلاق</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم الصنف / الخدمة *</label><input id="piName" class="form-control" placeholder="اسم المنتج"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">نوع البند</label><select id="piType" class="form-control"><option value="product">منتج مخزني</option><option value="service">خدمة (غير مخزنية)</option><option value="bundle">منتج مجمّع (BOM)</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">كود الصنف (SKU)</label><input id="piCode" class="form-control" placeholder="تلقائي"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الباركود</label><input id="piBarcode" class="form-control" placeholder="امسح أو اكتب الباركود"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">التصنيف</label><select id="piCat" class="form-control">' + d.productCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('') + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الماركة</label><select id="piBrand" class="form-control">' + d.productBrands.map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('') + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">المورد الافتراضي</label><select id="piSupp" class="form-control"><option value="">-- بدون --</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('') + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الوحدة</label><input id="piUnit" class="form-control" value="قطعة"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">سعر البيع *</label><input id="piSell" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">سعر الشراء / التكلفة</label><input id="piCost" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الافتتاحي</label><input id="piQty" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">حد التنبيه للنواقص</label><input id="piMin" type="number" class="form-control" value="5"></div>' +
            '</div>' +
            '<button type="button" id="btnPiSave" class="btn btn-primary" style="padding:9px 24px;">💾 حفظ الصنف واعتماده</button>' +
          '</div>' +

          /* 3. صندوق البحث والفلترة المتقدم (مطابق للصورة) */
          '<div class="card">' +
            '<div style="font-weight:800;font-size:.86rem;color:#475569;margin-bottom:10px;">🔍 بحث وفلترة متقدمة</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">البحث بكلمة مفتاحية</label><input id="fpKey" class="form-control" placeholder="أدخل الاسم أو الكود..."></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><select id="fpCat" class="form-control">' + catOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">الماركة</label><select id="fpBrand" class="form-control">' + brandOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">الباركود</label><input id="fpBarcode" class="form-control" placeholder="رقم الباركود"></div>' +
            '</div>' +
            '<div id="fpExtraRow" style="display:none;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">حالة التوفر</label><select id="fpStockStatus" class="form-control"><option value="ALL">الكل</option><option value="in">متوفر بالمخزن</option><option value="low">قارب على النفاد</option><option value="out">غير متوفر (0)</option></select></div>' +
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

          /* 4. تبويبات التصفية السريعة (المنتجات | الخدمات | المنتجات المجمّعة) */
          '<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
            '<button type="button" class="btn ' + (activeTab === 'ALL' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="ALL">الكل (' + cntAll + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'product' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="product">المنتجات (' + cntProd + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'service' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="service">الخدمات (' + cntServ + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'bundle' ? 'btn-info' : 'btn-light') + ' pro-tab" data-ptab="bundle">المنتجات المجمّعة (' + cntBund + ')</button>' +
          '</div>' +

          /* 5. قائمة الأصناف الاحترافية */
          '<div id="proItemsListWrap"></div>';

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
            var isService = (p.itemType === 'service');
            var statusHtml = isService
              ? '<span class="badge badge-blue">خدمة نشطة</span>'
              : (q > 0 ? '<span class="badge badge-green">متوفر (' + q + ' متاح)</span>' : '<span class="badge badge-red">غير متوفر (0 متاح)</span>');

            return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;margin-bottom:10px;">' +
              '<div>' +
                '<div style="font-size:1rem;font-weight:800;color:#0f172a;">' + p.name + ' <small style="color:#64748b;font-weight:600;">#' + (p.code || ('PRD-' + (realIdx + 1))) + '</small></div>' +
                '<div style="font-size:.78rem;color:#64748b;margin-top:3px;">التصنيف: <b>' + (p.category || 'عام') + '</b> | الماركة: <b>' + (p.brand || 'بدون ماركة') + '</b> | باركود: <code>' + (p.barcode || '-') + '</code></div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:22px;">' +
                '<div style="text-align:center;">' + statusHtml + '</div>' +
                '<div style="text-align:left;line-height:1.3;">' +
                  '<div style="font-weight:900;font-size:.98rem;color:#059669;">' + Number(p.sellPrice || 0).toFixed(2) + ' ' + cur + '</div>' +
                  '<div style="font-size:.75rem;color:#64748b;">التكلفة: ' + Number(p.costPrice || 0).toFixed(2) + ' ' + cur + '</div>' +
                '</div>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button type="button" class="btn btn-light" style="padding:5px 9px;font-size:.76rem;" title="كارت الصنف" onclick="Korvexa.navigate(\'stock_card\')">📊</button>' +
                  '<button type="button" class="btn btn-info" style="padding:5px 9px;font-size:.76rem;" data-pedit="' + realIdx + '">✏️ تعديل</button>' +
                  '<button type="button" class="btn btn-light" style="padding:5px 9px;font-size:.76rem;" data-pclone="' + realIdx + '">📋 نسخ</button>' +
                  '<button type="button" class="btn btn-danger" style="padding:5px 9px;font-size:.76rem;" data-pdel="' + realIdx + '">🗑️</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('') : '<div class="card" style="text-align:center;padding:30px;color:#64748b;">لا توجد منتجات أو خدمات مطابقة لخيارات البحث.</div>';

          document.querySelectorAll('[data-pedit]').forEach(function (b) {
            b.onclick = function () {
              editIdx = Number(b.getAttribute('data-pedit'));
              var p = d.products[editIdx];
              document.getElementById('proFormHeading').textContent = '✏️ تعديل بيانات: ' + p.name;
              document.getElementById('piName').value = p.name;
              document.getElementById('piType').value = p.itemType || 'product';
              document.getElementById('piCode').value = p.code || '';
              document.getElementById('piBarcode').value = p.barcode || '';
              document.getElementById('piCat').value = p.category || 'عام';
              document.getElementById('piBrand').value = p.brand || 'بدون ماركة';
              document.getElementById('piUnit').value = p.unit || 'قطعة';
              document.getElementById('piSell').value = p.sellPrice || 0;
              document.getElementById('piCost').value = p.costPrice || 0;
              document.getElementById('piQty').value = p.qty || 0;
              document.getElementById('piMin').value = p.minQty || 5;
              document.getElementById('proItemFormCard').style.display = 'block';
              window.scrollTo({ top: 0, behavior: 'smooth' });
            };
          });

          document.querySelectorAll('[data-pclone]').forEach(function (b) {
            b.onclick = function () {
              var src = d.products[Number(b.getAttribute('data-pclone'))];
              var copy = JSON.parse(JSON.stringify(src));
              copy.id = 'p_' + Date.now().toString(36);
              copy.name = src.name + ' (نسخة)';
              copy.code = 'PRD-' + (d.products.length + 101);
              d.products.unshift(copy);
              appRef.saveDB();
              renderProductsScreen();
            };
          });

          document.querySelectorAll('[data-pdel]').forEach(function (b) {
            b.onclick = function () {
              if (!confirm('هل تريد حذف هذا الصنف؟')) return;
              d.products.splice(Number(b.getAttribute('data-pdel')), 1);
              appRef.saveDB();
              renderProductsScreen();
            };
          });
        }

        // الأحداث
        document.getElementById('btnProAddItem').onclick = function () {
          editIdx = -1;
          document.getElementById('proFormHeading').textContent = '➕ إضافة منتج / خدمة جديدة';
          document.getElementById('piName').value = '';
          document.getElementById('piCode').value = 'PRD-' + (d.products.length + 101);
          document.getElementById('proItemFormCard').style.display = 'block';
        };

        document.getElementById('btnPiSave').onclick = function () {
          var nm = document.getElementById('piName').value.trim();
          if (!nm) { alert('يرجى إدخال اسم الصنف'); return; }
          var obj = {
            id: (editIdx >= 0 && d.products[editIdx]) ? d.products[editIdx].id : ('p_' + Date.now().toString(36)),
            name: nm,
            itemType: document.getElementById('piType').value,
            code: document.getElementById('piCode').value.trim() || ('PRD-' + (d.products.length + 101)),
            barcode: document.getElementById('piBarcode').value.trim(),
            category: document.getElementById('piCat').value,
            brand: document.getElementById('piBrand').value,
            supplier: document.getElementById('piSupp').value,
            unit: document.getElementById('piUnit').value.trim() || 'قطعة',
            sellPrice: Number(document.getElementById('piSell').value || 0),
            costPrice: Number(document.getElementById('piCost').value || 0),
            qty: Number(document.getElementById('piQty').value || 0),
            minQty: Number(document.getElementById('piMin').value || 5)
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
          t.onclick = function () {
            activeTab = t.getAttribute('data-ptab');
            renderProductsScreen();
          };
        });

        // أزرار الشريط العلوي (التصنيفات، التحليلات، الاستيراد، التصدير، الباركود)
        document.getElementById('btnProGroups').onclick = function () {
          var newCat = prompt('أضف اسم تصنيف جديد للأصناف (التصنيفات الحالية: ' + d.productCategories.join('، ') + '):');
          if (newCat && newCat.trim()) {
            d.productCategories.push(newCat.trim());
            appRef.saveDB();
            renderProductsScreen();
          }
        };

        document.getElementById('btnProAnalytics').onclick = function () { appRef.navigate('reports'); };

        document.getElementById('btnProExport').onclick = function () {
          if (window.KorvexaPrint) {
            window.KorvexaPrint.exportCSV('Korvexa_Products', ['الكود', 'الاسم', 'النوع', 'التصنيف', 'الباركود', 'سعر البيع', 'التكلفة', 'الكمية'],
              d.products.map(function (p) { return [p.code, p.name, p.itemType, p.category, p.barcode, p.sellPrice, p.costPrice, p.qty]; }));
          }
        };

        document.getElementById('btnProImport').onclick = function () {
          var inp = document.createElement('input');
          inp.type = 'file';
          inp.accept = '.csv,.txt';
          inp.onchange = function (e) {
            var file = e.target.files && e.target.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function (ev) {
              var lines = ev.target.result.split(/\r?\n/).slice(1);
              var added = 0;
              lines.forEach(function (ln) {
                var cols = ln.split(',');
                if (cols.length >= 2 && cols[1].trim()) {
                  d.products.push({
                    id: 'p_' + Date.now().toString(36) + added,
                    code: cols[0].trim() || ('PRD-' + (d.products.length + 101)),
                    name: cols[1].replace(/"/g, '').trim(),
                    itemType: 'product',
                    category: (cols[3] || 'عام').replace(/"/g, '').trim(),
                    barcode: (cols[4] || '').replace(/"/g, '').trim(),
                    sellPrice: Number(cols[5] || 0),
                    costPrice: Number(cols[6] || 0),
                    qty: Number(cols[7] || 0)
                  });
                  added++;
                }
              });
              appRef.saveDB();
              appRef.toast('📥 تم استيراد ' + added + ' صنف بنجاح');
              renderProductsScreen();
            };
            reader.readAsText(file);
          };
          inp.click();
        };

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
    // ترقية بطاقة إضافة / تعديل الصنف لتكون مقسمة لـ 4 بطاقات احترافية مترابطة محاسبياً ومخزنياً (مثل الصورة)
  function upgradeProductAddCard() {
    var app = window.Korvexa;
    if (!app || app._prodCardV2Done) return;
    app._prodCardV2Done = true;

    var origProducts = app.modules.products;
    app.modules.products = function (container, appRef) {
      origProducts(container, appRef);
      var d = appRef.db;
      var oldCard = document.getElementById('proItemFormCard');
      if (!oldCard) return;

      var catOpts = (d.productCategories || ['عام']).map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
      var brandOpts = (d.productBrands || ['بدون ماركة']).map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('');
      var suppOpts = '<option value="">اختر مورد</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('');
      var whOpts = (d.warehouses || [{ name: 'المخزن الرئيسي' }]).map(function (w) { return '<option value="' + w.name + '">' + w.name + '</option>'; }).join('');

      oldCard.style.background = 'transparent';
      oldCard.style.border = 'none';
      oldCard.style.padding = '0';

      oldCard.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;background:#fff;padding:12px 18px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<h3 style="margin:0;color:#059669;" id="proFormHeading">➕ إضافة منتج / خدمة جديدة</h3>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="btnPiSave" class="btn btn-primary">💾 حفظ واعتماد الصنف</button>' +
            '<button type="button" class="btn btn-light" onclick="document.getElementById(\'proItemFormCard\').style.display=\'none\'">✖ إلغاء</button>' +
          '</div>' +
        '</div>' +

        /* الصف العلوي: بطاقة تفاصيل البند (يمين) + بطاقة تفاصيل التسعير (يسار) */
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">📦 تفاصيل البند</h4>' +
            '<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">الاسم *</label><input id="piName" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرقم التسلسلي (SKU)</label><input id="piCode" class="form-control" value="PRD-' + (d.products.length + 101) + '"></div>' +
            '</div>' +
            '<div class="form-group"><label style="font-size:.78rem;font-weight:700;">الوصف</label><textarea id="piDesc" class="form-control" rows="2" placeholder="وصف ومواصفات الصنف..."></textarea></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">التصنيف</label><select id="piCat" class="form-control">' + catOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الماركة</label><select id="piBrand" class="form-control">' + brandOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">حساب المبيعات</label><select id="piSalesAcc" class="form-control"><option value="4101">4101 — إيرادات المبيعات</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">حساب تكلفة المبيعات</label><select id="piCogsAcc" class="form-control"><option value="5101">5101 — تكلفة البضاعة المباعة</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">نوع البند والوحدة</label><select id="piType" class="form-control"><option value="product">منتج مخزني (قطعة)</option><option value="service">خدمة (غير مخزنية)</option><option value="bundle">منتج مجمّع (BOM)</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">المورد</label><select id="piSupp" class="form-control">' + suppOpts + '</select></div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">الباركود</label><input id="piBarcode" class="form-control" placeholder="رقم الباركود"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">صورة الصنف</label><input id="piImg" type="file" accept="image/*" class="form-control" style="padding:5px;"></div>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">💰 تفاصيل التسعير وقوائم الأسعار</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">سعر الشراء (التكلفة)</label><input id="piCost" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">سعر البيع الافتراضي *</label><input id="piSell" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الضريبة %</label><input id="piTax" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">أقل سعر بيع مسموح به</label><input id="piMinSell" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">هامش الربح المستهدف %</label><input id="piMargin" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">وحدة القياس</label><input id="piUnit" class="form-control" value="قطعة"></div>' +
            '</div>' +
            '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;">' +
              '<b style="font-size:.8rem;color:#2563eb;">🏷️ التسعير التلقائي حسب قوائم الأسعار:</b>' +
              '<div id="piPriceListsPreview" style="font-size:.78rem;color:#475569;margin-top:4px;">أدخل سعر البيع لحساب أسعار الجملة والموزعين تلقائياً.</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* بطاقة إدارة المخزون */
        '<div class="card" style="margin-bottom:16px;">' +
          '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">🏭 إدارة المخزون</h4>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">المخزن الافتراضي</label><select id="piWh" class="form-control">' + whOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الكمية الافتتاحية بالمخزن</label><input id="piQty" type="number" class="form-control" value="0"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">نبهني عند وصول الكمية إلى أقل من</label><input id="piMin" type="number" class="form-control" value="5"></div>' +
          '</div>' +
        '</div>' +

        /* بطاقة خيارات أكثر */
        '<div class="card">' +
          '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">⚙️ خيارات أكثر</h4>' +
          '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">ملاحظات داخلية</label><input id="piNotes" class="form-control" placeholder="ملاحظات خاصة بالصنف"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">وسوم (Tags)</label><input id="piTags" class="form-control" placeholder="مثال: موسمي، جديد"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الحالة</label><select id="piStatus" class="form-control"><option value="active">نشط</option><option value="inactive">غير نشط</option></select></div>' +
          '</div>' +
        '</div>';

      // حساب أسعار القوائم تلقائياً عند كتابة سعر البيع
      var sellInp = document.getElementById('piSell');
      if (sellInp) {
        sellInp.oninput = function () {
          var base = Number(this.value || 0);
          var pls = d.priceLists || [];
          document.getElementById('piPriceListsPreview').innerHTML = pls.map(function (pl) {
            var pVal = base * (1 - (Number(pl.discountPct || 0) / 100));
            return '• ' + pl.name + ': <b>' + pVal.toFixed(2) + '</b>';
          }).join(' &nbsp;|&nbsp; ');
        };
      }

      // إعادة ربط زر الحفظ بالبطاقة الجديدة
      document.getElementById('btnPiSave').onclick = function () {
        var nm = document.getElementById('piName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم الصنف'); return; }
        d.products.unshift({
          id: 'p_' + Date.now().toString(36),
          name: nm,
          itemType: document.getElementById('piType').value,
          code: document.getElementById('piCode').value.trim() || ('PRD-' + (d.products.length + 101)),
          desc: document.getElementById('piDesc').value.trim(),
          barcode: document.getElementById('piBarcode').value.trim(),
          category: document.getElementById('piCat').value,
          brand: document.getElementById('piBrand').value,
          supplier: document.getElementById('piSupp').value,
          unit: document.getElementById('piUnit').value.trim() || 'قطعة',
          sellPrice: Number(document.getElementById('piSell').value || 0),
          costPrice: Number(document.getElementById('piCost').value || 0),
          minSellPrice: Number(document.getElementById('piMinSell').value || 0),
          taxPct: Number(document.getElementById('piTax').value || 0),
          qty: Number(document.getElementById('piQty').value || 0),
          minQty: Number(document.getElementById('piMin').value || 5),
          status: document.getElementById('piStatus').value
        });
        appRef.saveDB();
        appRef.navigate('products');
      };
    };

    if (app.db && localStorage.getItem('kv_last_route') === 'products') {
      app.navigate('products');
    }
  }
  setTimeout(upgradeProductAddCard, 150);
})();
