/* korvexa-login-pro.js v1.0 — شاشة تسجيل الدخول الاحترافية العصرية لـ Korvexa Cloud ERP (نظيفة، سريعة، مع تذكرني وإظهار كلمة المرور) */
(function () {
  'use strict';

  function enhanceKorvexaLoginScreen() {
    var loginOverlay = document.getElementById('loginScreen') || document.querySelector('.login-overlay, .login-screen, #authScreen');
    if (!loginOverlay || loginOverlay.getAttribute('data-login-pro-v1')) return;

    var card = loginOverlay.querySelector('.login-card, .card, form') || loginOverlay.firstElementChild;
    if (!card) return;

    loginOverlay.setAttribute('data-login-pro-v1', '1');

    // 1. تنسيق الخلفية الفاتحة العصرية بألوان شعار Korvexa
    loginOverlay.style.cssText =
      'position:fixed;inset:0;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'background:radial-gradient(circle at 15% 20%, rgba(29,78,216,0.08) 0%, transparent 45%),' +
      'radial-gradient(circle at 85% 80%, rgba(6,182,212,0.1) 0%, transparent 45%), #F4F7FB;' +
      'padding:20px;font-family:"Cairo",sans-serif;';

    // 2. تنسيق بطاقة تسجيل الدخول لتكون متوسطة وأنيقة (مثل الصورة الأولى لكن بهوية Korvexa)
    card.style.cssText =
      'background:#FFFFFF;width:100%;max-width:440px;border-radius:18px;padding:32px 28px;' +
      'box-shadow:0 18px 45px rgba(15,23,42,0.08);border:1px solid #E2E8F0;position:relative;';

    // 3. طي الحقول الإضافية (اسم الشركة ومجال النشاط) في قسم اختياري حتى تكون الواجهة نظيفة ومباشرة
    var inputs = card.querySelectorAll('input, select');
    var tenantInput = null, sectorSelect = null, userInput = null, passInput = null;

    inputs.forEach(function (inp) {
      var id = (inp.id || '').toLowerCase();
      var ph = (inp.placeholder || '').toLowerCase();
      if (inp.tagName === 'SELECT' || id.indexOf('sector') !== -1 || id.indexOf('industry') !== -1) {
        sectorSelect = inp;
      } else if (inp.type === 'password' || id.indexOf('pass') !== -1) {
        passInput = inp;
      } else if (id.indexOf('tenant') !== -1 || id.indexOf('comp') !== -1 || ph.indexOf('الشركة') !== -1) {
        tenantInput = inp;
      } else if (inp.type === 'text' || inp.type === 'email') {
        userInput = inp;
      }
    });

    // تقليل النصوص الإعلانية الطويلة داخل البطاقة لتركيز البصر على تسجيل الدخول
    card.querySelectorAll('p, div, span').forEach(function (el) {
      var t = (el.textContent || '').trim();
      if (t === 'عقلك السحابي لإدارة أعمالك.' || t === 'حيث تتحول الفوضى إلى أرقام واضحة.') {
        el.style.display = 'none';
      }
      if (t === 'الذكاء التشغيلي، في أنقى صوره.') {
        el.textContent = 'سجّل الدخول إلى حسابك';
        el.style.fontSize = '1.25rem';
        el.style.fontWeight = '900';
        el.style.color = '#0F172A';
        el.style.marginBottom = '16px';
      }
    });

    // وضع حقول الشركة والنشاط داخل قسم "⚙️ إعدادات المؤسسة والنشاط" القابل للطي
    if (tenantInput || sectorSelect) {
      var advWrap = document.createElement('div');
      advWrap.style.cssText = 'margin-bottom:12px;border:1px dashed #CBD5E1;border-radius:10px;padding:8px 12px;background:#F8FAFC;';
      advWrap.innerHTML =
        '<div id="kvLoginAdvToggle" style="font-size:.78rem;font-weight:800;color:#1D4ED8;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">' +
          '<span>🏢 المؤسسة: <b>' + ((tenantInput && tenantInput.value) || 'الشركة الرئيسية') + '</b></span>' +
          '<span>تغيير ▾</span>' +
        '</div>' +
        '<div id="kvLoginAdvBody" style="display:none;margin-top:10px;"></div>';

      var advBody = advWrap.querySelector('#kvLoginAdvBody');
      if (tenantInput && tenantInput.parentElement) {
        advBody.appendChild(tenantInput.parentElement);
      }
      if (sectorSelect && sectorSelect.parentElement) {
        advBody.appendChild(sectorSelect.parentElement);
      }

      var targetBefore = (userInput && userInput.parentElement) || card.querySelector('button');
      if (targetBefore) card.insertBefore(advWrap, targetBefore);

      advWrap.querySelector('#kvLoginAdvToggle').onclick = function () {
        advBody.style.display = (advBody.style.display === 'none') ? 'block' : 'none';
      };
    }

    // إضافة زر إظهار/إخفاء كلمة المرور + صف (تذكرني / نسيت كلمة المرور)
    if (passInput && passInput.parentElement) {
      passInput.parentElement.style.position = 'relative';
      var eyeBtn = document.createElement('button');
      eyeBtn.type = 'button';
      eyeBtn.innerHTML = '👁️';
      eyeBtn.title = 'إظهار / إخفاء كلمة المرور';
      eyeBtn.style.cssText = 'position:absolute;left:10px;bottom:8px;background:none;border:none;cursor:pointer;font-size:1rem;opacity:0.7;';
      eyeBtn.onclick = function () {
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
        alert('🔐 لاستعادة كلمة المرور:\n• الحساب الافتراضي للمدير العام هو: admin / admin123\n• أو تواصل مع مدير النظام (Super Admin) لإعادة تعيين كلمة المرور.');
      };
    }

    // تنسيق زر تسجيل الدخول بلون اللوجو الأزرق الملكي
    var submitBtn = card.querySelector('button[type="submit"], button.btn-primary, #btnLogin');
    if (submitBtn) {
      submitBtn.style.cssText =
        'width:100%;padding:11px;border-radius:10px;border:none;font-size:.95rem;font-weight:800;cursor:pointer;' +
        'background:linear-gradient(135deg,#1D4ED8,#0284C7);color:#FFFFFF;box-shadow:0 6px 16px rgba(29,78,216,0.28);';
    }

    // إضافة التذييل الأنيق أسفل بطاقة الدخول (مثل مشغل بواسطة دفترة)
    if (!document.getElementById('kvLoginBrandFooter')) {
      var ftr = document.createElement('div');
      ftr.id = 'kvLoginBrandFooter';
      ftr.style.cssText = 'margin-top:20px;font-size:.8rem;color:#64748B;font-weight:700;text-align:center;';
      ftr.innerHTML = 'مدعوم بواسطة <b style="color:#1D4ED8;">Korvexa Cloud ERP</b> • الذكاء التشغيلي، في أنقى صوره';
      loginOverlay.appendChild(ftr);
    }
  }

  // مراقبة ظهور شاشة الدخول سواء عند الفتح أو عند تسجيل الخروج
  var obs = new MutationObserver(enhanceKorvexaLoginScreen);
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  setTimeout(enhanceKorvexaLoginScreen, 150);
})();
