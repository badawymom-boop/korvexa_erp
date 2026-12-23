/* korvexa-entities-full.js v1.0 — صفحات المواصفات الكاملة المستقلة لكل كيان (المنتج + العميل + المورد + الموظف) على نمط Odoo */
(function () {
  'use strict';

  function initFullEntityPages() {
    var app = window.Korvexa;
    if (!app || app._fullEntitiesDone) return;
    app._fullEntitiesDone = true;

    // 1. ربط أزرار "+ إضافة جديد" في شاشات (المنتجات، العملاء، الموردين، الموظفين) لفتح الصفحة الشاملة المستقلة
    document.addEventListener('click', function (e) {
      var id = e.target && e.target.id;
      if (id === 'btnProAddItem') { e.stopImmediatePropagation(); app.navigate('product_form_full'); }
      if (id === 'btnToggleNewCust') { e.stopImmediatePropagation(); app.navigate('customer_form_full'); }
      if (id === 'btnToggleNewSupp') { e.stopImmediatePropagation(); app.navigate('supplier_form_full'); }
      if (id === 'btnShowNewEmpForm') { e.stopImmediatePropagation(); app.navigate('employee_form_full'); }
    }, true);

    // =========================================================
    // أ) صفحة مواصفات المنتج / الخدمة الكاملة (product_form_full)
    // =========================================================
    app.modules.product_form_full = function (container, appRef) {
      var d = appRef.db;
      var catOpts = (d.productCategories || ['عام', 'خامات', 'منتج تام']).map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
      var brandOpts = (d.productBrands || ['بدون ماركة', 'محلي', 'مستورد']).map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join('');
      var suppOpts = '<option value="">-- اختر المورد الافتراضي --</option>' + (d.suppliers || []).map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('');
      var whOpts = (d.warehouses || [{ name: 'المخزن الرئيسي' }]).map(function (w) { return '<option value="' + w.name + '">' + w.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📦 بطاقة مواصفات منتج / خدمة جديدة (ملف كامل)</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="fpSaveBtn" class="btn btn-primary">💾 حفظ واعتماد الصنف</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'products\')">← رجوع للمنتجات</button>' +
          '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">1️⃣ البيانات الأساسية والمواصفات الفنية</h4>' +
            '<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم الصنف / الخدمة *</label><input id="fpName" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرقم التسلسلي (SKU)</label><input id="fpCode" class="form-control" value="PRD-' + (d.products.length + 101) + '"></div>' +
            '</div>' +
            '<div class="form-group"><label style="font-size:.78rem;font-weight:700;">الوصف التفصيلي والمواصفات</label><textarea id="fpDesc" class="form-control" rows="2"></textarea></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">نوع البند</label><select id="fpType" class="form-control"><option value="product">منتج مخزني</option><option value="service">خدمة (غير مخزنية)</option><option value="bundle">منتج مجمّع (BOM)</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">التصنيف</label><select id="fpCat" class="form-control">' + catOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الماركة / العلامة التجارية</label><select id="fpBrand" class="form-control">' + brandOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">المورد الافتراضي</label><select id="fpSupp" class="form-control">' + suppOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الباركود الدولي / المحلي</label><input id="fpBarcode" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">وحدة القياس</label><input id="fpUnit" class="form-control" value="قطعة"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">بلد المنشأ / الموديل</label><input id="fpOrigin" class="form-control" placeholder="اختياري"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">صورة الصنف</label><input id="fpImg" type="file" accept="image/*" class="form-control" style="padding:5px;"></div>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">2️⃣ التسعير والضرائب والربط المحاسبي</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">سعر الشراء (التكلفة)</label><input id="fpCost" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">سعر البيع الافتراضي *</label><input id="fpSell" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">أقل سعر بيع مسموح</label><input id="fpMinSell" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">نسبة الضريبة (VAT %)</label><input id="fpTax" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">حساب المبيعات</label><select class="form-control"><option value="4101">4101 — إيرادات المبيعات</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">حساب تكلفة المبيعات</label><select class="form-control"><option value="5101">5101 — تكلفة البضاعة المباعة</option></select></div>' +
            '</div>' +
            '<h4 style="margin:14px 0 8px;border-top:1px solid #f1f5f9;padding-top:10px;">3️⃣ إدارة المخزون والتنبيهات</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">المخزن الافتراضي</label><select id="fpWh" class="form-control">' + whOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الافتتاحي</label><input id="fpQty" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">حد الطلب (تنبيه)</label><input id="fpMin" type="number" class="form-control" value="5"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">4️⃣ خيارات إضافية وملاحظات</h4>' +
          '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;">' +
            '<input id="fpNotes" class="form-control" placeholder="ملاحظات داخلية أو تعليمات التخزين والضمان">' +
            '<input id="fpTags" class="form-control" placeholder="وسوم (Tags)">' +
            '<select id="fpStatus" class="form-control"><option value="active">نشط للبيع والشراء</option><option value="inactive">موقوف مؤقتاً</option></select>' +
          '</div>' +
        '</div>';

      document.getElementById('fpSaveBtn').onclick = function () {
        var nm = document.getElementById('fpName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم الصنف'); return; }
        d.products.unshift({
          id: 'p_' + Date.now().toString(36),
          name: nm,
          itemType: document.getElementById('fpType').value,
          code: document.getElementById('fpCode').value.trim() || ('PRD-' + (d.products.length + 101)),
          desc: document.getElementById('fpDesc').value.trim(),
          category: document.getElementById('fpCat').value,
          brand: document.getElementById('fpBrand').value,
          supplier: document.getElementById('fpSupp').value,
          barcode: document.getElementById('fpBarcode').value.trim(),
          unit: document.getElementById('fpUnit').value.trim() || 'قطعة',
          costPrice: Number(document.getElementById('fpCost').value || 0),
          sellPrice: Number(document.getElementById('fpSell').value || 0),
          minSellPrice: Number(document.getElementById('fpMinSell').value || 0),
          taxPct: Number(document.getElementById('fpTax').value || 0),
          qty: Number(document.getElementById('fpQty').value || 0),
          minQty: Number(document.getElementById('fpMin').value || 5),
          status: document.getElementById('fpStatus').value
        });
        appRef.saveDB();
        appRef.navigate('products');
      };
    };

    // =========================================================
    // ب) صفحة مواصفات العميل الكاملة (customer_form_full)
    // =========================================================
    app.modules.customer_form_full = function (container, appRef) {
      var d = appRef.db;
      var plOpts = (d.priceLists || []).map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
      var catOpts = (d.customerCategories || ['عام']).map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👥 بطاقة بيانات ومواصفات عميل جديد (ملف متكامل)</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="fcSaveBtn" class="btn btn-primary">💾 حفظ ملف العميل</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'customers\')">← رجوع للعملاء</button>' +
          '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">1️⃣ البيانات التجارية والتواصل</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم العميل / الشركة *</label><input id="fcName" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">نوع العميل</label><select id="fcType" class="form-control"><option value="فردي">فردي</option><option value="شركة / مؤسسة">شركة / مؤسسة</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">رقم الهاتف الأساسي *</label><input id="fcPhone" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">رقم واتساب / هاتف بديل</label><input id="fcPhone2" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">البريد الإلكتروني</label><input id="fcEmail" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم الشخص المسؤول</label><input id="fcContactPerson" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرقم الضريبي</label><input id="fcTaxNo" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">السجل التجاري</label><input id="fcCrNo" class="form-control"></div>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">2️⃣ التسعير والحد الائتماني والعناوين المتعددة</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">تصنيف العميل</label><select id="fcCat" class="form-control">' + catOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">قائمة الأسعار الخاصة</label><select id="fcPriceList" class="form-control">' + plOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الحد الائتماني المسموح</label><input id="fcCreditLimit" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الافتتاحي</label><input id="fcBal" type="number" class="form-control" value="0" step="0.01"></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0;">' +
              '<b style="font-size:.82rem;">📍 عناوين التوصيل والفروع:</b>' +
              '<button type="button" id="fcAddAddr" class="btn btn-light" style="padding:3px 9px;font-size:.76rem;">+ عنوان إضافي</button>' +
            '</div>' +
            '<div id="fcAddrWrap" style="display:flex;flex-direction:column;gap:6px;">' +
              '<input class="form-control fc-addr-inp" placeholder="العنوان الرئيسي (المحافظة - المدينة - الشارع)">' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">3️⃣ بوابة دخول العميل على البرنامج (Client Portal)</h4>' +
          '<div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:12px;align-items:center;">' +
            '<label style="font-weight:800;"><input type="checkbox" id="fcPortalChk"> تفعيل حساب دخول للعميل</label>' +
            '<input id="fcPortalUser" class="form-control" placeholder="اسم الدخول للعميل (Username)">' +
            '<input id="fcPortalPass" class="form-control" value="123" placeholder="كلمة المرور">' +
          '</div>' +
        '</div>';

      document.getElementById('fcAddAddr').onclick = function () {
        var inp = document.createElement('input');
        inp.className = 'form-control fc-addr-inp';
        inp.placeholder = 'عنوان فرع / مخزن إضافي';
        document.getElementById('fcAddrWrap').appendChild(inp);
      };

      document.getElementById('fcSaveBtn').onclick = function () {
        var nm = document.getElementById('fcName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم العميل'); return; }
        var addrs = [];
        document.querySelectorAll('.fc-addr-inp').forEach(function (i, idx) {
          if (i.value.trim()) addrs.push({ label: idx === 0 ? 'رئيسي' : ('فرع ' + (idx + 1)), detail: i.value.trim() });
        });
        d.customers.push({
          id: 'c_' + Date.now().toString(36),
          code: 'C-' + (d.customers.length + 101),
          name: nm,
          clientType: document.getElementById('fcType').value,
          phone: document.getElementById('fcPhone').value.trim(),
          email: document.getElementById('fcEmail').value.trim(),
          taxNo: document.getElementById('fcTaxNo').value.trim(),
          category: document.getElementById('fcCat').value,
          priceListId: document.getElementById('fcPriceList').value,
          creditLimit: Number(document.getElementById('fcCreditLimit').value || 0),
          balance: Number(document.getElementById('fcBal').value || 0),
          addresses: addrs,
          portalEnabled: document.getElementById('fcPortalChk').checked,
          portalUser: document.getElementById('fcPortalUser').value.trim(),
          portalPass: document.getElementById('fcPortalPass').value.trim() || '123'
        });
        appRef.saveDB();
        appRef.navigate('customers');
      };
    };

    // =========================================================
    // ج) صفحة مواصفات المورد الكاملة (supplier_form_full)
    // =========================================================
    app.modules.supplier_form_full = function (container, appRef) {
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🤝 بطاقة بيانات ومواصفات مورد جديد (ملف متكامل)</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="fsSaveBtn" class="btn btn-primary">💾 حفظ ملف المورد</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'suppliers\')">← رجوع للموردين</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">' +
          '<div class="card">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">1️⃣ البيانات الأساسية للمورد</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم المورد / الشركة *</label><input id="fsName" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">نوع المورد</label><select id="fsType" class="form-control"><option value="شركة / مصنع">شركة / مصنع</option><option value="مورد فردي">مورد فردي</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الهاتف / واتساب *</label><input id="fsPhone" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">البريد الإلكتروني</label><input id="fsEmail" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرقم الضريبي</label><input id="fsTax" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">العنوان</label><input id="fsAddr" class="form-control"></div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">2️⃣ الشروط المالية والبنكية</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">شروط السداد (أيام)</label><input id="fsTerms" type="number" class="form-control" value="30"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الدائن الافتتاحي</label><input id="fsBal" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div style="grid-column:span 2;"><label style="font-size:.78rem;font-weight:700;">رقم الحساب البنكي / IBAN للمورد</label><input id="fsIban" class="form-control" placeholder="لتحويلات البنوك"></div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('fsSaveBtn').onclick = function () {
        var nm = document.getElementById('fsName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم المورد'); return; }
        d.suppliers.push({
          id: 's_' + Date.now().toString(36),
          code: 'S-' + (d.suppliers.length + 101),
          name: nm,
          vendorType: document.getElementById('fsType').value,
          phone: document.getElementById('fsPhone').value.trim(),
          email: document.getElementById('fsEmail').value.trim(),
          taxNo: document.getElementById('fsTax').value.trim(),
          payTerms: Number(document.getElementById('fsTerms').value || 30),
          balance: Number(document.getElementById('fsBal').value || 0),
          addresses: document.getElementById('fsAddr').value.trim() ? [{ label: 'رئيسي', detail: document.getElementById('fsAddr').value.trim() }] : []
        });
        appRef.saveDB();
        appRef.navigate('suppliers');
      };
    };

    // =========================================================
    // د) صفحة مواصفات الموظف الكاملة (employee_form_full)
    // =========================================================
    app.modules.employee_form_full = function (container, appRef) {
      var d = appRef.db;
      var rolesObj = d.rbacRoles || { admin: { name: 'مدير عام' }, cashier: { name: 'كاشير' }, storekeeper: { name: 'أمين مخزن' }, accountant: { name: 'محاسب' } };
      var roleOpts = Object.keys(rolesObj).map(function (k) { return '<option value="' + k + '">' + rolesObj[k].name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👔 بطاقة ملف ومواصفات موظف جديد (ملف متكامل)</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="feSaveBtn" class="btn btn-primary">💾 حفظ ملف الموظف</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'employees\')">← رجوع للموظفين</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">1️⃣ البيانات الشخصية والمؤهلات</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">الاسم الرباعي *</label><input id="feName" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">رقم الهاتف / واتساب *</label><input id="fePhone" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الرقم القومي / الإقامة</label><input id="feNatId" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الجنسية</label><input id="feNationality" class="form-control" value="مصري"></div>' +
              '<div style="grid-column:span 2;"><label style="font-size:.78rem;font-weight:700;">العنوان بالتفصيل</label><input id="feAddress" class="form-control"></div>' +
            '</div>' +
          '</div>' +
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">2️⃣ العقد والراتب والتأمينات والضرائب</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">القسم</label><input id="feDept" class="form-control" placeholder="المبيعات / الحسابات"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">المسمى الوظيفي</label><input id="feRole" class="form-control"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">نوع العقد</label><select id="feContract" class="form-control"><option value="عقد دائم">عقد دائم</option><option value="عقد محدد المدة">عقد محدد المدة</option><option value="عمالة يومية">عمالة يومية</option></select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">رصيد الإجازات (يوم)</label><input id="feQuota" type="number" class="form-control" value="21"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الراتب الأساسي *</label><input id="feBasic" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">البدلات الثابتة</label><input id="feAllow" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">استقطاع التأمينات</label><input id="feIns" type="number" class="form-control" value="0"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">استقطاع الضرائب</label><input id="feTax" type="number" class="form-control" value="0"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">3️⃣ صلاحيات الدخول للنظام (هل هو مستخدم للبرنامج؟)</h4>' +
          '<div style="display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:10px;align-items:center;">' +
            '<label style="font-weight:800;"><input type="checkbox" id="feIsUser"> تفعيل دخول الموظف</label>' +
            '<input id="feUser" class="form-control" placeholder="اسم الدخول (Username)">' +
            '<input id="fePass" class="form-control" value="123" placeholder="كلمة المرور">' +
            '<select id="feRbac" class="form-control">' + roleOpts + '</select>' +
          '</div>' +
        '</div>';

      document.getElementById('feSaveBtn').onclick = function () {
        var nm = document.getElementById('feName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم الموظف'); return; }
        var isU = document.getElementById('feIsUser').checked;
        var un = document.getElementById('feUser').value.trim();
        d.employees.push({
          id: 'emp_' + Date.now().toString(36),
          name: nm,
          phone: document.getElementById('fePhone').value.trim(),
          natId: document.getElementById('feNatId').value.trim(),
          nationality: document.getElementById('feNationality').value.trim(),
          address: document.getElementById('feAddress').value.trim(),
          dept: document.getElementById('feDept').value.trim() || 'الإدارة',
          role: document.getElementById('feRole').value.trim() || 'موظف',
          contractType: document.getElementById('feContract').value,
          leaveQuota: Number(document.getElementById('feQuota').value || 21),
          basic: Number(document.getElementById('feBasic').value || 0),
          salary: Number(document.getElementById('feBasic').value || 0),
          allow: Number(document.getElementById('feAllow').value || 0),
          insurance: Number(document.getElementById('feIns').value || 0),
          tax: Number(document.getElementById('feTax').value || 0),
          isSysUser: isU,
          username: un
        });
        if (isU && un) {
          d.rbacUsers = d.rbacUsers || [];
          d.rbacUsers.push({ id: 'u_' + Date.now().toString(36), fullName: nm, username: un, password: document.getElementById('fePass').value.trim() || '123', roleKey: document.getElementById('feRbac').value });
        }
        appRef.saveDB();
        appRef.navigate('employees');
      };
    };
  }

  initFullEntityPages();
    // إزالة كبسولة رقم الدعم المكررة من الشريط العلوي نهائياً لإبقائه داخل قائمة الحساب فقط
  function removeHeaderSupportPill() {
    var topbar = document.querySelector('.topbar');
    if (!topbar) return;
    topbar.querySelectorAll('button, a, span, div').forEach(function (el) {
      if (el.id === 'btnHeaderSupport' || (el.classList && el.classList.contains('top-pill') && el.textContent.indexOf('SUP-') !== -1)) {
        el.remove();
      }
    });
  }
  removeHeaderSupportPill();
  var topbarObs = new MutationObserver(removeHeaderSupportPill);
  if (document.body) topbarObs.observe(document.body, { childList: true, subtree: true });

})();
