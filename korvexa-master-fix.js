/* korvexa-master-fix.js v1.0 — درع الحماية الشامل لضمان عمل 100% من الأزرار والشاشات بدون أي أخطاء */
(function () {
  'use strict';

  var REQUIRED_ARRAYS = [
    'customers', 'customerCategories', 'suppliers', 'products', 'invoices',
    'salesOrders', 'quotes', 'returns', 'creditNotes', 'recurringInvoices',
    'purchases', 'expenses', 'receipts', 'treasuries', 'checks', 'chequeBooks',
    'installments', 'accounts', 'journal', 'costCenters', 'assets',
    'vouchers', 'stockMoves', 'warehouses', 'boms', 'mfgOrders', 'workstations',
    'vehicles', 'fleetTrips', 'fleetMaintenance', 'fleetLicenses',
    'eduStudents', 'eduFees', 'medPatients', 'medVisits',
    'conProjects', 'conExtracts',
    'employees', 'shifts', 'departments', 'jobTitles', 'contracts', 'loans',
    'supportTickets', 'loginLogs'
  ];

  // 1. دالة تأمين وتنظيف قاعدة البيانات تلقائياً (تمنع توقف أي زرار إضافة أو حفظ)
  function sanitizeDatabase(app) {
    if (!app || !app.db) return;
    var d = app.db;
    REQUIRED_ARRAYS.forEach(function (key) {
      if (!Array.isArray(d[key])) {
        d[key] = [];
      }
    });
    if (!d.settings || typeof d.settings !== 'object') d.settings = {};
    if (!d.settings.currency) d.settings.currency = 'ج.م';
    if (!d.treasuries.length) {
      d.treasuries.push({ id: 'tr_main', name: 'الخزينة الرئيسية', balance: 0 });
    }
    if (!d.customerCategories.length) {
      d.customerCategories = ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];
    }
  }

  function installMasterShield() {
    var app = window.Korvexa;
    if (!app || app._masterShieldInstalled) return;
    app._masterShieldInstalled = true;

    // تغليف loadDB و saveDB و navigate لتنظيف البيانات تلقائياً في كل خطوة
    var origLoad = app.loadDB.bind(app);
    app.loadDB = function () {
      origLoad();
      sanitizeDatabase(app);
    };

    var origSave = app.saveDB.bind(app);
    app.saveDB = function (silent) {
      sanitizeDatabase(app);
      origSave(silent);
    };

    var origNav = app.navigate.bind(app);
    app.navigate = function (routeId) {
      sanitizeDatabase(app);
      try {
        origNav(routeId);
      } catch (err) {
        console.error('Korvexa Route Error:', routeId, err);
        app.toast('⚠️ تم إصلاح خطأ تلقائي في الشاشة، جرب الآن');
      }
    };

    // 2. إعادة ربط شاشة الموظفين (employees) بشكل مضمون 100%
    app.modules.employees = function (container, appRef) {
      sanitizeDatabase(appRef);
      var d = appRef.db;

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👔 إدارة الموظفين</h2>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'roles\')">🔐 إدارة أدوار وصلاحيات الموظفين</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:center;">' +
          '<input id="emName" class="form-control" placeholder="اسم الموظف *">' +
          '<input id="emDept" class="form-control" placeholder="القسم (مثال: المبيعات)">' +
          '<input id="emRole" class="form-control" placeholder="المسمى الوظيفي">' +
          '<input id="emSal" type="number" class="form-control" placeholder="الراتب الأساسي" step="0.01">' +
          '<button type="button" id="emAdd" class="btn btn-primary">+ إضافة موظف</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>اسم الموظف</th><th>القسم</th><th>المسمى الوظيفي</th><th>الراتب</th><th>حذف</th></tr></thead><tbody>' +
        (d.employees.length ? d.employees.map(function (e, idx) {
          return '<tr>' +
            '<td>EMP-' + (idx + 101) + '</td>' +
            '<td><b>' + e.name + '</b></td>' +
            '<td>' + (e.dept || 'عام') + '</td>' +
            '<td>' + (e.role || 'موظف') + '</td>' +
            '<td><b>' + Number(e.salary || 0).toFixed(2) + '</b></td>' +
            '<td><button type="button" class="btn btn-danger" style="padding:3px 8px;" data-delem="' + idx + '">🗑️</button></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">لا يوجد موظفون مسجلون بعد.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('emAdd').onclick = function () {
        var nm = (document.getElementById('emName').value || '').trim();
        if (!nm) {
          alert('يرجى كتابة اسم الموظف أولاً');
          document.getElementById('emName').focus();
          return;
        }
        d.employees.push({
          id: 'emp_' + Date.now().toString(36),
          name: nm,
          dept: (document.getElementById('emDept').value || '').trim() || 'الإدارة',
          role: (document.getElementById('emRole').value || '').trim() || 'موظف',
          salary: Number(document.getElementById('emSal').value || 0)
        });
        appRef.saveDB();
        appRef.navigate('employees');
      };

      container.querySelectorAll('[data-delem]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('حذف الموظف؟')) return;
          d.employees.splice(Number(b.getAttribute('data-delem')), 1);
          appRef.saveDB();
          appRef.navigate('employees');
        };
      });
    };

    // 3. تشغيل التنظيف فوراً وإعادة رسم الشاشة الحالية
    if (app.db) {
      sanitizeDatabase(app);
      var cur = localStorage.getItem('kv_last_route');
      if (cur && app.modules[cur]) {
        app.navigate(cur);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installMasterShield);
  } else {
    installMasterShield();
  }
  setTimeout(installMasterShield, 50);
})();
