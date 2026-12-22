/* ============================================================================
 * Korvexa Cloud ERP — Advanced SaaS Features Engine v2.0
 * المحرك الشامل للميزات المتقدمة (نسخة محدثة ومنظمة)
 * ============================================================================
 * @version 2.0.0
 * @requires ES2020+
 * ============================================================================ */
(() => {
  'use strict';

  /* =========================================================================
   * [1] CORE — التهيئة والسجل وإدارة الحالة والأحداث
   * ========================================================================= */
  const Config = Object.freeze({
    APP_NAME: 'Korvexa',
    VERSION: '2.0.0',
    SYNC: {
      PULL_INTERVAL_MS: 15_000,
      TOKEN_REFRESH_MS: 40 * 60 * 1000, // 40 دقيقة
      DEBOUNCE_MS: 300,
      RETRY_ATTEMPTS: 3,
    },
    STORAGE: {
      ORG_ID: 'korvexa_org_id',
      TOKEN: 'korvexa_token',
      REFRESH: 'korvexa_refresh_token',
      DB: 'korvexa_v4',
    },
    SUPPORT_PHONE: '201003372099',
    DEFAULTS: {
      CURRENCY: 'ج.م',
      BASE_UNIT: 'قطعة',
      BASE_PRICE: 500,
      EXTRA_USER_PRICE: 200,
    },
  });

  /** سجل مركزي قابل للتشغيل/الإيقاف */
  const Logger = {
    _enabled: false,
    enable() { this._enabled = true; },
    info(...a)  { this._enabled && console.log(`%c[Korvexa]`, 'color:#2563eb;font-weight:bold', ...a); },
    warn(...a)  { this._enabled && console.warn(`%c[Korvexa]`, 'color:#f59e0b;font-weight:bold', ...a); },
    error(...a) { console.error(`%c[Korvexa]`, 'color:#ef4444;font-weight:bold', ...a); },
    group(label, fn) {
      if (!this._enabled) return fn?.();
      console.group(`%c[Korvexa] ${label}`, 'color:#2563eb;font-weight:bold');
      try { fn?.(); } finally { console.groupEnd(); }
    },
  };

  /** ناقل أحداث مركزي (Pub/Sub) */
  const Bus = (() => {
    const map = new Map();
    return {
      on(evt, fn) {
        if (!map.has(evt)) map.set(evt, new Set());
        map.get(evt).add(fn);
        return () => map.get(evt)?.delete(fn);
      },
      off(evt, fn) { map.get(evt)?.delete(fn); },
      emit(evt, payload) {
        map.get(evt)?.forEach(fn => {
          try { fn(payload); } catch (e) { Logger.error(`Bus.emit(${evt})`, e); }
        });
      },
    };
  })();

  /** إدارة حالة مركزية مع إشعار تلقائي */
  const State = (() => {
    let _state = { ready: false, online: navigator.onLine, pulling: false };
    const listeners = new Set();
    return {
      get: (k) => k ? _state[k] : _state,
      set(patch) {
        _state = { ..._state, ...patch };
        listeners.forEach(fn => { try { fn(_state); } catch (e) { Logger.error(e); } });
        Bus.emit('state:change', _state);
      },
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    };
  })();

  /* =========================================================================
   * [2] UTILS — أدوات مساعدة (debounce, throttle, format, sanitize, ...)
   * ========================================================================= */
  const Utils = {
    $(id) { return document.getElementById(id); },
    qs(sel, root = document) { return root.querySelector(sel); },
    qsa(sel, root = document) { return [...root.querySelectorAll(sel)]; },

    debounce(fn, ms = Config.SYNC.DEBOUNCE_MS) {
      let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
    },
    throttle(fn, ms = 200) {
      let last = 0, t;
      return (...a) => {
        const now = Date.now();
        if (now - last >= ms) { last = now; fn(...a); }
        else { clearTimeout(t); t = setTimeout(() => { last = Date.now(); fn(...a); }, ms - (now - last)); }
      };
    },
    rafThrottle(fn) {
      let rafId = null;
      return (...a) => {
        if (rafId) return;
        rafId = requestAnimationFrame(() => { fn(...a); rafId = null; });
      };
    },

    fmtMoney(n, cur = Config.DEFAULTS.CURRENCY) {
      const v = Number(n || 0);
      return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + cur;
    },
    fmtDate(d) { return d ? new Date(d).toISOString().slice(0, 10) : ''; },
    daysBetween(a, b = new Date()) { return Math.max(0, Math.ceil((new Date(a) - b) / 86_400_000)); },

    sanitize(s) {
      if (s == null) return '';
      return String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    escapeHTML(s) { return Utils.sanitize(s); },

    uid(prefix = 'ID') { return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`; },

    async copy(text) {
      try { await navigator.clipboard.writeText(text); return true; }
      catch { return false; }
    },

    downloadFile(filename, content, mime = 'text/plain') {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };

  /* =========================================================================
   * [3] UI — Toast / Modal / Menu / Notifications
   * ========================================================================= */
  const UI = {
    toast(msg, type = 'info', ms = 3000) {
      if (typeof toast === 'function') return toast(msg, type);
      const el = document.createElement('div');
      const colors = { info: '#2563eb', ok: '#10b981', err: '#ef4444', warn: '#f59e0b' };
      Object.assign(el.style, {
        position: 'fixed', bottom: '20px', insetInlineEnd: '20px',
        background: colors[type] || colors.info, color: '#fff',
        padding: '12px 18px', borderRadius: '10px', zIndex: 99999,
        boxShadow: '0 10px 30px rgba(0,0,0,.2)', fontWeight: '600',
        animation: 'fadeIn .25s ease',
      });
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, ms);
    },

    modal({ id, title, body, footer, width = 560, onClose }) {
      const old = Utils.$(id); if (old) old.remove();
      const overlay = document.createElement('div');
      overlay.id = id;
      Object.assign(overlay.style, {
        position: 'fixed', inset: 0, background: 'rgba(15,23,42,.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, padding: '15px', animation: 'fadeIn .2s ease',
      });
      overlay.innerHTML = `
        <div class="kx-modal" style="background:var(--card,#fff);color:var(--ink,#0f172a);
          width:100%;max-width:${width}px;border-radius:18px;padding:24px;
          box-shadow:0 20px 50px rgba(0,0,0,.35);border:1px solid var(--line,#e2e8f0);">
          <div style="display:flex;justify-content:space-between;align-items:center;
            border-bottom:1px solid var(--line,#e2e8f0);padding-bottom:12px;margin-bottom:16px;">
            <h3 style="margin:0;font-size:1.1rem;color:#2563eb;">${title}</h3>
            <button data-close style="font-size:1.2rem;cursor:pointer;background:none;border:none;color:#64748b;">✖</button>
          </div>
          <div class="kx-body">${body}</div>
          ${footer ? `<div class="kx-footer" style="margin-top:16px;">${footer}</div>` : ''}
        </div>`;
      overlay.querySelector('[data-close]').onclick = () => { overlay.remove(); onClose?.(); };
      overlay.addEventListener('click', e => { if (e.target === overlay) { overlay.remove(); onClose?.(); } });
      document.body.appendChild(overlay);
      return overlay;
    },

    confirm(msg) { return window.confirm(msg); },
    prompt(msg, def = '') { return window.prompt(msg, def); },
  };

  /* =========================================================================
   * [4] NETWORK — API / Sync / WebSocket / Offline Queue
   * ========================================================================= */
  const Network = {
    _ws: null,
    _queue: [], // طابور العمليات أثناء انقطاع الاتصال

    headers() {
      return typeof syncHeaders === 'function' ? syncHeaders() : {
        apikey: db?.sync?.key,
        Authorization: `Bearer ${localStorage.getItem(Config.STORAGE.TOKEN)}`,
        'Content-Type': 'application/json',
      };
    },
    baseUrl() { return typeof db !== 'undefined' ? db.sync?.url : null; },
    orgId() { return localStorage.getItem(Config.STORAGE.ORG_ID); },

    async request(path, opts = {}) {
      const base = this.baseUrl();
      if (!base) throw new Error('No sync URL');
      const url = base + path;
      for (let i = 0; i < Config.SYNC.RETRY_ATTEMPTS; i++) {
        try {
          const res = await fetch(url, { headers: this.headers(), ...opts });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return opts.method === 'PATCH' || opts.method === 'POST' ? res : res.json();
        } catch (e) {
          Logger.warn(`request(${path}) attempt ${i + 1} failed:`, e.message);
          if (i === Config.SYNC.RETRY_ATTEMPTS - 1) throw e;
          await new Promise(r => setTimeout(r, 1000 * (i + 1)));
        }
      }
    },

    /** مزامنة رمز الدعم مع الخادم */
    async syncSupportCodes() {
      const orgId = this.orgId();
      if (!orgId || !this.baseUrl()) return;
      const accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
      const pin = Auth.getSupportPin();
      try {
        await this.request(`/rest/v1/organizations?id=eq.${orgId}`, {
          method: 'PATCH',
          body: JSON.stringify({ account_code: accCode, support_pin: pin }),
        });
        Logger.info('Support codes synced');
      } catch (e) { Logger.warn('syncSupportCodes failed', e); }
    },

    /** تحديث التوكن تلقائياً */
    async refreshToken() {
      const rt = localStorage.getItem(Config.STORAGE.REFRESH);
      if (!rt || !this.baseUrl()) return;
      try {
        const res = await fetch(`${this.baseUrl()}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: { apikey: db?.sync?.key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: rt }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.access_token) localStorage.setItem(Config.STORAGE.TOKEN, data.access_token);
          if (data.refresh_token) localStorage.setItem(Config.STORAGE.REFRESH, data.refresh_token);
          Logger.info('Token refreshed');
        }
      } catch (e) { Logger.warn('refreshToken failed', e); }
    },

    /** جلب البيانات من السحابة بصمت */
    async pullSilently(forceNotify = false) {
      const orgId = this.orgId();
      if (!orgId || State.get('pulling') || !this.baseUrl()) return;
      State.set({ pulling: true });
      try {
        const rows = await this.request(
          `/rest/v1/korvexa_documents?id=eq.${orgId}&select=data,updated_at`
        );
        const row = rows?.[0];
        if (row?.data && Object.keys(row.data).length > 0) {
          const remoteTime = row.updated_at;
          if (remoteTime !== (db.sync?.lastRemoteSeen || '')) {
            const remoteData = {
              ...row.data,
              sync: { ...db.sync, lastRemoteSeen: remoteTime, lastPush: remoteTime },
            };
            localStorage.setItem(Config.STORAGE.DB, JSON.stringify(remoteData));
            if (typeof load === 'function') load();
            if (typeof renderAll === 'function') renderAll();
            if (forceNotify) UI.toast('☁️ تم جلب أحدث البيانات من السحابة ✅', 'ok');
            Bus.emit('sync:pulled', { time: remoteTime });
          } else if (forceNotify) {
            UI.toast('✅ بياناتك محدّثة', 'ok');
          }
        }
      } catch (e) {
        Logger.warn('pullSilently failed', e);
      } finally {
        State.set({ pulling: false });
      }
    },

    /** WebSocket للتحديثات اللحظية (اختياري) */
    connectRealtime() {
      if (!this.baseUrl() || this._ws) return;
      try {
        const wsUrl = this.baseUrl().replace(/^http/, 'ws') + '/realtime/v1/websocket';
        this._ws = new WebSocket(wsUrl);
        this._ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            Bus.emit('realtime:' + (msg.event || 'data'), msg.payload);
          } catch {}
        };
        this._ws.onclose = () => {
          this._ws = null;
          setTimeout(() => this.connectRealtime(), 5000);
        };
      } catch (e) { Logger.warn('WebSocket unavailable', e); }
    },
  };

  /* =========================================================================
   * [5] AUTH — الجلسة / رمز الدعم / قائمة المستخدم
   * ========================================================================= */
  const Auth = {
    /** رمز دعم فني متغير كل ساعة (6 أرقام) */
    getSupportPin() {
      const orgId = localStorage.getItem(Config.STORAGE.ORG_ID) || 'LOCAL';
      const hourSlot = Math.floor(Date.now() / 3_600_000);
      const str = `${orgId}-${hourSlot}`;
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
      }
      return String(Math.abs(hash) % 900_000 + 100_000);
    },

    /** بناء عناصر قائمة المستخدم */
    buildUserMenuItems() {
      const out = [{ sec: 'حسابي الشخصي' }];
      out.push({ ic: '✏️', t: 'تغيير اسم المستخدم', p: true, fn: () => this.changeUsername() });
      out.push({ ic: '🔑', t: 'تغيير كلمة المرور', p: true, fn: () => this.changePassword() });

      const isAdmin = typeof session !== 'undefined' && session?.role === 'admin';
      if (isAdmin) {
        const orgId = localStorage.getItem(Config.STORAGE.ORG_ID) || 'LOCAL00';
        const accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
        const pin = this.getSupportPin();

        out.push({ sec: 'الاشتراك والدعم الفني' });
        out.push({ ic: '💎', t: 'تفاصيل الاشتراك والتجديد', p: true, fn: () => Subscription.openModal() });
        out.push({
          ic: '🆔', t: `كود الحساب: ${accCode}`, p: true,
          fn: async () => {
            await Utils.copy(accCode);
            UI.toast(`تم نسخ كود الحساب: ${accCode} ✅`, 'ok');
          },
        });
        out.push({
          ic: '🔐', t: `رمز الدعم المتغير: ${pin}`, p: true,
          fn: async () => {
            await Network.syncSupportCodes();
            await Utils.copy(pin);
            UI.toast(`تم نسخ رمز الدعم المؤقت (${pin}) ✅`, 'ok');
          },
        });
        out.push({
          ic: '📞', t: `الدعم الفني: 01003372099`, p: true,
          fn: () => window.open(`https://wa.me${Config.SUPPORT_PHONE}`, '_blank'),
        });
      }
      out.push({ exit: true, ic: '🚪', t: 'تسجيل الخروج', p: true, fn: () => Utils.$('btnLogout')?.click() });
      return out;
    },

    async changeUsername() {
      if (typeof session === 'undefined' || !session) return;
      const newUn = UI.prompt('أدخل اسم المستخدم الجديد:', session.username)?.trim();
      if (!newUn) return;
      if (db.users.some(u => u.id !== session.id && u.username?.toLowerCase() === newUn.toLowerCase())) {
        return UI.toast('اسم المستخدم مستخدم بالفعل', 'err');
      }
      const u = db.users.find(x => x.id === session.id);
      if (u) {
        u.username = newUn;
        Object.assign(session, u);
        if (typeof save === 'function') save();
        UI.toast('تم تغيير اسم المستخدم بنجاح ✅', 'ok');
        Bus.emit('user:updated', session);
      }
    },

    async changePassword() {
      if (typeof session === 'undefined' || !session) return;
      const p1 = UI.prompt('أدخل كلمة المرور الجديدة (4 أحرف على الأقل):');
      if (!p1 || p1.length < 4) return UI.toast('كلمة المرور قصيرة جداً', 'err');
      const p2 = UI.prompt('أعد إدخال كلمة المرور للتأكيد:');
      if (p1 !== p2) return UI.toast('كلمتا المرور غير متطابقتين', 'err');
      const u = db.users.find(x => x.id === session.id);
      if (u) {
        if (typeof upgradePw === 'function') await upgradePw(u, p1);
        Object.assign(session, u);
        UI.toast('تم تحديث كلمة المرور بنجاح ✅', 'ok');
      }
    },
  };

  /* =========================================================================
   * [6] FEATURES — الاشتراكات / المخزون / المنتجات / الفواتير / الأصول
   * ========================================================================= */

  /** 6.1 — نافذة الاشتراك والتجديد */
  const Subscription = {
    async openModal() {
      const orgId = Network.orgId();
      if (!orgId || !Network.baseUrl()) return UI.toast('هذا الحساب يعمل محلياً فقط', 'err');
      UI.toast('⏳ جاري جلب تفاصيل الاشتراك...', 'info', 1500);

      let org = {
        plan: 'trial', max_users: 2,
        base_price: Config.DEFAULTS.BASE_PRICE,
        extra_user_price: Config.DEFAULTS.EXTRA_USER_PRICE,
        expires_at: null,
      };
      try {
        const rows = await Network.request(`/rest/v1/organizations?id=eq.${orgId}&select=*`);
        if (rows?.[0]) org = rows[0];
      } catch {}

      const diffDays = org.expires_at ? Utils.daysBetween(org.expires_at) : 0;
      const accCode = 'KX-' + orgId.slice(0, 6).toUpperCase();
      const baseP = Number(org.base_price || Config.DEFAULTS.BASE_PRICE);
      const extraP = Number(org.extra_user_price || Config.DEFAULTS.EXTRA_USER_PRICE);
      const curUsers = Number(org.max_users || 1);

      const body = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;
          background:rgba(37,99,235,.06);padding:14px;border-radius:12px;margin-bottom:18px;font-size:.88rem;">
          <div>كود الحساب: <b>${accCode}</b></div>
          <div>نوع الباقة: <b style="color:#2563eb;">${org.plan === 'pro' ? 'مدفوعة (Pro)' : 'تجريبية (Trial)'}</b></div>
          <div>المستخدمون الحاليون: <b>${curUsers} مستخدم</b></div>
          <div>المدة المتبقية: <b style="color:${diffDays <= 5 ? '#ef4444' : '#10b981'};">${diffDays} يوم</b></div>
        </div>

        <h4 style="margin:0 0 10px;font-size:.95rem;">🔄 تجديد أو ترقية الباقة:</h4>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">مدة التجديد</label>
            <select id="renewMonths" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="1">شهر واحد (30 يوم)</option>
              <option value="3">3 أشهر</option>
              <option value="6">6 أشهر</option>
              <option value="12">سنة كاملة</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">عدد المستخدمين</label>
            <input type="number" id="renewUsers" value="${curUsers}" min="1"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
        </div>

        <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:10px;text-align:center;margin-bottom:16px;">
          <div style="font-size:.82rem;color:#166534;">إجمالي قيمة الاشتراك المطلوبة:</div>
          <div id="renewTotalCost" style="font-size:1.5rem;font-weight:800;color:#15803d;">0 ج.م</div>
          <div id="renewFormula" style="font-size:.75rem;color:#475569;margin-top:2px;"></div>
        </div>`;

      const footer = `
        <button id="btnSendWA" style="width:100%;padding:12px;
          background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;
          border:none;border-radius:10px;font-weight:bold;font-size:.95rem;cursor:pointer;">
          📲 إرسال طلب التجديد عبر واتساب
        </button>`;

      const modal = UI.modal({
        id: 'subModalOverlay',
        title: '💎 تفاصيل الاشتراك والتجديد',
        body, footer, width: 460,
      });

      const calc = () => {
        const months = Number(Utils.$('renewMonths').value || 1);
        const users = Math.max(1, Number(Utils.$('renewUsers').value || 1));
        const monthly = baseP + ((users - 1) * extraP);
        const total = monthly * months;
        Utils.$('renewTotalCost').textContent = `${total} ج.م`;
        Utils.$('renewFormula').textContent =
          `(${baseP} مدير + ${users - 1} إضافي × ${extraP}) × ${months} شهر`;
      };
      Utils.$('renewMonths').onchange = calc;
      Utils.$('renewUsers').oninput = calc;
      calc();

      Utils.$('btnSendWA').onclick = () => {
        const months = Utils.$('renewMonths').value;
        const users = Utils.$('renewUsers').value;
        const total = Utils.$('renewTotalCost').textContent;
        const msg = `مرحباً دعم Korvexa، أرغب في تجديد اشتراك متجري:\n` +
          `- المتجر: ${org.name || ''}\n- كود الحساب: ${accCode}\n` +
          `- المدة: ${months} شهر\n- عدد المستخدمين: ${users}\n- الإجمالي: ${total}`;
        window.open(`https://wa.me${Config.SUPPORT_PHONE}?text=${encodeURIComponent(msg)}`, '_blank');
      };
    },
  };

  /** 6.2 — تقييم المخزون المزدوج */
  const Inventory = {
    renderValuationBanner: Utils.rafThrottle(() => {
      const prodPage = Utils.$('page-products');
      if (!prodPage?.classList.contains('active') || typeof db === 'undefined') return;

      let banner = Utils.$('invDualValuationBar');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'invDualValuationBar';
        banner.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:6px;';
        const toolbar = prodPage.querySelector('.toolbar');
        if (toolbar) prodPage.insertBefore(banner, toolbar);
      }

      let totalCostVal = 0, totalRetailVal = 0, totalUnits = 0;
      (db.products || []).forEach(p => {
        const qty = typeof totalStock === 'function' ? totalStock(p.id) : Number(p.stock || 0);
        if (qty > 0) {
          totalUnits += qty;
          totalCostVal += qty * Number(p.cost || 0);
          totalRetailVal += qty * Number(p.price || 0);
        }
      });
      const expectedProfit = totalRetailVal - totalCostVal;
      const cur = db.settings?.currency || Config.DEFAULTS.CURRENCY;
      const marginPct = totalRetailVal > 0 ? ((expectedProfit / totalRetailVal) * 100).toFixed(1) : 0;

      banner.innerHTML = `
        <div class="card accent" style="padding:12px 16px;">
          <div class="lbl">📦 قيمة المخزون بسعر التكلفة</div>
          <div class="val" style="font-size:1.35rem;">${Utils.fmtMoney(totalCostVal, cur)}</div>
          <div class="hint">إجمالي القطع المتاحة: <b>${totalUnits}</b></div>
        </div>
        <div class="card ok" style="padding:12px 16px;">
          <div class="lbl">🏷️ قيمة المخزون بسعر البيع المتوقع</div>
          <div class="val" style="font-size:1.35rem;color:#10b981;">${Utils.fmtMoney(totalRetailVal, cur)}</div>
          <div class="hint">الإيراد المتوقع عند بيع كامل المخزون</div>
        </div>
        <div class="card" style="padding:12px 16px;border-inline-start:4px solid #8b5cf6;">
          <div class="lbl">💹 صافي الربح المتوقع للمخزون</div>
          <div class="val" style="font-size:1.35rem;color:#7c3aed;">${Utils.fmtMoney(expectedProfit, cur)}</div>
          <div class="hint">هامش الربح المتوقع: <b>${marginPct}%</b></div>
        </div>`;
    }),
  };

  /** 6.3 — الوحدات المتعددة والوسوم */
  const ProductUnits = {
    open(prodId) {
      const p = (db.products || []).find(x => x.id === prodId);
      if (!p) return UI.toast('المنتج غير موجود', 'err');
      p.units ||= []; p.tags ||= [];

      const body = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">الوحدة الأساسية *</label>
            <input id="puBaseUnit" value="${Utils.escapeHTML(p.baseUnit || 'قطعة')}"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الوحدة</label>
            <select id="puUnitCat" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              ${['count:عددي', 'weight:وزن', 'volume:حجم', 'length:أطوال']
                .map(o => { const [v, l] = o.split(':');
                  return `<option value="${v}" ${p.unitCategory === v ? 'selected' : ''}>${l}</option>`;
                }).join('')}
            </select>
          </div>
        </div>
        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">
            وسوم البحث السريع — افصل بفاصلة
          </label>
          <input id="puTags" value="${Utils.escapeHTML((p.tags || []).join(', '))}"
            style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:12px;margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <b style="font-size:.9rem;">📦 الوحدات الإضافية</b>
            <button type="button" id="btnAddUnit" class="btn sm">+ إضافة وحدة</button>
          </div>
          <div id="puUnitsRows" style="display:flex;flex-direction:column;gap:8px;"></div>
        </div>`;

      const footer = `
        <button id="btnSaveUnits" style="width:100%;padding:12px;background:#2563eb;color:#fff;
          border:none;border-radius:10px;font-weight:bold;cursor:pointer;">💾 حفظ الوحدات والوسوم</button>`;

      UI.modal({ id: 'prodUnitsModal', title: `⚖️ الوحدات والوسوم: ${p.name}`, body, footer, width: 620 });

      const addRow = (u = { name: '', factor: 12, price: '', barcode: '' }) => {
        const wrap = Utils.$('puUnitsRows');
        const row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:1.2fr .8fr 1fr 1fr auto;gap:6px;align-items:center;';
        row.innerHTML = `
          <input class="u-name" value="${Utils.escapeHTML(u.name)}" placeholder="اسم الوحدة"
            style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;">
          <input type="number" class="u-factor" value="${u.factor}" min="0.001" step="any"
            style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;">
          <input type="number" class="u-price" value="${u.price}" min="0" step="0.5"
            style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;">
          <input class="u-bar" value="${Utils.escapeHTML(u.barcode || '')}" placeholder="باركود"
            style="padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:.82rem;">
          <button type="button" class="rm-row" style="color:#ef4444;font-weight:bold;padding:4px 8px;">✖</button>`;
        row.querySelector('.rm-row').onclick = () => row.remove();
        wrap.appendChild(row);
      };

      Utils.$('btnAddUnit').onclick = () => addRow();
      (p.units.length ? p.units : [{}]).forEach(addRow);

      Utils.$('btnSaveUnits').onclick = () => {
        p.baseUnit = Utils.$('puBaseUnit').value.trim() || 'قطعة';
        p.unitCategory = Utils.$('puUnitCat').value;
        p.tags = Utils.$('puTags').value.split(',').map(t => t.trim()).filter(Boolean);
        p.units = [...Utils.$('puUnitsRows').children].map(r => {
          const name = r.querySelector('.u-name').value.trim();
          const factor = Number(r.querySelector('.u-factor').value || 0);
          const price = Number(r.querySelector('.u-price').value || 0);
          const barcode = r.querySelector('.u-bar').value.trim();
          return (name && factor > 0) ? { name, factor, price: price || (factor * Number(p.price || 0)), barcode } : null;
        }).filter(Boolean);
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
        Utils.$('prodUnitsModal').remove();
        UI.toast('✅ تم حفظ الوحدات والوسوم بنجاح!', 'ok');
      };
    },
  };

  /** 6.4 — ربحية الفاتورة */
  const InvoiceProfit = {
    show(invId) {
      const inv = (db.invoices || []).find(x => x.id === invId || String(x.no) === String(invId));
      if (!inv) return UI.toast('لم يتم العثور على الفاتورة', 'err');
      const cur = db.settings?.currency || Config.DEFAULTS.CURRENCY;
      const totalRevenue = Number(inv.subtotal || inv.total || 0) - Number(inv.discount || 0);
      let totalCogs = 0;

      const linesHtml = (inv.items || []).map(it => {
        const prod = (db.products || []).find(p => p.id === (it.productId || it.id));
        const unitCost = Number(it.cost ?? prod?.cost ?? 0);
        const unitPrice = Number(it.price || 0);
        const qty = Number(it.qty || 0);
        const lineRev = unitPrice * qty;
        const lineCost = unitCost * qty;
        const lineProfit = lineRev - lineCost;
        totalCogs += lineCost;
        return `
          <tr>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;"><b>${Utils.escapeHTML(it.name || prod?.name || 'صنف')}</b></td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">${qty}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">${lineRev.toFixed(2)}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#64748b;">${lineCost.toFixed(2)}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:left;font-weight:bold;color:${lineProfit >= 0 ? '#10b981' : '#ef4444'};">${lineProfit.toFixed(2)}</td>
          </tr>`;
      }).join('');

      const netProfit = totalRevenue - totalCogs;
      const margin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0;

      const body = `
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;text-align:center;">
          <div style="background:#eff6ff;padding:10px;border-radius:10px;">
            <div style="font-size:.72rem;color:#1e40af;">صافي البيع</div>
            <b style="font-size:1rem;color:#1d4ed8;">${totalRevenue.toFixed(2)}</b>
          </div>
          <div style="background:#f8fafc;padding:10px;border-radius:10px;border:1px solid #e2e8f0;">
            <div style="font-size:.72rem;color:#475569;">التكلفة</div>
            <b style="font-size:1rem;color:#334155;">${totalCogs.toFixed(2)}</b>
          </div>
          <div style="background:${netProfit >= 0 ? '#f0fdf4' : '#fef2f2'};padding:10px;border-radius:10px;">
            <div style="font-size:.72rem;">صافي الربح</div>
            <b style="font-size:1rem;color:${netProfit >= 0 ? '#15803d' : '#dc2626'};">${netProfit.toFixed(2)} ${cur}</b>
          </div>
          <div style="background:#faf5ff;padding:10px;border-radius:10px;">
            <div style="font-size:.72rem;color:#6b21a8;">الهامش</div>
            <b style="font-size:1rem;color:#7e22ce;">${margin}%</b>
          </div>
        </div>
        <div style="max-height:260px;overflow-y:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:.85rem;">
            <thead><tr style="background:#f8fafc;">
              <th style="padding:8px;text-align:right;">الصنف</th>
              <th style="padding:8px;text-align:center;">الكمية</th>
              <th style="padding:8px;text-align:center;">البيع</th>
              <th style="padding:8px;text-align:center;">التكلفة</th>
              <th style="padding:8px;text-align:left;">الربح</th>
            </tr></thead>
            <tbody>${linesHtml}</tbody>
          </table>
        </div>`;

      UI.modal({
        id: 'invProfitModal',
        title: `💹 تحليل ربحية الفاتورة #${inv.no || inv.id}`,
        body, width: 600,
      });
    },
  };

  /** 6.5 — كاشف الارتباطات */
  const EntityHistory = {
    inspect(entityType, entityId, entityName) {
      const links = [];
      const match = (arr, fn) => (arr || []).forEach(fn);

      if (entityType === 'product') {
        match(db.invoices, inv => {
          if ((inv.items || []).some(i => i.productId === entityId || i.id === entityId))
            links.push({ page: 'invoices', label: `🧾 فاتورة بيع #${inv.no || inv.id}`, date: inv.date, amount: inv.total });
        });
        match(db.purchases, p => {
          if ((p.items || []).some(i => i.productId === entityId || i.id === entityId))
            links.push({ page: 'purchases', label: `🚚 فاتورة شراء #${p.no || p.id}`, date: p.date, amount: p.total });
        });
        match(db.vouchers || db.stockVouchers, v => {
          if ((v.items || []).some(i => i.productId === entityId || i.id === entityId))
            links.push({ page: 'vouchers', label: `📦 إذن مخزني #${v.no || v.id}`, date: v.date });
        });
      } else if (entityType === 'customer') {
        match(db.invoices, inv => {
          if (inv.customerId === entityId)
            links.push({ page: 'invoices', label: `🧾 فاتورة بيع #${inv.no || inv.id}`, date: inv.date, amount: inv.total });
        });
        match(db.collections, c => {
          if (c.customerId === entityId)
            links.push({ page: 'ar', label: `🧮 سند تحصيل #${c.id}`, date: c.date, amount: c.amount });
        });
      }

      const listHtml = links.length
        ? links.map(l => `
            <div style="display:flex;justify-content:space-between;align-items:center;
              padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">
              <div>
                <b>${l.label}</b>
                <div style="font-size:.75rem;color:#64748b;">
                  التاريخ: ${(l.date || '').slice(0, 10)}${l.amount ? ' | القيمة: ' + l.amount : ''}
                </div>
              </div>
              <button data-page="${l.page}" class="btn sm">👁️ انتقال</button>
            </div>`).join('')
        : `<div style="text-align:center;padding:20px;color:#10b981;font-weight:bold;">
             ✅ لا توجد حركات سابقة مرتبطة بـ (${Utils.escapeHTML(entityName)})
           </div>`;

      const body = `
        ${links.length ? `<div style="background:#fef3c7;color:#92400e;padding:10px;border-radius:8px;
          font-size:.82rem;margin-bottom:12px;">⚠️ يوجد <b>${links.length}</b> حركة سابقة.</div>` : ''}
        <div style="max-height:300px;overflow-y:auto;">${listHtml}</div>`;

      const modal = UI.modal({
        id: 'entityLinksModal',
        title: `🔗 الحركات المرتبطة: ${Utils.escapeHTML(entityName)}`,
        body, width: 560,
      });
      modal.querySelectorAll('[data-page]').forEach(btn => {
        btn.onclick = () => {
          modal.remove();
          if (typeof go === 'function') go(btn.dataset.page);
        };
      });
    },
  };

  /** 6.6 — الأصول الثابتة (IAS 16) */
  const Assets = {
    openAddModal() {
      const allAccs = (db.accounts || []).filter(a => !a.isGroup && !a.group);
      const assetAccs = allAccs.filter(a => String(a.code).startsWith('1') && !String(a.code).startsWith('129'));
      const expAccs = allAccs.filter(a => String(a.code).startsWith('5') || String(a.code).startsWith('4'));
      const locations = [
        ...(db.branches || []).map(b => b.name),
        ...(db.warehouses || []).map(w => w.name),
      ];
      const treasList = db.treasuries || [];

      const optList = (arr, fallback = allAccs) =>
        (arr.length ? arr : fallback).map(a => `<option value="${a.code}">${a.code} — ${Utils.escapeHTML(a.name)}</option>`).join('');

      const body = `
        <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">اسم الأصل *</label>
            <input id="iasName" placeholder="ماكينة تغليف / جهاز كمبيوتر"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">تصنيف الأصل *</label>
            <select id="iasCategory" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option>آلات ومعدات إنتاج</option><option>سيارات ووسائل نقل</option>
              <option>أجهزة كمبيوتر وبرمجيات</option><option>أثاث وتجهيزات</option>
              <option>مباني وإنشاءات</option><option>عدد وأدوات</option>
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:.78rem;font-weight:bold;margin-bottom:4px;">الرقم التسلسلي</label>
            <input id="iasSerial" placeholder="SN-9845120"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:.78rem;font-weight:bold;margin-bottom:4px;">الموقع *</label>
            <input id="iasLocation" list="iasLocList" value="${Utils.escapeHTML(locations[0] || 'المقر الرئيسي')}"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
            <datalist id="iasLocList">${locations.map(l => `<option value="${Utils.escapeHTML(l)}">`).join('')}</datalist>
          </div>
          <div>
            <label style="display:block;font-size:.78rem;font-weight:bold;margin-bottom:4px;">تاريخ التشغيل *</label>
            <input type="date" id="iasDate" value="${Utils.fmtDate(new Date())}"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">حساب الأصل *</label>
            <select id="iasAssetAcc" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              ${optList(assetAccs)}
            </select>
          </div>
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">حساب الإهلاك *</label>
            <select id="iasExpAcc" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              ${optList(expAccs)}
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:.8fr 1.1fr 1.1fr .9fr;gap:10px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">الكمية *</label>
            <input type="number" id="iasQty" min="1" value="1"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">تكلفة الوحدة *</label>
            <input type="number" id="iasUnitCost" min="1" step="100" placeholder="50000"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">إجمالي الخردة</label>
            <input type="number" id="iasSalvage" min="0" value="0"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
          <div>
            <label style="display:block;font-size:.76rem;font-weight:bold;margin-bottom:4px;">العمر (سنوات)</label>
            <input type="number" id="iasYears" min="1" value="5"
              style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
          </div>
        </div>
        <div style="background:#eff6ff;border:1px solid #bfdbfe;padding:8px 12px;border-radius:8px;
          font-size:.85rem;color:#1e40af;margin-bottom:12px;display:flex;justify-content:space-between;">
          <span>إجمالي التكلفة الرأسمالية:</span>
          <b id="iasTotalCostDisplay">0.00 ج.م</b>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">طريقة الإهلاك</label>
            <select id="iasMethod" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="straight">القسط الثابت</option>
              <option value="declining">القسط المتناقص المضاعف</option>
              <option value="syd">مجموع أرقام السنوات</option>
              <option value="units">وحدات الإنتاج</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:.8rem;font-weight:bold;margin-bottom:4px;">جهة الدفع</label>
            <select id="iasPaySource" style="width:100%;padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
              <option value="opening">رصيد افتتاحي / رأس المال (3100)</option>
              ${treasList.map(t => `<option value="treas_${t.id}">نقداً/تحويل من: ${Utils.escapeHTML(t.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;
          background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;">
          <input type="checkbox" id="iasIsCostCenter" style="width:18px;height:18px;accent-color:#2563eb;">
          🎯 اعتبار هذا الأصل مركز تكلفة مستقل
        </label>`;

      const footer = `
        <button id="btnSaveAsset" style="width:100%;padding:12px;background:#2563eb;color:#fff;
          border:none;border-radius:10px;font-weight:bold;cursor:pointer;">💾 حفظ الأصل وترحيل القيد</button>`;

      UI.modal({ id: 'iasAssetModal', title: '🏭 إضافة أصل ثابت (IAS 16)', body, footer, width: 640 });

      const calc = () => {
        const q = Math.max(1, Number(Utils.$('iasQty').value || 1));
        const uc = Math.max(0, Number(Utils.$('iasUnitCost').value || 0));
        Utils.$('iasTotalCostDisplay').textContent = Utils.fmtMoney(q * uc);
      };
      Utils.$('iasQty').oninput = calc;
      Utils.$('iasUnitCost').oninput = calc;

      Utils.$('btnSaveAsset').onclick = () => this.save();
    },

    save() {
      const name = Utils.$('iasName').value.trim();
      const category = Utils.$('iasCategory').value;
      const serial = Utils.$('iasSerial').value.trim();
      const location = Utils.$('iasLocation').value.trim() || 'المقر الرئيسي';
      const date = Utils.$('iasDate').value;
      const assetAcc = Utils.$('iasAssetAcc').value;
      const expAcc = Utils.$('iasExpAcc').value;
      const qty = Math.max(1, Number(Utils.$('iasQty').value || 1));
      const unitCost = Number(Utils.$('iasUnitCost').value || 0);
      const totalCost = qty * unitCost;
      const salvage = Number(Utils.$('iasSalvage').value || 0);
      const years = Math.max(1, Number(Utils.$('iasYears').value || 5));
      const method = Utils.$('iasMethod').value;
      const paySrc = Utils.$('iasPaySource').value;
      const isCostCenter = Utils.$('iasIsCostCenter').checked;

      if (!name || totalCost <= 0) return UI.toast('⚠️ أدخل اسم الأصل وتكلفة الوحدة', 'err');

      db.assets ||= [];
      const assetCode = 'FA-' + String(db.assets.length + 1).padStart(3, '0');
      const assetId = Utils.uid('AST');
      const costCenterId = isCostCenter ? `CC-${assetCode}` : null;

      if (isCostCenter) {
        db.costCenters ||= [];
        db.costCenters.push({ id: costCenterId, code: costCenterId, name, assetId, active: true });
      }

      const newAsset = {
        id: assetId, code: assetCode,
        name: qty > 1 ? `${name} (${qty} وحدة)` : name,
        category, serialNumber: serial, location, quantity: qty, unitCost,
        date, cost: totalCost, salvageValue: salvage,
        lifeYears: years, lifeMonths: years * 12,
        depMethod: method, assetAccount: assetAcc,
        depExpAccount: expAcc, accumDepAccount: '1290',
        accumDep: 0, isCostCenter, costCenterId, status: 'active',
      };
      db.assets.push(newAsset);

      let creditCode = '3100';
      if (paySrc.startsWith('treas_')) {
        const tr = (db.treasuries || []).find(x => x.id === paySrc.replace('treas_', ''));
        if (tr) { tr.balance = Number(tr.balance || 0) - totalCost; creditCode = tr.accCode || '1110'; }
      }

      const jrArr = db.journal || db.entries || [];
      jrArr.push({
        id: Utils.uid('JR'), date, ref: assetCode, src: 'ast', costCenter: costCenterId,
        memo: `إثبات شراء أصل: ${newAsset.name} | الموقع: ${location}${serial ? ` | SN: ${serial}` : ''}`,
        lines: [
          { code: assetAcc, debit: totalCost, credit: 0 },
          { code: creditCode, debit: 0, credit: totalCost },
        ],
      });

      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      Utils.$('iasAssetModal').remove();
      UI.toast('✅ تم حفظ الأصل وترحيل القيد المحاسبي!', 'ok');
      Bus.emit('asset:created', newAsset);
    },

    openDepreciationModal() {
      const active = (db.assets || []).filter(a =>
        (Number(a.cost) - Number(a.accumDep || 0) - Number(a.salvageValue || 0)) > 0
      );
      if (!active.length) return UI.toast('لا توجد أصول نشطة قابلة للإهلاك', 'warn');

      const rowsHtml = active.map(a => {
        const bookVal = Number(a.cost) - Number(a.accumDep || 0);
        const base = Number(a.cost) - Number(a.salvageValue || 0);
        const years = Number(a.lifeYears || (a.lifeMonths ? a.lifeMonths / 12 : 5));
        const method = a.depMethod || 'straight';
        let suggested = method === 'declining'
          ? bookVal * ((2 / years) / 12)
          : (base / (years * 12));
        const maxAllowed = Math.max(0, bookVal - Number(a.salvageValue || 0));
        suggested = Math.min(maxAllowed, Math.round(suggested * 100) / 100);
        return `
          <tr>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
              <b>${Utils.escapeHTML(a.name)}</b>
              <br><span style="font-size:.75rem;color:#64748b;">دفتري: ${bookVal.toFixed(2)}</span>
            </td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
              <input type="number" class="dep-amt-inp" data-id="${a.id}"
                value="${suggested}" min="0" max="${maxAllowed}" step="0.01"
                style="width:120px;padding:6px;border:1px solid #2563eb;border-radius:6px;font-weight:bold;">
            </td>
          </tr>`;
      }).join('');

      const body = `
        <div style="margin-bottom:12px;">
          <label style="font-size:.82rem;font-weight:bold;">التاريخ:</label>
          <input type="date" id="iasDepDate" value="${Utils.fmtDate(new Date())}"
            style="padding:7px;border-radius:8px;border:1px solid #cbd5e1;margin-inline-start:8px;">
        </div>
        <div style="max-height:280px;overflow-y:auto;margin-bottom:16px;">
          <table style="width:100%;border-collapse:collapse;font-size:.88rem;">
            <thead><tr style="background:#f8fafc;">
              <th style="padding:8px;text-align:right;">الأصل</th>
              <th style="padding:8px;text-align:center;">قسط الإهلاك</th>
            </tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;

      const footer = `
        <button id="btnPostDep" style="width:100%;padding:12px;background:#2563eb;color:#fff;
          border:none;border-radius:10px;font-weight:bold;cursor:pointer;">✅ اعتماد وترحيل القيد</button>`;

      UI.modal({ id: 'iasDepModal', title: '📉 احتساب الإهلاك الدوري', body, footer, width: 580 });
      Utils.$('btnPostDep').onclick = () => this.postDepreciation();
    },

    postDepreciation() {
      const depDate = Utils.$('iasDepDate').value;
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
        jrArr.push({
          id: Utils.uid('JR-DEP'), date: depDate,
          ref: 'DEP-' + (asset.code || ''), src: 'ast',
          memo: `قسط إهلاك دوري — ${asset.name}`,
          lines: [
            { code: asset.depExpAccount || '5310', debit: amt, credit: 0 },
            { code: asset.accumDepAccount || '1290', debit: 0, credit: amt },
          ],
        });
      });

      if (totalPosted <= 0) return UI.toast('⚠️ أدخل قيمة إهلاك أكبر من صفر', 'warn');
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      Utils.$('iasDepModal').remove();
      UI.toast(`✅ تم ترحيل الإهلاك بإجمالي ${totalPosted.toFixed(2)} ج.م`, 'ok');
      Bus.emit('depreciation:posted', { total: totalPosted, date: depDate });
    },
  };

  /** 6.7 — تعديل/حذف القيود والأذون */
  const JournalOps = {
    _getArr() { return db.journal || db.entries || []; },
    _getVchArr() { return db.vouchers || db.stockVouchers || []; },

    deleteEntry(id) {
      if (!UI.confirm('⚠️ هل أنت متأكد من حذف هذا القيد نهائياً؟')) return;
      const arr = this._getArr();
      const idx = arr.findIndex(e => e.id === id);
      if (idx === -1) return;
      arr.splice(idx, 1);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      UI.toast('🗑️ تم حذف القيد', 'ok');
      Bus.emit('journal:deleted', { id });
    },
    editEntry(id) {
      const arr = this._getArr();
      const entry = arr.find(e => e.id === id);
      if (!entry) return;
      const newMemo = UI.prompt('تعديل بيان القيد:', entry.memo || entry.desc || '');
      if (newMemo == null) return;
      if (newMemo.trim()) { entry.memo = newMemo.trim(); entry.desc = newMemo.trim(); }
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      UI.toast('✅ تم تعديل القيد', 'ok');
    },
    deleteVoucher(id) {
      if (!UI.confirm('⚠️ هل أنت متأكد من حذف هذا الإذن المخزني؟')) return;
      const arr = this._getVchArr();
      const idx = arr.findIndex(v => v.id === id);
      if (idx === -1) return;
      arr.splice(idx, 1);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      UI.toast('🗑️ تم حذف الإذن', 'ok');
    },
    editVoucher(id) {
      const arr = this._getVchArr();
      const vch = arr.find(v => v.id === id);
      if (!vch) return;
      const newNote = UI.prompt('تعديل ملاحظة الإذن:', vch.note || vch.desc || '');
      if (newNote == null) return;
      if (newNote.trim()) { vch.note = newNote.trim(); vch.desc = newNote.trim(); }
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
      UI.toast('✅ تم تعديل الإذن', 'ok');
    },
  };

  /* =========================================================================
   * [7] ENHANCEMENTS — اختصارات / بحث / تصدير / نسخ احتياطي
   * ========================================================================= */
  const Enhancements = {
    /** اختصارات لوحة المفاتيح */
    initShortcuts() {
      document.addEventListener('keydown', e => {
        if (!(e.ctrlKey || e.metaKey)) return;
        const k = e.key.toLowerCase();
        const map = {
          k: () => document.querySelector('[data-action="search"]')?.focus(),
          s: (ev) => { ev.preventDefault(); if (typeof save === 'function') save(); UI.toast('💾 تم الحفظ', 'ok'); },
          p: (ev) => { ev.preventDefault(); if (typeof go === 'function') go('products'); },
          i: (ev) => { ev.preventDefault(); if (typeof go === 'function') go('invoices'); },
        };
        map[k]?.(e);
      });
    },

    /** تصدير البيانات كـ JSON */
    exportBackup() {
      if (typeof db === 'undefined') return UI.toast('لا توجد بيانات', 'err');
      const data = JSON.stringify(db, null, 2);
      const filename = `korvexa-backup-${Utils.fmtDate(new Date())}.json`;
      Utils.downloadFile(filename, data, 'application/json');
      UI.toast('📦 تم تنزيل النسخة الاحتياطية', 'ok');
    },

    /** استيراد نسخة احتياطية */
    importBackup() {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = '.json';
      input.onchange = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        if (!UI.confirm('⚠️ سيستبدل هذا جميع البيانات الحالية. متابعة؟')) return;
        try {
          const text = await file.text();
          const data = JSON.parse(text);
          localStorage.setItem(Config.STORAGE.DB, JSON.stringify(data));
          if (typeof load === 'function') load();
          if (typeof renderAll === 'function') renderAll();
          UI.toast('✅ تم استيراد النسخة بنجاح', 'ok');
        } catch (err) {
          UI.toast('❌ ملف غير صالح', 'err');
        }
      };
      input.click();
    },
  };

  /* =========================================================================
   * [8] SMART BUTTONS — حقن الأزرار الذكية في الجداول
   * ========================================================================= */
  const SmartButtons = {
    _wired: new WeakSet(),

    inject: Utils.rafThrottle(() => {
      if (typeof db === 'undefined') return;
      Inventory.renderValuationBanner();
      this._wireProducts();
      this._wireInvoices();
      this._wireCustomers();
      if (typeof session !== 'undefined' && session?.role === 'admin') {
        this._wireJournals();
        this._wireVouchers();
      }
      this._wireAssetButtons();
    }),

    _wireProducts() {
      const body = Utils.$('productsBody'); if (!body) return;
      body.querySelectorAll('tr').forEach(tr => {
        if (this._wired.has(tr)) return;
        const nameText = tr.querySelector('td')?.textContent?.trim() || '';
        const prod = (db.products || []).find(p => p.name && nameText.includes(p.name));
        if (!prod) return;
        this._wired.add(tr);

        const firstTd = tr.querySelector('td');
        if (firstTd && ((prod.units?.length) || (prod.tags?.length))) {
          const tagsHtml = (prod.tags || []).map(t => `<span style="background:#e0e7ff;color:#3730a3;padding:2px 6px;border-radius:6px;font-size:.7rem;margin-inline-end:4px;">#${Utils.escapeHTML(t)}</span>`).join('');
          const unitsHtml = (prod.units || []).map(u => `<span style="background:#fef3c7;color:#92400e;padding:2px 6px;border-radius:6px;font-size:.7rem;margin-inline-end:4px;">${Utils.escapeHTML(u.name)} (${u.factor})</span>`).join('');
          firstTd.insertAdjacentHTML('beforeend', `<div style="margin-top:4px;">${unitsHtml}${tagsHtml}</div>`);
        }
        const actTd = tr.lastElementChild;
        if (actTd) {
          actTd.insertAdjacentHTML('afterbegin', `
            <button class="btn sm" data-act="units" title="وحدات">⚖️</button>
            <button class="btn sm" data-act="history" title="حركات">🔗</button>
          `);
          actTd.querySelector('[data-act="units"]').onclick = () => ProductUnits.open(prod.id);
          actTd.querySelector('[data-act="history"]').onclick = () => EntityHistory.inspect('product', prod.id, prod.name);
        }
      });
    },

    _wireInvoices() {
      const body = Utils.$('invoicesBody'); if (!body) return;
      body.querySelectorAll('tr').forEach(tr => {
        if (this._wired.has(tr)) return;
        const invNoText = (tr.querySelector('td')?.textContent || '').replace('#', '').trim();
        const inv = (db.invoices || []).find(i => String(i.no || i.id) === invNoText);
        if (!inv) return;
        this._wired.add(tr);
        const actTd = tr.lastElementChild;
        if (actTd) {
          actTd.insertAdjacentHTML('afterbegin', `<button class="btn sm" data-act="profit" title="ربحية">💹</button>`);
          actTd.querySelector('[data-act="profit"]').onclick = () => InvoiceProfit.show(inv.id || inv.no);
        }
      });
    },

    _wireCustomers() {
      const body = Utils.$('customersBody'); if (!body) return;
      body.querySelectorAll('tr').forEach(tr => {
        if (this._wired.has(tr)) return;
        const cName = tr.querySelector('td')?.textContent?.trim() || '';
        const cust = (db.customers || []).find(c => c.name && cName.includes(c.name));
        if (!cust) return;
        this._wired.add(tr);
        const actTd = tr.lastElementChild;
        if (actTd) {
          actTd.insertAdjacentHTML('afterbegin', `<button class="btn sm" data-act="history" title="حركات">🔗</button>`);
          actTd.querySelector('[data-act="history"]').onclick = () => EntityHistory.inspect('customer', cust.id, cust.name);
        }
      });
    },

    _wireJournals() {
      const body = Utils.$('jrBody'); if (!body) return;
      body.querySelectorAll('tr').forEach(tr => {
        if (this._wired.has(tr)) return;
        const cells = tr.querySelectorAll('td');
        if (cells.length < 6) return;
        const refText = cells[1]?.textContent?.trim() || '';
        const entries = db.journal || db.entries || [];
        const entry = entries.find(e => refText && (e.ref || e.id || '').toString().includes(refText));
        if (!entry) return;
        this._wired.add(tr);
        cells[cells.length - 1].insertAdjacentHTML('beforeend', `
          <button class="btn sm" data-act="edit">✏️</button>
          <button class="btn sm" data-act="del">🗑️</button>
        `);
        cells[cells.length - 1].querySelector('[data-act="edit"]').onclick = () => JournalOps.editEntry(entry.id);
        cells[cells.length - 1].querySelector('[data-act="del"]').onclick = () => JournalOps.deleteEntry(entry.id);
      });
    },

    _wireVouchers() {
      const body = Utils.$('vchBody'); if (!body) return;
      body.querySelectorAll('tr').forEach(tr => {
        if (this._wired.has(tr)) return;
        const cells = tr.querySelectorAll('td');
        if (cells.length < 8) return;
        const vchNo = cells[0]?.textContent?.trim() || '';
        const vchs = db.vouchers || db.stockVouchers || [];
        const vch = vchs.find(v => vchNo && (v.no || v.id || '').toString().includes(vchNo));
        if (!vch) return;
        this._wired.add(tr);
        const actionTd = document.createElement('td');
        actionTd.innerHTML = `
          <button class="btn sm" data-act="edit">✏️</button>
          <button class="btn sm" data-act="del">🗑️</button>`;
        tr.appendChild(actionTd);
        actionTd.querySelector('[data-act="edit"]').onclick = () => JournalOps.editVoucher(vch.id);
        actionTd.querySelector('[data-act="del"]').onclick = () => JournalOps.deleteVoucher(vch.id);
      });
      const headTr = body.closest('table')?.querySelector('thead tr');
      if (headTr && !headTr.dataset.saasHead) {
        headTr.dataset.saasHead = '1';
        const th = document.createElement('th'); th.textContent = 'إجراءات';
        headTr.appendChild(th);
      }
    },

    _wireAssetButtons() {
      const btnAdd = Utils.$('btnAssetAdd');
      if (btnAdd && !btnAdd.dataset.iasWired) {
        btnAdd.dataset.iasWired = '1';
        btnAdd.onclick = e => { e.preventDefault(); Assets.openAddModal(); };
      }
      const btnDep = Utils.$('btnDepOpen');
      if (btnDep && !btnDep.dataset.iasWired) {
        btnDep.dataset.iasWired = '1';
        btnDep.onclick = e => { e.preventDefault(); Assets.openDepreciationModal(); };
      }
    },
  };

  /* =========================================================================
   * [9] BOOTSTRAP — التهيئة والتشغيل
   * ========================================================================= */
  const Bootstrap = {
    ensureBranchBox() {
      if (!Utils.$('branchBox')) {
        document.body.insertAdjacentHTML('beforeend', `
          <div id="branchBox" style="display:none;">
            <select id="branchSelect"></select>
          </div>`);
      }
    },
    injectQuickSync() {
      setTimeout(() => {
        const topbar = Utils.$('topbar');
        if (topbar && !Utils.$('btnQuickSync')) {
          const btn = document.createElement('button');
          btn.id = 'btnQuickSync';
          btn.className = 'btn ghost';
          btn.title = 'مزامنة وجلب الحركات الآن';
          btn.innerHTML = '☁️';
          btn.onclick = () => Network.pullSilently(true);
          const btnTheme = Utils.$('btnTheme');
          if (btnTheme) topbar.insertBefore(btn, btnTheme);
        }
      }, 1500);
    },
    startTimers() {
      setTimeout(() => Network.syncSupportCodes(), 2500);
      setTimeout(() => Network.refreshToken(), 3000);
      setInterval(() => Network.refreshToken(), Config.SYNC.TOKEN_REFRESH_MS);
      setInterval(() => Network.pullSilently(false), Config.SYNC.PULL_INTERVAL_MS);
      setInterval(SmartButtons.inject, 1000);
    },
    exposeGlobals() {
      // واجهة عامة متوافقة مع الواجهة القديمة
      Object.assign(window, {
        getSupportPin: () => Auth.getSupportPin(),
        syncSupportCodes: () => Network.syncSupportCodes(),
        buildUserMenuItems: () => Auth.buildUserMenuItems(),
        changeMyUsername: () => Auth.changeUsername(),
        changeMyPassword: () => Auth.changePassword(),
        openSubscriptionModal: () => Subscription.openModal(),
        sendRenewalWhatsApp: (a, s) => Subscription._sendWA(a, s),
        pullFromCloudSilently: (f) => Network.pullSilently(f),
        openProductUnitsModal: (id) => ProductUnits.open(id),
        saveProductUnits: (id) => ProductUnits.save?.(id),
        showInvoiceProfitModal: (id) => InvoiceProfit.show(id),
        inspectEntityHistory: (t, i, n) => EntityHistory.inspect(t, i, n),
        deleteJournalEntry: (id) => JournalOps.deleteEntry(id),
        editJournalEntry: (id) => JournalOps.editEntry(id),
        deleteStockVoucher: (id) => JournalOps.deleteVoucher(id),
        editStockVoucher: (id) => JournalOps.editVoucher(id),
        openAdvancedAssetModal: () => Assets.openAddModal(),
        saveAdvancedAsset: () => Assets.save(),
        openAdvancedDepreciationModal: () => Assets.openDepreciationModal(),
        postAdvancedDepreciation: () => Assets.postDepreciation(),
        // إضافات جديدة
        korvexaExport: () => Enhancements.exportBackup(),
        korvexaImport: () => Enhancements.importBackup(),
        korvexaBus: Bus,
        korvexaLogger: Logger,
      });
    },
    init() {
      Logger.enable();
      Logger.info(`Korvexa Engine v${Config.VERSION} initializing...`);
      this.ensureBranchBox();
      this.injectQuickSync();
      this.startTimers();
      this.exposeGlobals();
      Enhancements.initShortcuts();
      State.set({ ready: true });
      Bus.emit('app:ready');
      Logger.info('Korvexa Engine ready ✅');
    },
  };

  // انطلاق المحرك
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Bootstrap.init());
  } else {
    Bootstrap.init();
  }
})();
