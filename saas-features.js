/* ============================================================================
Korvexa Cloud ERP - saas-features.js v3.0
نسخة نظيفة 100% - مع ميزة تعديل القيد التفصيلي
================================================================================ */
(function() {
'use strict';

// 1. ضمان وجود عنصر الفروع
if (!document.getElementById('branchBox')) {
  document.body.insertAdjacentHTML('beforeend', '<div id="branchBox" style="display:none;"><select id="branchSelect"></select></div>');
}

// 2. رمز دعم فني متغير كل ساعة
window.getSupportPin = function() {
  var orgId = localStorage.getItem('korvexa_org_id') || 'LOCAL';
  var hourSlot = Math.floor(Date.now() / 3600000);
  var hash = 0;
  var str = orgId + '-' + hourSlot;
  for (var i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return String(Math.abs(hash) % 900000 + 100000);
};

window.syncSupportCodes = async function() {
  var orgId = localStorage.getItem('korvexa_org_id');
  if (!orgId || typeof db === 'undefined' || !db.sync || !db.sync.url) return;
  var accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
  var pin = getSupportPin();
  try {
    await fetch(db.sync.url + '/rest/v1/organizations?id=eq.' + orgId, {
      method: 'PATCH',
      headers: syncHeaders(),
      body: JSON.stringify({ account_code: accCode, support_pin: pin })
    });
  } catch (e) {}
};
setTimeout(syncSupportCodes, 2500);

// 3. قائمة المستخدم
window.buildUserMenuItems = function() {
  var out = [{sec: 'حسابي الشخصي'}];
  out.push({ ic: '✏️', t: 'تغيير اسم المستخدم', p: true, fn: function() { changeMyUsername(); } });
  out.push({ ic: '🔑', t: 'تغيير كلمة المرور', p: true, fn: function() { changeMyPassword(); } });
  if (typeof session !== 'undefined' && session && session.role === 'admin') {
    var orgId = localStorage.getItem('korvexa_org_id') || 'LOCAL00';
    var accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
    var pin = getSupportPin();
    out.push({sec: 'الاشتراك والدعم الفني'});
    out.push({ ic: '💎', t: 'تفاصيل الاشتراك والتجديد', p: true, fn: function() { openSubscriptionModal(); } });
    out.push({
      ic: '🆔',
      t: 'كود الحساب: ' + accCode,
      p: true,
      fn: function() {
        if (navigator.clipboard) navigator.clipboard.writeText(accCode);
        toast('تم نسخ كود الحساب: ' + accCode + ' ✅');
      }
    });
    out.push({
      ic: '🔐',
      t: 'رمز الدعم المتغير: ' + pin,
      p: true,
      fn: function() {
        syncSupportCodes();
        if (navigator.clipboard) navigator.clipboard.writeText(pin);
        toast('تم نسخ رمز الدعم المؤقت (' + pin + ') ✅');
      }
    });
    out.push({
      ic: '📞',
      t: 'الدعم الفني: 01003372099',
      p: true,
      fn: function() { window.open('https://wa.me201003372099', '_blank'); }
    });
  }
  out.push({exit: true, ic: '🚪', t: 'تسجيل الخروج', p: true, fn: function() { var b = document.getElementById('btnLogout'); if (b) b.click(); }});
  return out;
};

window.changeMyUsername = function() {
  if (!session) return;
  var newUn = prompt('أدخل اسم المستخدم الجديد:', session.username);
  if (!newUn || !newUn.trim()) return;
  var cleanUn = newUn.trim();
  if (db.users.some(function(x) { return x.id !== session.id && x.username.toLowerCase() === cleanUn.toLowerCase(); })) {
    return toast('اسم المستخدم مستخدم بالفعل', 'err');
  }
  var u = db.users.find(function(x) { return x.id === session.id; });
  if (u) { u.username = cleanUn; session = u; save(); toast('تم تغيير اسم المستخدم بنجاح ✅'); }
};

window.changeMyPassword = async function() {
  if (!session) return;
  var p1 = prompt('أدخل كلمة المرور الجديدة (4 أحرف على الأقل):');
  if (!p1 || p1.length < 4) return toast('كلمة المرور قصيرة جداً', 'err');
  var p2 = prompt('أعد إدخال كلمة المرور للتأكيد:');
  if (p1 !== p2) return toast('كلمتا المرور غير متطابقتين', 'err');
  var u = db.users.find(function(x) { return x.id === session.id; });
  if (u) { await upgradePw(u, p1); session = u; toast('تم تحديث كلمة المرور بنجاح ✅'); }
};

// 4. نافذة الاشتراك
window.openSubscriptionModal = async function() {
  var orgId = localStorage.getItem('korvexa_org_id');
  if (!orgId || !db.sync || !db.sync.url) return toast('هذا الحساب يعمل محلياً فقط', 'err');
  toast('⏳ جاري جلب تفاصيل الاشتراك...');
  var org = { plan: 'trial', max_users: 2, base_price: 500, extra_user_price: 200, expires_at: null };
  try {
    var res = await fetch(db.sync.url + '/rest/v1/organizations?id=eq.' + orgId + '&select=*', { headers: syncHeaders() });
    var rows = await res.json();
    if (rows && rows[0]) org = rows[0];
  } catch (e) {}
  var expDate = org.expires_at ? new Date(org.expires_at) : new Date();
  var diffDays = Math.max(0, Math.ceil((expDate - new Date()) / 86400000));
  var accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
  var baseP = Number(org.base_price || 500);
  var extraP = Number(org.extra_user_price || 200);
  var curUsers = Number(org.max_users || 1);
  var oldM = document.getElementById('subModalOverlay');
  if (oldM) oldM.remove();
  var overlay = document.createElement('div');
  overlay.id = 'subModalOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:15px;';
  overlay.innerHTML =
    '<div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:460px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.3);border:1px solid var(--line,#e2e8f0);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line,#e2e8f0);padding-bottom:12px;margin-bottom:16px;">' +
        '<h3 style="margin:0;font-size:1.15rem;color:#2563eb;">💎 تفاصيل الاشتراك والتجديد</h3>' +
        '<button onclick="document.getElementById(\'subModalOverlay\').remove()" style="font-size:1.2rem;cursor:pointer;color:#64748b;">✖</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:rgba(37,99,235,0.06);padding:14px;border-radius:12px;margin-bottom:18px;font-size:0.88rem;">' +
        '<div>كود الحساب: <b>' + accCode + '</b></div>' +
        '<div>نوع الباقة: <b style="color:#2563eb;">' + (org.plan === 'pro' ? 'مدفوعة (Pro)' : 'تجريبية (Trial)') + '</b></div>' +
        '<div>المستخدمون الحاليون: <b>' + curUsers + ' مستخدم</b></div>' +
        '<div>المدة المتبقية: <b style="color:' + (diffDays <= 5 ? '#ef4444' : '#10b981') + ';">' + diffDays + ' يوم</b></div>' +
      '</div>' +
      '<h4 style="margin:0 0 10px;font-size:0.95rem;">🔄 تجديد أو ترقية الباقة:</h4>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">' +
        '<div>' +
          '<label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">مدة التجديد</label>' +
          '<select id="renewMonths" onchange="calcRenewPrice()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' +
            '<option value="1">شهر واحد (30 يوم)</option><option value="3">3 أشهر</option><option value="6">6 أشهر</option><option value="12">سنة كاملة (12 شهر)</option>' +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">عدد المستخدمين الإجمالي</label>' +
          '<input type="number" id="renewUsers" value="' + curUsers + '" min="1" oninput="calcRenewPrice()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' +
        '</div>' +
      '</div>' +
      '<div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:10px;text-align:center;margin-bottom:16px;">' +
        '<div style="font-size:0.82rem;color:#166534;">إجمالي قيمة الاشتراك المطلوبة:</div>' +
        '<div id="renewTotalCost" style="font-size:1.5rem;font-weight:800;color:#15803d;">0 ج.م</div>' +
        '<div id="renewFormula" style="font-size:0.75rem;color:#475569;margin-top:2px;"></div>' +
      '</div>' +
      '<button onclick="sendRenewalWhatsApp(\'' + accCode + '\', \'' + (org.name || '') + '\')" style="width:100%;padding:12px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:0.95rem;cursor:pointer;">📲 إرسال طلب التجديد عبر واتساب</button>' +
    '</div>';
  document.body.appendChild(overlay);
  window.calcRenewPrice = function() {
    var months = Number(document.getElementById('renewMonths').value || 1);
    var users = Math.max(1, Number(document.getElementById('renewUsers').value || 1));
    var monthly = baseP + ((users - 1) * extraP);
    var total = monthly * months;
    document.getElementById('renewTotalCost').textContent = total + ' ج.م';
    document.getElementById('renewFormula').textContent = '(' + baseP + ' مدير + ' + (users - 1) + ' إضافي × ' + extraP + ') × ' + months + ' شهر';
  };
  window.calcRenewPrice();
};

window.sendRenewalWhatsApp = function(accCode, storeName) {
  var months = document.getElementById('renewMonths').value;
  var users = document.getElementById('renewUsers').value;
  var total = document.getElementById('renewTotalCost').textContent;
  var msg = 'مرحباً دعم Korvexa، أرغب في تجديد اشتراك متجري:\n- المتجر: ' + storeName + '\n- كود الحساب: ' + accCode + '\n- المدة: ' + months + ' شهر\n- عدد المستخدمين: ' + users + '\n- الإجمالي: ' + total;
  var waUrl = 'https://wa.me201003372099?text=' + encodeURIComponent(msg);
  window.open(waUrl, '_blank');
};

// 5. تجديد التوكن والمزامنة
async function autoRefreshCloudToken() {
  var refreshTok = localStorage.getItem('korvexa_refresh_token');
  if (!refreshTok || typeof db === 'undefined' || !db.sync || !db.sync.url) return;
  try {
    var res = await fetch(db.sync.url + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { 'apikey': db.sync.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshTok })
    });
    if (res.ok) {
      var data = await res.json();
      if (data.access_token) localStorage.setItem('korvexa_token', data.access_token);
      if (data.refresh_token) localStorage.setItem('korvexa_refresh_token', data.refresh_token);
    }
  } catch (e) {}
}
setTimeout(autoRefreshCloudToken, 3000);
setInterval(autoRefreshCloudToken, 2400000);

var isPullingCloud = false;
window.pullFromCloudSilently = async function(forceNotify) {
  var orgId = localStorage.getItem('korvexa_org_id');
  if (!orgId || isPullingCloud || typeof db === 'undefined' || !db.sync || !db.sync.url) return;
  isPullingCloud = true;
  try {
    var res = await fetch(db.sync.url + '/rest/v1/korvexa_documents?id=eq.' + orgId + '&select=data,updated_at', { headers: syncHeaders() });
    if (res.ok) {
      var rows = await res.json();
      if (rows && rows[0] && rows[0].data) {
        var remoteTime = rows[0].updated_at;
        if (remoteTime && remoteTime !== (db.sync.lastRemoteSeen || '')) {
          var remoteData = rows[0].data;
          if (remoteData && Object.keys(remoteData).length > 0) {
            remoteData.sync = Object.assign({}, db.sync, { lastRemoteSeen: remoteTime, lastPush: remoteTime });
            localStorage.setItem('korvexa_v4', JSON.stringify(remoteData));
            if (typeof load === 'function') load();
            if (typeof renderAll === 'function') renderAll();
            if (forceNotify && typeof toast === 'function') toast('☁️ تم جلب أحدث الفواتير والحركات من السحابة ✅');
          }
        } else if (forceNotify && typeof toast === 'function') {
          toast('بياناتك محدّثة بأحدث نسخة على السحابة ✅');
        }
      }
    }
  } catch (e) {}
  isPullingCloud = false;
};
setInterval(function() { pullFromCloudSilently(false); }, 15000);

setTimeout(function() {
  var topbar = document.getElementById('topbar');
  if (topbar && !document.getElementById('btnQuickSync')) {
    var btn = document.createElement('button');
    btn.id = 'btnQuickSync';
    btn.className = 'btn ghost';
    btn.title = 'مزامنة وجلب حركات الموظفين الآن';
    btn.innerHTML = '☁️';
    btn.onclick = function() { pullFromCloudSilently(true); };
    var btnTheme = document.getElementById('btnTheme');
    if (btnTheme) topbar.insertBefore(btn, btnTheme);
  }
}, 1500);

// 6. تقييم المخزون
function renderInventoryValuationBanner() {
  var prodPage = document.getElementById('page-products');
  if (!prodPage || !prodPage.classList.contains('active') || typeof db === 'undefined') return;
  var banner = document.getElementById('invDualValuationBar');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'invDualValuationBar';
    banner.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:6px;';
    var toolbar = prodPage.querySelector('.toolbar');
    if (toolbar) prodPage.insertBefore(banner, toolbar);
  }
  var totalCostVal = 0, totalRetailVal = 0, totalUnits = 0;
  (db.products || []).forEach(function(p) {
    var qty = typeof totalStock === 'function' ? totalStock(p.id) : Number(p.stock || 0);
    if (qty > 0) {
      totalUnits += qty;
      totalCostVal += qty * Number(p.cost || 0);
      totalRetailVal += qty * Number(p.price || 0);
    }
  });
  var expectedProfit = totalRetailVal - totalCostVal;
  var cur = (db.settings && db.settings.currency) || 'ج.م';
  var marginPct = totalRetailVal > 0 ? ((expectedProfit / totalRetailVal) * 100).toFixed(1) : 0;
  banner.innerHTML =
    '<div class="card accent" style="padding:12px 16px;">' +
      '<div class="lbl">📦 قيمة المخزون بسعر التكلفة</div>' +
      '<div class="val" style="font-size:1.35rem;">' + totalCostVal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div>' +
      '<div class="hint">إجمالي القطع المتاحة: <b>' + totalUnits + '</b></div>' +
    '</div>' +
    '<div class="card ok" style="padding:12px 16px;">' +
      '<div class="lbl">🏷️ قيمة المخزون بسعر البيع المتوقع</div>' +
      '<div class="val" style="font-size:1.35rem;color:#10b981;">' + totalRetailVal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div>' +
      '<div class="hint">الإيراد المتوقع عند بيع كامل المخزون</div>' +
    '</div>' +
    '<div class="card" style="padding:12px 16px;border-inline-start:4px solid #8b5cf6;">' +
      '<div class="lbl">💹 صافي الربح المتوقع للمخزون</div>' +
      '<div class="val" style="font-size:1.35rem;color:#7c3aed;">' + expectedProfit.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div>' +
      '<div class="hint">هامش الربح المتوقع: <b>' + marginPct + '%</b></div>' +
    '</div>';
}

