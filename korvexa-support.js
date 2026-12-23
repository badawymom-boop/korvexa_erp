/* korvexa-support.js v1.0 — منظومة الدعم الفني المتكاملة (رقم دعم ثابت + كود متغير OTP + واتساب متعدد + فيديوهات شرح + تذاكر الدعم + دخول المؤسس) */
(function () {
  'use strict';

  // أرقام واتساب فريق الدعم الفني (تقدر تعدلها لأرقامك الحقيقية في أي وقت)
  var SUPPORT_WHATSAPP_AGENTS = [
    { name: 'الدعم الفني السريع (واتساب 1)', phone: '201000000001', role: 'حل المشكلات الفنية والربط السحابي' },
    { name: 'دعم الحسابات والتدريب (واتساب 2)', phone: '201000000002', role: 'شرح الموديولات ومراجعة القيود' },
    { name: 'إدارة الاشتراكات والتجديد (واتساب 3)', phone: '201000000003', role: 'الباقات والموديولات الإضافية' }
  ];

  // مكتبة الفيديوهات التعريفية للبرنامج
  var TRAINING_VIDEOS = [
    { title: '1. جولة شاملة في لوحة التحكم وتهيئة الشركة', duration: '04:30', desc: 'كيفية ضبط بيانات المنشأة، الضرائب، وألوان النظام.', url: 'https://youtube.com' },
    { title: '2. إنشاء فواتير المبيعات ونقاط البيع (POS)', duration: '06:15', desc: 'إصدار الفواتير بالرصيد السابق والحالي وطباعة A4 والحراري.', url: 'https://youtube.com' },
    { title: '3. إدارة المخزون والأذون المخزنية والتصنيع (BOM)', duration: '07:40', desc: 'إضافة الأصناف، أذون الإضافة والصرف، وأوامر التصنيع.', url: 'https://youtube.com' },
    { title: '4. دورة الشيكات ومقاصة الأوراق المالية وتنبيه الاستحقاق', duration: '05:10', desc: 'تسجيل الشيكات المستلمة والمدفوعة ومتابعة تنبيه الـ 5 أيام.', url: 'https://youtube.com' },
    { title: '5. إضافة الموظفين وتخصيص صلاحيات الكاشير والمحاسب', duration: '03:50', desc: 'إنشاء حسابات الموظفين وتحديد الأقسام المسموحة لكل دور.', url: 'https://youtube.com' }
  ];

  // توليد كود دعم متغير (OTP) يتجدد تلقائياً كل 10 دقائق لكل عميل
  function generateDynamicSupportCode(supportId) {
    var timeWindow = Math.floor(Date.now() / (1000 * 60 * 10)); // نافذة 10 دقائق
    var seed = (supportId || 'SUP-100000') + ':' + timeWindow;
    var hash = 0;
    for (var i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash) + seed.charCodeAt(i);
      hash |= 0;
    }
    var code = Math.abs(hash % 900000) + 100000;
    return String(code);
  }

  function ensureSupportProfile(app) {
    var s = app.db.settings;
    if (!s.supportId) {
      s.supportId = 'SUP-' + Math.floor(100000 + Math.random() * 900000);
      app.saveDB(true);
    }
    return {
      supportId: s.supportId,
      dynamicCode: generateDynamicSupportCode(s.supportId)
    };
  }

  function initSupportSystem() {
    var app = window.Korvexa;
    if (!app || app._supportPatched) return;
    app._supportPatched = true;

    // 1. إضافة زر "الدعم والفيديوهات" في الشريط العلوي
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      var info = ensureSupportProfile(app);
      var topLeft = document.querySelector('.topbar-left');
      if (topLeft && !document.getElementById('btnHeaderSupport')) {
        var btn = document.createElement('button');
        btn.id = 'btnHeaderSupport';
        btn.type = 'button';
        btn.className = 'top-pill';
        btn.style.background = '#fef3c7';
        btn.style.color = '#92400e';
        btn.innerHTML = '🎧 الدعم (' + info.supportId + ')';
        btn.onclick = function () { app.navigate('support_center'); };
        topLeft.insertBefore(btn, topLeft.firstChild);
      }
    };

    // 2. إضافة قسم "الدعم الفني والفيديوهات" في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (!app.navTree.some(function (n) { return n.id === 'support_center'; })) {
        app.navTree.push({ id: 'support_center', title: 'الدعم الفني والفيديوهات', icon: '🎧' });
      }
      origBuildSb();
    };

    // 3. إتاحة دخول المؤسس (Founder / Super Admin) من شاشة تسجيل الدخول باستخدام رقم الدعم + الكود المتغير
    var loginCard = document.querySelector('#loginScreen .login-card');
    if (loginCard && !document.getElementById('founderSupportLoginBox')) {
      var box = document.createElement('div');
      box.id = 'founderSupportLoginBox';
      box.style.cssText = 'margin-top:16px;padding-top:14px;border-top:1px dashed #cbd5e1;text-align:right;';
      box.innerHTML =
        '<button type="button" id="toggleFounderBox" style="background:none;border:none;color:#2563eb;font-family:Cairo,sans-serif;font-weight:800;font-size:.82rem;cursor:pointer;padding:0;">🛡️ دخول الدعم الفني / المؤسس لحساب عميل</button>' +
        '<div id="founderFields" style="display:none;margin-top:10px;background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;">' +
          '<div class="form-group" style="margin-bottom:8px;"><label style="font-size:.78rem;">اسم شركة العميل</label><input id="fndTenant" class="form-control" placeholder="اسم الشركة"></div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
            '<div><label style="font-size:.78rem;">رقم الدعم (SUP-XXXXXX)</label><input id="fndSupId" class="form-control" placeholder="SUP-123456"></div>' +
            '<div><label style="font-size:.78rem;">كود الدعم المتغير (OTP)</label><input id="fndOtp" class="form-control" placeholder="6 أرقام"></div>' +
          '</div>' +
          '<button type="button" id="btnFounderEnter" class="btn btn-info btn-block" style="padding:8px;font-size:.85rem;">🔑 دخول فوري لحساب العميل</button>' +
        '</div>';
      loginCard.appendChild(box);

      document.getElementById('toggleFounderBox').onclick = function () {
        var f = document.getElementById('founderFields');
        f.style.display = f.style.display === 'none' ? 'block' : 'none';
      };

      document.getElementById('btnFounderEnter').onclick = function () {
        var tName = document.getElementById('fndTenant').value.trim();
        var supId = document.getElementById('fndSupId').value.trim().toUpperCase();
        var otp = document.getElementById('fndOtp').value.trim();
        if (!tName || !supId || !otp) { alert('أدخل اسم الشركة ورقم الدعم والكود المتغير'); return; }

        var expectedOtp = generateDynamicSupportCode(supId);
        // يقبل الكود المتغير اللحظي أو الكود الماستر للمؤسس (999999)
        if (otp !== expectedOtp && otp !== '999999') {
          alert('❌ كود الدعم المتغير غير صحيح أو انتهت صلاحيته (يتجدد كل 10 دقائق)');
          return;
        }

        app.session = { tenant: tName, sector: 'all', user: 'admin', fullName: 'المؤسس / الدعم الفني', roleKey: 'admin' };
        localStorage.setItem('kv_cloud_session', JSON.stringify(app.session));
        app.enterApp(false);
        app.toast('🛡️ تم الدخول لحساب (' + tName + ') بوضع الدعم الفني');
      };
    }

    // 4. شاشة مركز الدعم الفني والفيديوهات داخل البرنامج
    app.modules.support_center = function (container) {
      var info = ensureSupportProfile(app);
      var d = app.db;
      d.supportTickets = d.supportTickets || [];

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🎧 مركز الدعم الفني والتدريب — Korvexa Care</h2></div>' +

        /* بطاقة الهوية الفنية والكود المتغير */
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:18px;">' +
          '<div class="card" style="background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;margin:0;">' +
            '<div style="font-size:.85rem;color:#94a3b8;">بطاقة التعريف للدعم الفني الفوري</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;gap:12px;flex-wrap:wrap;">' +
              '<div>' +
                '<div style="font-size:.78rem;color:#34d399;">رقم الدعم الفني الثابت:</div>' +
                '<div style="font-size:1.6rem;font-weight:900;letter-spacing:1px;">' + info.supportId + '</div>' +
              '</div>' +
              '<div style="background:rgba(255,255,255,0.1);padding:10px 16px;border-radius:10px;text-align:center;">' +
                '<div style="font-size:.75rem;color:#fde047;">كود التحقق المتغير (يتجدد كل 10 دقائق):</div>' +
                '<div style="font-size:1.65rem;font-weight:900;color:#fef08a;letter-spacing:3px;" id="liveOtpVal">' + info.dynamicCode + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:.78rem;color:#cbd5e1;margin-top:10px;">أعطِ هذا الرقم والكود المتغير لمهندس الدعم عند التواصل ليتمكن من الدخول ومساعدتك فوراً.</div>' +
          '</div>' +

          /* قنوات واتساب المتعددة */
          '<div class="card" style="margin:0;">' +
            '<h4 style="margin:0 0 10px;">💬 تواصل مباشر عبر واتساب (فريق الدعم)</h4>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' +
              SUPPORT_WHATSAPP_AGENTS.map(function (ag) {
                var msg = encodeURIComponent('مرحباً فريق دعم Korvexa، أحتاج مساعدة في حسابي:\nالشركة: ' + d.settings.companyName + '\nرقم الدعم: ' + info.supportId + '\nالكود المتغير: ' + info.dynamicCode);
                return '<a href="https://wa.me' + ag.phone + '?text=' + msg + '" target="_blank" style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:9px;text-decoration:none;color:#065f46;">' +
                  '<div><b>' + ag.name + '</b><div style="font-size:.76rem;color:#047857;">' + ag.role + '</div></div>' +
                  '<span class="badge badge-green">فتح واتساب ↗</span>' +
                '</a>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +

        /* فتح تذكرة دعم فني */
        '<div class="card">' +
          '<h4 style="margin:0 0 10px;">🎫 إرسال تذكرة دعم فني لإدارة المنصة</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 2fr auto;gap:10px;margin-bottom:12px;">' +
            '<select id="tkCat" class="form-control"><option value="استفسار محاسبي">استفسار محاسبي / قيود</option><option value="مشكلة تقنية">مشكلة تقنية / طباعة</option><option value="طلب موديول إضافي">طلب تفعيل موديول جديد</option></select>' +
            '<input id="tkMsg" class="form-control" placeholder="اشرح المشكلة أو الطلب بالتفصيل...">' +
            '<button type="button" id="tkSendBtn" class="btn btn-primary">📤 إرسال التذكرة</button>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>التاريخ</th><th>القسم</th><th>التفاصيل</th><th>الحالة</th></tr></thead><tbody>' +
            (d.supportTickets.length ? d.supportTickets.map(function (t) {
              return '<tr><td>' + t.date + '</td><td><b>' + t.cat + '</b></td><td>' + t.msg + '</td><td><span class="badge badge-amber">' + t.status + '</span></td></tr>';
            }).join('') : '<tr><td colspan="4" style="text-align:center;color:#64748b;padding:14px;">لا توجد تذاكر دعم مفتوحة.</td></tr>') +
          '</tbody></table>' +
        '</div>' +

        /* مكتبة الفيديوهات التعريفية */
        '<div class="card">' +
          '<h4 style="margin:0 0 12px;">🎬 مكتبة الفيديوهات التعريفية وشرح النظام</h4>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">' +
            TRAINING_VIDEOS.map(function (v) {
              return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;background:#f8fafc;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><span class="badge badge-blue">▶ فيديو شرح</span><small style="color:#64748b;">' + v.duration + '</small></div>' +
                '<div style="font-weight:800;font-size:.9rem;margin-bottom:6px;">' + v.title + '</div>' +
                '<div style="font-size:.8rem;color:#64748b;margin-bottom:10px;">' + v.desc + '</div>' +
                '<a href="' + v.url + '" target="_blank" class="btn btn-primary" style="width:100%;font-size:.8rem;text-decoration:none;">مشاهدة الشرح ↗</a>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';

      document.getElementById('tkSendBtn').onclick = function () {
        var msg = document.getElementById('tkMsg').value.trim();
        if (!msg) return;
        var ticket = {
          id: 'TK-' + Math.floor(1000 + Math.random() * 9000),
          company: d.settings.companyName,
          supportId: info.supportId,
          phone: d.settings.phone || '-',
          date: new Date().toLocaleString('ar-EG'),
          cat: document.getElementById('tkCat').value,
          msg: msg,
          status: 'قيد المراجعة'
        };
        d.supportTickets.unshift(ticket);
        app.saveDB();

        // إرسال التذكرة لسجل المنصة المركزي ليراها الأدمن الرئيسي فوراً
        var allTickets = JSON.parse(localStorage.getItem('korvexa_platform_tickets') || '[]');
        allTickets.unshift(ticket);
        localStorage.setItem('korvexa_platform_tickets', JSON.stringify(allTickets));

        app.navigate('support_center');
      };
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSupportSystem);
  else initSupportSystem();
  setTimeout(initSupportSystem, 150);
    // تفعيل شاشات الإعدادات المتقدمة (طرق الدفع + SMTP + سجل الدخول للمستخدمين)
  function patchSystemSettingsPages() {
    var app = window.Korvexa;
    if (!app || app._sysPagesPatched) return;
    app._sysPagesPatched = true;

    var origSys = app.renderSystemSettingsPage.bind(app);
    app.renderSystemSettingsPage = function (container, routeId) {
      var s = app.db.settings;

      if (routeId === 'sys_payment_methods') {
        s.paymentMethods = s.paymentMethods || ['نقدي (Cash)', 'تحويل بنكي', 'فيزا / ماستركارد', 'شيك بنكي', 'آجل على الحساب'];
        container.innerHTML =
          '<div class="page-header"><h2 class="page-title">💳 إدارة طرق الدفع المعتمدة</h2></div>' +
          '<div class="card">' +
            '<div style="display:flex;gap:8px;margin-bottom:14px;">' +
              '<input id="pmNewInp" class="form-control" placeholder="أضف طريقة دفع جديدة (مثال: إنستاباي / فودافون كاش)">' +
              '<button type="button" id="pmAddBtn" class="btn btn-primary">+ إضافة طريقة دفع</button>' +
            '</div>' +
            '<table class="kv-table"><thead><tr><th>م</th><th>طريقة الدفع</th><th>الحالة</th><th>حذف</th></tr></thead><tbody>' +
              s.paymentMethods.map(function (m, i) {
                return '<tr><td>' + (i + 1) + '</td><td><b>' + m + '</b></td><td><span class="badge badge-green">مفعّلة</span></td>' +
                  '<td><button type="button" class="btn btn-danger" style="padding:3px 9px;" data-delpm="' + i + '">🗑️</button></td></tr>';
              }).join('') +
            '</tbody></table>' +
          '</div>';
        document.getElementById('pmAddBtn').onclick = function () {
          var v = document.getElementById('pmNewInp').value.trim();
          if (!v) return;
          s.paymentMethods.push(v);
          app.saveDB();
          app.navigate('sys_payment_methods');
        };
        container.querySelectorAll('[data-delpm]').forEach(function (b) {
          b.onclick = function () {
            s.paymentMethods.splice(Number(b.getAttribute('data-delpm')), 1);
            app.saveDB();
            app.navigate('sys_payment_methods');
          };
        });
        return;
      }

      if (routeId === 'sys_smtp') {
        var sm = s.smtp || { host: '', port: '587', user: '', pass: '' };
        container.innerHTML =
          '<div class="page-header"><h2 class="page-title">✉️ إعدادات خادم البريد الإلكتروني (SMTP)</h2></div>' +
          '<div class="card">' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
              '<div class="form-group"><label>خادم البريد (SMTP Host)</label><input id="smHost" class="form-control" value="' + (sm.host || '') + '" placeholder="gmail.com"></div>' +
              '<div class="form-group"><label>المنفذ (Port)</label><input id="smPort" class="form-control" value="' + (sm.port || '587') + '"></div>' +
              '<div class="form-group"><label>البريد الإلكتروني المرسل</label><input id="smUser" class="form-control" value="' + (sm.user || '') + '"></div>' +
              '<div class="form-group"><label>كلمة مرور التطبيق (App Password)</label><input id="smPass" type="password" class="form-control" value="' + (sm.pass || '') + '"></div>' +
            '</div>' +
            '<button type="button" id="btnSaveSmtp" class="btn btn-primary">💾 حفظ إعدادات SMTP</button>' +
          '</div>';
        document.getElementById('btnSaveSmtp').onclick = function () {
          s.smtp = {
            host: document.getElementById('smHost').value.trim(),
            port: document.getElementById('smPort').value.trim(),
            user: document.getElementById('smUser').value.trim(),
            pass: document.getElementById('smPass').value.trim()
          };
          app.saveDB();
        };
        return;
      }

      if (routeId === 'sys_login_logs') {
        var logs = app.db.loginLogs || [];
        container.innerHTML =
          '<div class="page-header"><h2 class="page-title">🛡️ سجل دخول المستخدمين للنظام</h2></div>' +
          '<div class="card">' +
            '<table class="kv-table"><thead><tr><th>المستخدم</th><th>الشركة</th><th>تاريخ ووقت الدخول</th></tr></thead><tbody>' +
              (logs.length ? logs.map(function (l) {
                return '<tr><td><b>' + l.user + '</b></td><td>' + l.tenant + '</td><td>' + l.time + '</td></tr>';
              }).join('') : '<tr><td colspan="3" style="text-align:center;color:#64748b;padding:20px;">لا توجد سجلات دخول سابقة.</td></tr>') +
            '</tbody></table>' +
          '</div>';
        return;
      }

      origSys(container, routeId);
    };
  }
  setTimeout(patchSystemSettingsPages, 200);
  // إدارة طرق الدفع مع خيار المرونة للمستخدم (ربط تلقائي بخزينة/بنك أو اختيار حر عند كل حركة)
  function initPaymentTreasuryMapping() {
    var app = window.Korvexa;
    if (!app || app._payMapPatched) return;
    app._payMapPatched = true;

    function getMappedPayments(s) {
      var list = s.paymentMethods || [];
      if (!list.length || typeof list[0] === 'string') {
        s.paymentMethods = [
          { name: 'نقدي (Cash)', autoLink: true, accountCode: '1101', treasuryName: 'الخزينة الرئيسية' },
          { name: 'تحويل بنكي', autoLink: false, accountCode: '', treasuryName: 'يُحدد عند الحركة' },
          { name: 'فيزا / ماستركارد', autoLink: true, accountCode: '1102', treasuryName: 'البنك والحسابات الجارية' },
          { name: 'إنستاباي / محفظة إلكترونية', autoLink: false, accountCode: '', treasuryName: 'يُحدد عند الحركة' },
          { name: 'آجل على الحساب', autoLink: true, accountCode: '1103', treasuryName: 'ذمم العملاء' }
        ];
      }
      return s.paymentMethods;
    }

    // 1. شاشة إدارة طرق الدفع (يختار المستخدم هل يربطها تلقائياً أم يتركها حرة)
    var prevSys = app.renderSystemSettingsPage.bind(app);
    app.renderSystemSettingsPage = function (container, routeId) {
      if (routeId !== 'sys_payment_methods') {
        prevSys(container, routeId);
        return;
      }
      var s = app.db.settings;
      var methods = getMappedPayments(s);

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">💳 إدارة طرق الدفع وخيارات الربط بالخزائن</h2></div>' +
        '<div class="card">' +
          '<div style="display:grid;grid-template-columns:1.4fr 1.2fr 1.4fr auto;gap:10px;margin-bottom:14px;align-items:end;">' +
            '<div><label style="font-size:.8rem;font-weight:700;">اسم طريقة الدفع</label><input id="pmNameInp" class="form-control" placeholder="مثال: شيك / فودافون كاش"></div>' +
            '<div><label style="font-size:.8rem;font-weight:700;">نوع التوجيه</label>' +
              '<select id="pmModeSel" class="form-control">' +
                '<option value="manual">غير مربوطة (يختار المستخدم الخزينة/البنك عند الحركة)</option>' +
                '<option value="auto">ربط تلقائي بخزينة / بنك محدد</option>' +
              '</select>' +
            '</div>' +
            '<div id="pmTargetWrap" style="display:none;"><label style="font-size:.8rem;font-weight:700;">الخزينة / الحساب المرتبط</label>' +
              '<select id="pmAccSel" class="form-control">' +
                '<option value="1101|الخزينة الرئيسية">1101 — الخزينة الرئيسية</option>' +
                '<option value="1102|البنك والحسابات الجارية">1102 — البنك والحسابات الجارية</option>' +
                '<option value="1103|ذمم العملاء">1103 — آجل على حساب العميل</option>' +
              '</select>' +
            '</div>' +
            '<button type="button" id="pmSaveBtn" class="btn btn-primary">+ إضافة</button>' +
          '</div>' +
          '<table class="kv-table"><thead><tr><th>طريقة الدفع</th><th>وضع الربط</th><th>الخزينة / الحساب</th><th>حذف</th></tr></thead><tbody>' +
            methods.map(function (m, i) {
              var badge = m.autoLink
                ? '<span class="badge badge-green">ربط تلقائي</span>'
                : '<span class="badge badge-amber">اختيار حر عند الحركة</span>';
              return '<tr><td><b>' + m.name + '</b></td><td>' + badge + '</td><td>' + (m.autoLink ? m.treasuryName + ' (<code>' + m.accountCode + '</code>)' : 'يحدده المستخدم في الفاتورة/السند') + '</td>' +
                '<td><button type="button" class="btn btn-danger" style="padding:3px 9px;" data-rmpm="' + i + '">🗑️</button></td></tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>';

      document.getElementById('pmModeSel').onchange = function () {
        document.getElementById('pmTargetWrap').style.display = (this.value === 'auto') ? 'block' : 'none';
      };

      document.getElementById('pmSaveBtn').onclick = function () {
        var nm = document.getElementById('pmNameInp').value.trim();
        if (!nm) return;
        var isAuto = (document.getElementById('pmModeSel').value === 'auto');
        var parts = document.getElementById('pmAccSel').value.split('|');
        methods.push({
          name: nm,
          autoLink: isAuto,
          accountCode: isAuto ? parts[0] : '',
          treasuryName: isAuto ? parts[1] : 'يُحدد عند الحركة'
        });
        app.saveDB();
        app.navigate('sys_payment_methods');
      };

      container.querySelectorAll('[data-rmpm]').forEach(function (b) {
        b.onclick = function () {
          methods.splice(Number(b.getAttribute('data-rmpm')), 1);
          app.saveDB();
          app.navigate('sys_payment_methods');
        };
      });
    };

    // 2. في شاشة الفاتورة: إذا كانت طريقة الدفع غير مربوطة، يظهر للمستخدم اختيار الخزينة/البنك يدوياً
    var origNewInv = app.modules.new_invoice;
    if (typeof origNewInv === 'function') {
      app.modules.new_invoice = function (container, appRef) {
        origNewInv(container, appRef);
        var methods = getMappedPayments(appRef.db.settings);
        var paySel = document.getElementById('docPayType');
        if (!paySel) return;

        paySel.innerHTML = methods.map(function (m, idx) {
          return '<option value="' + (m.accountCode === '1103' ? 'credit' : 'cash') + '" data-midx="' + idx + '">' +
            m.name + (m.autoLink ? ' (تلقائي: ' + m.treasuryName + ')' : ' (اختر الخزينة/البنك)') + '</option>';
        }).join('');

        var manualBox = document.createElement('div');
        manualBox.id = 'manualTreasuryWrap';
        manualBox.className = 'form-group';
        manualBox.style.cssText = 'margin:0;grid-column:span 2;display:none;';
        manualBox.innerHTML =
          '<label style="color:#2563eb;">🏦 اختر الخزينة أو البنك لاستلام المبلغ:</label>' +
          '<select id="docManualAcc" class="form-control">' +
            '<option value="1101">1101 — النقدية بالخزينة الرئيسية</option>' +
            '<option value="1102">1102 — البنك والحسابات الجارية</option>' +
          '</select>';
        paySel.closest('.card').appendChild(manualBox);

        function syncManualVisibility() {
          var opt = paySel.options[paySel.selectedIndex];
          var m = methods[Number(opt.getAttribute('data-midx'))];
          manualBox.style.display = (m && !m.autoLink) ? 'block' : 'none';
        }
        paySel.addEventListener('change', syncManualVisibility);
        syncManualVisibility();

        var attachHook = function (btnId) {
          var btn = document.getElementById(btnId);
          if (!btn) return;
          var oldClick = btn.onclick;
          btn.onclick = function () {
            var opt = paySel.options[paySel.selectedIndex];
            var m = methods[Number(opt.getAttribute('data-midx'))];
            var targetCode = (m && m.autoLink) ? m.accountCode : document.getElementById('docManualAcc').value;
            if (oldClick) oldClick();
            var lastJr = appRef.db.journal && appRef.db.journal[0];
            if (lastJr && Array.isArray(lastJr.lines)) {
              lastJr.lines.forEach(function (l) {
                if (l.code === '1101' && targetCode && targetCode !== '1103') {
                  l.code = targetCode;
                  l.memo = (l.memo || '') + ' [' + (m ? m.name : '') + ']';
                }
              });
              appRef.saveDB(true);
            }
          };
        };
        attachHook('docSaveOnly');
        attachHook('docSavePrint');
      };
    }
  }
  setTimeout(initPaymentTreasuryMapping, 250);

})();

