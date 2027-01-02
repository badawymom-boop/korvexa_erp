    /* ============================================================================
   Korvexa Cloud ERP — Universal Bilingual Engine (js/kx-i18n.js)
   Comprehensive ERP Dictionary + Pattern Engine + Live Auto-Translator
   ============================================================================ */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  const I18N = (KX.I18N = {});

  // 1. القاموس المحاسبي والإداري الشامل (مطابقة كاملة)
  const DICT = {
    // الشريط العلوي وقائمة المستخدم
    'حسابي': 'My Account',
    'رقم الدعم:': 'Support PIN:',
    'رقم الحساب:': 'Account No:',
    'حساب:': 'Account:',
    'الدعم:': 'Support:',
    'تغيير البريد الإلكتروني': 'Change Email',
    'تغيير كلمة المرور': 'Change Password',
    'تطبيقات وإعدادات Korvexa': 'Korvexa Apps & Settings',
    'تفضيل البريد الإلكتروني والباقة': 'Email & Plan Preferences',
    'تجديد الاشتراك': 'Renew Subscription',
    'تسجيل الخروج': 'Sign Out',
    'الفرع الرئيسي': 'Main Branch',
    'الفرع الرئيسي — القاهرة': 'Main Branch — Cairo',
    'متصل سحابياً': 'Cloud Connected',
    'Korvexa Cloud ERP متصل سحابياً': 'Korvexa Cloud ERP — Cloud Connected',
    'شريكك الرقمي لإدارة أعمالك': 'Your Digital Business Partner',

    // لوحة التحكم
    'مبيعات اليوم': "Today's Sales",
    'مبيعات الشهر': 'Monthly Sales',
    'مشتريات الشهر': 'Monthly Purchases',
    'صافي الربح': 'Net Profit',
    'السيولة المتاحة': 'Available Cash',
    'مستحقات العملاء': 'Accounts Receivable',
    'مستحقات الموردين': 'Accounts Payable',
    'قيمة المخزون': 'Inventory Value',
    'فاتورة جديدة': 'New Invoice',
    'نقاط البيع': 'Point of Sale',
    'سند قبض': 'Receipt Voucher',
    'سندات القبض': 'Receipt Vouchers',
    'سندات الصرف': 'Payment Vouchers',
    'إدارة الفواتير': 'Manage Invoices',
    'الأصناف': 'Products',
    'العملاء': 'Customers',
    'المشتريات': 'Purchases',
    'الشيكات الواردة': 'Incoming Checks',
    'المبيعات مقابل المشتريات (آخر 6 أشهر)': 'Sales vs Purchases (Last 6 Months)',
    'ملخص التدفقات الشهرية': 'Monthly Cash Flow Summary',
    'عرض النواقص': 'View Low Stock',
    'المبيعات': 'Sales',
    'صافي الحركة': 'Net Cash Flow',

    // المبيعات والفواتير ونقاط البيع
    'إنشاء فاتورة': 'Create Invoice',
    'فاتورة مبيعات': 'Sales Invoice',
    'فاتورة ضريبية': 'Tax Invoice',
    'فاتورة مبسطة': 'Simplified Invoice',
    'أوامر البيع': 'Sales Orders',
    'أمر بيع جديد': 'New Sales Order',
    'عروض الأسعار': 'Quotations',
    'عرض سعر جديد': 'New Quotation',
    'مرتجعات المبيعات': 'Sales Returns',
    'مرتجع مبيعات جديد': 'New Sales Return',
    'رقم الفاتورة': 'Invoice No.',
    'تاريخ الفاتورة': 'Invoice Date',
    'تاريخ الاستحقاق': 'Due Date',
    'العميل': 'Customer',
    'عميل نقدي': 'Walk-in Customer',
    'اختر العميل': 'Select Customer',
    'اختر الصنف': 'Select Item',
    'إضافة صنف': 'Add Item',
    'إضافة سطر': 'Add Line',
    'الصنف': 'Item',
    'اسم الصنف': 'Item Name',
    'الكمية': 'Qty',
    'السعر': 'Price',
    'سعر الوحدة': 'Unit Price',
    'الخصم': 'Discount',
    'نسبة الخصم': 'Discount %',
    'الضريبة': 'Tax',
    'ضريبة القيمة المضافة': 'VAT',
    'الإجمالي': 'Total',
    'الإجمالي شامل الضريبة': 'Grand Total (Incl. Tax)',
    'الإجمالي قبل الضريبة': 'Subtotal (Excl. Tax)',
    'المجموع الفرعي': 'Subtotal',
    'المبلغ المدفوع': 'Paid Amount',
    'المتبقي': 'Remaining',
    'طريقة الدفع': 'Payment Method',
    'نقدي': 'Cash',
    'تحويل بنكي': 'Bank Transfer',
    'شبكة / بطاقة': 'Card / POS',
    'آجل': 'Credit',
    'شيك': 'Check',
    'حفظ واعتماد': 'Save & Approve',
    'حفظ كمسودة': 'Save Draft',
    'اعتماد': 'Approve',
    'إتمام البيع': 'Complete Sale',
    'سلة المبيعات': 'Sales Cart',
    'تفريغ السلة': 'Clear Cart',
    'إجمالي الفواتير': 'Total Invoices',
    'الفواتير المعتمدة': 'Approved Invoices',
    'الفواتير المسودة': 'Draft Invoices',
    'المبالغ المحصلة': 'Collected Amount',
    'المبالغ المتبقية': 'Outstanding Balance',

    // العملاء والموردون
    'إدارة العملاء': 'Manage Customers',
    'عميل جديد': 'New Customer',
    'إضافة عميل': 'Add Customer',
    'تعديل عميل': 'Edit Customer',
    'كشف حساب عميل': 'Customer Statement',
    'إدارة الموردين': 'Manage Suppliers',
    'مورد جديد': 'New Supplier',
    'إضافة مورد': 'Add Supplier',
    'تعديل مورد': 'Edit Supplier',
    'كشف حساب مورد': 'Supplier Statement',
    'الرقم الضريبي': 'Tax ID / VAT',
    'السجل التجاري': 'Commercial Reg.',
    'العنوان': 'Address',
    'المدينة': 'City',
    'الدولة': 'Country',
    'الحد الائتماني': 'Credit Limit',
    'مدين': 'Debit',
    'دائن': 'Credit',
    'الرصيد الافتتاحي': 'Opening Balance',
    'الرصيد الحالي': 'Current Balance',
    'كشف الحساب': 'Account Statement',
    'نوع الحركة': 'Transaction Type',
    'المرجع': 'Reference',

    // المشتريات والمخزون
    'فواتير الشراء': 'Purchase Bills',
    'فاتورة شراء جديدة': 'New Purchase Bill',
    'مرتجعات المشتريات': 'Purchase Returns',
    'مرتجع مشتريات جديد': 'New Purchase Return',
    'المورد': 'Supplier',
    'اختر المورد': 'Select Supplier',
    'المنتجات والخدمات': 'Products & Services',
    'صنف جديد': 'New Item',
    'إضافة منتج': 'Add Product',
    'نوع الصنف': 'Item Type',
    'منتج مخزني': 'Stockable Product',
    'خدمة': 'Service',
    'أرصدة المخزون': 'Stock Levels',
    'المستودعات والمخازن': 'Warehouses',
    'مستودع جديد': 'New Warehouse',
    'المستودع': 'Warehouse',
    'كارت حركة صنف': 'Item Stock Card',
    'التحويلات المخزنية': 'Stock Transfers',
    'تحويل مخزني جديد': 'New Stock Transfer',
    'من مستودع': 'From Warehouse',
    'إلى مستودع': 'To Warehouse',
    'الجرد والتسويات': 'Stock Adjustments',
    'تسوية جردية جديدة': 'New Stock Adjustment',
    'الأذون المخزنية': 'Stock Vouchers',
    'إذن إضافة': 'Stock In Voucher',
    'إذن صرف': 'Stock Out Voucher',
    'سعر الشراء': 'Cost Price',
    'سعر التكلفة': 'Unit Cost',
    'سعر البيع': 'Selling Price',
    'الباركود': 'Barcode',
    'رمز الصنف': 'SKU / Code',
    'الوحدة': 'Unit',
    'التصنيف': 'Category',
    'حد إعادة الطلب': 'Reorder Level',
    'الرصيد المتاح': 'Available Stock',
    'الكمية الفعلية': 'Actual Qty',
    'الفرق': 'Variance',

    // المالية والخزينة والحسابات
    'الخزائن والبنوك': 'Treasuries & Banks',
    'خزينة / بنك جديد': 'New Treasury / Bank',
    'وسائل الدفع الديناميكية': 'Payment Methods',
    'سند قبض جديد': 'New Receipt Voucher',
    'سند صرف جديد': 'New Payment Voucher',
    'الشيكات الصادرة': 'Outgoing Checks',
    'شيك جديد': 'New Check',
    'رقم الشيك': 'Check No.',
    'البنك المسحوب عليه': 'Bank Name',
    'تاريخ الاستحقاق': 'Maturity Date',
    'تحصيل الشيك': 'Collect Check',
    'تقرير مقاصة الشيكات': 'Checks Clearing Report',
    'المصروفات': 'Expenses',
    'مصروف جديد': 'New Expense',
    'بند المصروف': 'Expense Category',
    'تحويلات السيولة': 'Liquidity Transfers',
    'تحويل جديد': 'New Transfer',
    'من خزينة': 'From Treasury',
    'إلى خزينة': 'To Treasury',
    'دليل الحسابات': 'Chart of Accounts',
    'حساب جديد': 'New Account',
    'رقم الحساب': 'Account Code',
    'اسم الحساب': 'Account Name',
    'نوع الحساب': 'Account Type',
    'الحساب الرئيسي': 'Parent Account',
    'توجيه الحسابات الافتراضية': 'Account Mapping',
    'دفتر اليومية': 'Journal Entries',
    'قيد يومية جديد': 'New Journal Entry',
    'ميزان المراجعة': 'Trial Balance',
    'قائمة الدخل': 'Income Statement',
    'الميزانية العمومية': 'Balance Sheet',
    'الأصول الثابتة': 'Fixed Assets',
    'أصل جديد': 'New Asset',
    'الخزينة': 'Treasury',
    'البيان': 'Description',
    'رقم القيد': 'Entry No.',
    'الأصول': 'Assets',
    'الالتزامات': 'Liabilities',
    'حقوق الملكية': 'Equity',
    'الإيرادات': 'Revenue',
    'المصروفات التشغيلية': 'Operating Expenses',
    'إجمالي المدين': 'Total Debit',
    'إجمالي الدائن': 'Total Credit',
    'متزن': 'Balanced',
    'غير متزن': 'Unbalanced',

    // الموارد البشرية والبصمة
    'سجل الموظفين': 'Employees Directory',
    'موظف جديد': 'New Employee',
    'إضافة موظف': 'Add Employee',
    'الهيكل التنظيمي والحضور الجغرافي': 'Org Structure & GPS Attendance',
    'الحضور والانصراف': 'Attendance',
    'تسجيل حضور': 'Record Check-In',
    'الإجازات': 'Leaves',
    'طلب إجازة': 'Leave Request',
    'نوع الإجازة': 'Leave Type',
    'مسيرات الرواتب': 'Payroll',
    'إنشاء مسير رواتب': 'Generate Payroll',
    'أجهزة البصمة': 'Biometric Devices',
    'إضافة جهاز': 'Add Device',
    'التبصيم المباشر': 'Live Punch',
    'شيت البصمة': 'Biometric Sheet',
    'المسمى الوظيفي': 'Job Title',
    'القسم': 'Department',
    'الراتب الأساسي': 'Basic Salary',
    'البدلات': 'Allowances',
    'الاستقطاعات': 'Deductions',
    'صافي الراتب': 'Net Salary',
    'حضور': 'Check In',
    'انصراف': 'Check Out',

    // الأسطول والتسويق والضرائب والتقارير
    'لوحة الأسطول': 'Fleet Dashboard',
    'المركبات والسيارات': 'Vehicles',
    'مركبة جديدة': 'New Vehicle',
    'رقم اللوحة': 'Plate No.',
    'السائقون': 'Drivers',
    'سائق جديد': 'New Driver',
    'الرحلات والمشاوير': 'Trips',
    'رحلة جديدة': 'New Trip',
    'الوقود والصيانة': 'Fuel & Maintenance',
    'لوحة التسويق': 'Marketing Hub',
    'الحملات التسويقية': 'Campaigns',
    'حملة جديدة': 'New Campaign',
    'أكواد الخصم': 'Promo Codes',
    'كود خصم جديد': 'New Promo Code',
    'برنامج الولاء': 'Loyalty Program',
    'منشئ الموقع والمتجر': 'Store & Site Builder',
    'مركز الضرائب والفوترة': 'Tax & E-Invoicing Center',
    'المساعد الذكي': 'AI Assistant',
    'مولد التقارير الذكي': 'Custom Report Builder',
    'مكتبة التقارير': 'Reports Library',

    // الإعدادات والحساب والباقة
    'إعدادات النظام والفريق والعمل': 'System, Team & Operations Settings',
    'إعدادات النظام وفريق العمل': 'System & Team Settings',
    '(بيانات المنشأة، العملة الأساسية، الضرائب والترقيم، الفروع، والمستخدمون)': '(Company Profile, Base Currency, Taxes & Numbering, Branches, and Users)',
    'الشركة والعملة': 'Company & Currency',
    'الضرائب والترقيم': 'Taxes & Numbering',
    'الفروع والمواقع': 'Branches & Locations',
    'الاشتراك والخطة': 'Subscription & Plan',
    'فريق العمل والمستخدمون': 'Team & Users',
    'أمان حسابي': 'Account Security',
    'النسخ الاحتياطي': 'Backup & Restore',
    'سجل التدقيق': 'Audit Log',
    'حول النظام': 'About System',
    'بيانات الشركة والعملة الأساسية': 'Company Profile & Base Currency',
    'اسم الشركة': 'Company Name',
    'اسم المنشأة': 'Company Name',
    'الهاتف': 'Phone',
    'رقم الهاتف': 'Phone Number',
    'البريد الإلكتروني': 'Email',
    'العنوان': 'Address',
    'العملة الأساسية للتقارير والدفاتر (22 دولة عربية + دولية)': 'Base Currency for Reports & Ledgers (22 Arab + Global)',
    'ملاحظة أسفل المستندات المطبوعة': 'Footer Note on Printed Documents',
    'شعار الشركة (يظهر في الواجهة والمستندات المطبوعة)': 'Company Logo (Displayed in UI & Printed Documents)',
    'تغيير الشعار': 'Change Logo',
    'حفظ بيانات المنشأة': 'Save Company Settings',
    'استوديو قوالب الطباعة': 'Print Templates Studio',
    'خريطة توجيه الحسابات': 'Account Mapping',
    'إدارة التصنيفات والأقسام والوحدات': 'Categories, Departments & Units',
    'معلومات الحساب واستهلاك الباقة': 'Account Info & Plan Usage',
    'باقة الحساب الحالية': 'Current Subscription Plan',
    'ترقية وتجديد الباقة': 'Upgrade & Renew Plan',
    'إدارة الاشتراك والفوترة': 'Manage Subscription & Billing',
    'تفاصيل المنشأة والهوية التقنية': 'Workspace & Technical Identity',
    'العملة الافتراضية': 'Default Currency',
    'المنطقة الزمنية': 'Time Zone',
    'صيغة التاريخ': 'Date Format',
    'استهلاك موارد الباقة': 'Plan Resource Usage',
    'المستخدمون': 'Users',
    'الفروع والمستودعات': 'Branches & Warehouses',
    'العملاء والموردون': 'Customers & Suppliers',
    'تنزيل نسخة احتياطية': 'Download Backup',
    'شراء مستخدم/زيادة +': 'Add Seat / Upgrade +',
    'مشمول بلا حدود': 'Unlimited Included',

    // عناصر الجداول والأزرار العامة
    'التاريخ': 'Date',
    'الحالة': 'Status',
    'معتمد': 'Approved',
    'مسودة': 'Draft',
    'ملغي': 'Cancelled',
    'مدفوع': 'Paid',
    'غير مدفوع': 'Unpaid',
    'جزئي': 'Partial',
    'نشط': 'Active',
    'غير نشط': 'Inactive',
    'مكتمل': 'Completed',
    'قيد التنفيذ': 'In Progress',
    'معلق': 'Pending',
    'الاسم': 'Name',
    'الكود': 'Code',
    'المبلغ': 'Amount',
    'الرصيد': 'Balance',
    'ملاحظات': 'Notes',
    'إجراءات': 'Actions',
    'حفظ': 'Save',
    'إلغاء': 'Cancel',
    'إغلاق': 'Close',
    'تعديل': 'Edit',
    'حذف': 'Delete',
    'عرض': 'View',
    'طباعة': 'Print',
    'تصدير': 'Export',
    'استيراد': 'Import',
    'بحث': 'Search',
    'تصفية': 'Filter',
    'إعادة تعيين': 'Reset',
    'تحديث': 'Refresh',
    'من تاريخ': 'From Date',
    'إلى تاريخ': 'To Date',
    'الكل': 'All',
    'نعم': 'Yes',
    'لا': 'No',
    'تأكيد': 'Confirm',
    'لا توجد بيانات': 'No data available',
    'لا توجد نتائج': 'No results found',
    'لا توجد سجلات': 'No records found'
  };

  // ذاكرة مؤقتة للترجمات التلقائية السحابية
  const CACHE_KEY = 'kx_i18n_auto_cache_v1';
  let autoCache = {};
  try { autoCache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch (e) {}

  function saveCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(autoCache)); } catch (e) {}
  }

  // مترجم القوالب والأنماط الديناميكية
  function translatePatterns(core) {
    let m;
    if ((m = core.match(/^(\d+)\s+فاتورة$/))) return m[1] + ' Invoices';
    if ((m = core.match(/^(\d+)\s+صنف$/))) return m[1] + ' Items';
    if ((m = core.match(/^(\d+)\s+حساب$/))) return m[1] + ' Accounts';
    if ((m = core.match(/^(\d+)\s+عميل$/))) return m[1] + ' Customers';
    if ((m = core.match(/^(\d+)\s+مورد$/))) return m[1] + ' Suppliers';
    if ((m = core.match(/^(\d+)\s+موظف$/))) return m[1] + ' Employees';
    if ((m = core.match(/^(\d+)\s+مستودع$/))) return m[1] + ' Warehouses';
    if ((m = core.match(/^(\d+)\s+قيد$/))) return m[1] + ' Entries';
    if ((m = core.match(/^(\d+)\s+سند$/))) return m[1] + ' Vouchers';
    if ((m = core.match(/^(\d+)\s+شيك$/))) return m[1] + ' Checks';
    if ((m = core.match(/^بحث في\s+(.+)$/))) return 'Search in ' + (DICT[m[1].trim()] || m[1]);
    if ((m = core.match(/^إضافة\s+(.+)$/))) return 'Add ' + (DICT[m[1].trim()] || m[1]);
    if ((m = core.match(/^تعديل\s+(.+)$/))) return 'Edit ' + (DICT[m[1].trim()] || m[1]);
    if ((m = core.match(/^تفاصيل\s+(.+)$/))) return (DICT[m[1].trim()] || m[1]) + ' Details';
    if ((m = core.match(/^تقرير\s+(.+)$/))) return (DICT[m[1].trim()] || m[1]) + ' Report';
    if ((m = core.match(/^إجمالي\s+(.+)$/))) return 'Total ' + (DICT[m[1].trim()] || m[1]);
    return null;
  }

  // ترجمة فورية لأي نص غير موجود في القاموس عبر خدمة الترجمة المجانية مع تخزينه محلياً
  const pendingQueue = new Map();
  let flushTimer = null;

  function queueAutoTranslate(coreText, applyFn) {
    if (autoCache[coreText]) {
      applyFn(autoCache[coreText]);
      return;
    }
    if (!pendingQueue.has(coreText)) pendingQueue.set(coreText, []);
    pendingQueue.get(coreText).push(applyFn);

    clearTimeout(flushTimer);
    flushTimer = setTimeout(async () => {
      const entries = Array.from(pendingQueue.entries());
      pendingQueue.clear();
      for (const [arText, callbacks] of entries) {
        try {
         const base = 'https://translate.google' + 'apis.com';
const url = base + '/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=' + encodeURIComponent(arText);

          const res = await fetch(url);
          const data = await res.json();
          const enText = (data && data[0]) ? data[0].map(part => part[0]).join('') : arText;
          if (enText && enText !== arText) {
            autoCache[arText] = enText;
            saveCache();
            callbacks.forEach(cb => cb(enText));
          }
        } catch (e) { /* تجاهل بصمت في وضع الأوفلاين */ }
      }
    }, 120);
  }

  I18N.translateNode = function (node) {
    if (!node || !node.nodeValue) return;
    const raw = node.nodeValue;
    const trimmed = raw.trim();
    if (!trimmed || !/[\u0600-\u06FF]/.test(trimmed)) return;

    const match = trimmed.match(/^([^\u0600-\u06FFa-zA-Z0-9]*)\s*(.+?)\s*([^\u0600-\u06FFa-zA-Z0-9]*)$/);
    const prefix = (match && match[1]) ? match[1] + ' ' : '';
    const core = match ? match[2].trim() : trimmed;
    const suffix = (match && match[3]) ? ' ' + match[3] : '';

    const direct = DICT[core] || translatePatterns(core) || autoCache[core];
    if (direct) {
      node.nodeValue = raw.replace(trimmed, (prefix + direct + suffix).trim());
      return;
    }

    // ترجمة تلقائية وحفظ النتيجة للمستقبل
    queueAutoTranslate(core, (enText) => {
      if (node.nodeValue && node.nodeValue.includes(core)) {
        node.nodeValue = node.nodeValue.replace(trimmed, (prefix + enText + suffix).trim());
      }
    });
  };

  I18N.translateTree = function (rootEl) {
    if (!rootEl || localStorage.getItem('kx_app_lang') !== 'en') return;

    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null, false);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement && (n.parentElement.tagName === 'SCRIPT' || n.parentElement.tagName === 'STYLE')) continue;
      if (n.nodeValue && /[\u0600-\u06FF]/.test(n.nodeValue)) nodes.push(n);
    }
    nodes.forEach(I18N.translateNode);

    if (rootEl.querySelectorAll) {
      rootEl.querySelectorAll('[placeholder], [title]').forEach(function (el) {
        ['placeholder', 'title'].forEach(function (attr) {
          const val = el.getAttribute(attr);
          if (!val || !/[\u0600-\u06FF]/.test(val)) return;
          const direct = DICT[val.trim()] || translatePatterns(val.trim()) || autoCache[val.trim()];
          if (direct) el.setAttribute(attr, direct);
          else queueAutoTranslate(val.trim(), (enText) => el.setAttribute(attr, enText));
        });
      });
    }
  };

  I18N.start = function () {
    if (localStorage.getItem('kx_app_lang') !== 'en') return;
    I18N.translateTree(document.body);
    const obs = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) I18N.translateTree(node);
          else if (node.nodeType === 3 && node.parentElement) I18N.translateTree(node.parentElement);
        });
      });
    });
    obs.observe(document.body, { childList: true, subtree: true });
  };

  document.addEventListener('DOMContentLoaded', I18N.start);
})();


