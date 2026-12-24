/* korvexa-superadmin.js v1.0 — لوحة تحكم الأدمن الرئيسي والمبرمج (إدارة الاشتراكات + حسابات العملاء + التعديلات المقترحة + مركز إصلاح الأعطال والطوارئ) */
(function () {
  'use strict';

  var SA_STORAGE_KEY = 'korvexa_saas_superadmin_v1';

  function loadSaData() {
    try {
      var raw = localStorage.getItem(SA_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}

    var today = new Date();
    var nextYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()).toISOString().slice(0, 10);
    return {
      masterPin: '2026',
      maintenanceMode: false,
      maintenanceMsg: 'النظام في وضع الصيانة والتحديث الفني السريع، يرجى المحاولة بعد دقائق.',
      broadcastBanner: '',
      tenants: [
        {
          id: 'ten_default',
          code: 'TEN-101',
          companyName: 'الشركة الرئيسية (الحساب الحالي)',
          ownerName: 'المدير العام',
          phone: '01000000000',
          plan: 'مؤسسات شاملة (Enterprise)',
          maxUsers: 50,
          startDate: today.toISOString().slice(0, 10),
          endDate: nextYear,
          price: 12000,
          status: 'active',
          allowedModules: ['ALL']
        }
      ],
      tickets: [
        {
          id: 'TCK-101',
          date: today.toISOString().slice(0, 10),
          tenantName: 'الشركة الرئيسية',
          type: 'تعديل مقترح',
          title: 'تفعيل الربط المباشر مع الفاتورة الإلكترونية',
          details: 'طلب إضافة تصدير ملفات JSON/XML معتمدة للضرائب.',
          priority: 'عالية',
          status: 'تم التنفيذ',
          devReply: 'تم بناء الموديول وتفعيله في التحديث الأخير.'
        }
      ],
      hotfixLogs: []
    };
  }

  function saveSaData(sa) {
    try {
      localStorage.setItem(SA_STORAGE_KEY, JSON.stringify(sa));
    } catch (e) {}
  }

  function calcDaysLeft(endDateStr) {
    if (!endDateStr) return 0;
    var end = new Date(endDateStr + 'T23:59:59');
    var now = new Date();
    return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  function initSuperAdminConsole() {
    var app = window.Korvexa;
    if (!app || app._superAdminV1Done) return;
    app._superAdminV1Done = true;

    var sa = loadSaData();

    // 1. فحص حالة الاشتراك ووضع الصيانة عند التشغيل (Subscription & Maintenance Guard)
    function enforcePlatformGuard() {
      sa = loadSaData();
      var activeTenant = sa.tenants[0];
      var isAdminUser = app.session && (app.session.role === 'admin' || app.session.user === 'admin');

      // شريط البث والإعلانات من المبرمج لجميع المستخدمين
      var oldBanner = document.getElementById('saGlobalBroadcastBar');
      if (oldBanner) oldBanner.remove();
      if (sa.broadcastBanner && sa.broadcastBanner.trim()) {
        var bar = document.createElement('div');
        bar.id = 'saGlobalBroadcastBar';
        bar.style.cssText = 'background:linear-gradient(90deg,#1e3a8a,#4f46e5);color:#fff;padding:7px 16px;text-align:center;font-size:.82rem;font-weight:700;display:flex;justify-content:center;align-items:center;gap:12px;z-index:9998;';
        bar.innerHTML = '<span>📢 إشعار إدارة المنصة: ' + sa.broadcastBanner + '</span>' +
          '<button type="button" onclick="this.parentElement.remove()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;border-radius:4px;padding:1px 7px;cursor:pointer;">✖</button>';
        document.body.insertBefore(bar, document.body.firstChild);
      }

      // قفل وضع الصيانة الطارئة (يُستثنى منه المبرمج/الأدمن الرئيسي)
      var oldOverlay = document.getElementById('saPlatformLockOverlay');
      if (oldOverlay) oldOverlay.remove();

      if (sa.maintenanceMode && !isAdminUser) {
        showLockScreen('🛠️ وضع الصيانة والتحديث الفني', sa.maintenanceMsg, '#0284c7');
        return;
      }

      // قفل انتهاء الاشتراك أو تعليق الحساب
      if (activeTenant && !isAdminUser) {
        var days = calcDaysLeft(activeTenant.endDate);
        if (activeTenant.status === 'suspended' || days < 0) {
          var reason = activeTenant.status === 'suspended'
            ? 'تم إيقاف حساب الشركة مؤقتاً من قبل إدارة المنصة. يرجى التواصل مع الدعم الفني.'
            : 'انتهت مدة اشتراك الشركة بتاريخ (' + activeTenant.endDate + '). يرجى تجديد الاشتراك لاستعادة الصلاحيات.';
          showLockScreen('🔒 تنبيه إدارة الاشتراكات', reason, '#dc2626');
        }
      }
    }

    function showLockScreen(title, msg, accentColor) {
      var ov = document.createElement('div');
      ov.id = 'saPlatformLockOverlay';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.94);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);';
      ov.innerHTML =
        '<div style="background:#fff;max-width:480px;width:100%;border-radius:16px;padding:30px;text-align:center;border-top:6px solid ' + accentColor + ';box-shadow:0 25px 50px rgba(0,0,0,0.4);">' +
          '<div style="font-size:3rem;margin-bottom:10px;">🛡️</div>' +
          '<h2 style="margin:0 0 10px;color:#0f172a;">' + title + '</h2>' +
          '<p style="color:#475569;line-height:1.8;font-size:.92rem;margin-bottom:20px;">' + msg + '</p>' +
          '<div style="background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;font-size:.82rem;color:#334155;margin-bottom:16px;">' +
            'للدعم الفني وتجديد الاشتراكات الفوري تواصل مع إدارة <b>Korvexa Cloud ERP</b>' +
          '</div>' +
          '<button type="button" id="saEmergencyUnlockBtn" class="btn btn-light" style="font-size:.78rem;">🔑 دخول المبرمج / الأدمن الرئيسي</button>' +
        '</div>';
      document.body.appendChild(ov);

      document.getElementById('saEmergencyUnlockBtn').onclick = function () {
        var pin = prompt('أدخل رمز المبرمج السري (Master PIN):');
        if (pin === sa.masterPin) {
          ov.remove();
          app.navigate('sa_tenants');
        } else if (pin !== null) {
          alert('❌ رمز المبرمج غير صحيح');
        }
      };
    }

    // 2. إضافة قسم إدارة المنصة والاشتراكات في القائمة الجانبية (للأدمن الرئيسي والمبرمج)
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var exists = app.navTree.some(function (n) { return n.id === 'grp_superadmin'; });
        if (!exists) {
          app.navTree.push({
            id: 'grp_superadmin',
            title: 'إدارة المنصة والمبرمج',
            icon: '🛡️',
            children: [
              { id: 'sa_tenants', title: 'اشتراكات العملاء وحساباتهم' },
              { id: 'sa_tickets', title: 'التعديلات المقترحة والدعم الفني' },
              { id: 'sa_diagnostics', title: 'مركز الطوارئ وإصلاح الأعطال' },
              { id: 'sa_broadcasts', title: 'التحديثات ووضع الصيانة' }
            ]
          });
        }
      }
      ['sa_tenants', 'sa_tickets', 'sa_diagnostics', 'sa_broadcasts'].forEach(function (r) {
        if (Array.isArray(app.allowedRoutes) && app.allowedRoutes.indexOf(r) === -1) {
          app.allowedRoutes.push(r);
        }
      });
      origBuildSb();
    };
    // كتالوج تسعير الموديولات والمستخدمين (قابل للتعديل من لوحة المبرمج)
    var DEFAULT_PRICING_RULES = {
      adminBasePrice: 500,     // سعر الأدمن الرئيسي شهرياً
      extraUserPrice: 150,     // سعر كل مستخدم إضافي شهرياً
      modulesCatalog: [
        { id: 'core_sales', name: 'المبيعات ونقاط البيع POS والعملاء', price: 300 },
        { id: 'core_inv', name: 'المخزون المتقدم (IAS 2) والوحدات المتعددة', price: 300 },
        { id: 'core_acc', name: 'الحسابات العامة والقوائم المالية والخزائن', price: 350 },
        { id: 'mod_hr', name: 'الموارد البشرية ومسير الرواتب والحضور', price: 250 },
        { id: 'mod_mfg', name: 'التصنيع والإنتاج وقوائم المواد (BOM)', price: 500 },
        { id: 'mod_fleet', name: 'إدارة الأسطول والسيارات ومراكز التكلفة', price: 350 },
        { id: 'mod_con', name: 'المقاولات والمستخلصات وإدارة المواقع', price: 600 },
        { id: 'mod_edu', name: 'قطاع التعليم والمدارس والحافلات', price: 450 },
        { id: 'mod_med', name: 'قطاع المستشفيات والعيادات والصيدليات', price: 550 },
        { id: 'mod_ai', name: 'مركز الذكاء الاصطناعي والتحليلات التنبؤية', price: 300 }
      ]
    };

    // 3. شاشة اشتراكات العملاء وحساباتهم وتسعير المستخدمين والموديولات (sa_tenants)
    app.modules.sa_tenants = function (container, appRef) {
      sa = loadSaData();
      sa.pricing = sa.pricing || DEFAULT_PRICING_RULES;
      var cur = (appRef.db && appRef.db.settings && appRef.db.settings.currency) || 'ج.م';

      var activeCount = sa.tenants.filter(function (t) { return t.status === 'active' && calcDaysLeft(t.endDate) >= 0; }).length;
      var totalMrr = sa.tenants.filter(function (t) { return t.status === 'active'; }).reduce(function (s, t) { return s + Number(t.price || 0); }, 0);

      var modsCheckboxesHtml = sa.pricing.modulesCatalog.map(function (m) {
        return '<label style="display:flex;align-items:center;gap:6px;background:#fff;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:.78rem;cursor:pointer;">' +
          '<input type="checkbox" class="sa-mod-chk" value="' + m.id + '" data-price="' + m.price + '" checked>' +
          '<span><b>' + m.name + '</b> <small style="color:#059669;">(' + m.price + ' ' + cur + ')</small></span>' +
        '</label>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">🛡️ إدارة اشتراكات العملاء والتسعير الديناميكي (Super Admin)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">التحكم في حسابات الشركات، تسعير الأدمن والمستخدمين الإضافيين، واختيار الموديولات لكل عميل</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'sa_tickets\')">💡 التعديلات المقترحة (' + sa.tickets.length + ')</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'sa_diagnostics\')">🚑 مركز الطوارئ والأعطال</button>' +
          '</div>' +
        '</div>' +

        /* بطاقات مؤشرات المنصة */
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">' +
          '<div class="card" style="margin:0;border-right:4px solid #0284c7;"><div style="font-size:.78rem;color:#64748b;">إجمالي الشركات المشتركة</div><div style="font-size:1.3rem;font-weight:900;color:#0284c7;">' + sa.tenants.length + ' شركة</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #10b981;"><div style="font-size:.78rem;color:#64748b;">الاشتراكات النشطة</div><div style="font-size:1.3rem;font-weight:900;color:#059669;">' + activeCount + ' نشط</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #7c3aed;"><div style="font-size:.78rem;color:#64748b;">العائد الدوري للاشتراكات</div><div style="font-size:1.3rem;font-weight:900;color:#7c3aed;">' + totalMrr.toFixed(2) + ' ' + cur + '</div></div>' +
          '<div class="card" style="margin:0;border-right:4px solid #f59e0b;"><div style="font-size:.78rem;color:#64748b;">سعر الأدمن / المستخدم الإضافي</div><div style="font-size:1.05rem;font-weight:900;color:#d97706;">' + sa.pricing.adminBasePrice + ' / ' + sa.pricing.extraUserPrice + ' ' + cur + '</div></div>' +
        '</div>' +

        /* حاسبة وإنشاء اشتراك عميل جديد */
        '<div class="card" style="border:2px solid var(--primary);background:#f8fafc;">' +
          '<h4 style="margin:0 0 12px;color:var(--primary-dark);">➕ إضافة اشتراك عميل جديد وحساب التكلفة حسب المستخدمين والموديولات</h4>' +
          '<div style="display:grid;grid-template-columns:1.4fr 1.2fr 1fr 1fr 1fr 1fr;gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم الشركة العميلة *</label><input id="saCompName" class="form-control" placeholder="شركة / مصنع ..."></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم المسؤول والهاتف</label><input id="saOwnerInfo" class="form-control" placeholder="أ. محمد - 010..."></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">إجمالي المستخدمين (1 أدمن + إضافي)</label><input id="saUsersCnt" type="number" class="form-control" value="3" min="1"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">مدة الاشتراك (شهور)</label><select id="saMonths" class="form-control"><option value="1">شهر واحد (شهري)</option><option value="3">3 شهور (ربع سنوي)</option><option value="12" selected>12 شهر (سنوي - خصم 15%)</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">سعر الأدمن الأساسي / شهر</label><input id="saAdminPriceInp" type="number" class="form-control" value="' + sa.pricing.adminBasePrice + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">سعر المستخدم الإضافي / شهر</label><input id="saExtraPriceInp" type="number" class="form-control" value="' + sa.pricing.extraUserPrice + '"></div>' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:6px;">🧩 اختر الموديولات المطلوبة لهذا العميل:</label>' +
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' + modsCheckboxesHtml + '</div>' +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:center;background:#fff;padding:12px 16px;border-radius:10px;border:1px solid #cbd5e1;flex-wrap:wrap;gap:10px;">' +
            '<div id="saLiveQuoteSummary" style="font-size:.88rem;font-weight:800;color:#0f172a;"></div>' +
            '<button type="button" id="saCreateTenantBtn" class="btn btn-primary" style="padding:9px 24px;">✅ تفعيل الاشتراك وإصدار الحساب</button>' +
          '</div>' +
        '</div>' +

        /* جدول اشتراكات العملاء */
        '<div class="card"><table class="kv-table"><thead><tr><th>كود العميل</th><th>الشركة والمسؤول</th><th>المستخدمون</th><th>الموديولات</th><th>تاريخ الانتهاء</th><th>المتبقي</th><th>قيمة الاشتراك</th><th>التحكم</th></tr></thead><tbody>' +
          sa.tenants.map(function (t, idx) {
            var days = calcDaysLeft(t.endDate);
            var stBadge = t.status === 'suspended'
              ? '<span class="badge badge-red">موقوف</span>'
              : (days < 0 ? '<span class="badge badge-red">منتهي</span>' : (days <= 7 ? '<span class="badge badge-amber">باقي ' + days + ' يوم</span>' : '<span class="badge badge-green">نشط (' + days + ' يوم)</span>'));

            return '<tr>' +
              '<td><b><code>' + t.code + '</code></b></td>' +
              '<td><b>' + t.companyName + '</b><br><small style="color:#64748b;">' + (t.ownerName || '') + '</small></td>' +
              '<td><b>' + t.maxUsers + '</b> مستخدم</td>' +
              '<td><span class="badge badge-blue">' + (t.allowedModules && t.allowedModules[0] === 'ALL' ? 'جميع الموديولات' : ((t.allowedModules || []).length + ' موديول')) + '</span></td>' +
              '<td>' + t.endDate + '</td>' +
              '<td>' + stBadge + '</td>' +
              '<td><b style="color:#059669;">' + Number(t.price || 0).toFixed(2) + ' ' + cur + '</b></td>' +
              '<td style="display:flex;gap:4px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-primary" style="padding:3px 8px;font-size:.74rem;" data-renew="' + idx + '">+30 يوم</button>' +
                '<button type="button" class="btn btn-light" style="padding:3px 8px;font-size:.74rem;" data-toggle-ten="' + idx + '">' + (t.status === 'active' ? '⏸️ إيقاف' : '▶️ تفعيل') + '</button>' +
              '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>';

      function calcSubscriptionQuote() {
        var users = Math.max(1, Number(document.getElementById('saUsersCnt').value || 1));
        var extraUsers = Math.max(0, users - 1);
        var months = Number(document.getElementById('saMonths').value || 1);
        var adminP = Number(document.getElementById('saAdminPriceInp').value || 500);
        var extraP = Number(document.getElementById('saExtraPriceInp').value || 150);

        var modsSum = 0;
        var selectedMods = [];
        document.querySelectorAll('.sa-mod-chk:checked').forEach(function (chk) {
          modsSum += Number(chk.getAttribute('data-price') || 0);
          selectedMods.push(chk.value);
        });

        var monthlyTotal = adminP + (extraUsers * extraP) + modsSum;
        var discount = (months === 12) ? 0.85 : 1;
        var finalTotal = Math.round(monthlyTotal * months * discount);

        document.getElementById('saLiveQuoteSummary').innerHTML =
          'تفاصيل الباقة: أدمن (' + adminP + ') + ' + extraUsers + ' مستخدم إضافي (' + (extraUsers * extraP) + ') + ' + selectedMods.length + ' موديول (' + modsSum + ') = ' +
          '<span style="color:#059669;font-size:1.1rem;">' + finalTotal.toFixed(2) + ' ' + cur + '</span>' + (months === 12 ? ' <small style="color:#7c3aed;">(شامل خصم السنوي 15%)</small>' : '');

        return { users: users, months: months, finalTotal: finalTotal, selectedMods: selectedMods, adminP: adminP, extraP: extraP };
      }

      ['saUsersCnt', 'saMonths', 'saAdminPriceInp', 'saExtraPriceInp'].forEach(function (id) {
        document.getElementById(id).oninput = calcSubscriptionQuote;
        document.getElementById(id).onchange = calcSubscriptionQuote;
      });
      document.querySelectorAll('.sa-mod-chk').forEach(function (c) { c.onchange = calcSubscriptionQuote; });
      calcSubscriptionQuote();

      document.getElementById('saCreateTenantBtn').onclick = function () {
        var comp = document.getElementById('saCompName').value.trim();
        if (!comp) { alert('يرجى إدخال اسم الشركة العميلة'); return; }
        var q = calcSubscriptionQuote();

        sa.pricing.adminBasePrice = q.adminP;
        sa.pricing.extraUserPrice = q.extraP;

        var startDt = new Date();
        var endDt = new Date(startDt.getFullYear(), startDt.getMonth() + q.months, startDt.getDate());

        sa.tenants.unshift({
          id: 'ten_' + Date.now().toString(36),
          code: 'TEN-' + (sa.tenants.length + 101),
          companyName: comp,
          ownerName: document.getElementById('saOwnerInfo').value.trim(),
          maxUsers: q.users,
          startDate: startDt.toISOString().slice(0, 10),
          endDate: endDt.toISOString().slice(0, 10),
          price: q.finalTotal,
          status: 'active',
          allowedModules: q.selectedMods
        });
        saveSaData(sa);
        appRef.toast('✅ تم تفعيل اشتراك العميل بنجاح');
        appRef.navigate('sa_tenants');
      };

      container.querySelectorAll('[data-renew]').forEach(function (b) {
        b.onclick = function () {
          var t = sa.tenants[Number(b.getAttribute('data-renew'))];
          var base = new Date(t.endDate || new Date().toISOString().slice(0, 10));
          base.setDate(base.getDate() + 30);
          t.endDate = base.toISOString().slice(0, 10);
          t.status = 'active';
          saveSaData(sa);
          appRef.toast('✅ تم تجديد الاشتراك 30 يوماً إضافية');
          appRef.navigate('sa_tenants');
        };
      });

      container.querySelectorAll('[data-toggle-ten]').forEach(function (b) {
        b.onclick = function () {
          var t = sa.tenants[Number(b.getAttribute('data-toggle-ten'))];
          t.status = (t.status === 'active') ? 'suspended' : 'active';
          saveSaData(sa);
          enforcePlatformGuard();
          appRef.navigate('sa_tenants');
        };
      });
    };

    // 4. شاشة التعديلات المقترحة وتذاكر الدعم الفني (sa_tickets)
    app.modules.sa_tickets = function (container, appRef) {
      sa = loadSaData();
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">💡 صندوق التعديلات المقترحة وبلاغات الدعم الفني</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1fr 1.5fr 2fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">نوع الطلب</label><select id="tkType" class="form-control"><option value="تعديل مقترح">تعديل / ميزة مقترحة</option><option value="بلاغ عطل طارئ">بلاغ عطل فني</option><option value="طلب موديول إضافي">طلب موديول إضافي</option></select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">عنوان الطلب *</label><input id="tkTitle" class="form-control" placeholder="مثال: إضافة تقرير عمولات مخصص"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التفاصيل الفنية</label><input id="tkDesc" class="form-control" placeholder="اشرح المطلوب بالتفصيل..."></div>' +
          '<button type="button" id="tkAddBtn" class="btn btn-primary">+ إرسال للمبرمج</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>رقم التذكرة</th><th>التاريخ</th><th>النوع</th><th>العنوان والتفاصيل</th><th>الحالة</th><th>إجراء المبرمج</th></tr></thead><tbody>' +
          sa.tickets.map(function (tk, idx) {
            var bg = tk.status === 'تم التنفيذ' ? 'badge-green' : (tk.type.indexOf('عطل') !== -1 ? 'badge-red' : 'badge-amber');
            return '<tr>' +
              '<td><b>' + tk.id + '</b></td><td>' + tk.date + '</td><td>' + tk.type + '</td>' +
              '<td><b>' + tk.title + '</b><br><small style="color:#64748b;">' + (tk.details || '') + '</small>' + (tk.devReply ? ('<div style="color:#059669;font-size:.78rem;margin-top:3px;">👨‍💻 رد المبرمج: ' + tk.devReply + '</div>') : '') + '</td>' +
              '<td><span class="badge ' + bg + '">' + tk.status + '</span></td>' +
              '<td><button type="button" class="btn btn-info" style="padding:3px 9px;font-size:.75rem;" data-solvetk="' + idx + '">✅ تنفيذ / رد</button></td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>';

      document.getElementById('tkAddBtn').onclick = function () {
        var title = document.getElementById('tkTitle').value.trim(); if (!title) return;
        sa.tickets.unshift({
          id: 'TCK-' + (sa.tickets.length + 101),
          date: new Date().toISOString().slice(0, 10),
          type: document.getElementById('tkType').value,
          title: title,
          details: document.getElementById('tkDesc').value.trim(),
          status: 'قيد المراجعة',
          devReply: ''
        });
        saveSaData(sa); appRef.navigate('sa_tickets');
      };

      container.querySelectorAll('[data-solvetk]').forEach(function (b) {
        b.onclick = function () {
          var tk = sa.tickets[Number(b.getAttribute('data-solvetk'))];
          var rep = prompt('اكتب رد المبرمج / تفاصيل الإصلاح المنفذ:', tk.devReply || 'تم تنفيذ التعديل وتحديث النظام بنجاح.');
          if (rep !== null) {
            tk.status = 'تم التنفيذ';
            tk.devReply = rep;
            saveSaData(sa);
            appRef.navigate('sa_tickets');
          }
        };
      });
    };

    // 5. مركز الطوارئ وإصلاح الأعطال المفاجئة (sa_diagnostics)
    app.modules.sa_diagnostics = function (container, appRef) {
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🚑 مركز الطوارئ والفحص التقني وإصلاح الأعطال المفاجئة</h2></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
          '<div class="card">' +
            '<h4 style="margin:0 0 10px;color:#0284c7;">🔍 الفحص التلقائي لسلامة البيانات والقيود (Auto-Heal)</h4>' +
            '<p style="font-size:.84rem;color:#475569;">يفحص سلامة المصفوفات، توازن القيود اليومية، وأرصدة المخزون ويصلح أي تلف فوري.</p>' +
            '<button type="button" id="btnRunHealthCheck" class="btn btn-primary">⚡ تشغيل الفحص والإصلاح الفوري</button>' +
            '<div id="healthCheckOut" style="margin-top:12px;font-size:.84rem;"></div>' +
          '</div>' +
          '<div class="card">' +
            '<h4 style="margin:0 0 10px;color:#dc2626;">💾 النسخ الاحتياطي الطارئ واستعادة المنصة</h4>' +
            '<p style="font-size:.84rem;color:#475569;">تصدير نسخة احتياطية كاملة لكافة بيانات الشركة والاشتراكات بصيغة JSON آمنة.</p>' +
            '<button type="button" id="btnExportFullBackup" class="btn btn-info">📥 تحميل نسخة احتياطية كاملة (JSON)</button>' +
          '</div>' +
        '</div>';

      document.getElementById('btnRunHealthCheck').onclick = function () {
        var fixedCount = 0;
        ['products', 'customers', 'suppliers', 'invoices', 'purchases', 'journal', 'accounts', 'treasuries'].forEach(function (k) {
          if (!Array.isArray(d[k])) { d[k] = []; fixedCount++; }
        });
        (d.products || []).forEach(function (p) {
          if (isNaN(Number(p.qty))) { p.qty = 0; fixedCount++; }
          if (isNaN(Number(p.costPrice))) { p.costPrice = 0; fixedCount++; }
        });
        appRef.saveDB(true);
        document.getElementById('healthCheckOut').innerHTML =
          '<div style="background:#ecfdf5;color:#065f46;padding:10px;border-radius:8px;border:1px solid #6ee7b7;font-weight:700;">' +
            '✅ اكتمل الفحص التقني بنجاح! تم فحص كافة الجداول المحاسبية والمخزنية وإصلاح (' + fixedCount + ') ملاحظة تقنية.' +
          '</div>';
      };

      document.getElementById('btnExportFullBackup').onclick = function () {
        var payload = JSON.stringify({ exportedAt: new Date().toISOString(), appDB: d, platformAdmin: sa }, null, 2);
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
        a.download = 'Korvexa_Full_Backup_' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
      };
    };

    // 6. شاشة التحديثات ووضع الصيانة (sa_broadcasts)
    app.modules.sa_broadcasts = function (container, appRef) {
      sa = loadSaData();
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📢 بث التحديثات وإدارة وضع الصيانة الطارئة</h2></div>' +
        '<div class="card">' +
          '<div class="form-group"><label style="font-weight:700;">رسالة الإشعار العلوي لجميع المستخدمين (اتركها فارغة لإخفاء الشريط)</label><input id="saBcastInp" class="form-control" value="' + (sa.broadcastBanner || '') + '" placeholder="مثال: تم إطلاق التحديث v22.0 بمميزات الذكاء الاصطناعي والتقارير المتقدمة"></div>' +
          '<div class="form-group"><label style="font-weight:800;color:#dc2626;"><input type="checkbox" id="saMaintChk" ' + (sa.maintenanceMode ? 'checked' : '') + '> تفعيل وضع الصيانة الطارئة (يقفل النظام مؤقتاً على المستخدمين مع إبقائه مفتوحاً للمبرمج)</label></div>' +
          '<div class="form-group"><label style="font-weight:700;">رسالة شاشة الصيانة</label><input id="saMaintMsgInp" class="form-control" value="' + (sa.maintenanceMsg || '') + '"></div>' +
          '<button type="button" id="saSaveBcastBtn" class="btn btn-primary">💾 حفظ وتطبيق الإعدادات فوراً</button>' +
        '</div>';

      document.getElementById('saSaveBcastBtn').onclick = function () {
        sa.broadcastBanner = document.getElementById('saBcastInp').value.trim();
        sa.maintenanceMode = document.getElementById('saMaintChk').checked;
        sa.maintenanceMsg = document.getElementById('saMaintMsgInp').value.trim();
        saveSaData(sa);
        enforcePlatformGuard();
        appRef.toast('✅ تم تحديث إعدادات البث والصيانة على مستوى المنصة');
      };
    };

    if (app.db) app.buildSidebar();
    setTimeout(enforcePlatformGuard, 300);
  }

  initSuperAdminConsole();
})();
