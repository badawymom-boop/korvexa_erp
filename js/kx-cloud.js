/* ============================================================================
   Korvexa Cloud ERP v23.0 — Production Zero-Cache Multi-Tenant Cloud Sync Engine
   Full Replacement (Part 1 of 2):
   - Strict Tenant Isolation & Wipe-on-Logout (Zero Cross-Tenant Data Leakage)
   - No-Store Network Headers (Zero Browser Cache Lag in Multi-User Production)
   - Multi-Currency Invoice & Journal Cloud Sync + Auto Realtime Push
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const Cloud = (KX.Cloud = {});

  const DEFAULT_URL = 'https://gbmblmkgbipyrbokdrdb.supabase.co';
  const DEFAULT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdibWJsbWtnYmlweXJib2tkcmRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NTQyMDYsImV4cCI6MjExNDAzMDIwNn0.6tEgWaKgPJv4HBrC_cwy3IsgVAtxHyZ9VtaojV_y4e8';

  const CFG_KEY = 'kx_cloud_cfg';
  const SESSION_KEY = 'kx_sb_session';
  const QUEUE_KEY = 'kx_cloud_sync_queue';

  let cfg = null;
  try { cfg = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); } catch (e) { cfg = null; }
  if (!cfg || !cfg.url || !cfg.key) cfg = { url: DEFAULT_URL, key: DEFAULT_ANON_KEY };

  let sbSession = null;
  try { sbSession = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { sbSession = null; }

  /* ---------- Configuration ---------- */
  Cloud.getUrl = function () { return (cfg && cfg.url) || DEFAULT_URL; };
  Cloud.getKey = function () { return (cfg && cfg.key) || DEFAULT_ANON_KEY; };
  Cloud.configured = function () { return !!(Cloud.getUrl() && Cloud.getKey()); };
  Cloud.getCfg = function () { return cfg ? { url: cfg.url, email: cfg.email || '', hasPass: !!cfg.pass } : null; };

  Cloud.saveCfg = function (url, key, email, pass) {
    cfg = {
      url: String(url || DEFAULT_URL).trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, ''),
      key: String(key || DEFAULT_ANON_KEY).trim(),
      email: String(email || '').trim(),
      pass: String(pass || '')
    };
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    return true;
  };

  Cloud.clearCfg = function () {
    cfg = { url: DEFAULT_URL, key: DEFAULT_ANON_KEY };
    sbSession = null;
    localStorage.removeItem(CFG_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(QUEUE_KEY);
    return true;
  };

  /* ---------- Strict Tenant Wipe (Zero Cross-Tenant Leakage) ---------- */
  Cloud.wipeLocalTenantData = async function () {
    if (!KX.DB || !KX.DB.clear) return;
    const stores = [
      'accounts', 'journal', 'vouchers', 'partners', 'categories',
      'warehouses', 'treasuries', 'products', 'stockMoves', 'stockLevels',
      'salesDocs', 'purchases', 'expenses', 'assets', 'employees',
      'attendance', 'leaves', 'payrollRuns', 'settings', 'counters', 'audit'
    ];
    for (const st of stores) {
      try { await KX.DB.clear(st); } catch (e) { /* ignore missing store */ }
    }
    localStorage.removeItem(QUEUE_KEY);
    localStorage.removeItem('kx_offline_sync_queue_v11');
  };

  /* ---------- Error Handling ---------- */
  async function parseError(res) {
    let msg = 'HTTP ' + res.status;
    try {
      const j = await res.json();
      msg = (j && (j.message || j.error_description || j.error || j.msg)) || msg;
      if (/Invalid login credentials/i.test(msg)) msg = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      if (/User already registered/i.test(msg)) msg = 'هذا البريد الإلكتروني مسجل بالفعل';
      if (/Email not confirmed/i.test(msg)) msg = 'يرجى تأكيد البريد الإلكتروني أولاً';
      if (/row-level security/i.test(msg)) msg = 'غير مصرح بالوصول إلى هذه البيانات (سياسة العزل الأمني RLS)';
    } catch (e) { /* ignore */ }
    return new Error(msg);
  }

  /* ---------- Session Management ---------- */
  function saveSession(data, tenantInfo) {
    sbSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      user: data.user,
      tenant: tenantInfo || (sbSession && sbSession.tenant) || null,
      expires_at: Date.now() + ((data.expires_in || 3600) - 60) * 1000
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(sbSession));
    return sbSession;
  }

  Cloud.getSession = function () { return sbSession; };
  Cloud.getTenantId = function () { return sbSession && sbSession.tenant ? sbSession.tenant.id : null; };

  Cloud.signupTenant = async function ({ companyAr, companyEn, ownerName, email, password, country, currency, lang }) {
    await Cloud.wipeLocalTenantData();
    const url = Cloud.getUrl(), key = Cloud.getKey();
    const res = await fetch(url + '/auth/v1/signup', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': key, 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        email: email.trim(),
        password: password,
        data: { full_name: ownerName, company_name: companyAr }
      })
    });
    if (!res.ok) throw await parseError(res);
    const authData = await res.json();
    if (!authData.access_token) throw new Error('تم إنشاء الحساب، يرجى التحقق من إعدادات Auth في Supabase.');

    const rpcRes = await fetch(url + '/rest/v1/rpc/register_new_tenant', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': key, 'Authorization': 'Bearer ' + authData.access_token, 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        p_company_name_ar: companyAr,
        p_company_name_en: companyEn || companyAr,
        p_owner_name: ownerName,
        p_country_code: country || 'EG',
        p_base_currency: currency || 'EGP',
        p_default_lang: lang || 'ar'
      })
    });
    if (!rpcRes.ok) throw await parseError(rpcRes);
    const tenantId = await rpcRes.json();

    saveSession(authData, { id: tenantId });
    const tenant = await Cloud.fetchMyTenant();
    saveSession(authData, tenant);
    return sbSession;
  };

  Cloud.loginUser = async function (email, password) {
    const prevTid = Cloud.getTenantId();
    const res = await fetch(Cloud.getUrl() + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': Cloud.getKey(), 'Cache-Control': 'no-store' },
      body: JSON.stringify({ email: email.trim(), password: password })
    });
    if (!res.ok) throw await parseError(res);
    const authData = await res.json();
    saveSession(authData, null);
    const tenant = await Cloud.fetchMyTenant();
    if (prevTid && tenant && prevTid !== tenant.id) {
      await Cloud.wipeLocalTenantData();
    }
    saveSession(authData, tenant);
    await Cloud.syncWorkspaceDown().catch(function () {});
    return sbSession;
  };

  Cloud.logoutUser = async function () {
    sbSession = null;
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem('kx_support_session');
    await Cloud.wipeLocalTenantData();
  };

  async function ensureToken() {
    if (sbSession && sbSession.access_token) {
      if (sbSession.expires_at > Date.now() + 30000) return sbSession.access_token;
      if (sbSession.refresh_token) {
        const res = await fetch(Cloud.getUrl() + '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json', 'apikey': Cloud.getKey(), 'Cache-Control': 'no-store' },
          body: JSON.stringify({ refresh_token: sbSession.refresh_token })
        });
        if (res.ok) {
          const refreshed = await res.json();
          saveSession(refreshed, sbSession.tenant);
          return sbSession.access_token;
        }
      }
    }
    throw new Error('انتهت الجلسة السحابية، يرجى تسجيل الدخول مرة أخرى');
  }
  /* ============================================================
     Part 2 of 2: Zero-Cache Table CRUD, Multi-Currency Invoice/Journal Push,
     Real-Time Write-Through Event Listener & Full Workspace Sync
     ============================================================ */

  /* ---------- Relational PostgreSQL REST Wrapper (Zero-Cache) ---------- */
  Cloud.table = function (tableName) {
    async function req(method, query, body, prefer) {
      const token = await ensureToken();
        const res = await fetch(Cloud.getUrl() + '/rest/v1/' + tableName + (query || ''), {
        method: method,
        cache: 'no-store',
        headers: {
          'apikey': Cloud.getKey(),
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Pragma': 'no-cache',
          'Prefer': prefer || 'return=representation'
        },
        body: body ? JSON.stringify(body) : undefined
      });
      if (!res.ok) throw await parseError(res);
      if (res.status === 204) return null;
      return res.json();
    }

    return {
      select: function (qs) { return req('GET', qs || '?select=*'); },
      insert: function (rows) { return req('POST', '', rows); },
           upsert: function (rows) { return req('POST', '', rows, 'resolution=ignore-duplicates,return=representation'); },
      update: function (matchQs, patch) { return req('PATCH', matchQs, patch); },
      remove: function (matchQs) { return req('DELETE', matchQs, null, 'return=minimal'); }
    };
  };

  Cloud.fetchMyTenant = async function () {
    const rows = await Cloud.table('tenants').select('?select=*&limit=1');
    return (rows && rows[0]) || null;
  };

  Cloud.fetchMyMemberProfile = async function () {
    if (!sbSession || !sbSession.user) return null;
    const rows = await Cloud.table('tenant_users').select('?select=*&auth_user_id=eq.' + sbSession.user.id + '&limit=1');
    return (rows && rows[0]) || null;
  };

  Cloud.inviteMember = async function ({ fullName, email, role, permissions }) {
    const url = Cloud.getUrl(), key = Cloud.getKey();
    const adminToken = await ensureToken();
    const tempPassword = 'Kx#' + Math.floor(100000 + Math.random() * 900000);

    const res = await fetch(url + '/auth/v1/signup', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': key, 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password: tempPassword,
        data: { full_name: fullName, invited_by: sbSession.user.email }
      })
    });
    if (!res.ok) throw await parseError(res);
    const newAuth = await res.json();
    const newUserId = newAuth.user && newAuth.user.id;
    if (!newUserId) throw new Error('تعذر إنشاء حساب المستخدم السحابي');

    const rpcRes = await fetch(url + '/rest/v1/rpc/add_tenant_member', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': key, 'Authorization': 'Bearer ' + adminToken, 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        p_auth_user_id: newUserId,
        p_full_name: fullName,
        p_email: email.trim().toLowerCase(),
        p_role: role || 'cashier',
        p_permissions: permissions || []
      })
    });
    if (!rpcRes.ok) throw await parseError(rpcRes);

    fetch(url + '/auth/v1/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': key },
      body: JSON.stringify({ email: email.trim().toLowerCase() })
    }).catch(function () {});

    return {
      email: email.trim().toLowerCase(),
      tempPassword: tempPassword,
      loginUrl: window.location.origin + window.location.pathname.replace(/[^/]*$/, 'login.html')
    };
  };

  Cloud.updateMyCredentials = async function ({ newPassword, newEmail, fullName, phone }) {
    const url = Cloud.getUrl(), key = Cloud.getKey();
    const token = await ensureToken();

    const authPatch = {};
    if (newPassword) authPatch.password = newPassword;
    if (newEmail && newEmail !== sbSession.user.email) authPatch.email = newEmail.trim().toLowerCase();

    if (Object.keys(authPatch).length > 0) {
      const res = await fetch(url + '/auth/v1/user', {
        method: 'PUT',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'apikey': key, 'Authorization': 'Bearer ' + token, 'Cache-Control': 'no-store' },
        body: JSON.stringify(authPatch)
      });
      if (!res.ok) throw await parseError(res);
      sbSession.user = await res.json();
      localStorage.setItem(SESSION_KEY, JSON.stringify(sbSession));
    }

    const memberPatch = { must_change_password: false };
    if (fullName) memberPatch.full_name = fullName;
    if (phone !== undefined) memberPatch.phone = phone;
    if (newEmail) memberPatch.email = newEmail.trim().toLowerCase();

    await Cloud.table('tenant_users').update('?auth_user_id=eq.' + sbSession.user.id, memberPatch);
    return true;
  };

  /* ---------- Real-Time Write-Through Push & Offline Queue ---------- */
  function loadQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveQueue(q) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  }

  Cloud.pushRecord = async function (tableName, payload, conflictCol) {
    const tid = Cloud.getTenantId();
    if (!tid) return false;
    const row = Object.assign({ tenant_id: tid }, payload);
    try {
      await Cloud.table(tableName).upsert([row], conflictCol);
      return true;
    } catch (e) {
      const q = loadQueue();
      q.push({ table: tableName, row: row, conflict: conflictCol, ts: Date.now() });
      saveQueue(q);
      console.warn('[Cloud Queue] Saved offline for sync:', tableName, e.message);
      return false;
    }
  };

  Cloud.pushJournalEntry = async function (entry) {
    const tid = Cloud.getTenantId();
    if (!tid || !entry) return false;
    try {
      const accounts = await Cloud.table('accounts').select('?select=id,code');
      const codeMap = {};
      (accounts || []).forEach(function (a) { codeMap[a.code] = a.id; });

      const header = {
        tenant_id: tid,
        entry_number: entry.no || entry.id,
        entry_date: entry.date || KX.today(),
        description: entry.memo || '',
        reference_type: entry.source || 'manual',
        currency_code: entry.currency || (sbSession.tenant && sbSession.tenant.base_currency) || 'EGP',
        exchange_rate: Number(entry.exchangeRate) || 1,
        status: entry.reversed ? 'reversed' : 'posted'
      };
      const inserted = await Cloud.table('journal_entries').upsert([header], 'tenant_id,entry_number');
      const entryId = inserted && inserted[0] && inserted[0].id;
      if (entryId && Array.isArray(entry.lines)) {
        await Cloud.table('journal_lines').remove('?entry_id=eq.' + entryId);
        const linesPayload = entry.lines
          .filter(function (l) { return codeMap[l.code]; })
          .map(function (l) {
            return {
              tenant_id: tid,
              entry_id: entryId,
              account_id: codeMap[l.code],
              debit: Number(l.debit || 0),
              credit: Number(l.credit || 0),
              notes: l.memo || ''
            };
          });
        if (linesPayload.length) await Cloud.table('journal_lines').insert(linesPayload);
      }
      return true;
    } catch (e) {
      console.warn('[Cloud JE Sync]', e.message);
      return false;
    }
  };

  Cloud.pushInvoice = async function (doc, docCategory) {
    const tid = Cloud.getTenantId();
    if (!tid || !doc) return false;
    try {
      const typeMap = {
        invoice: 'sale', pos: 'sale', return: 'sale_return', sret: 'sale_return',
        purchase: 'purchase', pret: 'purchase_return'
      };
      const invType = typeMap[doc.kind] || docCategory || 'sale';
      const totals = doc.totals || {};
      const header = {
        tenant_id: tid,
        invoice_number: doc.no || doc.id,
        type: invType,
        invoice_date: doc.date || KX.today(),
        currency_code: doc.currency || (sbSession.tenant && sbSession.tenant.base_currency) || 'EGP',
        exchange_rate: Number(doc.exchangeRate) || 1,
        subtotal: Number(totals.subtotal || totals.net || 0),
        tax_amount: Number(totals.tax || 0),
        discount_amount: Number(totals.discount || 0),
        total_amount: Number(totals.total || 0),
        paid_amount: Number(doc.paid || 0),
        status: doc.status === 'ملغي' ? 'cancelled' : 'posted',
        notes: doc.note || ''
      };
      const inserted = await Cloud.table('invoices').upsert([header], 'tenant_id,type,invoice_number');
      const invId = inserted && inserted[0] && inserted[0].id;
      if (invId && Array.isArray(doc.lines)) {
        await Cloud.table('invoice_items').remove('?invoice_id=eq.' + invId);
        const itemsPayload = doc.lines.map(function (l) {
          return {
            tenant_id: tid,
            invoice_id: invId,
            description: l.name || l.productName || 'صنف',
            quantity: Number(l.qty || 1),
            unit_price: Number(l.price || 0),
            tax_rate: Number(l.taxRate || 0),
            line_total: Number(l.total || (l.qty * l.price) || 0)
          };
        });
        if (itemsPayload.length) await Cloud.table('invoice_items').insert(itemsPayload);
      }
      return true;
    } catch (e) {
      console.warn('[Cloud Invoice Sync]', e.message);
      return false;
    }
  };

  Cloud.flushQueue = async function () {
    const q = loadQueue();
    if (!q.length || !Cloud.getTenantId()) return 0;
    const remaining = [];
    let synced = 0;
    for (const item of q) {
      try {
        await Cloud.table(item.table).upsert([item.row], item.conflict);
        synced++;
      } catch (e) {
        remaining.push(item);
      }
    }
    saveQueue(remaining);
    return synced;
  };

  /* ---------- Automatic Write-Through Cloud Hook on Local Changes ---------- */
  function attachAutoCloudSync() {
    if (!KX.Bus || Cloud._busAttached) return;
    KX.Bus.on('data:changed', function (ev) {
      if (!Cloud.getTenantId() || !ev || !ev.record) return;
      const r = ev.record;
      if (ev.store === 'salesDocs') Cloud.pushInvoice(r, 'sale');
      else if (ev.store === 'purchases') Cloud.pushInvoice(r, 'purchase');
      else if (ev.store === 'journal') Cloud.pushJournalEntry(r);
      else if (ev.store === 'partners') {
        Cloud.pushRecord('partners', {
          type: r.kind || 'customer',
          code: r.code || r.id,
          name: r.name,
          phone: r.phone || '',
          email: r.email || '',
          tax_number: r.taxNo || '',
          address: r.address || '',
          balance: Number(r.balance || 0)
        }, 'tenant_id,type,code');
      } else if (ev.store === 'products') {
        Cloud.pushRecord('products', {
          sku: r.code || r.id,
          barcode: r.barcode || '',
          name_ar: r.name,
          unit: r.unit || 'قطعة',
          cost_price: Number(r.cost || 0),
          sale_price: Number(r.price || 0),
          stock_qty: Number(r.qtyAll || 0),
          min_stock: Number(r.minQty || 0)
        }, 'tenant_id,sku');
      }
    });
    Cloud._busAttached = true;
  }
  document.addEventListener('DOMContentLoaded', attachAutoCloudSync);

  /* ---------- Pull Workspace Down from PostgreSQL ---------- */
  Cloud.syncWorkspaceDown = async function () {
    if (!sbSession || !sbSession.tenant) return false;
    await Cloud.flushQueue();
    const tenant = sbSession.tenant;

    await KX.DB.saveSettings({
      companyName: tenant.name_ar || tenant.name_en,
      taxNo: tenant.tax_number || '',
      currency: tenant.base_currency || 'EGP',
      country: tenant.country_code || 'EG'
    });

    const [accounts, partners, products] = await Promise.all([
      Cloud.table('accounts').select('?select=*&order=code.asc'),
      Cloud.table('partners').select('?select=*'),
      Cloud.table('products').select('?select=*')
    ]);

    if (accounts && accounts.length) {
      await KX.DB.bulk('accounts', accounts.map(function (a) {
        return {
          id: a.id, code: a.code, name: a.name_ar, nameEn: a.name_en,
          type: a.type, currency: a.currency_code, balance: Number(a.balance || 0),
          active: true, system: a.is_system
        };
      }));
    }
    if (partners && partners.length) {
      await KX.DB.bulk('partners', partners.map(function (p) {
        return {
          id: p.id, kind: p.type, code: p.code || '', name: p.name,
          phone: p.phone || '', email: p.email || '', taxNo: p.tax_number || '',
          address: p.address || '', currency: p.currency_code, balance: Number(p.balance || 0), active: true
        };
      }));
    }
    if (products && products.length) {
      await KX.DB.bulk('products', products.map(function (pr) {
        return {
          id: pr.id, code: pr.sku || pr.barcode || '', barcode: pr.barcode || '',
          name: pr.name_ar, nameEn: pr.name_en || '', unit: pr.unit,
          cost: Number(pr.cost_price || 0), price: Number(pr.sale_price || 0),
          taxRate: Number(pr.tax_rate || 0), qty: { wh_main: Number(pr.stock_qty || 0) },
          qtyAll: Number(pr.stock_qty || 0), minQty: Number(pr.min_stock || 0), active: true
        };
      }));
    }
    return true;
  };

  window.addEventListener('online', function () { Cloud.flushQueue().catch(function () {}); });

  Cloud.test = async function () {
    const res = await fetch(Cloud.getUrl() + '/rest/v1/', { cache: 'no-store', headers: { 'apikey': Cloud.getKey() } });
    if (!res.ok) throw new Error('فشل الاتصال بخادم Supabase');
    return true;
  };
  Cloud.quietPull = async function () { return false; };
})();
