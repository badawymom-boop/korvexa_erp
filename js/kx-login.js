/* ============================================================================
   Korvexa Cloud ERP v18.0 — Production Login, Password Recovery & Cloud Auth
   Full Replacement:
   - Uses Official Supabase /auth/v1/recover with explicit GitHub Pages redirect
   - Captures #access_token=...&type=recovery and renders instant New Password UI
   - Unified Email & Password Tenant Login + 22 Arab Countries Signup
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;

  document.addEventListener('DOMContentLoaded', async function () {
    await KX.SAAS.seedPlatform();

    const alertBox = document.getElementById('loginAlert');
    function show(msg, ok) { alertBox.className = 'alert-box ' + (ok ? 'ok' : 'error'); alertBox.textContent = msg; }
    function hide() { alertBox.className = 'alert-box'; alertBox.textContent = ''; }

    /* ---------- 0) Capture Recovery Link from Email (#access_token=...&type=recovery) ---------- */
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const recoveryToken = hashParams.get('access_token');
    const recoveryType = hashParams.get('type');
    const hashError = hashParams.get('error_description');

    if (hashError) {
      show('تنبيه: ' + decodeURIComponent(hashError.replace(/\+/g, ' ')), false);
      history.replaceState(null, '', window.location.pathname);
    } else if (recoveryToken && recoveryType === 'recovery') {
      const paneTenant = document.getElementById('paneTenant');
      if (paneTenant) {
        paneTenant.innerHTML = `
          <div style="background:rgba(16,185,129,0.08);border:1px solid #10b981;border-radius:12px;padding:16px;margin-bottom:14px;">
            <h3 style="margin:0 0 8px;color:#059669;font-size:1.05rem;">🔐 تعيين كلمة مرور جديدة</h3>
            <p style="font-size:.85rem;color:var(--muted);margin-bottom:12px;">أدخل كلمة المرور الجديدة لحسابك ثم اضغط حفظ للدخول فوراً.</p>
            <div class="form-group" style="margin-bottom:10px;">
              <label>كلمة المرور الجديدة (6 أحرف على الأقل)</label>
              <input class="form-control" id="recNewPass1" type="password" placeholder="••••••••">
            </div>
            <div class="form-group" style="margin-bottom:14px;">
              <label>تأكيد كلمة المرور الجديدة</label>
              <input class="form-control" id="recNewPass2" type="password" placeholder="••••••••">
            </div>
            <button type="button" class="btn btn-green" id="btnConfirmRecovery" style="width:100%;padding:11px;font-weight:800;">✅ حفظ كلمة المرور الجديدة</button>
          </div>
        `;
        document.getElementById('btnConfirmRecovery').onclick = async function () {
          const p1 = document.getElementById('recNewPass1').value;
          const p2 = document.getElementById('recNewPass2').value;
          if (p1.length < 6) return show('كلمة المرور يجب أن تكون 6 أحرف على الأقل', false);
          if (p1 !== p2) return show('كلمتا المرور غير متطابقتين', false);
          this.disabled = true;
          this.textContent = '⏳ جارٍ التحديث…';
          try {
            const res = await fetch(KX.Cloud.getUrl() + '/auth/v1/user', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'apikey': KX.Cloud.getKey(),
                'Authorization': 'Bearer ' + recoveryToken
              },
              body: JSON.stringify({ password: p1 })
            });
            if (!res.ok) throw new Error('انتهت صلاحية الرابط، اطلب رابطاً جديداً');
            show('✅ تم تعيين كلمة المرور الجديدة بنجاح! جارٍ التحديث للدخول…', true);
            setTimeout(() => { window.location.href = 'login.html'; }, 1200);
          } catch (err) {
            show(err.message, false);
            this.disabled = false;
            this.textContent = '✅ حفظ كلمة المرور الجديدة';
          }
        };
      }
      return;
    }

    // Check active session
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KX.SESSION_KEY) || sessionStorage.getItem(KX.SESSION_KEY) || 'null'); } catch (e) { raw = null; }
    if (raw && raw.token) {
      if (raw.scope === 'platform') { window.location.href = 'platform.html'; return; }
      try {
        await KX.DB.use(raw.dbName);
        const rec = await KX.DB.get('sessions', raw.token);
        if (rec) { window.location.href = 'app.html'; return; }
      } catch (e) { localStorage.removeItem(KX.SESSION_KEY); }
    }

    // Populate Sectors & Countries
    const suSector = document.getElementById('suSector');
    if (suSector) {
      suSector.innerHTML = KX.SAAS.SECTORS.map(s => `<option value="${s.id}">${s.icon} ${s.name}</option>`).join('');
    }

    const suCountry = document.getElementById('suCountry');
    if (suCountry) {
      suCountry.innerHTML = KX.Tax.COUNTRIES.map(c =>
        `<option value="${c.code}">${c.name}${c.vat != null ? ' — ض.ق.م ' + c.vat + '%' : ''}</option>`
      ).join('');

      const countryCurrencyMap = { EG: 'EGP', SA: 'SAR', AE: 'AED', KW: 'KWD', QA: 'QAR', BH: 'BHD', OM: 'OMR', JO: 'JOD', IQ: 'IQD', LB: 'LBP', MA: 'MAD', DZ: 'DZD', TN: 'TND', LY: 'LYD', SD: 'SDG' };
      suCountry.onchange = function () {
        const code = suCountry.value;
        const curr = countryCurrencyMap[code];
        const suCurr = document.getElementById('suCurrency');
        if (curr && suCurr && Array.from(suCurr.options).some(o => o.value === curr)) {
          suCurr.value = curr;
        }
        const dialOpt = document.querySelector(`.dial-opt[data-code="${code.toLowerCase()}"]`);
        if (dialOpt) dialOpt.click();
      };
    }

    // Mode Tabs
    document.querySelectorAll('.lt-btn').forEach(b => {
      b.onclick = function () {
        document.querySelectorAll('.lt-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        const mode = b.getAttribute('data-mode');
        document.getElementById('paneTenant').style.display = mode === 'tenant' ? '' : 'none';
        document.getElementById('paneSignup').style.display = mode === 'signup' ? '' : 'none';
        document.getElementById('panePlatform').style.display = mode === 'platform' ? '' : 'none';
        hide();
      };
    });

    const urlMode = new URLSearchParams(window.location.search).get('mode');
    if (urlMode === 'signup' || urlMode === 'platform') {
      const btn = document.querySelector(`.lt-btn[data-mode="${urlMode}"]`);
      if (btn) btn.click();
    }

    function bindPasswordEye(btnId, inputId) {
      const btn = document.getElementById(btnId);
      const inp = document.getElementById(inputId);
      if (btn && inp) {
        btn.onclick = function () {
          const isPass = inp.type === 'password';
          inp.type = isPass ? 'text' : 'password';
          this.textContent = isPass ? '🙈' : '👁️';
        };
      }
    }
    bindPasswordEye('passEye', 'loginPass');
    bindPasswordEye('suPassEye', 'suPass');
    bindPasswordEye('poPassEye', 'poPass');

    function busy(btn, on, label) {
      btn.disabled = on;
      btn.textContent = on ? '⏳ جارٍ الاتصال…' : label;
    }

    async function attachTenantContext(t, memberProfile) {
      const sRaw = JSON.parse(localStorage.getItem(KX.SESSION_KEY) || sessionStorage.getItem(KX.SESSION_KEY) || 'null');
      if (!sRaw) return;
      sRaw.scope = 'tenant';
      sRaw.tenantId = t.id;
      sRaw.tenantCode = t.account_no || t.code;
      sRaw.dbName = t.dbName;
      sRaw.role = (memberProfile && memberProfile.role) || 'owner';
      sRaw.mustChangePassword = !!(memberProfile && memberProfile.must_change_password);
      localStorage.setItem(KX.SESSION_KEY, JSON.stringify(sRaw));
    }

    /* ---------- 1) Unified Email & Password Login ---------- */
    const btnLogin = document.getElementById('btnDoLogin');
    const passInput = document.getElementById('loginPass');
    async function doTenantLogin() {
      hide();
      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const password = passInput.value;
      if (!email || !email.includes('@')) return show('أدخل البريد الإلكتروني المسجل', false);
      if (!password) return show('أدخل كلمة المرور', false);

      busy(btnLogin, true, '🔓 دخول إلى النظام');
      try {
        const sb = await KX.Cloud.loginUser(email, password);
        const cloudTenant = sb.tenant;
        if (!cloudTenant) throw new Error('لا توجد منشأة مرتبطة بهذا البريد الإلكتروني');

        const memberProfile = await KX.Cloud.fetchMyMemberProfile();
        if (memberProfile && memberProfile.is_active === false) {
          KX.Cloud.logoutUser();
          throw new Error('تم إيقاف حسابك بواسطة مدير المنشأة');
        }

        const dbName = 'kx_cloud_' + cloudTenant.id.slice(0, 8);
        await KX.DB.use(dbName);
        await KX.DB.seed();

        const users = await KX.DB.all('users');
        const localUser = users.find(u => u.username === 'admin') || users[0];
        const { salt, hash, algo } = await KX.Auth.hashPassword(password);
        localUser.salt = salt;
        localUser.hash = hash;
        localUser.algo = algo;
        localUser.mustChange = !!(memberProfile && memberProfile.must_change_password);
        localUser.fullName = (memberProfile && memberProfile.full_name) || cloudTenant.name_ar;
        localUser.role = (memberProfile && memberProfile.role === 'owner') ? 'admin' : (memberProfile && memberProfile.role) || 'admin';
        await KX.DB.put('users', localUser);

        await KX.Cloud.syncWorkspaceDown();
        const res = await KX.Auth.login('admin', password);
        if (!res.ok) throw new Error(res.msg);

        await attachTenantContext({ id: cloudTenant.id, account_no: cloudTenant.account_no, code: cloudTenant.id.slice(0, 8).toUpperCase(), dbName: dbName }, memberProfile);
        show('✅ أهلاً بك ' + localUser.fullName + ' — جارٍ فتح النظام…', true);
        setTimeout(() => { window.location.href = 'app.html'; }, 450);
      } catch (e) {
        show(e.message || 'تعذر تسجيل الدخول', false);
        busy(btnLogin, false, '🔓 دخول إلى النظام');
      }
    }
    btnLogin.onclick = doTenantLogin;
    ['loginEmail', 'loginPass'].forEach(id => {
      document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') doTenantLogin(); });
    });

    /* ---------- 2) Forgot Password (Official Supabase Recover API) ---------- */
    document.getElementById('btnForgotPass').onclick = async function (e) {
      e.preventDefault();
      hide();
      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return show('اكتب بريدك الإلكتروني في الخانة أعلاه أولاً ثم اضغط نسيت كلمة المرور', false);
      }

      const redirectTo = window.location.origin + window.location.pathname;
      this.textContent = '⏳ جارٍ الإرسال…';
      try {
        const res = await fetch(KX.Cloud.getUrl() + '/auth/v1/recover?redirect_to=' + encodeURIComponent(redirectTo), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': KX.Cloud.getKey()
          },
          body: JSON.stringify({ email: email })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.msg || errData.error_description || 'تعذر إرسال رابط الاستعادة، تأكد من صحة البريد');
        }
        show('✅ تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني — افتح الرسالة واضغط على الرابط لتعيين كلمة مرور جديدة.', true);
      } catch (err) {
        show(err.message, false);
      } finally {
        this.textContent = 'نسيت كلمة المرور؟';
      }
    };

    /* ---------- 3) Admin First-Time Company Registration ---------- */
    const btnSignup = document.getElementById('btnSignup');
    btnSignup.onclick = async function () {
      hide();
      const companyName = document.getElementById('suName').value.trim();
      const ownerName = document.getElementById('suOwnerName').value.trim() || 'المدير العام';
      const email = document.getElementById('suEmail').value.trim().toLowerCase();
      const dialCode = document.getElementById('suDialCode') ? document.getElementById('suDialCode').value : '';
      const rawPhone = document.getElementById('suPhone') ? document.getElementById('suPhone').value.trim().replace(/^0+/, '') : '';
      const fullPhone = rawPhone ? (dialCode + rawPhone) : '';
      const country = suCountry.value;
      const currency = document.getElementById('suCurrency').value;
      const lang = document.getElementById('suLang').value;
      const password = document.getElementById('suPass').value;

      if (!companyName) return show('أدخل اسم المنشأة', false);
      if (!email || !email.includes('@')) return show('أدخل بريداً إلكترونياً صحيحاً', false);
      if (password.length < 6) return show('كلمة المرور يجب أن تكون 6 أحرف على الأقل', false);

      busy(btnSignup, true, '✨ إنشاء المنشأة وبدء التجربة (14 يوم)');
      try {
        const sb = await KX.Cloud.signupTenant({
          companyAr: companyName,
          companyEn: companyName,
          ownerName: ownerName,
          email: email,
          password: password,
          country: country,
          currency: currency,
          lang: lang
        });

        const tenantId = sb.tenant.id;
        const dbName = 'kx_cloud_' + tenantId.slice(0, 8);
        await KX.DB.use(dbName);
        await KX.DB.seed();

        const users = await KX.DB.all('users');
        const adminUser = users[0];
        const { salt, hash, algo } = await KX.Auth.hashPassword(password);
        adminUser.salt = salt; adminUser.hash = hash; adminUser.algo = algo;
        adminUser.fullName = ownerName; adminUser.mustChange = false;
        await KX.DB.put('users', adminUser);

        await KX.DB.saveSettings({
          companyName: companyName,
          email: email,
          phone: fullPhone,
          currency: currency,
          country: country
        });
        localStorage.setItem('kx_app_lang', lang);

        const res = await KX.Auth.login('admin', password);
        if (!res.ok) throw new Error(res.msg);

        await attachTenantContext({ id: tenantId, account_no: sb.tenant.account_no, code: tenantId.slice(0, 8).toUpperCase(), dbName: dbName }, { role: 'owner', must_change_password: false });
        show('🎉 تم تأسيس منشأتك بنجاح! جارٍ الدخول للنظام…', true);
        setTimeout(() => { window.location.href = 'app.html'; }, 800);
      } catch (e) {
        show(e.message || 'تعذر إنشاء الحساب', false);
        busy(btnSignup, false, '✨ إنشاء المنشأة وبدء التجربة (14 يوم)');
      }
    };

    /* ---------- 4) Platform Super-Admin Login ---------- */
    const btnPo = document.getElementById('btnPoLogin');
    btnPo.onclick = async function () {
      hide();
      const poIdentifier = document.getElementById('poUser').value.trim().toLowerCase();
      const poPassword = document.getElementById('poPass').value;
      if (!poIdentifier || !poPassword) return show('أدخل البريد الإلكتروني وكلمة المرور', false);

      busy(btnPo, true, '🛰️ دخول لوحة المنصة');
      try {
        if (poIdentifier.includes('@')) {
          const sb = await KX.Cloud.loginUser(poIdentifier, poPassword);
          const checkRes = await fetch(KX.Cloud.getUrl() + '/rest/v1/rpc/admin_list_tenants', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': KX.Cloud.getKey(),
              'Authorization': 'Bearer ' + sb.access_token
            },
            body: '{}'
          });
          if (!checkRes.ok) {
            KX.Cloud.logoutUser();
            throw new Error('هذا البريد غير مسجل كمالك للمنصة في جدول platform_admins');
          }
          KX.Auth.createPlatformSession({ id: sb.user.id, username: poIdentifier, fullName: 'مالك المنصة' });
          show('✅ مرحباً بك في لوحة تحكم المنصة السحابية…', true);
          setTimeout(() => { window.location.href = 'platform.html'; }, 400);
        } else {
          const res = await KX.SAAS.platformLogin(poIdentifier, poPassword);
          if (!res.ok) throw new Error(res.msg);
          KX.Auth.createPlatformSession(res.user);
          window.location.href = 'platform.html';
        }
      } catch (e) {
        show(e.message || 'تعذر دخول لوحة المنصة', false);
        busy(btnPo, false, '🛰️ دخول لوحة المنصة');
      }
    };
  });
})();
