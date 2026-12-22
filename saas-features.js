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
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الأصل *</label><select id="iasCategory" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"><option value="آلات ومعدات">آلات ومعدات إنتاج</option><option value="سيارات ووسائل نقل">سيارات ووسائل نقل</option><option value="أجهزة كمبيوتر وبرمجيات">أجهزة كمبيوتر وبرمجيات</option><option value="أثاث وتجهيزات">أثاث وتجهيزات مكاتب</option><option value="مباني وإنشاءات">مباني وإنشاءات</option><option value="عدد وأدوات">عدد وأدوات</option></select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:0.78rem;font-weight:bold;margin-bottom:4px;">الرقم التسلسلي (Serial)</label><input id="iasSerial" placeholder="SN-9845120" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
        '<div><label style="display:block;font-size:0.78rem;font-weight:bold;margin-bottom:4px;">موقع / مكان الأصل *</label><input id="iasLocation" list="iasLocList" value="' + (locations[0] || 'المقر الرئيسي') + '" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"><datalist id="iasLocList">' + locOpts + '</datalist></div>' +
        '<div><label style="display:block;font-size:0.78rem;font-weight:bold;margin-bottom:4px;">تاريخ التشغيل *</label><input type="date" id="iasDate" value="' + new Date().toISOString().slice(0, 10) + '" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">حساب الأصل في الشجرة *</label><select id="iasAssetAcc" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' + assetOpts + '</select></div>' +
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">حساب مصروف الإهلاك *</label><select id="iasExpAcc" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' + expOpts + '</select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:0.8fr 1.1fr 1.1fr 0.9fr;gap:10px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">الكمية *</label><input type="number" id="iasQty" min="1" value="1" oninput="calcTotalAssetCost()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
        '<div><label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">تكلفة الوحدة *</label><input type="number" id="iasUnitCost" min="1" step="100" placeholder="50000" oninput="calcTotalAssetCost()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
        '<div><label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">إجمالي الخردة</label><input type="number" id="iasSalvage" min="0" value="0" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
        '<div><label style="display:block;font-size:0.76rem;font-weight:bold;margin-bottom:4px;">العمر (سنوات)</label><input type="number" id="iasYears" min="1" value="5" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
      '</div>' +
      '<div style="background:#eff6ff;border:1px solid #bfdbfe;padding:8px 12px;border-radius:8px;font-size:0.85rem;color:#1e40af;margin-bottom:12px;display:flex;justify-content:space-between;">' +
        '<span>إجمالي التكلفة الرأسمالية للأصل:</span><b id="iasTotalCostDisplay">0.00 ج.م</b>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">طريقة الإهلاك المحاسبية *</label><select id="iasMethod" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"><option value="straight">القسط الثابت (Straight-Line)</option><option value="declining">القسط المتناقص المضاعف (Double-Declining)</option><option value="syd">مجموع أرقام السنوات (SYD)</option><option value="units">وحدات الإنتاج (Units of Production)</option></select></div>' +
        '<div><label style="display:block;font-size:0.8rem;font-weight:bold;margin-bottom:4px;">جهة الدفع / التمويل</label><select id="iasPaySource" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' + treasOpts + '</select></div>' +
      '</div>' +
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:10px;margin-bottom:14px;">' +
        '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;font-size:0.88rem;color:#0f172a;">' +
          '<input type="checkbox" id="iasIsCostCenter" style="width:18px;height:18px;accent-color:#2563eb;"> 🎯 اعتبار هذا الأصل مركز تكلفة مستقل (Cost Center)' +
        '</label>' +
      '</div>' +
      '<button onclick="saveAdvancedAsset()" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:0.95rem;cursor:pointer;">💾 حفظ الأصل وترحيل القيد المحاسبي آلياً</button>' +
    '</div>';
  document.body.appendChild(m);
  window.calcTotalAssetCost = function() {
    var q = Math.max(1, Number(document.getElementById('iasQty').value || 1));
    var uc = Math.max(0, Number(document.getElementById('iasUnitCost').value || 0));
    document.getElementById('iasTotalCostDisplay').textContent = (q * uc).toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ج.م';
  };
};