// 7. الوحدات المتعددة
window.openProductUnitsModal = function(prodId) {
  var p = (db.products || []).find(function(x) { return x.id === prodId; });
  if (!p) return toast('المنتج غير موجود', 'err');
  if (!Array.isArray(p.units)) p.units = [];
  if (!Array.isArray(p.tags)) p.tags = [];
  var oldM = document.getElementById('prodUnitsModal');
  if (oldM) oldM.remove();
  var m = document.createElement('div');
  m.id = 'prodUnitsModal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);display:flex;align-items:flex-start;justify-content:center;z-index:9999;padding:20px 15px;overflow-y:auto;';
  m.innerHTML =
    '<div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:600px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);margin:auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;">' +
        '<h3 style="margin:0;color:#2563eb;">⚖️ الوحدات المتعددة والوسوم: ' + p.name + '</h3>' +
        '<button onclick="document.getElementById(\'prodUnitsModal\').remove()" style="font-size:1.2rem;cursor:pointer;">✖</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">' +
        '<div>' +
          '<label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">الوحدة الأساسية الصغرى *</label>' +
          '<input id="puBaseUnit" value="' + (p.baseUnit || 'قطعة') + '" placeholder="مثال: قطعة / جرام / متر" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الوحدة</label>' +
          '<select id="puUnitCat" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' +
            '<option value="count" ' + (p.unitCategory === 'count' ? 'selected' : '') + '>عددي (قطعة / علبة / كرتونة / دستة)</option>' +
            '<option value="weight" ' + (p.unitCategory === 'weight' ? 'selected' : '') + '>وزن (جرام / كيلو جرام / طن)</option>' +
            '<option value="volume" ' + (p.unitCategory === 'volume' ? 'selected' : '') + '>حجم وسوائل (مللي / لتر / جالون)</option>' +
            '<option value="length" ' + (p.unitCategory === 'length' ? 'selected' : '') + '>أطوال ومساحات (سم / متر / لفة)</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div style="margin-bottom:14px;">' +
        '<label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">وسوم البحث السريع (Tags) — افصل بينها بفاصلة (,)</label>' +
        '<input id="puTags" value="' + (p.tags || []).join(', ') + '" placeholder="مثال: مستورد, عرض خاص, جملة, سريع الدوران" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' +
      '</div>' +
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:12px;margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<b style="font-size:0.9rem;color:#0f172a;">📦 الوحدات الإضافية (الكبرى / التعبئة)</b>' +
          '<button type="button" onclick="addUnitRow()" class="btn sm">+ إضافة وحدة</button>' +
        '</div>' +
        '<div id="puUnitsRows" style="display:flex;flex-direction:column;gap:8px;"></div>' +
        '<div style="font-size:0.75rem;color:#64748b;margin-top:8px;">مثال: إذا كانت الوحدة الأساسية (قطعة)، أضف (كرتونة) بمعامل تحويل (24) وسعر بيع الكرتونة.</div>' +
      '</div>' +
      '<button onclick="saveProductUnits(\'' + p.id + '\')" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:0.95rem;cursor:pointer;">💾 حفظ الوحدات والوسوم</button>' +
    '</div>';
  document.body.appendChild(m);
  window.addUnitRow = function(u) {
    u = u || { name: '', factor: 12, price: '', barcode: '' };
    var wrap = document.getElementById('puUnitsRows');
    var row = document.createElement('div');
    row.className = 'pu-row';
    row.style.cssText = 'display:grid;grid-template-columns:1.2fr 0.8fr 1fr 1fr auto;gap:6px;align-items:center;';
    row.innerHTML =
      '<input class="u-name" value="' + u.name + '" placeholder="اسم الوحدة (كرتونة)" style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:0.82rem;">' +
      '<input type="number" class="u-factor" value="' + u.factor + '" min="0.001" step="any" placeholder="المعامل (24)" style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:0.82rem;">' +
      '<input type="number" class="u-price" value="' + u.price + '" min="0" step="0.5" placeholder="سعر البيع" style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:0.82rem;">' +
      '<input class="u-bar" value="' + (u.barcode || '') + '" placeholder="باركود الوحدة" style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:0.82rem;">' +
      '<button type="button" onclick="this.parentElement.remove()" style="color:#ef4444;font-weight:bold;padding:4px 8px;">✖</button>';
    wrap.appendChild(row);
  };
  if (p.units.length > 0) p.units.forEach(function(u) { window.addUnitRow(u); });
  else window.addUnitRow();
};

