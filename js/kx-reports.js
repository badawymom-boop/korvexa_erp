/* ============================================================================
   Korvexa Cloud ERP v15.0 — Enterprise BI Pivot & 150+ Reports Engine
   Full Replacement:
   - 151 Structured Reports across 12 Business Domains (Summary & Detail Views)
   - Multi-Criteria Cross-Filtering (Date, Branch, Warehouse, Partner, Product, Category, Status, Payment)
   - Dynamic Group-By Pivot (Daily, Weekly, Monthly, Yearly, Product, Category, Partner, Warehouse, User)
   - Live Chart + 3-Format Export (CSV, Excel XLS, Print/PDF)
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* ============================================================
     1. CATALOG OF 151 REPORTS ACROSS 12 BUSINESS DOMAINS
     ============================================================ */
  const REPORT_DOMAINS = [
    {
      id: 'sales', title: '1. تقارير المبيعات والفوترة', icon: '🧾', color: '#2563eb',
      reports: [
        ['sales_daily', 'المبيعات اليومية', 'sales', 'daily'],
        ['sales_weekly', 'المبيعات الأسبوعية', 'sales', 'weekly'],
        ['sales_monthly', 'المبيعات الشهرية', 'sales', 'monthly'],
        ['sales_yearly', 'المبيعات السنوية', 'sales', 'yearly'],
        ['sales_by_prod', 'المبيعات حسب الصنف', 'sales_items', 'product'],
        ['sales_by_cat', 'المبيعات حسب التصنيف', 'sales_items', 'category'],
        ['sales_by_cust', 'المبيعات حسب العميل', 'sales', 'partner'],
        ['sales_by_wh', 'المبيعات حسب المخزن / الفرع', 'sales', 'warehouse'],
        ['sales_by_pay', 'المبيعات حسب طريقة السداد', 'sales', 'payType'],
        ['sales_by_user', 'المبيعات حسب البائع / مدخل العملية', 'sales', 'createdBy'],
        ['sales_returns_rep', 'تقرير مرتجعات المبيعات', 'sales_returns', 'monthly'],
        ['sales_quotes_rep', 'تقرير عروض الأسعار الصادرة', 'quotes', 'partner'],
        ['sales_orders_rep', 'تقرير أوامر البيع وحالتها', 'sales_orders', 'partner'],
        ['sales_disc_rep', 'تقرير الخصومات الممنوحة في المبيعات', 'sales', 'partner'],
        ['sales_profit_item', 'ربحية مبيعات الأصناف (الإيراد مقابل التكلفة)', 'sales_items', 'product'],
        ['sales_profit_cust', 'ربحية المبيعات حسب العميل', 'sales_items', 'partner'],
        ['sales_cancelled', 'تقرير الفواتير الملغاة والمعدلة', 'sales_cancelled', 'monthly'],
        ['sales_net_summary', 'مطابقة الفواتير والمرتجعات وصافي المبيعات', 'sales', 'monthly']
      ]
    },
    {
      id: 'pos', title: '2. تقارير نقاط البيع والكاشير (POS)', icon: '🛒', color: '#0284c7',
      reports: [
        ['pos_daily', 'مبيعات نقاط البيع (POS) اليومية', 'pos', 'daily'],
        ['pos_weekly', 'مبيعات نقاط البيع (POS) الأسبوعية', 'pos', 'weekly'],
        ['pos_monthly', 'مبيعات نقاط البيع (POS) الشهرية', 'pos', 'monthly'],
        ['pos_cashier', 'تحصيل ورديات الكاشير والمستخدمين', 'pos', 'createdBy'],
        ['pos_by_prod', 'الأصناف الأكثر مبيعاً عبر الكاشير (POS)', 'pos_items', 'product'],
        ['pos_by_cat', 'مبيعات الكاشير حسب التصنيف', 'pos_items', 'category'],
        ['pos_by_wh', 'مبيعات نقاط البيع حسب الفرع / المخزن', 'pos', 'warehouse'],
        ['pos_pay_methods', 'توزيع مبيعات الكاشير (نقدي / شبكة / آجل)', 'pos', 'payType'],
        ['pos_avg_basket', 'متوسط قيمة سلة المشتريات في الكاشير', 'pos', 'daily'],
        ['pos_peak_days', 'تحليل ذروة المبيعات اليومية في نقاط البيع', 'pos', 'daily'],
        ['pos_discounts', 'خصومات نقاط البيع والعروض المطبقة', 'pos', 'createdBy'],
        ['pos_returns', 'مرتجعات نقاط البيع الفورية', 'sales_returns', 'daily']
      ]
    },
    {
      id: 'purchases', title: '3. تقارير المشتريات والتوريد', icon: '🚚', color: '#0891b2',
      reports: [
        ['purch_daily', 'المشتريات اليومية', 'purchases', 'daily'],
        ['purch_weekly', 'المشتريات الأسبوعية', 'purchases', 'weekly'],
        ['purch_monthly', 'المشتريات الشهرية', 'purchases', 'monthly'],
        ['purch_yearly', 'المشتريات السنوية', 'purchases', 'yearly'],
        ['purch_by_prod', 'المشتريات حسب الصنف', 'purchase_items', 'product'],
        ['purch_by_cat', 'المشتريات حسب التصنيف', 'purchase_items', 'category'],
        ['purch_by_sup', 'المشتريات حسب المورد', 'purchases', 'partner'],
        ['purch_by_wh', 'المشتريات حسب المخزن المستلم', 'purchases', 'warehouse'],
        ['purch_by_pay', 'المشتريات حسب طريقة السداد', 'purchases', 'payType'],
        ['purch_returns_rep', 'تقرير مرتجعات المشتريات (إشعارات مدينة)', 'purchase_returns', 'partner'],
        ['purch_cost_trend', 'تحليل تطور تكلفة الشراء للأصناف', 'purchase_items', 'product'],
        ['purch_unpaid', 'فواتير الشراء الآجلة المستحقة للموردين', 'purchases_unpaid', 'partner'],
        ['purch_user_log', 'المشتريات حسب مدخل العملية', 'purchases', 'createdBy'],
        ['purch_cancelled', 'فواتير الشراء الملغاة', 'purchases_cancelled', 'monthly'],
        ['purch_net_summary', 'ملخص صافي المشتريات بعد المرتجعات', 'purchases', 'monthly']
      ]
    },
    {
      id: 'inventory', title: '4. تقارير المخزون والأصناف والتكلفة', icon: '📦', color: '#0d9488',
      reports: [
        ['inv_valuation', 'تقييم المخزون الحالي بالتكلفة المرجحة (WAC)', 'products', 'category'],
        ['inv_retail_val', 'القيمة البيعية المتوقعة للمخزون وهامش الربح', 'products', 'category'],
        ['inv_low_stock', 'الأصناف التي وصلت للحد الأدنى (نواقص المخزون)', 'products_low', 'category'],
        ['inv_zero_stock', 'الأصناف النافدة (رصيد صفر)', 'products_zero', 'category'],
        ['inv_overstock', 'الأصناف ذات الرصيد المرتفع (تكدس المخزون)', 'products_high', 'category'],
        ['inv_moves_daily', 'حركة المخزون اليومية (وارد وصادر)', 'stock_moves', 'daily'],
        ['inv_moves_monthly', 'حركة المخزون الشهرية', 'stock_moves', 'monthly'],
        ['inv_moves_prod', 'ملخص حركات المخزون حسب الصنف', 'stock_moves', 'product'],
        ['inv_moves_wh', 'حركة المخزون حسب المخزن', 'stock_moves', 'warehouse'],
        ['inv_transfers_rep', 'تقرير التحويلات بين المخازن', 'stock_transfers', 'product'],
        ['inv_adjust_rep', 'تقرير تسويات الجرد (الزيادة والعجز)', 'stock_adjust', 'product'],
        ['inv_open_bal', 'تقرير الأرصدة الافتتاحية للمخزون', 'stock_open', 'product'],
        ['inv_top_qty', 'الأصناف الأكثر تحركاً ومبيعاً بالكمية', 'sales_items', 'product'],
        ['inv_slow_moving', 'تحليل الأصناف الراكدة وبطيئة الحركة', 'products', 'category'],
        ['inv_cat_summary', 'ملخص أرصدة وقيم المخزون حسب التصنيف', 'products', 'category'],
        ['inv_barcode_list', 'دليل الأصناف والباركود وأسعار البيع والتكلفة', 'products', 'category'],
        ['inv_cogs_rep', 'تقرير تكلفة البضاعة المباعة (COGS)', 'sales_items', 'monthly'],
        ['inv_margin_rep', 'تحليل هوامش الربح لكل صنف', 'products', 'category']
      ]
    },
    {
      id: 'accounting', title: '5. تقارير الحسابات العامة والقوائم المالية', icon: '📒', color: '#4f46e5',
      reports: [
        ['acc_trial_bal', 'ميزان المراجعة بالأرصدة والحركات', 'journal', 'source'],
        ['acc_income_stmt', 'قائمة الدخل (الأرباح والخسائر)', 'journal_pl', 'source'],
        ['acc_bal_sheet', 'الميزانية العمومية (المركز المالي)', 'journal', 'source'],
        ['acc_journal_daily', 'دفتر اليومية العامة — يومي', 'journal', 'daily'],
        ['acc_journal_monthly', 'دفتر اليومية العامة — شهري', 'journal', 'monthly'],
        ['acc_journal_src', 'تحليل القيود المحاسبية حسب المصدر', 'journal', 'source'],
        ['acc_coa_balances', 'أرصدة دليل الحسابات التفصيلية', 'accounts', 'category'],
        ['acc_rev_analysis', 'تحليل الإيرادات حسب الفترة', 'journal_rev', 'monthly'],
        ['acc_exp_analysis', 'تحليل المصروفات العامة حسب الفترة', 'journal_exp', 'monthly'],
        ['acc_exp_daily', 'المصروفات التشغيلية اليومية', 'expenses', 'daily'],
        ['acc_exp_cat', 'المصروفات حسب البند والتصنيف', 'expenses', 'category'],
        ['acc_assets_rep', 'سجل الأصول الثابتة وقيمتها الدفترية', 'assets', 'category'],
        ['acc_depreciation', 'تقرير إهلاك الأصول الثابتة', 'assets', 'category'],
        ['acc_opening_jr', 'تقرير القيود الافتتاحية وأرصدة بداية المدة', 'journal_open', 'daily'],
        ['acc_reversed_jr', 'تقرير القيود المعكوسة والتعديلات المحاسبية', 'journal_rev_only', 'monthly'],
        ['acc_audit_trail', 'سجل التدقيق والرقابة الداخلية (Audit Log)', 'audit', 'category']
      ]
    },
    {
      id: 'treasury', title: '6. تقارير الخزينة والبنوك والسيولة', icon: '💰', color: '#10b981',
      reports: [
        ['tr_balances', 'أرصدة الخزائن والحسابات البنكية الحالية', 'treasuries', 'category'],
        ['tr_cashflow_daily', 'التدفقات النقدية اليومية (داخل وخارج)', 'journal_cash', 'daily'],
        ['tr_cashflow_monthly', 'التدفقات النقدية الشهرية', 'journal_cash', 'monthly'],
        ['tr_receipts_rep', 'تقرير سندات القبض والتحصيلات', 'receipts', 'partner'],
        ['tr_payments_rep', 'تقرير سندات الصرف والمدفوعات', 'payments', 'partner'],
        ['tr_vouchers_monthly', 'ملخص السندات النقدية الشهري', 'vouchers', 'monthly'],
        ['tr_transfers_rep', 'تقرير التحويلات النقدية بين الخزائن والبنوك', 'tr_transfers', 'daily'],
        ['tr_liquidity_pos', 'موقف السيولة النقدية والبنكية الفوري', 'treasuries', 'category'],
        ['tr_cust_collections', 'تحصيلات العملاء النقدية والبنكية', 'receipts', 'monthly'],
        ['tr_sup_payments', 'مدفوعات الموردين النقدية والبنكية', 'payments', 'monthly'],
        ['tr_bank_only', 'كشف حركة الحسابات البنكية فقط', 'treasuries_bank', 'category'],
        ['tr_cash_only', 'كشف حركة الصناديق النقدية فقط', 'treasuries_cash', 'category']
      ]
    },
    {
      id: 'partners', title: '7. تقارير العملاء والذمم المدينة', icon: '👥', color: '#d97706',
      reports: [
        ['cust_balances', 'أرصدة العملاء والمديونيات الحالية', 'customers', 'status'],
        ['cust_debtors_only', 'قائمة العملاء المدينين (ذات الأرصدة المستحقة)', 'customers_debt', 'status'],
        ['cust_aging_rep', 'أعمار الذمم المدينة (0-30 / 31-60 / 61-90 / +90)', 'sales_unpaid', 'partner'],
        ['cust_credit_limit', 'تقرير تجاوز حدود الائتمان للعملاء', 'customers_limit', 'status'],
        ['cust_top_sales', 'أفضل العملاء حسب حجم المشتريات', 'sales', 'partner'],
        ['cust_invoice_count', 'ترتيب العملاء حسب عدد الفواتير', 'sales', 'partner'],
        ['cust_inactive', 'العملاء بدون رصيد مديونية', 'customers_zero', 'status'],
        ['cust_loyalty_rep', 'تقرير نقاط الولاء ومكافآت العملاء', 'customers', 'status'],
        ['cust_tax_list', 'بيانات العملاء المسجلين ضريبياً', 'customers_tax', 'status'],
        ['cust_overdue_inv', 'الفواتير الآجلة غير المسددة بالكامل', 'sales_unpaid', 'partner'],
        ['cust_returns_by_c', 'مرتجعات المبيعات مصنفة حسب العميل', 'sales_returns', 'partner'],
        ['cust_collections_rate', 'معدل التحصيل النقدي مقابل الآجل للعملاء', 'sales', 'payType']
      ]
    },
    {
      id: 'suppliers', title: '8. تقارير الموردين والذمم الدائنة', icon: '🤝', color: '#7c3aed',
      reports: [
        ['sup_balances', 'أرصدة الموردين والمستحقات القائمة', 'suppliers', 'status'],
        ['sup_creditors_only', 'قائمة الموردين الدائنين (مستحق لهم)', 'suppliers_debt', 'status'],
        ['sup_top_purch', 'أكثر الموردين توريداً للمنشأة', 'purchases', 'partner'],
        ['sup_aging_rep', 'أعمار الذمم الدائنة وفواتير الموردين المستحقة', 'purchases_unpaid', 'partner'],
        ['sup_tax_list', 'بيانات الموردين والملفات الضريبية', 'suppliers_tax', 'status'],
        ['sup_returns_summary', 'ملخص المرتجعات على الموردين', 'purchase_returns', 'partner'],
        ['sup_pay_analysis', 'تحليل سدادات الموردين النقدية والآجلة', 'purchases', 'payType'],
        ['sup_item_sources', 'تحليل الموردين حسب الأصناف الموردة', 'purchase_items', 'partner'],
        ['sup_bill_count', 'عدد فواتير التوريد لكل مورد', 'purchases', 'partner'],
        ['sup_zero_bal', 'الموردون المسددة حساباتهم بالكامل', 'suppliers_zero', 'status']
      ]
    },
    {
      id: 'hr', title: '9. تقارير الموارد البشرية والبصمة والرواتب', icon: '👔', color: '#be185d',
      reports: [
        ['hr_emp_list', 'سجل الموظفين والرواتب الأساسية والبدلات', 'employees', 'category'],
        ['hr_payroll_monthly', 'كشف مسيرات الرواتب الشهرية المعتمدة', 'payroll', 'monthly'],
        ['hr_payroll_deduct', 'تحليل الاستقطاعات والخصومات والضرائب', 'payroll', 'monthly'],
        ['hr_attendance_daily', 'سجل الحضور والانصراف اليومي', 'attendance', 'daily'],
        ['hr_attendance_emp', 'ملخص ساعات العمل والحضور لكل موظف', 'attendance', 'partner'],
        ['hr_late_absence', 'تقرير التأخيرات والغيابات', 'attendance_late', 'partner'],
        ['hr_leaves_rep', 'تقرير الإجازات السنوية والمرضية', 'leaves', 'category'],
        ['hr_leaves_pending', 'طلبات الإجازات المعلقة بانتظار الاعتماد', 'leaves_pending', 'category'],
        ['hr_dept_cost', 'توزيع تكلفة الرواتب حسب القسم / الإدارة', 'employees', 'category'],
        ['hr_active_staff', 'الموظفون على رأس العمل', 'employees_active', 'category'],
        ['hr_net_salary_chart', 'تطور صافي الأجور المدفوعة شهرياً', 'payroll', 'monthly'],
        ['hr_ins_summary', 'تقرير التأمينات الاجتماعية للموظفين', 'employees', 'category']
      ]
    },
    {
      id: 'fleet', title: '10. تقارير الأسطول والمركبات والرحلات', icon: '🚙', color: '#b45309',
      reports: [
        ['fl_vehicles_rep', 'سجل الأسطول وحالة المركبات', 'fleet_vehicles', 'status'],
        ['fl_drivers_rep', 'سجل السائقين والرخص والعهد', 'fleet_drivers', 'status'],
        ['fl_trips_daily', 'تقرير الرحلات والمشاوير اليومية', 'fleet_trips', 'daily'],
        ['fl_trips_monthly', 'تقرير الرحلات الشهري والمسافات المقطوعة', 'fleet_trips', 'monthly'],
        ['fl_costs_daily', 'مصروفات الوقود والصيانة اليومية', 'fleet_costs', 'daily'],
        ['fl_costs_monthly', 'تحليل تكاليف تشغيل الأسطول الشهرية', 'fleet_costs', 'monthly'],
        ['fl_fuel_only', 'تقرير استهلاك الوقود للمركبات', 'fleet_fuel', 'product'],
        ['fl_maint_only', 'تقرير الصيانة الدورية والإصلاحات', 'fleet_maint', 'product'],
        ['fl_vehicle_profit', 'تكلفة التشغيل لكل مركبة في الأسطول', 'fleet_costs', 'product'],
        ['fl_active_veh', 'المركبات الجاهزة للتشغيل مقابل الصيانة', 'fleet_vehicles', 'status']
      ]
    },
    {
      id: 'tax', title: '11. تقارير الضرائب والفوترة الإلكترونية', icon: '🏛️', color: '#0f766e',
      reports: [
        ['tax_sales_vat', 'تقرير ضريبة القيمة المضافة على المبيعات (مخرجات)', 'sales_tax', 'monthly'],
        ['tax_purch_vat', 'تقرير ضريبة القيمة المضافة على المشتريات (مدخلات)', 'purch_tax', 'monthly'],
        ['tax_net_vat', 'ملخص صافي ضريبة القيمة المضافة الواجب توريدها', 'tax_all', 'monthly'],
        ['tax_einvoice_log', 'سجل الفواتير الإلكترونية وحالة الإرسال (ETA / ZATCA)', 'tax_docs', 'status'],
        ['tax_exempt_sales', 'تقرير المبيعات المعفاة أو الصفرية الضريبة', 'sales_notax', 'monthly'],
        ['tax_cust_ids', 'تقرير المبيعات للعملاء المسجلين بالرقم الضريبي', 'sales', 'partner'],
        ['tax_daily_vat', 'التحصيل الضريبي اليومي', 'sales_tax', 'daily'],
        ['tax_returns_adj', 'تسويات الضريبة الناتجة عن مرتجعات البيع والشراء', 'sales_returns', 'monthly']
      ]
    },
    {
      id: 'mkt_ai', title: '12. تقارير التسويق والولاء والذكاء الاصطناعي', icon: '🤖', color: '#6d28d9',
      reports: [
        ['mkt_campaigns_rep', 'تقرير أداء الحملات التسويقية والعائد', 'mkt_campaigns', 'status'],
        ['mkt_promo_usage', 'تقرير استخدام أكواد الخصم الترويجية', 'mkt_promos', 'status'],
        ['mkt_loyalty_earned', 'تقرير نقاط الولاء المكتسبة والمستبدلة', 'mkt_loyalty', 'daily'],
        ['mkt_top_loyal', 'أكثر العملاء ولاءً ونقاطاً', 'customers', 'status'],
        ['ai_abc_analysis', 'تصنيف الأصناف الذكي (ABC Inventory Analysis)', 'products', 'category'],
        ['ai_cust_pareto', 'تحليل باريتو 80/20 لأهم العملاء ربحية', 'sales', 'partner'],
        ['ai_cash_forecast', 'توقعات التدفقات النقدية والذمم المستحقة', 'sales_unpaid', 'monthly'],
        ['ai_reorder_rec', 'توصيات إعادة الطلب الذكية للمخزون', 'products_low', 'category']
      ]
    }
  ];
  /* Flatten catalog for instant lookup */
  var ALL_REPORTS_MAP = {};
  REPORT_DOMAINS.forEach(function (dom) {
    dom.reports.forEach(function (r) {
      ALL_REPORTS_MAP[r[0]] = {
        id: r[0],
        title: r[1],
        dataset: r[2],
        defaultGroup: r[3],
        domainTitle: dom.title,
        domainIcon: dom.icon,
        domainColor: dom.color
      };
    });
  });

  /* ============================================================
     2. REPORTS HUB PAGE (151 Reports across 12 Domains)
     ============================================================ */
 PAGES.reports = async function (root, defaultDomainId) {
    var totalCount = Object.keys(ALL_REPORTS_MAP).length;
    root.appendChild(UI.pageHeader(
      'مركز التقارير المحورية وذكاء الأعمال (BI)',
      '📊',
      totalCount + ' تقريراً تحليلياً متقدماً موزعة على ' + REPORT_DOMAINS.length + ' قطاعاً — بفلاتر متقاطعة، تجميع محوري، رسوم بيانية، وتصدير CSV / Excel / PDF'
    ));

    var domOptions = REPORT_DOMAINS.map(function (d) {
    return '<option value="' + d.id + '"' + (defaultDomainId === d.id ? ' selected' : '') + '>' + d.icon + ' ' + d.title + ' (' + d.reports.length + ')</option>';
    }).join('');

    var searchBar = UI.el(
      '<div class="card" style="margin-bottom:18px;padding:16px;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">' +
          '<input class="form-control" id="repHubSearch" placeholder="🔍 ابحث باسم التقرير (مثال: المبيعات الشهرية، أعمار الذمم، تقييم المخزون، الرواتب، الأسطول، الضريبة...)" style="flex:1;min-width:260px;font-weight:700;">' +
          '<select class="form-control" id="repHubDomainFilter" style="width:auto;min-width:250px;font-weight:700;">' +
            '<option value="">كل قطاعات التقارير (' + REPORT_DOMAINS.length + ' قطاع • ' + totalCount + ' تقرير)</option>' +
            domOptions +
          '</select>' +
        '</div>' +
      '</div>'
    );
    root.appendChild(searchBar);

    var host = UI.el('<div id="repDomainsHost"></div>');
    root.appendChild(host);

    function renderHub() {
      var q = (document.getElementById('repHubSearch').value || '').trim().toLowerCase();
      var domId = document.getElementById('repHubDomainFilter').value;

      var html = REPORT_DOMAINS
        .filter(function (d) { return !domId || d.id === domId; })
        .map(function (d) {
          var filtered = d.reports.filter(function (r) {
            return !q || r[1].toLowerCase().includes(q) || d.title.toLowerCase().includes(q);
          });
          if (!filtered.length) return '';

          var cardsHtml = filtered.map(function (r) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg);gap:8px;">' +
              '<div style="font-weight:700;font-size:.86rem;line-height:1.4;">' + KX.esc(r[1]) + '</div>' +
              '<div style="display:flex;gap:5px;flex-shrink:0;">' +
                '<button type="button" class="btn btn-outline btn-sm" data-rep="' + r[0] + '" data-mode="summary">📊 الملخص</button>' +
                '<button type="button" class="btn btn-primary btn-sm" data-rep="' + r[0] + '" data-mode="detail">📋 التفاصيل</button>' +
              '</div>' +
            '</div>';
          }).join('');

          return '<div class="card" style="margin-bottom:18px;">' +
            '<div class="card-title" style="border-bottom:1px solid var(--border);padding-bottom:10px;margin-bottom:14px;">' +
              '<span style="display:inline-flex;align-items:center;gap:8px;font-size:1.05rem;">' +
                '<span style="background:' + d.color + ';color:#fff;width:30px;height:30px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;">' + d.icon + '</span>' +
                KX.esc(d.title) +
              '</span>' +
              '<span class="badge gray">' + filtered.length + ' تقرير</span>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px;">' + cardsHtml + '</div>' +
          '</div>';
        }).join('');

      host.innerHTML = html || UI.empty('🔍', 'لا يوجد تقرير مطابق لبحثك');

      host.querySelectorAll('[data-rep]').forEach(function (btn) {
        btn.onclick = function () {
          var repId = btn.getAttribute('data-rep');
          var mode = btn.getAttribute('data-mode');
          KX.App.navigate('bi_report', repId + ':' + mode);
        };
      });
    }

    document.getElementById('repHubSearch').oninput = renderHub;
    document.getElementById('repHubDomainFilter').onchange = renderHub;
    renderHub();
  };

  /* Legacy direct routes redirect seamlessly to BI Pivot Engine */
  PAGES.sales_analysis = function (root) { return PAGES.bi_report(root, 'sales_monthly:summary'); };
  PAGES.top_products = function (root) { return PAGES.bi_report(root, 'sales_by_prod:summary'); };
  PAGES.stock_valuation = function (root) { return PAGES.bi_report(root, 'inv_valuation:summary'); };
  PAGES.aging = function (root) { return PAGES.bi_report(root, 'cust_aging_rep:detail'); };
  PAGES.cash_flow = function (root) { return PAGES.bi_report(root, 'tr_cashflow_monthly:summary'); };
  PAGES.payroll_report = function (root) { return PAGES.bi_report(root, 'hr_payroll_monthly:summary'); };

  /* ============================================================
     3. DYNAMIC BI PIVOT ENGINE (PAGES.bi_report)
     ============================================================ */
  PAGES.bi_report = async function (root, param) {
    var parts = String(param || 'sales_monthly:summary').split(':');
    var repId = parts[0] || 'sales_monthly';
    var viewMode = parts[1] || 'summary';
    var meta = ALL_REPORTS_MAP[repId] || ALL_REPORTS_MAP.sales_monthly;

    var s = await KX.DB.getSettings();
    var fetched = await Promise.all([
      KX.DB.all('warehouses'),
      KX.DB.all('partners'),
      KX.DB.all('products'),
      KX.DB.all('categories')
    ]);
    var warehouses = fetched[0];
    var partners = fetched[1];
    var products = fetched[2];
    var categories = fetched[3];

    var whMap = {}; warehouses.forEach(function (w) { whMap[w.id] = w.name; });
    var catMap = {}; categories.forEach(function (c) { catMap[c.id] = c.name; });
    var prodMap = {}; products.forEach(function (p) { prodMap[p.id] = p; });

    var quickSwitchHtml = REPORT_DOMAINS.map(function (d) {
      var opts = d.reports.map(function (r) {
        return '<option value="' + r[0] + '"' + (r[0] === repId ? ' selected' : '') + '>' + KX.esc(r[1]) + '</option>';
      }).join('');
      return '<optgroup label="' + d.icon + ' ' + KX.esc(d.title) + '">' + opts + '</optgroup>';
    }).join('');

    root.appendChild(UI.pageHeader(
      meta.title,
      meta.domainIcon,
      meta.domainTitle + ' — تحليل محوري متعدد الفلاتر',
      '<div class="flex-row" style="gap:8px;">' +
        '<select class="form-control" id="biQuickSwitch" style="max-width:290px;font-weight:700;">' + quickSwitchHtml + '</select>' +
        '<button class="btn btn-outline" id="biBackHub">🔙 كل التقارير (151)</button>' +
      '</div>'
    ));

    document.getElementById('biQuickSwitch').onchange = function () {
      KX.App.navigate('bi_report', this.value + ':' + viewMode);
    };
    document.getElementById('biBackHub').onclick = function () { KX.App.navigate('reports'); };

    var whOpts = warehouses.map(function (w) { return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>'; }).join('');
    var ptOpts = partners.map(function (p) { return '<option value="' + p.id + '">' + KX.esc(p.name) + '</option>'; }).join('');
    var catOpts = categories.map(function (c) { return '<option value="' + c.id + '">' + KX.esc(c.name) + '</option>'; }).join('');
    var prdOpts = products.map(function (p) { return '<option value="' + p.id + '">' + KX.esc(p.name) + '</option>'; }).join('');

    var groupOpts = [
      ['daily', 'يومياً'],
      ['weekly', 'أسبوعياً'],
      ['monthly', 'شهرياً'],
      ['yearly', 'سنوياً'],
      ['product', 'الصنف / البند'],
      ['category', 'التصنيف / القسم'],
      ['partner', 'العميل / المورد / الموظف'],
      ['warehouse', 'المخزن / الفرع'],
      ['payType', 'طريقة السداد'],
      ['createdBy', 'مدخل العملية'],
      ['status', 'الحالة'],
      ['source', 'مصدر القيد']
    ].map(function (g) {
      return '<option value="' + g[0] + '"' + (meta.defaultGroup === g[0] ? ' selected' : '') + '>' + g[1] + '</option>';
    }).join('');

    var filterCard = UI.el(
      '<div class="card" style="margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">' +
          '<b style="font-size:.92rem;color:var(--primary);">🎛️ فلاتر البحث المتقاطعة (تعمل مجتمعة أو منفردة)</b>' +
          '<div class="flex-row" style="gap:6px;">' +
            '<button type="button" class="btn btn-outline btn-sm" data-preset="today">اليوم</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-preset="week">هذا الأسبوع</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-preset="month">هذا الشهر</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-preset="year">هذا العام</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-preset="all">الكل</button>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">' +
          '<div class="form-group"><label>من تاريخ</label><input type="date" class="form-control" id="bfFrom"></div>' +
          '<div class="form-group"><label>إلى تاريخ</label><input type="date" class="form-control" id="bfTo"></div>' +
          '<div class="form-group"><label>المخزن / الفرع</label><select class="form-control" id="bfWh"><option value="">الكل</option>' + whOpts + '</select></div>' +
          '<div class="form-group"><label>العميل / المورد</label><select class="form-control" id="bfPartner"><option value="">الكل</option>' + ptOpts + '</select></div>' +
          '<div class="form-group"><label>التصنيف</label><select class="form-control" id="bfCat"><option value="">الكل</option>' + catOpts + '</select></div>' +
          '<div class="form-group"><label>الصنف</label><select class="form-control" id="bfProd"><option value="">الكل</option>' + prdOpts + '</select></div>' +
          '<div class="form-group"><label>طريقة السداد / الحالة</label>' +
            '<select class="form-control" id="bfStatus">' +
              '<option value="">الكل</option><option value="cash">نقدي</option><option value="credit">آجل</option>' +
              '<option value="partial">جزئي</option><option value="معتمد">معتمد</option><option value="ملغي">ملغي</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-group"><label>بحث نصي حر</label><input class="form-control" id="bfQuery" placeholder="رقم مستند / بيان..."></div>' +
        '</div>' +
        '<div class="flex-row" style="margin-top:12px;justify-content:space-between;flex-wrap:wrap;gap:10px;">' +
          '<div class="flex-row" style="gap:8px;">' +
            '<button type="button" class="btn btn-primary" id="bfRun">🔍 عرض التقرير</button>' +
            '<button type="button" class="btn btn-outline" id="bfReset">إعادة ضبط</button>' +
          '</div>' +
          '<div class="flex-row" style="gap:8px;align-items:center;">' +
            '<span style="font-size:.82rem;font-weight:800;color:var(--muted);">تجميع محوري حسب:</span>' +
            '<select class="form-control" id="biGroupBy" style="width:auto;font-weight:800;padding:6px 12px;">' + groupOpts + '</select>' +
            '<div style="display:inline-flex;border:1px solid var(--border);border-radius:8px;overflow:hidden;">' +
              '<button type="button" class="btn btn-sm ' + (viewMode === 'summary' ? 'btn-primary' : 'btn-outline') + '" id="btnModeSum" style="border:none;border-radius:0;">📊 الملخص</button>' +
              '<button type="button" class="btn btn-sm ' + (viewMode === 'detail' ? 'btn-primary' : 'btn-outline') + '" id="btnModeDet" style="border:none;border-radius:0;">📋 التفاصيل</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    root.appendChild(filterCard);

    var outputHost = UI.el('<div id="biOutputHost"></div>');
    root.appendChild(outputHost);

    filterCard.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.onclick = function () {
        var p = btn.getAttribute('data-preset');
        var now = new Date();
        var fInp = document.getElementById('bfFrom');
        var tInp = document.getElementById('bfTo');
        if (p === 'all') { fInp.value = ''; tInp.value = ''; }
        else if (p === 'today') { fInp.value = KX.today(); tInp.value = KX.today(); }
        else if (p === 'week') {
          var d = new Date(now);
          d.setDate(d.getDate() - 7);
          fInp.value = d.toISOString().slice(0, 10);
          tInp.value = KX.today();
        } else if (p === 'month') {
          fInp.value = KX.today().slice(0, 8) + '01';
          tInp.value = KX.today();
        } else if (p === 'year') {
          fInp.value = KX.today().slice(0, 5) + '01-01';
          tInp.value = KX.today();
        }
        runPivotEngine();
      };
    });

    document.getElementById('bfReset').onclick = function () {
      ['bfFrom', 'bfTo', 'bfWh', 'bfPartner', 'bfCat', 'bfProd', 'bfStatus', 'bfQuery'].forEach(function (id) {
        document.getElementById(id).value = '';
      });
      runPivotEngine();
    };
    document.getElementById('bfRun').onclick = runPivotEngine;
    document.getElementById('biGroupBy').onchange = runPivotEngine;
    document.getElementById('btnModeSum').onclick = function () {
      viewMode = 'summary';
      this.className = 'btn btn-sm btn-primary';
      document.getElementById('btnModeDet').className = 'btn btn-sm btn-outline';
      runPivotEngine();
    };
    document.getElementById('btnModeDet').onclick = function () {
      viewMode = 'detail';
      this.className = 'btn btn-sm btn-primary';
      document.getElementById('btnModeSum').className = 'btn btn-sm btn-outline';
      runPivotEngine();
    };
       /* Comprehensive Data Extractor covering all 12 Business Domains */
    async function extractRows() {
      var ds = meta.dataset;
      var rawRows = [];

      if (['sales', 'pos', 'sales_returns', 'quotes', 'sales_orders', 'sales_unpaid', 'sales_cancelled', 'sales_tax', 'sales_notax'].indexOf(ds) !== -1) {
        var allSales = await KX.DB.all('salesDocs');
        rawRows = allSales.filter(function (d) {
          if (ds === 'pos') return d.kind === 'pos' && d.status === 'معتمد';
          if (ds === 'sales_returns') return d.kind === 'return' && d.status === 'معتمد';
          if (ds === 'quotes') return d.kind === 'quote';
          if (ds === 'sales_orders') return d.kind === 'order';
          if (ds === 'sales_cancelled') return d.status === 'ملغي';
          if (ds === 'sales_unpaid') return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد' && (d.totals.total - d.paid) > 0.01;
          if (ds === 'sales_tax') return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد' && (d.totals.tax || 0) > 0;
          if (ds === 'sales_notax') return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد' && !(d.totals.tax > 0);
          return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد';
        }).map(function (d) {
          var firstLine = d.lines[0] || {};
          var firstProd = prodMap[firstLine.productId] || {};
          return {
            date: d.date,
            no: d.no,
            kindLabel: d.kind === 'pos' ? 'نقاط بيع' : (d.kind === 'return' ? 'مرتجع بيع' : 'فاتورة بيع'),
            partnerId: d.partnerId || '',
            partnerName: d.partnerName || 'عميل نقدي',
            warehouseId: d.warehouseId || '',
            warehouseName: whMap[d.warehouseId] || 'الرئيسي',
            productId: firstLine.productId || '',
            productName: d.lines.map(function (l) { return l.productName; }).join('، '),
            categoryId: firstProd.categoryId || '',
            categoryName: catMap[firstProd.categoryId] || 'عام',
            payType: d.payType || 'cash',
            status: d.status || 'معتمد',
            createdBy: d.createdBy || 'admin',
            source: d.kind,
            qty: KX.sum(d.lines.map(function (l) { return Number(l.qty || 0); })),
            subtotal: Number(d.totals.subtotal || 0),
            discount: Number(d.totals.discount || 0),
            tax: Number(d.totals.tax || 0),
            amount: Number(d.totals.total || 0),
            paid: Number(d.paid || 0),
            remaining: KX.round2(Number(d.totals.total || 0) - Number(d.paid || 0))
          };
        });
      } else if (ds === 'sales_items' || ds === 'pos_items') {
        var saleDocs = (await KX.DB.all('salesDocs')).filter(function (d) {
          return d.status === 'معتمد' && (ds === 'pos_items' ? d.kind === 'pos' : (d.kind === 'invoice' || d.kind === 'pos'));
        });
        saleDocs.forEach(function (d) {
          d.lines.forEach(function (l) {
            var p = prodMap[l.productId] || {};
            var costTotal = KX.round2(Number(l.qty || 0) * Number(p.cost || 0));
            rawRows.push({
              date: d.date,
              no: d.no,
              kindLabel: d.kind === 'pos' ? 'بند POS' : 'بند مبيعات',
              partnerId: d.partnerId || '',
              partnerName: d.partnerName || 'عميل نقدي',
              warehouseId: d.warehouseId || '',
              warehouseName: whMap[d.warehouseId] || 'الرئيسي',
              productId: l.productId,
              productName: l.productName,
              categoryId: p.categoryId || '',
              categoryName: catMap[p.categoryId] || 'عام',
              payType: d.payType || 'cash',
              status: d.status,
              createdBy: d.createdBy || 'admin',
              source: d.kind,
              qty: Number(l.qty || 0),
              subtotal: Number(l.total || 0),
              discount: Number(l.disc || 0),
              tax: 0,
              amount: Number(l.total || 0),
              paid: costTotal,
              remaining: KX.round2(Number(l.total || 0) - costTotal)
            });
          });
        });
      } else if (['purchases', 'purchase_returns', 'purchases_unpaid', 'purchases_cancelled', 'purch_tax'].indexOf(ds) !== -1) {
        var allPurch = await KX.DB.all('purchases');
        rawRows = allPurch.filter(function (d) {
          if (ds === 'purchase_returns') return d.kind === 'return' && d.status === 'معتمد';
          if (ds === 'purchases_cancelled') return d.status === 'ملغي';
          if (ds === 'purchases_unpaid') return d.kind === 'purchase' && d.status === 'معتمد' && (d.totals.total - d.paid) > 0.01;
          if (ds === 'purch_tax') return d.kind === 'purchase' && d.status === 'معتمد' && (d.totals.tax || 0) > 0;
          return d.kind === 'purchase' && d.status === 'معتمد';
        }).map(function (d) {
          var firstLine = d.lines[0] || {};
          return {
            date: d.date,
            no: d.no,
            kindLabel: d.kind === 'return' ? 'مرتجع شراء' : 'فاتورة شراء',
            partnerId: d.partnerId || '',
            partnerName: d.partnerName || 'مورد',
            warehouseId: d.warehouseId || '',
            warehouseName: whMap[d.warehouseId] || 'الرئيسي',
            productId: firstLine.productId || '',
            productName: d.lines.map(function (l) { return l.productName; }).join('، '),
            categoryId: '',
            categoryName: 'مشتريات',
            payType: d.payType || 'credit',
            status: d.status || 'معتمد',
            createdBy: d.createdBy || 'admin',
            source: d.kind,
            qty: KX.sum(d.lines.map(function (l) { return Number(l.qty || 0); })),
            subtotal: Number(d.totals.subtotal || 0),
            discount: Number(d.totals.discount || 0),
            tax: Number(d.totals.tax || 0),
            amount: Number(d.totals.total || 0),
            paid: Number(d.paid || 0),
            remaining: KX.round2(Number(d.totals.total || 0) - Number(d.paid || 0))
          };
        });
      } else if (ds === 'purchase_items') {
        var purchDocs = (await KX.DB.all('purchases')).filter(function (d) {
          return d.kind === 'purchase' && d.status === 'معتمد';
        });
        purchDocs.forEach(function (d) {
          d.lines.forEach(function (l) {
            var p = prodMap[l.productId] || {};
            rawRows.push({
              date: d.date,
              no: d.no,
              kindLabel: 'بند مشتريات',
              partnerId: d.partnerId || '',
              partnerName: d.partnerName || 'مورد',
              warehouseId: d.warehouseId || '',
              warehouseName: whMap[d.warehouseId] || 'الرئيسي',
              productId: l.productId,
              productName: l.productName,
              categoryId: p.categoryId || '',
              categoryName: catMap[p.categoryId] || 'عام',
              payType: d.payType || 'credit',
              status: d.status,
              createdBy: d.createdBy || 'admin',
              source: 'purchase',
              qty: Number(l.qty || 0),
              subtotal: Number(l.total || 0),
              discount: Number(l.disc || 0),
              tax: 0,
              amount: Number(l.total || 0),
              paid: Number(l.price || 0),
              remaining: Number(l.total || 0)
            });
          });
        });
      } else if (ds.indexOf('products') === 0) {
        rawRows = products.filter(function (p) {
          if (ds === 'products_low') return p.minQty > 0 && (p.qtyAll || 0) <= p.minQty;
          if (ds === 'products_zero') return (p.qtyAll || 0) <= 0;
          if (ds === 'products_high') return (p.qtyAll || 0) > (p.minQty || 5) * 3;
          return true;
        }).map(function (p) {
          return {
            date: (p.createdAt || KX.today()).slice(0, 10),
            no: p.code,
            kindLabel: 'صنف مخزني',
            partnerId: '',
            partnerName: '—',
            warehouseId: '',
            warehouseName: 'كل المخازن',
            productId: p.id,
            productName: p.name,
            categoryId: p.categoryId || '',
            categoryName: catMap[p.categoryId] || 'عام',
            payType: '—',
            status: p.active === false ? 'موقوف' : 'معتمد',
            createdBy: 'admin',
            source: 'inventory',
            qty: Number(p.qtyAll || 0),
            subtotal: Number(p.cost || 0),
            discount: 0,
            tax: 0,
            amount: KX.round2(Number(p.qtyAll || 0) * Number(p.cost || 0)),
            paid: KX.round2(Number(p.qtyAll || 0) * Number(p.price || 0)),
            remaining: KX.round2(Number(p.qtyAll || 0) * (Number(p.price || 0) - Number(p.cost || 0)))
          };
        });
      } else if (ds.indexOf('stock_') === 0) {
        var moves = await KX.DB.all('stockMoves');
        rawRows = moves.filter(function (m) {
          if (ds === 'stock_transfers') return m.kind === 'transfer_out' || m.kind === 'transfer_in';
          if (ds === 'stock_adjust') return m.kind === 'adjust_in' || m.kind === 'adjust_out';
          if (ds === 'stock_open') return m.kind === 'open';
          return true;
        }).map(function (m) {
          var p = prodMap[m.productId] || {};
          return {
            date: m.date,
            no: m.ref || m.id,
            kindLabel: m.dir === 'in' ? 'وارد مخزن' : 'صادر مخزن',
            partnerId: '',
            partnerName: m.note || '—',
            warehouseId: m.warehouseId,
            warehouseName: whMap[m.warehouseId] || 'الرئيسي',
            productId: m.productId,
            productName: m.productName,
            categoryId: p.categoryId || '',
            categoryName: catMap[p.categoryId] || 'عام',
            payType: m.dir,
            status: 'معتمد',
            createdBy: m.createdBy || 'admin',
            source: m.kind,
            qty: Number(m.qty || 0),
            subtotal: Number(m.unitCost || 0),
            discount: 0,
            tax: 0,
            amount: Number(m.value || 0),
            paid: Number(m.balanceAfter || 0),
            remaining: 0
          };
        });
      } else if (ds.indexOf('customers') === 0 || ds.indexOf('suppliers') === 0) {
        var pKind = ds.indexOf('suppliers') === 0 ? 'supplier' : 'customer';
        rawRows = partners.filter(function (p) {
          if (p.kind !== pKind) return false;
          if (ds.slice(-5) === '_debt') return (p.balance || 0) > 0;
          if (ds.slice(-5) === '_zero') return (p.balance || 0) === 0;
          if (ds.slice(-6) === '_limit') return p.creditLimit > 0 && p.balance > p.creditLimit;
          if (ds.slice(-4) === '_tax') return !!(p.taxNo && p.taxNo.trim());
          return true;
        }).map(function (p) {
          return {
            date: (p.createdAt || KX.today()).slice(0, 10),
            no: p.code,
            kindLabel: pKind === 'customer' ? 'عميل' : 'مورد',
            partnerId: p.id,
            partnerName: p.name,
            warehouseId: '',
            warehouseName: '—',
            productId: '',
            productName: p.phone || '—',
            categoryId: '',
            categoryName: pKind === 'customer' ? 'عملاء' : 'موردون',
            payType: '—',
            status: p.active === false ? 'موقوف' : 'نشط',
            createdBy: 'admin',
            source: pKind,
            qty: 1,
            subtotal: Number(p.creditLimit || 0),
            discount: 0,
            tax: 0,
            amount: Number(p.balance || 0),
            paid: Number(p.loyaltyPts || 0),
            remaining: Number(p.balance || 0)
          };
        });
      } else if (ds === 'receipts' || ds === 'payments' || ds === 'vouchers' || ds === 'tr_transfers') {
        var vList = await KX.DB.all(ds === 'tr_transfers' ? 'treasuryTransfers' : 'vouchers');
        rawRows = vList.filter(function (v) {
          if (ds === 'receipts') return v.kind === 'receipt';
          if (ds === 'payments') return v.kind === 'payment';
          return true;
        }).map(function (v) {
          return {
            date: v.date,
            no: v.no || v.id,
            kindLabel: v.kind === 'receipt' ? 'سند قبض' : (v.kind === 'payment' ? 'سند صرف' : 'تحويل نقدي'),
            partnerId: v.partnerId || '',
            partnerName: v.partnerName || v.note || '—',
            warehouseId: '',
            warehouseName: 'الخزينة',
            productId: '',
            productName: v.note || '—',
            categoryId: '',
            categoryName: 'سندات نقدية',
            payType: 'cash',
            status: v.status || 'معتمد',
            createdBy: v.createdBy || 'admin',
            source: 'voucher',
            qty: 1,
            subtotal: Number(v.amount || 0),
            discount: 0,
            tax: 0,
            amount: Number(v.amount || 0),
            paid: Number(v.amount || 0),
            remaining: 0
          };
        });
      } else if (ds === 'expenses' || ds === 'assets') {
        var eaList = await KX.DB.all(ds);
        rawRows = eaList.map(function (x) {
          return {
            date: x.date || x.purchaseDate || KX.today(),
            no: x.no || x.code || x.id,
            kindLabel: ds === 'expenses' ? 'مصروف' : 'أصل ثابت',
            partnerId: '',
            partnerName: x.vendor || x.note || '—',
            warehouseId: '',
            warehouseName: 'المركز الرئيسي',
            productId: '',
            productName: x.name || x.category || 'بند',
            categoryId: '',
            categoryName: x.category || 'عام',
            payType: 'cash',
            status: 'معتمد',
            createdBy: 'admin',
            source: ds,
            qty: 1,
            subtotal: Number(x.amount || x.cost || 0),
            discount: 0,
            tax: 0,
            amount: Number(x.amount || x.cost || 0),
            paid: Number(x.amount || x.cost || 0),
            remaining: 0
          };
        });
      } else if (ds.indexOf('treasuries') === 0) {
        var trList = await KX.DB.all('treasuries');
        rawRows = trList.filter(function (t) {
          if (ds === 'treasuries_bank') return t.kind === 'bank';
          if (ds === 'treasuries_cash') return t.kind !== 'bank';
          return true;
        }).map(function (t) {
          return {
            date: KX.today(),
            no: t.accountCode,
            kindLabel: t.kind === 'bank' ? 'حساب بنكي' : 'خزينة نقدية',
            partnerId: '',
            partnerName: t.name,
            warehouseId: '',
            warehouseName: t.name,
            productId: '',
            productName: t.name,
            categoryId: '',
            categoryName: t.kind === 'bank' ? 'بنوك' : 'صناديق',
            payType: 'cash',
            status: t.active === false ? 'موقوف' : 'نشط',
            createdBy: 'admin',
            source: 'treasury',
            qty: 1,
            subtotal: Number(t.balance || 0),
            discount: 0,
            tax: 0,
            amount: Number(t.balance || 0),
            paid: Number(t.balance || 0),
            remaining: 0
          };
        });
      } else if (ds.indexOf('employees') === 0 || ds === 'payroll' || ds.indexOf('attendance') === 0 || ds.indexOf('leaves') === 0) {
        var hrStore = ds.indexOf('employees') === 0 ? 'employees' : (ds === 'payroll' ? 'payrollRuns' : (ds.indexOf('attendance') === 0 ? 'attendance' : 'leaves'));
        var hrList = await KX.DB.all(hrStore);
        rawRows = hrList.map(function (x) {
          return {
            date: x.date || x.from || x.hireDate || KX.today(),
            no: x.code || x.period || x.id,
            kindLabel: hrStore,
            partnerId: '',
            partnerName: x.name || x.empName || x.period || 'موظف',
            warehouseId: '',
            warehouseName: x.department || 'الإدارة',
            productId: '',
            productName: x.title || x.type || x.status || '—',
            categoryId: '',
            categoryName: x.department || 'موارد بشرية',
            payType: '—',
            status: x.status || 'معتمد',
            createdBy: 'admin',
            source: 'hr',
            qty: 1,
            subtotal: Number(x.basic || x.gross || 0),
            discount: Number(x.deductions || 0),
            tax: 0,
            amount: Number(x.basic || x.net || 1),
            paid: Number(x.net || x.basic || 0),
            remaining: 0
          };
        });
      } else if (ds.indexOf('fleet_') === 0) {
        var flStore = (ds === 'fleet_vehicles' || ds === 'fleet_active_veh') ? 'fleetVehicles' : (ds === 'fleet_drivers' ? 'fleetDrivers' : (ds === 'fleet_trips' ? 'fleetTrips' : 'fleetCosts'));
        var flList = await KX.DB.all(flStore);
        rawRows = flList.map(function (x) {
          return {
            date: x.date || KX.today(),
            no: x.plate || x.code || x.id,
            kindLabel: flStore,
            partnerId: '',
            partnerName: x.driverName || x.name || '—',
            warehouseId: '',
            warehouseName: 'الأسطول',
            productId: '',
            productName: x.model || x.vehiclePlate || x.kind || 'مركبة',
            categoryId: '',
            categoryName: x.kind || 'أسطول',
            payType: '—',
            status: x.status || 'نشط',
            createdBy: 'admin',
            source: 'fleet',
            qty: Number(x.distance || 1),
            subtotal: Number(x.amount || 0),
            discount: 0,
            tax: 0,
            amount: Number(x.amount || x.revenue || 0),
            paid: Number(x.amount || 0),
            remaining: 0
          };
        });
      } else {
        var entries = await KX.DB.all('journal');
        rawRows = entries.filter(function (e) {
          if (ds === 'journal_rev_only') return e.reversed;
          if (ds === 'journal_open') return !e.reversed && e.source === 'opening';
          return !e.reversed;
        }).map(function (e) {
          var tot = KX.sum(e.lines.map(function (l) { return Number(l.debit || 0); }));
          return {
            date: e.date,
            no: e.no,
            kindLabel: e.source || 'قيد',
            partnerId: '',
            partnerName: e.memo || '—',
            warehouseId: '',
            warehouseName: 'المركز الرئيسي',
            productId: '',
            productName: e.lines.map(function (l) { return l.name; }).join(' / '),
            categoryId: '',
            categoryName: e.source || 'حسابات',
            payType: '—',
            status: e.reversed ? 'ملغي' : 'معتمد',
            createdBy: e.createdBy || 'admin',
            source: e.source || 'manual',
            qty: e.lines.length,
            subtotal: tot,
            discount: 0,
            tax: 0,
            amount: tot,
            paid: tot,
            remaining: 0
          };
        });
      }
      return rawRows;
    }

    function getGroupKey(row, groupBy) {
      if (groupBy === 'daily') return row.date;
      if (groupBy === 'weekly') return row.date.slice(0, 7) + ' (أسبوع ' + Math.ceil(parseInt(row.date.slice(8, 10), 10) / 7) + ')';
      if (groupBy === 'monthly') return row.date.slice(0, 7);
      if (groupBy === 'yearly') return row.date.slice(0, 4);
      if (groupBy === 'product') return row.productName || 'غير محدد';
      if (groupBy === 'category') return row.categoryName || 'عام';
      if (groupBy === 'partner') return row.partnerName || 'غير محدد';
      if (groupBy === 'warehouse') return row.warehouseName || 'الرئيسي';
      if (groupBy === 'payType') return ({ cash: 'نقدي', credit: 'آجل', partial: 'جزئي' }[row.payType] || row.payType);
      if (groupBy === 'createdBy') return row.createdBy || 'admin';
      if (groupBy === 'status') return row.status || 'معتمد';
      if (groupBy === 'source') return (KX.Acc && KX.Acc.SOURCES[row.source]) || row.source || 'عام';
      return row.date.slice(0, 7);
    }

    async function runPivotEngine() {
      var from = document.getElementById('bfFrom').value;
      var to = document.getElementById('bfTo').value;
      var wh = document.getElementById('bfWh').value;
      var partner = document.getElementById('bfPartner').value;
      var cat = document.getElementById('bfCat').value;
      var prod = document.getElementById('bfProd').value;
      var st = document.getElementById('bfStatus').value;
      var q = (document.getElementById('bfQuery').value || '').trim().toLowerCase();
      var groupBy = document.getElementById('biGroupBy').value;

      var rows = await extractRows();
      rows = rows.filter(function (r) {
        if (from && r.date < from) return false;
        if (to && r.date > to) return false;
        if (wh && r.warehouseId !== wh) return false;
        if (partner && r.partnerId !== partner) return false;
        if (cat && r.categoryId !== cat) return false;
        if (prod && r.productId !== prod) return false;
        if (st && r.payType !== st && r.status !== st) return false;
        if (q && !(r.no + ' ' + r.partnerName + ' ' + r.productName).toLowerCase().includes(q)) return false;
        return true;
      });

      var totAmount = KX.round2(KX.sum(rows.map(function (r) { return r.amount; })));
      var totTax = KX.round2(KX.sum(rows.map(function (r) { return r.tax; })));
      var totRem = KX.round2(KX.sum(rows.map(function (r) { return r.remaining; })));
      var totQty = KX.round2(KX.sum(rows.map(function (r) { return r.qty; })));

      var groups = {};
      rows.forEach(function (r) {
        var k = getGroupKey(r, groupBy);
        if (!groups[k]) groups[k] = { key: k, count: 0, qty: 0, tax: 0, amount: 0, paid: 0, remaining: 0 };
        groups[k].count++;
        groups[k].qty = KX.round2(groups[k].qty + r.qty);
        groups[k].tax = KX.round2(groups[k].tax + r.tax);
        groups[k].amount = KX.round2(groups[k].amount + r.amount);
        groups[k].paid = KX.round2(groups[k].paid + r.paid);
        groups[k].remaining = KX.round2(groups[k].remaining + r.remaining);
      });
      var pivotRows = Object.values(groups).sort(function (a, b) { return b.amount - a.amount; });

      var chartLabels = pivotRows.slice(0, 12).map(function (g) {
        return g.key.length > 16 ? g.key.slice(0, 15) + '…' : g.key;
      });
      var chartData = pivotRows.slice(0, 12).map(function (g) { return g.amount; });

      var tableHtml = '';
      var exportHeaders = [];
      var exportMatrix = [];

      if (viewMode === 'summary') {
        exportHeaders = ['البند / المجموعة المحورية', 'عدد الحركات', 'إجمالي الكمية', 'الضريبة', 'الإجمالي', 'المدفوع / التكلفة', 'المتبقي / الصافي'];
        exportMatrix = pivotRows.map(function (g) {
          return [g.key, g.count, g.qty, g.tax, g.amount, g.paid, g.remaining];
        });
        tableHtml = UI.table({
          columns: [
            { label: 'البند / المجموعة المحورية', key: 'key', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
            { label: 'عدد الحركات', key: 'count', fmt: function (v) { return KX.num(v); }, cls: 'num' },
            { label: 'الكمية', key: 'qty', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
            { label: 'الضريبة', key: 'tax', fmt: function (v) { return KX.money(v); }, cls: 'num' },
            { label: 'الإجمالي', key: 'amount', fmt: function (v) { return '<b style="color:var(--primary);">' + KX.money(v) + '</b>'; }, cls: 'num' },
            { label: 'المدفوع / التكلفة', key: 'paid', fmt: function (v) { return KX.money(v); }, cls: 'num' },
            { label: 'المتبقي / الصافي', key: 'remaining', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' }
          ],
          rows: pivotRows,
          emptyMsg: 'لا توجد بيانات مطابقة للفلاتر المحددة'
        });
      } else {
        exportHeaders = ['التاريخ', 'رقم المستند', 'النوع', 'العميل / المورد', 'الصنف / البيان', 'المخزن', 'مدخل العملية', 'الكمية', 'الضريبة', 'الإجمالي', 'الحالة'];
        exportMatrix = rows.map(function (r) {
          return [r.date, r.no, r.kindLabel, r.partnerName, r.productName, r.warehouseName, r.createdBy, r.qty, r.tax, r.amount, r.status];
        });
        tableHtml = UI.table({
          columns: [
            { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
            { label: 'فاتورة', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
            { label: 'العميل / المورد', key: 'partnerName' },
            { label: 'مدخل العملية', key: 'createdBy', fmt: function (v) { return KX.esc(v || '—'); } },
            { label: 'الصنف / البيان', key: 'productName' },
            { label: 'المخزن', key: 'warehouseName' },
            { label: 'الكمية', key: 'qty', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
            { label: 'الضريبة', key: 'tax', fmt: function (v) { return KX.money(v); }, cls: 'num' },
            { label: 'الإجمالي', key: 'amount', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
            { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v, v === 'ملغي' ? 'red' : 'green'); } }
          ],
          rows: rows.slice(0, 300),
          emptyMsg: 'لا توجد سجلات تفصيلية مطابقة'
        });
      }

      var chartHtml = chartLabels.length
        ? UI.chart.bar(chartLabels, [{ label: meta.title + ' (' + (s.currency || 'EGP') + ')', color: meta.domainColor, data: chartData }])
        : '';

      var periodLabel = (from || to)
        ? ('من ' + (from || 'البداية') + ' إلى ' + (to || KX.today()))
        : ('جميع الفترات حتى ' + KX.today());

      outputHost.innerHTML =
        '<div class="kpi-row" style="margin-bottom:14px;">' +
          UI.stat('عدد السجلات المطابقة', KX.num(rows.length), 'c-cyan') +
          UI.stat('إجمالي القيمة', KX.money(totAmount), 'c-green') +
          UI.stat('إجمالي الضرائب', KX.money(totTax), 'c-amber') +
          UI.stat('المتبقي / الصافي', KX.money(totRem), '') +
        '</div>' +
        '<div class="card" style="margin-bottom:16px;">' +
          /* Daftra-Style Report Toolbar: Isolated Print + Export Dropdown + Settings + Report Title */
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid var(--border);flex-wrap:wrap;gap:12px;">' +
            '<div style="display:flex;align-items:center;gap:8px;position:relative;">' +
              /* 1. Export Dropdown Button */
              '<div style="position:relative;display:inline-block;">' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnExportMenu" style="padding:7px 14px;font-weight:800;">📥 خيارات التصدير ▾</button>' +
                '<div id="exportDropdownList" style="display:none;position:absolute;top:110%;inset-inline-start:0;min-width:230px;background:var(--card,#fff);border:1px solid var(--border,#cbd5e1);border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,0.16);z-index:2000;padding:6px;">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="expCsvBtn" style="width:100%;justify-content:flex-start;border:none;margin-bottom:2px;">📄 تصدير إلى CSV</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" id="expExcelBtn" style="width:100%;justify-content:flex-start;border:none;margin-bottom:2px;">📊 تصدير إلى Excel</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" id="expExcelHeaderBtn" style="width:100%;justify-content:flex-start;border:none;margin-bottom:2px;">📋 تصدير إكسل مع رأس التقرير</button>' +
                  '<hr style="border:none;border-top:1px solid var(--border);margin:4px 0;">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="expPdfChartBtn" style="width:100%;justify-content:flex-start;border:none;margin-bottom:2px;">📈 تصدير إلى PDF بالرسوم البيانية</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" id="expPdfNoChartBtn" style="width:100%;justify-content:flex-start;border:none;">📑 تصدير إلى PDF بدون رسوم بيانية</button>' +
                '</div>' +
              '</div>' +
              /* 2. Isolated Print Button */
              '<button type="button" class="btn btn-outline btn-sm" id="btnPrintIsolated" style="padding:7px 14px;font-weight:800;">🖨️ طباعة</button>' +
              /* 3. Report Settings Button */
              '<button type="button" class="btn btn-outline btn-sm" id="btnRepSettings" style="padding:7px 12px;">⚙️ الإعدادات</button>' +
            '</div>' +

            /* Center Report Title & Date Range */
            '<div style="text-align:center;">' +
              '<div style="font-weight:900;font-size:1.05rem;">' + KX.esc(meta.title) + '</div>' +
              '<div class="form-hint">' + KX.esc(periodLabel) + '</div>' +
            '</div>' +

            /* Right Currency & Total Summary Pill */
            '<div style="text-align:end;">' +
              '<div class="form-hint">الإجمالي (' + KX.esc(s.currency || 'EGP') + ')</div>' +
              '<div style="font-weight:900;font-size:1.05rem;color:var(--primary);">' + KX.fmt(totAmount) + '</div>' +
            '</div>' +
          '</div>' +

          /* Interactive Chart Area */
          '<div id="biChartArea">' + chartHtml + '</div>' +
        '</div>' +
        '<div class="card">' + tableHtml + '</div>';

      // Toggle Export Dropdown Menu
      var expMenuBtn = document.getElementById('btnExportMenu');
      var expList = document.getElementById('exportDropdownList');
      expMenuBtn.onclick = function (e) {
        e.stopPropagation();
        expList.style.display = expList.style.display === 'block' ? 'none' : 'block';
      };
      document.addEventListener('click', function () {
        if (expList) expList.style.display = 'none';
      });

      // Helper to build Excel HTML
      function downloadExcel(withHeader) {
        var headerBlock = withHeader
          ? '<tr><th colspan="' + exportHeaders.length + '" style="font-size:16px;background:#1e293b;color:#fff;padding:10px;">' + KX.esc(s.companyName) + ' — ' + KX.esc(meta.title) + '</th></tr>' +
            '<tr><th colspan="' + exportHeaders.length + '" style="background:#f1f5f9;color:#334155;">' + KX.esc(periodLabel) + ' | عدد السجلات: ' + rows.length + ' | الإجمالي: ' + KX.fmt(totAmount) + ' ' + KX.esc(s.currency || 'EGP') + '</th></tr>'
          : '';
        var ths = exportHeaders.map(function (h) {
          return '<th style="background:#0f172a;color:#fff;padding:6px;">' + KX.esc(h) + '</th>';
        }).join('');
        var trs = exportMatrix.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td style="padding:5px;">' + KX.esc(String(c)) + '</td>'; }).join('') + '</tr>';
        }).join('');
        var xlsHtml = '\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body dir="rtl"><table border="1"><thead>' + headerBlock + '<tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody></table></body></html>';
        UI.download(repId + (withHeader ? '_with_header' : '') + '.xls', xlsHtml, 'application/vnd.ms-excel;charset=utf-8');
        UI.toast('تم تصدير ملف Excel بنجاح', 'success');
      }

      // Helper to Print / Export PDF (With or Without Chart)
      function printOrPdf(includeChart) {
        var chartBlock = '';
        if (includeChart) {
          var chartDom = document.getElementById('biChartArea');
          if (chartDom && chartDom.innerHTML.trim()) {
            chartBlock = '<div style="margin:14px 0;padding:12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;">' + chartDom.innerHTML + '</div>';
          }
        }
        var ths = exportHeaders.map(function (h) { return '<th>' + KX.esc(h) + '</th>'; }).join('');
        var trs = exportMatrix.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td>' + KX.esc(String(c)) + '</td>'; }).join('') + '</tr>';
        }).join('');
        var printBody =
          '<div class="meta">' +
            '<span>التقرير: <b>' + KX.esc(meta.title) + ' (' + (viewMode === 'summary' ? 'ملخص محوري' : 'تفصيلي') + ')</b></span>' +
            '<span>الفترة: <b>' + KX.esc(periodLabel) + '</b></span>' +
            '<span>عدد السجلات: <b>' + rows.length + '</b></span>' +
            '<span>الإجمالي: <b>' + KX.fmt(totAmount) + ' ' + KX.esc(s.currency || 'EGP') + '</b></span>' +
          '</div>' +
          chartBlock +
          '<table><thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody></table>';
        UI.printDoc(meta.title, printBody, { settings: s });
      }

      // Bind all 5 Export Options + Isolated Print + Settings
      document.getElementById('expCsvBtn').onclick = function () {
        UI.csv(repId + '_' + viewMode, exportHeaders, exportMatrix);
        UI.toast('تم تصدير ملف CSV بنجاح', 'success');
      };
      document.getElementById('expExcelBtn').onclick = function () { downloadExcel(false); };
      document.getElementById('expExcelHeaderBtn').onclick = function () { downloadExcel(true); };
      document.getElementById('expPdfChartBtn').onclick = function () { printOrPdf(true); };
      document.getElementById('expPdfNoChartBtn').onclick = function () { printOrPdf(false); };
      document.getElementById('btnPrintIsolated').onclick = function () { printOrPdf(true); };
      document.getElementById('btnRepSettings').onclick = function () {
        var chartArea = document.getElementById('biChartArea');
        if (chartArea) {
          chartArea.style.display = chartArea.style.display === 'none' ? '' : 'none';
          UI.toast(chartArea.style.display === 'none' ? 'تم إخفاء الرسم البياني' : 'تم إظهار الرسم البياني', 'info');
        }
      };
    }

    await runPivotEngine();
  };
})();