window.saveAdvancedAsset = function() {
  var name = document.getElementById('iasName').value.trim();
  var category = document.getElementById('iasCategory').value;
  var serial = document.getElementById('iasSerial').value.trim();
  var location = document.getElementById('iasLocation').value.trim() || 'المقر الرئيسي';
  var date = document.getElementById('iasDate').value;
  var assetAcc = document.getElementById('iasAssetAcc').value;
  var expAcc = document.getElementById('iasExpAcc').value;
  var qty = Math.max(1, Number(document.getElementById('iasQty').value || 1));
  var unitCost = Number(document.getElementById('iasUnitCost').value || 0);
  var totalCost = qty * unitCost;
  var salvage = Number(document.getElementById('iasSalvage').value || 0);
  var years = Math.max(1, Number(document.getElementById('iasYears').value || 5));
  var method = document.getElementById('iasMethod').value;
  var paySrc = document.getElementById('iasPaySource').value;
  var isCostCenter = document.getElementById('iasIsCostCenter').checked;
  if (!name || totalCost <= 0) return toast('⚠️ يرجى إدخال اسم الأصل وتكلفة الوحدة الصحيحة', 'err');
  if (!Array.isArray(db.assets)) db.assets = [];
  var assetCode = 'FA-' + String(db.assets.length + 1).padStart(3, '0');
  var assetId = 'AST-' + Date.now();
  var costCenterId = isCostCenter ? ('CC-' + assetCode) : null;
  if (isCostCenter) {
    if (!Array.isArray(db.costCenters)) db.costCenters = [];
    db.costCenters.push({ id: costCenterId, code: costCenterId, name: name, assetId: assetId, active: true });
  }
  var newAsset = {
    id: assetId, code: assetCode, name: qty > 1 ? (name + ' (' + qty + ' وحدة)') : name,
    category: category, serialNumber: serial, location: location, quantity: qty, unitCost: unitCost,
    date: date, cost: totalCost, salvageValue: salvage, lifeYears: years, lifeMonths: years * 12,
    depMethod: method, assetAccount: assetAcc, depExpAccount: expAcc, accumDepAccount: '1290',
    accumDep: 0, isCostCenter: isCostCenter, costCenterId: costCenterId, status: 'active'
  };
  db.assets.push(newAsset);
  var creditCode = '3100';
  if (paySrc.indexOf('treas_') === 0) {
    var tr = (db.treasuries || []).find(function(x) { return x.id === paySrc.replace('treas_', ''); });
    if (tr) { tr.balance = Number(tr.balance || 0) - totalCost; creditCode = tr.accCode || '1110'; }
  }
  var jrArr = db.journal || db.entries || [];
  jrArr.push({
    id: 'JR-' + Date.now(), date: date, ref: assetCode, src: 'ast', costCenter: costCenterId,
    memo: 'إثبات شراء أصل: ' + newAsset.name + ' | الموقع: ' + location + (serial ? ' | SN: ' + serial : ''),
    lines: [{ code: assetAcc, debit: totalCost, credit: 0 }, { code: creditCode, debit: 0, credit: totalCost }]
  });
  save();
  if (typeof renderAll === 'function') renderAll();
  document.getElementById('iasAssetModal').remove();
  toast('✅ تم حفظ الأصل وترحيل القيد المحاسبي آلياً!');
};

window.openAdvancedDepreciationModal = function() {
  var activeAssets = (db.assets || []).filter(function(a) { return (a.cost - (a.accumDep || 0) - (a.salvageValue || 0)) > 0; });
  if (!activeAssets.length) return toast('لا توجد أصول نشطة قابلة للإهلاك حالياً', 'warn');
  var oldM = document.getElementById('iasDepModal');
  if (oldM) oldM.remove();
  var rowsHtml = activeAssets.map(function(a) {
    var bookVal = Number(a.cost) - Number(a.accumDep || 0);
    var base = Number(a.cost) - Number(a.salvageValue || 0);
    var years = Number(a.lifeYears || (a.lifeMonths ? a.lifeMonths / 12 : 5));
    var method = a.depMethod || 'straight';
    var suggested = method === 'declining' ? bookVal * ((2 / years) / 12) : (base / (years * 12));
    var maxAllowed = Math.max(0, bookVal - Number(a.salvageValue || 0));
    suggested = Math.min(maxAllowed, Math.round(suggested * 100) / 100);
    return '<tr>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;"><b>' + a.name + '</b><br><span style="font-size:0.75rem;color:#64748b;">دفتري: ' + bookVal.toFixed(2) + '</span></td>' +
      '<td style="padding:8px;border-bottom:1px solid #e2e8f0;"><input type="number" class="dep-amt-inp" data-id="' + a.id + '" value="' + suggested + '" min="0" max="' + maxAllowed + '" step="0.01" style="width:110px;padding:6px;border:1px solid #2563eb;border-radius:6px;font-weight:bold;"></td>' +
    '</tr>';
  }).join('');
  var m = document.createElement('div');
  m.id = 'iasDepModal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.7);display:flex;align-items:center;justify-content:center;z-index:9999;padding:15px;';
  m.innerHTML =
    '<div style="background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:560px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:14px;">' +
        '<h3 style="margin:0;color:#2563eb;">📉 احتساب وترحيل قيد الإهلاك الدوري</h3>' +
        '<button onclick="document.getElementById(\'iasDepModal\').remove()" style="font-size:1.2rem;cursor:pointer;">✖</button>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><label style="font-size:0.82rem;font-weight:bold;">التاريخ:</label><input type="date" id="iasDepDate" value="' + new Date().toISOString().slice(0, 10) + '" style="padding:7px;border-radius:8px;border:1px solid #cbd5e1;margin-right:8px;"></div>' +
      '<div style="max-height:280px;overflow-y:auto;margin-bottom:16px;">' +
        '<table style="width:100%;border-collapse:collapse;font-size:0.88rem;min-width:100%;"><thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الأصل</th><th style="padding:8px;text-align:center;">قسط الإهلاك</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
      '</div>' +
      '<button onclick="postAdvancedDepreciation()" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;">✅ اعتماد وترحيل القيد</button>' +
    '</div>';
  document.body.appendChild(m);
};