window.saveProductUnits = function(prodId) {
  var p = (db.products || []).find(function(x) { return x.id === prodId; });
  if (!p) return;
  p.baseUnit = document.getElementById('puBaseUnit').value.trim() || 'قطعة';
  p.unitCategory = document.getElementById('puUnitCat').value;
  p.tags = document.getElementById('puTags').value.split(',').map(function(t) { return t.trim(); }).filter(Boolean);
  var units = [];
  document.querySelectorAll('#puUnitsRows .pu-row').forEach(function(r) {
    var name = r.querySelector('.u-name').value.trim();
    var factor = Number(r.querySelector('.u-factor').value || 0);
    var price = Number(r.querySelector('.u-price').value || 0);
    var barcode = r.querySelector('.u-bar').value.trim();
    if (name && factor > 0) units.push({ name: name, factor: factor, price: price || (factor * Number(p.price || 0)), barcode: barcode });
  });
  p.units = units;
  save();
  if (typeof renderAll === 'function') renderAll();
  document.getElementById('prodUnitsModal').remove();
  toast('✅ تم حفظ الوحدات المتعددة والوسوم بنجاح!');
};

// 8. ربحية الفاتورة
window.showInvoiceProfitModal = function(invId) {
  var inv = (db.invoices || []).find(function(x) { return x.id === invId || String(x.no) === String(invId); });
  if (!inv) return toast('لم يتم العثور على الفاتورة', 'err');
  var cur = (db.settings && db.settings.currency) || 'ج.م';
  var totalRevenue = Number(inv.subtotal || inv.total || 0) - Number(inv.discount || 0);
  var totalCogs = 0;
  var linesHtml = (inv.items || []).map(function(it) {
    var prod = (db.products || []).find(function(p) { return p.id === it.productId || p.id === it.id; });
    var unitCost = Number(it.cost !== undefined ? it.cost : (prod ? prod.cost : 0));
    var unitPrice = Number(it.price || 0);
    var qty = Number(it.qty || 0);
    var lineRev = unitPrice * qty;
    var lineCost = unitCost * qty;
    var lineProfit = lineRev - lineCost;
    totalCogs += lineCost;
    return '<tr>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;"><b>' + (it.name || (prod ? prod.name : 'صنف')) + '</b></td>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">' + qty + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">' + lineRev.toFixed(2) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#64748b;">' + lineCost.toFixed(2) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:left;font-weight:bold;color:' + (lineProfit >= 0 ? '#10b981' : '#ef4444') + ';">' + lineProfit.toFixed(2) + '</td>' +
    '</tr>';
  }).join('');
  var netProfit = totalRevenue - totalCogs;
  var margin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0;
  var oldM = document.getElementById('invProfitModal');
  if (oldM) oldM.remove();
  var m = document.createElement('div');
  m.id = 'invProfitModal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;z-index:9999;padding:15px;';
  m.innerHTML =
    '<div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:580px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;">' +
        '<h3 style="margin:0;color:#2563eb;">💹 تحليل ربحية الفاتورة #' + (inv.no || inv.id) + '</h3>' +
        '<button onclick="document.getElementById(\'invProfitModal\').remove()" style="font-size:1.2rem;cursor:pointer;">✖</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;text-align:center;">' +
        '<div style="background:#eff6ff;padding:10px;border-radius:10px;"><div style="font-size:0.72rem;color:#1e40af;">صافي البيع</div><b style="font-size:1rem;color:#1d4ed8;">' + totalRevenue.toFixed(2) + '</b></div>' +
        '<div style="background:#f8fafc;padding:10px;border-radius:10px;border:1px solid #e2e8f0;"><div style="font-size:0.72rem;color:#475569;">التكلفة</div><b style="font-size:1rem;color:#334155;">' + totalCogs.toFixed(2) + '</b></div>' +
        '<div style="background:' + (netProfit >= 0 ? '#f0fdf4' : '#fef2f2') + ';padding:10px;border-radius:10px;"><div style="font-size:0.72rem;">صافي الربح</div><b style="font-size:1rem;color:' + (netProfit >= 0 ? '#15803d' : '#dc2626') + ';">' + netProfit.toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="background:#faf5ff;padding:10px;border-radius:10px;"><div style="font-size:0.72rem;color:#6b21a8;">الهامش</div><b style="font-size:1rem;color:#7e22ce;">' + margin + '%</b></div>' +
      '</div>' +
      '<div style="max-height:260px;overflow-y:auto;">' +
        '<table style="width:100%;border-collapse:collapse;font-size:0.85rem;min-width:100%;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الصنف</th><th style="padding:8px;text-align:center;">الكمية</th><th style="padding:8px;text-align:center;">البيع</th><th style="padding:8px;text-align:center;">التكلفة</th><th style="padding:8px;text-align:left;">الربح</th></tr></thead>' +
          '<tbody>' + linesHtml + '</tbody>' +
        '</table>' +
      '</div>' +
    '</div>';
  document.body.appendChild(m);
};

