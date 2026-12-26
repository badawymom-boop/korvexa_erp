/* korvexa-cloud-sync.js — إدارة المزامنة السحابية الثنائية مع Supabase */
(function () {
  'use strict';

  const SB_URL = 'https://supabase.co';
  const SB_KEY = 'ضع_مفتاح_ANON_PUBLIC_هنا';
  const TABLE_NAME = 'korvexa_tenants_db';

  function isConfigured() {
    return typeof SB_KEY === 'string' && SB_KEY.startsWith('eyJ');
  }

  function resolveTenantId(explicitId) {
    if (explicitId && String(explicitId).trim()) {
      return String(explicitId).trim();
    }
    try {
      const sessionRaw = localStorage.getItem('kv_session') || localStorage.getItem('korvexa_session');
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        if (session.tenantId) return String(session.tenantId).trim();
        if (session.tenant_id) return String(session.tenant_id).trim();
      }
    } catch (e) {}

    return (
      localStorage.getItem('kv_active_tenant_id') ||
      localStorage.getItem('kv_saved_tenant_name') ||
      null
    );
  }

  window.KorvexaCloud = {
    isReady: function () {
      return isConfigured();
    },

    pushToCloud: async function (dbObj, explicitTenantId) {
      if (!isConfigured() || !dbObj || typeof dbObj !== 'object') {
        return { ok: false, reason: 'not_configured_or_invalid_payload' };
      }

      const tenantId = resolveTenantId(explicitTenantId);
      if (!tenantId) {
        return { ok: false, reason: 'missing_tenant_id' };
      }

      const companyName =
        (dbObj.settings && (dbObj.settings.companyName || dbObj.settings.name)) ||
        tenantId;

      try {
        const response = await fetch(`${SB_URL}/rest/v1/${TABLE_NAME}?on_conflict=tenant_id`, {
          method: 'POST',
          headers: {
            'apikey': SB_KEY,
            'Authorization': `Bearer ${SB_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify({
            tenant_id: tenantId,
            company_name: companyName,
            db_payload: dbObj,
            updated_at: new Date().toISOString()
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          return { ok: false, status: response.status, error: errorText };
        }

        return { ok: true, tenantId: tenantId };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    pullFromCloud: async function (explicitTenantId) {
      if (!isConfigured()) {
        return { ok: false, reason: 'not_configured', data: null };
      }

      const tenantId = resolveTenantId(explicitTenantId);
      if (!tenantId) {
        return { ok: false, reason: 'missing_tenant_id', data: null };
      }

      try {
        const url = `${SB_URL}/rest/v1/${TABLE_NAME}?tenant_id=eq.${encodeURIComponent(tenantId)}&select=tenant_id,company_name,db_payload,updated_at`;
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'apikey': SB_KEY,
            'Authorization': `Bearer ${SB_KEY}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          const errorText = await response.text();
          return { ok: false, status: response.status, error: errorText, data: null };
        }

        const rows = await response.json();
        if (!Array.isArray(rows) || rows.length === 0) {
          return { ok: true, found: false, data: null };
        }

        return {
          ok: true,
          found: true,
          tenantId: rows[0].tenant_id,
          companyName: rows[0].company_name,
          updatedAt: rows[0].updated_at,
          data: rows[0].db_payload
        };
      } catch (err) {
        return { ok: false, error: err.message, data: null };
      }
    }
  };
})();