window.postAdvancedDepreciation = function() {
  var depDate = document.getElementById('iasDepDate').value;
  var inputs = document.querySelectorAll('.dep-amt-inp');
  var jrArr = db.journal || db.entries || [];
  var totalPosted = 0;
  inputs.forEach(function(inp) {
    var amt = Number(inp.value || 0);
    if (amt <= 0) return;
    var asset = (db.assets || []).find(function(a) { return a.id === inp.dataset.id; });
    if (!asset) return;
    asset.accumDep = Number(asset.accumDep || 0) + amt;
    totalPosted += amt;
    jrArr.push({
      id: 'JR-DEP-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      date: depDate, ref: 'DEP-' + (asset.code || ''), src: 'ast',
      memo: 'قسط إهلاك دوري — ' + asset.name,
      lines: [{ code: asset.depExpAccount || '5310', debit: amt, credit: 0 }, { code: asset.accumDepAccount || '1290', debit: 0, credit: amt }]
    });
  });
  if (totalPosted <= 0) return toast('⚠️ يرجى إدخال قيمة إهلاك أكبر من صفر', 'warn');
  save();
  if (typeof renderAll === 'function') renderAll();
  document.getElementById('iasDepModal').remove();
  toast('✅ تم ترحيل قيود الإهلاك بإجمالي ' + totalPosted.toFixed(2) + ' ج.م!');
};

// 12. Entry Editor - تعديل/حذف/إضافة سطور القيد التفصيلي
var EntryEditor = {
  currentEntry: function() {
    if (typeof db === 'undefined') return null;
    var h = location.hash || '';
    var m = h.match(/#doc=jr:([^:]+):(.+)$/) || h.match(/#doc=jr:(.+)$/);
    if (!m) return null;
    var kind = m.length === 3 ? m[1] : null;
    var token = m.length === 3 ? m[2] : m[1];
    var arr = db.journal || db.entries || [];
    var e = arr.find(function(x) { return x.id === token || String(x.ref || '') === token; });
    if (e) return e;
    if (kind === 'ast' && db.assets) {
      var asset = (db.assets || []).find(function(a) {
        return a.id === token || String(a.id || '').indexOf(token) !== -1 || a.code === token;
      });
      if (asset) {
        e = arr.find(function(x) { return x.src === kind && (x.ref === asset.code || x.ref === asset.id); })
            || arr.find(function(x) { return x.ref === asset.code; });
        if (e) return e;
      }
    }
    return arr.find(function(x) {
      return (x.id || '').indexOf(token) !== -1 || (x.ref || '').indexOf(token) !== -1;
    }) || null;
  },

  injectToolbar: function() {
    var entry = this.currentEntry();
    var old = document.getElementById('eeBar');
    if (!entry) { if (old) old.remove(); return; }
    if (old) return;
    if (typeof session !== 'undefined' && session && session.role !== 'admin') return;

    var texts = ['طباعة', 'PDF', 'فتح في تاب', 'Excel'];
    var btns = Array.prototype.slice.call(document.querySelectorAll('button, a.btn, .btn'));
    var anchor = null;
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].textContent || '').trim();
      for (var j = 0; j < texts.length; j++) {
        if (t.indexOf(texts[j]) !== -1) { anchor = btns[i].parentElement; break; }
      }
      if (anchor) break;
    }
    if (!anchor) return;

    var bar = document.createElement('div');
    bar.id = 'eeBar';
    bar.style.cssText = 'display:inline-flex;gap:8px;margin-inline-end:10px;vertical-align:middle;';
    bar.innerHTML =
      '<button class="btn sm" id="eeEdit">✏️ تعديل القيد</button>' +
      '<button class="btn sm" id="eeAdd">➕ إضافة سطر</button>' +
      '<button class="btn sm" id="eeDel" style="color:#ef4444;">🗑️ حذف</button>';
    anchor.insertBefore(bar, anchor.firstChild);

    document.getElementById('eeEdit').onclick = function() { openEditor(entry.id); };
    document.getElementById('eeAdd').onclick = function() { openEditor(entry.id, true); };
    document.getElementById('eeDel').onclick = function() { delEntry(entry.id); };
  },

  deleteEntryFull: function(id) {
    var arr = db.journal || db.entries || [];
    var idx = arr.findIndex(function(e) { return e.id === id; });
    if (idx === -1) return toast('القيد غير موجود', 'err');
    var e = arr[idx];
    var linked = { ast: 'أصل ثابت 🏭', inv: 'فاتورة بيع 🧾', pur: 'فاتورة شراء 🚚', vch: 'إذن مخزني 📦' }[e.src];
    var msg = linked
      ? '⚠️ هذا القيد مُرحّل آلياً من (' + linked + ').\nحذفه لن يحذف المستند الأصلي وقد يسبب اختلاف في الأرصدة.\nهل تريد المتابعة؟'
      : '⚠️ هل أنت متأكد من حذف هذا القيد نهائياً؟';
    if (!confirm(msg)) return;
    arr.splice(idx, 1);
    save();
    if (typeof renderAll === 'function') renderAll();
    toast('🗑️ تم حذف القيد نهائياً', 'ok');
    if (typeof go === 'function') go('journal');
  }
};

