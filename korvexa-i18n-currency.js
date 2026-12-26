/* korvexa-i18n-currency.js v6.0 — محرك التعريب والترجمة الشاملة الفورية (العربية RTL ⇄ الإنجليزية LTR) لجميع الشاشات والقوائم والتقارير */
(function () {
  'use strict';

  var AR_TO_EN_DICT = {
    // 1. الأقسام الرئيسية والقائمة الجانبية
    'لوحة التحكم': 'Dashboard',
    'الرئيسية': 'Home',
    'المبيعات': 'Sales',
    'إدارة الفواتير': 'Invoices Management',
    'إنشاء فاتورة': 'Create Invoice',
    'فاتورة مبيعات جديدة': 'New Sales Invoice',
    'نقطة البيع POS': 'Point of Sale (POS)',
    'عروض الأسعار': 'Quotations',
    'مرتجعات المبيعات': 'Sales Returns',
    'الأقساط والائتمان': 'Installments & Credit',
    'إدارة الأقساط': 'Installments Management',
    'المبيعات المستهدفة والعمولات': 'Sales Targets & Commissions',
    'العملاء': 'Clients',
    'إدارة العملاء': 'Clients Management',
    'تصنيفات العملاء': 'Client Categories',
    'كشف حساب عميل': 'Client Statement',
    'قوائم الأسعار': 'Price Lists',
    'المخزون': 'Inventory',
    'المنتجات والخدمات': 'Products & Services',
    'إدارة المستودعات': 'Warehouses Management',
    'الأذون المخزنية': 'Stock Vouchers',
    'التحويلات المخزنية': 'Stock Transfers',
    'الجرد والتسويات': 'Stocktaking & Adjustments',
    'المشتريات': 'Purchases',
    'فواتير الشراء': 'Purchase Invoices',
    'فاتورة مشتريات جديدة': 'New Purchase Invoice',
    'الموردين': 'Suppliers',
    'إدارة الموردين': 'Suppliers Management',
    'مرتجعات المشتريات': 'Purchase Returns',
    'المالية': 'Finance',
    'خزائن وحسابات بنكية': 'Treasuries & Bank Accounts',
    'المصروفات': 'Expenses',
    'سندات القبض': 'Receipts',
    'إعدادات المالية': 'Finance Settings',
    'طرق الدفع وبوابات التحصيل': 'Payment Methods & Gateways',
    'التحويلات بين الخزائن والبنوك': 'Treasury & Bank Transfers',
    'الحسابات العامة': 'General Accounting',
    'دليل الحسابات': 'Chart of Accounts',
    'القيود اليومية': 'Journal Entries',
    'إضافة قيد': 'Add Journal Entry',
    'دفتر الأستاذ العام': 'General Ledger',
    'ميزان المراجعة': 'Trial Balance',
    'قائمة الدخل': 'Income Statement',
    'الميزانية العمومية': 'Balance Sheet',
    'مراكز التكلفة': 'Cost Centers',
    'الأصول الثابتة والإهلاك': 'Fixed Assets & Depreciation',
    'دورة الشيكات': 'Checks Cycle',
    'التصنيع': 'Manufacturing',
    'قوائم المواد BOM': 'Bill of Materials (BOM)',
    'أوامر التصنيع': 'Production Orders',
    'السيارات والأسطول': 'Fleet & Vehicles',
    'المقاولات والمواقع': 'Contracting & Sites',
    'المدارس والتعليم': 'Schools & Education',
    'المستشفيات والعيادات': 'Hospitals & Clinics',
    'الموظفين': 'Employees',
    'الهيكل التنظيمي': 'Organizational Structure',
    'المرتبات': 'Payroll',
    'الحضور والانصراف': 'Attendance',
    'الإجازات': 'Leaves',
    'التقارير الذكية': 'Smart Reports',
    'التقارير': 'Reports',
    'القوالب': 'Templates',
    'الإعدادات': 'Settings',
    'معلومات الحساب': 'Account Information',
    'إعدادات الحساب': 'Account Settings',
    'العملات وأسعار الصرف': 'Currencies & Exchange Rates',
    'ألوان النظام': 'System Themes',
    'إدارة الاشتراكات': 'Subscriptions Management',

    // 2. الشريط العلوي والأزرار المشتركة
    'المدير العام': 'General Manager',
    'مركز الذكاء الاصطناعي': 'AI Hub',
    'المساعدة': 'Help',
    'القائمة': 'Menu',
    'سحابي متصل': 'Cloud Synced',
    'مزامنة': 'Sync',
    'حفظ': 'Save',
    'حفظ واعتماد': 'Save & Post',
    'حفظ كمسودة': 'Save as Draft',
    'إلغاء': 'Cancel',
    'بحث': 'Search',
    'إلغاء الفلتر': 'Reset Filter',
    'إعادة تعيين': 'Reset',
    'معاينة': 'Preview',
    'طباعة': 'Print',
    'تصدير': 'Export',
    'تعديل': 'Edit',
    'حذف': 'Delete',
    'تعطيل': 'Disable',
    'تفعيل': 'Enable',
    'نشط': 'Active',
    'معطّل': 'Inactive',
    'جديد': 'New',
    'الكل': 'All',

    // 3. عناوين الجداول والبطاقات
    'الاسم': 'Name',
    'الكود': 'Code',
    'رقم الكود': 'Code Number',
    'التاريخ': 'Date',
    'من تاريخ': 'From Date',
    'إلى تاريخ': 'To Date',
    'المبلغ': 'Amount',
    'الإجمالي': 'Total',
    'المدفوع': 'Paid',
    'المتبقي': 'Remaining',
    'الرصيد': 'Balance',
    'الرصيد الحالي': 'Current Balance',
    'الرصيد الافتتاحي': 'Opening Balance',
    'الوصف': 'Description',
    'البيان': 'Statement / Memo',
    'الحالة': 'Status',
    'إجراءات': 'Actions',
    'الهاتف': 'Phone',
    'جوال': 'Mobile',
    'العنوان': 'Address',
    'المدينة': 'City',
    'البلد': 'Country',
    'التصنيف': 'Category',
    'العملة': 'Currency',
    'الكمية': 'Quantity',
    'السعر': 'Price',
    'التكلفة': 'Cost',
    'مدين': 'Debit',
    'دائن': 'Credit',
    'الأصول': 'Assets',
    'الخصوم': 'Liabilities',
    'رأس المال وحقوق الملكية': 'Equity & Capital',
    'الإيرادات': 'Revenues',
    'المصروفات': 'Expenses'
  };

  // بناء قاموس عكسي (English -> Arabic)
  var EN_TO_AR_DICT = {};
  Object.keys(AR_TO_EN_DICT).forEach(function (ar) {
    EN_TO_AR_DICT[AR_TO_EN_DICT[ar]] = ar;
  });

  function translateSingleString(str, targetLang) {
    if (!str || typeof str !== 'string') return str;
    var trimmed = str.trim();
    if (!trimmed || trimmed.length > 90) return str;

    var dict = (targetLang === 'en') ? AR_TO_EN_DICT : EN_TO_AR_DICT;
    if (dict[trimmed]) {
      return str.replace(trimmed, dict[trimmed]);
    }

    // استبدال العبارات المركبة مع الحفاظ على الأيقونات والرموز
    var result = str;
    Object.keys(dict).forEach(function (k) {
      if (k.length >= 4 && result.indexOf(k) !== -1) {
        result = result.split(k).join(dict[k]);
      }
    });
    return result;
  }

  function applyDOMTranslation(targetLang) {
    var isEn = (targetLang === 'en');
    document.documentElement.lang = isEn ? 'en' : 'ar';
    document.documentElement.dir = isEn ? 'ltr' : 'rtl';
    document.body.style.direction = isEn ? 'ltr' : 'rtl';
    document.body.style.textAlign = isEn ? 'left' : 'right';

    // ترجمة العقد النصية الظاهرة مع استثناء المدخلات وبيانات العملاء/الأصناف داخل <code>
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent) continue;
      var tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE') continue;
      if (parent.closest('[data-no-i18n]')) continue;

      var val = node.nodeValue;
      if (val && val.trim()) {
        var translated = translateSingleString(val, targetLang);
        if (translated !== val) node.nodeValue = translated;
      }
    }

    // ترجمة النصوص التوضيحية داخل حقول البحث والإدخال (placeholders)
    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(function (inp) {
      var ph = inp.getAttribute('placeholder');
      if (ph) {
        var tPh = translateSingleString(ph, targetLang);
        if (tPh !== ph) inp.setAttribute('placeholder', tPh);
      }
    });
  }

  window.setKorvexaLanguage = function (langCode) {
    var lang = (langCode === 'en') ? 'en' : 'ar';
    localStorage.setItem('kv_active_lang', lang);

    var app = window.Korvexa;
    if (app && app.db && app.db.settings) {
      app.db.settings.lang = lang;
      if (typeof app.saveDB === 'function') app.saveDB(true);
    }

    applyDOMTranslation(lang);
    var btn = document.getElementById('kvLangSwitchTopBtn');
    if (btn) btn.innerHTML = (lang === 'en') ? '🌐 العربية' : '🌐 EN';
  };

  function injectTopbarLanguageSwitcher() {
    var topbar = document.querySelector('.topbar') || document.querySelector('header');
    if (!topbar || document.getElementById('kvLangSwitchTopBtn')) return;

    var curLang = localStorage.getItem('kv_active_lang') || 'ar';
    var btn = document.createElement('button');
    btn.id = 'kvLangSwitchTopBtn';
    btn.type = 'button';
    btn.style.cssText =
      'background:rgba(255,255,255,0.18);color:#fff;border:1px solid rgba(255,255,255,0.35);' +
      'border-radius:8px;padding:5px 11px;font-size:.78rem;font-weight:800;cursor:pointer;white-space:nowrap;';
    btn.innerHTML = (curLang === 'en') ? '🌐 العربية' : '🌐 EN';
    btn.title = 'تبديل لغة الواجهة بالكامل (عربي / English)';
    btn.onclick = function (e) {
      e.stopPropagation();
      var nextLang = (localStorage.getItem('kv_active_lang') === 'en') ? 'ar' : 'en';
      window.setKorvexaLanguage(nextLang);
    };

    var actionsBox = topbar.querySelector('.topbar-actions') || topbar.lastElementChild;
    if (actionsBox) {
      actionsBox.insertBefore(btn, actionsBox.firstChild);
    }
  }

  function initFullBilingualSystem() {
    var savedLang = localStorage.getItem('kv_active_lang') || 'ar';
    injectTopbarLanguageSwitcher();
    applyDOMTranslation(savedLang);

    // مراقبة أي شاشة أو قائمة تُفتح ديناميكياً لترجمتها تلقائياً إذا كانت اللغة الإنجليزية مفعلة
    var obs = new MutationObserver(function () {
      injectTopbarLanguageSwitcher();
      var activeLang = localStorage.getItem('kv_active_lang') || 'ar';
      if (activeLang === 'en') {
        applyDOMTranslation('en');
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  setTimeout(initFullBilingualSystem, 450);
})();
