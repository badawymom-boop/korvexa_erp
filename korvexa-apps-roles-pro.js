/* korvexa-apps-roles-pro.js v2.0 — مدير التطبيقات + جدول الأدوار الوظيفية للموظفين (تعديل، نسخ، الصفحات المحظورة، حذف) + مصفوفة الصلاحيات الدقيقة */
(function () {
  'use strict';

  var APPS_PLUGIN_GROUPS = [
    {
      group: 'إدارة المبيعات',
      icon: '🧾',
      items: [
        { id: 'invoices', route: 'invoices', name: 'المبيعات والفواتير', enabled: true },
        { id: 'pos', route: 'pos', name: 'نقاط البيع POS', enabled: true },
        { id: 'quotes', route: 'quotes', name: 'عروض الأسعار', enabled: true },
        { id: 'sales_returns', route: 'sales_returns', name: 'مرتجعات المبيعات', enabled: true },
        { id: 'installments', route: 'installments', name: 'إدارة الأقساط والائتمان', enabled: true },
        { id: 'targets', route: 'sales_targets', name: 'المبيعات المستهدفة والعمولات', enabled: true }
      ]
    },
    {
      group: 'إدارة المخزون والمشتريات',
      icon: '📦',
      items: [
        { id: 'products', route: 'products', name: 'إدارة المخزون والمنتجات', enabled: true },
        { id: 'warehouses', route: 'warehouses', name: 'المستودعات والأذون المخزنية', enabled: true },
        { id: 'purchases', route: 'purchases', name: 'دورة المشتريات والموردين', enabled: true },
        { id: 'stocktaking', route: 'stocktaking', name: 'الجرد والتسويات المخزنية', enabled: true }
      ]
    },
    {
      group: 'إدارة الحسابات والمالية',
      icon: '🏦',
      items: [
        { id: 'treasuries', route: 'treasuries_mgr', name: 'الخزائن والحسابات البنكية', enabled: true },
        { id: 'accounting', route: 'accounts', name: 'الحسابات العامة والقيود اليومية', enabled: true },
        { id: 'fixed_assets', route: 'fixed_assets', name: 'الأصول الثابتة والإهلاك', enabled: true },
        { id: 'checks', route: 'checks', name: 'دورة الشيكات وأوراق القبض والدفع', enabled: true },
        { id: 'cost_centers', route: 'cost_centers', name: 'مراكز التكلفة', enabled: true }
      ]
    },
    {
      group: 'إدارة العمليات والقطاعات المتخصصة',
      icon: '🏭',
      items: [
        { id: 'manufacturing', route: 'mfg_orders', name: 'التصنيع وأوامر الشغل (BOM)', enabled: true },
        { id: 'fleet', route: 'fleet', name: 'إدارة السيارات والأسطول', enabled: true },
        { id: 'contracting', route: 'contracting', name: 'المقاولات والمواقع الإنشائية', enabled: true },
        { id: 'education', route: 'education', name: 'إدارة المدارس والتعليم', enabled: false },
        { id: 'medical', route: 'medical', name: 'إدارة المستشفيات والعيادات', enabled: false }
      ]
    },
    {
      group: 'إدارة علاقات العملاء (CRM)',
      icon: '👥',
      items: [
        { id: 'customers', route: 'customers', name: 'العملاء والتصنيفات 360°', enabled: true },
        { id: 'price_lists', route: 'price_lists', name: 'قوائم الأسعار المخصصة', enabled: true },
        { id: 'crm_tickets', route: 'crm', name: 'متابعة العملاء والدعم', enabled: true }
      ]
    },
    {
      group: 'إدارة الموارد البشرية',
      icon: '👔',
      items: [
        { id: 'employees', route: 'employees', name: 'الموظفين والهيكل التنظيمي', enabled: true },
        { id: 'payroll', route: 'payroll', name: 'المرتبات والأجور والسلف', enabled: true },
        { id: 'attendance', route: 'attendance', name: 'الحضور والانصراف والإجازات', enabled: true }
      ]
    },
    {
      group: 'الإضافات والربط الذكي',
      icon: '🤖',
      items: [
        { id: 'ai_hub', route: 'ai_hub', name: 'مساعد Korvexa AI الذكي', enabled: true },
        { id: 'cloud_sync', route: 'settings_api', name: 'المزامنة السحابية الفورية (Supabase)', enabled: true },
        { id: 'smart_reports', route: 'reports', name: 'التقارير الذكية والتحليلات (154)', enabled: true }
      ]
    }
  ];

  var PERMISSIONS_MATRIX = [
    {
      secId: 'perm_pos',
      secName: 'نقاط البيع (POS)',
      perms: ['إدارة أجهزة نقاط البيع', 'بدء وإنهاء جلسات البيع', 'إغلاق جلسات وورديات المستخدمين', 'عرض جميع الجلسات', 'تأكيد إغلاق جلسات العملة', 'إدارة شاشة ملاحظات نقاط البيع']
    },
    {
      secId: 'perm_sales',
      secName: 'المبيعات والفواتير',
      perms: ['إضافة فاتورة مبيعات', 'تعديل وحذف الفواتير', 'عرض جميع الفواتير', 'عرض فواتيره الخاصة فقط', 'تعديل أسعار البيع في الفاتورة', 'إضافة خصم على الفاتورة', 'إدارة عروض الأسعار', 'إضافة وتعديل مرتجعات المبيعات', 'إدارة إشعارات الدائن', 'إدارة الأقساط والائتمان']
    },
    {
      secId: 'perm_clients',
      secName: 'العملاء وعلاقات العملاء',
      perms: ['إضافة عميل جديد', 'تعديل بيانات العملاء', 'حذف عميل', 'عرض جميع العملاء', 'عرض عملائه الخاصين فقط', 'إدارة تصنيفات العملاء', 'عرض كشوف حسابات العملاء']
    },
    {
      secId: 'perm_inventory',
      secName: 'المخزون والأذون المخزنية',
      perms: ['إضافة منتج جديد', 'تعديل بيانات وأسعار المنتجات', 'حذف منتج', 'إضافة إذن إضافة / صرف مخزني', 'اعتماد الأذون المخزنية', 'إجراء التحويلات بين المستودعات', 'إجراء الجرد والتسويات المخزنية', 'عرض تكلفة الشراء للمنتجات']
    },
    {
      secId: 'perm_purchases',
      secName: 'المشتريات والموردين',
      perms: ['إضافة فاتورة شراء', 'تعديل وحذف فواتير الشراء', 'عرض جميع فواتير الشراء', 'إضافة مورد جديد', 'تعديل بيانات الموردين', 'إدارة مرتجعات المشتريات']
    },
    {
      secId: 'perm_finance',
      secName: 'المالية والخزائن والبنوك',
      perms: ['إضافة سند قبض', 'إضافة سند صرف / مصروف', 'تعديل وحذف السندات', 'عرض جميع الخزائن والبنوك', 'إجراء التحويلات بين الخزائن والبنوك', 'إدارة طرق الدفع وبوابات التحصيل', 'إدارة دورة الشيكات']
    },
    {
      secId: 'perm_accounting',
      secName: 'الحسابات العامة والقيود والأصول',
      perms: ['إضافة قيد يومية يدوي', 'تعديل وعكس القيود اليومية', 'حذف القيود اليومية', 'إدارة دليل الحسابات الشجري', 'إدارة مراكز التكلفة', 'إدارة الأصول الثابتة واحتساب الإهلاك', 'عرض ميزان المراجعة والقوائم المالية']
    },
    {
      secId: 'perm_hr',
      secName: 'الموارد البشرية والمرتبات',
      perms: ['إضافة وتعديل الموظفين', 'إدارة الهيكل التنظيمي', 'إصدار مسيرات الرواتب', 'اعتماد صرف الرواتب', 'إدارة الحضور والانصراف والإجازات', 'إدارة السلف والعهد']
    },
    {
      secId: 'perm_mfg',
      secName: 'التصنيع والقطاعات المتخصصة',
      perms: ['إدارة قوائم المواد (BOM)', 'إصدار واعتماد أوامر التصنيع', 'إدارة السيارات والأسطول', 'إدارة المقاولات والمستخلصات', 'إدارة المدارس والعيادات']
    },
    {
      secId: 'perm_settings',
      secName: 'الإعدادات والصلاحيات',
      perms: ['إدارة التطبيقات والوحدات', 'إدارة أدوار وصلاحيات المستخدمين', 'تعديل إعدادات الشركة والضرائب', 'إدارة النسخ الاحتياطي والمزامنة السحابية']
    }
  ];

  var ALL_BLOCKABLE_PAGES = [
    { route: 'dashboard', label: 'لوحة التحكم الرئيسية' },
    { route: 'reports', label: 'التقارير الذكية والميزانية' },
    { route: 'accounts', label: 'دليل الحسابات الشجري' },
    { route: 'journal', label: 'دفتر القيود اليومية' },
    { route: 'treasuries_mgr', label: 'الخزائن والحسابات البنكية' },
    { route: 'fixed_assets', label: 'الأصول الثابتة والإهلاك' },
    { route: 'payroll', label: 'مسيرات الرواتب والأجور' },
    { route: 'plugin_manager', label: 'إدارة التطبيقات والوحدات' },
    { route: 'roles_manager', label: 'إدارة أدوار الموظفين' }
  ];

  function ensureAppsAndRolesData(d) {
    if (!d.enabledPlugins) {
      d.enabledPlugins = {};
      APPS_PLUGIN_GROUPS.forEach(function (g) {
        g.items.forEach(function (it) { d.enabledPlugins[it.id] = it.enabled; });
      });
    }
    if (!Array.isArray(d.customRoles) || !d.customRoles.length) {
      var allPerms = [];
      PERMISSIONS_MATRIX.forEach(function (sec) {
        sec.perms.forEach(function (p) { allPerms.push(sec.secId + '::' + p); });
      });

      d.customRoles = [
        { id: 'role_1', num: 1, name: 'Manager (مدير عام)', type: 'مستخدم', active: true, blockedPages: [], granted: allPerms.slice() },
        { id: 'role_2', num: 2, name: 'محاسب خزينة', type: 'مستخدم', active: true, blockedPages: ['roles_manager', 'plugin_manager'], granted: allPerms.filter(function (x) { return x.indexOf('perm_finance') === 0 || x.indexOf('perm_accounting') === 0; }) },
        { id: 'role_3', num: 3, name: 'سيلز / مبيعات', type: 'مستخدم', active: true, blockedPages: ['accounts', 'journal', 'treasuries_mgr', 'payroll', 'roles_manager'], granted: allPerms.filter(function (x) { return x.indexOf('perm_pos') === 0 || x.indexOf('perm_sales') === 0 || x.indexOf('perm_clients') === 0; }) },
        { id: 'role_4', num: 4, name: 'مدير إنتاج', type: 'مستخدم', active: true, blockedPages: ['treasuries_mgr', 'payroll', 'roles_manager'], granted: allPerms.filter(function (x) { return x.indexOf('perm_mfg') === 0 || x.indexOf('perm_inventory') === 0; }) },
        { id: 'role_5', num: 5, name: 'محاسب عملاء', type: 'مستخدم', active: true, blockedPages: ['payroll', 'roles_manager', 'plugin_manager'], granted: allPerms.filter(function (x) { return x.indexOf('perm_clients') === 0 || x.indexOf('perm_sales') === 0 || x.indexOf('perm_finance') === 0; }) }
      ];
    }
  }

  // 1. مدير التطبيقات والوحدات
  function renderAppPluginManagerScreen(container, appRef) {
    var d = appRef.db;
    ensureAppsAndRolesData(d);

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">🧩 إدارة التطبيقات والوحدات (Plugin Manager)</h2><div style="font-size:.82rem;color:#64748b;">تفعيل أو تعطيل تطبيقات ووحدات النظام لتخصيص القائمة الجانبية</div></div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="btnSavePluginsState" class="btn btn-primary" style="padding:8px 22px;">💾 حفظ التغييرات</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'roles_manager\')">🛡️ إدارة أدوار الموظفين</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px;">' +
        APPS_PLUGIN_GROUPS.map(function (grp) {
          return '<div class="card" style="margin:0;padding:18px;">' +
            '<div style="font-weight:900;font-size:.98rem;color:#1D4ED8;border-bottom:1px solid #E2E8F0;padding-bottom:10px;margin-bottom:12px;">' + grp.icon + ' ' + grp.group + '</div>' +
            '<div style="display:flex;flex-direction:column;gap:10px;">' +
              grp.items.map(function (it) {
                var isOn = (d.enabledPlugins[it.id] !== false);
                return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;">' +
                  '<span style="font-weight:800;font-size:.86rem;color:#0F172A;">' + it.name + '</span>' +
                  '<label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;">' +
                    '<span class="plg-lbl badge ' + (isOn ? 'badge-green' : 'badge-red') + '" style="font-size:.72rem;">' + (isOn ? 'تم التفعيل' : 'معطّل') + '</span>' +
                    '<input type="checkbox" class="plg-switch" data-id="' + it.id + '" ' + (isOn ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#1D4ED8;cursor:pointer;">' +
                  '</label>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    container.querySelectorAll('.plg-switch').forEach(function (chk) {
      chk.onchange = function () {
        var id = chk.getAttribute('data-id');
        d.enabledPlugins[id] = chk.checked;
        var lbl = chk.parentElement.querySelector('.plg-lbl');
        if (lbl) {
          lbl.className = 'plg-lbl badge ' + (chk.checked ? 'badge-green' : 'badge-red');
          lbl.textContent = chk.checked ? 'تم التفعيل' : 'معطّل';
        }
      };
    });

    document.getElementById('btnSavePluginsState').onclick = function () {
      appRef.saveDB();
      appRef.toast('✅ تم حفظ إعدادات التطبيقات والوحدات بنجاح');
      if (typeof appRef.buildSidebar === 'function') appRef.buildSidebar();
    };
  }

  // 2. شاشة قائمة الأدوار الوظيفية للموظفين (مطابقة للصورة المرسلة تماماً)
  function renderRolesListTableScreen(container, appRef) {
    var d = appRef.db;
    ensureAppsAndRolesData(d);

    container.innerHTML =
      /* 1. شريط الترويسة */
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">🛡️ إدارة أدوار الموظفين</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">إنشاء وتعديل الأدوار الوظيفية، تحديد الصفحات المحظورة، وتخصيص صلاحيات كل دور</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="btnRolesOpenNew" class="btn btn-primary" style="padding:8px 20px;">+ دور جديد</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'plugin_manager\')">🧩 مدير التطبيقات</button>' +
        '</div>' +
      '</div>' +

      /* 2. جدول الأدوار الوظيفية (مطابق للصورة بالضبط) */
      '<div class="card" style="padding:0;overflow:hidden;">' +
        '<table class="kv-table" style="margin:0;">' +
          '<thead>' +
            '<tr>' +
              '<th style="width:45px;text-align:center;"><input type="checkbox" id="rbCheckAllRows"></th>' +
              '<th style="width:70px;">المعرف</th>' +
              '<th style="width:28%;">الدور الوظيفي</th>' +
              '<th style="width:14%;">النوع</th>' +
              '<th>إجراءات</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody id="rbRolesTableBody"></tbody>' +
        '</table>' +

        /* شريط الإجراءات المجمعة أسفل الجدول */
        '<div style="padding:12px 18px;background:#F8FAFC;border-top:1px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span style="font-size:.8rem;font-weight:700;color:#475569;">مع المحدد:</span>' +
            '<button type="button" id="btnBulkDeleteRoles" class="btn btn-light" style="color:#DC2626;padding:5px 12px;font-size:.8rem;">🗑️ حذف المحدد</button>' +
          '</div>' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">1-' + d.customRoles.length + ' من ' + d.customRoles.length + ' النتائج المعروضة</div>' +
        '</div>' +
      '</div>' +

      /* نافذة منبثقة لتحديد الصفحات المحظورة للدور */
      '<div id="rbBlockedPagesModal" style="display:none;position:fixed;inset:0;background:rgba(11,17,32,0.85);z-index:999999;align-items:center;justify-content:center;padding:20px;">' +
        '<div style="background:#fff;max-width:520px;width:100%;border-radius:16px;padding:22px;box-shadow:0 25px 50px rgba(0,0,0,0.4);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E2E8F0;padding-bottom:10px;margin-bottom:14px;">' +
            '<h3 id="rbBlockedTitle" style="margin:0;font-size:1rem;">🚫 الصفحات المحظورة للدور</h3>' +
            '<button type="button" onclick="document.getElementById(\'rbBlockedPagesModal\').style.display=\'none\'" class="btn btn-light">✖</button>' +
          '</div>' +
          '<div id="rbBlockedList" style="display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow-y:auto;margin-bottom:16px;"></div>' +
          '<div style="text-align:left;">' +
            '<button type="button" id="btnSaveBlockedPages" class="btn btn-primary">💾 حفظ الصفحات المحظورة</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    function drawTableRows() {
      var tbody = document.getElementById('rbRolesTableBody');
      tbody.innerHTML = d.customRoles.map(function (r, idx) {
        var blockedCount = (r.blockedPages || []).length;
        return '<tr>' +
          '<td style="text-align:center;"><input type="checkbox" class="rb-row-chk" data-idx="' + idx + '" ' + (idx === 0 ? 'disabled' : '') + '></td>' +
          '<td><b>' + (r.num || (idx + 1)) + '</b></td>' +
          '<td>' +
            '<a href="javascript:void(0)" class="rb-edit-link" data-idx="' + idx + '" style="font-weight:900;color:#1D4ED8;text-decoration:none;font-size:.94rem;">' + r.name + '</a>' +
            '<div style="font-size:.72rem;color:#64748b;">الصلاحيات المفعلة: <b>' + (r.granted || []).length + '</b>' + (blockedCount > 0 ? (' • <span style="color:#DC2626;">صفحات محظورة: ' + blockedCount + '</span>') : '') + '</div>' +
          '</td>' +
          '<td><span class="badge badge-blue">' + (r.type || 'مستخدم') + '</span></td>' +
          '<td>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-light rb-act-edit" data-idx="' + idx + '" style="padding:4px 10px;font-size:.78rem;color:#1D4ED8;font-weight:800;">✏️ تعديل</button>' +
              '<button type="button" class="btn btn-light rb-act-clone" data-idx="' + idx + '" style="padding:4px 10px;font-size:.78rem;font-weight:700;">📋 نسخ</button>' +
              '<button type="button" class="btn btn-light rb-act-block" data-idx="' + idx + '" style="padding:4px 10px;font-size:.78rem;color:#D97706;font-weight:700;">🚫 الصفحات المحظورة' + (blockedCount > 0 ? ' (' + blockedCount + ')' : '') + '</button>' +
              (idx > 0 ? '<button type="button" class="btn btn-light rb-act-del" data-idx="' + idx + '" style="padding:4px 10px;font-size:.78rem;color:#DC2626;font-weight:700;">🗑️ حذف</button>' : '') +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('');

      // 1. فتح محرر الصلاحيات التفصيلي عند الضغط على اسم الدور أو زر "تعديل"
      tbody.querySelectorAll('.rb-edit-link, .rb-act-edit').forEach(function (el) {
        el.onclick = function () {
          var idx = Number(el.getAttribute('data-idx'));
          renderRolePermissionsEditorScreen(container, appRef, idx);
        };
      });

      // 2. نسخ الدور الوظيفي بكل صلاحياته
      tbody.querySelectorAll('.rb-act-clone').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-idx'));
          var orig = d.customRoles[idx];
          if (!orig) return;
          var copy = JSON.parse(JSON.stringify(orig));
          copy.id = 'role_' + Date.now().toString(36);
          copy.num = d.customRoles.length + 1;
          copy.name = orig.name + ' (نسخة)';
          d.customRoles.push(copy);
          appRef.saveDB();
          appRef.toast('📋 تم نسخ الدور الوظيفي بنجاح');
          drawTableRows();
        };
      });

      // 3. إدارة الصفحات المحظورة للدور
      tbody.querySelectorAll('.rb-act-block').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-idx'));
          var role = d.customRoles[idx];
          if (!role) return;
          role.blockedPages = role.blockedPages || [];

          document.getElementById('rbBlockedTitle').textContent = '🚫 الصفحات المحظورة لدور: ' + role.name;
          document.getElementById('rbBlockedList').innerHTML = ALL_BLOCKABLE_PAGES.map(function (pg) {
            var isBlocked = role.blockedPages.indexOf(pg.route) !== -1;
            return '<label style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:9px;background:#F8FAFC;border:1px solid #E2E8F0;cursor:pointer;">' +
              '<span style="font-weight:800;font-size:.85rem;">' + pg.label + '</span>' +
              '<input type="checkbox" class="rb-blk-chk" value="' + pg.route + '" ' + (isBlocked ? 'checked' : '') + ' style="width:17px;height:17px;accent-color:#DC2626;">' +
            '</label>';
          }).join('');

          document.getElementById('rbBlockedPagesModal').style.display = 'flex';
          document.getElementById('btnSaveBlockedPages').onclick = function () {
            var newBlocked = [];
            document.querySelectorAll('.rb-blk-chk:checked').forEach(function (c) { newBlocked.push(c.value); });
            role.blockedPages = newBlocked;
            appRef.saveDB();
            document.getElementById('rbBlockedPagesModal').style.display = 'none';
            appRef.toast('✅ تم تحديث الصفحات المحظورة للدور');
            drawTableRows();
          };
        };
      });

      // 4. حذف الدور
      tbody.querySelectorAll('.rb-act-del').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-idx'));
          if (!confirm('هل تريد حذف هذا الدور الوظيفي؟')) return;
          d.customRoles.splice(idx, 1);
          appRef.saveDB();
          drawTableRows();
        };
      });
    }

    document.getElementById('btnRolesOpenNew').onclick = function () {
      var rName = prompt('أدخل مسمى الدور الوظيفي الجديد (مثال: محاسب تكاليف / مشرف مبيعات):');
      if (!rName || !rName.trim()) return;
      d.customRoles.push({
        id: 'role_' + Date.now().toString(36),
        num: d.customRoles.length + 1,
        name: rName.trim(),
        type: 'مستخدم',
        active: true,
        blockedPages: [],
        granted: []
      });
      appRef.saveDB();
      renderRolePermissionsEditorScreen(container, appRef, d.customRoles.length - 1);
    };

    document.getElementById('rbCheckAllRows').onchange = function () {
      var checked = this.checked;
      document.querySelectorAll('.rb-row-chk:not(:disabled)').forEach(function (c) { c.checked = checked; });
    };

    document.getElementById('btnBulkDeleteRoles').onclick = function () {
      var toDel = [];
      document.querySelectorAll('.rb-row-chk:checked').forEach(function (c) { toDel.push(Number(c.getAttribute('data-idx'))); });
      if (!toDel.length) { alert('يرجى تحديد دور واحد على الأقل أولاً.'); return; }
      if (!confirm('حذف الأدوار المحددة؟')) return;
      d.customRoles = d.customRoles.filter(function (_, i) { return toDel.indexOf(i) === -1; });
      appRef.saveDB();
      drawTableRows();
    };

    drawTableRows();
  }

  // 3. شاشة تعديل مصفوفة الصلاحيات التفصيلية للدور المختار
  function renderRolePermissionsEditorScreen(container, appRef, roleIndex) {
    var d = appRef.db;
    var activeRoleIdx = roleIndex || 0;
    var activeSectionFilter = 'ALL';

    function drawEditor() {
      var role = d.customRoles[activeRoleIdx] || d.customRoles[0];
      var totalAllPerms = 0;
      PERMISSIONS_MATRIX.forEach(function (s) { totalAllPerms += s.perms.length; });

      var sidebarTabsHtml =
        '<div class="rb-sec-tab" data-sec="ALL" style="padding:9px 12px;border-radius:10px;cursor:pointer;font-weight:800;font-size:.84rem;display:flex;justify-content:space-between;margin-bottom:6px;background:' + (activeSectionFilter === 'ALL' ? '#EFF6FF' : '#F8FAFC') + ';color:' + (activeSectionFilter === 'ALL' ? '#1D4ED8' : '#0F172A') + ';border:1px solid ' + (activeSectionFilter === 'ALL' ? '#BFDBFE' : '#E2E8F0') + ';">' +
          '<span>⊞ كل التطبيقات</span><span><b>' + role.granted.length + '/' + totalAllPerms + '</b></span>' +
        '</div>' +
        PERMISSIONS_MATRIX.map(function (sec) {
          var secGrantedCount = sec.perms.filter(function (p) { return role.granted.indexOf(sec.secId + '::' + p) !== -1; }).length;
          var isSel = (activeSectionFilter === sec.secId);
          return '<div class="rb-sec-tab" data-sec="' + sec.secId + '" style="padding:8px 12px;border-radius:9px;cursor:pointer;font-weight:700;font-size:.82rem;display:flex;justify-content:space-between;margin-bottom:4px;background:' + (isSel ? '#EFF6FF' : 'transparent') + ';color:' + (isSel ? '#1D4ED8' : '#334155') + ';">' +
            '<span>' + sec.secName + '</span><span style="font-size:.75rem;color:#64748b;">' + secGrantedCount + '/' + sec.perms.length + '</span>' +
          '</div>';
        }).join('');

      var sectionsToDraw = PERMISSIONS_MATRIX.filter(function (s) {
        return activeSectionFilter === 'ALL' || s.secId === activeSectionFilter;
      });

      var matrixCardsHtml = sectionsToDraw.map(function (sec) {
        var secGrantedCount = sec.perms.filter(function (p) { return role.granted.indexOf(sec.secId + '::' + p) !== -1; }).length;
        return '<div class="card" style="margin:0 0 14px;padding:18px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E2E8F0;padding-bottom:10px;margin-bottom:12px;">' +
            '<div>' +
              '<h4 style="margin:0;font-size:.96rem;color:#0F172A;">' + sec.secName + '</h4>' +
              '<span style="font-size:.75rem;color:#64748b;">الصلاحيات المفعلة: <b>' + secGrantedCount + '/' + sec.perms.length + '</b></span>' +
            '</div>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="btn btn-light rb-sec-all" data-sec="' + sec.secId + '" style="padding:3px 10px;font-size:.75rem;">✔ تحديد الكل</button>' +
              '<button type="button" class="btn btn-light rb-sec-none" data-sec="' + sec.secId + '" style="padding:3px 10px;font-size:.75rem;">✖ إلغاء الكل</button>' +
            '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;">' +
            sec.perms.map(function (p) {
              var permKey = sec.secId + '::' + p;
              var isChecked = (role.granted.indexOf(permKey) !== -1);
              return '<label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;background:#F8FAFC;border:1px solid #E2E8F0;cursor:pointer;font-size:.82rem;font-weight:700;color:#1E293B;">' +
                '<input type="checkbox" class="rb-perm-chk" data-key="' + permKey + '" ' + (isChecked ? 'checked' : '') + ' style="width:16px;height:16px;accent-color:#1D4ED8;">' +
                '<span>' + p + '</span>' +
              '</label>';
            }).join('') +
          '</div>' +
        '</div>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            '<h2 class="page-title" style="margin:0;">✏️ تعديل صلاحيات الدور: ' + role.name + '</h2>' +
            '<span class="badge badge-green">مفعّل</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="btnSaveRolePerms" class="btn btn-primary" style="padding:8px 22px;">💾 حفظ الصلاحيات</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'roles_manager\')">➡️ عودة لقائمة الأدوار</button>' +
          '</div>' +
        '</div>' +

        '<div class="card" style="margin-bottom:16px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:12px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:800;">المسمى الوظيفي للدور</label><input id="rbRoleNameInp" class="form-control" value="' + role.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:800;">نوع الدور</label><select id="rbRoleTypeSel" class="form-control"><option value="مستخدم" ' + (role.type === 'مستخدم' ? 'selected' : '') + '>مستخدم نظام</option><option value="موظف" ' + (role.type === 'موظف' ? 'selected' : '') + '>موظف داخلي</option></select></div>' +
          '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:280px 1fr;gap:16px;align-items:start;">' +
          '<div class="card" style="margin:0;padding:14px;">' +
            '<div style="font-weight:900;font-size:.86rem;color:#0F172A;margin-bottom:10px;">التطبيقات وتخصيص الصلاحيات</div>' +
            sidebarTabsHtml +
          '</div>' +
          '<div>' + matrixCardsHtml + '</div>' +
        '</div>';

      document.getElementById('rbRoleNameInp').oninput = function () { role.name = this.value; };
      document.getElementById('rbRoleTypeSel').onchange = function () { role.type = this.value; };

      container.querySelectorAll('.rb-sec-tab').forEach(function (tab) {
        tab.onclick = function () { activeSectionFilter = tab.getAttribute('data-sec'); drawEditor(); };
      });
      container.querySelectorAll('.rb-perm-chk').forEach(function (chk) {
        chk.onchange = function () {
          var k = chk.getAttribute('data-key');
          var idx = role.granted.indexOf(k);
          if (chk.checked && idx === -1) role.granted.push(k);
          if (!chk.checked && idx !== -1) role.granted.splice(idx, 1);
        };
      });
      container.querySelectorAll('.rb-sec-all').forEach(function (btn) {
        btn.onclick = function () {
          var sId = btn.getAttribute('data-sec');
          var sec = PERMISSIONS_MATRIX.find(function (x) { return x.secId === sId; });
          if (sec) {
            sec.perms.forEach(function (p) { var k = sId + '::' + p; if (role.granted.indexOf(k) === -1) role.granted.push(k); });
            drawEditor();
          }
        };
      });
      container.querySelectorAll('.rb-sec-none').forEach(function (btn) {
        btn.onclick = function () {
          var sId = btn.getAttribute('data-sec');
          role.granted = role.granted.filter(function (k) { return k.indexOf(sId + '::') !== 0; });
          drawEditor();
        };
      });
      document.getElementById('btnSaveRolePerms').onclick = function () {
        appRef.saveDB();
        appRef.toast('✅ تم حفظ صلاحيات الدور (' + role.name + ') بنجاح');
        appRef.navigate('roles_manager');
      };
    }

    drawEditor();
  }

  function initAppsAndRolesSuite() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initAppsAndRolesSuite, 200); return; }

    app.modules.plugin_manager = renderAppPluginManagerScreen;
    app.modules.apps_manager = renderAppPluginManagerScreen;
    app.modules.roles_manager = renderRolesListTableScreen;
    app.modules.roles = renderRolesListTableScreen;

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var hrGrp = app.navTree.find(function (n) { return n.id === 'grp_hr' || (n.title || '').indexOf('الموظفين') !== -1; });
        if (hrGrp && Array.isArray(hrGrp.children)) {
          if (!hrGrp.children.some(function (c) { return c.id === 'roles_manager'; })) {
            hrGrp.children.push({ id: 'roles_manager', title: 'إدارة أدوار الموظفين' });
          }
        }
        var setGrp = app.navTree.find(function (n) { return n.id === 'grp_set' || (n.title || '').indexOf('الإعدادات') !== -1; });
        if (setGrp && Array.isArray(setGrp.children)) {
          if (!setGrp.children.some(function (c) { return c.id === 'plugin_manager'; })) {
            setGrp.children.unshift({ id: 'plugin_manager', title: 'إدارة التطبيقات والوحدات' });
          }
        }
      }
      origBuildSb();
    };

    if (app.db) {
      ensureAppsAndRolesData(app.db);
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (curR === 'plugin_manager' || curR === 'apps_manager') app.navigate('plugin_manager');
      if (curR === 'roles_manager' || curR === 'roles') app.navigate('roles_manager');
    }
  }

  initAppsAndRolesSuite();
})();