function accOpts(code) {
  var accs = ((typeof db !== 'undefined' && db.accounts) || []).filter(function(a) { return !a.isGroup && !a.group; });
  return accs.map(function(a) {
    return '<option value="' + a.code + '"' + (String(a.code) === String(code) ? ' selected' : '') + '>' + a.code + ' — ' + a.name + '</option>';
  }).join('');
}

function lineRow(ln) {
  ln = ln || {};
  var inp = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;';
  return '<tr class="ee-line">' +
    '<td style="padding:4px;"><select class="ee-code" style="' + inp + '">' + accOpts(ln.code) + '</select></td>' +
    '<td style="padding:4px;"><input type="number" class="ee-debit" value="' + (ln.debit || '') + '" min="0" step="0.01" style="' + inp + '"></td>' +
    '<td style="padding:4px;"><input type="number" class="ee-credit" value="' + (ln.credit || '') + '" min="0" step="0.01" style="' + inp + '"></td>' +
    '<td style="padding:4px;"><input class="ee-memo" value="' + (ln.memo || '') + '" placeholder="بيان" style="' + inp + '"></td>' +
    '<td style="padding:4px;text-align:center;"><button type="button" class="ee-rm" style="color:#ef4444;background:none;border:none;font-weight:bold;cursor:pointer;">✖</button></td>' +
  '</tr>';
}

