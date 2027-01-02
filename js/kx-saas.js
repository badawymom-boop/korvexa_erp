/* ============================================================================
   Korvexa Cloud ERP v20.1 — Enterprise SaaS Platform Owner Console
   Full Replacement (Part 1 of 2):
   - Live Editable Plan Base Prices & Sector Multipliers (Saved to Platform DB)
   - Accurate Day-Consumption Progress Bar (1/14 Used, 13 Days Left)
   - Tracks Paid, Partial-Paid, Trial, Grace Period & Expired Tenants
   - Issue Official Subscription Invoices & Price Quotes (Print / PDF)
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const SAAS = (KX.SAAS = {});

  /* ============================================================
     PLATFORM DATABASE (Local IndexedDB Cache & Billing Ledger)
     ============================================================ */
  const PDB = (SAAS.PDB = {});
  const PSTORES = {
    pt_users: { keyPath: 'id', indexes: { username: { unique: true } } },
    tenants: { keyPath: 'id', indexes: { code: { unique: true }, status: {} } },
    subInv: { keyPath: 'id', indexes: { tenantId: {}, date: {} } },
    pset: { keyPath: 'key' }
  };
  let _pdb = null;

  PDB.open = function () {
    if (_pdb) return Promise.resolve(_pdb);
    return new Promise(function (resolve, reject) {
      const req = indexedDB.open(KX.PLATFORM_DB, 1);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        Object.keys(PSTORES).forEach(function (name) {
          if (db.objectStoreNames.contains(name)) return;
          const def = PSTORES[name];
          const os = db.createObjectStore(name, { keyPath: def.keyPath });
          Object.keys(def.indexes || {}).forEach(function (ix) {
            os.createIndex(ix, ix, { unique: !!def.indexes[ix].unique });
          });
        });
      };
      req.onsuccess = function () { _pdb = req.result; resolve(_pdb); };
      req.onerror = function () { reject(req.error); };
    });
  };

  function ptx(stores, mode) { return _pdb.transaction(stores, mode); }
  function pp(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  PDB.get = async function (store, key) { await PDB.open(); return pp(ptx(store, 'readonly').objectStore(store).get(key)); };
  PDB.all = async function (store) { await PDB.open(); return (await pp(ptx(store, 'readonly').objectStore(store).getAll())) || []; };
  PDB.put = async function (store, val) { await PDB.open(); return pp(ptx(store, 'readwrite').objectStore(store).put(val)); };
  PDB.del = async function (store, key) { await PDB.open(); return pp(ptx(store, 'readwrite').objectStore(store).delete(key)); };
  PDB.byIndex = async function (store, ix, val) { await PDB.open(); return (await pp(ptx(store, 'readonly').objectStore(store).index(ix).getAll(val))) || []; };
  PDB.clear = async function (store) { await PDB.open(); return pp(ptx(store, 'readwrite').objectStore(store).clear()); };

  /* ============================================================
     PLANS, DURATIONS & SECTORS (With Live Custom Pricing Overrides)
     ============================================================ */
  const DEFAULT_PLANS = [
    { id: 'trial', name: 'تجربة مجانية', monthlyUSD: 0, users: 3, branches: 1, color: '#06b6d4', modules: KX.MODULES, trial: true, desc: '14 يوماً بكل الوحدات' },
    { id: 'basic', name: 'أساسي', monthlyUSD: 12, users: 3, branches: 1, color: '#2563eb', modules: ['sales', 'purchases', 'inventory', 'accounting'], desc: 'مبيعات، مشتريات، مخازن ومحاسبة' },
    { id: 'pro', name: 'احترافي', monthlyUSD: 25, users: 10, branches: 3, color: '#7c3aed', popular: true, modules: ['sales', 'purchases', 'inventory', 'accounting', 'treasury', 'hr', 'tax', 'ai'], desc: 'خزينة، موارد بشرية، ضرائب وذكاء اصطناعي' },
    { id: 'business', name: 'أعمال', monthlyUSD: 45, users: 25, branches: 10, color: '#0d9488', modules: KX.MODULES, desc: 'أسطول، تسويق، وموقع إلكتروني' },
    { id: 'enterprise', name: 'مؤسسي', monthlyUSD: 90, users: 100, branches: 50, color: '#b45309', modules: KX.MODULES, desc: 'المستوى الأعلى للشركات الكبرى' }
  ];

  const DEFAULT_SECTORS = [
    { id: 'retail', name: 'تجزئة وسوبر ماركت', icon: '🛒', mult: 1.0 },
    { id: 'trading', name: 'تجارة عامة وجملة', icon: '📦', mult: 1.0 },
    { id: 'fnb', name: 'مطاعم وكافيهات', icon: '🍽️', mult: 1.15 },
    { id: 'pharma', name: 'صيدليات', icon: '💊', mult: 1.25 },
    { id: 'clinic', name: 'عيادات ومراكز طبية', icon: '🩺', mult: 1.3 },
    { id: 'hospital', name: 'مستشفيات وخدمات طبية', icon: '🏥', mult: 1.35 },
    { id: 'contracting', name: 'مقاولات وإنشاءات', icon: '🏗️', mult: 1.4 },
    { id: 'realestate', name: 'عقارات وتطوير', icon: '🏢', mult: 1.5 },
    { id: 'manufac', name: 'تصنيع وإنتاج', icon: '🏭', mult: 1.3 },
    { id: 'logistics', name: 'لوجستيات وشحن', icon: '🚛', mult: 1.3 },
    { id: 'transport', name: 'نقل ومواصلات', icon: '🚌', mult: 1.2 },
    { id: 'edu', name: 'تعليم ومدارس', icon: '🎓', mult: 1.2 },
    { id: 'legal', name: 'محاماة وخدمات قانونية', icon: '⚖️', mult: 1.3 },
    { id: 'accounting', name: 'محاسبة ومراجعة', icon: '🧾', mult: 1.25 },
    { id: 'hotel', name: 'فنادق وسياحة', icon: '🏨', mult: 1.35 },
    { id: 'carrental', name: 'تأجير سيارات', icon: '🚗', mult: 1.35 },
    { id: 'gold', name: 'ذهب ومجوهرات', icon: '💎', mult: 1.4 },
    { id: 'agri', name: 'زراعة وأغذية', icon: '🌾', mult: 1.05 },
    { id: 'nonprofit', name: 'مؤسسات خيرية', icon: '🤲', mult: 0.75 },
    { id: 'beauty', name: 'صالونات وتجميل', icon: '💅', mult: 1.15 },
    { id: 'auto', name: 'ورش وقطع غيار', icon: '🔧', mult: 1.1 },
    { id: 'import', name: 'استيراد وتصدير', icon: '🚢', mult: 1.2 }
  ];

  SAAS.PLANS = JSON.parse(JSON.stringify(DEFAULT_PLANS));
  SAAS.SECTORS = JSON.parse(JSON.stringify(DEFAULT_SECTORS));

  SAAS.loadCustomPricing = async function () {
    await PDB.open();
    const saved = await PDB.get('pset', 'pricing_cfg');
    if (saved) {
      if (saved.planPrices) {
        SAAS.PLANS.forEach(function (p) {
          if (saved.planPrices[p.id] != null) p.monthlyUSD = Number(saved.planPrices[p.id]);
        });
      }
      if (saved.sectorMults) {
        SAAS.SECTORS.forEach(function (s) {
          if (saved.sectorMults[s.id] != null) s.mult = Number(saved.sectorMults[s.id]);
        });
      }
    }
  };

  SAAS.resetPricingDefaults = async function () {
    SAAS.PLANS = JSON.parse(JSON.stringify(DEFAULT_PLANS));
    SAAS.SECTORS = JSON.parse(JSON.stringify(DEFAULT_SECTORS));
    await PDB.del('pset', 'pricing_cfg');
  };

  SAAS.seedPlatform = async function () {
    await PDB.open();
    await SAAS.loadCustomPricing();
    if (!(await PDB.get('pset', 'about'))) {
      await PDB.put('pset', {
        key: 'about',
        name: 'Korvexa Cloud Platform',
        country: 'EG',
        vatNo: '',
        phone: '',
        email: 'billing@korvexa.com',
        bankInfo: ''
      });
    }
    return false;
  };

  SAAS.ownerExists = async function () {
    await PDB.open();
    return (await PDB.all('pt_users')).length > 0;
  };

  SAAS.createOwner = async function (username, password) {
    await PDB.open();
    if ((await PDB.all('pt_users')).length) throw new Error('حساب المالك موجود بالفعل على هذا الجهاز');
    username = String(username || '').trim().toLowerCase() || 'owner';
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) throw new Error('اسم المستخدم: حروف إنجليزية وأرقام فقط (3–30)');
    if (!password || password.length < 8) throw new Error('كلمة المرور 8 أحرف على الأقل');
    const { salt, hash, algo } = await KX.Auth.hashPassword(password);
    await PDB.put('pt_users', {
      id: KX.uid('po'), username: username, fullName: 'مالك المنصة',
      salt: salt, hash: hash, algo: algo, active: true, mustChange: false, createdAt: KX.now()
    });
    await SAAS.seedPlatform();
    return username;
  };

  SAAS.platformLogin = async function (username, password) {
    username = String(username || '').trim().toLowerCase();
    const rows = await PDB.byIndex('pt_users', 'username', username);
    const user = rows[0] || null;
    if (!user) return { ok: false, msg: 'لا يوجد حساب مالك على هذا الجهاز' };
    if (!(await KX.Auth.verifyPassword(password, user))) return { ok: false, msg: 'بيانات مالك المنصة غير صحيحة' };
    if (user.active === false) return { ok: false, msg: 'الحساب موقوف' };
    return { ok: true, user: user };
  };

  SAAS.plan = function (id) { return SAAS.PLANS.find(function (p) { return p.id === id; }) || SAAS.PLANS[1]; };

  SAAS.DURATIONS = [
    { id: 'm', label: 'شهري', months: 1, days: 30, disc: 0 },
    { id: 'q', label: 'ربع سنوي', months: 3, days: 90, disc: 0.05 },
    { id: 'h', label: 'نصف سنوي', months: 6, days: 180, disc: 0.10 },
    { id: 'y', label: 'سنوي', months: 12, days: 365, disc: 0.20 }
  ];
  SAAS.duration = function (id) { return SAAS.DURATIONS.find(function (d) { return d.id === id; }) || SAAS.DURATIONS[0]; };
  SAAS.sector = function (id) { return SAAS.SECTORS.find(function (s) { return s.id === id; }) || SAAS.SECTORS[0]; };

  SAAS.monthlyUSD = function (planId, sectorId) {
    const p = SAAS.plan(planId);
    const s = SAAS.sector(sectorId);
    return Math.round(p.monthlyUSD * (s.mult || 1) * 100) / 100;
  };

  SAAS.makeCode = function () {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let c = 'KX';
    for (let i = 0; i < 5; i++) c += chars.charAt(Math.floor(Math.random() * chars.length));
    return c;
  };

  SAAS.status = function (t) {
    const end = t && t.subscription ? new Date(t.subscription.endsAt).getTime() : 0;
    const days = Math.floor((end - Date.now()) / 86400000);
    if (days > 0) return { st: 'نشط', days: days, cls: 'green' };
    if (days >= -7) return { st: 'فترة سماح', days: days, cls: 'amber' };
    return { st: 'منتهي', days: days, cls: 'red' };
  };

  SAAS.tenantByCode = async function (code) {
    const rows = await PDB.byIndex('tenants', 'code', String(code || '').trim().toUpperCase());
    return rows[0] || null;
  };

  SAAS.loadTenantContext = async function (sess) {
    if (!sess || sess.scope !== 'tenant' || !sess.tenantId) return null;
    await PDB.open();
    const t = await PDB.get('tenants', sess.tenantId);
    if (t) KX.tenant = t;
    return t || null;
  };

  /* ============================================================
     HELPER: Compute Accurate Day Consumption & Payment Status
     ============================================================ */
  SAAS.analyzeTenant = function (t, billingMeta, tenantDocs) {
    const now = Date.now();
    const createdMs = t.created_at ? new Date(t.created_at).getTime() : (now - 86400000);
    const expMs = t.plan_expires_at ? new Date(t.plan_expires_at).getTime() : (createdMs + 14 * 86400000);

    const startMs = (billingMeta && billingMeta.periodStartMs) ? billingMeta.periodStartMs : createdMs;
    const totalDays = Math.max(1, Math.round((expMs - startMs) / 86400000));
    const daysLeft = Math.max(0, Math.floor((expMs - now) / 86400000));
    const isExpired = expMs <= now;
    const daysUsed = isExpired ? totalDays : Math.max(1, Math.min(totalDays, totalDays - daysLeft));
    const pctUsed = Math.min(100, Math.max(0, Math.round((daysUsed / totalDays) * 100)));

    const invs = (tenantDocs || []).filter(function (d) { return d.docKind === 'invoice'; });
    const totBilled = KX.sum(invs.map(function (d) { return Number(d.total || 0); }));
    const totPaid = KX.sum(invs.map(function (d) { return Number(d.paid || 0); }));
    const balanceDue = KX.round2(Math.max(0, totBilled - totPaid));

    let payState = 'trial';
    let payLabel = '🔵 تجريبي (14 يوم)';
    let payBadge = 'cyan';

    if (isExpired) {
      payState = 'expired';
      payLabel = '🔴 منتهي الاشتراك';
      payBadge = 'red';
    } else if (billingMeta && billingMeta.graceUntil && new Date(billingMeta.graceUntil).getTime() > now && daysLeft <= (billingMeta.graceDays || 30)) {
      payState = 'grace';
      payLabel = '🟡 فترة سماح (' + (billingMeta.graceDays || '') + ' يوم)';
      payBadge = 'amber';
    } else if (t.plan !== 'trial') {
      if (totBilled > 0 && balanceDue > 0.01 && totPaid > 0) {
        payState = 'partial';
        payLabel = '🟠 مدفوع جزئياً';
        payBadge = 'amber';
      } else if (totBilled > 0 && totPaid === 0) {
        payState = 'unpaid';
        payLabel = '🔴 غير مسدد';
        payBadge = 'red';
      } else {
        payState = 'paid';
        payLabel = '🟢 مدفوع بالكامل';
        payBadge = 'green';
      }
    }

    return {
      totalDays: totalDays,
      daysUsed: daysUsed,
      daysLeft: isExpired ? -Math.ceil((now - expMs) / 86400000) : daysLeft,
      pctUsed: pctUsed,
      totBilled: totBilled,
      totPaid: totPaid,
      balanceDue: balanceDue,
      payState: payState,
      payLabel: payLabel,
      payBadge: payBadge
    };
  };

  /* ============================================================
     HELPER: Print Official SaaS Invoice or Price Quote
     ============================================================ */
  SAAS.printSubDoc = async function (doc) {
    const about = (await PDB.get('pset', 'about')) || { name: 'Korvexa Cloud Platform' };
    const isQuote = doc.docKind === 'quote';
    const title = isQuote ? 'عرض سعر اشتراك سحابي — ' + doc.no : 'فاتورة اشتراك سحابي — ' + doc.no;

    const bodyHtml =
      '<div class="meta">' +
        '<div><span>رقم المستند:</span><b>' + KX.esc(doc.no) + '</b></div>' +
        '<div><span>التاريخ:</span><b>' + KX.dateAr(doc.date) + '</b></div>' +
        '<div><span>المنشأة المشتركة:</span><b>' + KX.esc(doc.tenantName) + '</b></div>' +
        '<div><span>رقم الحساب:</span><b>#' + KX.esc(doc.accountNo || '—') + '</b></div>' +
        (doc.validUntil ? '<div><span>صالح حتى:</span><b>' + KX.dateAr(doc.validUntil) + '</b></div>' : '') +
      '</div>' +
      '<table><thead><tr><th>البند والوصف</th><th>الباقة</th><th>المدة</th><th>المبلغ</th></tr></thead><tbody>' +
        '<tr>' +
          '<td><b>' + KX.esc(doc.description || 'اشتراك منصة Korvexa Cloud ERP') + '</b></td>' +
          '<td>' + KX.esc(String(doc.plan || '').toUpperCase()) + '</td>' +
          '<td>' + KX.esc(doc.durationLabel || '—') + '</td>' +
          '<td>' + KX.fmt(doc.subtotal) + ' ' + KX.esc(doc.currency || 'USD') + '</td>' +
        '</tr>' +
      '</tbody></table>' +
      '<table class="totals" style="width:320px;margin-inline-start:auto;">' +
        '<tr><td class="lbl">المبلغ الأساسي:</td><td>' + KX.fmt(doc.subtotal) + ' ' + KX.esc(doc.currency) + '</td></tr>' +
        (doc.discount > 0 ? '<tr><td class="lbl">الخصم:</td><td>-' + KX.fmt(doc.discount) + ' ' + KX.esc(doc.currency) + '</td></tr>' : '') +
        (doc.tax > 0 ? '<tr><td class="lbl">الضريبة:</td><td>+' + KX.fmt(doc.tax) + ' ' + KX.esc(doc.currency) + '</td></tr>' : '') +
        '<tr class="grand"><td class="lbl">الإجمالي المستحق:</td><td>' + KX.fmt(doc.total) + ' ' + KX.esc(doc.currency) + '</td></tr>' +
        (!isQuote ? '<tr><td class="lbl">المدفوع فعلياً:</td><td style="color:#059669;font-weight:800;">' + KX.fmt(doc.paid) + ' ' + KX.esc(doc.currency) + '</td></tr>' : '') +
        (!isQuote && (doc.total - doc.paid) > 0.01 ? '<tr><td class="lbl">المتبقي:</td><td style="color:#dc2626;font-weight:800;">' + KX.fmt(doc.total - doc.paid) + ' ' + KX.esc(doc.currency) + '</td></tr>' : '') +
      '</table>' +
      (doc.notes ? '<div style="margin-top:12px;padding:10px;background:#f8fafc;border-radius:8px;font-size:12px;"><b>ملاحظات:</b> ' + KX.esc(doc.notes) + '</div>' : '') +
      (about.bankInfo ? '<div style="margin-top:10px;font-size:11.5px;color:#475569;"><b>بيانات السداد والتحويل البنكي:</b> ' + KX.esc(about.bankInfo) + '</div>' : '');

    KX.UI.printDoc(title, bodyHtml, {
      settings: {
        companyName: about.name || 'Korvexa Cloud Platform',
        phone: about.phone || '',
        address: about.email || 'billing@korvexa.com',
        taxNo: about.vatNo || '',
        printCfg: { footerNote: 'شكراً لثقتكم في منصة Korvexa Cloud ERP' }
      }
    });
  };
  /* ============================================================
     PLATFORM OWNER CONSOLE (platform.html) — Live Supabase Cloud Control
     ============================================================ */
  SAAS.renderConsole = async function (root) {
    const UI = KX.UI;
    await SAAS.loadCustomPricing();

    root.appendChild(UI.el(
      '<div class="page-header"><div><h2 class="page-title"><span class="t-ico">🛰️</span>لوحة تحكم مالك المنصة</h2>' +
      '<div class="page-desc">متابعة المشتركين، استهلاك المدة، إصدار الفواتير وعروض الأسعار، وإدارة أسعار الباقات والقطاعات</div></div>' +
      '<div class="page-actions" style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button class="btn btn-primary" id="ptDirectSupport">🛡️ جلسة دعم برقم الحساب</button>' +
        '<button class="btn btn-outline" id="ptLogout">خروج ⏻</button>' +
      '</div></div>'));

    const tabs = UI.el('<div><div class="tabs">' +
      '<button class="tab-btn active" data-t="cloud_tenants">☁️ المشتركون والاشتراكات</button>' +
      '<button class="tab-btn" data-t="billing_docs">🧾 الفواتير وعروض الأسعار</button>' +
      '<button class="tab-btn" data-t="plan">💳 الباقات والقطاعات (تعديل الأسعار)</button>' +
      '<button class="tab-btn" data-t="set">⚙️ إعدادات المنصة</button>' +
      '</div><div id="ptPane"></div></div>');
    root.appendChild(tabs);

    const pane = tabs.querySelector('#ptPane');
    tabs.querySelectorAll('.tab-btn').forEach(function (b) {
      b.onclick = function () {
        tabs.querySelectorAll('.tab-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        loadTab(b.getAttribute('data-t'));
      };
    });

    document.getElementById('ptLogout').onclick = function () {
      if (KX.Cloud) KX.Cloud.logoutUser();
      KX.Auth.logout();
    };

    /* Helper: Start Direct Support Impersonation Session */
    function launchSupportSession(prefillAccNo, prefillName) {
      const sbSess = KX.Cloud && KX.Cloud.getSession();
      if (!sbSess || !sbSess.access_token) return UI.toast('اربط جلسة السحابة أولاً', 'warn');

      const m = UI.modal({
        title: '🛡️ بدء جلسة دعم فني آمنة' + (prefillName ? ' — ' + prefillName : ''),
        body:
          '<p class="form-hint" style="margin-bottom:12px;">أدخل <b>رقم حساب العميل</b> و<b>رمز الدعم الفني المؤقت (4 أرقام)</b> الظاهر أعلى شاشته الآن (يتغير كل 10 دقائق):</p>' +
          '<div class="form-group" style="margin-bottom:12px;">' +
            '<label>رقم حساب العميل (Account ID) *</label>' +
            '<input type="text" class="form-control mono" id="supAccInput" value="' + KX.esc(prefillAccNo || '') + '" placeholder="مثال: KX-258003" style="font-size:1.15rem;text-align:center;text-transform:uppercase;">' +
          '</div>' +
          '<div class="form-group" style="margin-bottom:14px;">' +
            '<label>رمز الدعم الفني المؤقت (4 أرقام) *</label>' +
            '<input type="text" class="form-control mono" id="supPinInput" maxlength="4" placeholder="مثال: 2872" style="font-size:1.35rem;letter-spacing:4px;text-align:center;">' +
          '</div>' +
          '<button type="button" class="btn btn-primary" id="btnVerifySupportPin" style="width:100%;padding:11px;font-weight:800;">🔓 التحقق والدخول لحساب العميل</button>',
        footer: false
      });

      document.getElementById('btnVerifySupportPin').onclick = async function () {
        const accNo = (document.getElementById('supAccInput').value || '').trim().replace('#', '').toUpperCase();
        const pinVal = (document.getElementById('supPinInput').value || '').trim();
        if (!accNo) return UI.toast('أدخل رقم حساب العميل', 'warn');
        if (pinVal.length !== 4) return UI.toast('أدخل رمز الدعم المكون من 4 أرقام', 'warn');

        this.disabled = true;
        this.textContent = '⏳ جارٍ التحقق من رقم الحساب والرمز…';
        try {
          const vRes = await fetch(KX.Cloud.getUrl() + '/rest/v1/rpc/verify_support_pin', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': KX.Cloud.getKey(),
              'Authorization': 'Bearer ' + sbSess.access_token
            },
            body: JSON.stringify({ p_account_no: accNo, p_pin: pinVal })
          });
          const vData = await vRes.json().catch(function () { return null; });
          if (!vRes.ok || !vData || vData.valid === false) {
            throw new Error((vData && vData.msg) || 'رقم الحساب أو رمز الدعم غير صحيح');
          }

          const r = vData.tenant;
          const curPlatSess = localStorage.getItem(KX.SESSION_KEY);
          if (curPlatSess) localStorage.setItem('kx_platform_sess_backup', curPlatSess);

          const dbName = 'kx_cloud_' + r.id.slice(0, 8);
          await KX.DB.use(dbName);
          await KX.DB.seed();

          const users = await KX.DB.all('users');
          const adminU = users[0];
          const sessToken = KX.uid('sup_sess');
          await KX.DB.put('sessions', { token: sessToken, userId: adminU.id, createdAt: KX.now() });

          localStorage.setItem('kx_support_session', JSON.stringify({
            tenantId: r.id,
            tenantName: r.name_ar,
            accountNo: r.account_no || accNo,
            startedAt: KX.now()
          }));

          localStorage.setItem(KX.SESSION_KEY, JSON.stringify({
            token: sessToken,
            userId: adminU.id,
            username: 'support_admin',
            fullName: 'الدعم الفني (' + r.name_ar + ')',
            companyName: r.name_ar || 'منشأة العميل',
            role: 'admin',
            scope: 'tenant',
            tenantId: r.id,
            tenantCode: r.account_no || accNo,
            dbName: dbName
          }));

          const sbCur = KX.Cloud.getSession();
          if (sbCur) {
            sbCur.tenant = r;
            localStorage.setItem('kx_sb_session', JSON.stringify(sbCur));
          }

          UI.toast('✅ تم التحقق — جارٍ فتح حساب "' + r.name_ar + '"…', 'success');
          setTimeout(function () { window.location.href = 'app.html'; }, 500);
        } catch (err) {
          UI.toast(err.message, 'error');
          this.disabled = false;
          this.textContent = '🔓 التحقق والدخول لحساب العميل';
        }
      };
    }

    document.getElementById('ptDirectSupport').onclick = function () {
      launchSupportSession('', '');
    };

    async function loadTab(t) {
      pane.innerHTML = '';
      if (t === 'cloud_tenants') return tabCloudTenants(pane);
      if (t === 'billing_docs') return tabBillingDocs(pane);
      if (t === 'plan') return tabPlans(pane);
      if (t === 'set') return tabSettings(pane);
    }

    /* ============================================================
       TAB 1: Live Supabase Cloud Subscribers Management
       ============================================================ */
    async function tabCloudTenants(pane) {
      const sbSess = KX.Cloud && KX.Cloud.getSession();
      if (!sbSess || !sbSess.access_token) {
        pane.appendChild(UI.el(
          '<div class="card" style="max-width:480px;margin:20px auto;">' +
            '<div class="card-title">🔐 ربط جلسة مالك المنصة مع Supabase</div>' +
            '<p class="form-hint" style="margin-bottom:14px;">أدخل بريدك الإلكتروني وكلمة المرور المسجلة في جدول <b>platform_admins</b> لعرض جميع المنشآت والتحكم في اشتراكاتها.</p>' +
            '<div class="form-group" style="margin-bottom:10px;"><label>البريد الإلكتروني لمالك المنصة</label><input class="form-control" id="saEmail" type="email" placeholder="owner@korvexa.com"></div>' +
            '<div class="form-group" style="margin-bottom:14px;"><label>كلمة المرور</label><input class="form-control" id="saPass" type="password" placeholder="••••••••"></div>' +
            '<button class="btn btn-primary" id="btnSaConnect" style="width:100%;">☁️ اتصال وجلب المنشآت</button>' +
          '</div>'
        ));
        document.getElementById('btnSaConnect').onclick = async function () {
          const email = document.getElementById('saEmail').value.trim();
          const pass = document.getElementById('saPass').value;
          if (!email || !pass) return UI.toast('أدخل البريد وكلمة المرور', 'warn');
          try {
            await KX.Cloud.loginUser(email, pass);
            UI.toast('✅ تم الاتصال بالسحابة بنجاح', 'success');
            tabCloudTenants(pane);
          } catch (e) {
            UI.toast(e.message || 'فشل الاتصال', 'error');
          }
        };
        return;
      }

      pane.innerHTML = '<div style="padding:40px;text-align:center;color:var(--muted);font-weight:700;">⏳ جارٍ جلب المنشآت المشتركة وتحليل الاشتراكات…</div>';
      try {
        const res = await fetch(KX.Cloud.getUrl() + '/rest/v1/rpc/admin_list_tenants', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': KX.Cloud.getKey(),
            'Authorization': 'Bearer ' + sbSess.access_token
          },
          body: '{}'
        });
        if (!res.ok) {
          const err = await res.json().catch(function () { return {}; });
          throw new Error(err.message || 'تأكد من صلاحيات مالك المنصة في Supabase');
        }
        const tenants = await res.json();
        const allDocs = await PDB.all('subInv');

        const enriched = [];
        for (const t of tenants) {
          const meta = (await PDB.get('pset', 'meta_' + t.id)) || {};
          const docs = allDocs.filter(function (d) { return d.tenantId === t.id; });
          const stats = SAAS.analyzeTenant(t, meta, docs);
          enriched.push(Object.assign({}, t, { _meta: meta, _docs: docs, _stats: stats }));
        }

        pane.innerHTML = '';

        const paidFull = enriched.filter(function (x) { return x._stats.payState === 'paid'; }).length;
        const paidPartial = enriched.filter(function (x) { return x._stats.payState === 'partial'; }).length;
        const trialCount = enriched.filter(function (x) { return x._stats.payState === 'trial'; }).length;
        const totalDue = KX.sum(enriched.map(function (x) { return x._stats.balanceDue; }));

        pane.appendChild(UI.el(
          '<div class="kpi-row">' +
            UI.stat('إجمالي المنشآت', KX.num(enriched.length), 'c-cyan', paidFull + ' مدفوع بالكامل') +
            UI.stat('مشتركون تجريبيون (14 يوم)', KX.num(trialCount), 'c-blue', 'قيد التجربة المجانية') +
            UI.stat('مدفوع جزئياً / مستحقات', KX.num(paidPartial) + ' منشأة', 'c-amber', 'متبقي: $' + KX.fmt(totalDue)) +
            UI.stat('إجمالي المستخدمين', KX.num(KX.sum(enriched.map(function (x) { return Number(x.users_count || 0); }))), 'c-green') +
          '</div>'
        ));

        let filterState = { q: '', payFilter: '', planFilter: '' };
        const fb = UI.filterBar({
          searchPlaceholder: 'بحث باسم المنشأة أو بريد المالك أو رقم الحساب…',
          expanded: true,
          filters: [
            {
              name: 'payFilter', label: 'حالة الدفع والاشتراك', type: 'select',
              options: [
                { value: '', label: 'الكل (تجريبي + مدفوع + جزئي)' },
                { value: 'paid', label: '🟢 مدفوع بالكامل' },
                { value: 'partial', label: '🟠 مدفوع جزئياً' },
                { value: 'trial', label: '🔵 تجريبي (14 يوم)' },
                { value: 'grace', label: '🟡 فترة سماح' },
                { value: 'expired', label: '🔴 منتهي الاشتراك' },
                { value: 'expiring', label: '⚠️ ينتهي خلال 7 أيام' }
              ]
            },
            {
              name: 'planFilter', label: 'الباقة', type: 'select',
              options: [
                { value: '', label: 'جميع الباقات' },
                { value: 'trial', label: 'Trial' },
                { value: 'basic', label: 'Basic' },
                { value: 'pro', label: 'Pro' },
                { value: 'business', label: 'Business' },
                { value: 'enterprise', label: 'Enterprise' }
              ]
            }
          ],
          onFilter: function (st) { filterState = st; renderTenantsTable(); },
          onReset: function (st) { filterState = st; renderTenantsTable(); }
        });
        pane.appendChild(fb.el);

        const card = UI.el(
          '<div class="card">' +
            '<div class="card-title">🏢 سجل المنشآت واستهلاك الباقات' +
              '<button class="btn btn-outline btn-sm" id="btnRefreshCloudTenants">🔄 تحديث البيانات</button>' +
            '</div>' +
            '<div id="cloudTenantsTable"></div>' +
          '</div>'
        );
        pane.appendChild(card);

        document.getElementById('btnRefreshCloudTenants').onclick = function () { tabCloudTenants(pane); };

        async function callAdminUpdate(tenantId, plan, addDays, isActive) {
          const upRes = await fetch(KX.Cloud.getUrl() + '/rest/v1/rpc/admin_update_tenant', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': KX.Cloud.getKey(),
              'Authorization': 'Bearer ' + sbSess.access_token
            },
            body: JSON.stringify({
              p_tenant_id: tenantId,
              p_plan: plan,
              p_add_days: addDays,
              p_is_active: isActive
            })
          });
          if (!upRes.ok) throw new Error('تعذر تحديث بيانات المنشأة على الخادم');
        }

        function openDocModal(t, defaultKind) {
          const isQuote = defaultKind === 'quote';
          const m = UI.modal({
            title: (isQuote ? '📋 إصدار عرض سعر رسمي: ' : '🧾 إصدار فاتورة اشتراك: ') + t.name_ar,
            wide: true,
            body:
              '<div class="form-grid">' +
                '<div class="form-group"><label>نوع المستند</label>' +
                  '<select class="form-control" id="sdKind">' +
                    '<option value="invoice" ' + (!isQuote ? 'selected' : '') + '>🧾 فاتورة اشتراك ضريبية (Invoice)</option>' +
                    '<option value="quote" ' + (isQuote ? 'selected' : '') + '>📋 عرض سعر (Quotation)</option>' +
                  '</select>' +
                '</div>' +
                '<div class="form-group"><label>الباقة</label>' +
                  '<select class="form-control" id="sdPlan">' +
                    '<option value="basic" ' + (t.plan === 'basic' ? 'selected' : '') + '>الأساسية (Basic — $' + SAAS.plan('basic').monthlyUSD + '/شهر)</option>' +
                    '<option value="pro" ' + (t.plan === 'pro' || t.plan === 'trial' ? 'selected' : '') + '>الاحترافية (Pro — $' + SAAS.plan('pro').monthlyUSD + '/شهر)</option>' +
                    '<option value="business" ' + (t.plan === 'business' ? 'selected' : '') + '>الأعمال (Business — $' + SAAS.plan('business').monthlyUSD + '/شهر)</option>' +
                    '<option value="enterprise" ' + (t.plan === 'enterprise' ? 'selected' : '') + '>المؤسسية (Enterprise — $' + SAAS.plan('enterprise').monthlyUSD + '/شهر)</option>' +
                  '</select>' +
                '</div>' +
                '<div class="form-group"><label>مدة الاشتراك</label>' +
                  '<select class="form-control" id="sdDur">' +
                    '<option value="30">شهر واحد (30 يوماً)</option>' +
                    '<option value="90">3 أشهر (90 يوماً)</option>' +
                    '<option value="180">6 أشهر (180 يوماً)</option>' +
                    '<option value="365" selected>سنة كاملة (365 يوماً — خصم 20%)</option>' +
                  '</select>' +
                '</div>' +
                '<div class="form-group"><label>العملة</label>' +
                  '<select class="form-control" id="sdCurr">' +
                    '<option value="' + KX.esc(t.base_currency || 'USD') + '">' + KX.esc(t.base_currency || 'USD') + '</option>' +
                    '<option value="USD">USD ($)</option>' +
                    '<option value="EGP">EGP (ج.م)</option>' +
                    '<option value="SAR">SAR (ر.س)</option>' +
                    '<option value="AED">AED (د.إ)</option>' +
                  '</select>' +
                '</div>' +
                '<div class="form-group"><label>المبلغ الأساسي *</label><input type="number" class="form-control num" id="sdSub" value="' + (SAAS.plan('pro').monthlyUSD * 12) + '" min="0" step="0.01"></div>' +
                '<div class="form-group"><label>الخصم</label><input type="number" class="form-control num" id="sdDisc" value="' + Math.round(SAAS.plan('pro').monthlyUSD * 12 * 0.2) + '" min="0" step="0.01"></div>' +
                '<div class="form-group"><label>الضريبة (إن وجدت)</label><input type="number" class="form-control num" id="sdTax" value="0" min="0" step="0.01"></div>' +
                '<div class="form-group"><label>المبلغ المدفوع الآن (للفاتورة الكاملة أو الجزئية)</label><input type="number" class="form-control num" id="sdPaid" value="' + Math.round(SAAS.plan('pro').monthlyUSD * 12 * 0.8) + '" min="0" step="0.01"></div>' +
              '</div>' +
              '<div class="form-group" style="margin-top:10px;"><label>ملاحظات / تفاصيل العرض</label><input class="form-control" id="sdNotes" placeholder="يشمل التدريب والدعم الفني السحابي"></div>' +
              '<div style="margin-top:10px;"><label class="check-line"><input type="checkbox" id="sdActivateNow" checked> تفعيل الباقة وإضافة الأيام للمشترك فوراً عند حفظ الفاتورة</label></div>',
            footer: true
          });

          const savePrintBtn = UI.el('<button type="button" class="btn btn-green">💾 حفظ وطباعة PDF</button>');
          const cancelBtn = UI.el('<button type="button" class="btn btn-outline">إغلاق</button>');
          m.foot.appendChild(savePrintBtn);
          m.foot.appendChild(cancelBtn);
          cancelBtn.onclick = m.close;

          savePrintBtn.onclick = async function () {
            const docKind = document.getElementById('sdKind').value;
            const plan = document.getElementById('sdPlan').value;
            const addDays = Number(document.getElementById('sdDur').value || 30);
            const currency = document.getElementById('sdCurr').value;
            const subtotal = Number(document.getElementById('sdSub').value || 0);
            const discount = Number(document.getElementById('sdDisc').value || 0);
            const tax = Number(document.getElementById('sdTax').value || 0);
            const total = KX.round2(Math.max(0, subtotal - discount + tax));
            const paid = docKind === 'quote' ? 0 : Math.min(total, Number(document.getElementById('sdPaid').value || 0));

            const docRec = {
              id: KX.uid('sdoc'),
              docKind: docKind,
              no: (docKind === 'quote' ? 'QT-' : 'INV-') + String(Date.now()).slice(-6),
              date: KX.today(),
              validUntil: docKind === 'quote' ? new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) : null,
              tenantId: t.id,
              tenantName: t.name_ar,
              accountNo: t.account_no || t.id.slice(0, 6).toUpperCase(),
              plan: plan,
              durationDays: addDays,
              durationLabel: addDays + ' يوماً',
              currency: currency,
              subtotal: subtotal,
              discount: discount,
              tax: tax,
              total: total,
              paid: paid,
              notes: document.getElementById('sdNotes').value || '',
              createdAt: KX.now()
            };

            await PDB.put('subInv', docRec);

            if (docKind === 'invoice' && document.getElementById('sdActivateNow').checked) {
              await callAdminUpdate(t.id, plan, addDays, true);
              const meta = Object.assign({}, t._meta, { periodStartMs: Date.now(), graceUntil: null });
              await PDB.put('pset', Object.assign({ key: 'meta_' + t.id }, meta));
            }

            UI.toast(docKind === 'quote' ? '✅ تم إصدار عرض السعر بنجاح' : '✅ تم إصدار الفاتورة وتحديث اشتراك المنشأة', 'success');
            m.close();
            await SAAS.printSubDoc(docRec);
            tabCloudTenants(pane);
          };
        }

        function openGraceModal(t) {
          const m = UI.modal({
            title: '⏳ تمديد أيام أو شهر سماح: ' + t.name_ar,
            body:
              '<div class="form-group" style="margin-bottom:12px;">' +
                '<label>اختر مدة السماح / التمديد المجاني</label>' +
                '<select class="form-control" id="grPreset">' +
                  '<option value="7">+7 أيام سماح</option>' +
                  '<option value="15">+15 يوماً سماح</option>' +
                  '<option value="30" selected>+30 يوماً (شهر سماح كامل)</option>' +
                  '<option value="60">+60 يوماً (شهرين سماح)</option>' +
                '</select>' +
              '</div>' +
              '<div class="form-group" style="margin-bottom:14px;">' +
                '<label>أو أدخل عدد أيام مخصص</label>' +
                '<input type="number" class="form-control num" id="grCustomDays" value="30" min="1" max="365">' +
              '</div>' +
              '<button type="button" class="btn btn-primary" id="btnApplyGrace" style="width:100%;padding:11px;font-weight:800;">✅ منح فترة السماح وتفعيل الحساب</button>',
            footer: false
          });

          const preset = document.getElementById('grPreset');
          const custom = document.getElementById('grCustomDays');
          preset.onchange = function () { custom.value = preset.value; };

          document.getElementById('btnApplyGrace').onclick = async function () {
            const addDays = Math.max(1, parseInt(custom.value, 10) || 30);
            try {
              await callAdminUpdate(t.id, null, addDays, true);
              const graceUntil = new Date(Date.now() + addDays * 86400000).toISOString();
              const meta = Object.assign({}, t._meta, { graceUntil: graceUntil, graceDays: addDays });
              await PDB.put('pset', Object.assign({ key: 'meta_' + t.id }, meta));
              UI.toast('✅ تم منح ' + addDays + ' يوماً سماح للمنشأة بنجاح', 'success');
              m.close();
              tabCloudTenants(pane);
            } catch (e) {
              UI.toast(e.message, 'error');
            }
          };
        }

        function renderTenantsTable() {
          const list = enriched.filter(function (t) {
            const st = t._stats;
            if (filterState.planFilter && t.plan !== filterState.planFilter) return false;
            if (filterState.payFilter === 'expiring' && !(st.daysLeft >= 0 && st.daysLeft <= 7)) return false;
            else if (filterState.payFilter && filterState.payFilter !== 'expiring' && st.payState !== filterState.payFilter) return false;

            if (filterState.q) {
              const hay = [t.name_ar, t.owner_email, t.account_no, t.country_code, t.plan].join(' ').toLowerCase();
              if (hay.indexOf(filterState.q) === -1) return false;
            }
            return true;
          });

          document.getElementById('cloudTenantsTable').innerHTML = UI.table({
            columns: [
              {
                label: 'المنشأة / المشترك',
                fmt: function (r) {
                  const acc = r.account_no || r.id.slice(0, 6).toUpperCase();
                  return '<div><b>' + KX.esc(r.name_ar) + '</b> <span class="mono" style="font-size:.75rem;color:var(--primary);">#' + KX.esc(acc) + '</span></div>' +
                    '<div class="form-hint">' + KX.esc(r.owner_email || '—') + ' • ' + KX.esc(r.country_code) + ' (' + KX.esc(r.base_currency) + ')</div>';
                }
              },
              {
                label: 'الباقة',
                fmt: function (r) {
                  return UI.badge(String(r.plan || 'trial').toUpperCase(), r.plan === 'trial' ? 'cyan' : 'violet') +
                    '<div class="form-hint" style="margin-top:3px;">' + (r.users_count || 1) + ' مستخدم</div>';
                }
              },
              {
                label: 'حالة الدفع',
                fmt: function (r) {
                  const st = r._stats;
                  let sub = '';
                  if (st.payState === 'partial') {
                    sub = '<div class="form-hint" style="color:var(--amber);font-weight:700;">مدفوع: ' + KX.fmt(st.totPaid) + ' | متبقي: ' + KX.fmt(st.balanceDue) + '</div>';
                  } else if (st.payState === 'paid' && st.totPaid > 0) {
                    sub = '<div class="form-hint" style="color:var(--green);">مسدد: ' + KX.fmt(st.totPaid) + '</div>';
                  }
                  return UI.badge(st.payLabel, st.payBadge) + sub;
                }
              },
              {
                label: 'استهلاك مدة الباقة',
                fmt: function (r) {
                  const st = r._stats;
                  const barColor = st.daysLeft <= 3 ? '#ef4444' : st.daysLeft <= 7 ? '#f59e0b' : '#10b981';
                  const leftTxt = st.daysLeft >= 0 ? ('متبقي ' + st.daysLeft + ' يوم') : ('منتهي منذ ' + Math.abs(st.daysLeft) + ' يوم');
                  return '<div style="min-width:155px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:.76rem;font-weight:700;margin-bottom:3px;">' +
                      '<span>مستهلك: ' + st.daysUsed + '/' + st.totalDays + ' يوم</span>' +
                      '<span style="color:' + barColor + ';">' + leftTxt + '</span>' +
                    '</div>' +
                    '<div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden;">' +
                      '<div style="width:' + st.pctUsed + '%;height:100%;background:' + barColor + ';"></div>' +
                    '</div>' +
                    '<div class="form-hint" style="font-size:.72rem;">ينتهي: ' + (r.plan_expires_at ? KX.dateAr(r.plan_expires_at) : '—') + '</div>' +
                  '</div>';
                }
              },
              {
                label: 'حالة الحساب',
                fmt: function (r) {
                  return r.is_active ? UI.badge('مفعّل', 'green') : UI.badge('موقوف', 'red');
                }
              },
              {
                label: 'الإجراءات',
                cls: 'num',
                actions: function (r) {
                  const acc = r.account_no || r.id.slice(0, 6).toUpperCase();
                  return [
                    { icon: '🛡️', label: 'دخول جلسة دعم فني (PIN)', onClick: function () { launchSupportSession(acc, r.name_ar); } },
                    { icon: '🧾', label: 'إصدار فاتورة (كاملة / جزئية)', onClick: function () { openDocModal(r, 'invoice'); } },
                    { icon: '📋', label: 'إصدار عرض سعر (Quote)', onClick: function () { openDocModal(r, 'quote'); } },
                    { icon: '⏳', label: 'تمديد أيام أو شهر سماح', onClick: function () { openGraceModal(r); } },
                    { divider: true },
                    {
                      icon: r.is_active ? '⏸️' : '▶️',
                      label: r.is_active ? 'إيقاف الحساب مؤقتاً' : 'إعادة تفعيل الحساب',
                      onClick: async function () {
                        await callAdminUpdate(r.id, null, 0, !r.is_active);
                        UI.toast(r.is_active ? '⏸️ تم إيقاف الحساب' : '▶️ تم تفعيل الحساب', 'success');
                        tabCloudTenants(pane);
                      }
                    },
                    {
                      icon: '🗑️',
                      label: 'حذف المنشأة المنتهية نهائياً',
                      danger: true,
                      onClick: async function () {
                        if (r._stats.daysLeft > 0) {
                          return UI.toast('⛔ لا يمكن حذف المنشأة لأن مدتها لا تزال سارية (' + r._stats.daysLeft + ' يوم متبقي)', 'error');
                        }
                        const ok1 = await UI.confirm(
                          'تحذير: سيتم حذف المنشأة المنتهية "' + r.name_ar + '" وجميع فواتيرها ومستخدميها نهائياً. هل أنت متأكد؟',
                          { title: '⚠️ تأكيد حذف منشأة منتهية', danger: true, okLabel: 'نعم، احذف نهائياً' }
                        );
                        if (!ok1) return;
                        try {
                          const delRes = await fetch(KX.Cloud.getUrl() + '/rest/v1/rpc/admin_delete_tenant', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              'apikey': KX.Cloud.getKey(),
                              'Authorization': 'Bearer ' + sbSess.access_token
                            },
                            body: JSON.stringify({ p_tenant_id: r.id })
                          });
                          if (!delRes.ok) {
                            const err = await delRes.json().catch(function () { return {}; });
                            throw new Error(err.message || 'لا يمكن حذف المنشأة لأن اشتراكها ساري');
                          }
                          await PDB.del('pset', 'meta_' + r.id);
                          UI.toast('🗑️ تم حذف المنشأة المنتهية "' + r.name_ar + '" نهائياً', 'success');
                          tabCloudTenants(pane);
                        } catch (e) {
                          UI.toast(e.message, 'error');
                        }
                      }
                    }
                  ];
                }
              }
            ],
            rows: list,
            emptyMsg: 'لا توجد منشآت مطابقة للبحث'
          });
        }

        renderTenantsTable();

      } catch (e) {
        pane.innerHTML = '<div class="card" style="border-color:#fecaca;"><h3 style="color:var(--red);">تنبيه الصلاحيات</h3><p>' + KX.esc(e.message) + '</p><button class="btn btn-outline btn-sm" id="btnResetSaSess">تغيير حساب مالك المنصة</button></div>';
        document.getElementById('btnResetSaSess').onclick = function () {
          KX.Cloud.logoutUser();
          tabCloudTenants(pane);
        };
      }
    }

    /* ============================================================
       TAB 2: Platform Invoices & Price Quotes Ledger
       ============================================================ */
    async function tabBillingDocs(pane) {
      const docs = (await PDB.all('subInv')).sort(function (a, b) {
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });

      const totInvoiced = KX.sum(docs.filter(function (d) { return d.docKind === 'invoice'; }).map(function (d) { return d.total; }));
      const totCollected = KX.sum(docs.filter(function (d) { return d.docKind === 'invoice'; }).map(function (d) { return d.paid; }));
      const totPending = KX.round2(totInvoiced - totCollected);

      pane.appendChild(UI.el(
        '<div class="kpi-row">' +
          UI.stat('إجمالي الفواتير المصدرة', KX.fmt(totInvoiced), 'c-cyan') +
          UI.stat('المبالغ المحصّلة فعلياً', KX.fmt(totCollected), 'c-green') +
          UI.stat('المتبقي (مدفوع جزئياً)', KX.fmt(totPending), 'c-amber') +
        '</div>'
      ));

      const card = UI.el('<div class="card"><div class="card-title">🧾 سجل الفواتير وعروض الأسعار للمشتركين</div><div id="subDocsHost"></div></div>');
      pane.appendChild(card);

      document.getElementById('subDocsHost').innerHTML = UI.table({
        columns: [
          { label: 'رقم المستند', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'النوع', fmt: function (r) { return r.docKind === 'quote' ? UI.badge('عرض سعر', 'blue') : UI.badge('فاتورة اشتراك', 'violet'); } },
          { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'المنشأة', key: 'tenantName', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'الباقة والمدة', fmt: function (r) { return KX.esc(String(r.plan || '').toUpperCase()) + ' • ' + KX.esc(r.durationLabel || ''); } },
          { label: 'الإجمالي', fmt: function (r) { return '<b>' + KX.fmt(r.total) + ' ' + KX.esc(r.currency) + '</b>'; }, cls: 'num' },
          {
            label: 'المدفوع / الحالة',
            fmt: function (r) {
              if (r.docKind === 'quote') return UI.badge('عرض سعر', 'gray');
              const rem = KX.round2(r.total - r.paid);
              if (rem <= 0.01) return UI.badge('مدفوع بالكامل', 'green');
              return UI.badge('جزئي (متبقي ' + KX.fmt(rem) + ')', 'amber');
            }
          },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              const items = [
                { icon: '🖨️', label: 'طباعة / حفظ PDF', onClick: function () { SAAS.printSubDoc(r); } }
              ];
              if (r.docKind === 'invoice' && (r.total - r.paid) > 0.01) {
                items.push({
                  icon: '💰',
                  label: 'تحصيل الدفعة المتبقية',
                  onClick: async function () {
                    const rem = KX.round2(r.total - r.paid);
                    const ok = await UI.confirm('هل تم استلام المبلغ المتبقي (' + KX.fmt(rem) + ' ' + r.currency + ') من ' + r.tenantName + '؟');
                    if (!ok) return;
                    r.paid = r.total;
                    await PDB.put('subInv', r);
                    UI.toast('✅ تم تسجيل سداد الفاتورة بالكامل', 'success');
                    tabBillingDocs(pane);
                  }
                });
              }
              return items;
            }
          }
        ],
        rows: docs,
        emptyMsg: 'لم يتم إصدار فواتير أو عروض أسعار بعد — ابدأ من قائمة الإجراءات (•••) بجانب أي مشترك'
      });
    }

    /* ============================================================
       TAB 3: Live Editable Plans & Sectors Pricing Manager
       ============================================================ */
    function tabPlans(pane) {
      const paidPlans = SAAS.PLANS.filter(function (p) { return !p.trial; });

      const planEditorCard = UI.el(
        '<div class="card" style="margin-bottom:16px;">' +
          '<div class="card-title">💳 تعديل الأسعار الأساسية للباقات (شهري بالدولار USD)' +
            '<div class="flex-row" style="gap:8px;">' +
              '<button type="button" class="btn btn-outline btn-sm" id="btnResetPricing">↺ استعادة الافتراضي</button>' +
              '<button type="button" class="btn btn-green btn-sm" id="btnSavePricing">💾 حفظ الأسعار والمضاعفات</button>' +
            '</div>' +
          '</div>' +
          '<div class="form-grid">' +
            paidPlans.map(function (p) {
              return '<div class="form-group">' +
                '<label>' + KX.esc(p.name) + ' (' + p.id.toUpperCase() + ' — ' + p.users + ' مستخدم)</label>' +
                '<input type="number" class="form-control num" data-plan-price="' + p.id + '" value="' + p.monthlyUSD + '" min="0" step="0.5">' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>'
      );
      pane.appendChild(planEditorCard);

      const sectorCard = UI.el(
        '<div class="card">' +
          '<div class="card-title">🏭 تعديل مضاعفات القطاعات والأسعار النهائية المحسوبة</div>' +
          '<div class="table-wrap"><table class="kx-table" id="secPricingTbl">' +
            '<thead><tr>' +
              '<th>القطاع</th>' +
              '<th style="width:130px;">المضاعف (×)</th>' +
              '<th class="num">الأساسية (Basic)</th>' +
              '<th class="num">الاحترافية (Pro)</th>' +
              '<th class="num">الأعمال (Business)</th>' +
              '<th class="num">المؤسسية (Enterprise)</th>' +
            '</tr></thead>' +
            '<tbody>' +
              SAAS.SECTORS.map(function (sec) {
                return '<tr data-sec-row="' + sec.id + '">' +
                  '<td>' + sec.icon + ' <b>' + KX.esc(sec.name) + '</b></td>' +
                  '<td><input type="number" class="form-control num" data-sec-mult="' + sec.id + '" value="' + sec.mult.toFixed(2) + '" min="0.1" max="10" step="0.05" style="padding:5px 8px;"></td>' +
                  '<td class="num" data-cell-plan="basic">$' + KX.fmt(SAAS.monthlyUSD('basic', sec.id)) + '</td>' +
                  '<td class="num" data-cell-plan="pro">$' + KX.fmt(SAAS.monthlyUSD('pro', sec.id)) + '</td>' +
                  '<td class="num" data-cell-plan="business">$' + KX.fmt(SAAS.monthlyUSD('business', sec.id)) + '</td>' +
                  '<td class="num" data-cell-plan="enterprise">$' + KX.fmt(SAAS.monthlyUSD('enterprise', sec.id)) + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table></div>' +
        '</div>'
      );
      pane.appendChild(sectorCard);

      function recalcPreview() {
        const prices = {};
        pane.querySelectorAll('[data-plan-price]').forEach(function (inp) {
          prices[inp.getAttribute('data-plan-price')] = Math.max(0, Number(inp.value) || 0);
        });

        pane.querySelectorAll('[data-sec-row]').forEach(function (tr) {
          const mult = Math.max(0.1, Number(tr.querySelector('[data-sec-mult]').value) || 1);
          ['basic', 'pro', 'business', 'enterprise'].forEach(function (pid) {
            const val = Math.round((prices[pid] || 0) * mult * 100) / 100;
            const td = tr.querySelector('[data-cell-plan="' + pid + '"]');
            if (td) td.textContent = '$' + KX.fmt(val);
          });
        });
      }

      pane.querySelectorAll('[data-plan-price], [data-sec-mult]').forEach(function (inp) {
        inp.oninput = recalcPreview;
      });

      document.getElementById('btnSavePricing').onclick = async function () {
        const planPrices = {};
        pane.querySelectorAll('[data-plan-price]').forEach(function (inp) {
          const pid = inp.getAttribute('data-plan-price');
          const val = Math.max(0, Number(inp.value) || 0);
          planPrices[pid] = val;
          const pObj = SAAS.plan(pid);
          if (pObj) pObj.monthlyUSD = val;
        });

        const sectorMults = {};
        pane.querySelectorAll('[data-sec-mult]').forEach(function (inp) {
          const sid = inp.getAttribute('data-sec-mult');
          const val = Math.max(0.1, Number(inp.value) || 1);
          sectorMults[sid] = val;
          const sObj = SAAS.sector(sid);
          if (sObj) sObj.mult = val;
        });

        await PDB.put('pset', {
          key: 'pricing_cfg',
          planPrices: planPrices,
          sectorMults: sectorMults,
          updatedAt: KX.now()
        });
        UI.toast('✅ تم حفظ أسعار الباقات ومضاعفات القطاعات بنجاح', 'success');
      };

      document.getElementById('btnResetPricing').onclick = async function () {
        const ok = await UI.confirm('استعادة جميع أسعار الباقات ومضاعفات القطاعات إلى القيم الافتراضية؟');
        if (!ok) return;
        await SAAS.resetPricingDefaults();
        UI.toast('↺ تمت استعادة الأسعار الافتراضية', 'success');
        tabPlans(pane);
      };
    }

    /* ============================================================
       TAB 4: Platform Owner Invoice Header & Bank Settings
       ============================================================ */
    async function tabSettings(pane) {
      const about = (await PDB.get('pset', 'about')) || {};
      const card = UI.el(
        '<div class="card">' +
          '<div class="card-title">⚙️ بيانات المنصة في الفواتير وعروض الأسعار</div>' +
          '<div class="form-grid">' +
            '<div class="form-group"><label>اسم المنصة التجاري</label><input class="form-control" id="ptCoName" value="' + KX.esc(about.name || 'Korvexa Cloud Platform') + '"></div>' +
            '<div class="form-group"><label>البريد الإلكتروني للفوترة</label><input class="form-control" id="ptCoEmail" value="' + KX.esc(about.email || '') + '"></div>' +
            '<div class="form-group"><label>رقم الهاتف / واتساب</label><input class="form-control" id="ptCoPhone" value="' + KX.esc(about.phone || '') + '"></div>' +
            '<div class="form-group"><label>الرقم الضريبي للمنصة</label><input class="form-control" id="ptCoVat" value="' + KX.esc(about.vatNo || '') + '"></div>' +
          '</div>' +
          '<div class="form-group" style="margin-top:10px;"><label>بيانات التحويل البنكي / المحافظ (تظهر أسفل الفواتير وعروض الأسعار)</label>' +
            '<input class="form-control" id="ptCoBank" value="' + KX.esc(about.bankInfo || '') + '" placeholder="مثال: البنك الأهلي المصري — حساب رقم ... / إنستاباي ...">' +
          '</div>' +
          '<div class="flex-row" style="margin-top:14px;"><button class="btn btn-primary" id="poSaveInfo">💾 حفظ بيانات الفوترة</button></div>' +
        '</div>'
      );
      pane.appendChild(card);

      document.getElementById('poSaveInfo').onclick = async function () {
        await PDB.put('pset', {
          key: 'about',
          name: document.getElementById('ptCoName').value.trim(),
          email: document.getElementById('ptCoEmail').value.trim(),
          phone: document.getElementById('ptCoPhone').value.trim(),
          vatNo: document.getElementById('ptCoVat').value.trim(),
          bankInfo: document.getElementById('ptCoBank').value.trim()
        });
        UI.toast('✅ تم حفظ بيانات المنصة للفواتير وعروض الأسعار', 'success');
      };
    }

    await loadTab('cloud_tenants');
  };
})();
