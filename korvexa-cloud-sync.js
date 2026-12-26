/* korvexa-cloud-sync.js v5.0 — المزامنة السحابية الفورية التلقائية (اتصال Online مباشر ومؤكد مع Supabase) */
(function () {
  'use strict';

  var DEFAULT_URL = 'https://cjflcipcmmfeihmegcwc.supabase.co';
  var DEFAULT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNqZmxjaXBjbW1mZWlobWVnY3djIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDE3OTIsImV4cCI6MjExMjk3Nzc5Mn0.8XYP1VVKa3c8XchExYe8u3diDCpfYeihhcLb9WFQTks';

  function getCloudCredentials() {
    var app = window.Korvexa || {};
    var s = (app.db && app.db.settings) || {};
    var url = (s.supabaseUrl || localStorage.getItem('kv_supabase_url') || DEFAULT_URL).trim();
    var savedKey = (s.supabaseKey || localStorage.getItem('kv_supabase_key') || '').trim();
    var key = (savedKey && savedKey.indexOf('eyJ') === 0 && savedKey.length > 120) ? savedKey : DEFAULT_ANON_KEY;
    return { url: url, key: key };
  }

  function isCloudConfigured() {
    var creds = getCloudCredentials();
    return creds.url.indexOf('https://') === 0 && creds.key.indexOf('eyJ') === 0 && creds.key.length > 120;
  }

  function getActiveTenantId() {
    try {
      var sess = JSON.parse(localStorage.getItem('kv_session') || '{}');
      if (sess.tenantId) return sess.tenantId;
      var sa = JSON.parse(localStorage.getItem('korvexa_saas_superadmin_v1') || '{}');
      if (sa.tenants && sa.tenants[0] && sa.tenants[0].id) return sa.tenants[0].id;
    } catch (e) {}
    return 'ten_default';
  }

  async function supabaseRequest(path, method, bodyObj) {
    var creds = getCloudCredentials();
    var url = creds.url.replace(/\/$/, '') + '/rest/v1/' + path;
    var headers = {
      'apikey': creds.key,
      'Authorization': 'Bearer ' + creds.key,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates,return=minimal'
    };
    var opts = { method: method || 'GET', headers: headers };
    if (bodyObj) opts.body = JSON.stringify(bodyObj);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error('HTTP_' + res.status);
    if (method === 'GET') return await res.json();
    return true;
  }

  function renderCloudStatusBadge() {
    var topBar = document.querySelector('.topbar-actions') || document.querySelector('.topbar') || document.querySelector('header');
    if (!topBar || document.getElementById('kvCloudSyncBadge')) return;
    var badge = document.createElement('span');
    badge.id = 'kvCloudSyncBadge';
    badge.style.cssText = 'display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:99px;font-size:.75rem;font-weight:800;cursor:pointer;white-space:nowrap;border:1px solid rgba(56,189,248,0.5);background:rgba(16,185,129,0.22);color:#fff;';
    badge.innerHTML = '⏳ جاري الاتصال...';
    badge.title = 'اضغط للمزامنة الفورية الآن';
    badge.onclick = function () {
      if (window.KorvexaCloud) {
        window.KorvexaCloud.pullFromCloud(true);
      }
    };
    topBar.insertBefore(badge, topBar.firstChild);
  }

  function updateBadgeState(stateText, isOnline) {
    var b = document.getElementById('kvCloudSyncBadge');
    if (!b) return;
    b.innerHTML = stateText;
    b.style.background = isOnline ? 'rgba(16,185,129,0.28)' : 'rgba(255,255,255,0.18)';
    b.style.borderColor = isOnline ? '#34D399' : 'rgba(255,255,255,0.35)';
  }

  function initCloudSyncLayer() {
    var app = window.Korvexa;
    if (!app || app._cloudSyncV5Done) return;
    app._cloudSyncV5Done = true;

    var isPushing = false;
    var pendingPush = false;
    var lastPushTime = 0;
    var lastRemoteTimestamp = '';

    window.KorvexaCloud = {
      pushToCloud: async function (dbObj) {
        if (!isCloudConfigured() || !dbObj) {
          updateBadgeState('💾 وضع محلي', false);
          return;
        }
        if (isPushing) { pendingPush = true; return; }

        isPushing = true;
        var tenantId = getActiveTenantId();
        var compName = (dbObj.settings && dbObj.settings.companyName) || 'Korvexa Tenant';
        updateBadgeState('⏳ جاري الرفع...', true);

        try {
          lastPushTime = Date.now();
          var nowIso = new Date().toISOString();
          await supabaseRequest('korvexa_tenants_db', 'POST', {
            tenant_id: tenantId,
            company_name: compName,
            db_payload: dbObj,
            updated_at: nowIso
          });
          lastRemoteTimestamp = nowIso;
          updateBadgeState('🟢 Online • متزامن ✔', true);
        } catch (err) {
          updateBadgeState('💾 وضع محلي', false);
        } finally {
          isPushing = false;
          if (pendingPush) {
            pendingPush = false;
            window.KorvexaCloud.pushToCloud(app.db);
          }
        }
      },

      pullFromCloud: async function (manualTrigger) {
        if (!isCloudConfigured()) {
          updateBadgeState('💾 وضع محلي', false);
          return;
        }
        if (isPushing) return;
        if (!manualTrigger && (Date.now() - lastPushTime < 3000)) return;

        var tenantId = getActiveTenantId();
        try {
          var rows = await supabaseRequest('korvexa_tenants_db?tenant_id=eq.' + encodeURIComponent(tenantId) + '&select=db_payload,updated_at', 'GET');
          updateBadgeState('🟢 Online • متزامن ✔', true);

          if (rows && rows.length > 0 && rows[0].db_payload) {
            var remoteUpdated = rows[0].updated_at || '';
            if (manualTrigger || (remoteUpdated && remoteUpdated !== lastRemoteTimestamp)) {
              lastRemoteTimestamp = remoteUpdated;
              app.db = rows[0].db_payload;
              if (typeof origSaveDB === 'function') origSaveDB.call(app, true);

              var activeTag = document.activeElement ? document.activeElement.tagName : '';
              var isTyping = (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT');
              if (!isTyping) app.navigate(localStorage.getItem('kv_last_route') || 'dashboard');
              if (manualTrigger) app.toast('🟢 متصل بالسحابة وتم تحديث البيانات');
            }
          } else if (app.db) {
            await window.KorvexaCloud.pushToCloud(app.db);
          }
        } catch (err) {
          updateBadgeState('💾 وضع محلي', false);
        }
      }
    };

    var origSaveDB = app.saveDB ? app.saveDB.bind(app) : null;
    app.saveDB = function (silent) {
      if (origSaveDB) origSaveDB(silent);
      if (app.db && app.db.settings) {
        if (app.db.settings.supabaseUrl) localStorage.setItem('kv_supabase_url', app.db.settings.supabaseUrl);
        if (app.db.settings.supabaseKey && app.db.settings.supabaseKey.indexOf('eyJ') === 0) {
          localStorage.setItem('kv_supabase_key', app.db.settings.supabaseKey);
        }
      }
      window.KorvexaCloud.pushToCloud(app.db);
    };

    setTimeout(function () {
      renderCloudStatusBadge();
      window.KorvexaCloud.pullFromCloud(false);
      setInterval(function () { window.KorvexaCloud.pullFromCloud(false); }, 6000);
    }, 450);
  }

  initCloudSyncLayer();
})();