function openEditor(entryId, focusAdd) {
  var arr = db.journal || db.entries || [];
  var entry = arr.find(function(e) { return e.id === entryId; });
  if (!entry) return toast('لم يتم العثور على القيد', 'err');
  var old = document.getElementById('eeModal');
  if (old) old.remove();

  var m = document.createElement('div');
  m.id = 'eeModal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);display:flex;align-items:flex-start;justify-content:center;z-index:99999;padding:20px 15px;overflow-y:auto;';
  m.innerHTML =
    '<div style="background:#fff;color:#0f172a;width:100%;max-width:680px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.35);margin:auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;">' +
        '<h3 style="margin:0;color:#2563eb;">✏️ تعديل القيد اليومي</h3>' +
        '<button id="eeClose" style="font-size:1.2rem;cursor:pointer;background:none;border:none;">✖</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
        '<div><label style="font-size:.8rem;font-weight:bold;">التاريخ</label><input type="date" id="eeDate" value="' + (entry.date || '') + '" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>' +
        '<div><label style="font-size:.8rem;font-weight:bold;">المرجع</label><input id="eeRef" value="' + (entry.ref || '') + '" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>' +
      '</div>' +
      '<div style="margin-bottom:14px;"><label style="font-size:.8rem;font-weight:bold;">البيان العام</label><input id="eeMemo" value="' + (entry.memo || entry.desc || '') + '" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.85rem;"><thead><tr style="background:#f8fafc;">' +
        '<th style="padding:6px;text-align:right;">الحساب</th><th style="padding:6px;text-align:center;">مدين</th><th style="padding:6px;text-align:center;">دائن</th><th style="padding:6px;text-align:right;">البيان</th><th style="padding:6px;width:36px;"></th>' +
      '</tr></thead><tbody id="eeLines">' + (entry.lines || []).map(lineRow).join('') + '</tbody></table>' +
      '<button type="button" id="eeAddRow" class="btn sm" style="margin-top:10px;">➕ إضافة سطر</button>' +
      '<div id="eeBal" style="margin-top:14px;padding:10px;border-radius:10px;font-weight:bold;text-align:center;"></div>' +
      '<button id="eeSave" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;margin-top:10px;">💾 حفظ القيد</button>' +
    '</div>';
  document.body.appendChild(m);

  document.getElementById('eeClose').onclick = function() { m.remove(); };

  function calc() {
    var d = 0, c = 0;
    m.querySelectorAll('.ee-debit').forEach(function(i) { d += Number(i.value || 0); });
    m.querySelectorAll('.ee-credit').forEach(function(i) { c += Number(i.value || 0); });
    var ok = Math.abs(d - c) < 0.005;
    var el = document.getElementById('eeBal');
    el.style.background = ok ? '#f0fdf4' : '#fef2f2';
    el.style.color = ok ? '#15803d' : '#dc2626';
    el.innerHTML = ok ? ('✅ متوازن: مدين ' + d.toFixed(2) + ' = دائن ' + c.toFixed(2)) : ('⚠️ غير متوازن — الفرق: ' + (d - c).toFixed(2));
    document.getElementById('eeSave').disabled = !ok;
  }
  m.addEventListener('input', calc);
  m.addEventListener('change', calc);

  document.getElementById('eeLines').addEventListener('click', function(e) {
    if (e.target.classList.contains('ee-rm')) {
      if (m.querySelectorAll('.ee-line').length <= 2) { toast('القيد يحتاج سطرين على الأقل', 'warn'); return; }
      e.target.closest('tr').remove(); calc();
    }
  });
  document.getElementById('eeAddRow').onclick = function() {
    document.getElementById('eeLines').insertAdjacentHTML('beforeend', lineRow());
    calc();
  };
  calc();
  if (focusAdd) document.getElementById('eeAddRow').click();

  document.getElementById('eeSave').onclick = function() {
    var lines = [];
    m.querySelectorAll('#eeLines .ee-line').forEach(function(r) {
      var code = r.querySelector('.ee-code').value;
      var deb = Number(r.querySelector('.ee-debit').value || 0);
      var cred = Number(r.querySelector('.ee-credit').value || 0);
      var memo = r.querySelector('.ee-memo').value.trim();
      if (code && (deb > 0 || cred > 0)) lines.push({ code: code, debit: deb, credit: cred, memo: memo });
    });
    if (lines.length < 2) return toast('القيد يحتاج سطرين على الأقل', 'err');
    var td = 0, tc = 0; lines.forEach(function(l) { td += l.debit; tc += l.credit; });
    if (Math.abs(td - tc) > 0.005) return toast('القيد غير متوازن — لا يمكن الحفظ', 'err');

    entry.date = document.getElementById('eeDate').value || entry.date;
    entry.ref = document.getElementById('eeRef').value.trim() || entry.ref;
    entry.memo = document.getElementById('eeMemo').value.trim();
    entry.desc = entry.memo;
    entry.lines = lines;
    entry.editedAt = new Date().toISOString();

    save();
    if (typeof renderAll === 'function') renderAll();
    m.remove();
    toast('✅ تم حفظ القيد بعد التعديل', 'ok');
  };
}

function delEntry(id) {
  EntryEditor.deleteEntryFull(id);
}

