/* ===== Korvexa SaaS Complete Engine (saas-features.js) ===== */
(function() {
  // 1. ضمان وجود عنصر الفروع لمنع توقف الجافاسكريبت
  if (!document.getElementById('branchBox')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="branchBox" style="display:none"><select id="branchSelect"></select></div>');
  }

  // 2. توليد رمز دعم فني متغير كل ساعة (6 أرقام)
  window.getSupportPin = function() {
    const orgId = localStorage.getItem('korvexa_org_id') || 'LOCAL';
    const hourSlot = Math.floor(Date.now() / (1000 * 60 * 60));
    let hash = 0;
    const str = orgId + '-' + hourSlot;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return String(Math.abs(hash) % 900000 + 100000);
  };

  // 3. مزامنة كود الحساب ورمز الدعم المتغير مع Supabase
  window.syncSupportCodes = async function() {
    const orgId = localStorage.getItem('korvexa_org_id');
    if (!orgId || typeof db === 'undefined' || !db.sync || !db.sync.url) return;
    const accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
    const pin = getSupportPin();
    try {
      await fetch(`${db.sync.url}/rest/v1/organizations?id=eq.${orgId}`, {
        method: 'PATCH',
        headers: syncHeaders(),
        body: JSON.stringify({ account_code: accCode, support_pin: pin })
      });
    } catch (e) {}
  };
  setTimeout(syncSupportCodes, 2500);

  // 4. القائمة المنسدلة العلوية النظيفة للمستخدم والمدير
  window.buildUserMenuItems = function() {
    const out = [{sec: 'حسابي الشخصي'}];
    out.push({ ic: '✏️', t: 'تغيير اسم المستخدم', p: true, fn: () => changeMyUsername() });
    out.push({ ic: '🔑', t: 'تغيير كلمة المرور', p: true, fn: () => changeMyPassword() });

    if (typeof session !== 'undefined' && session && session.role === 'admin') {
      const orgId = localStorage.getItem('korvexa_org_id') || 'LOCAL00';
      const accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
      const pin = getSupportPin();

      out.push({sec: 'الاشتراك والدعم الفني'});
      out.push({ ic: '💎', t: 'تفاصيل الاشتراك والتجديد', p: true, fn: () => openSubscriptionModal() });
      out.push({
        ic: '🆔',
        t: 'كود الحساب: ' + accCode,
        p: true,
        fn: () => {
          navigator.clipboard?.writeText(accCode);
          toast('تم نسخ كود الحساب: ' + accCode + ' ✅');
        }
      });
      out.push({
        ic: '🔐',
        t: 'رمز الدعم: ' + pin,
        p: true,
        fn: () => {
          syncSupportCodes();
          navigator.clipboard?.writeText(pin);
          toast('تم نسخ رمز الدعم المؤقت (' + pin + ') — يتجدد كل ساعة ✅');
        }
      });
      out.push({
        ic: '📞',
        t: 'الدعم الفني: 01003372099',
        p: true,
        fn: () => window.open('https://wa.me', '_blank')
      });
    }

    out.push({exit: true, ic: '🚪', t: 'تسجيل الخروج', p: true, fn: () => $('btnLogout').click()});
    return out;
  };

  // 5. تغيير اسم المستخدم وكلمة المرور بأمان
  window.changeMyUsername = function() {
    if (!session) return;
    const newUn = prompt('أدخل اسم المستخدم الجديد (للدخول):', session.username);
    if (!newUn || !newUn.trim()) return;
    const cleanUn = newUn.trim();
    if (db.users.some(x => x.id !== session.id && x.username.toLowerCase() === cleanUn.toLowerCase())) {
      return toast('اسم المستخدم هذا مستخدم بالفعل لموظف آخر', 'err');
    }
    const u = db.users.find(x => x.id === session.id);
    if (u) {
      u.username = cleanUn;
      session = u;
      save();
      toast('تم تغيير اسم المستخدم بنجاح إلى: ' + cleanUn + ' ✅');
    }
  };

  window.changeMyPassword = async function() {
    if (!session) return;
    const p1 = prompt('أدخل كلمة المرور الجديدة (4 أحرف على الأقل):');
    if (!p1 || p1.length < 4) return toast('كلمة المرور قصيرة جداً', 'err');
    const p2 = prompt('أعد إدخال كلمة المرور الجديدة للتأكيد:');
    if (p1 !== p2) return toast('كلمتا المرور غير متطابقتين', 'err');
    const u = db.users.find(x => x.id === session.id);
    if (u) {
      await upgradePw(u, p1);
      session = u;
      toast('تم تحديث كلمة المرور وحفظها بنجاح ✅');
    }
  };

  // 6. نافذة تفاصيل الاشتراك والتجديد وحساب التكلفة
  window.openSubscriptionModal = async function() {
    const orgId = localStorage.getItem('korvexa_org_id');
    if (!orgId || !db.sync || !db.sync.url) return toast('هذا الحساب يعمل محلياً فقط', 'err');

    toast('⏳ جاري جلب تفاصيل الاشتراك...');
    let org = { plan: 'trial', max_users: 2, base_price: 500, extra_user_price: 200, expires_at: null };
    try {
      const res = await fetch(`${db.sync.url}/rest/v1/organizations?id=eq.${orgId}&select=*`, { headers: syncHeaders() });
      const rows = await res.json();
      if (rows && rows[0]) org = rows[0];
    } catch (e) {}

    const expDate = org.expires_at ? new Date(org.expires_at) : new Date();
    const diffDays = Math.max(0, Math.ceil((expDate - new Date()) / (1000 * 60 * 60 * 24)));
    const accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
    const baseP = Number(org.base_price || 500);
    const extraP = Number(org.extra_user_price || 200);
    const curUsers = Number(org.max_users || 1);

    let oldM = document.getElementById('subModalOverlay');
    if (oldM) oldM.remove();

    const overlay = document.createElement('div');
    overlay.id = 'subModalOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:15px;';
    overlay.innerHTML = `
      <div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:460px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.3);border:1px solid var(--line,#e2e8f0);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line,#e2e8f0);padding-bottom:12px;margin-bottom:16px;">
          <h3 style="margin:0;font-size:1.15rem;color:#2563eb;">💎 تفاصيل الاشتراك والتجديد</h3>
          <button onclick="document.getElementById('subModalOverlay').remove()" style="font-size:1.2rem;cursor:pointer;color:#64748b;">✖</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:rgba(37,99,235,0.06);padding:14px;border-radius:12px;margin-bottom:18px;font-size:0.88rem;">
          <div>كود الحساب: <b>${accCode}</b></div>
          <div>نوع الباقة: <b style="color:#2563eb;">${org.plan === 'pro' ? 'مدفوعة (Pro)' : 'تجريبية (Trial)'}</b></div>
          <div>المستخدمون الحاليون: <b>${curUsers} مستخدم</b></div>
          <div>المدة المتبقية: <b style="color:${diffDays <= 5 ? '#ef4444' : '#10b981'};">${diffDays} يوم</b></div>
        </div>
        <h4 style="margin:0 0 10px;font-size:0.95rem;">🔄 تجديد أو ترقية الباقة:</h4>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">مدة التجديد</label>
            <select id="renewMonths" onchange="calcRenewPrice()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="1">شهر واحد (30 يوم)</option>
              <option value="3">3 أشهر</option>
              <option value="6">6 أشهر</option>
              <option value="12">سنة كاملة (12 شهر)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">عدد المستخدمين الإجمالي</label>
            <input type="number" id="renewUsers" value="${curUsers}" min="1" oninput="calcRenewPrice()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
        </div>
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:10px;text-align:center;margin-bottom:16px;">
          <div style="font-size:0.82rem;color:#166534;">إجمالي قيمة الاشتراك المطلوبة:</div>
          <div id="renewTotalCost" style="font-size:1.5rem;font-weight:800;color:#15803d;">0 ج.م</div>
          <div id="renewFormula" style="font-size:0.75rem;color:#475569;margin-top:2px;"></div>
        </div>
        <button onclick="sendRenewalWhatsApp('${accCode}', '${org.name || ''}')" style="width:100%;padding:12px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:0.95rem;cursor:pointer;">
          📲 إرسال طلب التجديد عبر واتساب
        </button>
      </div>
    `;
    document.body.appendChild(overlay);

    window.calcRenewPrice = function() {
      const months = Number(document.getElementById('renewMonths').value || 1);
      const users = Math.max(1, Number(document.getElementById('renewUsers').value || 1));
      const monthly = baseP + ((users - 1) * extraP);
      const total = monthly * months;
      document.getElementById('renewTotalCost').textContent = total + ' ج.م';
      document.getElementById('renewFormula').textContent = `(${baseP} مدير + ${users - 1} إضافي × ${extraP}) × ${months} شهر`;
    };
    window.calcRenewPrice();
  };

  window.sendRenewalWhatsApp = function(accCode, storeName) {
    const months = document.getElementById('renewMonths').value;
    const users = document.getElementById('renewUsers').value;
    const total = document.getElementById('renewTotalCost').textContent;
    const msg = `مرحباً دعم Korvexa، أرغب في تجديد اشتراك متجري:\n- المتجر: ${storeName}\n- كود الحساب: ${accCode}\n- المدة: ${months} شهر\n- عدد المستخدمين: ${users}\n- الإجمالي: ${total}`;
    const waUrl = 'https://wa.me' + '201003372099' + '?text=' + encodeURIComponent(msg);
    window.open(waUrl, '_blank');
  };
    // 7. تجديد تصريح الجلسة السحابية تلقائياً لمنع خطأ HTTP 401
  async function autoRefreshCloudToken() {
    const refreshTok = localStorage.getItem('korvexa_refresh_token');
    if (!refreshTok || typeof db === 'undefined' || !db.sync || !db.sync.url) return;
    try {
      const res = await fetch(`${db.sync.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          'apikey': db.sync.key,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: refreshTok })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.access_token) localStorage.setItem('korvexa_token', data.access_token);
        if (data.refresh_token) localStorage.setItem('korvexa_refresh_token', data.refresh_token);
      }
    } catch (e) {}
  }
  setTimeout(autoRefreshCloudToken, 3000);
  setInterval(autoRefreshCloudToken, 40 * 60 * 1000); // تجديد كل 40 دقيقة
  // 8. محرك المزامنة اللحظية بين الأجهزة والموظفين (Auto-Pull كل 15 ثانية)
  let isPullingCloud = false;
  window.pullFromCloudSilently = async function(forceNotify = false) {
    const orgId = localStorage.getItem('korvexa_org_id');
    if (!orgId || isPullingCloud || typeof db === 'undefined' || !db.sync || !db.sync.url) return;
    
    isPullingCloud = true;
    try {
      const res = await fetch(`${db.sync.url}/rest/v1/korvexa_documents?id=eq.${orgId}&select=data,updated_at`, {
        headers: syncHeaders()
      });
      if (!res.ok) { isPullingCloud = false; return; }
      const rows = await res.json();
      if (!rows || !rows[0] || !rows[0].data) { isPullingCloud = false; return; }

      const remoteTime = rows[0].updated_at;
      const localSeen = db.sync.lastRemoteSeen || '';

      // إذا كانت هناك نسخة أحدث في السحابة رفعها موظف آخر
      if (remoteTime && remoteTime !== localSeen) {
        const remoteData = rows[0].data;
        if (remoteData && Object.keys(remoteData).length > 0) {
          const currentSync = Object.assign({}, db.sync, {
            lastRemoteSeen: remoteTime,
            lastPush: remoteTime
          });
          remoteData.sync = currentSync;
          localStorage.setItem('korvexa_v4', JSON.stringify(remoteData));
          
          // تحديث البيانات في الذاكرة وإعادة رسم الشاشة الحالية فوراً
          if (typeof load === 'function') load();
          if (typeof renderAll === 'function') renderAll();
          if (forceNotify && typeof toast === 'function') {
            toast('☁️ تم جلب أحدث الفواتير والحركات من السحابة ✅');
          }
        }
      } else if (forceNotify && typeof toast === 'function') {
        toast('بياناتك محدّثة بأحدث نسخة على السحابة ✅');
      }
    } catch (e) {}
    isPullingCloud = false;
  };

  // فحص السحابة تلقائياً كل 15 ثانية لجلب حركات الموظفين الآخرين
  setInterval(() => pullFromCloudSilently(false), 15000);

  // إضافة زر مزامنة سريعة في الشريط العلوي
  setTimeout(() => {
    const topbar = document.getElementById('topbar');
    if (topbar && !document.getElementById('btnQuickSync')) {
      const btn = document.createElement('button');
      btn.id = 'btnQuickSync';
      btn.className = 'btn ghost';
      btn.title = 'مزامنة وجلب حركات الموظفين الآن';
      btn.innerHTML = '☁️';
      btn.onclick = () => pullFromCloudSilently(true);
      const btnTheme = document.getElementById('btnTheme');
      if (btnTheme) topbar.insertBefore(btn, btnTheme);
    }
  }, 1500);

})();
