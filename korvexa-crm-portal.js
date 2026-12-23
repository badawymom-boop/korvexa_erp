/* korvexa-crm-portal.js v1.0 — منظومة العملاء والموردين المتكاملة + قوائم الأسعار + تعدد العناوين + بوابة العميل والمورد + التحليلات المالية */
(function () {
  'use strict';

  function ensureCrmData(app) {
    var d = app.db;
    if (!Array.isArray(d.customers)) d.customers = [];
    if (!Array.isArray(d.suppliers)) d.suppliers = [];
    if (!Array.isArray(d.priceLists)) {
      d.priceLists = [
        { id: 'pl_default', name: 'قائمة الأسعار الافتراضية (قطاعي)', discountPct: 0 },
        { id: 'pl_wholesale', name: 'قائمة أسعار الجملة (خصم 10%)', discountPct: 10 },
        { id: 'pl_dist', name: 'قائمة أسعار الموزعين (خصم 15%)', discountPct: 15 },
        { id: 'pl_vip', name: 'قائمة عملاء VIP (خصم 20%)', discountPct: 20 }
      ];
    }
    if (!Array.isArray(d.customerCategories)) {
      d.customerCategories = ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];
    }
  }

  function initCRMPortal() {
    var app = window.Korvexa;
    if (!app || app._crmPortalInstalled) return;
    app._crmPortalInstalled = true;

    // 1. تحديث قوائم العملاء والموردين في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var custGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_cust'; });
      if (custGrp) {
        custGrp.children = [
          { id: 'customers', title: 'إدارة العملاء والعناوين والأسعار' },
          { id: 'customer_statement', title: 'كشف حساب عميل تفصيلي' },
          { id: 'price_lists', title: 'قوائم الأسعار الخاصة' },
          { id: 'crm_analytics', title: 'التحليلات المالية للعملاء والموردين' },
          { id: 'installments', title: 'الأقساط وجدولة الدفعات' }
        ];
      }
      var suppGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_supp'; });
      if (suppGrp) {
        suppGrp.children = [
          { id: 'suppliers', title: 'إدارة الموردين' },
          { id: 'crm_analytics', title: 'التحليلات المالية للموردين' }
        ];
      }
      origBuildSb();
    };

    // 2. التحقق عند تسجيل الدخول: هل الداخل "عميل" أو "مورد" لفتح بوابته الخاصة فقط؟
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      app.loadDB();
      ensureCrmData(app);
      var d = app.db;

      if (isNewLogin) {
        var u = (app.session.user || '').trim().toLowerCase();
        var p = (document.getElementById('loginPass') && document.getElementById('loginPass').value || '').trim();

        var matchedCust = d.customers.find(function (c) { return c.portalEnabled && c.portalUser && c.portalUser.toLowerCase() === u; });
        if (matchedCust && matchedCust.portalPass === p) {
          app.session.portalType = 'customer';
          app.session.entityId = matchedCust.id;
          app.session.fullName = matchedCust.name + ' (بوابة العميل)';
          localStorage.setItem('kv_cloud_session', JSON.stringify(app.session));
          renderExternalPortal(app, 'customer', matchedCust);
          return;
        }

        var matchedSupp = d.suppliers.find(function (s) { return s.portalEnabled && s.portalUser && s.portalUser.toLowerCase() === u; });
        if (matchedSupp && matchedSupp.portalPass === p) {
          app.session.portalType = 'supplier';
          app.session.entityId = matchedSupp.id;
          app.session.fullName = matchedSupp.name + ' (بوابة المورد)';
          localStorage.setItem('kv_cloud_session', JSON.stringify(app.session));
          renderExternalPortal(app, 'supplier', matchedSupp);
          return;
        }
      } else if (app.session && app.session.portalType === 'customer') {
        var cObj = d.customers.find(function (c) { return c.id === app.session.entityId; });
        if (cObj) { renderExternalPortal(app, 'customer', cObj); return; }
      } else if (app.session && app.session.portalType === 'supplier') {
        var sObj = d.suppliers.find(function (s) { return s.id === app.session.entityId; });
        if (sObj) { renderExternalPortal(app, 'supplier', sObj); return; }
      }

      origEnter(isNewLogin);
    };

    // واجهة بوابة العميل / المورد المعزولة (يرى حركاته وفواتيره ومدفوعاته ومرتجعاته فقط)
    function renderExternalPortal(appRef, type, entity) {
      document.getElementById('loginScreen').style.display = 'none';
      document.getElementById('appShell').style.display = 'flex';
      var sb = document.getElementById('appSidebar');
      if (sb) sb.style.display = 'none';

      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';
      var isCust = (type === 'customer');

      var docs = isCust
        ? d.invoices.filter(function (i) { return i.customerId === entity.id || i.customerName === entity.name; })
        : d.purchases.filter(function (p) { return p.supplier === entity.name; });

      var payments = isCust
        ? d.receipts.filter(function (r) { return r.from === entity.name; })
        : d.expenses.filter(function (e) { return (e.desc || '').indexOf(entity.name) !== -1; });

      var totalAmt = docs.reduce(function (s, x) { return s + Number(x.total || 0); }, 0);
      var totalPaid = isCust
        ? docs.reduce(function (s, x) { return s + Number(x.paid || 0); }, 0) + payments.reduce(function (s, r) { return s + Number(r.amount || 0); }, 0)
        : payments.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);

      var main = document.getElementById('mainContent');
      main.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">' + (isCust ? '👤 بوابة العميل: ' : '🤝 بوابة المورد: ') + entity.name + '</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn-info" onclick="window.print()">🖨️ طباعة كشف حسابي</button>' +
            '<button type="button" class="btn btn-danger" onclick="localStorage.removeItem(\'kv_cloud_session\');location.reload();">🚪 خروج</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:18px;">' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي الفواتير</div><div style="font-size:1.4rem;font-weight:900;color:#2563eb;">' + totalAmt.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي المدفوعات</div><div style="font-size:1.4rem;font-weight:900;color:#059669;">' + totalPaid.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">الرصيد المتبقي الحالي</div><div style="font-size:1.4rem;font-weight:900;color:#dc2626;">' + Number(entity.balance || (totalAmt - totalPaid)).toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>' +
        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">📄 سجل الفواتير والحركات الخاصة بك</h4>' +
          '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' +
          (docs.length ? docs.map(function (iv) {
            var rem = Number(iv.total || 0) - Number(iv.paid || 0);
            return '<tr><td><b>#' + iv.no + '</b></td><td>' + iv.date + '</td><td>' + Number(iv.total).toFixed(2) + '</td><td>' + Number(iv.paid || 0).toFixed(2) + '</td><td><b>' + rem.toFixed(2) + '</b></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد فواتير مسجلة حتى الآن.</td></tr>') +
          '</tbody></table>' +
        '</div>';
    }

    // 3. شاشة إدارة العملاء الشاملة (نوع العميل + تعدد العناوين + قائمة الأسعار + بوابة العميل)
    app.modules.customers = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      var plOpts = d.priceLists.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
      var catOpts = d.customerCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👥 منظومة إدارة العملاء وقوائم الأسعار والبوابة</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnToggleNewCust" class="btn btn-primary">+ إضافة عميل جديد (ملف كامل)</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'crm_analytics\')">📊 التحليلات المالية للعملاء</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'price_lists\')">🏷️ قوائم الأسعار</button>' +
          '</div>' +
        '</div>' +

        /* نموذج إنشاء ملف عميل شامل */
        '<div id="custFullCard" class="card" style="display:none;border:2px solid var(--primary);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;">' +
            '<h3 style="margin:0;color:var(--primary-dark);">📋 بطاقة بيانات العميل والعناوين وقائمة الأسعار</h3>' +
            '<button type="button" class="btn btn-light" onclick="document.getElementById(\'custFullCard\').style.display=\'none\'">✖ إغلاق</button>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">اسم العميل / الشركة *</label><input id="cfName" class="form-control" placeholder="الاسم بالكامل"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">نوع العميل</label><select id="cfType" class="form-control"><option value="فردي">فردي</option><option value="شركة / مؤسسة">شركة / مؤسسة</option></select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">تصنيف العميل</label><select id="cfCat" class="form-control">' + catOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">قائمة الأسعار الخاصة</label><select id="cfPriceList" class="form-control">' + plOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">رقم الهاتف / واتساب *</label><input id="cfPhone" class="form-control" placeholder="010xxxxxxxx"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">البريد الإلكتروني</label><input id="cfEmail" class="form-control" placeholder="client@mail.com"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الرقم الضريبي (للشركات)</label><input id="cfTaxNo" class="form-control" placeholder="اختياري"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الافتتاحي</label><input id="cfBal" type="number" class="form-control" value="0" step="0.01"></div>' +
          '</div>' +

          /* تعدد العناوين للعميل */
          '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
              '<b style="font-size:.86rem;">📍 عناوين التوصيل والفروع الخاصة بالعميل (يمكن إضافة أكثر من عنوان):</b>' +
              '<button type="button" id="btnAddAddrRow" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;">+ إضافة عنوان آخر</button>' +
            '</div>' +
            '<div id="custAddressesList" style="display:flex;flex-direction:column;gap:8px;">' +
              '<div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;"><input class="form-control ca-label" value="العنوان الرئيسي" placeholder="تسمية العنوان (مثال: المخزن)"><input class="form-control ca-detail" placeholder="المحافظة - المدينة - الشارع بالتفصيل"></div>' +
            '</div>' +
          '</div>' +

          /* بوابة دخول العميل للبرنامج */
          '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;margin-bottom:14px;">' +
            '<label style="font-weight:800;color:#1e40af;font-size:.86rem;display:flex;align-items:center;gap:8px;cursor:pointer;">' +
              '<input type="checkbox" id="cfPortalEnabled" style="width:16px;height:16px;">' +
              '<span>🌐 تفعيل دخول العميل على البرنامج (بوابة العميل لمتابعة فواتيره ومدفوعاته وكشف حسابه فقط)</span>' +
            '</label>' +
            '<div id="cfPortalFields" style="display:none;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم دخول العميل (Username)</label><input id="cfPortalUser" class="form-control" placeholder="مثال: client101"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">كلمة المرور للعميل</label><input id="cfPortalPass" class="form-control" value="123"></div>' +
            '</div>' +
          '</div>' +

          '<button type="button" id="btnSaveFullCust" class="btn btn-primary" style="padding:10px 24px;">💾 حفظ ملف العميل بالكامل</button>' +
        '</div>' +

        /* جدول العملاء */
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>الكود</th><th>العميل والنوع</th><th>التصنيف وقائمة الأسعار</th><th>العناوين والهاتف</th><th>بوابة العميل</th><th>الرصيد</th><th>حذف</th></tr></thead><tbody>' +
          (d.customers.length ? d.customers.map(function (c, idx) {
            var pl = d.priceLists.find(function (x) { return x.id === c.priceListId; });
            var addrs = Array.isArray(c.addresses) ? c.addresses : [];
            return '<tr>' +
              '<td><b>' + (c.code || ('C-' + (idx + 101))) + '</b></td>' +
              '<td><b>' + c.name + '</b><br><span class="badge badge-blue">' + (c.clientType || 'فردي') + '</span></td>' +
              '<td>' + (c.category || 'عام') + '<br><small style="color:#059669;font-weight:700;">🏷️ ' + (pl ? pl.name : 'الافتراضية') + '</small></td>' +
              '<td>' + (c.phone || '-') + '<br><small style="color:#64748b;">📍 ' + (addrs.length ? addrs.length + ' عنوان مسجل' : 'بدون عنوان') + '</small></td>' +
              '<td>' + (c.portalEnabled ? '<span class="badge badge-green">مفعّلة (' + c.portalUser + ')</span>' : '<span class="badge badge-amber">غير مفعّلة</span>') + '</td>' +
              '<td><b style="color:' + (Number(c.balance || 0) > 0 ? '#dc2626' : '#059669') + ';">' + Number(c.balance || 0).toFixed(2) + '</b></td>' +
              '<td><button type="button" class="btn btn-danger" style="padding:3px 8px;" data-delc="' + idx + '">🗑️</button></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">لا يوجد عملاء مسجلون. اضغط "+ إضافة عميل جديد" للبدء.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('btnToggleNewCust').onclick = function () {
        var card = document.getElementById('custFullCard');
        card.style.display = card.style.display === 'none' ? 'block' : 'none';
      };

      document.getElementById('btnAddAddrRow').onclick = function () {
        var row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:1fr 2fr;gap:8px;';
        row.innerHTML = '<input class="form-control ca-label" placeholder="تسمية العنوان (مثال: فرع 2)"><input class="form-control ca-detail" placeholder="تفاصيل العنوان">';
        document.getElementById('custAddressesList').appendChild(row);
      };

      document.getElementById('cfPortalEnabled').onchange = function () {
        document.getElementById('cfPortalFields').style.display = this.checked ? 'grid' : 'none';
      };

      document.getElementById('btnSaveFullCust').onclick = function () {
        var nm = document.getElementById('cfName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم العميل'); return; }

        var addrs = [];
        document.querySelectorAll('#custAddressesList > div').forEach(function (r) {
          var lbl = r.querySelector('.ca-label').value.trim();
          var det = r.querySelector('.ca-detail').value.trim();
          if (lbl || det) addrs.push({ label: lbl || 'عنوان', detail: det });
        });

        d.customers.push({
          id: 'c_' + Date.now().toString(36),
          code: 'C-' + (d.customers.length + 101),
          name: nm,
          clientType: document.getElementById('cfType').value,
          category: document.getElementById('cfCat').value,
          priceListId: document.getElementById('cfPriceList').value,
          phone: document.getElementById('cfPhone').value.trim(),
          email: document.getElementById('cfEmail').value.trim(),
          taxNo: document.getElementById('cfTaxNo').value.trim(),
          balance: Number(document.getElementById('cfBal').value || 0),
          addresses: addrs,
          portalEnabled: document.getElementById('cfPortalEnabled').checked,
          portalUser: document.getElementById('cfPortalUser').value.trim(),
          portalPass: document.getElementById('cfPortalPass').value.trim() || '123'
        });

        appRef.saveDB();
        appRef.navigate('customers');
      };

      container.querySelectorAll('[data-delc]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('حذف العميل؟')) return;
          d.customers.splice(Number(b.getAttribute('data-delc')), 1);
          appRef.saveDB();
          appRef.navigate('customers');
        };
      });
    };

    // 4. شاشة إدارة قوائم الأسعار الخاصة بالعملاء
    app.modules.price_lists = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🏷️ إدارة قوائم الأسعار الخاصة بالعملاء</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:2fr 1fr auto;gap:10px;">' +
          '<input id="plNewName" class="form-control" placeholder="اسم قائمة الأسعار (مثال: قائمة تجار الصعيد)">' +
          '<input id="plNewDisc" type="number" class="form-control" placeholder="نسبة الخصم من السعر الأساسي %" value="0">' +
          '<button type="button" id="plAddBtn" class="btn btn-primary">+ إضافة قائمة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>اسم القائمة</th><th>نسبة الخصم التلقائية</th><th>حذف</th></tr></thead><tbody>' +
          d.priceLists.map(function (p, i) {
            return '<tr><td><b>' + p.name + '</b></td><td><span class="badge badge-green">' + p.discountPct + '%</span></td>' +
              '<td>' + (i > 0 ? '<button class="btn btn-danger" style="padding:3px 8px;" data-delpl="' + i + '">🗑️</button>' : 'أساسية') + '</td></tr>';
          }).join('') +
        '</tbody></table></div>';

      document.getElementById('plAddBtn').onclick = function () {
        var nm = document.getElementById('plNewName').value.trim(); if (!nm) return;
        d.priceLists.push({ id: 'pl_' + Date.now().toString(36), name: nm, discountPct: Number(document.getElementById('plNewDisc').value || 0) });
        appRef.saveDB(); appRef.navigate('price_lists');
      };
      container.querySelectorAll('[data-delpl]').forEach(function (b) {
        b.onclick = function () { d.priceLists.splice(Number(b.getAttribute('data-delpl')), 1); appRef.saveDB(); appRef.navigate('price_lists'); };
      });
    };

    // 5. شاشة التحليلات المالية الشاملة للعملاء والموردين (منفصل أو ككل)
    app.modules.crm_analytics = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';

      var totalCustReceivables = d.customers.reduce(function (s, c) { return s + Number(c.balance || 0); }, 0);
      var totalSuppPayables = d.suppliers.reduce(function (s, x) { return s + Number(x.balance || 0); }, 0);

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📊 التحليلات المالية الشاملة للعملاء والموردين</h2><button class="btn btn-light" onclick="window.print()">🖨️ طباعة التحليل</button></div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:18px;">' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">عدد العملاء المسجلين</div><div style="font-size:1.4rem;font-weight:900;">' + d.customers.length + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي مستحقاتنا لدى العملاء</div><div style="font-size:1.4rem;font-weight:900;color:#dc2626;">' + totalCustReceivables.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">عدد الموردين المسجلين</div><div style="font-size:1.4rem;font-weight:900;">' + d.suppliers.length + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي مستحقات الموردين علينا</div><div style="font-size:1.4rem;font-weight:900;color:#f59e0b;">' + totalSuppPayables.toFixed(2) + ' ' + cur + '</div></div>' +
        '</div>' +
        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">📈 التحليل المالي التفصيلي لكل عميل على حدة</h4>' +
          '<table class="kv-table"><thead><tr><th>العميل</th><th>التصنيف</th><th>إجمالي المشتريات (فواتير)</th><th>إجمالي المدفوعات</th><th>الرصيد المتبقي</th><th>نسبة التحصيل</th></tr></thead><tbody>' +
          d.customers.map(function (c) {
            var invs = d.invoices.filter(function (i) { return i.customerId === c.id || i.customerName === c.name; });
            var sales = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
            var paid = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
            var pct = sales > 0 ? Math.round((paid / sales) * 100) : 100;
            return '<tr><td><b>' + c.name + '</b></td><td>' + (c.category || 'عام') + '</td><td>' + sales.toFixed(2) + '</td><td style="color:#059669;">' + paid.toFixed(2) + '</td><td style="color:#dc2626;"><b>' + Number(c.balance || 0).toFixed(2) + '</b></td><td><span class="badge badge-blue">' + pct + '%</span></td></tr>';
          }).join('') +
          '</tbody></table>' +
        '</div>';
    };

    if (app.db) {
      app.buildSidebar();
      var cur = localStorage.getItem('kv_last_route');
      if (cur && ['customers', 'price_lists', 'crm_analytics'].indexOf(cur) !== -1) {
        app.navigate(cur);
      }
    }
  }

  initCRMPortal();
    // تنظيف وترتيب الشريط العلوي (الهيدر) ليكون نظيفاً مثل Daftra + تحديث الكاش تلقائياً
  function cleanTopbarAndAutoRefresh() {
    var app = window.Korvexa;
    if (!app || app._topbarCleaned) return;
    app._topbarCleaned = true;

    // مسح أي كاش قديم للـ Service Worker لضمان ظهور التحديثات أولاً بأول
    if ('caches' in window) {
      caches.keys().then(function (names) {
        names.forEach(function (name) { caches.delete(name); });
      });
    }

    function organizeHeader() {
      var topLeft = document.querySelector('.topbar-left');
      if (!topLeft) return;

      // إخفاء الأزرار المزدحمة من الشريط العلوي ونقلها لقائمة حسابي المنسدلة
      var idsToHide = ['btnCloudSync', 'btnLogout', 'themeSelect', 'btnHeaderSupport'];
      idsToHide.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
    }

    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      organizeHeader();
    };
    organizeHeader();
  }
  setTimeout(cleanTopbarAndAutoRefresh, 100);
    // منظومة إدارة الموردين الشاملة + كشف حساب مورد تفصيلي (على نمط Odoo Vendors)
  function initSuppliersSuite() {
    var app = window.Korvexa;
    if (!app || app._suppSuiteInstalled) return;
    app._suppSuiteInstalled = true;

    // 1. شاشة إدارة الموردين الشاملة
    app.modules.suppliers = function (container, appRef) {
      var d = appRef.db;
      if (!Array.isArray(d.suppliers)) d.suppliers = [];
      d.supplierCategories = d.supplierCategories || ['مورد عام', 'مورد خامات', 'مورد بضاعة تامة', 'مقاول باطن وخدمات'];
      var catOpts = d.supplierCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🤝 منظومة إدارة الموردين والمشتريات</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnToggleNewSupp" class="btn btn-primary">+ إضافة مورد جديد (ملف كامل)</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'supplier_statement\')">📑 كشف حساب مورد تفصيلي</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'new_purchase\')">🚚 إنشاء فاتورة شراء</button>' +
          '</div>' +
        '</div>' +

        /* نموذج إنشاء ملف مورد شامل */
        '<div id="suppFullCard" class="card" style="display:none;border:2px solid var(--primary);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;">' +
            '<h3 style="margin:0;color:var(--primary-dark);">📋 بطاقة بيانات المورد والشروط المالية</h3>' +
            '<button type="button" class="btn btn-light" onclick="document.getElementById(\'suppFullCard\').style.display=\'none\'">✖ إغلاق</button>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">اسم المورد / الشركة *</label><input id="sfName" class="form-control" placeholder="الاسم التجاري"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">نوع المورد</label><select id="sfType" class="form-control"><option value="شركة / مصنع">شركة / مصنع</option><option value="مورد فردي">مورد فردي</option></select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">تصنيف المورد</label><select id="sfCat" class="form-control">' + catOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">شروط الدفع (أيام)</label><input id="sfTerms" type="number" class="form-control" value="30"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">رقم الهاتف / واتساب *</label><input id="sfPhone" class="form-control" placeholder="010xxxxxxxx"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">البريد الإلكتروني</label><input id="sfEmail" class="form-control" placeholder="vendor@company.com"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الرقم الضريبي</label><input id="sfTaxNo" class="form-control" placeholder="اختياري"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الرصيد الدائن الافتتاحي</label><input id="sfBal" type="number" class="form-control" value="0" step="0.01"></div>' +
          '</div>' +

          '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
              '<b style="font-size:.86rem;">📍 عناوين وفروع المورد:</b>' +
              '<button type="button" id="btnAddSuppAddr" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;">+ إضافة عنوان</button>' +
            '</div>' +
            '<div id="suppAddressesList" style="display:flex;flex-direction:column;gap:8px;">' +
              '<div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;"><input class="form-control sa-label" value="المقر الرئيسي" placeholder="التسمية"><input class="form-control sa-detail" placeholder="العنوان بالتفصيل"></div>' +
            '</div>' +
          '</div>' +

          '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;margin-bottom:14px;">' +
            '<label style="font-weight:800;color:#1e40af;font-size:.86rem;display:flex;align-items:center;gap:8px;cursor:pointer;">' +
              '<input type="checkbox" id="sfPortalEnabled" style="width:16px;height:16px;">' +
              '<span>🌐 تفعيل بوابة دخول المورد (ليتابع فواتير التوريد والمدفوعات والرصيد الخاص به فقط)</span>' +
            '</label>' +
            '<div id="sfPortalFields" style="display:none;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم دخول المورد</label><input id="sfPortalUser" class="form-control" placeholder="مثال: vendor101"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">كلمة المرور</label><input id="sfPortalPass" class="form-control" value="123"></div>' +
            '</div>' +
          '</div>' +

          '<button type="button" id="btnSaveFullSupp" class="btn btn-primary" style="padding:10px 24px;">💾 حفظ ملف المورد بالكامل</button>' +
        '</div>' +

        /* جدول الموردين */
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>الكود</th><th>المورد والنوع</th><th>التصنيف وشروط الدفع</th><th>الهاتف والعناوين</th><th>بوابة المورد</th><th>الرصيد الدائن</th><th>إجراءات</th></tr></thead><tbody>' +
          (d.suppliers.length ? d.suppliers.map(function (s, idx) {
            var addrs = Array.isArray(s.addresses) ? s.addresses : [];
            return '<tr>' +
              '<td><b>' + (s.code || ('S-' + (idx + 101))) + '</b></td>' +
              '<td><b>' + s.name + '</b><br><span class="badge badge-blue">' + (s.vendorType || 'شركة / مصنع') + '</span></td>' +
              '<td>' + (s.category || 'مورد عام') + '<br><small style="color:#64748b;">سداد خلال ' + (s.payTerms || 30) + ' يوم</small></td>' +
              '<td>' + (s.phone || '-') + '<br><small style="color:#64748b;">📍 ' + (addrs.length ? addrs.length + ' عنوان' : 'بدون عنوان') + '</small></td>' +
              '<td>' + (s.portalEnabled ? '<span class="badge badge-green">مفعّلة (' + s.portalUser + ')</span>' : '<span class="badge badge-amber">غير مفعّلة</span>') + '</td>' +
              '<td><b style="color:#dc2626;">' + Number(s.balance || 0).toFixed(2) + '</b></td>' +
              '<td><button type="button" class="btn btn-danger" style="padding:3px 8px;" data-dels="' + idx + '">🗑️</button></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">لا يوجد موردون مسجلون. اضغط "+ إضافة مورد جديد" للبدء.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('btnToggleNewSupp').onclick = function () {
        var c = document.getElementById('suppFullCard');
        c.style.display = c.style.display === 'none' ? 'block' : 'none';
      };

      document.getElementById('btnAddSuppAddr').onclick = function () {
        var row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:1fr 2fr;gap:8px;';
        row.innerHTML = '<input class="form-control sa-label" placeholder="تسمية الفرع"><input class="form-control sa-detail" placeholder="تفاصيل العنوان">';
        document.getElementById('suppAddressesList').appendChild(row);
      };

      document.getElementById('sfPortalEnabled').onchange = function () {
        document.getElementById('sfPortalFields').style.display = this.checked ? 'grid' : 'none';
      };

      document.getElementById('btnSaveFullSupp').onclick = function () {
        var nm = document.getElementById('sfName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم المورد'); return; }
        var addrs = [];
        document.querySelectorAll('#suppAddressesList > div').forEach(function (r) {
          var l = r.querySelector('.sa-label').value.trim();
          var dt = r.querySelector('.sa-detail').value.trim();
          if (l || dt) addrs.push({ label: l || 'عنوان', detail: dt });
        });

        d.suppliers.push({
          id: 's_' + Date.now().toString(36),
          code: 'S-' + (d.suppliers.length + 101),
          name: nm,
          vendorType: document.getElementById('sfType').value,
          category: document.getElementById('sfCat').value,
          payTerms: Number(document.getElementById('sfTerms').value || 30),
          phone: document.getElementById('sfPhone').value.trim(),
          email: document.getElementById('sfEmail').value.trim(),
          taxNo: document.getElementById('sfTaxNo').value.trim(),
          balance: Number(document.getElementById('sfBal').value || 0),
          addresses: addrs,
          portalEnabled: document.getElementById('sfPortalEnabled').checked,
          portalUser: document.getElementById('sfPortalUser').value.trim(),
          portalPass: document.getElementById('sfPortalPass').value.trim() || '123'
        });

        appRef.saveDB();
        appRef.navigate('suppliers');
      };

      container.querySelectorAll('[data-dels]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('حذف المورد؟')) return;
          d.suppliers.splice(Number(b.getAttribute('data-dels')), 1);
          appRef.saveDB();
          appRef.navigate('suppliers');
        };
      });
    };

    // 2. شاشة كشف حساب مورد تفصيلي (supplier_statement)
    app.modules.supplier_statement = function (container, appRef) {
      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';
      var sOpts = '<option value="">-- اختر المورد --</option>' +
        d.suppliers.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📑 كشف حساب مورد تفصيلي</h2>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'كشف حساب مورد تفصيلي\', document.getElementById(\'ssArea\').innerHTML)">🖨️ طباعة كشف الحساب</button>' +
        '</div>' +
        '<div class="card"><select id="ssSuppSel" class="form-control" style="max-width:340px;">' + sOpts + '</select></div>' +
        '<div id="ssArea"></div>';

      function buildSuppStmt() {
        var sid = document.getElementById('ssSuppSel').value;
        var supp = d.suppliers.find(function (s) { return s.id === sid; });
        if (!supp) {
          document.getElementById('ssArea').innerHTML = '<div class="card" style="text-align:center;padding:24px;color:#64748b;">اختر مورداً لعرض كشف حسابه التفصيلي.</div>';
          return;
        }
        var rows = d.purchases.filter(function (p) { return p.supplier === supp.name; });
        var tot = rows.reduce(function (s, p) { return s + Number(p.total || 0); }, 0);

        document.getElementById('ssArea').innerHTML =
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;background:#f8fafc;padding:12px;border-radius:8px;margin-bottom:12px;">' +
              '<div><b>المورد:</b> ' + supp.name + ' | <b>التصنيف:</b> ' + (supp.category || 'عام') + '</div>' +
              '<div><b>الرصيد الدائن المستحق للمورد:</b> <b style="color:#dc2626;">' + Number(supp.balance || tot).toFixed(2) + ' ' + cur + '</b></div>' +
            '</div>' +
            '<table class="kv-table"><thead><tr><th>التاريخ</th><th>رقم الفاتورة</th><th>البيان</th><th>قيمة التوريد (دائن)</th></tr></thead><tbody>' +
              (rows.length ? rows.map(function (p) {
                return '<tr><td>' + p.date + '</td><td><b>#' + p.no + '</b></td><td>فاتورة مشتريات</td><td><b>' + Number(p.total).toFixed(2) + '</b></td></tr>';
              }).join('') : '<tr><td colspan="4" style="text-align:center;padding:16px;">لا توجد فواتير شراء مسجلة لهذا المورد.</td></tr>') +
            '</tbody></table>' +
          '</div>';
      }

      document.getElementById('ssSuppSel').onchange = buildSuppStmt;
      buildSuppStmt();
    };

    var cur = localStorage.getItem('kv_last_route');
    if (app.db && (cur === 'suppliers' || cur === 'supplier_statement')) {
      app.navigate(cur);
    }
  }
  initSuppliersSuite();
   // مطابقة تصميم الشريط العلوي (الهيدر) ليصبح مسطحاً وأنيقاً مثل Daftra (مساعدة + جرس إشعارات + ربط الذكاء الاصطناعي + أفاتار والتاريخ)
  function applyFlatModernHeader() {
    var app = window.Korvexa;
    if (!app || app._flatHeaderDone) return;
    app._flatHeaderDone = true;

    function buildModernTopbar() {
      var topbar = document.querySelector('.topbar');
      var topLeft = document.querySelector('.topbar-left');
      var topRight = document.querySelector('.topbar-right');
      if (!topbar || !topLeft || !topRight) return;

      // توحيد اللون الأساسي للهيدر ليكون مسطحاً وأنيقاً
      topbar.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';

      // إخفاء الأزرار البيضاء القديمة من الهيدر ونقلها لقائمة المستخدم
      ['btnCloudSync', 'btnLogout', 'themeSelect', 'btnHeaderSupport', 'kvCheckBell', 'kvUserDropBtn', 'kvQuickPlusBtn'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      topLeft.querySelectorAll('.top-pill').forEach(function (el) {
        if (el.id !== 'kvModernLeftWrap') el.style.display = 'none';
      });

      var oldWrap = document.getElementById('kvModernLeftWrap');
      if (oldWrap) oldWrap.remove();

      var d = app.db || {};
      var uName = (app.session && (app.session.fullName || app.session.user)) || 'المدير العام';
      var initial = uName.trim().charAt(0).toUpperCase();
      var nowStr = new Date().toISOString().slice(0, 10) + ' ' + new Date().toTimeString().slice(0, 5);

      // حساب عدد التنبيهات (شيكات خلال 5 أيام + نواقص المخزون)
      var alertsCount = 0;
      var now = new Date(); now.setHours(0,0,0,0);
      (d.checks || []).forEach(function (c) {
        if (c.status !== 'محصّل' && c.status !== 'مسدد' && c.due) {
          var diff = Math.ceil((new Date(c.due + 'T00:00:00') - now) / 86400000);
          if (diff <= 5) alertsCount++;
        }
      });
      (d.products || []).forEach(function (p) {
        if (Number(p.qty || 0) <= Number(p.minQty || 2)) alertsCount++;
      });

      var wrap = document.createElement('div');
      wrap.id = 'kvModernLeftWrap';
      wrap.style.cssText = 'display:flex;align-items:center;gap:14px;color:#ffffff;';

      wrap.innerHTML =
        /* 1. المساعدة */
        '<button type="button" id="mhHelpBtn" style="background:none;border:none;color:#fff;font-family:Cairo,sans-serif;font-weight:700;font-size:.86rem;cursor:pointer;display:flex;align-items:center;gap:6px;">' +
          '<span style="font-size:1.1rem;">🛟</span><span>المساعدة</span>' +
        '</button>' +

        /* 2. جرس الإشعارات بالعداد الأحمر */
        '<button type="button" id="mhBellBtn" style="position:relative;background:none;border:none;color:#fff;font-size:1.15rem;cursor:pointer;padding:4px;">' +
          '🔔' +
          (alertsCount > 0 ? '<span style="position:absolute;top:-2px;right:-4px;background:#ef4444;color:#fff;font-size:.65rem;font-weight:900;padding:1px 5px;border-radius:99px;">' + alertsCount + '</span>' : '') +
        '</button>' +

        /* 3. زر ربط الذكاء الاصطناعي بإطار شفاف */
        '<button type="button" id="mhAiBtn" style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.45);color:#fff;border-radius:8px;padding:5px 14px;font-family:Cairo,sans-serif;font-weight:800;font-size:.84rem;cursor:pointer;display:flex;align-items:center;gap:6px;">' +
          '<span>✦</span><span>ربط الذكاء الاصطناعي</span>' +
        '</button>' +

        /* 4. زر + السريع */
        '<button type="button" id="mhPlusBtn" style="background:none;border:none;color:#fff;font-size:1.35rem;font-weight:900;cursor:pointer;padding:0 6px;" title="إضافة سريعة">+</button>' +

        /* 5. أفاتار المستخدم + الاسم والتاريخ الحي */
        '<div id="mhUserBox" style="display:flex;align-items:center;gap:9px;cursor:pointer;padding-right:6px;border-right:1px solid rgba(255,255,255,0.2);">' +
          '<div style="width:32px;height:32px;border-radius:6px;background:#ec4899;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:.95rem;">' + initial + '</div>' +
          '<div style="text-align:right;line-height:1.2;">' +
            '<div style="font-size:.82rem;font-weight:800;">' + uName + ' <span style="font-size:.65rem;">▼</span></div>' +
            '<div style="font-size:.66rem;color:rgba(255,255,255,0.8);direction:ltr;">' + nowStr + '</div>' +
          '</div>' +
        '</div>';

      topLeft.appendChild(wrap);

      document.getElementById('mhHelpBtn').onclick = function () { app.navigate('support_center'); };
      document.getElementById('mhBellBtn').onclick = function () { app.navigate('checks_clearing'); };
      document.getElementById('mhAiBtn').onclick = function () { app.navigate('reports'); };

      document.getElementById('mhPlusBtn').onclick = function (e) {
        e.stopPropagation();
        var old = document.getElementById('mhPlusDrop');
        if (old) { old.remove(); return; }
        var m = document.createElement('div');
        m.id = 'mhPlusDrop';
        m.className = 'dots-menu';
        m.style.cssText = 'top:52px;left:160px;min-width:195px;padding:8px;';
        m.innerHTML = [
          { lbl: '🧾 فاتورة مبيعات جديدة', go: 'new_invoice' },
          { lbl: '🛒 نقطة البيع POS', go: 'pos_screen' },
          { lbl: '👥 عميل جديد', go: 'customers' },
          { lbl: '🤝 مورد جديد', go: 'suppliers' },
          { lbl: '📑 استلام شيك', go: 'checks_received' },
          { lbl: '📒 قيد يومية', go: 'new_journal' }
        ].map(function (it) { return '<button type="button" class="dots-item" data-go="' + it.go + '">' + it.lbl + '</button>'; }).join('');
        document.body.appendChild(m);
        m.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { m.remove(); app.navigate(b.getAttribute('data-go')); }; });
        setTimeout(function () { document.addEventListener('click', function h() { m.remove(); document.removeEventListener('click', h); }); }, 10);
      };

      document.getElementById('mhUserBox').onclick = function (e) {
        e.stopPropagation();
        var old = document.getElementById('mhUserDrop');
        if (old) { old.remove(); return; }
        var s = app.db.settings || {};
        var p = document.createElement('div');
        p.id = 'mhUserDrop';
        p.style.cssText = 'position:fixed;top:54px;left:14px;width:270px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 15px 35px rgba(0,0,0,0.18);z-index:99999;padding:12px;direction:rtl;font-size:.84rem;color:#1e293b;';
        p.innerHTML =
          '<div style="background:#f8fafc;padding:8px 10px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;"><span>🎧 رقم الدعم:</span><b>' + (s.supportId || 'SUP-141089') + '</b></div>' +
          '<button type="button" class="dots-item" id="mhSyncNow">☁️ مزامنة البيانات السحابية الآن</button>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'sys_general\')">🎨 تغيير ألوان ومظهر النظام</button>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'sys_account_info\')">⚙️ إعدادات الشركة والحساب</button>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'support_center\')">🎬 الفيديوهات والدعم الفني</button>' +
          '<div style="border-top:1px solid #f1f5f9;margin-top:6px;padding-top:6px;">' +
            '<button type="button" class="dots-item" style="color:#dc2626;" onclick="localStorage.removeItem(\'kv_cloud_session\');location.reload();">🚪 تسجيل الخروج</button>' +
          '</div>';
        document.body.appendChild(p);
        document.getElementById('mhSyncNow').onclick = function () { p.remove(); app.saveDB(); };
        setTimeout(function () { document.addEventListener('click', function h(ev) { if (!p.contains(ev.target)) { p.remove(); document.removeEventListener('click', h); } }); }, 10);
      };
    }

    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      buildModernTopbar();
    };
    buildModernTopbar();
  }
  setTimeout(applyFlatModernHeader, 150);
    // لوحة الأوامر والإجراءات السريعة الاحترافية (Command Palette + تثبيت الاختصارات) عند الضغط على + أو Ctrl+K
  function initProCommandPalette() {
    var app = window.Korvexa;
    if (!app || app._cmdPaletteInstalled) return;
    app._cmdPaletteInstalled = true;

    var COMMAND_GROUPS = [
      {
        id: 'quick', label: '⚡ الإجراءات السريعة',
        items: [
          { title: 'إنشاء فاتورة مبيعات', route: 'new_invoice', pinned: true },
          { title: 'فتح شاشة الكاشير POS', route: 'pos_screen', pinned: true },
          { title: 'إدارة المنتجات والمخزون', route: 'products', pinned: true },
          { title: 'إدارة العملاء والعناوين', route: 'customers', pinned: true },
          { title: 'استلام شيك جديد', route: 'checks_received', pinned: true },
          { title: 'تقرير مقاصة الشيكات', route: 'checks_clearing', pinned: true },
          { title: 'إضافة إذن مخزني', route: 'vouchers' },
          { title: 'إنشاء فاتورة شراء', route: 'new_purchase' },
          { title: 'إضافة قيد يومية', route: 'new_journal' },
          { title: 'إضافة مصروف', route: 'expenses' },
          { title: 'إضافة سند قبض', route: 'receipts' },
          { title: 'قائمة التقارير (120 تقرير)', route: 'reports' }
        ]
      },
      {
        id: 'sales', label: '🧾 المبيعات والعملاء',
        items: [
          { title: 'إنشاء فاتورة مبيعات', route: 'new_invoice' },
          { title: 'إدارة الفواتير', route: 'invoices' },
          { title: 'عروض الأسعار', route: 'quotes' },
          { title: 'إدارة العملاء', route: 'customers' },
          { title: 'كشف حساب عميل تفصيلي', route: 'customer_statement' },
          { title: 'قوائم الأسعار الخاصة', route: 'price_lists' },
          { title: 'التحليلات المالية للعملاء', route: 'crm_analytics' }
        ]
      },
      {
        id: 'inv', label: '📦 المخزون والتصنيع',
        items: [
          { title: 'إدارة المنتجات', route: 'products' },
          { title: 'كارت الصنف وحركة المخزون', route: 'stock_card' },
          { title: 'الأذون المخزنية', route: 'vouchers' },
          { title: 'أوامر التصنيع', route: 'mfg_orders' },
          { title: 'قوائم مواد الإنتاج (BOM)', route: 'bom' },
          { title: 'الجرد والتسويات', route: 'stocktaking' }
        ]
      },
      {
        id: 'fin', label: '💰 المالية والشيكات والمحاسبة',
        items: [
          { title: 'الشيكات المستلمة', route: 'checks_received' },
          { title: 'الشيكات المدفوعة', route: 'checks_paid' },
          { title: 'تقرير مقاصة الشيكات', route: 'checks_clearing' },
          { title: 'تحليلات الشيكات والرسوم', route: 'checks_analytics' },
          { title: 'دليل الحسابات (الشجرة)', route: 'coa' },
          { title: 'القيود اليومية', route: 'journal' },
          { title: 'الأصول الثابتة والإهلاك', route: 'assets' },
          { title: 'الخزائن والبنوك', route: 'treasury' }
        ]
      },
      {
        id: 'hr', label: '👔 الموارد البشرية والإعدادات',
        items: [
          { title: 'ملفات الموظفين والعقود', route: 'employees' },
          { title: 'الحضور والانصراف والغياب', route: 'attendance' },
          { title: 'مسير الرواتب الشهري', route: 'payroll' },
          { title: 'إدارة أدوار وصلاحيات الدخول', route: 'roles' },
          { title: 'الإعدادات العامة', route: 'sys_general' },
          { title: 'طرق الدفع والخزائن', route: 'sys_payment_methods' }
        ]
      }
    ];

    function openCommandPalette() {
      var existing = document.getElementById('kvCommandModal');
      if (existing) { existing.remove(); return; }

      var customPinned = (app.db && app.db.settings && app.db.settings.customPinnedShortcuts) || [];
      var activeCat = 'quick';

      var overlay = document.createElement('div');
      overlay.id = 'kvCommandModal';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(3px);z-index:999999;display:flex;align-items:flex-start;justify-content:center;padding:45px 16px;direction:rtl;';

      overlay.innerHTML =
        '<div style="background:#fff;width:100%;max-width:1020px;border-radius:16px;box-shadow:0 25px 60px rgba(0,0,0,0.28);overflow:hidden;border:1px solid #e2e8f0;">' +
          /* شريط البحث العلوي */
          '<div style="display:flex;align-items:center;padding:14px 20px;border-bottom:1px solid #e2e8f0;background:#f8fafc;gap:12px;">' +
            '<span style="font-size:1.25rem;color:#64748b;">🔍</span>' +
            '<input id="kvCmdSearchInp" style="border:none;background:transparent;flex:1;font-family:Cairo,sans-serif;font-size:1.05rem;font-weight:700;outline:none;color:#0f172a;" placeholder="اكتب أمراً أو ابحث عن أي شاشة في البرنامج... (Esc للإغلاق)">' +
            '<button type="button" id="kvCmdCloseBtn" style="background:#e2e8f0;border:none;border-radius:8px;padding:5px 11px;font-weight:800;cursor:pointer;">✖</button>' +
          '</div>' +

          /* الجسم: قائمة جانبية + شبكة الإجراءات */
          '<div style="display:grid;grid-template-columns:220px 1fr;min-height:410px;max-height:72vh;">' +
            '<div id="kvCmdSideCats" style="background:#f8fafc;border-left:1px solid #e2e8f0;padding:12px 8px;display:flex;flex-direction:column;gap:4px;"></div>' +
            '<div style="padding:18px 22px;overflow-y:auto;display:flex;flex-direction:column;justify-content:space-between;">' +
              '<div id="kvCmdGridWrap"></div>' +
              '<div style="border-top:1px dashed #cbd5e1;padding-top:12px;margin-top:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
                '<button type="button" id="kvPinCurrentPageBtn" style="background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;border-radius:8px;padding:7px 14px;font-family:Cairo,sans-serif;font-weight:800;font-size:.84rem;cursor:pointer;">📌 تثبيت الصفحة الحالية كاختصار سريع</button>' +
                '<span style="font-size:.78rem;color:#64748b;">اختصار لوحة المفاتيح: <b>Ctrl + K</b></span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.body.appendChild(overlay);

      function renderPaletteContent() {
        var q = (document.getElementById('kvCmdSearchInp').value || '').trim().toLowerCase();

        // رسم التصنيفات الجانبية
        document.getElementById('kvCmdSideCats').innerHTML = COMMAND_GROUPS.map(function (g) {
          var isAct = (!q && g.id === activeCat);
          return '<button type="button" data-cmdcat="' + g.id + '" style="text-align:right;padding:10px 12px;border:none;border-radius:9px;font-family:Cairo,sans-serif;font-weight:800;font-size:.85rem;cursor:pointer;background:' + (isAct ? '#e0f2fe' : 'transparent') + ';color:' + (isAct ? '#0284c7' : '#334155') + ';">' + g.label + '</button>';
        }).join('');

        document.querySelectorAll('[data-cmdcat]').forEach(function (b) {
          b.onclick = function () {
            activeCat = b.getAttribute('data-cmdcat');
            document.getElementById('kvCmdSearchInp').value = '';
            renderPaletteContent();
          };
        });

        var itemsToShow = [];
        if (q) {
          COMMAND_GROUPS.forEach(function (g) {
            g.items.forEach(function (it) {
              if (it.title.toLowerCase().indexOf(q) !== -1 && !itemsToShow.some(function (x) { return x.route === it.route && x.title === it.title; })) {
                itemsToShow.push(it);
              }
            });
          });
        } else if (activeCat === 'quick') {
          itemsToShow = customPinned.concat(COMMAND_GROUPS[0].items);
        } else {
          var grp = COMMAND_GROUPS.find(function (g) { return g.id === activeCat; });
          itemsToShow = grp ? grp.items : [];
        }

        document.getElementById('kvCmdGridWrap').innerHTML =
          '<div style="font-size:.8rem;font-weight:800;color:#64748b;margin-bottom:10px;">' + (q ? 'نتائج البحث الفوري:' : 'الإجراءات المتاحة:') + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">' +
            (itemsToShow.length ? itemsToShow.map(function (it) {
              return '<button type="button" class="kv-cmd-item" data-goroute="' + it.route + '" style="background:#fff;border:1px solid #e2e8f0;border-radius:9px;padding:11px 14px;text-align:right;font-family:Cairo,sans-serif;font-weight:700;font-size:.86rem;color:#1e293b;cursor:pointer;display:flex;justify-content:space-between;align-items:center;transition:0.15s;">' +
                '<span>' + it.title + '</span>' +
                (it.pinned ? '<span style="color:#0ea5e9;font-size:.85rem;">📌</span>' : '<span style="color:#cbd5e1;">←</span>') +
              '</button>';
            }).join('') : '<div style="grid-column:span 3;text-align:center;padding:30px;color:#64748b;">لا توجد أوامر مطابقة لبحثك.</div>') +
          '</div>';

        document.querySelectorAll('.kv-cmd-item').forEach(function (btn) {
          btn.onmouseover = function () { btn.style.borderColor = '#0ea5e9'; btn.style.background = '#f0f9ff'; };
          btn.onmouseout = function () { btn.style.borderColor = '#e2e8f0'; btn.style.background = '#fff'; };
          btn.onclick = function () {
            overlay.remove();
            app.navigate(btn.getAttribute('data-goroute'));
          };
        });
      }

      document.getElementById('kvCmdSearchInp').oninput = renderPaletteContent;
      document.getElementById('kvCmdCloseBtn').onclick = function () { overlay.remove(); };
      overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };

      document.getElementById('kvPinCurrentPageBtn').onclick = function () {
        var curRoute = localStorage.getItem('kv_last_route') || 'dashboard';
        var pageTitleEl = document.querySelector('#mainContent .page-title');
        var titleTxt = pageTitleEl ? pageTitleEl.textContent.replace(/[^\u0600-\u06FFa-zA-Z0-9\s()]/g, '').trim() : curRoute;
        app.db.settings.customPinnedShortcuts = app.db.settings.customPinnedShortcuts || [];
        if (!app.db.settings.customPinnedShortcuts.some(function (x) { return x.route === curRoute; })) {
          app.db.settings.customPinnedShortcuts.unshift({ title: titleTxt, route: curRoute, pinned: true });
          app.saveDB();
          app.toast('📌 تم تثبيت (' + titleTxt + ') في اختصاراتك السريعة');
          overlay.remove();
        }
      };

      renderPaletteContent();
      setTimeout(function () { document.getElementById('kvCmdSearchInp').focus(); }, 30);
    }

    // ربط زر + في الهيدر واختصار Ctrl+K بلوحة الأوامر السريعة
    document.addEventListener('click', function (e) {
      if (e.target && (e.target.id === 'mhPlusBtn' || e.target.id === 'kvQuickPlusBtn')) {
        e.stopImmediatePropagation();
        var oldDrop = document.getElementById('mhPlusDrop');
        if (oldDrop) oldDrop.remove();
        openCommandPalette();
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCommandPalette();
      } else if (e.key === 'Escape') {
        var m = document.getElementById('kvCommandModal');
        if (m) m.remove();
      }
    });
  }
  setTimeout(initProCommandPalette, 200);
  // إضافة ميزة إنشاء وحذف اختصارات يدوية مخصصة داخل لوحة الأوامر السريعة (+)
  document.addEventListener('click', function (e) {
    var modal = document.getElementById('kvCommandModal');
    if (!modal) return;
    var app = window.Korvexa;
    if (!app || !app.db) return;

    // حقن زر "+ تعيين اختصار يدوي" بجانب زر تثبيت الصفحة الحالية
    var pinBtn = document.getElementById('kvPinCurrentPageBtn');
    if (pinBtn && !document.getElementById('kvAddManualShortcutBtn')) {
      var addManualBtn = document.createElement('button');
      addManualBtn.id = 'kvAddManualShortcutBtn';
      addManualBtn.type = 'button';
      addManualBtn.style.cssText = 'background:#ecfdf5;color:#059669;border:1px solid #a7f3d0;border-radius:8px;padding:7px 14px;font-family:Cairo,sans-serif;font-weight:800;font-size:.84rem;cursor:pointer;margin-right:8px;';
      addManualBtn.textContent = '+ تعيين اختصار يدوي';
      pinBtn.insertAdjacentElement('afterend', addManualBtn);

      var manualForm = document.createElement('div');
      manualForm.id = 'kvManualShortcutForm';
      manualForm.style.cssText = 'display:none;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin-top:10px;grid-template-columns:1.3fr 1.5fr auto;gap:8px;align-items:center;';
      manualForm.innerHTML =
        '<input id="msTitleInp" class="form-control" placeholder="اسم الاختصار (مثال: يومية الكاشير)">' +
        '<select id="msRouteSel" class="form-control">' +
          '<option value="new_invoice">إنشاء فاتورة مبيعات</option>' +
          '<option value="pos_screen">نقطة البيع POS</option>' +
          '<option value="customers">إدارة العملاء</option>' +
          '<option value="customer_statement">كشف حساب عميل</option>' +
          '<option value="suppliers">إدارة الموردين</option>' +
          '<option value="new_purchase">إنشاء فاتورة شراء</option>' +
          '<option value="products">المنتجات والمخزون</option>' +
          '<option value="stock_card">كارت الصنف وحركة المخزون</option>' +
          '<option value="vouchers">الأذون المخزنية</option>' +
          '<option value="mfg_orders">أوامر التصنيع</option>' +
          '<option value="checks_received">الشيكات المستلمة</option>' +
          '<option value="checks_paid">الشيكات المدفوعة</option>' +
          '<option value="checks_clearing">تقرير مقاصة الشيكات</option>' +
          '<option value="new_journal">إضافة قيد يومية</option>' +
          '<option value="coa">شجرة الحسابات</option>' +
          '<option value="assets">الأصول الثابتة والإهلاك</option>' +
          '<option value="employees">ملفات الموظفين</option>' +
          '<option value="payroll">مسير الرواتب</option>' +
          '<option value="reports">مركز التقارير الشامل</option>' +
        '</select>' +
        '<button type="button" id="msSaveBtn" class="btn btn-primary" style="padding:8px 14px;">✔ حفظ</button>';
      pinBtn.parentElement.insertAdjacentElement('afterend', manualForm);

      addManualBtn.onclick = function () {
        manualForm.style.display = (manualForm.style.display === 'none') ? 'grid' : 'none';
        if (manualForm.style.display === 'grid') document.getElementById('msTitleInp').focus();
      };

      document.getElementById('msSaveBtn').onclick = function () {
        var title = document.getElementById('msTitleInp').value.trim();
        var sel = document.getElementById('msRouteSel');
        var route = sel.value;
        if (!title) title = sel.options[sel.selectedIndex].textContent;

        app.db.settings.customPinnedShortcuts = app.db.settings.customPinnedShortcuts || [];
        app.db.settings.customPinnedShortcuts.unshift({ title: title, route: route, pinned: true, manual: true });
        app.saveDB();
        app.toast('✅ تم إضافة الاختصار (' + title + ') بنجاح');
        modal.remove();
        var plusBtn = document.getElementById('mhPlusBtn') || document.getElementById('kvQuickPlusBtn');
        if (plusBtn) plusBtn.click();
      };
    }
  });
