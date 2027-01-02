/* ============================================================================
   Korvexa Cloud ERP v22.1 — Dynamic Plan Quota (1 Base User + Paid Add-ons),
   Unified Support PIN & Unlimited Treasuries/Banks
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const UI = KX.UI;
  const Support = (KX.Support = {});

  Support.getAccountNo = function () {
    const sb = KX.Cloud && KX.Cloud.getSession ? KX.Cloud.getSession() : null;
    const rawSess = JSON.parse(localStorage.getItem(KX.SESSION_KEY) || 'null');
    if (sb && sb.tenant) {
      return sb.tenant.account_no || ('KX-' + sb.tenant.id.slice(0, 6).toUpperCase());
    }
    if (rawSess && rawSess.tenantCode) return rawSess.tenantCode;
    if (KX.session && KX.session.tenantCode) return KX.session.tenantCode;
    return 'KX-1001';
  };

  Support.getLivePin = function () {
    const accNo = Support.getAccountNo();
    if (KX.getSupportPinData) {
      return KX.getSupportPinData(accNo);
    }
    const slot = Math.floor(Date.now() / 600000);
    const seed = accNo + '|KORVEXA_SUPPORT_V22|' + slot;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const code = String(1000 + (Math.abs(h) % 9000));
    const remMs = 600000 - (Date.now() % 600000);
    const mm = String(Math.floor(remMs / 60000)).padStart(2, '0');
    const ss = String(Math.floor((remMs % 60000) / 1000)).padStart(2, '0');
    return { accountNo: accNo, pin: code, remainingText: '(' + mm + ':' + ss + ')' };
  };

  Support.checkSupportModeBanner = function () {
    const raw = localStorage.getItem('kx_support_session');
    const banner = document.getElementById('supportModeBanner');
    if (!raw || !banner) return;

    let info = null;
    try { info = JSON.parse(raw); } catch (e) { return; }
    if (!info || !info.tenantId) return;

    const nameEl = document.getElementById('supTargetTenantName');
    const accEl = document.getElementById('supTargetAccNo');
    if (nameEl) nameEl.textContent = info.tenantName || '—';
    if (accEl) accEl.textContent = '#' + (info.accountNo || '—');
    banner.classList.add('show');

    const exitBtn = document.getElementById('btnExitSupportSession');
    if (exitBtn) {
      exitBtn.onclick = function () {
        const backupPlatformSess = localStorage.getItem('kx_platform_sess_backup');
        localStorage.removeItem('kx_support_session');
        if (backupPlatformSess) {
          localStorage.setItem(KX.SESSION_KEY, backupPlatformSess);
          localStorage.removeItem('kx_platform_sess_backup');
        }
        window.location.href = 'platform.html';
      };
    }
  };

  Support.openSubscriptionModal = function () {
    if (KX.App && KX.App.openUpgradeModal) {
      return KX.App.openUpgradeModal();
    }
  };

  KX.pages.account_info = async function (root) {
    const s = await KX.DB.getSettings();
    const sb = KX.Cloud && KX.Cloud.getSession ? KX.Cloud.getSession() : null;
    const tenant = (sb && sb.tenant) || {};
    const limits = (KX.tenant && KX.tenant.limits) || {};
    const accNo = Support.getAccountNo();
    const live = Support.getLivePin();

    /* Dynamic Quotas: Base = 1 User + Paid Extra Users */
    const maxUsers = Number(tenant.max_users) || (1 + (Number(tenant.extra_users) || 0));
    const maxBranches = Number(tenant.max_branches) || Number(limits.branches) || 1;
    const maxEmployees = Number(tenant.max_employees) || Number(limits.employees) || 10;

    let cloudMembersCount = 0;
    if (sb && sb.tenant && KX.Cloud) {
      try {
        const members = await KX.Cloud.table('tenant_users').select('?select=id');
        cloudMembersCount = Array.isArray(members) ? members.length : 0;
      } catch (e) { cloudMembersCount = 0; }
    }

    const fetched = await Promise.all([
      KX.DB.all('users'), KX.DB.all('branches'), KX.DB.all('partners'),
      KX.DB.all('employees'), KX.DB.all('salesDocs'), KX.DB.all('treasuries'),
      KX.DB.all('warehouses'), KX.DB.all('products')
    ]);
    const localUsers = fetched[0], branches = fetched[1], customers = fetched[2], employees = fetched[3],
          invoices = fetched[4], treasuries = fetched[5], warehouses = fetched[6], prods = fetched[7];

    const usedUsers = Math.max(1, cloudMembersCount || localUsers.length);
    const planName = (tenant.plan || 'Trial').toUpperCase();
    const expDate = tenant.plan_expires_at ? KX.dateAr(tenant.plan_expires_at) : 'نشط';

    root.appendChild(UI.pageHeader(
      'معلومات الحساب واستهلاك الباقة',
      '🏢',
      'رقم الحساب: #' + accNo + ' — رقم الدعم المؤقت: ' + live.pin + ' (يتجدد تلقائياً كل 10 دقائق)',
      '<button class="btn btn-primary" id="aiBackupBtn">⬇️ تنزيل نسخة احتياطية</button>'
    ));

    root.appendChild(UI.el(
      '<div class="grid-2" style="margin-bottom:18px;">' +
        '<div class="card" style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;">' +
          '<span class="badge violet" style="font-size:.85rem;padding:6px 14px;">باقة الحساب الحالية</span>' +
          '<h2 style="font-size:2rem;font-weight:900;margin:10px 0 4px;color:var(--primary);">' + KX.esc(planName) + '</h2>' +
          '<div class="form-hint" style="margin-bottom:14px;">تنتهي في: <b>' + expDate + '</b> • الباقة الأساسية تشمل <b>1 مستخدم</b> (+ مستخدمين إضافيين عند الطلب)</div>' +
          '<div class="flex-row" style="gap:10px;">' +
            '<button class="btn btn-green" id="aiUpgradeBtn">⬆️ ترقية وتجديد الباقة</button>' +
            '<button class="btn btn-outline" id="aiBillingBtn">💳 إدارة الاشتراك والفوترة</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-title">📋 تفاصيل المنشأة والهوية التقنية</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:.9rem;">' +
            '<div><span class="form-hint">اسم المنشأة</span><div><b>' + KX.esc(s.companyName) + '</b></div></div>' +
            '<div><span class="form-hint">رقم الحساب (Account ID)</span><div><b class="mono" style="color:var(--primary);">#' + KX.esc(accNo) + '</b></div></div>' +
            '<div><span class="form-hint">العملة الافتراضية</span><div><b>' + KX.esc(s.currency || 'EGP') + '</b></div></div>' +
            '<div><span class="form-hint">رمز الدعم الفني الآن</span><div><b class="mono" style="color:var(--green);" id="aiLivePin">' + KX.esc(live.pin) + '</b> <small id="aiLiveTimer">' + live.remainingText + '</small></div></div>' +
            '<div><span class="form-hint">المنطقة الزمنية</span><div><b>Cairo (UTC+02:00)</b></div></div>' +
            '<div><span class="form-hint">صيغة التاريخ</span><div><b>YYYY-MM-DD (' + KX.today() + ')</b></div></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    ));

    function quotaRow(label, used, max, allowAddon, subNote) {
      const unlimited = max === '∞';
      const pct = unlimited ? 10 : Math.min(100, Math.round((used / Math.max(1, max)) * 100));
      const barColor = !unlimited && pct >= 90 ? '#ef4444' : !unlimited && pct >= 70 ? '#f59e0b' : '#10b981';
      return '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border);gap:16px;">' +
        '<div style="width:210px;font-weight:800;">' + label + (subNote ? '<div class="form-hint">' + subNote + '</div>' : '') + '</div>' +
        '<div style="flex:1;max-width:360px;">' +
          '<div style="font-size:.82rem;margin-bottom:4px;font-weight:700;">مستخدم: <b>' + used + '</b> / ' + max + '</div>' +
          '<div style="height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden;"><div style="width:' + pct + '%;height:100%;background:' + barColor + ';border-radius:99px;"></div></div>' +
        '</div>' +
        '<div style="width:140px;text-align:end;">' +
          (allowAddon ? '<button class="btn btn-outline btn-sm" data-addon="' + KX.esc(label) + '">+ شراء مستخدم/زيادة</button>' : '<span class="badge green">مشمول بلا حدود</span>') +
        '</div>' +
      '</div>';
    }

    const quotaCard = UI.el(
      '<div class="card"><div class="card-title">📊 استهلاك موارد الباقة</div>' +
        quotaRow('المستخدمون', usedUsers, maxUsers, true, '1 مستخدم أساسي + مستخدمون إضافيون') +
        quotaRow('الفروع والمستودعات', Math.max(branches.length, warehouses.length), maxBranches, true) +
        quotaRow('الخزائن والبنوك', treasuries.length, '∞', false) +
        quotaRow('العملاء والموردون', customers.length, '∞', false) +
        quotaRow('الموظفون', employees.length, maxEmployees, true) +
        quotaRow('الفواتير وعروض الأسعار', invoices.length, '∞', false) +
        quotaRow('الأصناف والمنتجات', prods.length, '∞', false) +
      '</div>'
    );
    root.appendChild(quotaCard);

    const pinTick = setInterval(function () {
      const pEl = document.getElementById('aiLivePin');
      const tEl = document.getElementById('aiLiveTimer');
      if (!pEl || !tEl) { clearInterval(pinTick); return; }
      const fresh = Support.getLivePin();
      pEl.textContent = fresh.pin;
      tEl.textContent = fresh.remainingText;
    }, 1000);

    document.getElementById('aiBackupBtn').onclick = async function () {
      const data = await KX.DB.backup();
      UI.download('korvexa-backup-' + accNo + '-' + KX.today() + '.json', JSON.stringify(data, null, 2), 'application/json');
      UI.toast('تم تنزيل نسخة احتياطية كاملة للمنشأة', 'success');
    };
    document.getElementById('aiBillingBtn').onclick = function () { Support.openSubscriptionModal(); };
    document.getElementById('aiUpgradeBtn').onclick = function () { Support.openSubscriptionModal(); };
    quotaCard.querySelectorAll('[data-addon]').forEach(function (b) {
      b.onclick = function () {
        const item = b.getAttribute('data-addon');
        KX.DB.audit('addon_request', 'طلب إضافة: ' + item + ' — حساب #' + accNo);
        UI.toast('تم تسجيل طلب إضافة (' + item + ') بتكلفة إضافية لحسابك #' + accNo + ' — سيتواصل معك فريق المبيعات للتفعيل.', 'success');
      };
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    Support.checkSupportModeBanner();
  });
})();
