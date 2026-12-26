/* korvexa-apps-roles-pro.js v1.0 — مدير التطبيقات والوحدات (Plugin Manager) + مصفوفة أدوار وصلاحيات المستخدمين الدقيقة (RBAC Matrix) */
(function () {
  'use strict';

  // 1. كتالوج التطبيقات والوحدات المقسم حسب الإدارات (مطابق للصورة الأولى والأخيرة)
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

  // 2. مصفوفة الصلاحيات التفصيلية لكل دور وظيفي (مطابقة للصور من 2 إلى 7)
  var PERMISSIONS_MATRIX = [
    {
      secId: 'perm_pos',
      secName: 'نقاط البيع (POS)',
      perms: [
        'إدارة أجهزة نقاط البيع', 'بدء وإنهاء جلسات البيع', 'إغلاق جلسات وورديات المستخدمين',
        'عرض جميع الجلسات', 'تأكيد إغلاق جلسات العملة', 'إدارة شاشة ملاحظات نقاط البيع'
      ]
    },
    {
      secId: 'perm_sales',
      secName: 'المبيعات والفواتير',
      perms: [
        'إضافة فاتورة مبيعات', 'تعديل وحذف الفواتير', 'عرض جميع الفواتير', 'عرض فواتيره الخاصة فقط',
        'تعديل أسعار البيع في الفاتورة', 'إضافة خصم على الفاتورة', 'إدارة عروض الأسعار',
        'إضافة وتعديل مرتجعات المبيعات', 'إدارة إشعارات الدائن', 'إدارة الأقساط والائتمان'
      ]
    },
    {
      secId: 'perm_clients',
      secName: 'العملاء وعلاقات العملاء',
      perms: [
        'إضافة عميل جديد', 'تعديل بيانات العملاء', 'حذف عميل', 'عرض جميع العملاء',
        'عرض عملائه الخاصين فقط', 'إدارة تصنيفات العملاء', 'عرض كشوف حسابات العملاء'
      ]
    },
    {
      secId: 'perm_inventory',
      secName: 'المخزون والأذون المخزنية',
      perms: [
        'إضافة منتج جديد', 'تعديل بيانات وأسعار المنتجات', 'حذف منتج', 'إضافة إذن إضافة / صرف مخزني',
        'اعتماد الأذون المخزنية', 'إجراء التحويلات بين المستودعات', 'إجراء الجرد والتسويات المخزنية',
        'عرض تكلفة الشراء للمنتجات'
      ]
    },
    {
      secId: 'perm_purchases',
      secName: 'المشتريات والموردين',
      perms: [
        'إضافة فاتورة شراء', 'تعديل وحذف فواتير الشراء', 'عرض جميع فواتير الشراء',
        'إضافة مورد جديد', 'تعديل بيانات الموردين', 'إدارة مرتجعات المشتريات'
      ]
    },
    {
      secId: 'perm_finance',
      secName: 'المالية والخزائن والبنوك',
      perms: [
        'إضافة سند قبض', 'إضافة سند صرف / مصروف', 'تعديل وحذف السندات', 'عرض جميع الخزائن والبنوك',
        'إجراء التحويلات بين الخزائن والبنوك', 'إدارة طرق الدفع وبوابات التحصيل', 'إدارة دورة الشيكات'
      ]
    },
    {
      secId: 'perm_accounting',
      secName: 'الحسابات العامة والقيود والأصول',
      perms: [
        'إضافة قيد يومية يدوي', 'تعديل وعكس القيود اليومية', 'حذف القيود اليومية',
        'إدارة دليل الحسابات الشجري', 'إدارة مراكز التكلفة', 'إدارة الأصول الثابتة واحتساب الإهلاك',
        'عرض ميزان المراجعة والقوائم المالية'
      ]
    },
    {
      secId: 'perm_hr',
      secName: 'الموارد البشرية والمرتبات',
      perms: [
        'إضافة وتعديل الموظفين', 'إدارة الهيكل التنظيمي', 'إصدار مسيرات الرواتب',
        'اعتماد صرف الرواتب', 'إدارة الحضور والانصراف والإجازات', 'إدارة السلف والعهد'
      ]
    },
    {
      secId: 'perm_mfg',
      secName: 'التصنيع والقطاعات المتخصصة',
      perms: [
        'إدارة قوائم المواد (BOM)', 'إصدار واعتماد أوامر التصنيع', 'إدارة السيارات والأسطول',
        'إدارة المقاولات والمستخلصات', 'إدارة المدارس والعيادات'
      ]
    },
    {
      secId: 'perm_settings',
      secName: 'الإعدادات والصلاحيات',
      perms: [
        'إدارة التطبيقات والوحدات', 'إدارة أدوار وصلاحيات المستخدمين', 'تعديل إعدادات الشركة والضرائب',
        'إدارة النسخ الاحتياطي والمزامنة السحابية'
      ]
    }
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
        { id: 'role_admin', name: 'المدير العام (System Admin)', type: 'موظف', active: true, granted: allPerms.slice() },
        { id: 'role_manager', name: 'مدير فرع / مشرف (Manager)', type: 'موظف', active: true, granted: allPerms.filter(function (x) { return x.indexOf('perm_settings') === -1; }) },
        { id: 'role_accountant', name: 'محاسب عام (Accountant)', type: 'موظف', active: true, granted: allPerms.filter(function (x) { return x.indexOf('perm_accounting') === 0 || x.indexOf('perm_finance') === 0 || x.indexOf('perm_purchases') === 0; }) },
        { id: 'role_cashier', name: 'كاشير ومبيعات (Sales & POS)', type: 'موظف', active: true, granted: allPerms.filter(function (x) { return x.indexOf('perm_pos') === 0 || x.indexOf('perm_sales') === 0 || x.indexOf('perm_clients') === 0; }) },
        { id: 'role_store', name: 'أمين مخزن (Storekeeper)', type: 'موظف', active: true, granted: allPerms.filter(function (x) { return x.indexOf('perm_inventory') === 0; }) }
      ];
    }
  }

  // شاشة 1: مدير التطبيقات والوحدات (App & Plugin Manager)
  function renderAppPluginManagerScreen(container, appRef) {
    var d = appRef.db;
    ensureAppsAndRolesData(d);

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">🧩 إدارة التطبيقات والوحدات (Plugin Manager)</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">تفعيل أو تعطيل تطبيقات ووحدات النظام لتخصيص القائمة الجانبية بما يناسب نشاط شركتك</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="btnSavePluginsState" class="btn btn-primary" style="padding:8px 22px;">💾 حفظ التغييرات</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'roles_manager\')">🛡️ إدارة أدوار المستخدمين</button>' +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px;">' +
        APPS_PLUGIN_GROUPS.map(function (grp) {
          return '<div class="card" style="margin:0;padding:18px;">' +
            '<div style="font-weight:900;font-size:.98rem;color:#1D4ED8;border-bottom:1px solid #E2E8F0;padding-bottom:10px;margin-bottom:12px;">' +
              grp.icon + ' ' + grp.group +
            '</div>' +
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

  // شاشة 2: إدارة أدوار وصلاحيات المستخدمين الدقيقة (مطابقة للصور من 2 إلى 7)
  function renderRolesAndPermissionsScreen(container, appRef) {
    var d = appRef.db;
    ensureAppsAndRolesData(d);
    var activeRoleIdx = 0;
    var activeSectionFilter = 'ALL';

    function drawRolesUI() {
      var role = d.customRoles[activeRoleIdx] || d.customRoles[0];
      var totalAllPerms = 0;
      PERMISSIONS_MATRIX.forEach(function (s) { totalAllPerms += s.perms.length; });

      var roleOptions = d.customRoles.map(function (r, i) {
        return '<option value="' + i + '" ' + (i === activeRoleIdx ? 'selected' : '') + '>' + r.name + '</option>';
      }).join('');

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
        /* 1. الترويسة */
        '<div class="page-header">' +
          '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">' +
            '<h2 class="page-title" style="margin:0;">🛡️ الأدوار الوظيفية وصلاحيات المستخدمين</h2>' +
            '<span class="badge badge-green">مفعّل</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnSaveRolePerms" class="btn btn-primary" style="padding:8px 22px;">💾 حفظ الصلاحيات</button>' +
            '<button type="button" id="btnNewCustomRole" class="btn btn-info">+ دور وظيفي جديد</button>' +
          '</div>' +
        '</div>' +

        /* 2. شريط اختيار الدور الوظيفي واسمه */
        '<div class="card" style="margin-bottom:16px;">' +
          '<div style="display:grid;grid-template-columns:1.2fr 1.2fr 1fr;gap:12px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:800;">اختر الدور الوظيفي للتعديل</label><select id="rbRoleSelect" class="form-control">' + roleOptions + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:800;">المسمى الوظيفي للدور</label><input id="rbRoleNameInp" class="form-control" value="' + role.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:800;">نوع الدور</label><select id="rbRoleTypeSel" class="form-control"><option value="موظف" ' + (role.type === 'موظف' ? 'selected' : '') + '>موظف داخلي</option><option value="مستخدم" ' + (role.type === 'مستخدم' ? 'selected' : '') + '>مستخدم فرع</option></select></div>' +
          '</div>' +
        '</div>' +

        /* 3. الهيكل المقسّم (يمين: قائمة التطبيقات والأقسام بالعداد / يسار: مصفوفة الصلاحيات) */
        '<div style="display:grid;grid-template-columns:280px 1fr;gap:16px;align-items:start;">' +
          '<div class="card" style="margin:0;padding:14px;">' +
            '<div style="font-weight:900;font-size:.86rem;color:#0F172A;margin-bottom:10px;">التطبيقات وتخصيص الصلاحيات</div>' +
            sidebarTabsHtml +
          '</div>' +
          '<div>' + matrixCardsHtml + '</div>' +
        '</div>';

      // أحداث التفاعل
      document.getElementById('rbRoleSelect').onchange = function () {
        activeRoleIdx = Number(this.value || 0);
        drawRolesUI();
      };
      document.getElementById('rbRoleNameInp').oninput = function () {
        role.name = this.value;
      };
      document.getElementById('rbRoleTypeSel').onchange = function () {
        role.type = this.value;
      };

      container.querySelectorAll('.rb-sec-tab').forEach(function (tab) {
        tab.onclick = function () {
          activeSectionFilter = tab.getAttribute('data-sec');
          drawRolesUI();
        };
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
            sec.perms.forEach(function (p) {
              var k = sId + '::' + p;
              if (role.granted.indexOf(k) === -1) role.granted.push(k);
            });
            drawRolesUI();
          }
        };
      });

      container.querySelectorAll('.rb-sec-none').forEach(function (btn) {
        btn.onclick = function () {
          var sId = btn.getAttribute('data-sec');
          role.granted = role.granted.filter(function (k) { return k.indexOf(sId + '::') !== 0; });
          drawRolesUI();
        };
      });

      document.getElementById('btnNewCustomRole').onclick = function () {
        var rName = prompt('أدخل اسم الدور الوظيفي الجديد (مثال: مشرف مبيعات / مراجع حسابات):');
        if (!rName || !rName.trim()) return;
        d.customRoles.push({
          id: 'role_' + Date.now().toString(36),
          name: rName.trim(),
          type: 'موظف',
          active: true,
          granted: []
        });
        activeRoleIdx = d.customRoles.length - 1;
        drawRolesUI();
      };

      document.getElementById('btnSaveRolePerms').onclick = function () {
        appRef.saveDB();
        appRef.toast('✅ تم حفظ مصفوفة الصلاحيات للدور (' + role.name + ') بنجاح');
        drawRolesUI();
      };
    }

    drawRolesUI();
  }

  function initAppsAndRolesSuite() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initAppsAndRolesSuite, 200); return; }

    app.modules.plugin_manager = renderAppPluginManagerScreen;
    app.modules.apps_manager = renderAppPluginManagerScreen;
    app.modules.roles_manager = renderRolesAndPermissionsScreen;
    app.modules.roles = renderRolesAndPermissionsScreen;

    // إضافة "إدارة التطبيقات" و"إدارة أدوار المستخدمين" في السايدبار تحت الإعدادات
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var setGrp = app.navTree.find(function (n) { return n.id === 'grp_set' || (n.title || '').indexOf('الإعدادات') !== -1; });
        if (setGrp && Array.isArray(setGrp.children)) {
          if (!setGrp.children.some(function (c) { return c.id === 'plugin_manager'; })) {
            setGrp.children.unshift({ id: 'plugin_manager', title: 'إدارة التطبيقات والوحدات' });
          }
          if (!setGrp.children.some(function (c) { return c.id === 'roles_manager'; })) {
            setGrp.children.unshift({ id: 'roles_manager', title: 'إدارة أدوار المستخدمين' });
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
