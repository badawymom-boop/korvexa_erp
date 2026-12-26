/* korvexa-login-pro.js v4.0 — شاشة تسجيل الدخول الذكية (حفظ تلقائي للمؤسسة + طي دائم لحقول الشركة والنشاط للمشتركين العائدين) */
(function () {
  'use strict';

  function enhanceKorvexaLoginScreen() {
    var loginOverlay = document.getElementById('loginScreen') || document.querySelector('.login-overlay, .login-screen, #authScreen');
    if (!loginOverlay || loginOverlay.getAttribute('data-login-pro-v4')) return;

    var card = loginOverlay.querySelector('.login-card, .card, form') || loginOverlay.firstElementChild;
    if (!card) return;

    loginOverlay.setAttribute('data-login-pro-v4', '1');

    // 1. خلفية فاتحة عصرية بألوان شعار Korvexa
    loginOverlay.style.cssText =
      'position:fixed;inset:0;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'background:radial-gradient(circle at 15% 20%, rgba(29,78,216,0.08) 0%, transparent 45%),' +
      'radial-gradient(circle at 85% 80%, rgba(6,182,212,0.1) 0%, transparent 45%), #F4F7FB;' +
      'padding:20px;font-family:"Cairo",sans-serif;overflow-y:auto;';

    // 2. بطاقة تسجيل دخول مدمجة ونظيفة
    card.style.cssText =
      'background:#FFFFFF;width:100%;max-width:410px;border-radius:18px;padding:30px 26px;' +
      'box-shadow:0 18px 45px rgba(15,23,42,0.08);border:1px solid #E2E8F0;position:relative;';

    // 3. تبسيط العنوان وإخفاء النصوص التسويقية الزائدة
    card.querySelectorAll('p, div, span').forEach(function (el) {
      if (el.children.length > 0) return;
      var t = (el.textContent || '').trim();
      if (t === 'عقلك السحابي لإدارة أعمالك.' || t === 'حيث تتحول الفوضى إلى أرقام واضحة.') {
        el.style.display = 'none';
      }
      if (t === 'الذكاء التشغيلي، في أنقى صوره.') {
        el.textContent = 'سجّل الدخول إلى حسابك';
        el.style.fontSize = '1.22rem';
        el.style.fontWeight = '900';
        el.style.color = '#0F172A';
        el.style.marginBottom = '14px';
      }
    });

    // 4. استرجاع وحفظ المؤسسة والنشاط تلقائياً + إبقاء الحقلين مطويين للمشتركين العائدين
    var savedTenant = localStorage.getItem('kv_saved_tenant_name') || '';
    var savedSector = localStorage.getItem('kv_saved_tenant_sector') || '';
    var tenantInp = null, sectorSel = null, extraContainers = [];

    card.querySelectorAll('input, select').forEach(function (inp) {
      var id = (inp.id || '').toLowerCase();
      var ph = (inp.placeholder || '').toLowerCase();
      if (inp.tagName === 'SELECT' || id.indexOf('sector') !== -1 || id.indexOf('industry') !== -1) {
        sectorSel = inp;
        if (savedSector) inp.value = savedSector;
        if (inp.parentElement) extraContainers.push(inp.parentElement);
      } else if (id.indexOf('tenant') !== -1 || id.indexOf('comp') !== -1 || ph.indexOf('الشركة') !== -1) {
        tenantInp = inp;
        if (savedTenant) inp.value = savedTenant;
        if (inp.parentElement) extraContainers.push(inp.parentElement);
      }
    });

    if (extraContainers.length > 0) {
      // طي الحقول افتراضياً
      extraContainers.forEach(function (box) { box.style.display = 'none'; });

      var activeCompName = (tenantInp && tenantInp.value.trim()) || 'الشركة الرئيسية';
      var toggleStrip = document.createElement('div');
      toggleStrip.style.cssText =
        'margin-bottom:14px;padding:7px 12px;border-radius:10px;background:#F8FAFC;border:1px dashed #CBD5E1;' +
        'display:flex;justify-content:space-between;align-items:center;font-size:.78rem;cursor:pointer;color:#1E293B;';
      toggleStrip.innerHTML = '<span>🏢 <b id="kvActiveTenantLabel">' + activeCompName + '</b></span><span style="color:#1D4ED8;font-weight:800;">تبديل الشركة ▾</span>';

      var isExpanded = false;
      toggleStrip.onclick = function () {
        isExpanded = !isExpanded;
        extraContainers.forEach(function (box) { box.style.display = isExpanded ? 'block' : 'none'; });
      };

      if (tenantInp) {
        tenantInp.addEventListener('input', function () {
          var lbl = document.getElementById('kvActiveTenantLabel');
          if (lbl) lbl.textContent = tenantInp.value.trim() || 'الشركة الرئيسية';
        });
      }

      extraContainers[0].insertAdjacentElement('beforebegin', toggleStrip);
    }

    // 5. زر العين الصغير داخل حقل كلمة المرور + صف (تذكرني / نسيت كلمة المرور)
    var passInput = card.querySelector('input[type="password"]');
    var submitBtn = card.querySelector('#btnLogin, button[type="submit"], button.btn-primary');

    if (passInput && passInput.parentElement && !document.getElementById('kvLoginEyeBtn')) {
      passInput.parentElement.style.position = 'relative';
      var eyeBtn = document.createElement('button');
      eyeBtn.id = 'kvLoginEyeBtn';
      eyeBtn.type = 'button';
      eyeBtn.innerHTML = '👁️';
      eyeBtn.title = 'إظهار / إخفاء كلمة المرور';
      eyeBtn.style.cssText =
        'position:absolute;left:10px;bottom:7px;width:auto!important;padding:2px 6px!important;' +
        'background:transparent!important;border:none!important;box-shadow:none!important;cursor:pointer;font-size:1rem;opacity:0.75;';
      eyeBtn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        passInput.type = (passInput.type === 'password') ? 'text' : 'password';
      };
      passInput.parentElement.appendChild(eyeBtn);

      var rememberRow = document.createElement('div');
      rememberRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin:10px 0 16px;font-size:.82rem;';
      rememberRow.innerHTML =
        '<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#334155;">' +
          '<input type="checkbox" id="kvRememberMeChk" checked style="accent-color:#1D4ED8;width:15px;height:15px;"> تذكرني' +
        '</label>' +
        '<a href="javascript:void(0)" id="kvForgotPassLink" style="color:#1D4ED8;font-weight:700;text-decoration:none;">نسيت كلمة المرور؟</a>';

      passInput.parentElement.insertAdjacentElement('afterend', rememberRow);

      document.getElementById('kvForgotPassLink').onclick = function () {
        alert('🔐 لاستعادة كلمة المرور:\n• الحساب الافتراضي للمدير العام هو: admin / admin123\n• أو تواصل مع مدير النظام لإعادة تعيين كلمة المرور.');
      };
    }

    // 6. تنسيق وحفظ المؤسسة تلقائياً عند الضغط على زر تسجيل الدخول
    if (submitBtn) {
      submitBtn.style.cssText =
        'width:100%;padding:11px;border-radius:10px;border:none;font-size:.95rem;font-weight:800;cursor:pointer;' +
        'background:linear-gradient(135deg,#1D4ED8,#0284C7);color:#FFFFFF;box-shadow:0 6px 16px rgba(29,78,216,0.28);';

      submitBtn.addEventListener('click', function () {
        if (tenantInp && tenantInp.value.trim()) {
          localStorage.setItem('kv_saved_tenant_name', tenantInp.value.trim());
        }
        if (sectorSel && sectorSel.value) {
          localStorage.setItem('kv_saved_tenant_sector', sectorSel.value);
        }
      });
    }

    // 7. تذييل أنيق أسفل بطاقة الدخول
    if (!document.getElementById('kvLoginBrandFooter')) {
      var ftr = document.createElement('div');
      ftr.id = 'kvLoginBrandFooter';
      ftr.style.cssText = 'margin-top:18px;font-size:.8rem;color:#64748B;font-weight:700;text-align:center;';
      ftr.innerHTML = 'مدعوم بواسطة <b style="color:#1D4ED8;">Korvexa Cloud ERP</b> • الذكاء التشغيلي، في أنقى صوره';
      loginOverlay.appendChild(ftr);
    }
  }

  var obs = new MutationObserver(enhanceKorvexaLoginScreen);
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  setTimeout(enhanceKorvexaLoginScreen, 150);
})();
