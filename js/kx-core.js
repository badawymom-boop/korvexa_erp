/* Korvexa Cloud ERP v22.0 — Core Engine, 27 Arab & Global Currencies & Unified Support PIN */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  KX.pages = KX.pages || {};
  KX.VERSION = '22.0.0';
  KX.DB_NAME = 'korvexa_erp_v10';
  KX.DB_VERSION = 3;
  KX.SESSION_KEY = 'kx_session_v10';
  KX.PLATFORM_DB = 'korvexa_platform_v10';

  /* All 22 Arab League Currencies + Major Global Currencies */
  KX.CURRENCIES = [
    { code: 'EGP', symbol: 'ج.م', nameAr: 'الجنيه المصري', nameEn: 'Egyptian Pound' },
    { code: 'SAR', symbol: 'ر.س', nameAr: 'الريال السعودي', nameEn: 'Saudi Riyal' },
    { code: 'AED', symbol: 'د.إ', nameAr: 'الدرهم الإماراتي', nameEn: 'UAE Dirham' },
    { code: 'KWD', symbol: 'د.ك', nameAr: 'الدينار الكويتي', nameEn: 'Kuwaiti Dinar' },
    { code: 'QAR', symbol: 'ر.ق', nameAr: 'الريال القطري', nameEn: 'Qatari Riyal' },
    { code: 'BHD', symbol: 'د.ب', nameAr: 'الدينار البحريني', nameEn: 'Bahraini Dinar' },
    { code: 'OMR', symbol: 'ر.ع', nameAr: 'الريال العماني', nameEn: 'Omani Rial' },
    { code: 'JOD', symbol: 'د.أ', nameAr: 'الدينار الأردني', nameEn: 'Jordanian Dinar' },
    { code: 'IQD', symbol: 'د.ع', nameAr: 'الدينار العراقي', nameEn: 'Iraqi Dinar' },
    { code: 'LBP', symbol: 'ل.ل', nameAr: 'الليرة اللبنانية', nameEn: 'Lebanese Pound' },
    { code: 'SYP', symbol: 'ل.س', nameAr: 'الليرة السورية', nameEn: 'Syrian Pound' },
    { code: 'YER', symbol: 'ر.ي', nameAr: 'الريال اليمني', nameEn: 'Yemeni Rial' },
    { code: 'LYD', symbol: 'د.ل', nameAr: 'الدينار الليبي', nameEn: 'Libyan Dinar' },
    { code: 'TND', symbol: 'د.ت', nameAr: 'الدينار التونسي', nameEn: 'Tunisian Dinar' },
    { code: 'DZD', symbol: 'د.ج', nameAr: 'الدينار الجزائري', nameEn: 'Algerian Dinar' },
    { code: 'MAD', symbol: 'د.م', nameAr: 'الدرهم المغربي', nameEn: 'Moroccan Dirham' },
    { code: 'MRU', symbol: 'أ.م', nameAr: 'الأوقية الموريتانية', nameEn: 'Mauritanian Ouguiya' },
    { code: 'SDG', symbol: 'ج.س', nameAr: 'الجنيه السوداني', nameEn: 'Sudanese Pound' },
    { code: 'SOS', symbol: 'ش.ص', nameAr: 'الشلن الصومالي', nameEn: 'Somali Shilling' },
    { code: 'DJF', symbol: 'ف.ج', nameAr: 'الفرنك الجيبوتي', nameEn: 'Djiboutian Franc' },
    { code: 'KMF', symbol: 'ف.ق', nameAr: 'الفرنك القمري', nameEn: 'Comorian Franc' },
    { code: 'PS', symbol: 'ش.ف', nameAr: 'عملة فلسطين (دينار/شيكل)', nameEn: 'Palestine Currency' },
    { code: 'USD', symbol: '$', nameAr: 'الدولار الأمريكي', nameEn: 'US Dollar' },
    { code: 'EUR', symbol: '€', nameAr: 'اليورو الأوروبي', nameEn: 'Euro' },
    { code: 'GBP', symbol: '£', nameAr: 'الجنيه الإسترليني', nameEn: 'British Pound' },
    { code: 'TRY', symbol: '₺', nameAr: 'الليرة التركية', nameEn: 'Turkish Lira' },
    { code: 'CNY', symbol: '¥', nameAr: 'اليوان الصيني', nameEn: 'Chinese Yuan' }
  ];

  /* Single Source of Truth for Dynamic 10-Minute Rotating Support PIN */
  KX.getSupportPinData = function (accountNo) {
    const cleanAcc = String(accountNo || 'KX-1001').replace(/[^A-Z0-9-]/gi, '').toUpperCase();
    const slot = Math.floor(Date.now() / 600000);
    const seed = cleanAcc + '|KORVEXA_SUPPORT_V22|' + slot;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const code = String(1000 + (Math.abs(h) % 9000));
    const remMs = 600000 - (Date.now() % 600000);
    const mm = String(Math.floor(remMs / 60000)).padStart(2, '0');
    const ss = String(Math.floor((remMs % 60000) / 1000)).padStart(2, '0');
    return {
      accountNo: cleanAcc,
      pin: code,
      remainingText: '(' + mm + ':' + ss + ')',
      remainingSeconds: Math.floor(remMs / 1000)
    };
  };

  /* SaaS modules */
  KX.MODULES = ['sales', 'purchases', 'inventory', 'accounting', 'treasury', 'hr', 'fleet', 'marketing', 'site', 'tax', 'ai'];
  KX.MODULE_NAMES = {
    sales: 'المبيعات ونقاط البيع', purchases: 'المشتريات', inventory: 'المخازن',
    accounting: 'المحاسبة والقوائم المالية', treasury: 'الخزينة والبنوك (غير محدود)', hr: 'الموارد البشرية والمرتبات',
    fleet: 'الأسطول والمركبات', marketing: 'التسويق الإلكتروني', site: 'الموقع الإلكتروني',
    tax: 'الضرائب والفوترة الإلكترونية', ai: 'الذكاء الاصطناعي'
  };
  KX.ROUTE_MODULE = {
    new_invoice: 'sales', invoices: 'sales', pos: 'sales', new_sales_order: 'sales', new_quote: 'sales', sales_returns: 'sales',
    customers: 'sales', customer_statement: 'sales', new_customer: 'sales', suppliers: 'purchases', supplier_statement: 'purchases', new_supplier: 'purchases',
    new_purchase: 'purchases', purchases: 'purchases', purchase_returns: 'purchases',
    products: 'inventory', stock_levels: 'inventory', warehouses: 'inventory', stock_card: 'inventory', stock_transfers: 'inventory', stock_adjustments: 'inventory',
    treasuries: 'treasury', vouchers: 'treasury', checks: 'treasury', expenses: 'treasury', treasury_transfers: 'treasury',
    coa: 'accounting', journal: 'accounting', new_journal: 'accounting', trial_balance: 'accounting', income_statement: 'accounting', balance_sheet: 'accounting', assets: 'accounting',
    employees: 'hr', attendance: 'hr', leaves: 'hr', payroll: 'hr', bfp_devices: 'hr', bfp_punch: 'hr', bfp_sheet: 'hr',
    fleet_dash: 'fleet', fleet_vehicles: 'fleet', fleet_drivers: 'fleet', fleet_trips: 'fleet', fleet_costs: 'fleet',
    mkt_dash: 'marketing', mkt_campaigns: 'marketing', mkt_promo: 'marketing', mkt_loyalty: 'marketing', site_builder: 'site',
    tax_center: 'tax', ai_assistant: 'ai',
    stock_vouchers: 'inventory', stock_voucher_detail: 'inventory'
  };

  KX.planAllows = function (route) {
    const mod = KX.ROUTE_MODULE[route];
    if (!mod) return true;
    if (!KX.tenant || !KX.tenant.limits) return true;
    if (KX.tenant.limits.trial) return true;
    const mods = KX.tenant.limits.modules || KX.MODULES;
    return mods.includes(mod);
  };

  KX.canFull = function (route) {
    if (localStorage.getItem('kx_support_session')) return true;
    if (!KX.can(route)) return false;
    if (!KX.planAllows(route)) return false;
    return true;
  };

  KX.ROLES = {
    owner: 'مالك المنشأة',
    admin: 'مدير النظام',
    accountant: 'محاسب',
    cashier: 'كاشير / نقاط بيع',
    storekeeper: 'أمين مخزن',
    hr: 'موارد بشرية',
    viewer: 'مستعرض فقط'
  };

  KX.PERM = {
    dashboard: '*',
    fleet_dash: 'fleet', fleet_vehicles: 'fleet', fleet_drivers: 'fleet', fleet_trips: 'fleet', fleet_costs: 'fleet',
    mkt_dash: 'marketing', mkt_campaigns: 'marketing', mkt_promo: 'marketing', mkt_loyalty: 'marketing',
    site_builder: 'marketing',
    tax_center: 'tax', ai_assistant: 'ai',
    bfp_devices: 'hr', bfp_punch: 'hr', bfp_sheet: 'hr',
    stock_vouchers: 'inventory', stock_voucher_detail: 'inventory',
    invoices: 'sales', new_invoice: 'sales', sales_orders: 'sales', new_sales_order: 'sales',
    quotes: 'sales', new_quote: 'sales', sales_returns: 'sales', new_sales_return: 'sales',
    pos: 'sales',
    customers: 'partners', customer_statement: 'partners', new_customer: 'partners',
    suppliers: 'partners', supplier_statement: 'partners', new_supplier: 'partners',
    purchases: 'purchases', new_purchase: 'purchases', purchase_returns: 'purchases', new_purchase_return: 'purchases',
    products: 'inventory', stock_levels: 'inventory', warehouses: 'inventory',
    stock_card: 'inventory', stock_transfers: 'inventory', stock_adjustments: 'inventory',
    treasuries: 'treasury', expenses: 'treasury', vouchers: 'treasury', checks: 'treasury', treasury_transfers: 'treasury',
    coa: 'accounting', journal: 'accounting', new_journal: 'accounting',
    trial_balance: 'accounting', income_statement: 'accounting', balance_sheet: 'accounting',
    assets: 'accounting',
    employees: 'hr', attendance: 'hr', leaves: 'hr', payroll: 'hr',
    reports: 'reports',
    settings: 'settings'
  };

  KX.ROLE_PERMS = {
    owner: '*',
    admin: '*',
    accountant: ['dashboard', 'sales', 'partners', 'purchases', 'inventory', 'treasury', 'accounting', 'reports', 'settings', 'tax', 'ai'],
    cashier: ['dashboard', 'sales', 'partners', 'reports'],
    storekeeper: ['dashboard', 'inventory', 'purchases', 'reports'],
    hr: ['dashboard', 'hr', 'reports', 'ai'],
    viewer: ['dashboard', 'reports']
  };

  KX.can = function (route) {
    if (localStorage.getItem('kx_support_session')) return true;
    const role = (KX.session && KX.session.role) || 'viewer';
    if (role === 'admin' || role === 'owner') return true;
    const perms = KX.ROLE_PERMS[role] || [];
    if (perms.includes('*')) return true;
    const need = KX.PERM[route] || '*';
    return need === '*' ? true : perms.includes(need);
  };

  KX.uid = function (prefix) {
    const rnd = Math.random().toString(36).slice(2, 8);
    return (prefix || 'id') + '_' + Date.now().toString(36) + rnd;
  };

  KX.today = function () { return new Date().toISOString().slice(0, 10); };
  KX.now = function () { return new Date().toISOString(); };
  KX.monthOf = function (iso) { return String(iso || '').slice(0, 7); };

  KX.round2 = function (n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; };

  let _currency = 'EGP';
  KX.setCurrency = function (c) { _currency = c || 'EGP'; };
  KX.currency = function () { return _currency; };

  KX.fmt = function (n) {
    const v = Number(n) || 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  KX.money = function (n) { return KX.fmt(n) + ' ' + _currency; };
  KX.num = function (n) { return (Number(n) || 0).toLocaleString('en-US'); };

  KX.dateAr = function (iso) {
    if (!iso) return '-';
    const d = new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d)) return String(iso);
    return d.toLocaleDateString('ar-EG', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  KX.dateTimeAr = function (iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    return d.toLocaleDateString('ar-EG', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' - ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  };

  KX.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  KX.debounce = function (fn, ms) {
    let t = null;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 300);
    };
  };

  KX.sum = function (arr, fn) {
    let t = 0;
    for (const x of arr) t += Number(fn ? fn(x) : x) || 0;
    return KX.round2(t);
  };
  KX.groupBy = function (arr, fn) {
    const m = {};
    for (const x of arr) {
      const k = fn(x);
      (m[k] = m[k] || []).push(x);
    }
    return m;
  };

  KX.calcDoc = function (lines, taxRate, applyTax) {
    let subtotal = 0, discount = 0;
    for (const l of lines) {
      const gross = Number(l.qty) * Number(l.price);
      const disc = gross * (Number(l.disc) || 0) / 100;
      subtotal += gross;
      discount += disc;
    }
    const net = subtotal - discount;
    const tax = applyTax ? net * (Number(taxRate) || 0) / 100 : 0;
    return { subtotal: KX.round2(subtotal), discount: KX.round2(discount), net: KX.round2(net), tax: KX.round2(tax), total: KX.round2(net + tax) };
  };

  window.addEventListener('error', function (e) {
    if (window.KX && KX.UI && KX.UI.toast) {
      KX.UI.toast('حدث خطأ غير متوقع: ' + (e.message || ''), 'error');
    }
    console.error('[KX]', e.error || e.message);
  });
  window.addEventListener('unhandledrejection', function (e) {
    console.error('[KX promise]', e.reason);
  });
})();
