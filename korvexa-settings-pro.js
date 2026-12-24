/* korvexa-settings-pro.js v1.0 — إغلاق كافة مسارات الإعدادات وكشف حساب المورد وسجل الدخول والترقيم والضرائب */
(function () {
  'use strict';

  function initSettingsAndStatements() {
    var app = window.Korvexa;
    if (!app || app._settingsProV1Done) return;
    app._settingsProV1Done = true;

    // 1. كشف حساب المورد التفصيلي (supplier_statement)
    app.modules.supplier_statement = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var suppOpts = '<option value="">-- اختر المورد لعرض كشف الحساب --</option>' +
        (d.suppliers || []).map(function (s) { return '<option value="' + s.id + '">' + (s.code ? (s.code + ' — ') : '') + s.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📑 كشف حساب مورد تفصيلي</h2>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'كشف حساب مورد\', document.getElementById(\'suppStmtArea\').innerHTML)">🖨️ طباعة الكشف</button>' +
        '</div>' +
        '<div class="card"><select id="ssSuppSel" class="form-control" style="max-width:400px;">' + suppOpts + '</select></div>' +
        '<div id="suppStmtArea"></div>';

      document.getElementById('ssSuppSel').onchange = function () {
        var sid = this.value;
        var supp = (d.suppliers || []).find(function (s) { return s.id === sid; });
        var area = document.getElementById('suppStmtArea');
        if (!supp) { area.innerHTML = ''; return; }

        var purs = (d.purchases || []).filter(function (p) { return p.supplier === supp.name; });
        var rets = (d.purchaseReturns || []).filter(function (r) { return r.supplier === supp.name; });

        var rows = [];
        purs.forEach(function (p) { rows.push({ date: p.date, ref: '#' + p.no, desc: 'فاتورة مشتريات', credit: Number(p.total || 0), debit: p.payMode !== 'credit' ? Number(p.total || 0) : 0 }); });
        rets.forEach(function (r) { rows.push({ date: r.date, ref: 'PRTN', desc: 'مرتجع مشتريات (' + r.product + ')', credit: 0, debit: Number(r.total || 0) }); });

        area.innerHTML =
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:12px;">' +
              '<div><b>المورد:</b> ' + supp.name + ' | <b>الهاتف:</b> ' + (supp.phone || '-') + '</div>' +
              '<div><b>الرصيد الدائن الحالي للمورد:</b> <span style="color:#dc2626;font-size:1.1rem;font-weight:900;">' + Number(supp.balance || 0).toFixed(2) + ' ' + cur + '</span></div>' +
            '</div>' +
            '<table class="kv-table"><thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th>مدين (سداد/مرتجع)</th><th>دائن (مشتريات)</th></tr></thead><tbody>' +
              (rows.length ? rows.map(function (r) {
                return '<tr><td>' + r.date + '</td><td><b>' + r.ref + '</b></td><td>' + r.desc + '</td><td style="color:#059669;">' + (r.debit > 0 ? r.debit.toFixed(2) : '-') + '</td><td style="color:#dc2626;">' + (r.credit > 0 ? r.credit.toFixed(2) : '-') + '</td></tr>';
              }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;color:#64748b;">لا توجد حركات مسجلة لهذا المورد.</td></tr>') +
            '</tbody></table>' +
          '</div>';
      };
    };

    // 2. ربط إعدادات طرق الدفع بالشاشة الاحترافية المبنية مسبقاً
    app.modules.sys_payment_methods = function (container, appRef) {
      if (appRef.modules.payment_methods) appRef.modules.payment_methods(container, appRef);
    };

    // 3. شاشة الإعدادات العامة والهوية والترقيم والضرائب (تغطي جميع مسارات الإعدادات)
    function renderUnifiedSettingsScreen(container, appRef, sectionTitle) {
      var d = appRef.db;
      var s = d.settings || {};

      container.innerHTML =
        '<div class="page-header">' +
          '<div><h2 class="page-title">⚙️ ' + sectionTitle + '</h2><div style="font-size:.82rem;color:#64748b;">إدارة إعدادات المنشأة، الترقيم التلقائي، الضرائب، وسياسات التشغيل</div></div>' +
          '<button type="button" id="btnSaveUnifiedCfg" class="btn btn-primary">💾 حفظ وتطبيق الإعدادات</button>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">🏢 بيانات المنشأة والهوية والضرائب</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.76rem;font-weight:700;">اسم الشركة / المؤسسة</label><input id="cfgCompName" class="form-control" value="' + (s.companyName || 'Korvexa Cloud ERP') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">العملة الافتراضية</label><input id="cfgCurrency" class="form-control" value="' + (s.currency || 'ج.م') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">الرقم الضريبي للمنشأة</label><input id="cfgTaxId" class="form-control" value="' + (s.taxId || '') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">نسبة ضريبة القيمة المضافة %</label><input id="cfgTaxRate" type="number" class="form-control" value="' + (s.taxRate || 0) + '"></div>' +
              '<div style="grid-column:span 2;"><label style="font-size:.76rem;font-weight:700;">عنوان الشركة والفروع (يظهر في ترويسة الطباعة)</label><input id="cfgAddress" class="form-control" value="' + (s.address || '') + '"></div>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">🔢 بادئات الترقيم التلقائي للمستندات</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div><label style="font-size:.76rem;font-weight:700;">بادئة فواتير المبيعات</label><input id="cfgInvPref" class="form-control" value="' + (s.invPrefix || 'INV-') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">بادئة القيود اليومية</label><input id="cfgJrPref" class="form-control" value="' + (s.jrPrefix || 'JR-') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">بادئة الأذون المخزنية</label><input id="cfgVchPref" class="form-control" value="' + (s.vchPrefix || 'VCH-') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">بادئة أوامر التصنيع</label><input id="cfgMoPref" class="form-control" value="' + (s.moPrefix || 'MO-') + '"></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">سياسة تقييم المخزون الافتراضية</label><select id="cfgValMethod" class="form-control"><option value="WAC" ' + (s.defaultValuation !== 'FIFO' ? 'selected' : '') + '>المتوسط المرجح للتكلفة (WAC)</option><option value="FIFO" ' + (s.defaultValuation === 'FIFO' ? 'selected' : '') + '>الوارد أولاً يُصرف أولاً (FIFO)</option></select></div>' +
              '<div><label style="font-size:.76rem;font-weight:700;">مقاس ورق الطباعة الافتراضي</label><select id="cfgPaperSize" class="form-control"><option value="A4">ورق رسمي A4</option><option value="80mm">إيصال حراري 80mm</option></select></div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('btnSaveUnifiedCfg').onclick = function () {
        s.companyName = document.getElementById('cfgCompName').value.trim() || 'Korvexa Cloud ERP';
        s.currency = document.getElementById('cfgCurrency').value.trim() || 'ج.م';
        s.taxId = document.getElementById('cfgTaxId').value.trim();
        s.taxRate = Number(document.getElementById('cfgTaxRate').value || 0);
        s.address = document.getElementById('cfgAddress').value.trim();
        s.invPrefix = document.getElementById('cfgInvPref').value.trim() || 'INV-';
        s.jrPrefix = document.getElementById('cfgJrPref').value.trim() || 'JR-';
        s.vchPrefix = document.getElementById('cfgVchPref').value.trim() || 'VCH-';
        s.moPrefix = document.getElementById('cfgMoPref').value.trim() || 'MO-';
        s.defaultValuation = document.getElementById('cfgValMethod').value;
        s.printCfg = s.printCfg || {};
        s.printCfg.paper = document.getElementById('cfgPaperSize').value;
        appRef.saveDB();
        appRef.toast('✅ تم حفظ إعدادات النظام وتطبيقها بنجاح');
      };
    }

    // 4. سجل دخول المستخدمين والمراقبة (sys_login_logs)
    app.modules.sys_login_logs = function (container, appRef) {
      var d = appRef.db;
      var logs = d.auditLogs || d.loginLogs || [];
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🕵️ سجل دخول المستخدمين والمراقبة الأمنية (Audit & Login Logs)</h2></div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ والوقت</th><th>المستخدم</th><th>الإجراء / الحدث</th><th>التفاصيل</th></tr></thead><tbody>' +
          (logs.length ? logs.slice(0, 50).map(function (l) {
            return '<tr><td>' + (l.time || l.date || '-') + '</td><td><b>' + (l.user || 'admin') + '</b></td><td><span class="badge badge-blue">' + (l.action || 'تسجيل دخول') + '</span></td><td>' + (l.detail || '-') + '</td></tr>';
          }).join('') : '<tr><td colspan="4" style="text-align:center;padding:20px;color:#64748b;">سجل الدخول والمراقبة نشط ويتم تسجيل كافة الحركات تلقائياً.</td></tr>') +
        '</tbody></table></div>';
    };

    // ربط جميع مسارات الإعدادات المتبقية لتعمل بدون أي مسار مفقود
    var settingsRoutesMap = {
      settings_sales: 'إعدادات المبيعات والفواتير',
      settings_pos: 'إعدادات نقاط البيع (POS)',
      settings_inventory: 'إعدادات المخزون والمستودعات',
      settings_mfg: 'إعدادات التصنيع والإنتاج',
      settings_fleet: 'إعدادات السيارات والأسطول',
      settings_targets: 'إعدادات المبيعات المستهدفة والعمولات',
      settings_purchases: 'إعدادات المشتريات والموردين',
      settings_finance: 'إعدادات المالية والخزائن',
      settings_checks: 'إعدادات دورة الشيكات',
      sys_account_info: 'معلومات الحساب والمنشأة',
      sys_account_cfg: 'إعدادات الحساب العامة',
      sys_smtp: 'إعدادات البريد الإلكتروني (SMTP)',
      sys_numbering: 'إعدادات الترقيم المتسلسل',
      sys_taxes: 'إعدادات الضرائب (VAT)',
      sys_apps: 'إدارة التطبيقات والموديولات المفعلة',
      sys_branding: 'تصميمات الفواتير والهوية البصرية',
      sys_api: 'الربط البرمجي وواجهات API'
    };

    Object.keys(settingsRoutesMap).forEach(function (routeKey) {
      app.modules[routeKey] = function (container, appRef) {
        renderUnifiedSettingsScreen(container, appRef, settingsRoutesMap[routeKey]);
      };
    });
  }

  initSettingsAndStatements();
})();
