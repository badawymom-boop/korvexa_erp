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
  // 9. إمكانية تعديل وحذف القيود اليومية والأذون المخزنية للمدير (Admin)
  function injectJournalAndVoucherControls() {
    if (typeof session === 'undefined' || !session || session.role !== 'admin') return;

    // أولاً: أزرار التعديل والحذف في جدول دفتر اليومية (#jrBody)
    const jrBody = document.getElementById('jrBody');
    if (jrBody) {
      jrBody.querySelectorAll('tr').forEach(tr => {
        if (tr.dataset.saasWired) return;
        const cells = tr.querySelectorAll('td');
        if (cells.length >= 6) {
          const refText = (cells[1]?.textContent || '').trim();
          // البحث عن القيد المطابق في قاعدة البيانات
          const entries = (db.journal || db.entries || []);
          const entry = entries.find(e => (e.ref || e.id || '').toString().includes(refText) && refText !== '');
          if (entry) {
            tr.dataset.saasWired = '1';
            const lastCell = cells[cells.length - 1];
            lastCell.innerHTML += `
              <button class="btn sm ghost" style="padding:2px 6px;font-size:0.75rem;margin-right:3px;" onclick="editJournalEntry('${entry.id}')" title="تعديل القيد">✏️</button>
              <button class="btn sm danger" style="padding:2px 6px;font-size:0.75rem;" onclick="deleteJournalEntry('${entry.id}')" title="حذف القيد">🗑️</button>
            `;
          }
        }
      });
    }

    // ثانياً: أزرار التعديل والحذف في جدول الأذون المخزنية (#vchBody)
    const vchBody = document.getElementById('vchBody');
    if (vchBody) {
      vchBody.querySelectorAll('tr').forEach(tr => {
        if (tr.dataset.saasWired) return;
        const cells = tr.querySelectorAll('td');
        if (cells.length >= 8) {
          const vchNo = (cells[0]?.textContent || '').trim();
          const vchs = (db.vouchers || db.stockVouchers || []);
          const vch = vchs.find(v => (v.no || v.id || '').toString().includes(vchNo) && vchNo !== '');
          if (vch) {
            tr.dataset.saasWired = '1';
            const actionTd = document.createElement('td');
            actionTd.innerHTML = `
              <button class="btn sm ghost" style="padding:2px 6px;font-size:0.75rem;" onclick="editStockVoucher('${vch.id}')" title="تعديل الإذن">✏️</button>
              <button class="btn sm danger" style="padding:2px 6px;font-size:0.75rem;" onclick="deleteStockVoucher('${vch.id}')" title="حذف الإذن وعكس المخزون">🗑️</button>
            `;
            tr.appendChild(actionTd);
          }
        }
      });
      // إضافة رأس عمود الإجراءات إذا لم يكن موجوداً
      const vchHeadTr = vchBody.closest('table')?.querySelector('thead tr');
      if (vchHeadTr && !vchHeadTr.dataset.saasHead) {
        vchHeadTr.dataset.saasHead = '1';
        const th = document.createElement('th');
        th.textContent = 'إجراءات';
        vchHeadTr.appendChild(th);
      }
    }
  }

  // مراقبة تغيّر الجداول لإضافة الأزرار تلقائياً فور فتح الصفحة
  setInterval(injectJournalAndVoucherControls, 1200);

  // دوال حذف وتعديل القيود اليومية
  window.deleteJournalEntry = function(id) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد اليومي نهائياً؟')) return;
    const arrName = db.journal ? 'journal' : 'entries';
    const idx = (db[arrName] || []).findIndex(e => e.id === id);
    if (idx === -1) return toast('لم يتم العثور على القيد', 'err');
    const removed = db[arrName].splice(idx, 1)[0];
    if (typeof logAudit === 'function') logAudit('الحسابات العامة', 'حذف قيد يومي', removed.ref || id);
    save();
    if (typeof renderAll === 'function') renderAll();
    toast('🗑️ تم حذف القيد اليومي بنجاح');
  };

  window.editJournalEntry = function(id) {
    const arrName = db.journal ? 'journal' : 'entries';
    const entry = (db[arrName] || []).find(e => e.id === id);
    if (!entry) return toast('لم يتم العثور على القيد', 'err');

    const newMemo = prompt('تعديل بيان القيد:', entry.memo || entry.desc || '');
    if (newMemo === null) return;
    const newDate = prompt('تعديل تاريخ القيد (YYYY-MM-DD):', (entry.date || '').slice(0, 10));
    if (newDate === null) return;

    if (newMemo.trim()) { entry.memo = newMemo.trim(); entry.desc = newMemo.trim(); }
    if (newDate.trim()) entry.date = newDate.trim();

    // تعديل مبالغ سطور القيد مع ضمان التوازن
    if (Array.isArray(entry.lines) && entry.lines.length > 0) {
      let totDr = 0, totCr = 0;
      const updatedLines = entry.lines.map(l => ({ ...l }));
      for (let i = 0; i < updatedLines.length; i++) {
        const ln = updatedLines[i];
        const accName = (db.accounts || []).find(a => a.code === ln.code)?.name || ln.code;
        if (Number(ln.debit) > 0) {
          const val = prompt(`قيمة المدين لحساب (${accName}):`, ln.debit);
          if (val !== null && !isNaN(Number(val))) ln.debit = Number(val);
        } else if (Number(ln.credit) > 0) {
          const val = prompt(`قيمة الدائن لحساب (${accName}):`, ln.credit);
          if (val !== null && !isNaN(Number(val))) ln.credit = Number(val);
        }
        totDr += Number(ln.debit || 0);
        totCr += Number(ln.credit || 0);
      }
      if (Math.abs(totDr - totCr) > 0.01) {
        return toast(`❌ القيد غير متوازن (المدين ${totDr} ≠ الدائن ${totCr}) — لم يتم الحفظ`, 'err');
      }
      entry.lines = updatedLines;
    }

    if (typeof logAudit === 'function') logAudit('الحسابات العامة', 'تعديل قيد يومي', entry.ref || id);
    save();
    if (typeof renderAll === 'function') renderAll();
    toast('✅ تم تعديل القيد اليومي وحفظه بنجاح');
  };

  // دوال حذف وتعديل الأذون المخزنية (مع عكس وتحديث الأرصدة تلقائياً)
  function reverseVoucherStock(vch, multiplier = -1) {
    if (!Array.isArray(vch.items)) return;
    vch.items.forEach(it => {
      const prod = (db.products || []).find(p => p.id === it.productId || p.id === it.id);
      if (!prod) return;
      const qty = Number(it.qty || 0) * multiplier;
      if (vch.type === 'in') {
        if (typeof addStock === 'function') addStock(prod.id, vch.toLoc || vch.loc, qty);
        else prod.stock = (Number(prod.stock || 0) + qty);
      } else if (vch.type === 'out' || vch.type === 'dep') {
        if (typeof addStock === 'function') addStock(prod.id, vch.fromLoc || vch.loc, -qty);
        else prod.stock = (Number(prod.stock || 0) - qty);
      } else if (vch.type === 'move') {
        if (typeof addStock === 'function') {
          addStock(prod.id, vch.fromLoc, -qty);
          addStock(prod.id, vch.toLoc, qty);
        }
      }
    });
  }

  window.deleteStockVoucher = function(id) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا الإذن المخزني وعكس كمياته في المخزن؟')) return;
    const arrName = db.vouchers ? 'vouchers' : 'stockVouchers';
    const idx = (db[arrName] || []).findIndex(v => v.id === id);
    if (idx === -1) return toast('لم يتم العثور على الإذن', 'err');
    const vch = db[arrName][idx];

    // عكس أثر الكميات في المخزون
    reverseVoucherStock(vch, -1);
    db[arrName].splice(idx, 1);

    if (typeof logAudit === 'function') logAudit('الأذون المخزنية', 'حذف إذن مخزني وعكس رصيده', vch.no || id);
    save();
    if (typeof renderAll === 'function') renderAll();
    toast('🗑️ تم حذف الإذن المخزني وعكس أثره على المخزون بنجاح');
  };

  window.editStockVoucher = function(id) {
    const arrName = db.vouchers ? 'vouchers' : 'stockVouchers';
    const vch = (db[arrName] || []).find(v => v.id === id);
    if (!vch) return toast('لم يتم العثور على الإذن', 'err');

    const newNote = prompt('تعديل بيان / ملاحظة الإذن المخزني:', vch.note || vch.desc || '');
    if (newNote === null) return;
    const newDate = prompt('تعديل تاريخ الإذن (YYYY-MM-DD):', (vch.date || '').slice(0, 10));
    if (newDate === null) return;

    // عكس الكميات القديمة مؤقتاً
    reverseVoucherStock(vch, -1);

    if (Array.isArray(vch.items)) {
      vch.items.forEach(it => {
        const prodName = (db.products || []).find(p => p.id === it.productId || p.id === it.id)?.name || 'صنف';
        const nq = prompt(`تعديل الكمية للصنف (${prodName}):`, it.qty);
        if (nq !== null && !isNaN(Number(nq)) && Number(nq) > 0) {
          it.qty = Number(nq);
        }
      });
    }

    // تطبيق الكميات الجديدة على المخزون
    reverseVoucherStock(vch, 1);

    if (newNote.trim()) { vch.note = newNote.trim(); vch.desc = newNote.trim(); }
    if (newDate.trim()) vch.date = newDate.trim();

    if (typeof logAudit === 'function') logAudit('الأذون المخزنية', 'تعديل إذن مخزني', vch.no || id);
    save();
    if (typeof renderAll === 'function') renderAll();
    toast('✅ تم تعديل الإذن المخزني وتحديث أرصدة المخزون بنجاح');
  };
  // 10. محرك الأصول الثابتة (معايير المحاسبة IAS 16) والترحيل الآلي للقيود
  
  // ضمان وجود الحسابات الأساسية للأصول والإهلاك في شجرة الحسابات تلقائياً
  function ensureAssetAccounts() {
    if (typeof db === 'undefined' || !Array.isArray(db.accounts)) return;
    const defaults = [
      { code: '1210', name: 'آلات ومعدات وأجهزة', type: 'asset', parent: '1200' },
      { code: '1220', name: 'سيارات ووسائل نقل', type: 'asset', parent: '1200' },
      { code: '1230', name: 'أثاث وتجهيزات مكاتب', type: 'asset', parent: '1200' },
      { code: '1290', name: 'مجمع إهلاك الأصول الثابتة', type: 'asset', parent: '1200' },
      { code: '5310', name: 'مصروف إهلاك الأصول الثابتة', type: 'expense', parent: '5300' }
    ];
    let added = false;
    defaults.forEach(acc => {
      if (!db.accounts.some(a => a.code === acc.code)) {
        db.accounts.push(acc);
        added = true;
      }
    });
    if (added && typeof save === 'function') save();
  }
  setTimeout(ensureAssetAccounts, 2000);

  // ربط أزرار إضافة الأصل وقيد الإهلاك في شاشة الأصول الثابتة (#accTabAssets)
  function wireAdvancedAssetsUI() {
    const btnAdd = document.getElementById('btnAssetAdd');
    if (btnAdd && !btnAdd.dataset.iasWired) {
      btnAdd.dataset.iasWired = '1';
      btnAdd.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openAdvancedAssetModal();
      };
    }
    const btnDep = document.getElementById('btnDepOpen');
    if (btnDep && !btnDep.dataset.iasWired) {
      btnDep.dataset.iasWired = '1';
      btnDep.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openAdvancedDepreciationModal();
      };
    }
  }
  setInterval(wireAdvancedAssetsUI, 1200);

   // نافذة إضافة أصل ثابت متكاملة (التصنيف + السيريال + الموقع + الكمية + مركز التكلفة + معايير الإهلاك)
  window.openAdvancedAssetModal = function() {
    ensureAssetAccounts();
    const allAccs = (db.accounts || []).filter(a => !a.isGroup && !a.group);
    const assetAccs = allAccs.filter(a => String(a.code).startsWith('1') && !String(a.code).startsWith('129'));
    const expAccs = allAccs.filter(a => String(a.code).startsWith('5') || String(a.code).startsWith('4'));
    const treasList = (db.treasuries || []);
    const locations = [
      ...(db.branches || []).map(b => b.name),
      ...(db.warehouses || []).map(w => w.name)
    ];

    let oldM = document.getElementById('iasAssetModal');
    if (oldM) oldM.remove();

    const m = document.createElement('div');
    m.id = 'iasAssetModal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);display:flex;align-items:flex-start;justify-content:center;z-index:9999;padding:20px 15px;overflow-y:auto;';
    m.innerHTML = `
      <div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:620px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);border:1px solid var(--line,#e2e8f0);margin:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line,#e2e8f0);padding-bottom:12px;margin-bottom:16px;">
          <h3 style="margin:0;color:#2563eb;font-size:1.15rem;">🏭 بطاقة إضافة أصل ثابت (معايير المحاسبة IAS 16)</h3>
          <button onclick="document.getElementById('iasAssetModal').remove()" style="font-size:1.2rem;cursor:pointer;color:#64748b;">✖</button>
        </div>

        <!-- البيانات الأساسية والتصنيف -->
        <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">اسم الأصل *</label>
            <input id="iasName" placeholder="مثال: ماكينة تغليف / جهاز كمبيوتر Dell" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الأصل *</label>
            <select id="iasCategory" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="آلات ومعدات">آلات ومعدات إنتاج</option>
              <option value="سيارات ووسائل نقل">سيارات ووسائل نقل</option>
              <option value="أجهزة كمبيوتر وبرمجيات">أجهزة كمبيوتر وبرمجيات</option>
              <option value="أثاث وتجهيزات">أثاث وتجهيزات مكاتب</option>
              <option value="مباني وإنشاءات">مباني وإنشاءات</option>
              <option value="عدد وأدوات">عدد وأدوات</option>
              <option value="أخرى">تصنيف آخر</option>
            </select>
          </div>
        </div>

        <!-- الرقم التسلسلي والموقع وتاريخ التشغيل -->
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:0.78rem;font-weight:bold;margin-bottom:4px;">الرقم التسلسلي (Serial / لوحة)</label>
            <input id="iasSerial" placeholder="SN-9845120" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;font-weight:bold;margin-bottom:4px;">موقع / مكان الأصل *</label>
            <input id="iasLocation" list="iasLocList" placeholder="اختر أو اكتب الموقع" value="${locations[0] || 'المقر الرئيسي'}" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
            <datalist id="iasLocList">
              ${locations.map(l => `<option value="${l}">`).join('')}
              <option value="المقر الرئيسي">
              <option value="صالة الإنتاج">
            </datalist>
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;font-weight:bold;margin-bottom:4px;">تاريخ الشراء / التشغيل *</label>
            <input type="date" id="iasDate" value="${new Date().toISOString().slice(0,10)}" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
        </div>

        <!-- التوجيه المحاسبي في شجرة الحسابات -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">حساب الأصل في الشجرة *</label>
            <select id="iasAssetAcc" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              ${(assetAccs.length ? assetAccs : allAccs).map(a => `<option value="${a.code}">${a.code} — ${a.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">حساب مصروف الإهلاك *</label>
            <select id="iasExpAcc" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              ${(expAccs.length ? expAccs : allAccs).map(a => `<option value="${a.code}" ${String(a.code)==='5310'?'selected':''}>${a.code} — ${a.name}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- الكمية وتكلفة الوحدة والخردة والعمر -->
        <div style="display:grid;grid-template-columns:0.8fr 1.1fr 1.1fr 0.9fr;gap:10px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">الكمية (وحدات) *</label>
            <input type="number" id="iasQty" min="1" value="1" oninput="calcTotalAssetCost()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">تكلفة الوحدة *</label>
            <input type="number" id="iasUnitCost" min="1" step="100" placeholder="50000" oninput="calcTotalAssetCost()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">إجمالي الخردة</label>
            <input type="number" id="iasSalvage" min="0" value="0" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">العمر (سنوات) *</label>
            <input type="number" id="iasYears" min="1" value="5" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
        </div>

        <div id="iasTotalBanner" style="background:#eff6ff;border:1px solid #bfdbfe;padding:8px 12px;border-radius:8px;font-size:0.85rem;color:#1e40af;margin-bottom:12px;display:flex;justify-content:space-between;">
          <span>إجمالي التكلفة الرأسمالية للأصل:</span>
          <b id="iasTotalCostDisplay">0.00 ج.م</b>
        </div>

        <!-- طريقة الإهلاك وجهة الدفع -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">طريقة الإهلاك المحاسبية *</label>
            <select id="iasMethod" onchange="document.getElementById('iasUnitsWrap').style.display = this.value==='units'?'block':'none'" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="straight">القسط الثابت (Straight-Line)</option>
              <option value="declining">القسط المتناقص المضاعف (Double-Declining)</option>
              <option value="syd">مجموع أرقام السنوات (SYD)</option>
              <option value="units">وحدات الإنتاج (Units of Production)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">جهة الدفع / التمويل</label>
            <select id="iasPaySource" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="opening">رصيد افتتاحي / رأس المال (3100)</option>
              ${treasList.map(t => `<option value="treas_${t.id}">نقداً/تحويل من: ${t.name}</option>`).join('')}
            </select>
          </div>
        </div>

        <div id="iasUnitsWrap" style="display:none;margin-bottom:12px;">
          <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">إجمالي الوحدات الإنتاجية المقدرة لعمر الأصل</label>
          <input type="number" id="iasTotalUnits" min="1" value="100000" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
        </div>

        <!-- خيار مركز التكلفة -->
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:10px;margin-bottom:14px;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;font-size:0.88rem;color:#0f172a;">
            <input type="checkbox" id="iasIsCostCenter" onchange="document.getElementById('iasCCNameWrap').style.display = this.checked?'block':'none'" style="width:18px;height:18px;accent-color:#2563eb;">
            🎯 اعتبار هذا الأصل مركز تكلفة مستقل (Cost Center)
          </label>
          <div id="iasCCNameWrap" style="display:none;margin-top:8px;">
            <input id="iasCCName" placeholder="اسم مركز التكلفة (يُملأ تلقائياً باسم الأصل إذا تُرك فارغاً)" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;font-size:0.85rem;">
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">ملاحظات فنية إضافية</label>
          <input id="iasNotes" placeholder="المورد، الضمان، المواصفات الفنية..." style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;">
        </div>

        <button onclick="saveAdvancedAsset()" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:0.95rem;cursor:pointer;">
          💾 حفظ الأصل وترحيل القيد المحاسبي آلياً
        </button>
      </div>
    `;
    document.body.appendChild(m);

    window.calcTotalAssetCost = function() {
      const q = Math.max(1, Number(document.getElementById('iasQty').value || 1));
      const uc = Math.max(0, Number(document.getElementById('iasUnitCost').value || 0));
      document.getElementById('iasTotalCostDisplay').textContent = (q * uc).toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ج.م';
    };
  };

  window.saveAdvancedAsset = function() {
    const name = document.getElementById('iasName').value.trim();
    const category = document.getElementById('iasCategory').value;
    const serial = document.getElementById('iasSerial').value.trim();
    const location = document.getElementById('iasLocation').value.trim() || 'المقر الرئيسي';
    const date = document.getElementById('iasDate').value;
    const assetAcc = document.getElementById('iasAssetAcc').value;
    const expAcc = document.getElementById('iasExpAcc').value;
    const qty = Math.max(1, Number(document.getElementById('iasQty').value || 1));
    const unitCost = Number(document.getElementById('iasUnitCost').value || 0);
    const totalCost = qty * unitCost;
    const salvage = Number(document.getElementById('iasSalvage').value || 0);
    const years = Math.max(1, Number(document.getElementById('iasYears').value || 5));
    const method = document.getElementById('iasMethod').value;
    const totalUnits = Number(document.getElementById('iasTotalUnits').value || 0);
    const paySrc = document.getElementById('iasPaySource').value;
    const isCostCenter = document.getElementById('iasIsCostCenter').checked;
    const ccName = document.getElementById('iasCCName').value.trim() || name;
    const notes = document.getElementById('iasNotes').value.trim();

    if (!name || totalCost <= 0) return toast('⚠️ يرجى إدخال اسم الأصل وتكلفة الوحدة الصحيحة', 'err');
    if (salvage >= totalCost) return toast('⚠️ القيمة التخريدية يجب أن تكون أقل من إجمالي التكلفة', 'err');

    if (!Array.isArray(db.assets)) db.assets = [];
    const assetCode = 'FA-' + String(db.assets.length + 1).padStart(3, '0');
    const assetId = 'AST-' + Date.now();

    // إنشاء مركز تكلفة مستقل إذا اختار المستخدم ذلك
    let costCenterId = null;
    if (isCostCenter) {
      if (!Array.isArray(db.costCenters)) db.costCenters = [];
      costCenterId = 'CC-' + assetCode;
      db.costCenters.push({ id: costCenterId, code: costCenterId, name: ccName, assetId, active: true });
    }

    const newAsset = {
      id: assetId,
      code: assetCode,
      name: qty > 1 ? `${name} (${qty} وحدة)` : name,
      baseName: name,
      category,
      serialNumber: serial,
      location,
      quantity: qty,
      unitCost,
      date,
      cost: totalCost,
      salvageValue: salvage,
      lifeYears: years,
      lifeMonths: years * 12,
      depMethod: method,
      totalUnits,
      producedUnits: 0,
      assetAccount: assetAcc,
      depExpAccount: expAcc,
      accumDepAccount: '1290',
      accumDep: 0,
      isCostCenter,
      costCenterId,
      costCenterName: isCostCenter ? ccName : null,
      notes,
      status: 'active'
    };
    db.assets.push(newAsset);

    // الترحيل الآلي لقيد إثبات شراء الأصل في دفتر اليومية
    let creditCode = '3100';
    if (paySrc.startsWith('treas_')) {
      const tId = paySrc.replace('treas_', '');
      const tr = (db.treasuries || []).find(x => x.id === tId);
      if (tr) {
        tr.balance = Number(tr.balance || 0) - totalCost;
        creditCode = tr.accCode || '1110';
      }
    }

    const jrArr = db.journal || db.entries || [];
    jrArr.push({
      id: 'JR-' + Date.now(),
      date,
      ref: assetCode,
      src: 'ast',
      costCenter: costCenterId,
      memo: `إثبات شراء أصل: ${newAsset.name} | الموقع: ${location}${serial ? ' | SN: ' + serial : ''}`,
      lines: [
        { code: assetAcc, debit: totalCost, credit: 0, costCenter: costCenterId },
        { code: creditCode, debit: 0, credit: totalCost }
      ]
    });

    if (typeof logAudit === 'function') logAudit('الأصول الثابتة', 'إضافة أصل ثابت متكامل', `${newAsset.name} — ${location}`);
    save();
    if (typeof renderAll === 'function') renderAll();
    document.getElementById('iasAssetModal').remove();
    toast('✅ تم حفظ الأصل وبياناته الفنية وترحيل القيد آلياً!');
  };

    const name = document.getElementById('iasName').value.trim();
    const date = document.getElementById('iasDate').value;
    const assetAcc = document.getElementById('iasAssetAcc').value;
    const expAcc = document.getElementById('iasExpAcc').value;
    const cost = Number(document.getElementById('iasCost').value || 0);
    const salvage = Number(document.getElementById('iasSalvage').value || 0);
    const years = Math.max(1, Number(document.getElementById('iasYears').value || 5));
    const method = document.getElementById('iasMethod').value;
    const totalUnits = Number(document.getElementById('iasTotalUnits').value || 0);
    const paySrc = document.getElementById('iasPaySource').value;

    if (!name || cost <= 0) return toast('⚠️ يرجى إدخال اسم الأصل وتكلفته الصحيحة', 'err');
    if (salvage >= cost) return toast('⚠️ القيمة التخريدية يجب أن تكون أقل من التكلفة', 'err');

    if (!Array.isArray(db.assets)) db.assets = [];
    const assetId = 'AST-' + Date.now();
    const newAsset = {
      id: assetId,
      code: 'FA-' + String(db.assets.length + 1).padStart(3, '0'),
      name,
      category: (db.accounts || []).find(a => a.code === assetAcc)?.name || 'أصول ثابتة',
      date,
      cost,
      salvageValue: salvage,
      lifeYears: years,
      lifeMonths: years * 12,
      depMethod: method,
      totalUnits,
      producedUnits: 0,
      assetAccount: assetAcc,
      depExpAccount: expAcc,
      accumDepAccount: '1290',
      accumDep: 0,
      status: 'active'
    };
    db.assets.push(newAsset);

    // الترحيل الآلي لقيد إثبات شراء الأصل في دفتر اليومية
    let creditCode = '3100'; // رأس المال / أرصدة افتتاحية
    if (paySrc.startsWith('treas_')) {
      const tId = paySrc.replace('treas_', '');
      const tr = (db.treasuries || []).find(x => x.id === tId);
      if (tr) {
        tr.balance = Number(tr.balance || 0) - cost;
        creditCode = tr.accCode || '1110';
      }
    }

    const jrArr = db.journal || db.entries || [];
    jrArr.push({
      id: 'JR-' + Date.now(),
      date,
      ref: newAsset.code,
      src: 'ast',
      memo: `إثبات شراء أصل ثابت: ${name} (${method})`,
      lines: [
        { code: assetAcc, debit: cost, credit: 0 },
        { code: creditCode, debit: 0, credit: cost }
      ]
    });

    if (typeof logAudit === 'function') logAudit('الأصول الثابتة', 'إضافة أصل وترحيل قيده آلياً', `${name} (${cost})`);
    save();
    if (typeof renderAll === 'function') renderAll();
    document.getElementById('iasAssetModal').remove();
    toast('✅ تم إضافة الأصل وترحيل قيد الإثبات آلياً في دفتر اليومية!');
  };

  // نافذة احتساب وترحيل قيد الإهلاك الدوري وفقاً لطريقة كل أصل
  window.openAdvancedDepreciationModal = function() {
    const activeAssets = (db.assets || []).filter(a => (a.cost - (a.accumDep || 0) - (a.salvageValue || 0)) > 0);
    if (!activeAssets.length) return toast('لا توجد أصول نشطة قابلة للإهلاك حالياً', 'warn');

    let oldM = document.getElementById('iasDepModal');
    if (oldM) oldM.remove();

    const rowsHtml = activeAssets.map(a => {
      const bookVal = Number(a.cost) - Number(a.accumDep || 0);
      const depreciableBase = Number(a.cost) - Number(a.salvageValue || 0);
      const years = Number(a.lifeYears || (a.lifeMonths ? a.lifeMonths / 12 : 5));
      const method = a.depMethod || 'straight';
      let suggestedMonthly = 0;

      if (method === 'straight') {
        suggestedMonthly = depreciableBase / (years * 12);
      } else if (method === 'declining') {
        const rate = (2 / years) / 12;
        suggestedMonthly = bookVal * rate;
      } else if (method === 'syd') {
        const sumYears = (years * (years + 1)) / 2;
        const elapsedYears = Math.floor((a.accumDep || 0) / (depreciableBase / years));
        const remYears = Math.max(1, years - elapsedYears);
        suggestedMonthly = (depreciableBase * (remYears / sumYears)) / 12;
      } else if (method === 'units') {
        suggestedMonthly = 0; // يُحسب بناءً على وحدات الإنتاج المدخلة
      }

      // ألا يتجاوز القسط القيمة القابلة للإهلاك المتبقية
      const maxAllowed = Math.max(0, bookVal - Number(a.salvageValue || 0));
      suggestedMonthly = Math.min(maxAllowed, Math.round(suggestedMonthly * 100) / 100);

      const methodNames = { straight: 'قسط ثابت', declining: 'قسط متناقص', syd: 'مجموع السنوات', units: 'وحدات إنتاج' };
      return `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;"><b>${a.name}</b><br><span style="font-size:0.75rem;color:#64748b;">${methodNames[method] || 'قسط ثابت'} | دفتري: ${bookVal.toFixed(2)}</span></td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
            ${method === 'units'
              ? `<input type="number" placeholder="وحدات الفترة" oninput="calcUnitsDep('${a.id}', this.value, ${depreciableBase}, ${a.totalUnits || 1}, ${maxAllowed})" style="width:110px;padding:6px;border:1px solid #cbd5e1;border-radius:6px;">`
              : `<span style="font-size:0.8rem;color:#475569;">تلقائي حسب المعيار</span>`
            }
          </td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
            <input type="number" class="dep-amt-inp" data-id="${a.id}" id="depVal_${a.id}" value="${suggestedMonthly}" min="0" max="${maxAllowed}" step="0.01" style="width:110px;padding:6px;border:1px solid #2563eb;border-radius:6px;font-weight:bold;">
          </td>
        </tr>
      `;
    }).join('');

    const m = document.createElement('div');
    m.id = 'iasDepModal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.7);display:flex;align-items:center;justify-content:center;z-index:9999;padding:15px;';
    m.innerHTML = `
      <div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:620px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:14px;">
          <h3 style="margin:0;color:#2563eb;">📉 احتساب وترحيل قيد الإهلاك الدوري</h3>
          <button onclick="document.getElementById('iasDepModal').remove()" style="font-size:1.2rem;cursor:pointer;">✖</button>
        </div>
        <div style="margin-bottom:12px;">
          <label style="font-size:0.82rem;font-weight:bold;">تاريخ قيد الإهلاك:</label>
          <input type="date" id="iasDepDate" value="${new Date().toISOString().slice(0,10)}" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;margin-right:8px;">
        </div>
        <div style="max-height:300px;overflow-y:auto;margin-bottom:16px;">
          <table style="width:100%;border-collapse:collapse;font-size:0.88rem;min-width:100%;">
            <thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الأصل وطريقة الإهلاك</th><th style="padding:8px;text-align:right;">وحدات الإنتاج</th><th style="padding:8px;text-align:right;">قسط الإهلاك</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <button onclick="postAdvancedDepreciation()" style="width:100%;padding:12px;background:#10b981;color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:0.95rem;cursor:pointer;">
          ✅ اعتماد وترحيل قيد الإهلاك آلياً لدفتر اليومية
        </button>
      </div>
    `;
    document.body.appendChild(m);

    window.calcUnitsDep = function(id, units, base, totalU, maxA) {
      const val = Math.min(maxA, Math.round(((base / Math.max(1, totalU)) * Number(units || 0)) * 100) / 100);
      const inp = document.getElementById('depVal_' + id);
      if (inp) inp.value = val;
    };
  };

  window.postAdvancedDepreciation = function() {
    const depDate = document.getElementById('iasDepDate').value;
    const inputs = document.querySelectorAll('.dep-amt-inp');
    const jrArr = db.journal || db.entries || [];
    let totalPosted = 0;

    inputs.forEach(inp => {
      const amt = Number(inp.value || 0);
      if (amt <= 0) return;
      const asset = (db.assets || []).find(a => a.id === inp.dataset.id);
      if (!asset) return;

      asset.accumDep = Number(asset.accumDep || 0) + amt;
      totalPosted += amt;

      const expAcc = asset.depExpAccount || '5310';
      const accumAcc = asset.accumDepAccount || '1290';

      // ترحيل القيد المحاسبي لكل أصل على حسابه المخصص
      jrArr.push({
        id: 'JR-DEP-' + Date.now() + '-' + Math.floor(Math.random()*100),
        date: depDate,
        ref: 'DEP-' + (asset.code || ''),
        src: 'ast',
        memo: `قسط إهلاك دوري (${asset.depMethod || 'قسط ثابت'}) — ${asset.name}`,
        lines: [
          { code: expAcc, debit: amt, credit: 0 },
          { code: accumAcc, debit: 0, credit: amt }
        ]
      });
    });

    if (totalPosted <= 0) return toast('⚠️ يرجى إدخال قيمة إهلاك أكبر من صفر', 'warn');

    if (typeof logAudit === 'function') logAudit('الأصول الثابتة', 'ترحيل قيد إهلاك آلي', `الإجمالي: ${totalPosted}`);
    save();
    if (typeof renderAll === 'function') renderAll();
    document.getElementById('iasDepModal').remove();
    toast(`✅ تم ترحيل قيود الإهلاك بإجمالي ${totalPosted.toFixed(2)} ج.م إلى ميزان المراجعة والقوائم المالية!`);
  };

})();