// 9. كاشف الارتباطات
window.inspectEntityHistory = function(entityType, entityId, entityName) {
  var links = [];
  if (entityType === 'product') {
    (db.invoices || []).forEach(function(inv) {
      if ((inv.items || []).some(function(i) { return i.productId === entityId || i.id === entityId; })) {
        links.push({ page: 'invoices', label: '🧾 فاتورة بيع #' + (inv.no || inv.id), date: inv.date, amount: inv.total });
      }
    });
    (db.purchases || []).forEach(function(p) {
      if ((p.items || []).some(function(i) { return i.productId === entityId || i.id === entityId; })) {
        links.push({ page: 'purchases', label: '🚚 فاتورة شراء #' + (p.no || p.id), date: p.date, amount: p.total });
      }
    });
    (db.vouchers || db.stockVouchers || []).forEach(function(v) {
      if ((v.items || []).some(function(i) { return i.productId === entityId || i.id === entityId; })) {
        links.push({ page: 'vouchers', label: '📦 إذن مخزني #' + (v.no || v.id), date: v.date, amount: '' });
      }
    });
  } else if (entityType === 'customer') {
    (db.invoices || []).forEach(function(inv) {
      if (inv.customerId === entityId) {
        links.push({ page: 'invoices', label: '🧾 فاتورة بيع #' + (inv.no || inv.id), date: inv.date, amount: inv.total });
      }
    });
    (db.collections || []).forEach(function(c) {
      if (c.customerId === entityId) {
        links.push({ page: 'ar', label: '🧮 سند تحصيل #' + c.id, date: c.date, amount: c.amount });
      }
    });
  }
  var oldM = document.getElementById('entityLinksModal');
  if (oldM) oldM.remove();
  var listHtml = links.length
    ? links.map(function(l) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">' +
          '<div><b>' + l.label + '</b><div style="font-size:0.75rem;color:#64748b;">التاريخ: ' + (l.date || '').slice(0, 10) + (l.amount ? ' | القيمة: ' + l.amount : '') + '</div></div>' +
          '<button onclick="document.getElementById(\'entityLinksModal\').remove(); if(typeof go===\'function\') go(\'' + l.page + '\');" class="btn sm">👁️ انتقال وتعديل</button>' +
        '</div>';
      }).join('')
    : '<div style="text-align:center;padding:20px;color:#10b981;font-weight:bold;">✅ لا توجد أي حركات سابقة مرتبطة بـ (' + entityName + ') — يمكنك حذفه بأمان.</div>';
  var m = document.createElement('div');
  m.id = 'entityLinksModal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;z-index:9999;padding:15px;';
  m.innerHTML =
    '<div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:540px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:14px;">' +
        '<h3 style="margin:0;color:#2563eb;">🔗 الحركات المرتبطة: ' + entityName + '</h3>' +
        '<button onclick="document.getElementById(\'entityLinksModal\').remove()" style="font-size:1.2rem;cursor:pointer;">✖</button>' +
      '</div>' +
      (links.length ? '<div style="background:#fef3c7;color:#92400e;padding:10px;border-radius:8px;font-size:0.82rem;margin-bottom:12px;">⚠️ يوجد <b>' + links.length + '</b> حركة سابقة. اضغط انتقال وتعديل لمراجعتها:</div>' : '') +
      '<div style="max-height:300px;overflow-y:auto;">' + listHtml + '</div>' +
    '</div>';
  document.body.appendChild(m);
};

