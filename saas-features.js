/* ============================================================================
Korvexa Cloud ERP — المحرك الشامل للميزات المتقدمة (saas-features.js) v2.1
نسخة موحدة، نظيفة، وشاملة — مع ميزة تعديل القيد التفصيلي
================================================================================ */
(function() {
  'use strict';

  /* ========================================================================
   * [0] CORE — تهيئة، سجل، ناقل أحداث، حالة
   * ======================================================================== */
  var CFG = Object.freeze({
    APP: 'Korvexa',
    VER: '2.1.0',
    SYNC_MS: 15000,
    TOKEN_MS: 40 * 60 * 1000,
    DEBOUNCE: 300,
    DB_KEY: 'korvexa_v4',
    ORG_KEY: 'korvexa_org_id',
    TOKEN_KEY: 'korvexa_token',
    REFRESH_KEY: 'korvexa_refresh_token',
    SUPPORT: '201003372099',
    BASE_PRICE: 500,
    EXTRA_PRICE: 200,
  });

  var Logger = {
    _on: false,
    enable: function() { this._on = true; },
    info: function() { if (this._on) console.log('%c[Korvexa]', 'color:#2563eb;font-weight:bold', ...arguments); },
    warn: function() { if (this._on) console.warn('%c[Korvexa]', 'color:#f59e0b;font-weight:bold', ...arguments); },
    error: function() { console.error('%c[Korvexa]', 'color:#ef4444;font-weight:bold', ...arguments); },
  };

  var Bus = (function() {
    var map = {};
    return {
      on: function(evt, fn) { (map[evt] = map[evt] || []).push(fn); },
      emit: function(evt, data) { (map[evt] || []).forEach(function(fn) { try { fn(data); } catch(e) { Logger.error(e); } }); },
    };
  })();

  var State = (function() {
    var s = { ready: false, online: navigator.onLine, pulling: false };
    var subs = [];
    return {
      get: function(k) { return k ? s[k] : s; },
      set: function(patch) { for (var k in patch) s[k] = patch[k]; subs.forEach(function(fn) { try { fn(s); } catch(e){} }); Bus.emit('state:change', s); },
      sub: function(fn) { subs.push(fn); },
    };
  })();

  /* ========================================================================
   * [1] UTILS
   * ======================================================================== */
  var $ = function(id) { return document.getElementById(id); };
  var qs = function(sel, r) { return (r || document).querySelector(sel); };
  var qsa = function(sel, r) { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); };

  function debounce(fn, ms) {
    var t; return function() { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function() { fn.apply(self, a); }, ms || CFG.DEBOUNCE); };
  }
  function rafThrottle(fn) {
    var raf = null;
    return function() { var a = arguments, self = this; if (raf) return; raf = requestAnimationFrame(function() { fn.apply(self, a); raf = null; }); };
  }
  function fmtMoney(n, cur) {
    return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (cur || 'ج.م');
  }
  function fmtDate(d) { return d ? new Date(d).toISOString().slice(0, 10) : ''; }
  function daysBetween(a, b) { b = b || new Date(); return Math.max(0, Math.ceil((new Date(a) - b) / 86400000)); }
  function esc(s) { if (s == null) return ''; return String(s).replace(/[<>&"']/g, function(c) { return ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function uid(p) { return (p || 'ID') + '-' + Date.now() + '-' + Math.floor(Math.random() * 1e4); }
  function copyText(t) { try { return navigator.clipboard.writeText(t); } catch(e) { return Promise.reject(e); } }
  function downloadFile(name, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  }

  /* ========================================================================
   * [2] UI — Toast / Modal
   * ======================================================================== */
  function toast(msg, type, ms) {
    if (typeof window.toast === 'function' && window.toast !== toast) return window.toast(msg, type, ms);
    var el = document.createElement('div');
    var colors = { info: '#2563eb', ok: '#10b981', err: '#ef4444', warn: '#f59e0b' };
    Object.assign(el.style, {
      position: 'fixed', bottom: '20px', right: '20px',
      background: colors[type] || colors.info, color: '#fff',
      padding: '12px 18px', borderRadius: '10px', zIndex: 99999,
      boxShadow: '0 10px 30px rgba(0,0,0,.2)', fontWeight: '600',
      animation: 'fadeIn .25s ease',
    });
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function() { el.style.opacity = '0'; setTimeout(function() { el.remove(); }, 300); }, ms || 3000);
  }

  function modalBox(opts) {
    var old = $(opts.id); if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = opts.id;
    Object.assign(overlay.style, {
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 9999, padding: '15px', animation: 'fadeIn .2s ease',
    });
    overlay.innerHTML =
      '<div class="kx-modal" style="background:var(--card,#fff);color:var(--ink,#0f172a);' +
      'width:100%;max-width:' + (opts.width || 560) + 'px;border-radius:18px;padding:24px;' +
      'box-shadow:0 20px 50px rgba(0,0,0,.35);border:1px solid var(--line,#e2e8f0);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line,#e2e8f0);padding-bottom:12px;margin-bottom:16px;">' +
          '<h3 style="margin:0;font-size:1.1rem;color:#2563eb;">' + opts.title + '</h3>' +
          '<button data-close style="font-size:1.2rem;cursor:pointer;background:none;border:none;color:#64748b;">✖</button>' +
        '</div>' +
        '<div class="kx-body">' + opts.body + '</div>' +
        (opts.footer ? '<div class="kx-footer" style="margin-top:16px;">' + opts.footer + '</div>' : '') +
      '</div>';
    overlay.querySelector('[data-close]').onclick = function() { overlay.remove(); opts.onClose && opts.onClose(); };
    overlay.addEventListener('click', function(e) { if (e.target === overlay) { overlay.remove(); opts.onClose && opts.onClose(); } });
    document.body.appendChild(overlay);
    return overlay;
  }

  /* ========================================================================
   * [3] NETWORK
   * ======================================================================== */
  var Network = {
    _ws: null,
    headers: function() {
      return (typeof window.syncHeaders === 'function') ? window.syncHeaders() : {
        apikey: (typeof db !== 'undefined' && db.sync) ? db.sync.key : '',
        Authorization: 'Bearer ' + localStorage.getItem(CFG.TOKEN_KEY),
        'Content-Type': 'application/json',
      };
    },
    baseUrl: function() { return (typeof db !== 'undefined' && db.sync) ? db.sync.url : null; },
    orgId: function() { return localStorage.getItem(CFG.ORG_KEY); },

    request: function(path, opts) {
      opts = opts || {};
      var base = this.baseUrl();
      if (!base) return Promise.reject(new Error('No sync URL'));
      var url = base + path;
      return fetch(url, { headers: this.headers(), ...opts }).then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return opts.method === 'PATCH' || opts.method === 'POST' ? res : res.json();
      });
    },

    syncSupportCodes: function() {
      var orgId = this.orgId();
      if (!orgId || !this.baseUrl()) return;
      var accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
      var pin = window.getSupportPin();
      this.request('/rest/v1/organizations?id=eq.' + orgId, {
        method: 'PATCH',
        body: JSON.stringify({ account_code: accCode, support_pin: pin }),
      }).then(function() { Logger.info('Support codes synced'); }).catch(function() {});
    },

    refreshToken: function() {
      var rt = localStorage.getItem(CFG.REFRESH_KEY);
      if (!rt || !this.baseUrl()) return;
      fetch(this.baseUrl() + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: (typeof db !== 'undefined' && db.sync) ? db.sync.key : '', 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: rt }),
      }).then(function(res) {
        if (res.ok) return res.json();
      }).then(function(data) {
        if (data) {
          if (data.access_token) localStorage.setItem(CFG.TOKEN_KEY, data.access_token);
          if (data.refresh_token) localStorage.setItem(CFG.REFRESH_KEY, data.refresh_token);
          Logger.info('Token refreshed');
        }
      }).catch(function() {});
    },

    pullSilently: function(forceNotify) {
      var orgId = this.orgId();
      if (!orgId || State.get('pulling') || !this.baseUrl()) return;
      State.set({ pulling: true });
      this.request('/rest/v1/korvexa_documents?id=eq.' + orgId + '&select=data,updated_at')
        .then(function(rows) {
          var row = rows && rows[0];
          if (row && row.data && Object.keys(row.data).length > 0) {
            var remoteTime = row.updated_at;
            if (remoteTime && remoteTime !== ((typeof db !== 'undefined' && db.sync) ? db.sync.lastRemoteSeen : '')) {
              var remoteData = Object.assign({}, row.data, {
                sync: Object.assign({}, (typeof db !== 'undefined' && db.sync) ? db.sync : {}, { lastRemoteSeen: remoteTime, lastPush: remoteTime }),
              });
              localStorage.setItem(CFG.DB_KEY, JSON.stringify(remoteData));
              if (typeof window.load === 'function') window.load();
              if (typeof window.renderAll === 'function') window.renderAll();
              if (forceNotify) toast('☁️ تم جلب أحدث البيانات من السحابة ✅', 'ok');
              Bus.emit('sync:pulled', { time: remoteTime });
            } else if (forceNotify) {
              toast('✅ بياناتك محدّثة', 'ok');
            }
          }
        }).catch(function() {}).finally(function() { State.set({ pulling: false }); });
    },
  };

  /* ========================================================================
   * [4] AUTH
   * ======================================================================== */
  window.getSupportPin = function() {
    var orgId = localStorage.getItem(CFG.ORG_KEY) || 'LOCAL';
    var hourSlot = Math.floor(Date.now() / 3600000);
    var hash = 0;
    var str = orgId + '-' + hourSlot;
    for (var i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash |= 0; }
    return String(Math.abs(hash) % 900000 + 100000);
  };

  window.syncSupportCodes = function() { Network.syncSupportCodes(); };

  window.buildUserMenuItems = function() {
    var out = [{ sec: 'حسابي الشخصي' }];
    out.push({ ic: '✏️', t: 'تغيير اسم المستخدم', p: true, fn: function() { window.changeMyUsername(); } });
    out.push({ ic: '🔑', t: 'تغيير كلمة المرور', p: true, fn: function() { window.changeMyPassword(); } });

    if (typeof session !== 'undefined' && session && session.role === 'admin') {
      var orgId = localStorage.getItem(CFG.ORG_KEY) || 'LOCAL00';
      var accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
      var pin = window.getSupportPin();

      out.push({ sec: 'الاشتراك والدعم الفني' });
      out.push({ ic: '💎', t: 'تفاصيل الاشتراك والتجديد', p: true, fn: function() { window.openSubscriptionModal(); } });
      out.push({
        ic: '🆔', t: 'كود الحساب: ' + accCode, p: true,
        fn: function() { copyText(accCode).then(function() { toast('تم نسخ كود الحساب: ' + accCode + ' ✅', 'ok'); }).catch(function() {}); },
      });
      out.push({
        ic: '🔐', t: 'رمز الدعم المتغير: ' + pin, p: true,
        fn: function() { Network.syncSupportCodes(); copyText(pin).then(function() { toast('تم نسخ رمز الدعم المؤقت (' + pin + ') ✅', 'ok'); }).catch(function() {}); },
      });
      out.push({
        ic: '📞', t: 'الدعم الفني: 01003372099', p: true,
        fn: function() { window.open('https://wa.me' + CFG.SUPPORT, '_blank'); },
      });
    }
    out.push({ exit: true, ic: '🚪', t: 'تسجيل الخروج', p: true, fn: function() { var b = $('btnLogout'); if (b) b.click(); } });
    return out;
  };

  window.changeMyUsername = function() {
    if (!session) return;
    var newUn = prompt('أدخل اسم المستخدم الجديد:', session.username);
    if (!newUn || !newUn.trim()) return;
    var cleanUn = newUn.trim();
    if ((db.users || []).some(function(x) { return x.id !== session.id && x.username && x.username.toLowerCase() === cleanUn.toLowerCase(); })) {
      return toast('اسم المستخدم مستخدم بالفعل', 'err');
    }
    var u = (db.users || []).find(function(x) { return x.id === session.id; });
    if (u) { u.username = cleanUn; session = u; if (typeof save === 'function') save(); toast('تم تغيير اسم المستخدم بنجاح ✅', 'ok'); }
  };

  window.changeMyPassword = async function() {
    if (!session) return;
    var p1 = prompt('أدخل كلمة المرور الجديدة (4 أحرف على الأقل):');
    if (!p1 || p1.length < 4) return toast('كلمة المرور قصيرة جداً', 'err');
    var p2 = prompt('أعد إدخال كلمة المرور للتأكيد:');
    if (p1 !== p2) return toast('كلمتا المرور غير متطابقتين', 'err');
    var u = (db.users || []).find(function(x) { return x.id === session.id; });
    if (u) {
      if (typeof window.upgradePw === 'function') await window.upgradePw(u, p1);
      session = u;
      if (typeof save === 'function') save();
      toast('تم تحديث كلمة المرور بنجاح ✅', 'ok');
    }
  };

  /* ========================================================================
   * [5] SUBSCRIPTION
   * ======================================================================== */
  window.openSubscriptionModal = async function() {
    var orgId = Network.orgId();
    if (!orgId || !Network.baseUrl()) return toast('هذا الحساب يعمل محلياً فقط', 'err');
    toast('⏳ جاري جلب تفاصيل الاشتراك...', 'info', 1500);

    var org = { plan: 'trial', max_users: 2, base_price: CFG.BASE_PRICE, extra_user_price: CFG.EXTRA_PRICE, expires_at: null, name: '' };
    try {
      var rows = await Network.request('/rest/v1/organizations?id=eq.' + orgId + '&select=*');
      if (rows && rows[0]) org = rows[0];
    } catch (e) {}

    var diffDays = org.expires_at ? daysBetween(org.expires_at) : 0;
    var accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
    var baseP = Number(org.base_price || CFG.BASE_PRICE);
    var extraP = Number(org.extra_user_price || CFG.EXTRA_PRICE);
    var curUsers = Number(org.max_users || 1);

    var body =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:rgba(37,99,235,.06);padding:14px;border-radius:12px;margin-bottom:18px;font-size:.88rem;">' +
        '<div>كود الحساب: <b>' + accCode + '</b></div>' +
        '<div>نوع الباقة: <b style="color:#2563eb;">' + (org.plan === 'pro' ? 'مدفوعة (Pro)' : 'تجريبية (Trial)') + '</b></div>' +
        '<div>المستخدمون الحاليون: <b>' + curUsers + ' مستخدم</b></div>' +
        '<div>المدة المتبقية: <b style="color:' + (diffDays <= 5 ? '#ef4444' : '#10b981') + ';">' + diffDays + ' يوم</b></div>' +
      '</div>' +
      '<h4 style="margin:0 0 10px;font-size:.95rem;">🔄 تجديد أو ترقية الباقة:</h4>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">مدة التجديد</label>' +
          '<select id="renewMonths" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">' +
            '<option value="1">شهر واحد (30 يوم)</option><option value="3">3 أشهر</option><option value="6">6 أشهر</option><option value="12">سنة كاملة (12 شهر)</option>' +
          '</select></div>' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">عدد المستخدمين الإجمالي</label>' +
          '<input type="number" id="renewUsers" value="' + curUsers + '" min="1" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;"></div>' +
      '</div>' +
      '<div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:10px;text-align:center;margin-bottom:16px;">' +
        '<div style="font-size:.82rem;color:#166534;">إجمالي قيمة الاشتراك المطلوبة:</div>' +
        '<div id="renewTotalCost" style="font-size:1.5rem;font-weight:800;color:#15803d;">0 ج.م</div>' +
        '<div id="renewFormula" style="font-size:.75rem;color:#475569;margin-top:2px;"></div>' +
      '</div>';

    var footer = '<button id="btnSendWA" style="width:100%;padding:12px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;border-radius:10px;font-weight:bold;font-size:.95rem;cursor:pointer;">📲 إرسال طلب التجديد عبر واتساب</button>';

    var m = modalBox({ id: 'subModalOverlay', title: '💎 تفاصيل الاشتراك والتجديد', body: body, footer: footer, width: 460 });

    var calc = function() {
      var months = Number($('renewMonths').value || 1);
      var users = Math.max(1, Number($('renewUsers').value || 1));
      var monthly = baseP + ((users - 1) * extraP);
      var total = monthly * months;
      $('renewTotalCost').textContent = total + ' ج.م';
      $('renewFormula').textContent = '(' + baseP + ' مدير + ' + (users - 1) + ' إضافي × ' + extraP + ') × ' + months + ' شهر';
    };
    $('renewMonths').onchange = calc;
    $('renewUsers').oninput = calc;
    calc();

    $('btnSendWA').onclick = function() {
      var months = $('renewMonths').value;
      var users = $('renewUsers').value;
      var total = $('renewTotalCost').textContent;
      var msg = 'مرحباً دعم Korvexa، أرغب في تجديد اشتراك متجري:\n- المتجر: ' + (org.name || '') + '\n- كود الحساب: ' + accCode + '\n- المدة: ' + months + ' شهر\n- عدد المستخدمين: ' + users + '\n- الإجمالي: ' + total;
      window.open('https://wa.me' + CFG.SUPPORT + '?text=' + encodeURIComponent(msg), '_blank');
    };
  };

  /* ========================================================================
   * [6] INVENTORY VALUATION
   * ======================================================================== */
  var renderInventoryValuationBanner = rafThrottle(function() {
    var prodPage = $('page-products');
    if (!prodPage || !prodPage.classList.contains('active') || typeof db === 'undefined') return;
    var banner = $('invDualValuationBar');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'invDualValuationBar';
      banner.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:6px;';
      var toolbar = prodPage.querySelector('.toolbar');
      if (toolbar) prodPage.insertBefore(banner, toolbar);
    }
    var totalCostVal = 0, totalRetailVal = 0, totalUnits = 0;
    (db.products || []).forEach(function(p) {
      var qty = typeof window.totalStock === 'function' ? window.totalStock(p.id) : Number(p.stock || 0);
      if (qty > 0) { totalUnits += qty; totalCostVal += qty * Number(p.cost || 0); totalRetailVal += qty * Number(p.price || 0); }
    });
    var expectedProfit = totalRetailVal - totalCostVal;
    var cur = (db.settings && db.settings.currency) || 'ج.م';
    var marginPct = totalRetailVal > 0 ? ((expectedProfit / totalRetailVal) * 100).toFixed(1) : 0;

    banner.innerHTML =
      '<div class="card accent" style="padding:12px 16px;">' +
        '<div class="lbl">📦 قيمة المخزون بسعر التكلفة</div>' +
        '<div class="val" style="font-size:1.35rem;">' + fmtMoney(totalCostVal, cur) + '</div>' +
        '<div class="hint">إجمالي القطع المتاحة: <b>' + totalUnits + '</b></div>' +
      '</div>' +
      '<div class="card ok" style="padding:12px 16px;">' +
        '<div class="lbl">🏷️ قيمة المخزون بسعر البيع المتوقع</div>' +
        '<div class="val" style="font-size:1.35rem;color:#10b981;">' + fmtMoney(totalRetailVal, cur) + '</div>' +
        '<div class="hint">الإيراد المتوقع عند بيع كامل المخزون</div>' +
      '</div>' +
      '<div class="card" style="padding:12px 16px;border-inline-start:4px solid #8b5cf6;">' +
        '<div class="lbl">💹 صافي الربح المتوقع للمخزون</div>' +
        '<div class="val" style="font-size:1.35rem;color:#7c3aed;">' + fmtMoney(expectedProfit, cur) + '</div>' +
        '<div class="hint">هامش الربح المتوقع: <b>' + marginPct + '%</b></div>' +
      '</div>';
  });

  /* ========================================================================
   * [7] PRODUCT UNITS
   * ======================================================================== */
  window.openProductUnitsModal = function(prodId) {
    var p = (db.products || []).find(function(x) { return x.id === prodId; });
    if (!p) return toast('المنتج غير موجود', 'err');
    if (!Array.isArray(p.units)) p.units = [];
    if (!Array.isArray(p.tags)) p.tags = [];

    var inp = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;';
    var lineRow = function(u) {
      u = u || { name: '', factor: 12, price: '', barcode: '' };
      return '<div class="pu-row" style="display:grid;grid-template-columns:1.2fr .8fr 1fr 1fr auto;gap:6px;align-items:center;">' +
        '<input class="u-name" value="' + esc(u.name) + '" placeholder="اسم الوحدة" style="' + inp + '">' +
        '<input type="number" class="u-factor" value="' + u.factor + '" min="0.001" step="any" placeholder="المعامل" style="' + inp + '">' +
        '<input type="number" class="u-price" value="' + u.price + '" min="0" step="0.5" placeholder="سعر البيع" style="' + inp + '">' +
        '<input class="u-bar" value="' + esc(u.barcode || '') + '" placeholder="باركود" style="' + inp + '">' +
        '<button type="button" class="rm-row" style="color:#ef4444;font-weight:bold;padding:4px 8px;background:none;border:none;cursor:pointer;">✖</button>' +
      '</div>';
    };

    var body =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">الوحدة الأساسية *</label><input id="puBaseUnit" value="' + esc(p.baseUnit || 'قطعة') + '" style="' + inp + '"></div>' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الوحدة</label>' +
          '<select id="puUnitCat" style="' + inp + '">' +
            '<option value="count"' + (p.unitCategory === 'count' ? ' selected' : '') + '>عددي</option>' +
            '<option value="weight"' + (p.unitCategory === 'weight' ? ' selected' : '') + '>وزن</option>' +
            '<option value="volume"' + (p.unitCategory === 'volume' ? ' selected' : '') + '>حجم</option>' +
            '<option value="length"' + (p.unitCategory === 'length' ? ' selected' : '') + '>أطوال</option>' +
          '</select></div>' +
      '</div>' +
      '<div style="margin-bottom:14px;"><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">وسوم البحث (Tags) — افصل بفاصلة</label><input id="puTags" value="' + esc((p.tags || []).join(', ')) + '" style="' + inp + '"></div>' +
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:12px;margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><b style="font-size:.9rem;">📦 الوحدات الإضافية</b><button type="button" id="btnAddUnit" class="btn sm">+ إضافة وحدة</button></div>' +
        '<div id="puUnitsRows" style="display:flex;flex-direction:column;gap:8px;"></div>' +
      '</div>';

    var footer = '<button id="btnSaveUnits" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;">💾 حفظ الوحدات والوسوم</button>';

    var m = modalBox({ id: 'prodUnitsModal', title: '⚖️ الوحدات والوسوم: ' + p.name, body: body, footer: footer, width: 620 });

    var addRow = function(u) {
      var row = document.createElement('div');
      row.innerHTML = lineRow(u);
      var first = row.firstElementChild;
      first.querySelector('.rm-row').onclick = function() { first.remove(); };
      $('puUnitsRows').appendChild(first);
    };
    $('btnAddUnit').onclick = function() { addRow(); };
    (p.units.length ? p.units : [{}]).forEach(addRow);

    $('btnSaveUnits').onclick = function() {
      p.baseUnit = $('puBaseUnit').value.trim() || 'قطعة';
      p.unitCategory = $('puUnitCat').value;
      p.tags = $('puTags').value.split(',').map(function(t) { return t.trim(); }).filter(Boolean);
      p.units = qsa('#puUnitsRows .pu-row').map(function(r) {
        var name = r.querySelector('.u-name').value.trim();
        var factor = Number(r.querySelector('.u-factor').value || 0);
        var price = Number(r.querySelector('.u-price').value || 0);
        var barcode = r.querySelector('.u-bar').value.trim();
        return (name && factor > 0) ? { name: name, factor: factor, price: price || (factor * Number(p.price || 0)), barcode: barcode } : null;
      }).filter(Boolean);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      m.remove();
      toast('✅ تم حفظ الوحدات والوسوم بنجاح!', 'ok');
    };
  };

  /* ========================================================================
   * [8] INVOICE PROFIT
   * ======================================================================== */
  window.showInvoiceProfitModal = function(invId) {
    var inv = (db.invoices || []).find(function(x) { return x.id === invId || String(x.no) === String(invId); });
    if (!inv) return toast('لم يتم العثور على الفاتورة', 'err');
    var cur = (db.settings && db.settings.currency) || 'ج.م';
    var totalRevenue = Number(inv.subtotal || inv.total || 0) - Number(inv.discount || 0);
    var totalCogs = 0;

    var linesHtml = (inv.items || []).map(function(it) {
      var prod = (db.products || []).find(function(p) { return p.id === (it.productId || it.id); });
      var unitCost = Number(it.cost !== undefined ? it.cost : (prod ? prod.cost : 0));
      var unitPrice = Number(it.price || 0);
      var qty = Number(it.qty || 0);
      var lineRev = unitPrice * qty;
      var lineCost = unitCost * qty;
      var lineProfit = lineRev - lineCost;
      totalCogs += lineCost;
      return '<tr>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;"><b>' + esc(it.name || (prod ? prod.name : 'صنف')) + '</b></td>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">' + qty + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">' + lineRev.toFixed(2) + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#64748b;">' + lineCost.toFixed(2) + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:left;font-weight:bold;color:' + (lineProfit >= 0 ? '#10b981' : '#ef4444') + ';">' + lineProfit.toFixed(2) + '</td>' +
      '</tr>';
    }).join('');

    var netProfit = totalRevenue - totalCogs;
    var margin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0;

    var body =
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;text-align:center;">' +
        '<div style="background:#eff6ff;padding:10px;border-radius:10px;"><div style="font-size:.72rem;color:#1e40af;">صافي البيع</div><b style="font-size:1rem;color:#1d4ed8;">' + totalRevenue.toFixed(2) + '</b></div>' +
        '<div style="background:#f8fafc;padding:10px;border-radius:10px;border:1px solid #e2e8f0;"><div style="font-size:.72rem;color:#475569;">التكلفة</div><b style="font-size:1rem;color:#334155;">' + totalCogs.toFixed(2) + '</b></div>' +
        '<div style="background:' + (netProfit >= 0 ? '#f0fdf4' : '#fef2f2') + ';padding:10px;border-radius:10px;"><div style="font-size:.72rem;">صافي الربح</div><b style="font-size:1rem;color:' + (netProfit >= 0 ? '#15803d' : '#dc2626') + ';">' + netProfit.toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="background:#faf5ff;padding:10px;border-radius:10px;"><div style="font-size:.72rem;color:#6b21a8;">الهامش</div><b style="font-size:1rem;color:#7e22ce;">' + margin + '%</b></div>' +
      '</div>' +
      '<div style="max-height:260px;overflow-y:auto;"><table style="width:100%;border-collapse:collapse;font-size:.85rem;">' +
        '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الصنف</th><th style="padding:8px;text-align:center;">الكمية</th><th style="padding:8px;text-align:center;">البيع</th><th style="padding:8px;text-align:center;">التكلفة</th><th style="padding:8px;text-align:left;">الربح</th></tr></thead>' +
        '<tbody>' + linesHtml + '</tbody></table></div>';

    modalBox({ id: 'invProfitModal', title: '💹 تحليل ربحية الفاتورة #' + (inv.no || inv.id), body: body, width: 600 });
  };

  /* ========================================================================
   * [9] ENTITY HISTORY
   * ======================================================================== */
  window.inspectEntityHistory = function(entityType, entityId, entityName) {
    var links = [];
    if (entityType === 'product') {
      (db.invoices || []).forEach(function(inv) { if ((inv.items || []).some(function(i) { return i.productId === entityId || i.id === entityId; })) links.push({ page: 'invoices', label: '🧾 فاتورة بيع #' + (inv.no || inv.id), date: inv.date, amount: inv.total }); });
      (db.purchases || []).forEach(function(p) { if ((p.items || []).some(function(i) { return i.productId === entityId || i.id === entityId; })) links.push({ page: 'purchases', label: '🚚 فاتورة شراء #' + (p.no || p.id), date: p.date, amount: p.total }); });
      (db.vouchers || db.stockVouchers || []).forEach(function(v) { if ((v.items || []).some(function(i) { return i.productId === entityId || i.id === entityId; })) links.push({ page: 'vouchers', label: '📦 إذن مخزني #' + (v.no || v.id), date: v.date }); });
    } else if (entityType === 'customer') {
      (db.invoices || []).forEach(function(inv) { if (inv.customerId === entityId) links.push({ page: 'invoices', label: '🧾 فاتورة بيع #' + (inv.no || inv.id), date: inv.date, amount: inv.total }); });
      (db.collections || []).forEach(function(c) { if (c.customerId === entityId) links.push({ page: 'ar', label: '🧮 سند تحصيل #' + c.id, date: c.date, amount: c.amount }); });
    }

    var listHtml = links.length
      ? links.map(function(l) { return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">' +
          '<div><b>' + l.label + '</b><div style="font-size:.75rem;color:#64748b;">التاريخ: ' + (l.date || '').slice(0, 10) + (l.amount ? ' | القيمة: ' + l.amount : '') + '</div></div>' +
          '<button data-page="' + l.page + '" class="btn sm">👁️ انتقال</button></div>'; }).join('')
      : '<div style="text-align:center;padding:20px;color:#10b981;font-weight:bold;">✅ لا توجد حركات سابقة مرتبطة بـ (' + esc(entityName) + ')</div>';

    var m = modalBox({
      id: 'entityLinksModal',
      title: '🔗 الحركات المرتبطة: ' + esc(entityName),
      body: (links.length ? '<div style="background:#fef3c7;color:#92400e;padding:10px;border-radius:8px;font-size:.82rem;margin-bottom:12px;">⚠️ يوجد <b>' + links.length + '</b> حركة سابقة.</div>' : '') +
            '<div style="max-height:300px;overflow-y:auto;">' + listHtml + '</div>',
      width: 560,
    });
    m.querySelectorAll('[data-page]').forEach(function(btn) {
      btn.onclick = function() { m.remove(); if (typeof window.go === 'function') window.go(btn.dataset.page); };
    });
  };

  /* ========================================================================
   * [10] JOURNAL OPS (قائمة القيود)
   * ======================================================================== */
  function getJournalArr() { return db.journal || db.entries || []; }
  function getVoucherArr() { return db.vouchers || db.stockVouchers || []; }

  window.deleteJournalEntry = function(id) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد اليومي نهائياً؟')) return;
    var arr = getJournalArr();
    var idx = arr.findIndex(function(e) { return e.id === id; });
    if (idx === -1) return;
    arr.splice(idx, 1);
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    toast('🗑️ تم حذف القيد اليومي', 'ok');
  };

  window.editJournalEntry = function(id) {
    var entry = getJournalArr().find(function(e) { return e.id === id; });
    if (!entry) return;
    var newMemo = prompt('تعديل بيان القيد:', entry.memo || entry.desc || '');
    if (newMemo === null) return;
    if (newMemo.trim()) { entry.memo = newMemo.trim(); entry.desc = newMemo.trim(); }
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    toast('✅ تم تعديل القيد اليومي', 'ok');
  };

  window.deleteStockVoucher = function(id) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا الإذن المخزني؟')) return;
    var arr = getVoucherArr();
    var idx = arr.findIndex(function(v) { return v.id === id; });
    if (idx === -1) return;
    arr.splice(idx, 1);
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    toast('🗑️ تم حذف الإذن المخزني', 'ok');
  };

  window.editStockVoucher = function(id) {
    var vch = getVoucherArr().find(function(v) { return v.id === id; });
    if (!vch) return;
    var newNote = prompt('تعديل ملاحظة الإذن المخزني:', vch.note || vch.desc || '');
    if (newNote === null) return;
    if (newNote.trim()) { vch.note = newNote.trim(); vch.desc = newNote.trim(); }
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    toast('✅ تم تعديل الإذن المخزني', 'ok');
  };

  /* ========================================================================
   * [11] ASSETS (IAS 16)
   * ======================================================================== */
  window.openAdvancedAssetModal = function() {
    var allAccs = (db.accounts || []).filter(function(a) { return !a.isGroup && !a.group; });
    var assetAccs = allAccs.filter(function(a) { return String(a.code).indexOf('1') === 0 && String(a.code).indexOf('129') !== 0; });
    var expAccs = allAccs.filter(function(a) { return String(a.code).indexOf('5') === 0 || String(a.code).indexOf('4') === 0; });
    var treasList = db.treasuries || [];
    var locations = (db.branches || []).map(function(b) { return b.name; }).concat((db.warehouses || []).map(function(w) { return w.name; }));

    var optList = function(arr, fallback) {
      return (arr.length ? arr : fallback).map(function(a) { return '<option value="' + a.code + '">' + a.code + ' — ' + esc(a.name) + '</option>'; }).join('');
    };

    var inp = 'width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;';
    var body =
      '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">اسم الأصل *</label><input id="iasName" placeholder="ماكينة تغليف / جهاز كمبيوتر" style="' + inp + '"></div>' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الأصل *</label>' +
          '<select id="iasCategory" style="' + inp + '">' +
            '<option>آلات ومعدات إنتاج</option><option>سيارات ووسائل نقل</option><option>أجهزة كمبيوتر وبرمجيات</option><option>أثاث وتجهيزات</option><option>مباني وإنشاءات</option><option>عدد وأدوات</option>' +
          '</select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:.78rem;font-weight:bold;margin-bottom:4px;">الرقم التسلسلي</label><input id="iasSerial" placeholder="SN-9845120" style="' + inp + '"></div>' +
        '<div><label style="display:block;font-size:.78rem;font-weight:bold;margin-bottom:4px;">الموقع *</label><input id="iasLocation" list="iasLocList" value="' + esc(locations[0] || 'المقر الرئيسي') + '" style="' + inp + '"><datalist id="iasLocList">' + locations.map(function(l) { return '<option value="' + esc(l) + '">'; }).join('') + '</datalist></div>' +
        '<div><label style="display:block;font-size:.78rem;font-weight:bold;margin-bottom:4px;">تاريخ التشغيل *</label><input type="date" id="iasDate" value="' + fmtDate(new Date()) + '" style="' + inp + '"></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">حساب الأصل *</label><select id="iasAssetAcc" style="' + inp + '">' + optList(assetAccs) + '</select></div>' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">حساب الإهلاك *</label><select id="iasExpAcc" style="' + inp + '">' + optList(expAccs) + '</select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:.8fr 1.1fr 1.1fr .9fr;gap:10px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">الكمية *</label><input type="number" id="iasQty" min="1" value="1" style="' + inp + '"></div>' +
        '<div><label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">تكلفة الوحدة *</label><input type="number" id="iasUnitCost" min="1" step="100" placeholder="50000" style="' + inp + '"></div>' +
        '<div><label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">إجمالي الخردة</label><input type="number" id="iasSalvage" min="0" value="0" style="' + inp + '"></div>' +
        '<div><label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">العمر (سنوات)</label><input type="number" id="iasYears" min="1" value="5" style="' + inp + '"></div>' +
      '</div>' +
      '<div style="background:#eff6ff;border:1px solid #bfdbfe;padding:8px 12px;border-radius:8px;font-size:.85rem;color:#1e40af;margin-bottom:12px;display:flex;justify-content:space-between;"><span>إجمالي التكلفة الرأسمالية:</span><b id="iasTotalCostDisplay">0.00 ج.م</b></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">طريقة الإهلاك</label>' +
          '<select id="iasMethod" style="' + inp + '">' +
            '<option value="straight">القسط الثابت</option><option value="declining">القسط المتناقص المضاعف</option><option value="syd">مجموع أرقام السنوات</option><option value="units">وحدات الإنتاج</option>' +
          '</select></div>' +
        '<div><label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">جهة الدفع</label>' +
          '<select id="iasPaySource" style="' + inp + '">' +
            '<option value="opening">رصيد افتتاحي / رأس المال (3100)</option>' +
            treasList.map(function(t) { return '<option value="treas_' + t.id + '">نقداً/تحويل من: ' + esc(t.name) + '</option>'; }).join('') +
          '</select></div>' +
      '</div>' +
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;">' +
        '<input type="checkbox" id="iasIsCostCenter" style="width:18px;height:18px;accent-color:#2563eb;"> 🎯 اعتبار هذا الأصل مركز تكلفة مستقل' +
      '</label>';

    var footer = '<button id="btnSaveAsset" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;">💾 حفظ الأصل وترحيل القيد</button>';
    var m = modalBox({ id: 'iasAssetModal', title: '🏭 إضافة أصل ثابت (IAS 16)', body: body, footer: footer, width: 640 });

    var calc = function() {
      var q = Math.max(1, Number($('iasQty').value || 1));
      var uc = Math.max(0, Number($('iasUnitCost').value || 0));
      $('iasTotalCostDisplay').textContent = fmtMoney(q * uc);
    };
    $('iasQty').oninput = calc;
    $('iasUnitCost').oninput = calc;
    $('btnSaveAsset').onclick = window.saveAdvancedAsset;
  };

  window.saveAdvancedAsset = function() {
    var name = $('iasName').value.trim();
    var category = $('iasCategory').value;
    var serial = $('iasSerial').value.trim();
    var location = $('iasLocation').value.trim() || 'المقر الرئيسي';
    var date = $('iasDate').value;
    var assetAcc = $('iasAssetAcc').value;
    var expAcc = $('iasExpAcc').value;
    var qty = Math.max(1, Number($('iasQty').value || 1));
    var unitCost = Number($('iasUnitCost').value || 0);
    var totalCost = qty * unitCost;
    var salvage = Number($('iasSalvage').value || 0);
    var years = Math.max(1, Number($('iasYears').value || 5));
    var method = $('iasMethod').value;
    var paySrc = $('iasPaySource').value;
    var isCostCenter = $('iasIsCostCenter').checked;

    if (!name || totalCost <= 0) return toast('⚠️ أدخل اسم الأصل وتكلفة الوحدة', 'err');

    if (!Array.isArray(db.assets)) db.assets = [];
    var assetCode = 'FA-' + String(db.assets.length + 1).padStart(3, '0');
    var assetId = uid('AST');
    var costCenterId = isCostCenter ? ('CC-' + assetCode) : null;

    if (isCostCenter) {
      if (!Array.isArray(db.costCenters)) db.costCenters = [];
      db.costCenters.push({ id: costCenterId, code: costCenterId, name: name, assetId: assetId, active: true });
    }

    var newAsset = {
      id: assetId, code: assetCode,
      name: qty > 1 ? (name + ' (' + qty + ' وحدة)') : name,
      category: category, serialNumber: serial, location: location, quantity: qty, unitCost: unitCost,
      date: date, cost: totalCost, salvageValue: salvage, lifeYears: years, lifeMonths: years * 12,
      depMethod: method, assetAccount: assetAcc, depExpAccount: expAcc, accumDepAccount: '1290',
      accumDep: 0, isCostCenter: isCostCenter, costCenterId: costCenterId, status: 'active',
    };
    db.assets.push(newAsset);

    var creditCode = '3100';
    if (paySrc.indexOf('treas_') === 0) {
      var tr = (db.treasuries || []).find(function(x) { return x.id === paySrc.replace('treas_', ''); });
      if (tr) { tr.balance = Number(tr.balance || 0) - totalCost; creditCode = tr.accCode || '1110'; }
    }

    var jrArr = db.journal || db.entries || [];
    jrArr.push({
      id: uid('JR'), date: date, ref: assetCode, src: 'ast', costCenter: costCenterId,
      memo: 'إثبات شراء أصل: ' + newAsset.name + ' | الموقع: ' + location + (serial ? ' | SN: ' + serial : ''),
      lines: [{ code: assetAcc, debit: totalCost, credit: 0 }, { code: creditCode, debit: 0, credit: totalCost }],
    });

    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    $('iasAssetModal') && $('iasAssetModal').remove();
    toast('✅ تم حفظ الأصل وترحيل القيد المحاسبي!', 'ok');
    Bus.emit('asset:created', newAsset);
  };

  window.openAdvancedDepreciationModal = function() {
    var active = (db.assets || []).filter(function(a) { return (Number(a.cost) - Number(a.accumDep || 0) - Number(a.salvageValue || 0)) > 0; });
    if (!active.length) return toast('لا توجد أصول نشطة قابلة للإهلاك', 'warn');

    var rowsHtml = active.map(function(a) {
      var bookVal = Number(a.cost) - Number(a.accumDep || 0);
      var base = Number(a.cost) - Number(a.salvageValue || 0);
      var years = Number(a.lifeYears || (a.lifeMonths ? a.lifeMonths / 12 : 5));
      var method = a.depMethod || 'straight';
      var suggested = method === 'declining' ? bookVal * ((2 / years) / 12) : (base / (years * 12));
      var maxAllowed = Math.max(0, bookVal - Number(a.salvageValue || 0));
      suggested = Math.min(maxAllowed, Math.round(suggested * 100) / 100);
      return '<tr>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;"><b>' + esc(a.name) + '</b><br><span style="font-size:.75rem;color:#64748b;">دفتري: ' + bookVal.toFixed(2) + '</span></td>' +
        '<td style="padding:8px;border-bottom:1px solid #e2e8f0;"><input type="number" class="dep-amt-inp" data-id="' + a.id + '" value="' + suggested + '" min="0" max="' + maxAllowed + '" step="0.01" style="width:120px;padding:6px;border:1px solid #2563eb;border-radius:6px;font-weight:bold;"></td>' +
      '</tr>';
    }).join('');

    var body =
      '<div style="margin-bottom:12px;"><label style="font-size:.82rem;font-weight:bold;">التاريخ:</label><input type="date" id="iasDepDate" value="' + fmtDate(new Date()) + '" style="padding:7px;border-radius:8px;border:1px solid #cbd5e1;margin-inline-start:8px;"></div>' +
      '<div style="max-height:280px;overflow-y:auto;margin-bottom:16px;"><table style="width:100%;border-collapse:collapse;font-size:.88rem;">' +
        '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الأصل</th><th style="padding:8px;text-align:center;">قسط الإهلاك</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody></table></div>';

    var footer = '<button id="btnPostDep" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;">✅ اعتماد وترحيل القيد</button>';
    var m = modalBox({ id: 'iasDepModal', title: '📉 احتساب الإهلاك الدوري', body: body, footer: footer, width: 580 });
    $('btnPostDep').onclick = window.postAdvancedDepreciation;
  };

  window.postAdvancedDepreciation = function() {
    var depDate = $('iasDepDate').value;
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
        id: uid('JR-DEP'), date: depDate, ref: 'DEP-' + (asset.code || ''), src: 'ast',
        memo: 'قسط إهلاك دوري — ' + asset.name,
        lines: [{ code: asset.depExpAccount || '5310', debit: amt, credit: 0 }, { code: asset.accumDepAccount || '1290', debit: 0, credit: amt }],
      });
    });

    if (totalPosted <= 0) return toast('⚠️ أدخل قيمة إهلاك أكبر من صفر', 'warn');
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    $('iasDepModal') && $('iasDepModal').remove();
    toast('✅ تم ترحيل الإهلاك بإجمالي ' + totalPosted.toFixed(2) + ' ج.م', 'ok');
    Bus.emit('depreciation:posted', { total: totalPosted, date: depDate });
  };

  /* ========================================================================
   * [12] ENTRY EDITOR — تعديل/حذف/إضافة سطور من شاشة القيد التفصيلية
   * ======================================================================== */
  var EntryEditor = {
    currentEntry: function() {
      if (typeof db === 'undefined') return null;
      var h = location.hash || '';
      if (!/^#doc=jr:/.test(h)) return null;
      var token = h.split(':').pop();
      var arr = getJournalArr();
      return arr.find(function(e) { return e.id === token; })
          || arr.find(function(e) { return String(e.id || '').endsWith(token); })
          || arr.find(function(e) { return e.ref === token; })
          || null;
    },

    injectToolbar: function() {
      var entry = this.currentEntry();
      var old = $('entryEditorBar');
      if (!entry) { if (old) old.remove(); return; }
      if (old) return;
      if (typeof session !== 'undefined' && session && session.role !== 'admin') return;

      var printBtn = qsa('button').find(function(b) { return (b.textContent || '').includes('طباعة'); });
      var anchor = printBtn ? printBtn.parentElement : null;
      if (!anchor) return;

      var bar = document.createElement('div');
      bar.id = 'entryEditorBar';
      bar.style.cssText = 'display:inline-flex;gap:8px;margin-inline-end:10px;';
      bar.innerHTML =
        '<button class="btn sm" id="eeEdit">✏️ تعديل القيد</button>' +
        '<button class="btn sm" id="eeAddLine">➕ إضافة سطر</button>' +
        '<button class="btn sm" id="eeDel" style="color:#ef4444;border-color:#fecaca;">🗑️ حذف</button>';
      anchor.insertBefore(bar, printBtn);

      $('eeEdit').onclick = function() { window.openEntryEditor(entry.id); };
      $('eeAddLine').onclick = function() { window.openEntryEditor(entry.id, true); };
      $('eeDel').onclick = function() { window.deleteJournalEntryFull(entry.id); };
    },

    deleteEntryFull: function(id) {
      var arr = getJournalArr();
      var idx = arr.findIndex(function(e) { return e.id === id; });
      if (idx === -1) return toast('القيد غير موجود', 'err');
      var e = arr[idx];
      var linked = { ast: 'أصل ثابت 🏭', inv: 'فاتورة بيع 🧾', pur: 'فاتورة شراء 🚚', vch: 'إذن مخزني 📦' }[e.src];
      var msg = linked
        ? '⚠️ هذا القيد مُرحّل آلياً من (' + linked + ').\nحذفه لن يحذف المستند الأصلي وقد يسبب اختلاف في الأرصدة.\nهل تريد المتابعة؟'
        : '⚠️ هل أنت متأكد من حذف هذا القيد نهائياً؟';
      if (!confirm(msg)) return;
      arr.splice(idx, 1);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      toast('🗑️ تم حذف القيد نهائياً', 'ok');
      Bus.emit('journal:deleted', { id: id });
      if (typeof window.go === 'function') window.go('journal');
    },
  };

  window.openEntryEditor = function(entryId, focusAdd) {
    var entry = getJournalArr().find(function(e) { return e.id === entryId; });
    if (!entry) return toast('لم يتم العثور على القيد', 'err');

    var allAccs = (db.accounts || []).filter(function(a) { return !a.isGroup && !a.group; });
    var accOpts = function(code) {
      return allAccs.map(function(a) {
        return '<option value="' + esc(a.code) + '"' + (String(a.code) === String(code) ? ' selected' : '') + '>' + esc(a.code) + ' — ' + esc(a.name) + '</option>';
      }).join('');
    };

    var inp = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;';
    var lineRow = function(ln) {
      ln = ln || {};
      return '<tr class="ee-line">' +
        '<td style="padding:4px;"><select class="ee-code" style="' + inp + '">' + accOpts(ln.code || '') + '</select></td>' +
        '<td style="padding:4px;"><input type="number" class="ee-debit" value="' + (ln.debit || '') + '" min="0" step="0.01" style="' + inp + '"></td>' +
        '<td style="padding:4px;"><input type="number" class="ee-credit" value="' + (ln.credit || '') + '" min="0" step="0.01" style="' + inp + '"></td>' +
        '<td style="padding:4px;"><input class="ee-memo" value="' + esc(ln.memo || '') + '" placeholder="بيان السطر" style="' + inp + '"></td>' +
        '<td style="padding:4px;text-align:center;"><button type="button" class="ee-rm" style="color:#ef4444;font-weight:bold;background:none;border:none;cursor:pointer;">✖</button></td>' +
      '</tr>';
    };

    var body =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
        '<div><label style="font-size:.8rem;font-weight:bold;">التاريخ</label><input type="date" id="eeDate" value="' + (entry.date || '') + '" style="' + inp + '"></div>' +
        '<div><label style="font-size:.8rem;font-weight:bold;">المرجع</label><input id="eeRef" value="' + esc(entry.ref || '') + '" style="' + inp + '"></div>' +
      '</div>' +
      '<div style="margin-bottom:14px;"><label style="font-size:.8rem;font-weight:bold;">البيان العام للقيد</label><input id="eeMemo" value="' + esc(entry.memo || entry.desc || '') + '" style="' + inp + '"></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.85rem;">' +
        '<thead><tr style="background:#f8fafc;"><th style="padding:6px;text-align:right;">الحساب</th><th style="padding:6px;text-align:center;">مدين</th><th style="padding:6px;text-align:center;">دائن</th><th style="padding:6px;text-align:right;">البيان</th><th style="padding:6px;width:36px;"></th></tr></thead>' +
        '<tbody id="eeLines">' + (entry.lines || []).map(lineRow).join('') + '</tbody>' +
      '</table>' +
      '<button type="button" id="eeAdd" class="btn sm" style="margin-top:10px;">➕ إضافة سطر جديد</button>' +
      '<div id="eeBalance" style="margin-top:14px;padding:10px;border-radius:10px;font-weight:bold;text-align:center;"></div>';

    var footer = '<button id="eeSave" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;">💾 حفظ القيد بعد التعديل</button>';
    var m = modalBox({ id: 'eeModal', title: '✏️ تعديل القيد اليومي', body: body, footer: footer, width: 660 });

    var calc = function() {
      var d = 0, c = 0;
      m.querySelectorAll('.ee-debit').forEach(function(i) { d += Number(i.value || 0); });
      m.querySelectorAll('.ee-credit').forEach(function(i) { c += Number(i.value || 0); });
      var ok = Math.abs(d - c) < 0.005;
      var el = $('eeBalance');
      el.style.background = ok ? '#f0fdf4' : '#fef2f2';
      el.style.color = ok ? '#15803d' : '#dc2626';
      el.innerHTML = ok ? '✅ متوازن — مدين ' + d.toFixed(2) + ' = دائن ' + c.toFixed(2) : '⚠️ غير متوازن — الفرق: ' + (d - c).toFixed(2);
      $('eeSave').disabled = !ok;
    };
    m.addEventListener('input', calc);
    m.addEventListener('change', calc);

    $('eeLines').addEventListener('click', function(e) {
      if (e.target.classList.contains('ee-rm')) {
        if (m.querySelectorAll('.ee-line').length <= 2) return toast('⚠️ القيد يحتاج سطرين على الأقل', 'warn');
        e.target.closest('tr').remove(); calc();
      }
    });
    $('eeAdd').onclick = function() { $('eeLines').insertAdjacentHTML('beforeend', lineRow()); calc(); };
    calc();
    if (focusAdd) $('eeAdd').click();

    $('eeSave').onclick = function() {
      var lines = [];
      m.querySelectorAll('#eeLines .ee-line').forEach(function(r) {
        var code = r.querySelector('.ee-code').value;
        var debit = Number(r.querySelector('.ee-debit').value || 0);
        var credit = Number(r.querySelector('.ee-credit').value || 0);
        var memo = r.querySelector('.ee-memo').value.trim();
        if (code && (debit > 0 || credit > 0)) lines.push({ code: code, debit: debit, credit: credit, memo: memo });
      });

      if (lines.length < 2) return toast('⚠️ القيد يحتاج سطرين على الأقل', 'err');
      var td = 0, tc = 0;
      lines.forEach(function(l) { td += l.debit; tc += l.credit; });
      if (Math.abs(td - tc) > 0.005) return toast('⚠️ لا يمكن الحفظ: القيد غير متوازن', 'err');

      entry.date = $('eeDate').value || entry.date;
      entry.ref = $('eeRef').value.trim() || entry.ref;
      entry.memo = $('eeMemo').value.trim();
      entry.desc = entry.memo;
      entry.lines = lines;
      entry.editedAt = new Date().toISOString();
      entry.editedBy = (typeof session !== 'undefined' && session) ? session.username : 'admin';

      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      m.remove();
      toast('✅ تم حفظ القيد بعد التعديل بنجاح', 'ok');
      Bus.emit('journal:updated', entry);
    };
  };

  window.deleteJournalEntryFull = function(id) { EntryEditor.deleteEntryFull(id); };

  /* ========================================================================
   * [13] ENHANCEMENTS — اختصارات / نسخ احتياطي
   * ======================================================================== */
  var Enhancements = {
    initShortcuts: function() {
      document.addEventListener('keydown', function(e) {
        if (!(e.ctrlKey || e.metaKey)) return;
        var k = e.key.toLowerCase();
        if (k === 'k') { e.preventDefault(); var s = document.querySelector('[data-action="search"]'); if (s) s.focus(); }
        else if (k === 's') { e.preventDefault(); if (typeof save === 'function') save(); toast('💾 تم الحفظ', 'ok'); }
        else if (k === 'p') { e.preventDefault(); if (typeof window.go === 'function') window.go('products'); }
        else if (k === 'i') { e.preventDefault(); if (typeof window.go === 'function') window.go('invoices'); }
      });
    },

    exportBackup: function() {
      if (typeof db === 'undefined') return toast('لا توجد بيانات', 'err');
      var data = JSON.stringify(db, null, 2);
      downloadFile('korvexa-backup-' + fmtDate(new Date()) + '.json', data, 'application/json');
      toast('📦 تم تنزيل النسخة الاحتياطية', 'ok');
    },

    importBackup: function() {
      var input = document.createElement('input');
      input.type = 'file'; input.accept = '.json';
      input.onchange = function(ev) {
        var file = ev.target.files[0]; if (!file) return;
        if (!confirm('⚠️ سيستبدل هذا جميع البيانات الحالية. متابعة؟')) return;
        var reader = new FileReader();
        reader.onload = function(e) {
          try {
            var data = JSON.parse(e.target.result);
            localStorage.setItem(CFG.DB_KEY, JSON.stringify(data));
            if (typeof window.load === 'function') window.load();
            if (typeof window.renderAll === 'function') window.renderAll();
            toast('✅ تم استيراد النسخة بنجاح', 'ok');
          } catch (err) { toast('❌ ملف غير صالح', 'err'); }
        };
        reader.readAsText(file);
      };
      input.click();
    },
  };

  /* ========================================================================
   * [14] SMART BUTTONS
   * ======================================================================== */
  var wiredSet = new WeakSet();

  function injectAllSmartButtons() {
    renderInventoryValuationBanner();

    // منتجات
    var prodBody = $('productsBody');
    if (prodBody) {
      prodBody.querySelectorAll('tr').forEach(function(tr) {
        if (wiredSet.has(tr)) return;
        var nameText = (tr.querySelector('td') ? tr.querySelector('td').textContent : '').trim();
        var prod = (db.products || []).find(function(p) { return p.name && nameText.indexOf(p.name) !== -1; });
        if (prod) {
          wiredSet.add(tr);
          var firstTd = tr.querySelector('td');
          if (firstTd && ((prod.units && prod.units.length) || (prod.tags && prod.tags.length))) {
            var tagsHtml = (prod.tags || []).map(function(t) { return '<span style="background:#e0e7ff;color:#3730a3;padding:2px 6px;border-radius:6px;font-size:.7rem;margin-inline-end:4px;">#' + esc(t) + '</span>'; }).join('');
            var unitsHtml = (prod.units || []).map(function(u) { return '<span style="background:#fef3c7;color:#92400e;padding:2px 6px;border-radius:6px;font-size:.7rem;margin-inline-end:4px;">' + esc(u.name) + ' (' + u.factor + ')</span>'; }).join('');
            firstTd.insertAdjacentHTML('beforeend', '<div style="margin-top:4px;">' + unitsHtml + tagsHtml + '</div>');
          }
          var actTd = tr.lastElementChild;
          if (actTd) {
            actTd.insertAdjacentHTML('afterbegin', '<button class="btn sm" data-act="units" title="وحدات">⚖️</button><button class="btn sm" data-act="history" title="حركات">🔗</button>');
            actTd.querySelector('[data-act="units"]').onclick = function() { window.openProductUnitsModal(prod.id); };
            actTd.querySelector('[data-act="history"]').onclick = function() { window.inspectEntityHistory('product', prod.id, prod.name); };
          }
        }
      });
    }

    // فواتير
    var invBody = $('invoicesBody');
    if (invBody) {
      invBody.querySelectorAll('tr').forEach(function(tr) {
        if (wiredSet.has(tr)) return;
        var invNoText = (tr.querySelector('td') ? tr.querySelector('td').textContent : '').replace('#', '').trim();
        var inv = (db.invoices || []).find(function(i) { return String(i.no || i.id) === invNoText; });
        if (inv) {
          wiredSet.add(tr);
          var actTd = tr.lastElementChild;
          if (actTd) {
            actTd.insertAdjacentHTML('afterbegin', '<button class="btn sm" data-act="profit" title="ربحية">💹</button>');
            actTd.querySelector('[data-act="profit"]').onclick = function() { window.showInvoiceProfitModal(inv.id || inv.no); };
          }
        }
      });
    }

    // عملاء
    var custBody = $('customersBody');
    if (custBody) {
      custBody.querySelectorAll('tr').forEach(function(tr) {
        if (wiredSet.has(tr)) return;
        var cName = (tr.querySelector('td') ? tr.querySelector('td').textContent : '').trim();
        var cust = (db.customers || []).find(function(c) { return c.name && cName.indexOf(c.name) !== -1; });
        if (cust) {
          wiredSet.add(tr);
          var actTd = tr.lastElementChild;
          if (actTd) {
            actTd.insertAdjacentHTML('afterbegin', '<button class="btn sm" data-act="history" title="حركات">🔗</button>');
            actTd.querySelector('[data-act="history"]').onclick = function() { window.inspectEntityHistory('customer', cust.id, cust.name); };
          }
        }
      });
    }

    // قيود وأذون للمدير
    if (typeof session !== 'undefined' && session && session.role === 'admin') {
      var jrBody = $('jrBody');
      if (jrBody) {
        jrBody.querySelectorAll('tr').forEach(function(tr) {
          if (wiredSet.has(tr)) return;
          var cells = tr.querySelectorAll('td');
          if (cells.length >= 6) {
            var refText = (cells[1] ? cells[1].textContent : '').trim();
            var entries = getJournalArr();
            var entry = entries.find(function(e) { return refText !== '' && (e.ref || e.id || '').toString().indexOf(refText) !== -1; });
            if (entry) {
              wiredSet.add(tr);
              cells[cells.length - 1].insertAdjacentHTML('beforeend', '<button class="btn sm" data-act="edit">✏️</button><button class="btn sm" data-act="del">🗑️</button>');
              cells[cells.length - 1].querySelector('[data-act="edit"]').onclick = function() { window.editJournalEntry(entry.id); };
              cells[cells.length - 1].querySelector('[data-act="del"]').onclick = function() { window.deleteJournalEntry(entry.id); };
            }
          }
        });
      }

      var vchBody = $('vchBody');
      if (vchBody) {
        vchBody.querySelectorAll('tr').forEach(function(tr) {
          if (wiredSet.has(tr)) return;
          var cells = tr.querySelectorAll('td');
          if (cells.length >= 8) {
            var vchNo = (cells[0] ? cells[0].textContent : '').trim();
            var vchs = getVoucherArr();
            var vch = vchs.find(function(v) { return vchNo !== '' && (v.no || v.id || '').toString().indexOf(vchNo) !== -1; });
            if (vch) {
              wiredSet.add(tr);
              var actionTd = document.createElement('td');
              actionTd.innerHTML = '<button class="btn sm" data-act="edit">✏️</button><button class="btn sm" data-act="del">🗑️</button>';
              tr.appendChild(actionTd);
              actionTd.querySelector('[data-act="edit"]').onclick = function() { window.editStockVoucher(vch.id); };
              actionTd.querySelector('[data-act="del"]').onclick = function() { window.deleteStockVoucher(vch.id); };
            }
          }
        });
        var headTr = vchBody.closest('table') ? vchBody.closest('table').querySelector('thead tr') : null;
        if (headTr && !headTr.dataset.saasHead) {
          headTr.dataset.saasHead = '1';
          var th = document.createElement('th'); th.textContent = 'إجراءات';
          headTr.appendChild(th);
        }
      }
    }

    // أزرار الأصول
    var btnAdd = $('btnAssetAdd');
    if (btnAdd && !btnAdd.dataset.iasWired) {
      btnAdd.dataset.iasWired = '1';
      btnAdd.onclick = function(e) { e.preventDefault(); e.stopPropagation(); window.openAdvancedAssetModal(); };
    }
    var btnDep = $('btnDepOpen');
    if (btnDep && !btnDep.dataset.iasWired) {
      btnDep.dataset.iasWired = '1';
      btnDep.onclick = function(e) { e.preventDefault(); e.stopPropagation(); window.openAdvancedDepreciationModal(); };
    }

    // شريط تعديل القيد التفصيلي
    EntryEditor.injectToolbar();
  }

  /* ========================================================================
   * [15] BOOTSTRAP
   * ======================================================================== */
  if (!$('branchBox')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="branchBox" style="display:none;"><select id="branchSelect"></select></div>');
  }

  setTimeout(function() {
    var topbar = $('topbar');
    if (topbar && !$('btnQuickSync')) {
      var btn = document.createElement('button');
      btn.id = 'btnQuickSync';
      btn.className = 'btn ghost';
      btn.title = 'مزامنة وجلب الحركات الآن';
      btn.innerHTML = '☁️';
      btn.onclick = function() { Network.pullSilently(true); };
      var btnTheme = $('btnTheme');
      if (btnTheme) topbar.insertBefore(btn, btnTheme);
    }
  }, 1500);

  setTimeout(function() { Network.syncSupportCodes(); }, 2500);
  setTimeout(function() { Network.refreshToken(); }, 3000);
  setInterval(function() { Network.refreshToken(); }, CFG.TOKEN_MS);
  setInterval(function() { Network.pullSilently(false); }, CFG.SYNC_MS);

  Enhancements.initShortcuts();

  // واجهة عامة متوافقة
  Object.assign(window, {
    korvexaExport: function() { Enhancements.exportBackup(); },
    korvexaImport: function() { Enhancements.importBackup(); },
    korvexaBus: Bus,
    korvexaLogger: Logger,
  });

  setInterval(injectAllSmartButtons, 1000);

  Logger.enable();
  Logger.info('Korvexa Engine v' + CFG.VER + ' ready ✅');
  State.set({ ready: true });
  Bus.emit('app:ready');
  /* ============================================================
 * [PATCH v3] Entry Editor — تعديل/حذف/إضافة سطور القيد التفصيلي
 * يلصق في نهاية saas-features.js قبل })();
 * ============================================================ */
(function(){
'use strict';

function jArr(){ return (typeof db!=='undefined' && (db.journal||db.entries)) || []; }

/* 🔑 الإصلاح الجذري: فك الـ hash #doc=jr:ast:<assetId> */
function resolveEntry(){
  var h = location.hash || '';
  var m = h.match(/#doc=jr:([^:]+):(.+)$/) || h.match(/#doc=jr:(.+)$/);
  if(!m) return null;
  var kind  = m.length===3 ? m[1] : null;
  var token = m.length===3 ? m[2] : m[1];
  var arr = jArr();

  // 1) مطابقة مباشرة (لو الـ token هو id القيد نفسه)
  var e = arr.find(function(x){ return x.id===token || String(x.ref||'')===token; });
  if(e) return e;

  // 2) لو kind=ast → الـ token هو id الأصل، نبحث عن القيد المرتبط به
  if(typeof db!=='undefined' && db.assets){
    var asset = (db.assets||[]).find(function(a){
      return a.id===token || String(a.id||'').indexOf(token)!==-1 || a.code===token;
    });
    if(asset){
      e = arr.find(function(x){
        return x.src===kind && (x.ref===asset.code || x.ref===asset.id);
      }) || arr.find(function(x){ return x.ref===asset.code; });
      if(e) return e;
    }
  }

  // 3) مطابقة جزئية أخيرة
  return arr.find(function(x){
    return (x.id||'').indexOf(token)!==-1 || (x.ref||'').indexOf(token)!==-1;
  }) || null;
}

/* 🔑 الإصلاح الثاني: البحث عن شريط الأدوات بأكثر من نص */
function findToolbarAnchor(){
  var texts = ['طباعة','PDF','فتح في تاب','Excel'];
  var btns = Array.prototype.slice.call(document.querySelectorAll('button, a.btn, .btn'));
  for(var i=0;i<btns.length;i++){
    var t = (btns[i].textContent||'').trim();
    for(var j=0;j<texts.length;j++){
      if(t.indexOf(texts[j])!==-1) return btns[i].parentElement;
    }
  }
  return null;
}

function injectBar(){
  try{
    var entry = resolveEntry();
    var old = document.getElementById('eeBar');
    if(!entry){ if(old) old.remove(); return; }
    if(old) return;
    var anchor = findToolbarAnchor();
    if(!anchor){ console.warn('[EE] toolbar anchor not found'); return; }

    var bar = document.createElement('div');
    bar.id='eeBar';
    bar.style.cssText='display:inline-flex;gap:8px;margin-inline-end:10px;vertical-align:middle;';
    bar.innerHTML =
      '<button class="btn sm" id="eeEdit">✏️ تعديل القيد</button>'+
      '<button class="btn sm" id="eeAdd">➕ إضافة سطر</button>'+
      '<button class="btn sm" id="eeDel" style="color:#ef4444;">🗑️ حذف</button>';
    anchor.insertBefore(bar, anchor.firstChild);

    document.getElementById('eeEdit').onclick=function(){ openEditor(entry.id); };
    document.getElementById('eeAdd').onclick =function(){ openEditor(entry.id,true); };
    document.getElementById('eeDel').onclick =function(){ delEntry(entry.id); };
    console.log('[EE] ✅ bar injected for entry:', entry.id, '| ref:', entry.ref);
  }catch(err){ console.error('[EE] injectBar error', err); }
}

function accOpts(code){
  var accs = ((typeof db!=='undefined' && db.accounts)||[]).filter(function(a){ return !a.isGroup && !a.group; });
  return accs.map(function(a){
    return '<option value="'+a.code+'"'+(String(a.code)===String(code)?' selected':'')+'>'+a.code+' — '+a.name+'</option>';
  }).join('');
}

function lineRow(ln){
  ln = ln||{};
  var inp='width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;';
  return '<tr class="ee-line">'+
    '<td style="padding:4px;"><select class="ee-code" style="'+inp+'">'+accOpts(ln.code)+'</select></td>'+
    '<td style="padding:4px;"><input type="number" class="ee-debit" value="'+(ln.debit||'')+'" min="0" step="0.01" style="'+inp+'"></td>'+
    '<td style="padding:4px;"><input type="number" class="ee-credit" value="'+(ln.credit||'')+'" min="0" step="0.01" style="'+inp+'"></td>'+
    '<td style="padding:4px;"><input class="ee-memo" value="'+(ln.memo||'')+'" placeholder="بيان" style="'+inp+'"></td>'+
    '<td style="padding:4px;text-align:center;"><button type="button" class="ee-rm" style="color:#ef4444;background:none;border:none;font-weight:bold;cursor:pointer;">✖</button></td>'+
  '</tr>';
}

function openEditor(entryId, focusAdd){
  var entry = jArr().find(function(x){ return x.id===entryId; });
  if(!entry) return toast('القيد غير موجود','err');
  var old=document.getElementById('eeModal'); if(old) old.remove();

  var m=document.createElement('div');
  m.id='eeModal';
  m.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.75);display:flex;align-items:flex-start;justify-content:center;z-index:99999;padding:20px 15px;overflow-y:auto;';
  m.innerHTML=
    '<div style="background:#fff;color:#0f172a;width:100%;max-width:680px;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.35);margin:auto;">'+
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;">'+
        '<h3 style="margin:0;color:#2563eb;">✏️ تعديل القيد اليومي</h3>'+
        '<button id="eeClose" style="font-size:1.2rem;cursor:pointer;background:none;border:none;">✖</button>'+
      '</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">'+
        '<div><label style="font-size:.8rem;font-weight:bold;">التاريخ</label><input type="date" id="eeDate" value="'+(entry.date||'')+'" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>'+
        '<div><label style="font-size:.8rem;font-weight:bold;">المرجع</label><input id="eeRef" value="'+(entry.ref||'')+'" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>'+
      '</div>'+
      '<div style="margin-bottom:14px;"><label style="font-size:.8rem;font-weight:bold;">البيان العام</label><input id="eeMemo" value="'+(entry.memo||entry.desc||'')+'" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></div>'+
      '<table style="width:100%;border-collapse:collapse;font-size:.85rem;"><thead><tr style="background:#f8fafc;">'+
        '<th style="padding:6px;text-align:right;">الحساب</th><th style="padding:6px;text-align:center;">مدين</th><th style="padding:6px;text-align:center;">دائن</th><th style="padding:6px;text-align:right;">البيان</th><th style="padding:6px;width:36px;"></th>'+
      '</tr></thead><tbody id="eeLines">'+(entry.lines||[]).map(lineRow).join('')+'</tbody></table>'+
      '<button type="button" id="eeAddRow" class="btn sm" style="margin-top:10px;">➕ إضافة سطر</button>'+
      '<div id="eeBal" style="margin-top:14px;padding:10px;border-radius:10px;font-weight:bold;text-align:center;"></div>'+
      '<button id="eeSave" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;margin-top:10px;">💾 حفظ القيد</button>'+
    '</div>';
  document.body.appendChild(m);

  document.getElementById('eeClose').onclick=function(){ m.remove(); };

  function calc(){
    var d=0,c=0;
    m.querySelectorAll('.ee-debit').forEach(function(i){ d+=Number(i.value||0); });
    m.querySelectorAll('.ee-credit').forEach(function(i){ c+=Number(i.value||0); });
    var ok=Math.abs(d-c)<0.005;
    var el=document.getElementById('eeBal');
    el.style.background=ok?'#f0fdf4':'#fef2f2';
    el.style.color=ok?'#15803d':'#dc2626';
    el.innerHTML=ok?('✅ متوازن: مدين '+d.toFixed(2)+' = دائن '+c.toFixed(2)):('⚠️ غير متوازن — الفرق: '+(d-c).toFixed(2));
    document.getElementById('eeSave').disabled=!ok;
  }
  m.addEventListener('input',calc);
  m.addEventListener('change',calc);

  document.getElementById('eeLines').addEventListener('click',function(e){
    if(e.target.classList.contains('ee-rm')){
      if(m.querySelectorAll('.ee-line').length<=2){ toast('القيد يحتاج سطرين على الأقل','warn'); return; }
      e.target.closest('tr').remove(); calc();
    }
  });
  document.getElementById('eeAddRow').onclick=function(){
    document.getElementById('eeLines').insertAdjacentHTML('beforeend', lineRow());
    calc();
  };
  calc();
  if(focusAdd) document.getElementById('eeAddRow').click();

  document.getElementById('eeSave').onclick=function(){
    var lines=[];
    m.querySelectorAll('#eeLines .ee-line').forEach(function(r){
      var code=r.querySelector('.ee-code').value;
      var deb=Number(r.querySelector('.ee-debit').value||0);
      var cred=Number(r.querySelector('.ee-credit').value||0);
      var memo=r.querySelector('.ee-memo').value.trim();
      if(code&&(deb>0||cred>0)) lines.push({code:code,debit:deb,credit:cred,memo:memo});
    });
    if(lines.length<2) return toast('القيد يحتاج سطرين على الأقل','err');
    var td=0,tc=0; lines.forEach(function(l){td+=l.debit;tc+=l.credit;});
    if(Math.abs(td-tc)>0.005) return toast('القيد غير متوازن — لا يمكن الحفظ','err');

    entry.date=document.getElementById('eeDate').value||entry.date;
    entry.ref =document.getElementById('eeRef').value.trim()||entry.ref;
    entry.memo=document.getElementById('eeMemo').value.trim();
    entry.desc=entry.memo;
    entry.lines=lines;
    entry.editedAt=new Date().toISOString();

    if(typeof save==='function') save();
    if(typeof renderAll==='function') renderAll();
    m.remove();
    toast('✅ تم حفظ القيد بعد التعديل');
  };
}

function delEntry(id){
  var arr=jArr();
  var idx=arr.findIndex(function(x){ return x.id===id; });
  if(idx===-1) return toast('القيد غير موجود','err');
  var e=arr[idx];
  var linked={ast:'أصل ثابت 🏭',inv:'فاتورة بيع 🧾',pur:'فاتورة شراء 🚚',vch:'إذن مخزني 📦'}[e.src];
  var msg=linked?('⚠️ هذا القيد مُرحّل آلياً من ('+linked+').\nحذفه لن يحذف المستند الأصلي وقد يسبب اختلاف أرصدة.\nمتابعة؟'):('⚠️ حذف هذا القيد نهائياً؟');
  if(!confirm(msg)) return;
  arr.splice(idx,1);
  if(typeof save==='function') save();
  if(typeof renderAll==='function') renderAll();
  toast('🗑️ تم حذف القيد');
  if(typeof go==='function') go('journal');
}

/* 🔁 تشغيل تلقائي + عند تغيير الشاشة */
setInterval(injectBar, 800);
window.addEventListener('hashchange', function(){ setTimeout(injectBar, 400); });
console.log('[EE] v3 loaded — waiting for #doc=jr: hash');

})();
