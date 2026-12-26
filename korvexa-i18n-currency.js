/* korvexa-i18n-currency.js v7.0 — محرك التعريب والترجمة الشاملة الفورية (العربية RTL ⇄ الإنجليزية LTR) + إصلاح وضوح ألوان القائمة الجانبية */
(function () {
  'use strict';

  var AR_TO_EN_DICT = {
    // 1. الأقسام الرئيسية والقائمة الجانبية
    'لوحة التحكم': 'Dashboard',
    'الرئيسية': 'Home',
    'مركز الذكاء الاصطناعي': 'AI Hub',
    'المبيعات': 'Sales',
    'نقاط البيع': 'Point of Sale',
    'نقطة البيع': 'Point of Sale',
    'نقطة البيع POS': 'Point of Sale (POS)',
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
    'السيارات والحركة': 'Fleet & Vehicles',
    'السيارات والأسطول': 'Fleet & Vehicles',
    'المقاولات والإنشاءات': 'Contracting & Construction',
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

    // 2. أزرار الثيمات والشريط العلوي والسفلي
    'أخضر زمردي': 'Emerald Green',
    'أزرق ملكي': 'Royal Blue',
    'بنفسجي حديث': 'Modern Purple',
    'كحلي رسمي': 'Formal Navy',
    'أبيض مشرق': 'Bright White',
    'لديك سؤال؟': 'Have a question?',
    'مدير عام': 'General Manager',
    'المدير العام': 'General Manager',
    'سحابي': 'Cloud',
    'سحابي متصل': 'Cloud Synced',
    'محفوظ محلياً (سيُرفع عند عودة النت)': 'Saved Locally (Offline Sync Pending)',
    'وضع محلي (بانتظار مفتاح Supabase)': 'Local Mode (Awaiting Supabase Key)',
    'المساعدة': 'Help',
    'القائمة': 'Menu',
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

  var EN_TO_AR_DICT = {};
  Object.keys(AR_TO_EN_DICT).forEach(function (ar) {
    EN_TO_AR_DICT[AR_TO_EN_DICT[ar]] = ar;
  });

  function injectSidebarReadabilityFix() {
    if (document.getElementById('kvSidebarReadabilityCss')) return;
    var st = document.createElement('style');
    st.id = 'kvSidebarReadabilityCss';
    st.textContent =
      '.sidebar, aside, #sidebar { color: #F1F5F9 !important; }' +
      '.sidebar *, aside *, #sidebar * { color: #E2E8F0 !important; }' +
      '.sidebar .nav-item.active, .sidebar .nav-item.active *, aside .active * { color: #FFFFFF !important; font-weight: 800 !important; }';
    document.head.appendChild(st);
  }

  function translateSingleString(str, targetLang) {
    if (!str || typeof str !== 'string') return str;
    var trimmed = str.trim();
    if (!trimmed || trimmed.length > 95) return str;

    var dict = (targetLang === 'en') ? AR_TO_EN_DICT : EN_TO_AR_DICT;
    if (dict[trimmed]) {
      return str.replace(trimmed, dict[trimmed]);
    }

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
      if (parent.closest('[data-no-i18n]')) continue;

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
    injectSidebarReadabilityFix();
    var savedLang = localStorage.getItem('kv_active_lang') || 'ar';
    injectTopbarLanguageSwitcher();
    applyDOMTranslation(savedLang);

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
