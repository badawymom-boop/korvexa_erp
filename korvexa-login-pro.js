/* korvexa-login-pro.js v5.0 — تصميم نظيف وآمن 100% بدون أي تدخل في عناصر الفورم لضمان عمل زر الدخول */
(function () {
  'use strict';

  function applyCleanLoginStyle() {
    var loginOverlay = document.getElementById('loginScreen') || document.querySelector('.login-overlay, .login-screen, #authScreen');
    if (!loginOverlay || loginOverlay.getAttribute('data-login-v5')) return;
    loginOverlay.setAttribute('data-login-v5', '1');

    // 1. خلفية عصرية نظيفة
    loginOverlay.style.background =
      'radial-gradient(circle at 15% 20%, rgba(29,78,216,0.08) 0%, transparent 45%),' +
      'radial-gradient(circle at 85% 80%, rgba(6,182,212,0.1) 0%, transparent 45%), #F4F7FB';

    var card = loginOverlay.querySelector('.login-card, .card, form') || loginOverlay.firstElementChild;
    if (!card) return;

    card.style.maxWidth = '410px';
    card.style.borderRadius = '18px';
    card.style.boxShadow = '0 18px 45px rgba(15,23,42,0.08)';
    card.style.border = '1px solid #E2E8F0';

    // 2. إخفاء حقول الشركة والنشاط بصرياً فقط (دون حذف أو نقل) للمشتركين العائدين
    var savedTenant = localStorage.getItem('kv_saved_tenant_name') || '';
    var savedSector = localStorage.getItem('kv_saved_tenant_sector') || '';
    var tenantInp = null, sectorSel = null, hideBoxes = [];

    card.querySelectorAll('input, select').forEach(function (inp) {
      var id = (inp.id || '').toLowerCase();
      var ph = (inp.placeholder || '').toLowerCase();
      if (inp.tagName === 'SELECT' || id.indexOf('sector') !== -1 || id.indexOf('industry') !== -1) {
        sectorSel = inp;
        if (savedSector) inp.value = savedSector;
        if (inp.parentElement) hideBoxes.push(inp.parentElement);
      } else if (id.indexOf('tenant') !== -1 || id.indexOf('comp') !== -1 || ph.indexOf('الشركة') !== -1) {
        tenantInp = inp;
        if (savedTenant) inp.value = savedTenant;
        if (inp.parentElement) hideBoxes.push(inp.parentElement);
      }
    });

    if (hideBoxes.length > 0) {
      hideBoxes.forEach(function (b) { b.style.display = 'none'; });

      var strip = document.createElement('div');
      strip.style.cssText =
        'margin-bottom:12px;padding:7px 12px;border-radius:10px;background:#F8FAFC;border:1px dashed #CBD5E1;' +
        'display:flex;justify-content:space-between;align-items:center;font-size:.78rem;cursor:pointer;color:#1E293B;';
      strip.innerHTML = '<span>🏢 <b>' + ((tenantInp && tenantInp.value) || 'الشركة الرئيسية') + '</b></span><span style="color:#1D4ED8;font-weight:800;">تبديل الشركة ▾</span>';

      var open = false;
      strip.onclick = function () {
        open = !open;
        hideBoxes.forEach(function (b) { b.style.display = open ? 'block' : 'none'; });
      };
      hideBoxes[0].insertAdjacentElement('beforebegin', strip);
    }

    // 3. حفظ اسم الشركة عند الضغط على زر الدخول الأصلي دون اعتراضه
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
