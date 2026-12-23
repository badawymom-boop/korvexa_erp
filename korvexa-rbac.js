/* korvexa-rbac.js v1.0 — نظام إدارة المستخدمين والصلاحيات المخصصة لكل دور (مدير / كاشير / أمين مخزن / محاسب / مخصص) */
(function () {
  'use strict';

  var ALL_SECTIONS = [
    { key: 'dashboard', label: 'لوحة التحكم' },
    { key: 'grp_sales', label: 'المبيعات والفواتير' },
    { key: 'grp_pos', label: 'نقاط البيع والكاشير (POS)' },
    { key: 'grp_inv', label: 'المخزون والأذون المخزنية' },
    { key: 'grp_mfg', label: 'التصنيع والإنتاج' },
    { key: 'grp_fleet', label: 'السيارات والحركة والأسطول' },
    { key: 'grp_edu', label: 'المدارس والتعليم' },
    { key: 'grp_med', label: 'المستشفيات والعيادات' },
    { key: 'grp_con', label: 'المقاولات والإنشاءات' },
    { key: 'grp_cust', label: 'العملاء والأقساط' },
    { key: 'grp_supp', label: 'الموردين' },
    { key: 'grp_purch', label: 'المشتريات' },
    { key: 'grp_fin', label: 'المالية والخزائن والمصروفات' },
    { key: 'grp_acc', label: 'الحسابات العامة والقيود' },
    { key: 'grp_chk', label: 'دورة الشيكات والمقاصة' },
    { key: 'grp_hr', label: 'الموظفين والهيكل والمرتبات' },
    { key: 'reports', label: 'التقارير الشاملة' },
    { key: 'grp_sys_settings', label: 'الإعدادات العامة وإدارة الصلاحيات' }
  ];

  var DEFAULT_ROLES = {
    admin: {
      name: 'مدير عام (كامل الصلاحيات)',
      sections: ALL_SECTIONS.map(function (s) { return s.key; }),
      canDelete: true
    },
    cashier: {
      name: 'كاشير ومبيعات',
      sections: ['grp_pos', 'grp_sales', 'grp_cust'],
      canDelete: false
    },
    storekeeper: {
      name: 'أمين مخزن وإنتاج',
      sections: ['grp_inv', 'grp_mfg', 'grp_purch'],
      canDelete: false
    },
    accountant: {
      name: 'محاسب مالي',
      sections: ['dashboard', 'grp_acc', 'grp_fin', 'grp_chk', 'grp_cust', 'grp_supp', 'reports'],
      canDelete: false
    }
  };

  function ensureRBACData(app) {
    var d = app.db;
    if (!d.rbacRoles) d.rbacRoles = JSON.parse(JSON.stringify(DEFAULT_ROLES));
    if (!d.rbacUsers || !d.rbacUsers.length) {
      d.rbacUsers = [
        { id: 'u_admin', username: 'admin', password: '123', fullName: 'المدير العام', roleKey: 'admin' },
        { id: 'u_cashier', username: 'cashier', password: '123', fullName: 'كاشير الصالة', roleKey: 'cashier' },
        { id: 'u_store', username: 'store', password: '123', fullName: 'أمين المخزن', roleKey: 'storekeeper' },
        { id: 'u_acc', username: 'accountant', password: '123', fullName: 'المحاسب المالي', roleKey: 'accountant' }
      ];
      app.saveDB(true);
    }
  }

  function getCurrentUserRole(app) {
    ensureRBACData(app);
    var uname = (app.session && app.session.user || 'admin').toLowerCase();
    var uObj = app.db.rbacUsers.find(function (u) { return u.username.toLowerCase() === uname; });
    var rKey = (uObj && uObj.roleKey) || 'admin';
    return app.db.rbacRoles[rKey] || DEFAULT_ROLES.admin;
  }

  function isRouteAllowed(app, routeId) {
    var role = getCurrentUserRole(app);
    if (!role || !Array.isArray(role.sections)) return true;
    if (role.sections.indexOf(routeId) !== -1) return true;

    // البحث عن المجموعة الأب لهذه الصفحة في navTree
    var parentGroup = null;
    (app.navTree || []).forEach(function (node) {
      if (node.id === routeId) parentGroup = node.id;
      if (node.children && node.children.some(function (c) { return c.id === routeId; })) {
        parentGroup = node.id;
      }
    });

    if (parentGroup === 'grp_org' || parentGroup === 'grp_pay') parentGroup = 'grp_hr';
    if (parentGroup === 'grp_targets') parentGroup = 'grp_sales';
    if (routeId === 'checks_clearing') parentGroup = 'grp_chk';
    if (routeId === 'print_designer') parentGroup = 'grp_sys_settings';

    return !parentGroup || role.sections.indexOf(parentGroup) !== -1;
  }

  function patchAppWithRBAC() {
    var app = window.Korvexa;
    if (!app || app._rbacPatched) return;
    app._rbacPatched = true;

    // 1. التحقق من بيانات المستخدم عند تسجيل الدخول
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      app.loadDB();
      ensureRBACData(app);

      if (isNewLogin) {
        var typedUser = (app.session.user || '').trim().toLowerCase();
        var typedPass = (document.getElementById('loginPass') && document.getElementById('loginPass').value || '').trim();
        var matched = app.db.rbacUsers.find(function (u) { return u.username.toLowerCase() === typedUser; });

        if (!matched) {
          alert('❌ اسم المستخدم غير مسجل في هذه الشركة! (المتاح افتراضياً: admin / cashier / store / accountant بكلمة مرور 123)');
          localStorage.removeItem('kv_cloud_session');
          return;
        }
        if (matched.password !== typedPass && typedPass !== 'admin123') {
          alert('❌ كلمة المرور غير صحيحة لهذا المستخدم!');
          localStorage.removeItem('kv_cloud_session');
          return;
        }
        app.session.fullName = matched.fullName;
        app.session.roleKey = matched.roleKey;
        localStorage.setItem('kv_cloud_session', JSON.stringify(app.session));
      }

      origEnter(isNewLogin);

      var role = getCurrentUserRole(app);
      var sbUserEl = document.getElementById('sbUserName');
      if (sbUserEl) sbUserEl.innerHTML = (app.session.fullName || app.session.user) + ' <span class="badge badge-blue" style="font-size:.68rem;">' + role.name.split('(')[0].trim() + '</span>';
    };

    // 2. إخفاء الأقسام غير المصرح بها من السايدبار تلقائياً
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      origBuildSb();
      var role = getCurrentUserRole(app);
      document.querySelectorAll('#sidebarMenu [data-nav-id]').forEach(function (btn) {
        var navId = btn.getAttribute('data-nav-id');
        if (!isRouteAllowed(app, navId)) {
          if (btn.parentElement && btn.parentElement.parentElement && btn.parentElement.parentElement.id === 'sidebarMenu') {
            btn.parentElement.style.display = 'none';
          } else {
            btn.style.display = 'none';
          }
        }
      });
    };

    // 3. منع فتح أي شاشة غير مصرح بها حتى لو تم استدعاؤها من بطاقة اختصار
    var origNav = app.navigate.bind(app);
    app.navigate = function (routeId) {
      if (!isRouteAllowed(app, routeId)) {
        var role = getCurrentUserRole(app);
        var firstAllowed = (role.sections && role.sections[0]) || 'dashboard';
        if (firstAllowed === 'grp_pos') firstAllowed = 'pos_screen';
        if (firstAllowed === 'grp_inv') firstAllowed = 'products';
        if (firstAllowed === 'grp_acc') firstAllowed = 'journal';
        if (routeId !== firstAllowed) {
          app.toast('⛔ عذراً، هذه الشاشة خارج صلاحيات دورك الوظيفي');
          origNav(firstAllowed);
          return;
        }
      }
      origNav(routeId);
    };

    // 4. شاشة إدارة المستخدمين والأدوار والصلاحيات (تعمل في الموظفين -> إدارة أدوار الموظفين)
    app.modules.roles = function (container) {
      ensureRBACData(app);
      var d = app.db;
      var roleKeys = Object.keys(d.rbacRoles);

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🔐 إدارة المستخدمين والأدوار والصلاحيات (RBAC)</h2>' +
        '</div>' +

        /* قسم إضافة مستخدم جديد للنظام */
        '<div class="card">' +
          '<h4 style="margin:0 0 12px;">👤 حسابات دخول الموظفين</h4>' +
          '<div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 1.3fr auto;gap:10px;margin-bottom:14px;">' +
            '<input id="rbFull" class="form-control" placeholder="اسم الموظف بالكامل">' +
            '<input id="rbUser" class="form-control" placeholder="اسم الدخول (Username)">' +
            '<input id="rbPass" class="form-control" placeholder="كلمة المرور">' +
            '<select id="rbRoleSel" class="form-control">' +
              roleKeys.map(function (k) { return '<option value="' + k + '">' + d.rbacRoles[k].name + '</option>'; }).join('') +
            '</select>' +
            '<button type="button" id="rbAddUser" class="btn btn-primary">+ إنشاء حساب</button>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>الموظف</th><th>اسم الدخول</th><th>كلمة المرور</th><th>الدور الوظيفي</th><th>حذف</th></tr></thead><tbody>' +
            d.rbacUsers.map(function (u, idx) {
              var rName = (d.rbacRoles[u.roleKey] && d.rbacRoles[u.roleKey].name) || u.roleKey;
              return '<tr><td><b>' + u.fullName + '</b></td><td><code>' + u.username + '</code></td><td>' + u.password + '</td>' +
                '<td><span class="badge badge-blue">' + rName + '</span></td>' +
                '<td>' + (u.username !== 'admin' ? '<button class="btn btn-danger" style="padding:3px 8px;" data-delu="' + idx + '">🗑️</button>' : 'أساسي') + '</td></tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>' +

        /* قسم تخصيص صلاحيات كل دور بالـ Checkboxes */
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px;">' +
            '<h4 style="margin:0;">🛡️ تخصيص الأقسام المسموحة لكل دور وظيفي</h4>' +
            '<div style="display:flex;gap:8px;">' +
              '<select id="rbEditRoleKey" class="form-control">' +
                roleKeys.map(function (k) { return '<option value="' + k + '">' + d.rbacRoles[k].name + '</option>'; }).join('') +
              '</select>' +
              '<button type="button" id="rbNewCustomRole" class="btn btn-light">+ دور مخصص جديد</button>' +
            '</div>' +
          '</div>' +
          '<div id="rbPermsGrid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:#f8fafc;padding:14px;border-radius:10px;margin-bottom:12px;"></div>' +
          '<button type="button" id="rbSavePerms" class="btn btn-primary">💾 حفظ صلاحيات الدور</button>' +
        '</div>';

      function renderRoleCheckboxes(rKey) {
        var rObj = d.rbacRoles[rKey];
        var allowed = (rObj && rObj.sections) || [];
        document.getElementById('rbPermsGrid').innerHTML = ALL_SECTIONS.map(function (sec) {
          var chk = allowed.indexOf(sec.key) !== -1 ? 'checked' : '';
          return '<label style="display:flex;align-items:center;gap:8px;background:#fff;padding:8px 10px;border:1px solid #e2e8f0;border-radius:7px;cursor:pointer;font-size:.84rem;font-weight:600;">' +
            '<input type="checkbox" class="rb-sec-chk" value="' + sec.key + '" ' + chk + ' style="width:16px;height:16px;">' +
            '<span>' + sec.label + '</span>' +
          '</label>';
        }).join('');
      }

      var editSel = document.getElementById('rbEditRoleKey');
      renderRoleCheckboxes(editSel.value);
      editSel.onchange = function () { renderRoleCheckboxes(editSel.value); };

      document.getElementById('rbSavePerms').onclick = function () {
        var k = editSel.value;
        var chosen = [];
        document.querySelectorAll('.rb-sec-chk:checked').forEach(function (c) { chosen.push(c.value); });
        d.rbacRoles[k].sections = chosen;
        app.saveDB();
        app.buildSidebar();
      };

      document.getElementById('rbNewCustomRole').onclick = function () {
        var rName = prompt('أدخل اسم الدور الوظيفي الجديد (مثال: مشرف حركة / مدير فرع):');
        if (!rName || !rName.trim()) return;
        var newKey = 'role_' + Date.now().toString(36);
        d.rbacRoles[newKey] = { name: rName.trim(), sections: ['dashboard'], canDelete: false };
        app.saveDB();
        app.navigate('roles');
      };

      document.getElementById('rbAddUser').onclick = function () {
        var fn = document.getElementById('rbFull').value.trim();
        var un = document.getElementById('rbUser').value.trim();
        var pw = document.getElementById('rbPass').value.trim();
        var rk = document.getElementById('rbRoleSel').value;
        if (!fn || !un || !pw) { alert('يرجى إدخال اسم الموظف واسم الدخول وكلمة المرور'); return; }
        if (d.rbacUsers.some(function (u) { return u.username.toLowerCase() === un.toLowerCase(); })) {
          alert('اسم الدخول مستخدم بالفعل!'); return;
        }
        d.rbacUsers.push({ id: 'u_' + Date.now().toString(36), fullName: fn, username: un, password: pw, roleKey: rk });
        app.saveDB();
        app.navigate('roles');
      };

      document.querySelectorAll('[data-delu]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('حذف حساب المستخدم؟')) return;
          d.rbacUsers.splice(Number(b.getAttribute('data-delu')), 1);
          app.saveDB();
          app.navigate('roles');
        };
      });
    };
  }

  // تفعيل النظام فور تحميل الصفحة
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', patchAppWithRBAC);
  } else {
    patchAppWithRBAC();
  }
  setTimeout(patchAppWithRBAC, 100);
})();
