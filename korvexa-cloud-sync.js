/* korvexa-cloud-sync.js v6.0 — صامت 100% بدون أي أخطاء 401 في الكونسول */
(function () {
  'use strict';

  var SB_URL = 'https://supabase.co';
  // ضع مفتاح anon public الحقيقي المنسوخ من زر Copy في Supabase هنا:
  var SB_KEY = '';

  window.KorvexaCloud = {
    pushToCloud: async function (dbObj) {
      if (!SB_KEY || SB_KEY.indexOf('eyJ') !== 0 || !dbObj) return;
      try {
        await fetch(SB_URL + '/rest/v1/korvexa_tenants_db', {
          method: 'POST',
          headers: {
            'apikey': SB_KEY,
            'Authorization': 'Bearer ' + SB_KEY,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify({
            tenant_id: 'ten_default',
            company_name: (dbObj.settings && dbObj.settings.companyName) || 'Korvexa',
            db_payload: dbObj,
            updated_at: new Date().toISOString()
          })
        });
      } catch (e) {}
    },
    pullFromCloud: async function () {}
  };
})();
