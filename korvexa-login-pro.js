/* korvexa-login-pro.js v6.0 — شاشة تسجيل دخول نظيفة تماماً (إخفاء حقول الشركة وشريط التبديل بالكامل) */
(function () {
  'use strict';

  function applyCleanLoginStyle() {
    var loginOverlay = document.getElementById('loginScreen') || document.querySelector('.login-overlay, .login-screen, #authScreen');
    if (!loginOverlay || loginOverlay.getAttribute('data-login-v6')) return;
    loginOverlay.setAttribute('data-login-v6', '1');

    loginOverlay.style.background =
      'radial-gradient(circle at 15% 20%, rgba(29,78,216,0.08) 0%, transparent 45%),' +
      'radial-gradient(circle at 85% 80%, rgba(6,182,212,0.1) 0%, transparent 45%), #F4F7FB';

    var card = loginOverlay.querySelector('.login-card, .card, form') || loginOverlay.firstElementChild;
    if (!card) return;

    card.style.maxWidth = '400px';
    card.style.borderRadius = '18px';
    card.style.boxShadow = '0 18px 45px rgba(15,23,42,0.08)';
    card.style.border = '1px solid #E2E8F0';

    // استرجاع المؤسسة المحفوظة بصمت في الخلفية وإخفاء حقولها بالكامل دون إظهار أي شريط تبديل
    var savedTenant = localStorage.getItem('kv_saved_tenant_name') || '';
    var savedSector = localStorage.getItem('kv_saved_tenant_sector') || '';
    var tenantInp = null, sectorSel = null;

    card.querySelectorAll('input, select').forEach(function (inp) {
      var id = (inp.id || '').toLowerCase();
      var ph = (inp.placeholder || '').toLowerCase();
      if (inp.tagName === 'SELECT' || id.indexOf('sector') !== -1 || id.indexOf('industry') !== -1) {
        sectorSel = inp;
        if (savedSector) inp.value = savedSector;
        if (inp.parentElement) inp.parentElement.style.display = 'none';
      } else if (id.indexOf('tenant') !== -1 || id.indexOf('comp') !== -1 || ph.indexOf('الشركة') !== -1) {
        tenantInp = inp;
        if (savedTenant) inp.value = savedTenant;
        if (inp.parentElement) inp.parentElement.style.display = 'none';
      }
    });

    var btn = card.querySelector('#btnLogin, button[type="submit"], button');
    if (btn) {
      btn.style.background = 'linear-gradient(135deg,#1D4ED8,#0284C7)';
      btn.style.borderRadius = '10px';
      btn.addEventListener('click', function () {
        if (tenantInp && tenantInp.value.trim()) localStorage.setItem('kv_saved_tenant_name', tenantInp.value.trim());
        if (sectorSel && sectorSel.value) localStorage.setItem('kv_saved_tenant_sector', sectorSel.value);
      });
    }
  }

  setTimeout(applyCleanLoginStyle, 100);
})();