// 10. تعديل وحذف القيود والأذون
window.deleteJournalEntry = function(id) {
  if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد اليومي نهائياً؟')) return;
  var arrName = db.journal ? 'journal' : 'entries';
  var idx = (db[arrName] || []).findIndex(function(e) { return e.id === id; });
  if (idx === -1) return;
  db[arrName].splice(idx, 1);
  save();
  if (typeof renderAll === 'function') renderAll();
  toast('🗑️ تم حذف القيد اليومي');
};

window.editJournalEntry = function(id) {
  var arrName = db.journal ? 'journal' : 'entries';
  var entry = (db[arrName] || []).find(function(e) { return e.id === id; });
  if (!entry) return;
  var newMemo = prompt('تعديل بيان القيد:', entry.memo || entry.desc || '');
  if (newMemo === null) return;
  if (newMemo.trim()) { entry.memo = newMemo.trim(); entry.desc = newMemo.trim(); }
  save();
  if (typeof renderAll === 'function') renderAll();
  toast('✅ تم تعديل القيد اليومي');
};

window.deleteStockVoucher = function(id) {
  if (!confirm('⚠️ هل أنت متأكد من حذف هذا الإذن المخزني؟')) return;
  var arrName = db.vouchers ? 'vouchers' : 'stockVouchers';
  var idx = (db[arrName] || []).findIndex(function(v) { return v.id === id; });
  if (idx === -1) return;
  db[arrName].splice(idx, 1);
  save();
  if (typeof renderAll === 'function') renderAll();
  toast('🗑️ تم حذف الإذن المخزني');
};

