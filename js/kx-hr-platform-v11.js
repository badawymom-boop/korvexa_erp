/* ============================================================================
   Korvexa Cloud ERP v11.0 — Advanced HR (GPS Geofencing, Org Tree, Biometric)
   & Platform Owner Console (Visitor Analytics, Subscription Pipeline, MRR, Webhooks)
   Full Implementation (Part 1 of 2):
   ============================================================================ */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  const UI = KX.UI;
  const PAGES = (KX.pages = KX.pages || {});

  /* ============================================================
     1. ANTI-FRAUD GPS ATTENDANCE & DEVICE FINGERPRINT ENGINE
     ============================================================ */
  function getDeviceFingerprint() {
    const raw = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    ].join('|');
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'DEV-' + Math.abs(h).toString(16).toUpperCase();
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = function (deg) { return (deg * Math.PI) / 180; };
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  const HRPro = (KX.HRPro = {
    getDeviceId: getDeviceFingerprint,

    verifyAndPunch: async function (empId, punchType, excuseNote) {
      const hrCfg = KX.SettingsEngine ? await KX.SettingsEngine.getModuleSettings('hr') : { gpsRadiusMeters: 150, enforceDeviceLock: true };
      const branches = await KX.DB.all('branches');
      const curBranch = branches.find(function (b) { return b.id === (KX.currentBranch || 'br_main'); }) || branches[0] || {};
      const devId = getDeviceFingerprint();

      const em = await KX.DB.get('employees', empId);
      if (!em) throw new Error('لم يتم العثور على سجل الموظف');

      /* Device Lock Verification */
      if (hrCfg.enforceDeviceLock) {
        if (em.boundDeviceId && em.boundDeviceId !== devId) {
          await KX.DB.audit('fraud_blocked_device', 'محاولة تسجيل حضور من جهاز غير مطابق للموظف: ' + em.name);
          throw new Error('⛔ تم رفض التسجيل: هذا الحساب مرتبط بجهاز آخر (' + em.boundDeviceId + '). لا يُسمح بتسجيل الحضور من جهاز زميل.');
        }
        if (!em.boundDeviceId) {
          em.boundDeviceId = devId;
          await KX.DB.put('employees', em);
        }
      }

      /* Capture GPS Coordinates */
      const pos = await new Promise(function (resolve, reject) {
        if (!navigator.geolocation) return reject(new Error('المتصفح لا يدعم تحديد الموقع الجغرافي'));
        navigator.geolocation.getCurrentPosition(resolve, function () {
          reject(new Error('يرجى السماح بالوصول إلى الموقع الجغرافي (GPS) لإتمام التسجيل'));
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
      });

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const acc = Math.round(pos.coords.accuracy || 0);

      if (acc > 500) {
        await KX.DB.audit('fraud_low_gps_acc', 'دقة GPS ضعيفة (' + acc + 'm) للموظف: ' + em.name);
        throw new Error('⛔ دقة إشارة الموقع الجغرافي ضعيفة جداً (' + acc + ' متر). انتقل لمكان مفتوح وأعد المحاولة.');
      }

      let distanceM = 0;
      let outOfRange = false;
      if (curBranch.lat && curBranch.lng) {
        distanceM = haversineMeters(lat, lng, Number(curBranch.lat), Number(curBranch.lng));
        const allowedR = Number(curBranch.radiusMeters) || Number(hrCfg.gpsRadiusMeters) || 150;
        if (distanceM > allowedR) {
          outOfRange = true;
          if (!excuseNote || !excuseNote.trim()) {
            throw new Error('⚠️ أنت خارج نطاق الفرع بمسافة ' + distanceM + ' متر (المسموح: ' + allowedR + ' متر). يرجى كتابة سبب العمل الخارجي للمراجعة.');
          }
        }
      }

      const nowTime = new Date().toTimeString().slice(0, 5);
      const today = KX.today();
      const attList = await KX.DB.byIndex('attendance', 'employeeId', em.id);
      let rec = attList.find(function (a) { return a.date === today; });

      if (!rec) {
        rec = {
          id: KX.uid('att'),
          employeeId: em.id,
          employeeName: em.name,
          date: today,
          status: 'حاضر',
          checkIn: punchType === 'in' ? nowTime : '',
          checkOut: punchType === 'out' ? nowTime : '',
          gpsLat: lat,
          gpsLng: lng,
          gpsAccuracy: acc,
          distanceMeters: distanceM,
          deviceId: devId,
          flagged: outOfRange,
          note: excuseNote || (outOfRange ? 'خارج النطاق' : 'GPS موثّق (' + distanceM + 'm)'),
          createdAt: KX.now()
        };
      } else {
        if (punchType === 'in' && !rec.checkIn) rec.checkIn = nowTime;
        if (punchType === 'out') rec.checkOut = nowTime;
        if (outOfRange) { rec.flagged = true; rec.note = (rec.note ? rec.note + ' | ' : '') + excuseNote; }
      }

      await KX.DB.put('attendance', rec);
      await KX.DB.audit('gps_attendance', em.name + ' (' + punchType + ') — مسافة: ' + distanceM + 'm — جهاز: ' + devId);
      return rec;
    }
  });

  /* Unified Biometric Integration Abstraction (Bridge Agent + Cloud API) */
  KX.Biometric = {
    syncBridgeAgent: async function (endpointUrl) {
      const url = endpointUrl || 'http://127.0.0';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('تعذر الاتصال بالوسيط المحلي (Bridge Agent) على المنفذ المحدد');
      const logs = await res.json();
      let imported = 0;
      const emps = await KX.DB.all('employees');
      for (const lg of (Array.isArray(logs) ? logs : [])) {
        const em = emps.find(function (e) { return e.code === lg.empCode || e.biometricId === lg.userId; });
        if (!em) continue;
        await KX.DB.put('attendance', {
          id: KX.uid('att'),
          employeeId: em.id,
          employeeName: em.name,
          date: lg.date || KX.today(),
          status: 'حاضر',
          checkIn: lg.checkIn || '',
          checkOut: lg.checkOut || '',
          note: 'مزامنة جهاز بصمة (' + (lg.device || 'Bridge') + ')',
          createdAt: KX.now()
        });
        imported++;
      }
      return imported;
    }
  };

  /* Page: Organizational Hierarchy & GPS Attendance Portal (#/hr_org_gps) */
  PAGES.hr_org_gps = async function (root) {
    const emps = await KX.DB.all('employees');
    const att = (await KX.DB.all('attendance')).filter(function (a) { return a.date === KX.today(); });
    const flagged = att.filter(function (a) { return a.flagged; });

    root.appendChild(UI.pageHeader(
      'الهيكل التنظيمي وبوابة الحضور الجغرافي',
      '📍',
      'إدارة الإدارات والمناصب الوظيفية، تسجيل الحضور الجغرافي المحمي ببصمة الجهاز، ومراجعة الحالات خارج النطاق'
    ));

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('إجمالي الموظفين', KX.num(emps.length), 'c-cyan') +
      UI.stat('الحضور اليوم', KX.num(att.length), 'c-green') +
      UI.stat('حالات خارج النطاق للمراجعة', KX.num(flagged.length), flagged.length ? 'c-amber' : 'c-green') +
      UI.stat('بصمة هذا الجهاز', HRPro.getDeviceId(), 'c-violet') +
    '</div>'));

    /* GPS Punch Card */
    const punchCard = UI.el(
      '<div class="card" style="margin-bottom:16px;">' +
        '<div class="card-title">📱 تسجيل الحضور والانصراف الجغرافي (GPS + بصمة الجهاز)</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>اختر الموظف *</label><select class="form-control" id="gpsEmpSel">' +
            emps.map(function (e) { return '<option value="' + e.id + '">' + KX.esc(e.name + ' (' + e.code + ')') + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="form-group"><label>سبب العمل الخارجي (مطلوب فقط إذا كنت خارج الفرع)</label><input class="form-control" id="gpsExcuseInp" placeholder="مثال: زيارة عميل / مأمورية بنكية"></div>' +
        '</div>' +
        '<div class="flex-row" style="gap:10px;margin-top:12px;">' +
          '<button type="button" class="btn btn-green" id="btnGpsIn">🟢 تسجيل حضور الآن (Check-In)</button>' +
          '<button type="button" class="btn btn-primary" id="btnGpsOut">🔵 تسجيل انصراف الآن (Check-Out)</button>' +
          '<button type="button" class="btn btn-outline" id="btnSyncBridge">📟 مزامنة الوسيط المحلي للبصمة</button>' +
        '</div>' +
      '</div>'
    );
    root.appendChild(punchCard);

    /* Organizational Tree by Department */
    const byDept = KX.groupBy(emps, function (e) { return e.dept || 'الإدارة العامة'; });
    const treeHtml = Object.keys(byDept).map(function (dept) {
      const list = byDept[dept];
      return '<div style="border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:10px;">' +
        '<div style="font-weight:900;color:var(--primary);margin-bottom:8px;">🏢 ' + KX.esc(dept) + ' <span class="badge blue">' + list.length + ' موظف</span></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          list.map(function (e) {
            return '<div style="padding:8px 12px;border-radius:10px;background:var(--primary-50);font-size:.83rem;">' +
              '<b>' + KX.esc(e.name) + '</b><div class="form-hint">' + KX.esc(e.jobTitle || 'موظف') + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    }).join('');

    root.appendChild(UI.el('<div class="card"><div class="card-title">🌳 الهيكل التنظيمي للإدارات والمناصب</div>' + (treeHtml || '<div class="table-empty">لا يوجد موظفون مسجلون</div>') + '</div>'));

    document.getElementById('btnGpsIn').onclick = async function () {
      try {
        const empId = document.getElementById('gpsEmpSel').value;
        const excuse = document.getElementById('gpsExcuseInp').value;
        const r = await HRPro.verifyAndPunch(empId, 'in', excuse);
        UI.toast('✅ تم تسجيل الحضور بنجاح الساعة ' + r.checkIn, 'success');
        KX.App.refresh();
      } catch (err) { UI.toast(err.message, 'error'); }
    };

    document.getElementById('btnGpsOut').onclick = async function () {
      try {
        const empId = document.getElementById('gpsEmpSel').value;
        const excuse = document.getElementById('gpsExcuseInp').value;
        const r = await HRPro.verifyAndPunch(empId, 'out', excuse);
        UI.toast('✅ تم تسجيل الانصراف بنجاح الساعة ' + r.checkOut, 'success');
        KX.App.refresh();
      } catch (err) { UI.toast(err.message, 'error'); }
    };

    document.getElementById('btnSyncBridge').onclick = async function () {
      try {
        const cnt = await KX.Biometric.syncBridgeAgent();
        UI.toast('✅ تمت مزامنة ' + cnt + ' حركة بصمة بنجاح', 'success');
        KX.App.refresh();
      } catch (err) { UI.toast(err.message, 'warn'); }
    };
  };
  /* ============================================================
     Part 2 of 2: Platform Owner Console (Visits, Pipeline, MRR & HMAC Webhooks)
     ============================================================ */
  async function hmacSha256Hex(secret, message) {
    if (!window.crypto || !window.crypto.subtle) return 'unsigned-fallback';
    const enc = new TextEncoder();
    const key = await window.crypto.subtle.importKey(
      'raw', enc.encode(secret || 'korvexa-secret'),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    );
    const sig = await window.crypto.subtle.sign('HMAC', key, enc.encode(message));
    return Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  const PlatformPro = (KX.PlatformPro = {
    WEBHOOK_CFG_KEY: 'kx_platform_webhook_cfg_v11',
    WEBHOOK_LOG_KEY: 'kx_platform_webhook_logs_v11',
    PIPELINE_KEY: 'kx_platform_sub_pipeline_v11',
    VISITS_KEY: 'kx_platform_visits_v11',

    getWebhookConfig: function () {
      try { return JSON.parse(localStorage.getItem(PlatformPro.WEBHOOK_CFG_KEY) || '{"url":"","secret":"","enabled":false}'); }
      catch (e) { return { url: '', secret: '', enabled: false }; }
    },

    saveWebhookConfig: function (cfg) {
      localStorage.setItem(PlatformPro.WEBHOOK_CFG_KEY, JSON.stringify(cfg));
    },

    dispatchWebhook: async function (eventType, dataObj) {
      const cfg = PlatformPro.getWebhookConfig();
      if (!cfg.enabled || !cfg.url) return { sent: false, reason: 'Webhook disabled' };

      const payloadStr = JSON.stringify({
        event: eventType,
        timestamp: KX.now(),
        data: dataObj
      });
      const signature = await hmacSha256Hex(cfg.secret, payloadStr);

      let status = 'delivered';
      let code = 200;
      try {
        const res = await fetch(cfg.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Korvexa-Event': eventType,
            'X-Korvexa-Signature': 'sha256=' + signature
          },
          body: payloadStr
        });
        code = res.status;
        if (!res.ok) status = 'failed';
      } catch (e) {
        status = 'failed';
        code = 0;
      }

      const logs = PlatformPro.getWebhookLogs();
      logs.unshift({ id: KX.uid('whk'), event: eventType, url: cfg.url, status: status, code: code, ts: KX.now() });
      localStorage.setItem(PlatformPro.WEBHOOK_LOG_KEY, JSON.stringify(logs.slice(0, 50)));
      return { sent: status === 'delivered', code: code };
    },

    getWebhookLogs: function () {
      try { return JSON.parse(localStorage.getItem(PlatformPro.WEBHOOK_LOG_KEY) || '[]'); } catch (e) { return []; }
    },

    getPipeline: function () {
      try { return JSON.parse(localStorage.getItem(PlatformPro.PIPELINE_KEY) || '[]'); } catch (e) { return []; }
    },

    savePipeline: function (list) {
      localStorage.setItem(PlatformPro.PIPELINE_KEY, JSON.stringify(list));
    },

    addPipelineLead: async function (lead) {
      const list = PlatformPro.getPipeline();
      const item = Object.assign({
        id: KX.uid('lead'),
        stage: 'جديد',
        createdAt: KX.now(),
        updatedAt: KX.now()
      }, lead);
      list.unshift(item);
      PlatformPro.savePipeline(list);
      await PlatformPro.dispatchWebhook('subscription_request.created', item);
      return item;
    }
  });

  /* Platform Owner Console Page (#/platform_console) */
  PAGES.platform_console = async function (root) {
    const tenants = await (KX.Cloud && KX.Cloud.platformFetchTenants ? KX.Cloud.platformFetchTenants().catch(function () { return []; }) : []);
    const activeTenants = tenants.filter(function (t) { return !t.suspended && String(t.plan || '').toLowerCase() !== 'trial'; });
    const trialTenants = tenants.filter(function (t) { return String(t.plan || '').toLowerCase() === 'trial'; });
    const plansCatalog = KX.Plans ? KX.Plans.getCatalog() : [];

    let mrrEGP = 0;
    activeTenants.forEach(function (t) {
      const p = plansCatalog.find(function (x) { return x.id === String(t.plan || '').toLowerCase(); });
      if (p) mrrEGP += Number(p.priceEGP || 0) + (Number(t.extra_users || 0) * Number(p.extraUserEGP || 0));
    });

    const pipeline = PlatformPro.getPipeline();
    const whCfg = PlatformPro.getWebhookConfig();
    const whLogs = PlatformPro.getWebhookLogs();

    root.appendChild(UI.pageHeader(
      'وحدة إدارة المنصة والموقف المالي (Platform Owner Console)',
      '👑',
      'الموقف المالي (MRR)، خط أنابيب طلبات الاشتراك، تحليلات القطاعات، وإشعارات الويبهوك الموقعة',
      '<button type="button" class="btn btn-primary btn-sm" id="pcAddLeadBtn">➕ تسجيل طلب اشتراك جديد</button>'
    ));

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('الإيراد الشهري المتكرر (MRR)', KX.fmt(mrrEGP) + ' ج.م', 'c-green', activeTenants.length + ' مشترك مدفوع') +
      UI.stat('حسابات التجربة المجانية', KX.num(trialTenants.length), 'c-cyan', 'قيد التقييم') +
      UI.stat('طلبات الاشتراك في الخط', KX.num(pipeline.length), 'c-amber') +
      UI.stat('إجمالي المشتركين بالمنصة', KX.num(tenants.length), 'c-violet') +
    '</div>'));

    /* Pipeline Section */
    const stages = ['جديد', 'قيد التواصل', 'عرض سعر مرسل', 'بانتظار الدفع', 'مدفوع ومفعّل', 'مرفوض'];
    const pipeHtml = pipeline.length
      ? UI.table({
          columns: [
            { label: 'العميل / المنشأة', key: 'company', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.phone || '') + ' • ' + KX.esc(r.sector || 'عام') + '</div>'; } },
            { label: 'الباقة المطلوبة', key: 'plan', fmt: function (v) { return UI.badge(String(v || 'PRO').toUpperCase(), 'blue'); } },
            { label: 'المرحلة', key: 'stage', fmt: function (v) { return UI.badge(v, v === 'مدفوع ومفعّل' ? 'green' : (v === 'مرفوض' ? 'red' : 'amber')); } },
            { label: 'تاريخ التحديث', key: 'updatedAt', fmt: function (v) { return KX.dateAr(v); } },
            {
              label: 'تحديث المرحلة',
              cls: 'num',
              actions: function (r) {
                return stages.map(function (st) {
                  return {
                    icon: st === 'مدفوع ومفعّل' ? '✅' : '➡️',
                    label: 'نقل إلى: ' + st,
                    onClick: async function () {
                      const all = PlatformPro.getPipeline();
                      const item = all.find(function (x) { return x.id === r.id; });
                      if (item) {
                        item.stage = st;
                        item.updatedAt = KX.now();
                        PlatformPro.savePipeline(all);
                        await PlatformPro.dispatchWebhook('subscription_request.stage_changed', item);
                        UI.toast('تم نقل الطلب إلى مرحلة: ' + st, 'success');
                        KX.App.refresh();
                      }
                    }
                  };
                });
              }
            }
          ],
          rows: pipeline,
          emptyMsg: 'لا توجد طلبات اشتراك حالياً'
        })
      : '<div class="table-empty">لا توجد طلبات اشتراك في خط الأنابيب بعد</div>';

    root.appendChild(UI.el('<div class="card" style="margin-bottom:16px;"><div class="card-title">🚀 خط أنابيب طلبات الاشتراك (Subscription Pipeline)</div>' + pipeHtml + '</div>'));

    /* Webhook Configuration & Delivery Logs */
    root.appendChild(UI.el(
      '<div class="card">' +
        '<div class="card-title">🔗 ربط الويبهوك الفوري (HMAC-SHA256 Signed Webhooks)</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>رابط استقبال الويبهوك (Endpoint URL)</label><input class="form-control" id="whUrlInp" value="' + KX.esc(whCfg.url) + '" placeholder="https://example.com"></div>' +
          '<div class="form-group"><label>المفتاح السري للتوقيع (HMAC Secret)</label><input class="form-control" id="whSecInp" type="password" value="' + KX.esc(whCfg.secret) + '" placeholder="••••••••"></div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:14px;margin:12px 0;flex-wrap:wrap;">' +
          '<label style="display:flex;align-items:center;gap:6px;font-weight:700;"><input type="checkbox" id="whEnChk"' + (whCfg.enabled ? ' checked' : '') + '> تفعيل الإرسال الفوري</label>' +
          '<button type="button" class="btn btn-green btn-sm" id="whSaveBtn">💾 حفظ إعدادات الويبهوك</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="whTestBtn">⚡ إرسال إشعار تجريبي الآن</button>' +
        '</div>' +
        '<div class="form-hint" style="margin-bottom:8px;">سجل آخر عمليات الإرسال (' + whLogs.length + '):</div>' +
        UI.table({
          columns: [
            { label: 'الحدث', key: 'event', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
            { label: 'الحالة', key: 'status', fmt: function (v, r) { return v === 'delivered' ? UI.badge('تم التسليم (' + r.code + ')', 'green') : UI.badge('فشل الإرسال', 'red'); } },
            { label: 'التوقيت', key: 'ts', fmt: function (v) { return KX.dateTimeAr(v); } }
          ],
          rows: whLogs.slice(0, 10),
          emptyMsg: 'لم يتم إرسال أي إشعارات بعد'
        }) +
      '</div>'
    ));

    document.getElementById('pcAddLeadBtn').onclick = async function () {
      await UI.formModal({
        title: '➕ تسجيل طلب اشتراك جديد في الخط',
        fields: [
          { name: 'company', label: 'اسم المنشأة / العميل *', type: 'text', required: true },
          { name: 'phone', label: 'رقم الهاتف / واتساب *', type: 'text', required: true },
          { name: 'sector', label: 'القطاع (تجارة / صناعة / مطاعم / صيدليات)', type: 'text', value: 'تجارة' },
          { name: 'plan', label: 'الباقة المطلوبة', type: 'select', options: [
            { value: 'basic', label: 'الباقة الأساسية' },
            { value: 'pro', label: 'الباقة الاحترافية' },
            { value: 'enterprise', label: 'باقة المؤسسات' }
          ] }
        ],
        submitLabel: 'إضافة للخط',
        onSubmit: async function (v) {
          await PlatformPro.addPipelineLead(v);
          UI.toast('✅ تم تسجيل الطلب وإرسال إشعار الويبهوك', 'success');
          KX.App.refresh();
        }
      });
    };

    document.getElementById('whSaveBtn').onclick = function () {
      PlatformPro.saveWebhookConfig({
        url: document.getElementById('whUrlInp').value.trim(),
        secret: document.getElementById('whSecInp').value,
        enabled: document.getElementById('whEnChk').checked
      });
      UI.toast('✅ تم حفظ إعدادات الويبهوك بنجاح', 'success');
    };

    document.getElementById('whTestBtn').onclick = async function () {
      const res = await PlatformPro.dispatchWebhook('platform.ping', { message: 'Test event from Korvexa Cloud ERP' });
      UI.toast(res.sent ? '✅ تم تسليم الإشعار التجريبي بنجاح' : '⚠️ تعذر التسليم — تأكد من تفعيل الويبهوك وصحة الرابط', res.sent ? 'success' : 'warn');
      KX.App.refresh();
    };
  };
})();
