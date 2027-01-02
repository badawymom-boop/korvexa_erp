/* =========================================================
   Korvexa Cloud ERP v19.9 — kx-auth.js (Full Clean Replacement)
   Real authentication & Support Session Role Preservation
   ========================================================= */
(function () {
  'use strict';

  const KX = window.KX;
  const Auth = (KX.Auth = {});
  const ITER = 120000;

  const K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256js(bytes) {
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const len = bytes.length;
    const bitLenHi = Math.floor(len / 0x20000000);
    const bitLenLo = (len << 3) >>> 0;
    const withOne = len + 1;
    const padded = new Uint8Array(Math.ceil((withOne + 8) / 64) * 64);
    padded.set(bytes);
    padded[len] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setUint32(padded.length - 8, bitLenHi);
    dv.setUint32(padded.length - 4, bitLenLo);

    const w = new Int32Array(64);
    const rr = function (x, n) { return (x >>> n) | (x << (32 - n)); };

    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) | 0;
        const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    const out = new Uint8Array(32);
    const odv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i] >>> 0);
    return out;
  }

  function hmacSha256js(keyBytes, msgBytes) {
    let k = keyBytes;
    if (k.length > 64) k = sha256js(k);
    const ipad = new Uint8Array(64 + msgBytes.length);
    const opad = new Uint8Array(64 + 32);
    for (let i = 0; i < 64; i++) {
      const b = i < k.length ? k[i] : 0;
      ipad[i] = b ^ 0x36;
      opad[i] = b ^ 0x5c;
    }
    ipad.set(msgBytes, 64);
    const inner = sha256js(ipad);
    opad.set(inner, 64);
    return sha256js(opad);
  }

  function pbkdf2js(passwordBytes, saltBytes, iterations, dkLen) {
    const blocks = Math.ceil(dkLen / 32);
    const out = new Uint8Array(blocks * 32);
    const saltBlock = new Uint8Array(saltBytes.length + 4);
    saltBlock.set(saltBytes);
    for (let b = 1; b <= blocks; b++) {
      saltBlock[saltBytes.length] = (b >>> 24) & 0xff;
      saltBlock[saltBytes.length + 1] = (b >>> 16) & 0xff;
      saltBlock[saltBytes.length + 2] = (b >>> 8) & 0xff;
      saltBlock[saltBytes.length + 3] = b & 0xff;
      let u = hmacSha256js(passwordBytes, saltBlock);
      const t = u.slice();
      for (let it = 1; it < iterations; it++) {
        u = hmacSha256js(passwordBytes, u);
        for (let i = 0; i < 32; i++) t[i] ^= u[i];
      }
      out.set(t, (b - 1) * 32);
    }
    return out.slice(0, dkLen);
  }

  function toHex(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i++) s += ('0' + u8[i].toString(16)).slice(-2);
    return s;
  }
  function strBytes(str) { return new TextEncoder().encode(str); }
  function randBytes(n) {
    const u = new Uint8Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(u);
    else for (let i = 0; i < n; i++) u[i] = Math.floor(Math.random() * 256);
    return u;
  }

  /* ---------- Public hashing API ---------- */
  Auth.hashPassword = async function (password, existingSalt) {
    const salt = existingSalt ? Uint8Array.from(existingSalt.match(/.{2}/g).map(function (h) { return parseInt(h, 16); }))
      : randBytes(16);
    const saltHex = toHex(salt);
    if (window.crypto && window.crypto.subtle && window.crypto.subtle.importKey) {
      try {
        const key = await crypto.subtle.importKey('raw', strBytes(password), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: ITER }, key, 256);
        return { salt: saltHex, hash: toHex(new Uint8Array(bits)), algo: 'PBKDF2-SHA256-120k', iter: ITER };
      } catch (e) { /* fall through to JS engine */ }
    }
    return {
      salt: saltHex,
      hash: toHex(pbkdf2js(strBytes(password), salt, ITER, 32)),
      algo: 'PBKDF2-SHA256-JS', iter: ITER
    };
  };

  Auth.verifyPassword = async function (password, rec) {
    if (!rec || !rec.salt || !rec.hash) return false;
    const made = await Auth.hashPassword(password, rec.salt);
    return made.hash === rec.hash;
  };

  /* ---------- Sessions ---------- */
  Auth.createSession = async function (user, extra) {
    const token = toHex(randBytes(24));
    const sess = Object.assign({
      token: token,
      userId: user.id, username: user.username, fullName: user.fullName,
      role: user.role, createdAt: KX.now(), lastSeen: KX.now(), mustChange: !!user.mustChange,
      scope: 'tenant'
    }, extra || {});
    if (sess.scope === 'tenant') await KX.DB.put('sessions', sess);
    localStorage.setItem(KX.SESSION_KEY, JSON.stringify(sess));
    KX.session = sess;
    return sess;
  };

  Auth.createPlatformSession = function (user) {
    const sess = {
      token: toHex(randBytes(24)), userId: user.id, username: user.username,
      fullName: user.fullName || user.username, role: 'platform_owner',
      scope: 'platform', createdAt: KX.now(), mustChange: !!user.mustChange
    };
    localStorage.setItem(KX.SESSION_KEY, JSON.stringify(sess));
    KX.session = sess;
    return sess;
  };

  Auth.loadSession = async function () {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KX.SESSION_KEY) || sessionStorage.getItem(KX.SESSION_KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || !raw.token) return null;
    if (raw.scope === 'platform') { KX.session = raw; return raw; }
    if (raw.dbName) await KX.DB.use(raw.dbName);
    const rec = await KX.DB.get('sessions', raw.token);
    if (!rec) return null;

    // Merge stored record with raw session metadata (preserves role, fullName, dbName & support impersonation)
    const merged = Object.assign({}, rec, raw);
    if (localStorage.getItem('kx_support_session')) {
      merged.role = 'admin';
    }
    KX.session = merged;
    return merged;
  };
  Auth.requireTenant = async function () {
    const sess = await Auth.loadSession();
    if (!sess || sess.scope !== 'tenant') {
      window.location.href = 'login.html';
      return null;
    }
    return sess;
  };

   Auth.logout = async function () {
    const isPlatform = KX.session && KX.session.scope === 'platform';
    if (!isPlatform && KX.session && KX.session.token) {
      await KX.DB.del('sessions', KX.session.token);
      try { await KX.DB.audit('logout', 'تسجيل خروج: ' + KX.session.username); } catch (e) { /* noop */ }
    }
    localStorage.removeItem(KX.SESSION_KEY);
    localStorage.removeItem('kx_support_session');
    KX.session = null;
    window.location.href = 'login.html';
  };

  /* ---------- Login with lockout ---------- */
  const MAX_FAILS = 5, LOCK_MIN = 15;

  function lockKey(username) { return 'kx_lock_' + username; }

  Auth.checkLock = function (username) {
    try {
      const st = JSON.parse(localStorage.getItem(lockKey(username)) || 'null');
      if (st && st.lockedUntil && Date.now() < st.lockedUntil) {
        const mins = Math.ceil((st.lockedUntil - Date.now()) / 60000);
        return { locked: true, mins: mins };
      }
      return { locked: false };
    } catch (e) { return { locked: false }; }
  };

  Auth.recordFail = function (username) {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(lockKey(username)) || 'null'); } catch (e) { st = null; }
    const fails = ((st && st.fails) || 0) + 1;
    const rec = { fails: fails, lockedUntil: fails >= MAX_FAILS ? Date.now() + LOCK_MIN * 60000 : 0 };
    localStorage.setItem(lockKey(username), JSON.stringify(rec));
    return rec;
  };
  Auth.clearFails = function (username) { localStorage.removeItem(lockKey(username)); };

  Auth.login = async function (username, password) {
    username = String(username || '').trim().toLowerCase();
    if (!username || !password) return { ok: false, msg: 'أدخل اسم المستخدم وكلمة المرور' };

    const lock = Auth.checkLock(username);
    if (lock.locked) return { ok: false, msg: 'الحساب مقفول مؤقتاً بسبب محاولات فاشلة متكررة. حاول بعد ' + lock.mins + ' دقيقة' };

    let user = null;
    try { user = await KX.DB.byIndex('users', 'username', username); } catch (e) { user = []; }
    user = (user && user[0]) || null;

    if (!user || !(await Auth.verifyPassword(password, user))) {
      const st = Auth.recordFail(username);
      await KX.DB.audit('login_failed', 'محاولة دخول فاشلة: ' + username);
      const remain = MAX_FAILS - st.fails;
      return { ok: false, msg: 'بيانات الدخول غير صحيحة' + (remain > 0 && remain <= 2 ? ' (محاولات متبقية: ' + remain + ')' : '') };
    }
    if (user.active === false) return { ok: false, msg: 'هذا الحساب موقوف. راجع مدير النظام' };

    Auth.clearFails(username);
    user.lastLogin = KX.now();
    await KX.DB.put('users', user);
    const sess = await Auth.createSession(user);
    await KX.DB.audit('login', 'تسجيل دخول ناجح: ' + user.username);
    return { ok: true, session: sess, user: user };
  };

  /* ---------- User management ---------- */
  Auth.createUser = async function (data) {
    const username = String(data.username || '').trim().toLowerCase();
    if (!username || !data.password) throw new Error('اسم المستخدم وكلمة المرور مطلوبان');
    if (data.password.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    const exists = await KX.DB.byIndex('users', 'username', username);
    if (exists.length) throw new Error('اسم المستخدم مستخدم بالفعل');
    if (KX.tenant && KX.tenant.limits && !KX.tenant.limits.trial) {
      const count = (await KX.DB.all('users')).filter(function (u) { return u.active !== false; }).length;
      if (count >= (KX.tenant.limits.users || 3)) {
        throw new Error('تم الوصول للحد الأقصى للمستخدمين في خطتك (' + KX.tenant.limits.users + ') — اطلب ترقية الاشتراك من مالك المنصة');
      }
    }
    const { salt, hash, algo } = await Auth.hashPassword(data.password);
    const rec = {
      id: KX.uid('usr'), username: username, fullName: data.fullName || username,
      role: data.role || 'viewer', salt: salt, hash: hash, algo: algo,
      active: true, mustChange: false, createdAt: KX.now(), lastLogin: null
    };
    await KX.DB.put('users', rec);
    await KX.DB.audit('user_create', 'إنشاء مستخدم: ' + username + ' (' + rec.role + ')');
    return rec;
  };

  Auth.setPassword = async function (userId, newPassword, mustChange) {
    const user = await KX.DB.get('users', userId);
    if (!user) throw new Error('المستخدم غير موجود');
    if (!newPassword || newPassword.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    const { salt, hash, algo } = await Auth.hashPassword(newPassword);
    user.salt = salt; user.hash = hash; user.algo = algo;
    user.mustChange = !!mustChange;
    await KX.DB.put('users', user);
    await KX.DB.audit('password_reset', 'تغيير كلمة مرور المستخدم: ' + user.username);
    return user;
  };

  Auth.changeMyPassword = async function (oldPass, newPass) {
    if (!KX.session) throw new Error('لا توجد جلسة نشطة');
    const user = await KX.DB.get('users', KX.session.userId);
    if (!user) throw new Error('المستخدم غير موجود');
    if (!(await Auth.verifyPassword(oldPass, user))) throw new Error('كلمة المرور الحالية غير صحيحة');
    if (!newPass || newPass.length < 6) throw new Error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
    const { salt, hash, algo } = await Auth.hashPassword(newPass);
    user.salt = salt; user.hash = hash; user.algo = algo; user.mustChange = false;
    await KX.DB.put('users', user);
    await KX.DB.audit('password_change', 'المستخدم غيّر كلمة المرور: ' + user.username);
    if (KX.session && KX.session.token) {
      const sess = await KX.DB.get('sessions', KX.session.token);
      if (sess) { sess.mustChange = false; await KX.DB.put('sessions', sess); localStorage.setItem(KX.SESSION_KEY, JSON.stringify(sess)); KX.session = sess; }
    }
    return true;
  };

  Auth.setUserActive = async function (userId, active) {
    const user = await KX.DB.get('users', userId);
    if (!user) throw new Error('المستخدم غير موجود');
    if (user.role === 'admin' && !active) {
      const admins = (await KX.DB.all('users')).filter(function (u) { return u.role === 'admin' && u.active && u.id !== userId; });
      if (!admins.length) throw new Error('لا يمكن إيقاف آخر مدير نظام نشط');
    }
    user.active = !!active;
    await KX.DB.put('users', user);
    await KX.DB.audit('user_' + (active ? 'enable' : 'disable'), (active ? 'تنشيط ' : 'إيقاف ') + user.username);
    return user;
  };
})();
