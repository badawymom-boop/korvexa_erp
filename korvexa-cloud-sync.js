/* korvexa-cloud-sync.js v4.0 — المزامنة السحابية الذكية (إصلاح تلقائي للمفتاح + إيقاف تكرار أخطاء 401) */
(function () {
  'use strict';

  var FULL_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNqZmxjaXBjbW1mZWlobWVnY3djIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDE3OTIsImV4cCI6MjExMjk3Nzc5Mn0.8XYP1VVKa3c8XchExYe8u3diDCpfYeihhcLb9WFQTks';
  var DEFAULT_URL = 'https://cjflcipcmmfeihmegcwc.supabase.co/rest/v1/';

  function getCloudCredentials() {
    var app = window.Korvexa || {};
    var s = (app.db && app.db.settings) || {};
    var url = (s.supabaseUrl || localStorage.getItem('kv_supabase_url') || DEFAULT_URL).trim();
    var rawKey = (s.supabaseKey || localStorage.getItem('kv_supabase_key') || FULL_ANON_KEY).trim();

    // إصلاح تلقائي إذا تم لصق الجزء الأخير فقط من المفتاح في الإعدادات
    if (rawKey.indexOf('E3OTc0MDE3') === 0) {
      rawKey = FULL_ANON_KEY;
    }
    return { url: url, key: rawKey };
  }

  function isCloudConfigured() {
    var creds = getCloudCredentials();
    return creds.url.indexOf('https://') === 0 && creds.key.indexOf('eyJ') === 0 && creds.key.length > 100;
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
    badge.style.cssText = 'display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;font-size:.73rem;font-weight:800;cursor:pointer;white-space:nowrap;border:1px solid rgba(255,255,255,0.35);background:rgba(255,255,255,0.18);color:#fff;';
    badge.innerHTML = '☁️ سحابي جاهز';
    badge.title = 'اضغط للمزامنة الفورية الآن';
    badge.onclick = function () {
      if (window.KorvexaCloud) {
        window.KorvexaCloud.resetAuthBlock();
        window.KorvexaCloud.pullFromCloud(true);
      }
    };
    topBar.insertBefore(badge, topBar.firstChild);
  }

  function updateBadgeState(stateText) {
    var b = document.getElementById('kvCloudSyncBadge');
    if (b) b.innerHTML = stateText;
  }

  function initCloudSyncLayer() {
    var app = window.Korvexa;
    if (!app || app._cloudSyncV4Done) return;
    app._cloudSyncV4Done = true;

    var isPushing = false;
    var pendingPush = false;
    var lastPushTime = 0;
    var lastRemoteTimestamp = '';
    var authBlocked = false; // إيقاف التكرار التلقائي عند خطأ 401 لتجنب إزعاج الكونسول

    window.KorvexaCloud = {
      resetAuthBlock: function () { authBlocked = false; },

      pushToCloud: async function (dbObj) {
        if (!isCloudConfigured() || !dbObj || authBlocked) return;
        if (isPushing) { pendingPush = true; return; }

        isPushing = true;
        var tenantId = getActiveTenantId();
        var compName = (dbObj.settings && dbObj.settings.companyName) || 'Korvexa Tenant';
        updateBadgeState('⏳ جاري المزامنة...');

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
          updateBadgeState('☁️ سحابي متصل ✔');
        } catch (err) {
          if (String(err.message).indexOf('401') !== -1) authBlocked = true;
          updateBadgeState('💾 محفوظ محلياً');
        } finally {
          isPushing = false;
          if (pendingPush && !authBlocked) {
            pendingPush = false;
            window.KorvexaCloud.pushToCloud(app.db);
          }
        }
      },

      pullFromCloud: async function (manualTrigger) {
        if (!isCloudConfigured() || isPushing || authBlocked) return;
        if (!manualTrigger && (Date.now() - lastPushTime < 3000)) return;

        var tenantId = getActiveTenantId();
        try {
          var rows = await supabaseRequest('korvexa_tenants_db?tenant_id=eq.' + encodeURIComponent(tenantId) + '&select=db_payload,updated_at', 'GET');
          if (rows && rows.length > 0 && rows[0].db_payload) {
            var remoteUpdated = rows[0].updated_at || '';
            if (manualTrigger || (remoteUpdated && remoteUpdated !== lastRemoteTimestamp)) {
              lastRemoteTimestamp = remoteUpdated;
              app.db = rows[0].db_payload;
              if (typeof origSaveDB === 'function') origSaveDB.call(app, true);
              updateBadgeState('☁️ سحابي متصل ✔');

              var activeTag = document.activeElement ? document.activeElement.tagName : '';
              var isTyping = (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT');
              if (!isTyping) app.navigate(localStorage.getItem('kv_last_route') || 'dashboard');
              if (manualTrigger) app.toast('☁️ تم تحديث البيانات من السحابة بنجاح');
            }
          } else if (app.db) {
            await window.KorvexaCloud.pushToCloud(app.db);
          }
        } catch (err) {
          if (String(err.message).indexOf('401') !== -1) authBlocked = true;
          updateBadgeState('💾 وضع محلي نشط');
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
      if (isCloudConfigured()) {
        window.KorvexaCloud.pullFromCloud(false);
        setInterval(function () { window.KorvexaCloud.pullFromCloud(false); }, 8000);
      }
    }, 500);
  }

  initCloudSyncLayer();
})();