window.editStockVoucher = function(id) {
  var arrName = db.vouchers ? 'vouchers' : 'stockVouchers';
  var vch = (db[arrName] || []).find(function(v) { return v.id === id; });
  if (!vch) return;
  var newNote = prompt('تعديل ملاحظة الإذن المخزني:', vch.note || vch.desc || '');
  if (newNote === null) return;
  if (newNote.trim()) { vch.note = newNote.trim(); vch.desc = newNote.trim(); }
  save();
  if (typeof renderAll === 'function') renderAll();
  toast('✅ تم تعديل الإذن المخزني');
};

// 11. الأصول الثابتة
window.openAdvancedAssetModal = function() {
  var allAccs = (db.accounts || []).filter(function(a) { return !a.isGroup && !a.group; });
  var assetAccs = allAccs.filter(function(a) { return String(a.code).indexOf('1') === 0 && String(a.code).indexOf('129') !== 0; });
  var expAccs = allAccs.filter(function(a) { return String(a.code).indexOf('5') === 0 || String(a.code).indexOf('4') === 0; });
  var treasList = (db.treasuries || []);
  var locations = (db.branches || []).map(function(b) { return b.name; }).concat((db.warehouses || []).map(function(w) { return w.name; }));
  var assetOpts = (assetAccs.length ? assetAccs : allAccs).map(function(a) { return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>'; }).join('');
  var expOpts = (expAccs.length ? expAccs : allAccs).map(function(a) { return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>'; }).join('');
  var locOpts = locations.map(function(l) { return '<option value="' + l + '">'; }).join('') + '<option value="المقر الرئيسي">';
  var treasOpts = '<option value="opening">رصيد افتتاحي / رأس المال (3100)</option>' + treasList.map(function(t) { return '<option value="treas_' + t.id + '">نقداً/تحويل من: ' + t.name + '</option>'; }).join('');
  var oldM = document.getElementById('iasAssetModal');
  if (oldM) oldM.remove();
  var m = document.createElement('div');
  m.id = 'iasAssetModal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);display:flex;align-items:flex-start;justify-content:center;z-index:9999;padding:20px 15px;overflow-y:auto;';
  m.innerHTML =
    '<div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:620px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);border:1px solid var(--line,#e2e8f0);margin:auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line,#e2e8f0);padding-bottom:12px;margin-bottom:16px;">' +
        '<h3 style="margin:0;color:#2563eb;font-size:1.15rem;">🏭 بطاقة إضافة أصل ثابت (معايير المحاسبة IAS 16)</h3>' +
        '<button onclick="document.getElementById(\'iasAssetModal\').remove()" style="font-size:1.2rem;cursor:pointer;color:#64748b;">✖</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">اسم الأصل *</label><input id="iasName" placeholder="مثال: ماكينة تغليف / جهاز كمبيوتر" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الأصل *</label><select id="iasCategory" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"><option value="آلات ومعدات">آلات ومعدات إنتاج</option><option value="سيارات ووسائل نقل">سيارات ووسائل نقل</option><option value="أجهزة كمبيوتر وبرمجيات">أجهزة كمبيوتر وبرمجيات</option><option value="أثاث وتجهيزات">أثاث وتجهيزات مكاتب