// 13. حقن الأزرار الذكية
function injectAllSmartButtons() {
  renderInventoryValuationBanner();

  var prodBody = document.getElementById('productsBody');
  if (prodBody) {
    prodBody.querySelectorAll('tr').forEach(function(tr) {
      if (tr.dataset.saasProdWired) return;
      var nameText = (tr.querySelector('td') ? tr.querySelector('td').textContent : '').trim();
      var prod = (db.products || []).find(function(p) { return p.name && nameText.indexOf(p.name) !== -1; });
      if (prod) {
        tr.dataset.saasProdWired = '1';
        var firstTd = tr.querySelector('td');
        if (firstTd && ((prod.units && prod.units.length) || (prod.tags && prod.tags.length))) {
          var tagsHtml = (prod.tags || []).map(function(t) { return '<span style="background:#e0e7ff;color:#3730a3;padding:2px 6px;border-radius:6px;font-size:.7rem;margin-inline-end:4px;">#' + t + '</span>'; }).join('');
          var unitsHtml = (prod.units || []).map(function(u) { return '<span style="background:#fef3c7;color:#92400e;padding:2px 6px;border-radius:6px;font-size:.7rem;margin-inline-end:4px;">' + u.name + ' (' + u.factor + ')</span>'; }).join('');
          firstTd.insertAdjacentHTML('beforeend', '<div style="margin-top:4px;">' + unitsHtml + tagsHtml + '</div>');
        }
        var actTd = tr.lastElementChild;
        if (actTd) {
          actTd.insertAdjacentHTML('afterbegin', '<button class="btn sm" onclick="openProductUnitsModal(\'' + prod.id + '\')" title="وحدات">⚖️</button><button class="btn sm" onclick="inspectEntityHistory(\'product\',\'' + prod.id + '\',\'' + prod.name + '\')" title="حركات">🔗</button>');
        }
      }
    });
  }

  var invBody = document.getElementById('invoicesBody');
  if (invBody) {
    invBody.querySelectorAll('tr').forEach(function(tr) {
      if (tr.dataset.saasInvWired) return;
      var invNoText = (tr.querySelector('td') ? tr.querySelector('td').textContent : '').replace('#', '').trim();
      var inv = (db.invoices || []).find(function(i) { return String(i.no || i.id) === invNoText; });
      if (inv) {
        tr.dataset.saasInvWired = '1';
        var actTd = tr.lastElementChild;
        if (actTd) {
          actTd.insertAdjacentHTML('afterbegin', '<button class="btn sm" onclick="showInvoiceProfitModal(\'' + inv.id + '\')" title="ربحية">💹</button>');
        }
      }
    });
  }

  var custBody = document.getElementById('customersBody');
  if (custBody) {
    custBody.querySelectorAll('tr').forEach(function(tr) {
      if (tr.dataset.saasCustWired) return;
      var cName = (tr.querySelector('td') ? tr.querySelector('td').textContent : '').trim();
      var cust = (db.customers || []).find(function(c) { return c.name && cName.indexOf(c.name) !== -1; });
      if (cust) {
        tr.dataset.saasCustWired = '1';
        var actTd = tr.lastElementChild;
        if (actTd) {
          actTd.insertAdjacentHTML('afterbegin', '<button class="btn sm" onclick="inspectEntityHistory(\'customer\',\'' + cust.id + '\',\'' + cust.name + '\')" title="حركات">🔗</button>');
        }
      }
    });
  }

  if (typeof session !== 'undefined' && session && session.role === 'admin') {
    var jrBody = document.getElementById('jrBody');
    if (jrBody) {
      jrBody.querySelectorAll('tr').forEach(function(tr) {
        if (tr.dataset.saasWired) return;
        var cells = tr.querySelectorAll('td');
        if (cells.length >= 6) {
          var refText = (cells[1] ? cells[1].textContent : '').trim();
          var entries = (db.journal || db.entries || []);
          var entry = entries.find(function(e) { return refText !== '' && (e.ref || e.id || '').toString().indexOf(refText) !== -1; });
          if (entry) {
            tr.dataset.saasWired = '1';
            cells[cells.length - 1].innerHTML += '<button class="btn sm" onclick="editJournalEntry(\'' + entry.id + '\')" title="تعديل">✏️</button><button class="btn sm" onclick="deleteJournalEntry(\'' + entry.id + '\')" title="حذف">🗑️</button>';
          }
        }
      });
    }
    var vchBody = document.getElementById('vchBody');
    if (vchBody) {
      vchBody.querySelectorAll('tr').forEach(function(tr) {
        if (tr.dataset.saasWired) return;
        var cells = tr.querySelectorAll('td');
        if (cells.length >= 8) {
          var vchNo = (cells[0] ? cells[0].textContent : '').trim();
          var vchs = (db.vouchers || db.stockVouchers || []);
          var vch = vchs.find(function(v) { return vchNo !== '' && (v.no || v.id || '').toString().indexOf(vchNo) !== -1; });
          if (vch) {
            tr.dataset.saasWired = '1';
            var actionTd = document.createElement('td');
            actionTd.innerHTML = '<button class="btn sm" onclick="editStockVoucher(\'' + vch.id + '\')" title="تعديل">✏️</button><button class="btn sm" onclick="deleteStockVoucher(\'' + vch.id + '\')" title="حذف">🗑️</button>';
            tr.appendChild(actionTd);
          }
        }
      });
      var vchHeadTr = vchBody.closest('table') ? vchBody.closest('table').querySelector('thead tr') : null;
      if (vchHeadTr && !vchHeadTr.dataset.saasHead) {
        vchHeadTr.dataset.saasHead = '1';
        var th = document.createElement('th');
        th.textContent = 'إجراءات';
        vchHeadTr.appendChild(th);
      }
    }
  }

  var btnAdd = document.getElementById('btnAssetAdd');
  if (btnAdd && !btnAdd.dataset.iasWired) {
    btnAdd.dataset.iasWired = '1';
    btnAdd.onclick = function(e) { e.preventDefault(); e.stopPropagation(); openAdvancedAssetModal(); };
  }
  var btnDep = document.getElementById('btnDepOpen');
  if (btnDep && !btnDep.dataset.iasWired) {
    btnDep.dataset.iasWired = '1';
    btnDep.onclick = function(e) { e.preventDefault(); e.stopPropagation(); openAdvancedDepreciationModal(); };
  }

  EntryEditor.injectToolbar();
}

