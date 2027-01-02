/* ============================================================================
   Korvexa Cloud ERP v35.0 — Complete Enterprise Sidebar (Zero Duplicates),
   AI Executive Copilot, Sector Suites (Contracting, Schools, Clinics) &
   Unified Competitive Pricing Plans
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const App = (KX.App = {});
  const UI = KX.UI;

  const NAV = [
    { id: 'dashboard', title: 'لوحة التحكم', titleEn: 'Dashboard', icon: '🏠' },
      { group: 'المبيعات', groupEn: 'Sales', icon: '💼', items: [
      { id: 'sales_orders', title: 'إدارة أوامر البيع', titleEn: 'Sales Orders', icon: '📋' },
      { id: 'invoices', title: 'إدارة الفواتير', titleEn: 'Invoices', icon: '🧾' },
      { id: 'new_invoice', title: 'إنشاء فاتورة', titleEn: 'New Invoice', icon: '➕' },
      { id: 'quotes', title: 'إدارة عروض الأسعار', titleEn: 'Quotations', icon: '📄' },
      { id: 'sales_returns', title: 'الفواتير المرتجعة', titleEn: 'Sales Returns', icon: '↩️' },
      { id: 'receipt_vouchers', title: 'مدفوعات العملاء', titleEn: 'Customer Payments', icon: '📥' },
      { id: 'settings_tax', title: 'إعدادات المبيعات والضرائب', titleEn: 'Sales & Tax Settings', icon: '⚙️' }
    ] },
    { group: 'نقاط البيع', groupEn: 'Point of Sale', icon: '🛒', items: [
      { id: 'pos', title: 'بدء البيع (POS)', titleEn: 'Start Selling (POS)', icon: '🛒' },
      { id: 'pos_sessions', title: 'الجلسات', titleEn: 'POS Sessions', icon: '🖥️' },
      { id: 'pos_reports', title: 'تقرير نقاط البيع', titleEn: 'POS Reports', icon: '📊' },
      { id: 'pos_settings', title: 'إعدادات نقاط البيع', titleEn: 'POS Settings', icon: '⚙️' }
    ] },
    { group: 'التصنيع', groupEn: 'Manufacturing', icon: '🛠️', items: [
      { id: 'mfg_bom', title: 'قوائم مواد الإنتاج', titleEn: 'Bill of Materials', icon: '📋' },
      { id: 'mfg_plans', title: 'خطط الإنتاج', titleEn: 'Production Plans', icon: '📅' },
      { id: 'mfg_orders', title: 'أوامر التصنيع', titleEn: 'Manufacturing Orders', icon: '⚙️' },
      { id: 'mfg_overhead', title: 'التكاليف غير المباشرة', titleEn: 'Indirect Costs', icon: '💸' },
      { id: 'mfg_stations', title: 'محطات العمل', titleEn: 'Workstations', icon: '🏭' },
      { id: 'mfg_settings', title: 'الإعدادات', titleEn: 'Manufacturing Settings', icon: '🔧' }
    ] },
    { group: 'المقاولات والمشاريع', groupEn: 'Projects & Contracting', icon: '🏗️', items: [
      { id: 'projects_list', title: 'المشاريع ومراكز التكلفة', titleEn: 'Projects & Cost Centers', icon: '🏗️' },
      { id: 'projects_boq', title: 'مستخلصات الأعمال (BOQ)', titleEn: 'Work Certificates (BOQ)', icon: '📑' }
    ] },
    { group: 'المدارس والأكاديميات', groupEn: 'Schools & Academies', icon: '🎓', items: [
      { id: 'edu_students', title: 'سجل الطلاب والأقساط', titleEn: 'Students & Tuition', icon: '🎓' },
      { id: 'edu_fees', title: 'إيصالات الرسوم الدراسية', titleEn: 'Tuition Receipts', icon: '🧾' }
    ] },
    { group: 'العيادات والمراكز الطبية', groupEn: 'Clinics & Medical', icon: '🏥', items: [
      { id: 'med_patients', title: 'ملفات المرضى', titleEn: 'Patients Registry', icon: '🏥' },
      { id: 'med_visits', title: 'الكشوفات ونسب الأطباء', titleEn: 'Medical Visits & Shares', icon: '🩺' }
    ] },
    { group: 'العملاء', groupEn: 'Customers', icon: '🤝', items: [
      { id: 'customers', title: 'إدارة العملاء', titleEn: 'Customers', icon: '👥' },
      { id: 'customer_statement', title: 'كشف حساب عميل', titleEn: 'Customer Statement', icon: '📑' },
      { id: 'mkt_loyalty', title: 'برنامج الولاء', titleEn: 'Loyalty Program', icon: '⭐' }
    ] },
    { group: 'المخزون', groupEn: 'Inventory', icon: '📦', items: [
      { id: 'products', title: 'المنتجات والخدمات', titleEn: 'Products & Services', icon: '🏷️' },
      { id: 'stock_levels', title: 'أرصدة المخزون', titleEn: 'Stock Levels', icon: '📊' },
      { id: 'stock_vouchers', title: 'إدارة الأذون المخزنية', titleEn: 'Stock Vouchers', icon: '📋' },
      { id: 'stock_transfers', title: 'التحويلات المخزنية', titleEn: 'Stock Transfers', icon: '🔄' },
      { id: 'warehouses', title: 'المستودعات', titleEn: 'Warehouses', icon: '🏬' },
      { id: 'stock_adjustments', title: 'إدارة الجرد', titleEn: 'Stock Adjustments', icon: '⚖️' },
      { id: 'stock_card', title: 'كارت حركة صنف', titleEn: 'Item Stock Card', icon: '🔍' },
      { id: 'master_taxonomies', title: 'التصنيفات والوحدات', titleEn: 'Categories & Units', icon: '🗂️' }
    ] },
    { group: 'المشتريات', groupEn: 'Purchases', icon: '🚚', items: [
      { id: 'purchases', title: 'فواتير الشراء', titleEn: 'Purchase Bills', icon: '📦' },
      { id: 'new_purchase', title: 'فاتورة شراء جديدة', titleEn: 'New Purchase', icon: '➕' },
      { id: 'purchase_returns', title: 'مرتجعات المشتريات', titleEn: 'Purchase Returns', icon: '↩️' },
      { id: 'suppliers', title: 'إدارة الموردين', titleEn: 'Suppliers', icon: '🏭' },
      { id: 'supplier_statement', title: 'كشف حساب مورد', titleEn: 'Supplier Statement', icon: '📑' },
      { id: 'payment_vouchers', title: 'مدفوعات الموردين', titleEn: 'Supplier Payments', icon: '📤' }
    ] },
    { group: 'المالية', groupEn: 'Finance', icon: '💰', items: [
      { id: 'expenses', title: 'المصروفات', titleEn: 'Expenses', icon: '💸' },
      { id: 'treasuries', title: 'خزائن وحسابات بنكية', titleEn: 'Treasuries & Banks', icon: '🏦' },
      { id: 'treasury_transfers', title: 'تحويلات السيولة', titleEn: 'Liquidity Transfers', icon: '💱' },
      { id: 'payment_methods', title: 'طرق الدفع', titleEn: 'Payment Methods', icon: '💳' }
    ] },
    { group: 'الحسابات العامة', groupEn: 'General Ledger', icon: '📒', items: [
      { id: 'journal', title: 'القيود اليومية', titleEn: 'Journal Entries', icon: '📒' },
      { id: 'new_journal', title: 'أضف قيد', titleEn: 'New Journal Entry', icon: '✍️' },
      { id: 'coa', title: 'دليل الحسابات', titleEn: 'Chart of Accounts', icon: '🌳' },
      { id: 'assets', title: 'الأصول', titleEn: 'Fixed Assets', icon: '🏗️' },
      { id: 'acc_mapping', title: 'إعدادات الحسابات العامة', titleEn: 'GL Account Mapping', icon: '🧭' }
    ] },
    { group: 'دورة الشيكات', groupEn: 'Checks Cycle', icon: '🧾', items: [
      { id: 'checks_out', title: 'الشيكات المدفوعة', titleEn: 'Outgoing Checks', icon: '📤' },
      { id: 'checks_in', title: 'الشيكات المستلمة', titleEn: 'Incoming Checks', icon: '📥' },
      { id: 'checks_clearing', title: 'تقرير مقاصة الشيكات', titleEn: 'Checks Clearing Report', icon: '⚖️' }
    ] },
    { group: 'الموظفين', groupEn: 'Employees', icon: '👔', items: [
      { id: 'employees', title: 'إدارة الموظفين', titleEn: 'Employees', icon: '👔' },
      { id: 'settings_users', title: 'إدارة أدوار الموظفين والفروع', titleEn: 'Employee Roles & Branches', icon: '👥' }
    ] },
    { group: 'الحضور والانصراف', groupEn: 'Attendance', icon: '⏰', items: [
      { id: 'attendance', title: 'سجل الحضور والانصراف', titleEn: 'Attendance Log', icon: '⏰' },
      { id: 'leaves', title: 'الإجازات', titleEn: 'Leaves', icon: '🏖️' },
      { id: 'bfp_devices', title: 'أجهزة البصمة', titleEn: 'Biometric Devices', icon: '🖥️' },
      { id: 'bfp_punch', title: 'التبصيم المباشر', titleEn: 'Live Punch', icon: '👆' },
      { id: 'bfp_sheet', title: 'شيت البصمة', titleEn: 'Biometric Sheet', icon: '📊' }
    ] },
    { group: 'الهيكل التنظيمي', groupEn: 'Organization', icon: '🏛️', items: [
      { id: 'hr_org_gps', title: 'الأقسام ونطاق الحضور الجغرافي', titleEn: 'Departments & GPS', icon: '📍' },
      { id: 'settings_branches', title: 'الفروع والمواقع', titleEn: 'Branches & Locations', icon: '🏬' }
    ] },
    { group: 'المرتبات', groupEn: 'Payroll', icon: '💵', items: [
      { id: 'payroll', title: 'مسير الرواتب', titleEn: 'Payroll Runs', icon: '💵' }
    ] },
    { group: 'الأسطول والمركبات', groupEn: 'Fleet', icon: '🚛', items: [
      { id: 'fleet_dash', title: 'لوحة الأسطول', titleEn: 'Fleet Dashboard', icon: '🚚' },
      { id: 'fleet_vehicles', title: 'المركبات والسيارات', titleEn: 'Vehicles', icon: '🚗' },
      { id: 'fleet_drivers', title: 'السائقون', titleEn: 'Drivers', icon: '🪪' },
      { id: 'fleet_trips', title: 'الرحلات والمشاوير', titleEn: 'Trips', icon: '🗺️' },
      { id: 'fleet_costs', title: 'الوقود والصيانة', titleEn: 'Fuel & Maintenance', icon: '⛽' }
    ] },
    { group: 'التسويق والمتجر', groupEn: 'Marketing & Store', icon: '📣', items: [
      { id: 'mkt_dash', title: 'لوحة التسويق', titleEn: 'Marketing Hub', icon: '📣' },
      { id: 'mkt_campaigns', title: 'الحملات التسويقية', titleEn: 'Campaigns', icon: '🎯' },
      { id: 'mkt_promo', title: 'أكواد الخصم', titleEn: 'Promo Codes', icon: '🎟️' },
      { id: 'site_builder', title: 'منشئ الموقع والمتجر', titleEn: 'Store & Site Builder', icon: '🌐' }
    ] },
    { group: 'التقارير', groupEn: 'Reports', icon: '📊', items: [
      { id: 'rep_sales', title: 'تقارير المبيعات', titleEn: 'Sales Reports', icon: '📈' },
      { id: 'rep_purchases', title: 'تقارير المشتريات', titleEn: 'Purchase Reports', icon: '🚚' },
      { id: 'rep_accounting', title: 'تقارير الحسابات العامة', titleEn: 'Accounting Reports', icon: '📒' },
      { id: 'rep_cheques', title: 'تقارير الشيكات والسيولة', titleEn: 'Checks & Cash Reports', icon: '🧾' },
      { id: 'rep_manufacturing', title: 'تقارير التصنيع', titleEn: 'Manufacturing Reports', icon: '🛠️' },
      { id: 'rep_employees', title: 'تقارير الموظفين', titleEn: 'Employee Reports', icon: '👔' },
      { id: 'rep_clients', title: 'تقارير العملاء', titleEn: 'Client Reports', icon: '🤝' },
      { id: 'rep_inventory', title: 'تقارير المخزون', titleEn: 'Inventory Reports', icon: '📦' },
      { id: 'custom_reports', title: 'مولد التقارير الذكي', titleEn: 'Smart Report Builder', icon: '🤖' },
      { id: 'tax_center', title: 'مركز الضرائب والفوترة', titleEn: 'Tax & E-Invoicing', icon: '🏛️' }
    ] },
    { group: 'القوالب', groupEn: 'Templates', icon: '🖨️', items: [
      { id: 'print_templates', title: 'قوالب الطباعة', titleEn: 'Print Templates', icon: '🖨️' }
    ] },
    { group: 'الإعدادات', groupEn: 'Settings', icon: '⚙️', items: [
      { id: 'account_info', title: 'معلومات الحساب', titleEn: 'Account Info', icon: '🏢' },
      { id: 'settings_company', title: 'إعدادات الحساب والعملة', titleEn: 'Company & Currency', icon: '⚙️' },
      { id: 'app_modules', title: 'إدارة التطبيقات والموديولات', titleEn: 'Apps & Modules Manager', icon: '🧩' },
      { id: 'data_import', title: 'استيراد البيانات (Excel / CSV)', titleEn: 'Import Data (Excel / CSV)', icon: '📥' },
      { id: 'settings_security', title: 'أمان الحساب وكلمة المرور', titleEn: 'Account Security', icon: '🔐' },
      { id: 'settings_backup', title: 'النسخ الاحتياطي وسجل التدقيق', titleEn: 'Backup & Audit Log', icon: '💾' }
    ] }
  ];

  /* Direct Domain Report Route Bindings */
  KX.pages.rep_sales = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'sales') : null; };
  KX.pages.rep_purchases = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'purchases') : null; };
  KX.pages.rep_accounting = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'accounting') : null; };
  KX.pages.rep_cheques = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'treasury') : null; };
  KX.pages.rep_manufacturing = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'inventory') : null; };
  KX.pages.rep_employees = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'hr') : null; };
  KX.pages.rep_clients = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'partners') : null; };
  KX.pages.rep_inventory = function (r) { return KX.pages.reports ? KX.pages.reports(r, 'inventory') : null; };

  function getAppLang() { return localStorage.getItem('kx_app_lang') === 'en' ? 'en' : 'ar'; }

  function applyAppLanguage(lang) {
    const html = document.getElementById('appHtmlRoot') || document.documentElement;
    html.lang = lang;
    html.dir = lang === 'en' ? 'ltr' : 'rtl';
    const btnLang = document.getElementById('btnAppLang');
    if (btnLang) btnLang.textContent = lang === 'en' ? 'عربي 🌐' : 'EN 🌐';
    const tag = document.getElementById('sbTagline');
    if (tag) tag.textContent = lang === 'en' ? 'Your Digital Business Partner' : 'شريكك الرقمي لإدارة أعمالك';
    const roleEl = document.getElementById('userRole');
    if (roleEl && KX.session) {
      const r = KX.session.role || 'owner';
      const arRoles = { owner: 'مالك المنشأة', admin: 'مدير عام', accountant: 'محاسب', manager: 'مدير فرع', cashier: 'كاشير / مبيعات', storekeeper: 'أمين مخزن' };
      const enRoles = { owner: 'Workspace Owner', admin: 'Administrator', accountant: 'Accountant', manager: 'Branch Manager', cashier: 'Cashier & Sales', storekeeper: 'Storekeeper' };
      roleEl.textContent = lang === 'en' ? (enRoles[r] || r) : (arRoles[r] || r);
    }
  }

  function formatDisplayDate(iso, lang) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso + 'T12:00:00'));
    } catch (e) { return iso; }
  }

  function buildSidebar() {
    const nav = document.getElementById('sidebarNav');
    if (!nav) return;
    nav.innerHTML = '';
    const lang = getAppLang();
    const currentRoute = App._current || (window.location.hash || '#dashboard').replace('#', '');
    let openGroupIndex = Number(sessionStorage.getItem('kx_open_nav_grp') || '-1');

    NAV.forEach(function (g, idx) {
      if (g.items && g.items.some(function (it) { return it.id === currentRoute; })) openGroupIndex = idx;
    });

    NAV.forEach(function (g, idx) {
      if (!g.items) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sb-item' + (g.id === currentRoute ? ' active' : '');
        b.setAttribute('data-route', g.id);
        b.innerHTML = '<span class="sb-ico">' + g.icon + '</span><span>' + KX.esc(lang === 'en' ? g.titleEn : g.title) + '</span>';
        b.onclick = function () { App.navigate(g.id); closeMobileNav(); };
        nav.appendChild(b);
        return;
      }

      const wrap = document.createElement('div');
      wrap.className = 'sb-acc-group' + (openGroupIndex === idx ? ' open' : '');
      const head = document.createElement('button');
      head.type = 'button';
      head.className = 'sb-acc-head';
      head.innerHTML = '<span class="acc-left"><span>' + g.icon + '</span><span>' + KX.esc(lang === 'en' ? g.groupEn : g.group) + '</span></span><span class="acc-chev">▾</span>';

      const body = document.createElement('div');
      body.className = 'sb-acc-body';
      g.items.forEach(function (it) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sb-item' + (it.id === currentRoute ? ' active' : '');
        b.setAttribute('data-route', it.id);
        b.innerHTML = '<span class="sb-ico">' + it.icon + '</span><span>' + KX.esc(lang === 'en' ? it.titleEn : it.title) + '</span>';
        b.onclick = function () { App.navigate(it.id); closeMobileNav(); };
        body.appendChild(b);
      });

      head.onclick = function () {
        const isOpen = wrap.classList.contains('open');
        nav.querySelectorAll('.sb-acc-group.open').forEach(function (el) { el.classList.remove('open'); });
        if (!isOpen) { wrap.classList.add('open'); sessionStorage.setItem('kx_open_nav_grp', String(idx)); }
        else { sessionStorage.setItem('kx_open_nav_grp', '-1'); }
      };

      wrap.appendChild(head);
      wrap.appendChild(body);
      nav.appendChild(wrap);
    });
  }

  function closeMobileNav() {
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('navOverlay');
    if (sb) sb.classList.remove('open');
    if (ov) ov.classList.remove('show');
  }

  /* ==========================================================================
     Unified Competitive Plans & Add-ons Modal (Matches index.html 100%)
     ========================================================================== */
  App.openUpgradeModal = function () {
    const liveAcc = (KX.Support && KX.Support.getAccountNo) ? KX.Support.getAccountNo() : 'KX-1001';
    const isEn = getAppLang() === 'en';
    const m = UI.modal({
      title: isEn ? ('🔄 Plans & Add-ons — #' + liveAcc) : ('🔄 الباقات والإضافات المرنة — #' + liveAcc),
      wide: true,
      body:
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;text-align:center;margin-bottom:14px;">' +
          '<div class="card" style="margin:0;"><h4>' + (isEn ? 'Starter' : 'الأساسية') + '</h4><div style="font-size:1.35rem;font-weight:900;color:var(--primary);margin:6px 0;">350 EGP<small>' + (isEn ? '/mo' : '/شهر') + '</small></div><p class="form-hint">' + (isEn ? '1 Admin • 1 Branch • 5 Warehouses' : '1 مستخدم (Admin) • فرع 1 • 5 مخازن') + '</p><button type="button" class="btn btn-outline btn-sm" style="margin-top:8px;width:100%;" data-plan="Starter (350 EGP)">' + (isEn ? 'Select' : 'اختيار') + '</button></div>' +
          '<div class="card" style="margin:0;border-color:var(--primary);"><h4>' + (isEn ? 'Pro' : 'الاحترافية') + '</h4><div style="font-size:1.35rem;font-weight:900;color:var(--green);margin:6px 0;">650 EGP<small>' + (isEn ? '/mo' : '/شهر') + '</small></div><p class="form-hint">' + (isEn ? '3 Users • 1 Branch • 5 Warehouses' : '3 مستخدمين • فرع 1 • 5 مخازن') + '</p><button type="button" class="btn btn-primary btn-sm" style="margin-top:8px;width:100%;" data-plan="Pro (650 EGP)">' + (isEn ? 'Upgrade' : 'ترقية الآن') + '</button></div>' +
          '<div class="card" style="margin:0;"><h4>' + (isEn ? 'Business' : 'الأعمال') + '</h4><div style="font-size:1.35rem;font-weight:900;color:var(--cyan);margin:6px 0;">1,150 EGP<small>' + (isEn ? '/mo' : '/شهر') + '</small></div><p class="form-hint">' + (isEn ? '7 Users • 3 Branches • 10 Warehouses' : '7 مستخدمين • 3 فروع • 10 مخازن') + '</p><button type="button" class="btn btn-outline btn-sm" style="margin-top:8px;width:100%;" data-plan="Business (1,150 EGP)">' + (isEn ? 'Select' : 'اختيار') + '</button></div>' +
          '<div class="card" style="margin:0;"><h4>' + (isEn ? 'Enterprise' : 'المؤسسية') + '</h4><div style="font-size:1.35rem;font-weight:900;color:var(--violet);margin:6px 0;">2,200 EGP<small>' + (isEn ? '/mo' : '/شهر') + '</small></div><p class="form-hint">' + (isEn ? '20 Users • 10 Branches • 25 Warehouses' : '20 مستخدماً • 10 فروع • 25 مخزناً') + '</p><button type="button" class="btn btn-outline btn-sm" style="margin-top:8px;width:100%;" data-plan="Enterprise (2,200 EGP)">' + (isEn ? 'Select' : 'اختيار') + '</button></div>' +
        '</div>' +
        '<div style="padding:12px;background:#f8fafc;border:1px solid var(--border);border-radius:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
          '<div><b>➕ ' + (isEn ? 'Flexible Add-ons:' : 'إضافات مرنة لأي باقة:') + '</b> ' +
          '<span class="badge blue">' + (isEn ? '+1 User: 100 EGP/mo' : '+1 مستخدم إضافي: 100 EGP/شهر') + '</span> ' +
          '<span class="badge green">' + (isEn ? '+1 Branch: 150 EGP/mo' : '+1 فرع إضافي: 150 EGP/شهر') + '</span> ' +
          '<span class="badge amber">' + (isEn ? '+1 Warehouse (>5): 50 EGP/mo' : '+1 مخزن إضافي (فوق 5): 50 EGP/شهر') + '</span></div>' +
          '<button type="button" class="btn btn-outline btn-sm" data-plan="Custom Add-on Request">' + (isEn ? 'Request Add-on' : 'طلب إضافة') + '</button>' +
        '</div>',
      footer: false
    });
    m.body.querySelectorAll('[data-plan]').forEach(function (btn) {
      btn.onclick = function () {
        const p = btn.getAttribute('data-plan');
        KX.DB.audit('plan_upgrade_request', 'طلب باقة/إضافة (' + p + ') لحساب #' + liveAcc);
        m.close();
        UI.toast(isEn
          ? ('✅ Plan/Add-on request (' + p + ') sent for #' + liveAcc)
          : ('✅ تم إرسال طلب الباقة/الإضافة (' + p + ') لحساب #' + liveAcc + ' بنجاح!'), 'success');
      };
    });
  };

  function setupSupportModeAndTopbar() {
    if (KX.Support && KX.Support.checkSupportModeBanner) {
      KX.Support.checkSupportModeBanner();
    }

    const accNoEl = document.getElementById('topAccountNo');
    const ddAccEl = document.getElementById('ddAccountNo');

    function updatePinAndAccountDisplay() {
      const liveAcc = (KX.Support && KX.Support.getAccountNo) ? KX.Support.getAccountNo() : 'KX-1001';
      if (accNoEl) accNoEl.textContent = liveAcc;
      if (ddAccEl) ddAccEl.textContent = liveAcc;

      if (KX.Support && KX.Support.getLivePin) {
        const pinData = KX.Support.getLivePin();
        const pinEl = document.getElementById('topSupportPin');
        const ddPinEl = document.getElementById('ddSupportPin');
        const timerEl = document.getElementById('topPinTimer');
        if (pinEl) pinEl.textContent = pinData.pin;
        if (ddPinEl) ddPinEl.textContent = pinData.pin;
        if (timerEl) timerEl.textContent = pinData.remainingText;
      }
    }
    updatePinAndAccountDisplay();
    setInterval(updatePinAndAccountDisplay, 1000);

    const btnLang = document.getElementById('btnAppLang');
    if (btnLang) {
      btnLang.onclick = function () {
        const next = getAppLang() === 'en' ? 'ar' : 'en';
        localStorage.setItem('kx_app_lang', next);
        window.location.reload();
      };
    }

    const userPill = document.getElementById('userPill');
    const userDropdown = document.getElementById('userDropdown');
    const userWrap = document.getElementById('userMenuWrap');
    if (userPill && userDropdown) {
      userPill.onclick = function (e) { e.preventDefault(); e.stopPropagation(); userDropdown.classList.toggle('open'); };
      document.addEventListener('click', function (e) { if (userWrap && !userWrap.contains(e.target)) userDropdown.classList.remove('open'); });
    }

    function closeDD() { if (userDropdown) userDropdown.classList.remove('open'); }

    const mnuEmail = document.getElementById('mnuMyProfile');
    if (mnuEmail) mnuEmail.onclick = function () { closeDD(); App.navigate('settings_security'); };

    const mnuSettings = document.getElementById('mnuOrgSettings');
    if (mnuSettings) mnuSettings.onclick = function () { closeDD(); App.navigate('settings_company'); };

    const mnuAcc = document.getElementById('mnuAccountInfo');
    if (mnuAcc) mnuAcc.onclick = function () { closeDD(); App.navigate('account_info'); };

    const mnuSupport = document.getElementById('mnuSupportInfo');
    if (mnuSupport) mnuSupport.onclick = function () { closeDD(); App.navigate('account_info'); };

    const mnuUpgrade = document.getElementById('mnuUpgradePlan');
    if (mnuUpgrade) mnuUpgrade.onclick = function () { closeDD(); App.openUpgradeModal(); };

    const mnuOut = document.getElementById('mnuLogout');
    if (mnuOut) {
      mnuOut.onclick = async function (e) {
        e.preventDefault();
        closeDD();
        await KX.Auth.logout();
      };
    }
  }

  App.navigate = function (route, param) {
    if (!route) route = 'dashboard';
    App._current = route;
    App._param = param;
    if (window.location.hash !== '#' + route) history.replaceState(null, '', '#' + route);

    document.querySelectorAll('#sidebarNav .sb-item').forEach(function (el) {
      const isAct = el.getAttribute('data-route') === route;
      el.classList.toggle('active', isAct);
      if (isAct) {
        const grp = el.closest('.sb-acc-group');
        if (grp && !grp.classList.contains('open')) {
          document.querySelectorAll('#sidebarNav .sb-acc-group.open').forEach(function (g) { g.classList.remove('open'); });
          grp.classList.add('open');
        }
      }
    });

    const host = document.getElementById('pageHost');
    host.innerHTML = '';
    const fn = KX.pages[route] || KX.pages.dashboard;
    Promise.resolve(fn(host, param)).then(function () {
      if (getAppLang() === 'en' && KX.I18N && KX.I18N.translateTree) KX.I18N.translateTree(host);
    }).catch(function (err) {
      console.error(err);
      host.innerHTML = '<div class="card"><h3 class="text-red">خطأ في تحميل الصفحة</h3><p>' + KX.esc(err.message) + '</p></div>';
    });
    host.classList.remove('fade-in'); void host.offsetWidth; host.classList.add('fade-in');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  App.refresh = function () { App.navigate(App._current || 'dashboard', App._param); };

  /* ==========================================================================
     POS Sub-Modules: Sessions (pos_sessions), Reports (pos_reports) & Settings (pos_settings)
     ========================================================================== */
  KX.pages.pos_sessions = async function (root) {
    const s = await KX.DB.getSettings();
    const pos = Object.assign({ sessions: [], cfg: {} }, s.posSuite || {});
    const salesDocs = (await KX.DB.all('salesDocs')).filter(function (d) { return d.kind === 'pos' && d.status === 'معتمد'; });
    const treasuries = await KX.DB.all('treasuries');
    const activeSess = pos.sessions.find(function (x) { return x.status === 'مفتوحة'; });

    root.appendChild(UI.pageHeader(
      'جلسات وورديات نقاط البيع (POS)',
      '🖥️',
      'فتح وردية الكاشير بعهدة نقدية، متابعة مبيعات الجلسة، وإغلاق الوردية مع جرد الدرج',
      activeSess
        ? '<div class="flex-row" style="gap:8px;"><button type="button" class="btn btn-primary" id="btnPosGo">🛒 متابعة البيع</button><button type="button" class="btn btn-red" id="btnPosClose">🔒 إغلاق الجلسة الحالية</button></div>'
        : '<button type="button" class="btn btn-green" id="btnPosOpen">🟢 فتح جلسة جديدة</button>'
    ));

    if (activeSess) {
      const sSales = salesDocs.filter(function (d) { return d.date >= activeSess.openedDate; });
      const tot = KX.sum(sSales.map(function (d) { return Number(d.totals && d.totals.total) || 0; }));
      const expCash = KX.round2(Number(activeSess.openingCash || 0) + tot);

      root.appendChild(UI.el(
        '<div class="card" style="border-color:var(--green);background:#f0fdf4;margin-bottom:14px;">' +
          '<div class="card-title" style="color:#166534;">🟢 جلسة نشطة: <span class="mono">' + KX.esc(activeSess.no) + '</span> — ' + KX.esc(activeSess.cashierName) + '</div>' +
          '<div class="kpi-row" style="grid-template-columns:repeat(4,1fr);margin-bottom:0;">' +
            UI.stat('العهدة الافتتاحية', KX.money(activeSess.openingCash || 0), 'c-cyan') +
            UI.stat('مبيعات الجلسة (' + sSales.length + ')', KX.money(tot), 'c-green') +
            UI.stat('النقدية المتوقعة بالدرج', KX.money(expCash), 'c-violet') +
            UI.stat('وقت الفتح', activeSess.openedAt, 'c-amber') +
          '</div>' +
        '</div>'
      ));
      document.getElementById('btnPosGo').onclick = function () { App.navigate('pos'); };
      document.getElementById('btnPosClose').onclick = async function () {
        await UI.formModal({
          title: '🔒 إغلاق جلسة نقاط البيع: ' + activeSess.no,
          fields: [
            { name: 'actualCash', label: 'النقدية الفعلية المعدودة بالدرج (المتوقع: ' + KX.fmt(expCash) + ')', type: 'number', value: expCash, required: true },
            { name: 'note', label: 'ملاحظات الإغلاق', type: 'text' }
          ],
          submitLabel: '✅ اعتماد إغلاق الجلسة',
          onSubmit: async function (v) {
            const actual = Number(v.actualCash) || 0;
            activeSess.status = 'مغلقة';
            activeSess.closedAt = KX.now().slice(0, 16).replace('T', ' ');
            activeSess.totalSales = tot;
            activeSess.actualCash = actual;
            activeSess.variance = KX.round2(actual - expCash);
            await KX.DB.saveSettings({ posSuite: pos });
            UI.toast('✅ تم إغلاق الجلسة بنجاح', 'success');
            App.refresh();
          }
        });
      };
    } else {
      document.getElementById('btnPosOpen').onclick = async function () {
        await UI.formModal({
          title: '🟢 فتح جلسة نقاط بيع جديدة',
          fields: [
            { name: 'openingCash', label: 'العهدة النقدية الافتتاحية بالدرج', type: 'number', value: 0, min: 0 },
            { name: 'treasuryId', label: 'الخزينة المرتبطة', type: 'select', options: treasuries.map(function (t) { return { value: t.id, label: t.name }; }) }
          ],
          submitLabel: '🚀 بدء الجلسة',
          onSubmit: async function (v) {
            pos.sessions.unshift({
              id: KX.uid('ps'),
              no: 'POS-S' + String(101 + pos.sessions.length),
              cashierName: (KX.session && (KX.session.fullName || KX.session.username)) || 'كاشير',
              openedDate: KX.today(),
              openedAt: KX.now().slice(0, 16).replace('T', ' '),
              openingCash: Number(v.openingCash) || 0,
              treasuryId: v.treasuryId || '',
              status: 'مفتوحة'
            });
            await KX.DB.saveSettings({ posSuite: pos });
            UI.toast('✅ تم فتح الجلسة بنجاح', 'success');
            App.navigate('pos');
          }
        });
      };
    }

    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'رقم الجلسة', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'الكاشير', key: 'cashierName' },
        { label: 'الفتح', key: 'openedAt' },
        { label: 'الإغلاق', key: 'closedAt', fmt: function (v) { return v || 'مفتوحة'; } },
        { label: 'العهدة', cls: 'num', key: 'openingCash', fmt: function (v) { return KX.money(v || 0); } },
        { label: 'المبيعات', cls: 'num', key: 'totalSales', fmt: function (v) { return '<b>' + KX.money(v || 0) + '</b>'; } },
        { label: 'الفارق', cls: 'num', fmt: function (r) { return r.status === 'مغلقة' ? KX.money(r.variance || 0) : '—'; } },
        { label: 'الحالة', fmt: function (r) { return UI.badge(r.status, r.status === 'مفتوحة' ? 'green' : 'gray'); } }
      ],
      rows: pos.sessions,
      emptyMsg: 'لا توجد جلسات مسجلة بعد'
    }) + '</div>'));
  };

  KX.pages.pos_reports = async function (root) {
    const posDocs = (await KX.DB.all('salesDocs')).filter(function (d) { return d.kind === 'pos' && d.status === 'معتمد'; });
    const tot = KX.sum(posDocs.map(function (d) { return Number(d.totals && d.totals.total) || 0; }));
    const tax = KX.sum(posDocs.map(function (d) { return Number(d.totals && d.totals.tax) || 0; }));
    root.appendChild(UI.pageHeader('تقرير نقاط البيع (POS Report)', '📊', 'ملخص مبيعات الكاشير والإيصالات الفورية'));
    root.appendChild(UI.el('<div class="kpi-row" style="grid-template-columns:repeat(3,1fr);">' +
      UI.stat('إجمالي مبيعات POS', KX.money(tot), 'c-green') +
      UI.stat('عدد الإيصالات', String(posDocs.length), 'c-cyan') +
      UI.stat('الضريبة المحصلة', KX.money(tax), 'c-amber') +
    '</div>'));
    root.appendChild(UI.el('<div class="card" style="padding:0;overflow:hidden;">' + UI.table({
      columns: [
        { label: 'رقم الإيصال', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'العميل', key: 'partnerName', fmt: function (v) { return KX.esc(v || 'عميل نقدي'); } },
        { label: 'الإجمالي', cls: 'num', fmt: function (r) { return '<b>' + KX.money((r.totals && r.totals.total) || 0) + '</b>'; } }
      ],
      rows: posDocs,
      emptyMsg: 'لا توجد إيصالات نقاط بيع مسجلة'
    }) + '</div>'));
  };

  KX.pages.pos_settings = async function (root) {
    const s = await KX.DB.getSettings();
    const pos = Object.assign({ sessions: [], cfg: {} }, s.posSuite || {});
    root.appendChild(UI.pageHeader('إعدادات نقاط البيع (POS Settings)', '⚙️', 'ضبط مقاس الطابعة الحرارية وخيارات إيصال الكاشير'));
    const card = UI.el('<div class="card"><div class="form-grid">' +
      '<div class="form-group"><label>مقاس طابعة الإيصالات</label><select class="form-control" id="psSz"><option value="thermal80">حراري 80 مم</option><option value="thermal58">حراري 58 مم</option><option value="a5">A5</option></select></div>' +
      '<div class="form-group"><label>رسالة تذييل الإيصال</label><input class="form-control" id="psFt" value="' + KX.esc(pos.cfg.footerMessage || 'شكراً لتسوقكم معنا') + '"></div>' +
      '</div><button type="button" class="btn btn-primary" id="psSv" style="margin-top:14px;">💾 حفظ الإعدادات</button></div>');
    root.appendChild(card);
    document.getElementById('psSz').value = pos.cfg.receiptSize || 'thermal80';
    document.getElementById('psSv').onclick = async function () {
      pos.cfg.receiptSize = document.getElementById('psSz').value;
      pos.cfg.footerMessage = document.getElementById('psFt').value.trim();
      await KX.DB.saveSettings({ posSuite: pos });
      UI.toast('✅ تم حفظ إعدادات نقاط البيع', 'success');
    };
  };

  /* ==========================================================================
     Executive Dashboard
     ========================================================================== */
  KX.pages.dashboard = async function (root) {
    const lang = getAppLang();
    const isEn = lang === 'en';
    const s = await KX.DB.getSettings();
    const sales = (await KX.DB.all('salesDocs')).filter(function (d) { return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد'; });
    const purchases = (await KX.DB.all('purchases')).filter(function (d) { return d.kind === 'purchase' && d.status === 'معتمد'; });
    const partners = await KX.DB.all('partners');
    const prods = await KX.DB.all('products');
    const trs = await KX.DB.all('treasuries');
    const bal = await KX.Acc.computeBalances();

    const today = KX.today(), month = KX.monthOf(today);
    const salesToday = KX.sum(sales.filter(function (d) { return d.date === today; }).map(function (d) { return d.totals.total * (Number(d.exchangeRate) || 1); }));
    const salesMonth = KX.sum(sales.filter(function (d) { return KX.monthOf(d.date) === month; }).map(function (d) { return d.totals.total * (Number(d.exchangeRate) || 1); }));
    const purchMonth = KX.sum(purchases.filter(function (d) { return KX.monthOf(d.date) === month; }).map(function (d) { return d.totals.total * (Number(d.exchangeRate) || 1); }));
    const cashTotal = KX.sum(trs.map(function (t) { return Number(t.balance || 0) * (Number(t.rate) || 1); }));
    const arTotal = KX.sum(partners.filter(function (p) { return p.kind === 'customer'; }).map(function (p) { return Math.max(0, p.balance); }));
    const apTotal = KX.sum(partners.filter(function (p) { return p.kind === 'supplier'; }).map(function (p) { return Math.max(0, p.balance); }));
    const invVal = KX.sum(prods.map(function (p) { return p.qtyAll * p.cost; }));
    const lowStock = prods.filter(function (p) { return p.active !== false && p.qtyAll <= p.minQty; });
    const rev = KX.sum(Object.values(bal).filter(function (b) { return b.acc.type === 'إيرادات'; }).map(function (b) { return b.net; }));
    const exp = KX.sum(Object.values(bal).filter(function (b) { return b.acc.type === 'مصروفات'; }).map(function (b) { return b.net; }));
    const netProfit = KX.round2(rev - exp);

    root.appendChild(UI.pageHeader(
      isEn ? ('Welcome, ' + (s.companyName || 'Workspace')) : ('أهلاً بك في ' + (s.companyName || 'منشأتك')),
      '🏠',
      (isEn ? 'Executive Overview — ' : 'ملخص الأداء والموقف المالي — ') + formatDisplayDate(today, lang),
      '<div class="flex-row" style="gap:6px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-primary" id="dbInv">' + (isEn ? '➕ New Invoice' : '➕ فاتورة جديدة') + '</button>' +
        '<button type="button" class="btn btn-cyan" id="dbPos">' + (isEn ? '🛒 Point of Sale' : '🛒 نقاط البيع') + '</button>' +
        '<button type="button" class="btn btn-violet" id="dbAi">' + (isEn ? '🤖 AI Copilot' : '🤖 المساعد الذكي') + '</button>' +
      '</div>'
    ));

    document.getElementById('dbInv').onclick = function () { App.navigate('new_invoice'); };
    document.getElementById('dbPos').onclick = function () { App.navigate('pos'); };
    document.getElementById('dbAi').onclick = function () { App.navigate('ai_copilot'); };

    const tiles = [
      ['invoices', '🧾', isEn ? 'Manage Invoices' : 'إدارة الفواتير', '#2563eb'],
      ['pos', '🛒', isEn ? 'Point of Sale' : 'نقاط البيع', '#0891b2'],
      ['products', '🏷️', isEn ? 'Products' : 'الأصناف', '#10b981'],
      ['customers', '👥', isEn ? 'Customers' : 'العملاء', '#8b5cf6'],
      ['purchases', '📦', isEn ? 'Purchases' : 'المشتريات', '#f59e0b'],
      ['projects_list', '🏗️', isEn ? 'Projects & BOQ' : 'المشاريع والمقاولات', '#0d9488'],
      ['ai_copilot', '🤖', isEn ? 'AI Copilot' : 'المساعد الذكي', '#ec4899'],
      ['checks_in', '🏦', isEn ? 'Incoming Checks' : 'الشيكات المستلمة', '#6366f1']
    ];
    const quickBar = UI.el('<div class="kx-quick-bar">' + tiles.map(function (t) {
      return '<div class="kx-q-item" data-go="' + t[0] + '">' +
        '<div class="kx-q-ico" style="background:' + t[3] + ';">' + t[1] + '</div>' +
        '<div class="kx-q-lbl">' + t[2] + '</div></div>';
    }).join('') + '</div>');
    root.appendChild(quickBar);
    quickBar.querySelectorAll('[data-go]').forEach(function (el) { el.onclick = function () { App.navigate(el.getAttribute('data-go')); }; });

    const todayCnt = sales.filter(function (d) { return d.date === today; }).length;
    root.appendChild(UI.el('<div class="kpi-row" style="grid-template-columns:repeat(4,minmax(0,1fr));">' +
      UI.stat(isEn ? "Today's Sales" : 'مبيعات اليوم', KX.money(salesToday), 'c-green', isEn ? (todayCnt + ' Invoices') : (todayCnt + ' فاتورة')) +
      UI.stat(isEn ? 'Monthly Sales' : 'مبيعات الشهر', KX.money(salesMonth), 'c-cyan') +
      UI.stat(isEn ? 'Monthly Purchases' : 'مشتريات الشهر', KX.money(purchMonth), 'c-amber') +
      UI.stat(isEn ? 'Net Profit' : 'صافي الربح', KX.money(netProfit), netProfit >= 0 ? 'c-green' : 'c-red') +
      UI.stat(isEn ? 'Available Cash' : 'السيولة المتاحة', KX.money(cashTotal), 'c-cyan', isEn ? (trs.length + ' Accounts') : (trs.length + ' حساب')) +
      UI.stat(isEn ? 'Accounts Receivable' : 'مستحقات العملاء', KX.money(arTotal), 'c-amber') +
      UI.stat(isEn ? 'Accounts Payable' : 'مستحقات الموردين', KX.money(apTotal), 'c-red') +
      UI.stat(isEn ? 'Inventory Value' : 'قيمة المخزون', KX.money(invVal), 'c-violet', isEn ? (prods.length + ' Items') : (prods.length + ' صنف')) +
      '</div>'));

    if (lowStock.length) {
      root.appendChild(UI.el('<div class="alert-box warn-box" style="display:flex;justify-content:space-between;align-items:center;">' +
        '<span>' + (isEn
          ? ('⚠️ Low Stock Alert: <b>' + lowStock.length + '</b> items are at or below reorder level')
          : ('⚠️ تنبيه نواقص المخزون: يوجد <b>' + lowStock.length + '</b> صنف وصل أو قلّ عن حد إعادة الطلب')) + '</span>' +
        '<button type="button" class="btn btn-outline btn-sm" id="dbLowBtn">' + (isEn ? 'View Low Stock' : 'عرض النواقص') + '</button></div>'));
      document.getElementById('dbLowBtn').onclick = function () { App.navigate('stock_levels'); };
    }

    const months = [];
    for (let i = 5; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth() - i); months.push(d.toISOString().slice(0, 7)); }
    const sSeries = months.map(function (m) { return KX.sum(sales.filter(function (d) { return KX.monthOf(d.date) === m; }).map(function (d) { return d.totals.total * (Number(d.exchangeRate) || 1); })); });
    const pSeries = months.map(function (m) { return KX.sum(purchases.filter(function (d) { return KX.monthOf(d.date) === m; }).map(function (d) { return d.totals.total * (Number(d.exchangeRate) || 1); })); });

    const grid = UI.el('<div class="grid-2">' +
      '<div class="card"><div class="card-title">' + (isEn ? '📊 Sales vs Purchases (Last 6 Months)' : '📊 المبيعات مقابل المشتريات (آخر 6 أشهر)') + '</div>' +
      UI.chart.bar(months, [{ label: isEn ? 'Sales' : 'المبيعات', color: '#2563eb', data: sSeries }, { label: isEn ? 'Purchases' : 'المشتريات', color: '#06b6d4', data: pSeries }]) + '</div>' +
      '<div class="card"><div class="card-title">' + (isEn ? '📈 Monthly Cash Flow Summary' : '📈 ملخص التدفقات الشهرية') + '</div>' +
      UI.chart.bar(months, [{ label: isEn ? 'Net Flow' : 'صافي الحركة', color: '#10b981', data: sSeries.map(function (v, idx) { return KX.round2(v - pSeries[idx]); }) }]) + '</div></div>');
    root.appendChild(grid);
  };

  function openPalette() {
    const items = [];
    const lang = getAppLang();
    NAV.forEach(function (g) {
      if (g.items) g.items.forEach(function (it) { items.push({ title: lang === 'en' ? it.titleEn : it.title, group: lang === 'en' ? g.groupEn : g.group, icon: it.icon, route: it.id }); });
      else items.push({ title: lang === 'en' ? g.titleEn : g.title, group: lang === 'en' ? 'Main' : 'الرئيسية', icon: g.icon, route: g.id });
    });
    const m = UI.modal({
      title: lang === 'en' ? '⌘ Quick Navigation' : '⌘ الانتقال السريع لأي شاشة',
      body: '<input class="form-control" id="palQ" placeholder="' + (lang === 'en' ? 'Type screen name…' : 'اكتب اسم الشاشة…') + '" autofocus><div id="palList" style="margin-top:10px;max-height:320px;overflow-y:auto;"></div>',
      footer: false
    });
    function render(q) {
      const f = items.filter(function (i) { return !q || (i.title + ' ' + i.group).toLowerCase().includes(q.toLowerCase()); });
      const box = m.body.querySelector('#palList');
      box.innerHTML = f.map(function (i) {
        return '<div class="pal-item" data-r="' + i.route + '" style="justify-content:space-between;">' +
          '<span>' + i.icon + ' <b>' + KX.esc(i.title) + '</b></span><span class="form-hint">' + KX.esc(i.group) + '</span></div>';
      }).join('') || '<div class="table-empty">' + (lang === 'en' ? 'No results found' : 'لا توجد نتائج') + '</div>';
      box.querySelectorAll('[data-r]').forEach(function (el) {
        el.onclick = function () { m.close(); App.navigate(el.getAttribute('data-r')); };
      });
    }
    render('');
    m.body.querySelector('#palQ').oninput = function () { render(this.value); };
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const sess = await KX.Auth.requireTenant();
    if (!sess) return;

    if (localStorage.getItem('kx_theme') === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

    const s = await KX.DB.getSettings();
    if (s.currency) KX.setCurrency(s.currency);
    document.getElementById('topCompany').textContent = s.companyName || 'Korvexa Cloud ERP';
    document.getElementById('userName').textContent = sess.fullName || sess.username;
    document.getElementById('userAv').textContent = (sess.fullName || sess.username || 'م').trim().charAt(0);
    if (s.logoData) document.getElementById('brandLogoSm').src = s.logoData;

    const branches = await KX.DB.all('branches');
    const userAccessMap = s.userBranchAccess || {};
    const userKey = (KX.Cloud && KX.Cloud.getSession()?.user?.email) || sess.username;
    const myAccess = userAccessMap[userKey];

    if (branches && branches.length > 0) {
      if (sess.role === 'owner' || sess.role === 'admin' || (myAccess && myAccess.allBranches)) {
        KX.allowedBranches = branches.map(function (b) { return b.id; });
        KX.currentBranch = localStorage.getItem('kx_branch') || branches[0].id;
      } else if (myAccess && myAccess.branches && myAccess.branches.length > 0) {
        KX.allowedBranches = myAccess.branches;
        const saved = localStorage.getItem('kx_branch');
        KX.currentBranch = myAccess.branches.includes(saved) ? saved : myAccess.branches[0];
        if (myAccess.branchRoles && myAccess.branchRoles[KX.currentBranch]) {
          sess.activeBranchRole = myAccess.branchRoles[KX.currentBranch];
        }
      } else {
        KX.allowedBranches = [branches[0].id];
        KX.currentBranch = branches[0].id;
      }
      localStorage.setItem('kx_branch', KX.currentBranch);
    }

    applyAppLanguage(getAppLang());
    buildSidebar();
    setupSupportModeAndTopbar();

    const syncBtn = document.getElementById('btnCloudSync');
    if (syncBtn) {
      syncBtn.onclick = async function () {
        if (KX.Cloud && KX.Cloud.getSession()) {
          UI.toast('☁️ جارٍ مزامنة البيانات مع السحابة…', 'info');
          await KX.Cloud.syncWorkspaceDown().catch(function () {});
          UI.toast('✅ تمت المزامنة السحابية بنجاح', 'success');
          App.refresh();
        } else { UI.toast('النظام يعمل في الوضع المحلي', 'info'); }
      };
    }

    document.getElementById('btnTheme').onclick = function () {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (dark) { document.documentElement.removeAttribute('data-theme'); localStorage.setItem('kx_theme', 'light'); }
      else { document.documentElement.setAttribute('data-theme', 'dark'); localStorage.setItem('kx_theme', 'dark'); }
      App.refresh();
    };
    document.getElementById('btnPalette').onclick = openPalette;
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); } });

    document.getElementById('navToggle').onclick = function () {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('navOverlay').classList.toggle('show');
    };
    document.getElementById('navOverlay').onclick = closeMobileNav;

    const initial = (window.location.hash || '#dashboard').replace('#', '');
    App.navigate(initial || 'dashboard');
  });
})();
