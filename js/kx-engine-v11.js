/* ============================================================================
   Korvexa Cloud ERP v11.5 — Full 14-Module Contextual Policy Engine,
   Dynamic Taxonomies/Departments Manager & Accounting Mapping
   Full Replacement (Part 1 of 2):
   - Independent Settings Drawer (⚙️ إعدادات القسم) Across ALL 14 Modules
   - 4-Tier Policy Engine (Platform -> Tenant -> Branch Override -> Role Override)
   - Dual-Currency SaaS Plan Engine & Offline Queue
   ============================================================================ */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  const UI = KX.UI;
  const PAGES = (KX.pages = KX.pages || {});

  /* ============================================================
     1. DUAL-CURRENCY SAAS PLAN ENGINE & OFFLINE-FIRST QUEUE
     ============================================================ */
  const DEFAULT_PLANS_V11 = [
    {
      id: 'trial', nameAr: 'تجربة مجانية (14 أيام)', nameEn: 'Free Trial (14 Days)', days: 14,
      priceEGP: 0, priceUSD: 0, extraUserEGP: 0, extraUserUSD: 0,
      branches: 1, warehouses: 1, users: 1, supportSessions: 1, trainingSessions: 1,
      modules: ['sales', 'purchases', 'inventory', 'accounting', 'treasury', 'hr', 'fleet', 'marketing', 'site', 'tax', 'ai'],
      trial: true
    },
    {
      id: 'basic', nameAr: 'الباقة الأساسية', nameEn: 'Basic Plan', days: 30,
      priceEGP: 299, priceUSD: 15, extraUserEGP: 75, extraUserUSD: 4,
      branches: 1, warehouses: 5, users: 1, supportSessions: 2, trainingSessions: 1,
      modules: ['sales', 'purchases', 'inventory', 'accounting', 'treasury']
    },
    {
      id: 'pro', nameAr: 'الباقة الاحترافية', nameEn: 'Professional Plan', days: 30,
      priceEGP: 599, priceUSD: 29, extraUserEGP: 70, extraUserUSD: 3.5,
      branches: 3, warehouses: 10, users: 1, supportSessions: 5, trainingSessions: 3,
      modules: ['sales', 'purchases', 'inventory', 'accounting', 'treasury', 'hr', 'fleet', 'marketing']
    },
    {
      id: 'enterprise', nameAr: 'باقة المؤسسات', nameEn: 'Enterprise Plan', days: 30,
      priceEGP: 1299, priceUSD: 59, extraUserEGP: 60, extraUserUSD: 3,
      branches: 999, warehouses: 999, users: 1, supportSessions: 10, trainingSessions: 999,
      modules: ['sales', 'purchases', 'inventory', 'accounting', 'treasury', 'hr', 'fleet', 'marketing', 'site', 'tax', 'ai']
    }
  ];

  const PlansEngine = (KX.Plans = {
    getCatalog: function () {
      try {
        const custom = JSON.parse(localStorage.getItem('kx_v11_plans_catalog') || 'null');
        if (Array.isArray(custom) && custom.length) return custom;
      } catch (e) {}
      return DEFAULT_PLANS_V11;
    },
    saveCatalog: function (plans) { localStorage.setItem('kx_v11_plans_catalog', JSON.stringify(plans)); },
    isLocalEgypt: function () { return ((KX.currency && KX.currency()) || 'EGP') === 'EGP'; },
    formatPlanPrice: function (plan) {
      if (plan.trial || (plan.priceEGP === 0 && plan.priceUSD === 0)) return 'مجاناً';
      return PlansEngine.isLocalEgypt() ? KX.fmt(plan.priceEGP) + ' ج.م / شهرياً' : '$' + KX.fmt(plan.priceUSD) + ' USD / mo';
    },
    getSubscriptionMetrics: function (tenant) {
      const t = tenant || (KX.Cloud && KX.Cloud.getSession() && KX.Cloud.getSession().tenant) || {};
      const planId = String(t.plan || 'trial').toLowerCase();
      const planObj = PlansEngine.getCatalog().find(function (p) { return p.id === planId; }) || DEFAULT_PLANS_V11[0];
      const startIso = t.created_at || t.plan_started_at || KX.today();
      const totalDays = Number(t.plan_days) || planObj.days || 30;
      const endIso = t.plan_expires_at || new Date(new Date(startIso).getTime() + totalDays * 86400000).toISOString();
      const nowMs = Date.now();
      const startMs = new Date(startIso).getTime() || nowMs;
      const endMs = new Date(endIso).getTime() || (nowMs + totalDays * 86400000);
      const elapsedDays = Math.max(0, Math.floor((nowMs - startMs) / 86400000));
      const remainingDays = Math.max(0, Math.ceil((endMs - nowMs) / 86400000));
      return {
        plan: planObj, startDate: startIso.slice(0, 10), endDate: endIso.slice(0, 10),
        totalDays: totalDays, elapsedDays: elapsedDays, remainingDays: remainingDays,
        expired: remainingDays === 0,
        maxBranches: Number(t.max_branches) || planObj.branches,
        maxWarehouses: Number(t.max_warehouses) || planObj.warehouses,
        maxUsers: Number(t.max_users) || (1 + (Number(t.extra_users) || 0))
      };
    },
    checkQuota: async function (resourceType) {
      const m = PlansEngine.getSubscriptionMetrics();
      if (m.expired) return { allowed: false, reason: 'انتهت مدة اشتراكك الحالية. يرجى تجديد الباقة لإضافة سجلات جديدة.' };
      if (resourceType === 'warehouse') {
        const activeWh = (await KX.DB.all('warehouses')).filter(function (w) { return w.active !== false; });
        if (activeWh.length >= m.maxWarehouses) return { allowed: false, reason: 'وصلت للحد الأقصى للمخازن النشطة (' + activeWh.length + ' / ' + m.maxWarehouses + ').' };
      }
      if (resourceType === 'branch') {
        const activeBr = (await KX.DB.all('branches')).filter(function (b) { return b.active !== false; });
        if (activeBr.length >= m.maxBranches) return { allowed: false, reason: 'وصلت للحد الأقصى للفروع النشطة (' + activeBr.length + ' / ' + m.maxBranches + ').' };
      }
      if (resourceType === 'user') {
        const users = (await KX.DB.all('users')).filter(function (u) { return u.active !== false; });
        if (users.length >= m.maxUsers) return { allowed: false, reason: 'استهلكت مقاعد المستخدمين (' + users.length + ' / ' + m.maxUsers + '). يمكنك شراء مقعد إضافي.' };
      }
      return { allowed: true };
    }
  });

  const OfflineQueue = (KX.OfflineQueue = {
    KEY: 'kx_offline_sync_queue_v11',
    enqueue: function (action, payload) {
      const q = OfflineQueue.all();
      q.push({ id: KX.uid('oq'), action: action, payload: payload, ts: KX.now(), synced: false });
      localStorage.setItem(OfflineQueue.KEY, JSON.stringify(q));
    },
    all: function () {
      try { return JSON.parse(localStorage.getItem(OfflineQueue.KEY) || '[]'); } catch (e) { return []; }
    },
    flush: async function () {
      const pending = OfflineQueue.all().filter(function (x) { return !x.synced; });
      if (!pending.length || !navigator.onLine) return 0;
      if (KX.Cloud && KX.Cloud.getSession() && KX.Cloud.flushQueue) {
        await KX.Cloud.flushQueue();
        localStorage.setItem(OfflineQueue.KEY, '[]');
        return pending.length;
      }
      return 0;
    }
  });

  /* ============================================================
     2. FULL 14-MODULE CONTEXTUAL POLICY ENGINE (Slide-Over Drawer)
     ============================================================ */
  const POLICY_SCHEMAS = {
    sales: {
      title: 'إعدادات وسياسات المبيعات ونقاط البيع',
      fields: [
        { key: 'maxDiscountPct', label: 'أقصى نسبة خصم مسموحة (%)', type: 'number', def: 15, min: 0, max: 100 },
        { key: 'allowEditPostedInvoice', label: 'السماح بتعديل الفواتير المعتمدة (مع تسجيل الأثر في التدقيق)', type: 'checkbox', def: true },
        { key: 'autoPostSales', label: 'ترحيل القيود والمخزون تلقائياً عند الاعتماد', type: 'checkbox', def: true },
        { key: 'defaultPrintTemplate', label: 'قالب الطباعة الافتراضي للفواتير', type: 'select', def: 'a4', options: [
          { value: 'a4', label: 'A4 رسمي بالشعار والختم' },
          { value: 'a5', label: 'A5 نصف ورقة' },
          { value: 'thermal80', label: 'حراري 80 مم (POS)' },
          { value: 'thermal58', label: 'حراري 58 مم (محمول)' },
          { value: 'dotmatrix', label: 'نقطي مسطرجة (بورق متصل)' }
        ] },
        { key: 'allowPriceEdit', label: 'السماح بتعديل سعر البيع داخل الفاتورة', type: 'checkbox', def: true }
      ]
    },
    purchases: {
      title: 'إعدادات وسياسات المشتريات والموردين',
      fields: [
        { key: 'allowEditPostedPurchase', label: 'السماح بتعديل فواتير الشراء المعتمدة', type: 'checkbox', def: true },
        { key: 'autoUpdateCostWAC', label: 'تحديث متوسط تكلفة الصنف (WAC) تلقائياً عند الشراء', type: 'checkbox', def: true },
        { key: 'requirePurchaseApproval', label: 'تفعيل مراجعة واعتماد فواتير الشراء الكبيرة', type: 'checkbox', def: false }
      ]
    },
    partners: {
      title: 'إعدادات وسياسات العملاء والموردين',
      fields: [
        { key: 'enforceCreditLimit', label: 'منع البيع الآجل عند تجاوز الحد الائتماني للعميل', type: 'checkbox', def: false },
        { key: 'autoGeneratePartnerCode', label: 'توليد كود تلقائي متسلسل للعميل والمورد', type: 'checkbox', def: true },
        { key: 'defaultPaymentTermsDays', label: 'فترة السداد الآجل الافتراضية (بالأيام)', type: 'number', def: 30, min: 0 }
      ]
    },
    inventory: {
      title: 'إعدادات وسياسات المخازن والأصناف',
      fields: [
        { key: 'costingMethod', label: 'طريقة تسعير المخزون', type: 'select', def: 'wac', options: [
          { value: 'wac', label: 'المتوسط المرجح (WAC)' },
          { value: 'fifo', label: 'الوارد أولاً صادر أولاً (FIFO)' }
        ] },
        { key: 'allowNegativeStock', label: 'السماح بالبيع مع رصيد مخزني سالب', type: 'checkbox', def: false },
        { key: 'defaultMinQty', label: 'حد التنبيه الافتراضي لنواقص الأصناف', type: 'number', def: 5, min: 0 }
      ]
    },
    treasury: {
      title: 'إعدادات وسياسات الخزينة والبنوك والشيكات',
      fields: [
        { key: 'allowNegativeTreasury', label: 'السماح بالصرف من خزينة رصيدها غير كافٍ', type: 'checkbox', def: false },
        { key: 'allowEditVoucher', label: 'السماح بتعديل سندات القبض والصرف والمصروفات', type: 'checkbox', def: true },
        { key: 'checkAlertDays', label: 'التنبيه قبل موعد استحقاق الشيك بـ (أيام)', type: 'number', def: 3, min: 0 }
      ]
    },
    accounting: {
      title: 'إعدادات وسياسات المحاسبة وإغلاق الفترات',
      fields: [
        { key: 'periodLockDate', label: 'تاريخ إغلاق الفترة المحاسبية (يمنع الإضافة/التعديل قبله)', type: 'date', def: '' },
        { key: 'allowEditJournal', label: 'السماح بتعديل القيود اليدوية ضمن الفترة المفتوحة', type: 'checkbox', def: true },
        { key: 'strictBalancedEntries', label: 'منع ترحيل أي قيد غير متوازن', type: 'checkbox', def: true }
      ]
    },
    hr: {
      title: 'إعدادات وسياسات الموارد البشرية والرواتب',
      fields: [
        { key: 'weekStartDay', label: 'بداية أسبوع العمل', type: 'select', def: 'sun', options: [
          { value: 'sat', label: 'السبت' },
          { value: 'sun', label: 'الأحد' },
          { value: 'mon', label: 'الإثنين' }
        ] },
        { key: 'gpsRadiusMeters', label: 'نطاق الحضور الجغرافي المسموح حول الفرع (بالمتر)', type: 'number', def: 150, min: 10 },
        { key: 'socialInsurancePct', label: 'نسبة التأمينات الاجتماعية للموظف (%)', type: 'number', def: 11, min: 0, max: 50 },
        { key: 'enforceDeviceLock', label: 'ربط الحضور ببصمة جهاز الموظف لمنع التلاعب', type: 'checkbox', def: true }
      ]
    },
    fleet: {
      title: 'إعدادات وسياسات الأسطول والمركبات',
      fields: [
        { key: 'maintenanceAlertKm', label: 'التنبيه بالصيانة الدورية كل (كم)', type: 'number', def: 5000, min: 500 },
        { key: 'autoPostFuelExpense', label: 'ترحيل تكاليف الوقود والصيانة تلقائياً للمصروفات', type: 'checkbox', def: true }
      ]
    },
    marketing: {
      title: 'إعدادات وسياسات التسويق ونقاط الولاء',
      fields: [
        { key: 'loyaltyPointsPerCurrency', label: 'عدد نقاط الولاء المكتسبة لكل 100 وحدة عملة', type: 'number', def: 10, min: 0 },
        { key: 'pointRedeemValue', label: 'قيمة استبدال النقطة الواحدة بالعملة', type: 'number', def: 0.5, min: 0, step: 0.1 }
      ]
    },
    tax_ai: {
      title: 'إعدادات الضرائب والفوترة الإلكترونية والذكاء الاصطناعي',
      fields: [
        { key: 'autoQrOnInvoices', label: 'توليد رمز QR الضريبي تلقائياً في كل فاتورة', type: 'checkbox', def: true },
        { key: 'aiPrivacyStrict', label: 'حماية البيانات: تشغيل المساعد محلياً دون إرسال سجلات خام', type: 'checkbox', def: true }
      ]
    }
  };

  const ROUTE_TO_POLICY_KEY = {
    invoices: 'sales', new_invoice: 'sales', pos: 'sales', new_sales_order: 'sales', new_quote: 'sales', sales_returns: 'sales', doc_detail: 'sales',
    purchases: 'purchases', new_purchase: 'purchases', purchase_returns: 'purchases',
    customers: 'partners', suppliers: 'partners', customer_statement: 'partners', supplier_statement: 'partners', partner_detail: 'partners',
    products: 'inventory', stock_levels: 'inventory', warehouses: 'inventory', stock_card: 'inventory', stock_transfers: 'inventory', stock_adjustments: 'inventory', stock_vouchers: 'inventory', product_detail: 'inventory',
    treasuries: 'treasury', payment_methods: 'treasury', vouchers: 'treasury', checks: 'treasury', expenses: 'treasury', treasury_transfers: 'treasury', treasury_detail: 'treasury',
    coa: 'accounting', acc_mapping: 'accounting', journal: 'accounting', new_journal: 'accounting', trial_balance: 'accounting', income_statement: 'accounting', balance_sheet: 'accounting', assets: 'accounting',
    employees: 'hr', hr_org_gps: 'hr', attendance: 'hr', leaves: 'hr', payroll: 'hr', bfp_devices: 'hr', bfp_punch: 'hr', bfp_sheet: 'hr',
    fleet_dash: 'fleet', fleet_vehicles: 'fleet', fleet_drivers: 'fleet', fleet_trips: 'fleet', fleet_costs: 'fleet',
    mkt_dash: 'marketing', mkt_campaigns: 'marketing', mkt_promo: 'marketing', mkt_loyalty: 'marketing', site_builder: 'marketing',
    tax_center: 'tax_ai', ai_assistant: 'tax_ai', custom_reports: 'tax_ai'
  };

  const SettingsEngine = (KX.SettingsEngine = {
    schemas: POLICY_SCHEMAS,

    resolvePolicy: async function (modKey) {
      const s = await KX.DB.getSettings();
      const branchId = KX.currentBranch || 'br_main';
      const role = (KX.session && KX.session.role) || 'owner';
      const tenantMod = (s.moduleSettings && s.moduleSettings[modKey]) || {};
      const branchMod = (s.branchPolicies && s.branchPolicies[branchId] && s.branchPolicies[branchId][modKey]) || {};
      const roleMod = (s.rolePolicies && s.rolePolicies[role] && s.rolePolicies[role][modKey]) || {};
      const schema = POLICY_SCHEMAS[modKey];
      const values = {}, sources = {};
      if (schema) {
        schema.fields.forEach(function (f) {
          if (roleMod[f.key] !== undefined) { values[f.key] = roleMod[f.key]; sources[f.key] = 'role'; }
          else if (branchMod[f.key] !== undefined) { values[f.key] = branchMod[f.key]; sources[f.key] = 'branch'; }
          else if (tenantMod[f.key] !== undefined) { values[f.key] = tenantMod[f.key]; sources[f.key] = 'tenant'; }
          else { values[f.key] = f.def; sources[f.key] = 'default'; }
        });
      }
      return { values: values, sources: sources };
    },

    getModuleSettings: async function (modKey) {
      return (await SettingsEngine.resolvePolicy(modKey)).values;
    },

    saveScopedPolicy: async function (modKey, scope, values) {
      const s = await KX.DB.getSettings();
      const branchId = KX.currentBranch || 'br_main';
      if (scope === 'branch') {
        const bp = Object.assign({}, s.branchPolicies || {});
        bp[branchId] = Object.assign({}, bp[branchId] || {});
        bp[branchId][modKey] = Object.assign({}, bp[branchId][modKey] || {}, values);
        await KX.DB.saveSettings({ branchPolicies: bp });
      } else {
        const allMod = Object.assign({}, s.moduleSettings || {});
        allMod[modKey] = Object.assign({}, allMod[modKey] || {}, values);
        await KX.DB.saveSettings({ moduleSettings: allMod });
      }
      await KX.DB.audit('policy_update', 'تحديث سياسات (' + modKey + ') بنطاق: ' + scope);
    },

    resetPolicy: async function (modKey, scope) {
      const s = await KX.DB.getSettings();
      const branchId = KX.currentBranch || 'br_main';
      if (scope === 'branch') {
        const bp = Object.assign({}, s.branchPolicies || {});
        if (bp[branchId]) delete bp[branchId][modKey];
        await KX.DB.saveSettings({ branchPolicies: bp });
      } else {
        const allMod = Object.assign({}, s.moduleSettings || {});
        delete allMod[modKey];
        await KX.DB.saveSettings({ moduleSettings: allMod });
      }
    },

    isDateLocked: async function (isoDate) {
      if (!isoDate) return false;
      const accCfg = await SettingsEngine.getModuleSettings('accounting');
      if (!accCfg.periodLockDate) return false;
      return String(isoDate).slice(0, 10) <= String(accCfg.periodLockDate).slice(0, 10);
    },

    openSlideOverDrawer: async function (modKey) {
      const schema = POLICY_SCHEMAS[modKey];
      if (!schema) return UI.toast('لا توجد سياسات مخصصة لهذا القسم', 'info');
      const old = document.getElementById('kxSlideOverOverlay');
      if (old) old.remove();

      let activeScope = 'tenant';
      const resolved = await SettingsEngine.resolvePolicy(modKey);

      const overlay = UI.el(
        '<div id="kxSlideOverOverlay" style="position:fixed;inset:0;background:rgba(15,23,42,.48);backdrop-filter:blur(2px);z-index:8500;display:flex;justify-content:flex-end;">' +
          '<div style="width:450px;max-width:95vw;height:100vh;background:var(--card,#ffffff);color:var(--text,#0f172a);box-shadow:-12px 0 40px rgba(0,0,0,.22);display:flex;flex-direction:column;overflow:hidden;">' +
            '<div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;background:var(--primary-50);">' +
              '<div><b style="font-size:1.05rem;">⚙️ ' + KX.esc(schema.title) + '</b><div class="form-hint">إعدادات مستقلة لهذا الموديول فقط</div></div>' +
              '<button type="button" id="soClose" class="btn btn-outline btn-sm">✕</button>' +
            '</div>' +
            '<div style="padding:12px 20px;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" class="btn btn-primary btn-sm" id="soScopeTenant" style="flex:1;">🏢 على مستوى المنشأة</button>' +
                '<button type="button" class="btn btn-outline btn-sm" id="soScopeBranch" style="flex:1;">📍 تخصيص الفرع الحالي</button>' +
              '</div>' +
              '<input type="search" class="form-control" id="soSearch" placeholder="🔍 ابحث داخل إعدادات القسم…">' +
            '</div>' +
            '<div id="soBody" style="flex:1;overflow-y:auto;padding:16px 20px;"></div>' +
            '<div style="padding:14px 20px;border-top:1px solid var(--border);display:flex;gap:8px;background:var(--card);">' +
              '<button type="button" class="btn btn-green" id="soSave" style="flex:1;">💾 حفظ وتطبيق الإعدادات</button>' +
              '<button type="button" class="btn btn-outline" id="soReset" title="استعادة الافتراضي">↺ استعادة</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
      document.body.appendChild(overlay);

      const srcBadges = {
        default: '<span class="badge gray" style="font-size:.68rem;">افتراضي</span>',
        tenant: '<span class="badge blue" style="font-size:.68rem;">سياسة المنشأة</span>',
        branch: '<span class="badge amber" style="font-size:.68rem;">مخصص للفرع</span>',
        role: '<span class="badge violet" style="font-size:.68rem;">صلاحية الدور</span>'
      };

      function renderFields(q) {
        const body = document.getElementById('soBody');
        const list = schema.fields.filter(function (f) { return !q || f.label.toLowerCase().includes(q.toLowerCase()); });
        body.innerHTML = list.map(function (f) {
          const val = resolved.values[f.key];
          const badge = srcBadges[resolved.sources[f.key] || 'default'];
          if (f.type === 'checkbox') {
            return '<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' + badge + '</div>' +
              '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;font-size:.88rem;">' +
                '<input type="checkbox" data-so-key="' + f.key + '"' + (val ? ' checked' : '') + ' style="width:18px;height:18px;">' +
                '<span>' + KX.esc(f.label) + '</span>' +
              '</label>' +
            '</div>';
          }
          if (f.type === 'select') {
            return '<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><label style="font-weight:700;font-size:.86rem;">' + KX.esc(f.label) + '</label>' + badge + '</div>' +
              '<select class="form-control" data-so-key="' + f.key + '">' +
                f.options.map(function (o) { return '<option value="' + o.value + '"' + (o.value === val ? ' selected' : '') + '>' + KX.esc(o.label) + '</option>'; }).join('') +
              '</select>' +
            '</div>';
          }
          return '<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><label style="font-weight:700;font-size:.86rem;">' + KX.esc(f.label) + '</label>' + badge + '</div>' +
            '<input class="form-control" type="' + f.type + '" data-so-key="' + f.key + '" value="' + KX.esc(val == null ? '' : val) + '"' +
            (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + '>' +
          '</div>';
        }).join('') || '<div class="table-empty">لا توجد إعدادات مطابقة</div>';
      }

      renderFields('');
      document.getElementById('soSearch').oninput = function () { renderFields(this.value); };
      document.getElementById('soClose').onclick = function () { overlay.remove(); };
      overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
      document.getElementById('soScopeTenant').onclick = function () {
        activeScope = 'tenant'; this.className = 'btn btn-primary btn-sm';
        document.getElementById('soScopeBranch').className = 'btn btn-outline btn-sm';
      };
      document.getElementById('soScopeBranch').onclick = function () {
        activeScope = 'branch'; this.className = 'btn btn-primary btn-sm';
        document.getElementById('soScopeTenant').className = 'btn btn-outline btn-sm';
      };
      document.getElementById('soSave').onclick = async function () {
        const nextVals = {};
        schema.fields.forEach(function (f) {
          const el = overlay.querySelector('[data-so-key="' + f.key + '"]');
          if (!el) return;
          if (f.type === 'checkbox') nextVals[f.key] = el.checked;
          else if (f.type === 'number') nextVals[f.key] = Number(el.value || 0);
          else nextVals[f.key] = el.value;
        });
        await SettingsEngine.saveScopedPolicy(modKey, activeScope, nextVals);
        UI.toast('✅ تم حفظ إعدادات القسم وتفعيلها فوراً', 'success');
        overlay.remove();
      };
      document.getElementById('soReset').onclick = async function () {
        await SettingsEngine.resetPolicy(modKey, activeScope);
        UI.toast('↺ تمت استعادة الإعدادات الافتراضية للقسم', 'info');
        overlay.remove();
      };
    }
  });

  /* Prominent Module Settings Trigger in EVERY Module Screen */
  function injectModuleGearButton() {
    const route = KX.App && KX.App._current;
    const modKey = ROUTE_TO_POLICY_KEY[route];
    if (!modKey) return;
    const header = document.querySelector('#pageHost .page-header');
    if (!header || document.getElementById('btnModuleGearV11')) return;
    let actionsBar = header.querySelector('.page-actions');
    if (!actionsBar) {
      actionsBar = UI.el('<div class="page-actions" style="display:flex;gap:8px;align-items:center;"></div>');
      header.appendChild(actionsBar);
    }
    const gearBtn = UI.el('<button type="button" class="btn btn-outline btn-sm" id="btnModuleGearV11" style="border-color:var(--primary);color:var(--primary);font-weight:800;">⚙️ إعدادات القسم</button>');
    gearBtn.onclick = function () { SettingsEngine.openSlideOverDrawer(modKey); };
    actionsBar.appendChild(gearBtn);
  }

  const obs = new MutationObserver(injectModuleGearButton);
  document.addEventListener('DOMContentLoaded', function () {
    const host = document.getElementById('pageHost');
    if (host) obs.observe(host, { childList: true, subtree: true });
    setTimeout(injectModuleGearButton, 300);
  });
  /* ============================================================
     Part 2 of 2: Dynamic Taxonomies & Departments Manager (#/master_taxonomies),
     Accounting Mapping (#/acc_mapping) & Payment Methods (#/payment_methods)
     ============================================================ */

  /* ============================================================
     3. DYNAMIC TAXONOMIES, CATEGORIES & DEPARTMENTS ENGINE
     ============================================================ */
  const TAXONOMY_TYPES = {
    categories: { label: 'تصنيفات وفئات الأصناف', icon: '📦', store: 'categories', codePrefix: 'CAT-' },
    departments: { label: 'أقسام الشركة والإدارات', icon: '🏢', settingKey: 'customDepartments', codePrefix: 'DEP-' },
    partner_groups: { label: 'تصنيفات العملاء والموردين', icon: '👥', settingKey: 'partnerGroups', codePrefix: 'GRP-' },
    units: { label: 'وحدات القياس المخصصة', icon: '📏', settingKey: 'customUnits', codePrefix: 'UNT-' }
  };

  PAGES.master_taxonomies = async function (root) {
    root.appendChild(UI.pageHeader(
      'إدارة التصنيفات والأقسام والوحدات',
      '🗂️',
      'إضافة وتعديل وعرض وتعطيل وإعادة تفعيل وحذف تصنيفات الأصناف، أقسام الشركة، مجموعات العملاء، ووحدات القياس'
    ));

    const tabsBar = UI.el('<div class="tabs" style="margin-bottom:14px;"></div>');
    const hostPane = UI.el('<div></div>');
    root.appendChild(tabsBar);
    root.appendChild(hostPane);

    let activeType = 'categories';

    Object.keys(TAXONOMY_TYPES).forEach(function (k) {
      const meta = TAXONOMY_TYPES[k];
      const b = UI.el('<button type="button" class="tab-btn' + (k === activeType ? ' active' : '') + '">' + meta.icon + ' ' + KX.esc(meta.label) + '</button>');
      b.onclick = function () {
        tabsBar.querySelectorAll('.tab-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        activeType = k;
        renderTaxType(k);
      };
      tabsBar.appendChild(b);
    });

    async function getItems(typeKey) {
      const meta = TAXONOMY_TYPES[typeKey];
      if (meta.store) {
        return await KX.DB.all(meta.store);
      }
      const s = await KX.DB.getSettings();
      return Array.isArray(s[meta.settingKey]) ? s[meta.settingKey] : [];
    }

    async function saveItem(typeKey, item) {
      const meta = TAXONOMY_TYPES[typeKey];
      if (meta.store) {
        await KX.DB.put(meta.store, item);
        return;
      }
      const s = await KX.DB.getSettings();
      const list = Array.isArray(s[meta.settingKey]) ? s[meta.settingKey].slice() : [];
      const idx = list.findIndex(function (x) { return x.id === item.id; });
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      const patch = {};
      patch[meta.settingKey] = list;
      await KX.DB.saveSettings(patch);
    }

    async function deleteItem(typeKey, id) {
      const meta = TAXONOMY_TYPES[typeKey];
      if (meta.store) {
        await KX.DB.del(meta.store, id);
        return;
      }
      const s = await KX.DB.getSettings();
      const list = (s[meta.settingKey] || []).filter(function (x) { return x.id !== id; });
      const patch = {};
      patch[meta.settingKey] = list;
      await KX.DB.saveSettings(patch);
    }

    async function renderTaxType(typeKey) {
      const meta = TAXONOMY_TYPES[typeKey];
      const items = await getItems(typeKey);

      hostPane.innerHTML =
        '<div class="card">' +
          '<div class="card-title">' + meta.icon + ' ' + KX.esc(meta.label) + ' (' + items.length + ')' +
            '<button type="button" class="btn btn-primary btn-sm" id="txAddBtn">➕ إضافة جديد</button>' +
          '</div>' +
          UI.table({
            columns: [
              { label: 'الكود', key: 'code', fmt: function (v, r) { return '<b class="mono">' + KX.esc(v || r.id.slice(0, 8)) + '</b>'; } },
              { label: 'الاسم', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b>' + (r.note ? '<div class="form-hint">' + KX.esc(r.note) + '</div>' : ''); } },
              { label: 'الحالة', fmt: function (r) { return r.active === false ? UI.badge('موقوف / معطّل', 'red') : UI.badge('نشط ويعمل', 'green'); } },
              {
                label: 'الإجراءات',
                cls: 'num',
                actions: function (r) {
                  const isActive = r.active !== false;
                  return [
                    {
                      icon: '👁️',
                      label: 'عرض التفاصيل',
                      onClick: function () {
                        UI.modal({
                          title: meta.icon + ' تفاصيل: ' + r.name,
                          body:
                            '<div style="line-height:1.9;">' +
                              '<div><b>الكود:</b> <span class="mono">' + KX.esc(r.code || r.id) + '</span></div>' +
                              '<div><b>الاسم:</b> ' + KX.esc(r.name) + '</div>' +
                              '<div><b>الحالة:</b> ' + (isActive ? 'نشط ويعمل' : 'موقوف / معطّل') + '</div>' +
                              '<div><b>الوصف / ملاحظات:</b> ' + KX.esc(r.note || '—') + '</div>' +
                            '</div>',
                          footer: false
                        });
                      }
                    },
                    {
                      icon: '✏️',
                      label: 'تعديل الاسم والبيانات',
                      onClick: async function () {
                        await UI.formModal({
                          title: '✏️ تعديل: ' + r.name,
                          fields: [
                            { name: 'code', label: 'الكود', type: 'text', value: r.code || '' },
                            { name: 'name', label: 'الاسم *', type: 'text', required: true, value: r.name },
                            { name: 'note', label: 'وصف / ملاحظات', type: 'text', value: r.note || '' }
                          ],
                          submitLabel: 'حفظ التعديلات',
                          onSubmit: async function (v) {
                            r.code = v.code.trim() || r.code;
                            r.name = v.name.trim();
                            r.note = v.note || '';
                            await saveItem(typeKey, r);
                            await KX.DB.audit('taxonomy_edit', 'تعديل (' + meta.label + '): ' + r.name);
                            UI.toast('✅ تم التحديث بنجاح', 'success');
                            renderTaxType(typeKey);
                          }
                        });
                      }
                    },
                    {
                      icon: isActive ? '⏸️' : '▶️',
                      label: isActive ? 'تعطيل / إيقاف مؤقت' : 'إعادة التفعيل والعمل',
                      onClick: async function () {
                        r.active = !isActive;
                        await saveItem(typeKey, r);
                        await KX.DB.audit('taxonomy_toggle', (r.active ? 'تفعيل: ' : 'إيقاف: ') + r.name);
                        UI.toast(r.active ? '✅ تم إعادة تفعيل (' + r.name + ')' : '⏸️ تم إيقاف (' + r.name + ') مؤقتاً', 'info');
                        renderTaxType(typeKey);
                      }
                    },
                    { divider: true },
                    {
                      icon: '🗑️',
                      label: 'حذف نهائياً',
                      danger: true,
                      onClick: async function () {
                        if (!(await UI.confirm('هل أنت متأكد من حذف "' + r.name + '" نهائياً؟', { danger: true }))) return;
                        await deleteItem(typeKey, r.id);
                        await KX.DB.audit('taxonomy_delete', 'حذف (' + meta.label + '): ' + r.name);
                        UI.toast('🗑️ تم الحذف بنجاح', 'success');
                        renderTaxType(typeKey);
                      }
                    }
                  ];
                }
              }
            ],
            rows: items,
            emptyMsg: 'لا توجد عناصر مسجلة في هذا القسم — اضغط «إضافة جديد»'
          }) +
        '</div>';

      document.getElementById('txAddBtn').onclick = async function () {
        await UI.formModal({
          title: '➕ إضافة في: ' + meta.label,
          fields: [
            { name: 'code', label: 'الكود (اختياري)', type: 'text', value: meta.codePrefix + String(items.length + 101) },
            { name: 'name', label: 'الاسم *', type: 'text', required: true },
            { name: 'note', label: 'وصف / ملاحظات', type: 'text' }
          ],
          submitLabel: 'إضافة وتفعيل',
          onSubmit: async function (v) {
            const rec = {
              id: KX.uid('tx'),
              code: v.code.trim() || (meta.codePrefix + Date.now().toString().slice(-4)),
              name: v.name.trim(),
              note: v.note || '',
              active: true,
              createdAt: KX.now()
            };
            await saveItem(typeKey, rec);
            await KX.DB.audit('taxonomy_add', 'إضافة (' + meta.label + '): ' + rec.name);
            UI.toast('✅ تمت الإضافة بنجاح', 'success');
            renderTaxType(typeKey);
          }
        });
      };
    }

    renderTaxType(activeType);
  };

  /* ============================================================
     4. ACCOUNTING MAPPING ENGINE & PERIOD LOCK
     ============================================================ */
  const DEFAULT_ACC_MAP = {
    sale_receivable:   { label: 'حساب الذمم المدينة (العملاء)',          debit: '1103', credit: '4101' },
    sale_cogs:         { label: 'تكلفة البضاعة المباعة والمخزون',       debit: '5101', credit: '1104' },
    sale_tax:          { label: 'ضريبة القيمة المضافة المحصلة',          debit: '1103', credit: '2102' },
    sale_return:       { label: 'مرتجع المبيعات',                        debit: '4102', credit: '1103' },
    purchase_stock:    { label: 'المشتريات / المخزون والموردون',         debit: '1104', credit: '2101' },
    purchase_tax:      { label: 'ضريبة القيمة المضافة (المدخلات)',       debit: '1105', credit: '2101' },
    receipt_customer:  { label: 'سند قبض من عميل',                       debit: '1101', credit: '1103' },
    payment_supplier:  { label: 'سند صرف لمورد',                         debit: '2101', credit: '1101' },
    payroll_expense:   { label: 'قيد الرواتب والأجور الشهري',            debit: '5102', credit: '2103' },
    inventory_deficit: { label: 'عجز وتلف المخزون (تسويات الجرد)',       debit: '5104', credit: '1104' },
    check_collection:  { label: 'شيكات برسم التحصيل',                    debit: '1106', credit: '1103' }
  };

  const AccMapping = (KX.AccMapping = {
    defaults: DEFAULT_ACC_MAP,
    getMap: async function () {
      const s = await KX.DB.getSettings();
      const saved = s.accMapping || {};
      const out = {};
      Object.keys(DEFAULT_ACC_MAP).forEach(function (k) {
        out[k] = Object.assign({}, DEFAULT_ACC_MAP[k], saved[k] || {});
      });
      return out;
    },
    resolve: async function (eventKey) {
      const map = await AccMapping.getMap();
      return map[eventKey] || DEFAULT_ACC_MAP[eventKey] || { debit: '1101', credit: '4101' };
    },
    saveMap: async function (newMap) {
      await KX.DB.saveSettings({ accMapping: newMap });
      await KX.DB.audit('acc_mapping_update', 'تحديث خريطة توجيه الحسابات الافتراضية');
    }
  });

  function attachAccountingHooks() {
    if (!KX.Acc) return;
    KX.Acc.map = AccMapping.resolve;
    if (!KX.Acc._v11PostWrapped && typeof KX.Acc.post === 'function') {
      const origPost = KX.Acc.post.bind(KX.Acc);
      KX.Acc.post = async function (payload) {
        if (payload && payload.date && (await SettingsEngine.isDateLocked(payload.date))) {
          throw new Error('⛔ الفترة المحاسبية مغلقة حتى تاريخ الإقفال المحدد في سياسات المحاسبة.');
        }
        return origPost(payload);
      };
      KX.Acc._v11PostWrapped = true;
    }
  }
  attachAccountingHooks();
  document.addEventListener('DOMContentLoaded', attachAccountingHooks);

  PAGES.acc_mapping = async function (root) {
    const accounts = (await KX.DB.all('accounts')).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
    const map = await AccMapping.getMap();

    root.appendChild(UI.pageHeader(
      'خريطة توجيه الحسابات الافتراضية',
      '🧭',
      'تحديد الحساب المدين والدائن لكل حدث محاسبي آلي في النظام',
      '<button type="button" class="btn btn-green" id="btnSaveAccMap">💾 حفظ خريطة التوجيه</button>'
    ));

    function accSelect(id, selectedCode) {
      return '<select class="form-control" id="' + id + '">' +
        accounts.map(function (a) {
          return '<option value="' + KX.esc(a.code) + '"' + (a.code === selectedCode ? ' selected' : '') + '>' + KX.esc(a.code + ' — ' + a.name) + '</option>';
        }).join('') +
      '</select>';
    }

    const rowsHtml = Object.keys(map).map(function (k) {
      const row = map[k];
      return '<tr><td><b>' + KX.esc(row.label) + '</b><div class="form-hint mono">' + KX.esc(k) + '</div></td><td>' + accSelect('map_dr_' + k, row.debit) + '</td><td>' + accSelect('map_cr_' + k, row.credit) + '</td></tr>';
    }).join('');

    root.appendChild(UI.el('<div class="card"><div class="table-wrap"><table class="kx-table"><thead><tr><th>الحدث المحاسبي</th><th>الطرف المدين (Debit)</th><th>الطرف الدائن (Credit)</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>'));

    document.getElementById('btnSaveAccMap').onclick = async function () {
      const next = {};
      Object.keys(map).forEach(function (k) {
        next[k] = { label: map[k].label, debit: document.getElementById('map_dr_' + k).value, credit: document.getElementById('map_cr_' + k).value };
      });
      await AccMapping.saveMap(next);
      UI.toast('✅ تم حفظ خريطة توجيه الحسابات وتطبيقها', 'success');
    };
  };

  /* ============================================================
     5. DYNAMIC PAYMENT METHODS & SPLIT-PAYMENT ENGINE
     ============================================================ */
  const PayMethods = (KX.PayMethods = {
    KEY: 'kx_v11_payment_methods',
    seedDefaults: async function () {
      const existing = PayMethods.all();
      if (existing.length) return existing;
      const trs = await KX.DB.all('treasuries');
      const cashTr = trs.find(function (t) { return t.kind !== 'bank'; }) || trs[0];
      const bankTr = trs.find(function (t) { return t.kind === 'bank'; }) || cashTr;
      const defaults = [
        { id: 'pm_cash', name: 'نقدي (كاش)', type: 'cash', treasuryId: cashTr ? cashTr.id : '', feePct: 0, order: 1, active: true },
        { id: 'pm_card', name: 'بطاقة بنكية / فيزا (POS)', type: 'card', treasuryId: bankTr ? bankTr.id : '', feePct: 1.5, order: 2, active: true },
        { id: 'pm_wallet', name: 'محفظة إلكترونية (InstaPay / كاش)', type: 'wallet', treasuryId: cashTr ? cashTr.id : '', feePct: 0, order: 3, active: true },
        { id: 'pm_bank', name: 'تحويل بنكي', type: 'bank', treasuryId: bankTr ? bankTr.id : '', feePct: 0, order: 4, active: true },
        { id: 'pm_check', name: 'شيك بنكي', type: 'check', treasuryId: bankTr ? bankTr.id : '', feePct: 0, order: 5, active: true }
      ];
      PayMethods.saveAll(defaults);
      return defaults;
    },
    all: function () {
      try {
        const arr = JSON.parse(localStorage.getItem(PayMethods.KEY) || '[]');
        return Array.isArray(arr) ? arr.sort(function (a, b) { return (a.order || 0) - (b.order || 0); }) : [];
      } catch (e) { return []; }
    },
    active: async function () {
      await PayMethods.seedDefaults();
      return PayMethods.all().filter(function (m) { return m.active !== false; });
    },
    saveAll: function (list) { localStorage.setItem(PayMethods.KEY, JSON.stringify(list)); }
  });

  PAGES.payment_methods = async function (root) {
    await PayMethods.seedDefaults();
    const trs = await KX.DB.all('treasuries');
    const trMap = {};
    trs.forEach(function (t) { trMap[t.id] = t.name; });

    root.appendChild(UI.pageHeader(
      'وسائل الدفع الديناميكية',
      '💳',
      'إدارة وسائل الدفع وربطها بحسابات التوريد ونسب العمولة',
      '<button type="button" class="btn btn-primary" id="pmNewBtn">➕ إضافة وسيلة دفع</button>'
    ));

    const card = UI.el('<div class="card"><div id="pmTable"></div></div>');
    root.appendChild(card);

    function render() {
      const list = PayMethods.all();
      document.getElementById('pmTable').innerHTML = UI.table({
        columns: [
          { label: 'الترتيب', key: 'order', cls: 'num' },
          { label: 'اسم وسيلة الدفع', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'النوع', key: 'type', fmt: function (v) { return UI.badge(v, 'blue'); } },
          { label: 'الخزينة / البنك المربوط', fmt: function (r) { return KX.esc(trMap[r.treasuryId] || '—'); } },
          { label: 'نسبة العمولة %', key: 'feePct', fmt: function (v) { return v ? v + '%' : '0%'; }, cls: 'num' },
          { label: 'الحالة', fmt: function (r) { return r.active !== false ? UI.badge('مفعّل', 'green') : UI.badge('معطّل', 'gray'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '✏️', label: 'تعديل', onClick: function () { openModal(r); } },
                {
                  icon: r.active !== false ? '⛔' : '✅',
                  label: r.active !== false ? 'تعطيل' : 'تفعيل',
                  onClick: function () {
                    const all = PayMethods.all();
                    const item = all.find(function (x) { return x.id === r.id; });
                    if (item) { item.active = (item.active === false); PayMethods.saveAll(all); render(); }
                  }
                },
                {
                  icon: '🗑️',
                  label: 'حذف',
                  danger: true,
                  onClick: function () {
                    PayMethods.saveAll(PayMethods.all().filter(function (x) { return x.id !== r.id; }));
                    render();
                  }
                }
              ];
            }
          }
        ],
        rows: list,
        emptyMsg: 'لا توجد وسائل دفع'
      });
    }

    async function openModal(existing) {
      await UI.formModal({
        title: existing ? '✏️ تعديل وسيلة دفع' : '➕ إضافة وسيلة دفع جديدة',
        fields: [
          { name: 'name', label: 'اسم وسيلة الدفع *', type: 'text', required: true, value: existing ? existing.name : '' },
          { name: 'type', label: 'النوع', type: 'select', value: existing ? existing.type : 'cash', options: [
            { value: 'cash', label: 'نقدي (Cash)' },
            { value: 'card', label: 'بطاقة بنكية (Card / POS)' },
            { value: 'wallet', label: 'محفظة إلكترونية (Wallet)' },
            { value: 'bank', label: 'تحويل بنكي (Bank Transfer)' },
            { value: 'check', label: 'شيك (Check)' }
          ] },
          { name: 'treasuryId', label: 'الخزينة / البنك المربوط للتوريد', type: 'select', value: existing ? existing.treasuryId : '', options: trs.map(function (t) { return { value: t.id, label: t.name }; }) },
          { name: 'feePct', label: 'نسبة العمولة البنكية (%)', type: 'number', value: existing ? existing.feePct : 0, min: 0, max: 50, step: 0.1 },
          { name: 'order', label: 'ترتيب الظهور', type: 'number', value: existing ? existing.order : (PayMethods.all().length + 1), min: 1 }
        ],
        submitLabel: 'حفظ',
        onSubmit: function (v) {
          const all = PayMethods.all();
          if (existing) {
            const target = all.find(function (x) { return x.id === existing.id; });
            if (target) Object.assign(target, v);
          } else {
            all.push(Object.assign({ id: KX.uid('pm'), active: true }, v));
          }
          PayMethods.saveAll(all);
          UI.toast('تم حفظ وسيلة الدفع', 'success');
          render();
        }
      });
    }

    render();
    document.getElementById('pmNewBtn').onclick = function () { openModal(null); };
  };
})();
