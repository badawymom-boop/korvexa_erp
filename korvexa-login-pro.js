/* korvexa-login-pro.js v2.0 — شاشة تسجيل الدخول الاحترافية لـ Korvexa Cloud ERP (بدون نقل عناصر DOM لمنع تعطل زر الدخول) */
(function () {
  'use strict';

  function enhanceKorvexaLoginScreen() {
    var loginOverlay = document.getElementById('loginScreen') || document.querySelector('.login-overlay, .login-screen, #authScreen');
    if (!loginOverlay || loginOverlay.getAttribute('data-login-pro-v2')) return;

    var card = loginOverlay.querySelector('.login-card, .card, form') || loginOverlay.firstElementChild;
    if (!card) return;

    loginOverlay.setAttribute('data-login-pro-v2', '1');

    // 1. تنسيق الخلفية الفاتحة العصرية بألوان شعار Korvexa
    loginOverlay.style.cssText =
      'position:fixed;inset:0;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'background:radial-gradient(circle at 15% 20%, rgba(29,78,216,0.08) 0%, transparent 45%),' +
      'radial-gradient(circle at 85% 80%, rgba(6,182,212,0.1) 0%, transparent 45%), #F4F7FB;' +
      'padding:20px;font-family:"Cairo",sans-serif;overflow-y:auto;';

    // 2. تنسيق بطاقة تسجيل الدخول لتكون متوسطة وأنيقة
    card.style.cssText =
      'background:#FFFFFF;width:100%;max-width:440px;border-radius:18px;padding:28px 26px;' +
      'box-shadow:0 18px 45px rgba(15,23,42,0.08);border:1px solid #E2E8F0;position:relative;';

    // 3. تقليل النصوص الإعلانية الطويلة داخل البطاقة دون مساس بحقول الإدخال الأصلية
    card.querySelectorAll('p, div, span').forEach(function (el) {
      if (el.children.length > 0) return;
      var t = (el.textContent || '').trim();
      if (t === 'عقلك السحابي لإدارة أعمالك.' || t === 'حيث تتحول الفوضى إلى أرقام واضحة.') {
        el.style.display = 'none';
      }
      if (t === 'الذكاء التشغيلي، في أنقى صوره.') {
        el.textContent = 'سجّل الدخول إلى حسابك';
        el.style.fontSize = '1.2rem';
        el.style.fontWeight = '900';
        el.style.color = '#0F172A';
        el.style.marginBottom = '12px';
      }
    });

    // 4. إضافة زر إظهار/إخفاء كلمة المرور وصف (تذكرني / نسيت كلمة المرور) دون نقل أي حقل من مكانه
    var passInput = card.querySelector('input[type="password"]');
    if (passInput && passInput.parentElement && !document.getElementById('kvLoginEyeBtn')) {
      passInput.parentElement.style.position = 'relative';
      var eyeBtn = document.createElement('button');
      eyeBtn.id = 'kvLoginEyeBtn';
      eyeBtn.type = 'button';
      eyeBtn.innerHTML = '👁️';
      eyeBtn.title = 'إظهار / إخفاء كلمة المرور';
      eyeBtn.style.cssText = 'position:absolute;left:10px;bottom:8px;background:none;border:none;cursor:pointer;font-size:1rem;opacity:0.75;';
      eyeBtn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        passInput.type = (passInput.type === 'password') ? 'text' : 'password';
      };
      passInput.parentElement.appendChild(eyeBtn);

      var rememberRow = document.createElement('div');
      rememberRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin:10px 0 14px;font-size:.82rem;';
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

    // 5. تنسيق زر تسجيل الدخول بلون اللوجو الأزرق الملكي
    var submitBtn = card.querySelector('button[type="submit"], button.btn-primary, #btnLogin, button:last-of-type');
    if (submitBtn) {
      submitBtn.style.cssText =
        'width:100%;padding:11px;border-radius:10px;border:none;font-size:.95rem;font-weight:800;cursor:pointer;' +
        'background:linear-gradient(135deg,#1D4ED8,#0284C7);color:#FFFFFF;box-shadow:0 6px 16px rgba(29,78,216,0.28);';
    }

    // 6. إضافة التذييل الأنيق أسفل بطاقة الدخول
    if (!document.getElementById('kvLoginBrandFooter')) {
      var ftr = document.createElement('div');
      ftr.id = 'kvLoginBrandFooter';
      ftr.style.cssText = 'margin-top:16px;font-size:.8rem;color:#64748B;font-weight:700;text-align:center;';
      ftr.innerHTML = 'مدعوم بواسطة <b style="color:#1D4ED8;">Korvexa Cloud ERP</b> • الذكاء التشغيلي، في أنقى صوره';
      loginOverlay.appendChild(ftr);
    }
  }

  var obs = new MutationObserver(enhanceKorvexaLoginScreen);
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  setTimeout(enhanceKorvexaLoginScreen, 150);
})();