setInterval(injectAllSmartButtons, 1000);
window.addEventListener('hashchange', function() { setTimeout(EntryEditor.injectToolbar, 400); });
// هذا السكريبت يصلح الأخطاء الإملائية ويضيف ميزة تعديل القيد
(function(){
'use strict';

// 1. إصلاح الأخطاء الإملائية في الدوال الموجودة
if(typeof window.getSupportPin==='undefined'){
window.getSupportPin=function(){
var o=localStorage.getItem('korvexa_org_id')||'LOCAL';
var h=Math.floor(Date.now()/3600000);
var x=0,s=o+'-'+h;
for(var i=0;i<s.length;i++){x=((x<<5)-x)+s.charCodeAt(i);x|=0;}
return String(Math.abs(x)%900000+100000);
};
}

// 2. ميزة تعديل القيد التفصيلي
window.openEntryEditor=function(entryId){
var arr=(db.journal||db.entries||[]);
var entry=arr.find(function(e){return e.id===entryId;});
if(!entry){alert('القيد غير موجود');return;}

var accs=(db.accounts||[]).filter(function(a){return !a.isGroup&&!a.group;});
var accOpts=function(code){
return accs.map(function(a){
return '<option value="'+a.code+'"'+(String(a.code)===String(code)?' selected':'')+'>'+a.code+' - '+a.name+'</option>';
}).join('');
};

var inp='width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:0.82rem;';
var lineRow=function(ln){
ln=ln||{};
return '<tr class="ee-line">'+
'<td style="padding:4px;"><select class="ee-code" style="'+inp+'">'+accOpts(ln.code||'')+'</select></td>'+
'<td style="padding:4px;"><input type="number" class="ee-debit" value="'+(ln.debit||'')+'" min="0" step="0.01" style="'+inp+'"></td>'+
'<td style="padding:4px;"><input type="number" class="ee-credit" value="'+(ln.credit||'')+'" min="0" step="0.01" style="'+inp+'"></td>'+
'<td style="padding:4px;"><input class="ee-memo" value="'+(ln.memo||'')+'" placeholder="بيان" style="'+inp+'"></td>'+
'<td style="padding:4px;text-align:center;"><button type="button" class="ee-rm" style="color:red;background:none;border:none;font-weight:bold;cursor:pointer;">X</button></td>'+
'</tr>';
};

var old=document.getElementById('eeModal');
if(old)old.remove();

var m=document.createElement('div');
m.id='eeModal';
m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:flex-start;justify-content:center;z-index:99999;padding:20px;overflow-y:auto;';
m.innerHTML='<div style="background:#fff;width:100%;max-width:680px;border-radius:12px;padding:20px;margin:auto;">'+
'<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #eee;padding-bottom:10px;margin-bottom:15px;">'+
'<h3 style="margin:0;color:#2563eb;">تعديل القيد</h3>'+
'<button id="eeClose" style="font-size:1.2rem;cursor:pointer;background:none;border:none;">X</button>'+
'</div>'+
'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">'+
'<div><label style="font-size:0.8rem;font-weight:bold;">التاريخ</label><input type="date" id="eeDate" value="'+(entry.date||'')+'" style="'+inp+'"></div>'+
'<div><label style="font-size:0.8rem;font-weight:bold;">المرجع</label><input id="eeRef" value="'+(entry.ref||'')+'" style="'+inp+'"></div>'+
'</div>'+
'<div style="margin-bottom:14px;"><label style="font-size:0.8rem;font-weight:bold;">البيان</label><input id="eeMemo" value="'+(entry.memo||entry.desc||'')+'" style="'+inp+'"></div>'+
'<table style="width:100%;border-collapse:collapse;font-size:0.85rem;"><thead><tr style="background:#f5f5f5;">'+
'<th style="padding:6px;text-align:right;">الحساب</th><th style="padding:6px;">مدين</th><th style="padding:6px;">دائن</th><th style="padding:6px;">البيان</th><th style="padding:6px;"></th>'+
'</tr></thead><tbody id="eeLines">'+(entry.lines||[]).map(lineRow).join('')+'</tbody></table>'+
'<button type="button" id="eeAddRow" style="margin-top:10px;padding:8px 16px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;">+ إضافة سطر</button>'+
'<div id="eeBal" style="margin-top:10px;padding:10px;border-radius:8px;font-weight:bold;text-align:center;"></div>'+
'<button id="eeSave" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;margin-top:10px;">حفظ</button>'+
'</div>';
document.body.appendChild(m);

document.getElementById('eeClose').onclick=function(){m.remove();};

function calc(){
var d=0,c=0;
m.querySelectorAll('.ee-debit').forEach(function(i){d+=Number(i.value||0);});
m.querySelectorAll('.ee-credit').forEach(function(i){c+=Number(i.value||0);});
var ok=Math.abs(d-c)<0.005;
var el=document.getElementById('eeBal');
el.style.background=ok?'#f0fdf4':'#fef2f2';
el.style.color=ok?'green':'red';
el.innerHTML=ok?('متوازن: '+d.toFixed(2)+' = '+c.toFixed(2)):('غير متوازن - الفرق: '+(d-c).toFixed(2));
document.getElementById('eeSave').disabled=!ok;
}
m.addEventListener('input',calc);
m.addEventListener('change',calc);

document.getElementById('eeLines').addEventListener('click',function(e){
if(e.target.classList.contains('ee-rm')){
if(m.querySelectorAll('.ee-line').length<=2){alert('القيد يحتاج سطرين على الأقل');return;}
e.target.closest('tr').remove();calc();
}
});
document.getElementById('eeAddRow').onclick=function(){
document.getElementById('eeLines').insertAdjacentHTML('beforeend',lineRow());
calc();
};
calc();

document.getElementById('eeSave').onclick=function(){
var lines=[];
m.querySelectorAll('#eeLines .ee-line').forEach(function(r){
var code=r.querySelector('.ee-code').value;
var deb=Number(r.querySelector('.ee-debit').value||0);
var cred=Number(r.querySelector('.ee-credit').value||0);
var memo=r.querySelector('.ee-memo').value.trim();
if(code&&(deb>0||cred>0))lines.push({code:code,debit:deb,credit:cred,memo:memo});
});
if(lines.length<2){alert('القيد يحتاج سطرين على الأقل');return;}
var td=0,tc=0;lines.forEach(function(l){td+=l.debit;tc+=l.credit;});
if(Math.abs(td-tc)>0.005){alert('القيد غير متوازن');return;}

entry.date=document.getElementById('eeDate').value||entry.date;
entry.ref=document.getElementById('eeRef').value.trim()||entry.ref;
entry.memo=document.getElementById('eeMemo').value.trim();
entry.desc=entry.memo;
entry.lines=lines;

if(typeof save==='function')save();
if(typeof renderAll==='function')renderAll();
m.remove();
alert('تم الحفظ بنجاح');
};
};

// 3. إضافة أزرار التعديل في شاشة القيد التفصيلية
setInterval(function(){
var h=location.hash||'';
if(h.indexOf('#doc=jr:')===-1)return;
if(document.getElementById('eeBar'))return;
if(typeof session!=='undefined'&&session&&session.role!=='admin')return;

var entry=null;
var m=h.match(/#doc=jr:([^:]+):(.+)$/)||h.match(/#doc=jr:(.+)$/);
if(m){
var token=m.length===3?m[2]:m[1];
var arr=db.journal||db.entries||[];
entry=arr.find(function(e){return e.id===token||String(e.ref||'')===token;})||
arr.find(function(e){return(e.id||'').indexOf(token)!==-1||(e.ref||'').indexOf(token)!==-1;});
}
if(!entry)return;

var btns=Array.prototype.slice.call(document.querySelectorAll('button'));
var anchor=null;
for(var i=0;i<btns.length;i++){
var t=(btns[i].textContent||'').trim();
if(t.indexOf('طباعة')!==-1||t.indexOf('PDF')!==-1){anchor=btns[i].parentElement;break;}
}
if(!anchor)return;

var bar=document.createElement('div');
bar.id='eeBar';
bar.style.cssText='display:inline-flex;gap:8px;margin-right:10px;';
bar.innerHTML='<button class="btn sm" id="eeEditBtn" style="padding:8px 16px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;">تعديل القيد</button>'+
'<button class="btn sm" id="eeDelBtn" style="padding:8px 16px;background:#ef4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">حذف</button>';
anchor.insertBefore(bar,anchor.firstChild);

document.getElementById('eeEditBtn').onclick=function(){window.openEntryEditor(entry.id);};
document.getElementById('eeDelBtn').onclick=function(){
if(!confirm('حذف هذا القيد نهائياً؟'))return;
var idx=(db.journal||db.entries||[]).findIndex(function(e){return e.id===entry.id;});
if(idx===-1)return;
(db.journal||db.entries||[]).splice(idx,1);
if(typeof save==='function')save();
if(typeof renderAll==='function')renderAll();
alert('تم الحذف');
if(typeof go==='function')go('journal');
};
},1000);

console.log('✅ تم تحميل ميزة تعديل القيد بنجاح');
})();
})();
