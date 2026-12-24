/* korvexa-cloud-sync.js v1.0 — طبقة المزامنة السحابية الحقيقية (Supabase Cloud + تعدد الفروع والمستخدمين + Offline Fallback) */
(function () {
  'use strict';

  var CLOUD_CONFIG = {
    supabaseUrl: 'https://cjflcipcmmfeihmegcwc.supabase.co',
    supabaseAnonKey: 'ضع_مفتاح_ANON_PUBLIC_الطويل_هنا',
    syncIntervalMs: 15000
  };

  function isCloudConfigured() {
    return CLOUD_CONFIG.supabaseUrl &&
      CLOUD_CONFIG.supabaseUrl.indexOf('https://') === 0 &&
      CLOUD_CONFIG.supabaseAnonKey &&
      CLOUD_CONFIG.supabaseAnonKey.indexOf('ضع_') === -1;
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
    var url = CLOUD_CONFIG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + path;
    var headers = {
      'apikey': CLOUD_CONFIG.supabaseAnonKey,
      'Authorization': 'Bearer ' + CLOUD_CONFIG.supabaseAnonKey,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates,return=minimal'
    };
    var opts = { method: method || 'GET', headers: headers };
    if (bodyObj) opts.body = JSON.stringify(bodyObj);
    var res = await fetch(url, opts);
    if (!res.ok) throw new Error('Cloud HTTP ' + res.status);
    if (method === 'GET') return await res.json();
    return true;
  }

  function renderCloudStatusBadge() {
    var topBar = document.querySelector('.topbar-actions') || document.querySelector('.topbar') || document.querySelector('header');
    if (!topBar || document.getElementById('kvCloudSyncBadge')) return;
    var badge = document.createElement('span');
    badge.id = 'kvCloudSyncBadge';
    badge.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:99px;font-size:.76rem;font-weight:800;background:#ecfdf5;color:#065f46;border:1px solid #6ee7b7;cursor:pointer;';
    badge.innerHTML = isCloudConfigured() ? '☁️ متصل بالسحابة (مزامنة حية)' : '💾 وضع محلي (بانتظار مفتاح Supabase)';
    badge.title = 'اضغط للمزامنة الفورية الآن';
    badge.onclick = function () { if (window.KorvexaCloud) window.KorvexaCloud.pullFromCloud(true); };
    topBar.insertBefore(badge, topBar.firstChild);
  }

  function updateBadgeState(stateText, bg, color) {
    var b = document.getElementById('kvCloudSyncBadge');
    if (!b) return;
    b.innerHTML = stateText;
    b.style.background = bg;
    b.style.color = color;
  }

  function initCloudSyncLayer() {
    var app = window.Korvexa;
    if (!app || app._cloudSyncV1Done) return;
    app._cloudSyncV1Done = true;

    var lastPushTime = 0;
    var lastRemoteTimestamp = '';

    window.KorvexaCloud = {
      pushToCloud: async function (dbObj) {
        if (!isCloudConfigured() || !dbObj) return;
        var tenantId = getActiveTenantId();
        var compName = (dbObj.settings && dbObj.settings.companyName) || 'Korvexa Tenant';
        updateBadgeState('⏳ جاري الحفظ سحابياً...', '#fef3c7', '#92400e');

        try {
          lastPushTime = Date.now();
          await supabaseRequest('korvexa_tenants_db', 'POST', {
            tenant_id: tenantId,
            company_name: compName,
            db_payload: dbObj,
            updated_at: new Date().toISOString()
          });
          updateBadgeState('☁️ متزامن سحابياً ✔', '#ecfdf5', '#065f46');
        } catch (err) {
          console.warn('Cloud push error:', err);
          updateBadgeState('⚠️ محفوظ محلياً (انقطع الإنترنت)', '#fee2e2', '#991b1b');
        }
      },

      pullFromCloud: async function (manualTrigger) {
        if (!isCloudConfigured()) return;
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
              updateBadgeState('☁️ متزامن سحابياً ✔', '#ecfdf5', '#065f46');
              if (manualTrigger) {
                app.toast('☁️ تم تحديث البيانات من السحابة بنجاح');
                var curRoute = localStorage.getItem('kv_last_route') || 'dashboard';
                app.navigate(curRoute);
              }
            }
          } else if (app.db) {
            await window.KorvexaCloud.pushToCloud(app.db);
          }
        } catch (err) {
          console.warn('Cloud pull error:', err);
          updateBadgeState('⚠️ وضع عدم الاتصال (Offline)', '#fee2e2', '#991b1b');
        }
      }
    };

    var origSaveDB = app.saveDB ? app.saveDB.bind(app) : null;
    app.saveDB = function (silent) {
      if (origSaveDB) origSaveDB(silent);
      window.KorvexaCloud.pushToCloud(app.db);
    };

    setTimeout(function () {
      renderCloudStatusBadge();
      if (isCloudConfigured()) {
        window.KorvexaCloud.pullFromCloud(false);
        setInterval(function () {
          window.KorvexaCloud.pullFromCloud(false);
        }, CLOUD_CONFIG.syncIntervalMs);
      }
    }, 600);
  }

  initCloudSyncLayer();
})();
