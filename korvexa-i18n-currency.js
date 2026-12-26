/* korvexa-i18n-currency.js v8.0 — القاموس الإنجليزي الشامل 100% لجميع البطاقات والموديولات والقوائم الفرعية */
(function () {
  'use strict';

  var AR_TO_EN_DICT = {
    'لوحة التحكم': 'Dashboard',
    'الرئيسية': 'Home',
    'مركز الذكاء الاصطناعي': 'AI Hub',
    'المبيعات': 'Sales',
    'نقاط البيع': 'Point of Sale',
    'نقطة البيع': 'Point of Sale',
    'نقطة البيع POS': 'Point of Sale (POS)',
    'بدء البيع': 'Start Selling',
    'الفواتير': 'Invoices',
    'إدارة الفواتير': 'Invoices Management',
    'إنشاء فاتورة': 'Create Invoice',
    'فاتورة مبيعات جديدة': 'New Sales Invoice',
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
    'الخزائن والبنوك': 'Treasuries & Banks',
    'المصروفات': 'Expenses',
    'سندات القبض': 'Receipts',
    'إعدادات المالية': 'Finance Settings',
    'طرق الدفع وبوابات التحصيل': 'Payment Methods & Gateways',
    'طرق الدفع': 'Payment Methods',
    'التحويلات بين الخزائن والبنوك': 'Treasury & Bank Transfers',
    'الحسابات العامة': 'General Accounting',
    'دليل الحسابات': 'Chart of Accounts',
    'القيود اليومية': 'Journal Entries',
    'إضافة قيد': 'Add Journal Entry',
    'دفتر الأستاذ العام': 'General Ledger',
    'ميزان المراجعة': 'Trial Balance',
    'قائمة الدخل': 'Income Statement',
    'الميزانية العمومية': 'Balance Sheet',
    'والميزانية': '& Balance Sheet',
    'مراكز التكلفة': 'Cost Centers',
    'الأصول الثابتة والإهلاك': 'Fixed Assets & Depreciation',
    'دورة الشيكات': 'Checks Cycle',
    'مقاصة الشيكات': 'Checks Clearing',
    'التصنيع': 'Manufacturing',
    'قوائم المواد BOM': 'Bill of Materials (BOM)',
    'أوامر التصنيع': 'Production Orders',
    'السيارات والحركة': 'Fleet & Vehicles',
    'السيارات والأسطول': 'Fleet & Vehicles',
    'المقاولات والإنشاءات': 'Contracting & Construction',
    'المقاولات والمواقع': 'Contracting & Sites',
    'المدارس والتعليم': 'Schools & Education',
    'المستشفيات والعيادات': 'Hospitals & Clinics',
    'الموظفين': 'Employees',
    'الهيكل التنظيمي': 'Organizational Structure',
    'المرتبات': 'Payroll',
    'قسائم الرواتب': 'Payslips',
    'مسير الرواتب': 'Payruns',
    'سلف وعهد الموظفين': 'Employee Loans',
    'بنود الراتب': 'Salary Components',
    'قوالب الرواتب': 'Salary Structures',
    'إعدادات المرتبات': 'Payroll Settings',
    'الحضور والانصراف': 'Attendance',
    'الإجازات': 'Leaves',
    'التقارير الذكية': 'Smart Reports',
    'التقارير': 'Reports',
    'القوالب': 'Templates',
    'الإعدادات': 'Settings',
    'إدارة أدوار الموظفين': 'Employee Roles Management',
    'إدارة التطبيقات والوحدات': 'Apps & Plugins Manager',
    'معلومات الحساب والباقة': 'Account Info & Plan',
    'خطط الدفع والترقية': 'Pricing & Upgrade Plans',
    'معلومات الحساب': 'Account Information',
    'إعدادات الحساب': 'Account Settings',
    'العملات وأسعار الصرف': 'Currencies & Exchange Rates',
    'ألوان النظام': 'System Themes',
    'إدارة الاشتراكات': 'Subscriptions Management',
    'إدارة المنصة والمبرمج': 'Platform & Developer Admin',
    'الدعم الفني والفيديوهات': 'Support & Video Tutorials',
    'أهلاً بعودتك،': 'Welcome back,',
    'كل أرقام شركتك محدثة وجاهزة لاتخاذ قرارك القادم.': 'All your company figures are up to date and ready for your next decision.',
    'الذكاء التشغيلي، في أنقى صوره': 'Operational intelligence, in its purest form',
    'الحالة المحاسبية: تم مطابقة الحسابات وحركة الخزينة اليومية بنجاح بنسبة 100%.': 'Accounting Status: Accounts and daily treasury movements matched 100% successfully.',
    'مسار الدورة المحاسبية والتشغيلية السريع': 'Fast Accounting & Operational Workflow',
    'عرض سعر': 'Quotation',
    'فاتورة مبيعات': 'Sales Invoice',
    'تحصيل وسند قبض': 'Collection & Receipt',
    'الفواتير من': 'Invoices from',
    'إلى': 'to',
    'الربح والخسارة': 'Profit & Loss',
    'التفاصيل': 'Details',
    'البحث عن الفواتير...': 'Search invoices...',
    'البحث عن العملاء...': 'Search clients...',
    'وضع محلي': 'Local Mode',
    'التطبيقات': 'Apps',
    'المدير العام': 'General Manager',
    'أخضر زمردي': 'Emerald Green',
    'أزرق ملكي': 'Royal Blue',
    'بنفسجي حديث': 'Modern Purple',
    'كحلي رسمي': 'Formal Navy',
    'أبيض مشرق': 'Bright White',
    'لديك سؤال؟': 'Have a question?',
    'المساعدة': 'Help',
    'القائمة': 'Menu',
    'حفظ': 'Save',
    'إلغاء': 'Cancel',
    'بحث': 'Search',
    'تعديل': 'Edit',
    'حذف': 'Delete',
    'نشط': 'Active',
    'الكل': 'All'
  };

  var EN_TO_AR_DICT = {};
  Object.keys(AR_TO_EN_DICT).forEach(function (ar) {
    EN_TO_AR_DICT[AR_TO_EN_DICT[ar]] = ar;
  });

  function translateSingleString(str, targetLang) {
    if (!str || typeof str !== 'string') return str;
    var trimmed = str.trim();
    if (!trimmed || trimmed.length > 110) return str;

    var dict = (targetLang === 'en') ? AR_TO_EN_DICT : EN_TO_AR_DICT;
    if (dict[trimmed]) return str.replace(trimmed, dict[trimmed]);

    var result = str;
    var keys = Object.keys(dict).sort(function (a, b) { return b.length - a.length; });
    keys.forEach(function (k) {
      if (k.length >= 3 && result.indexOf(k) !== -1) {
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

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent) continue;
      var tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE') continue;

      var val = node.nodeValue;
      if (val && val.trim()) {
        var translated = translateSingleString(val, targetLang);
        if (translated !== val) node.nodeValue = translated;
      }
    }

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
    btn.onclick = function (e) {
      e.stopPropagation();
      var nextLang = (localStorage.getItem('kv_active_lang') === 'en') ? 'ar' : 'en';
      window.setKorvexaLanguage(nextLang);
    };

    var actionsBox = topbar.querySelector('.topbar-actions') || topbar.lastElementChild;
    if (actionsBox) actionsBox.insertBefore(btn, actionsBox.firstChild);
  }

  function initFullBilingualSystem() {
    var savedLang = localStorage.getItem('kv_active_lang') || 'ar';
    injectTopbarLanguageSwitcher();
    applyDOMTranslation(savedLang);

    var obs = new MutationObserver(function () {
      injectTopbarLanguageSwitcher();
      if (localStorage.getItem('kv_active_lang') === 'en') {
        applyDOMTranslation('en');
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  setTimeout(initFullBilingualSystem, 450);
})();
