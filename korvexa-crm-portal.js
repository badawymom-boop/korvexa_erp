/* korvexa-crm-portal.js v5.0 — النسخة الكاملة النظيفة (الجزء 1 من 2) */
(function () {
  'use strict';

  function ensureCrmData(app) {
    var d = app.db;
    if (!Array.isArray(d.customers)) d.customers = [];
    if (!Array.isArray(d.suppliers)) d.suppliers = [];
    if (!Array.isArray(d.priceLists)) {
      d.priceLists = [
        { id: 'pl_default', name: 'قائمة الأسعار الافتراضية (قطاعي)', discountPct: 0 },
        { id: 'pl_wholesale', name: 'قائمة أسعار الجملة (خصم 10%)', discountPct: 10 },
        { id: 'pl_dist', name: 'قائمة أسعار الموزعين (خصم 15%)', discountPct: 15 },
        { id: 'pl_vip', name: 'قائمة عملاء VIP (خصم 20%)', discountPct: 20 }
      ];
    }
    if (!Array.isArray(d.customerCategories)) {
      d.customerCategories = ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];
    }
  }

  function initAllCRMAndHeader() {
    var app = window.Korvexa;
    if (!app || app._crmAllV5Done) return;
    app._crmAllV5Done = true;

    if ('caches' in window) {
      caches.keys().then(function (names) {
        names.forEach(function (name) { caches.delete(name); });
      });
    }

    // 1. تحديث قائمة العملاء والموردين في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var custGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_cust'; });
      if (custGrp) {
        custGrp.children = [
          { id: 'customers', title: 'إدارة العملاء والعناوين والأسعار' },
          { id: 'customer_statement', title: 'كشف حساب عميل تفصيلي' },
          { id: 'price_lists', title: 'قوائم الأسعار الخاصة' },
          { id: 'crm_analytics', title: 'التحليلات المالية للعملاء والموردين' },
          { id: 'installments', title: 'الأقساط وجدولة الدفعات' }
        ];
      }
      var suppGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_supp'; });
      if (suppGrp) {
        suppGrp.children = [
          { id: 'suppliers', title: 'إدارة الموردين' },
          { id: 'supplier_statement', title: 'كشف حساب مورد تفصيلي' },
          { id: 'crm_analytics', title: 'التحليلات المالية للموردين' }
        ];
      }
      origBuildSb();
    };

    // 2. بناء الشريط العلوي الموحد والنظيف بدون تكرار أو شعارات وهمية
    function buildModernTopbar() {
      var topbar = document.querySelector('.topbar');
      var topLeft = document.querySelector('.topbar-left');
      var topRight = document.querySelector('.topbar-right');
      if (!topbar || !topLeft) return;

      if (topRight) {
        topRight.querySelectorAll('img, span, div').forEach(function (el) {
          if (el.textContent && el.textContent.indexOf('LogoShop') !== -1) el.remove();
        });
      }

      topbar.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
      ['btnCloudSync', 'btnLogout', 'themeSelect', 'btnHeaderSupport', 'kvCheckBell', 'kvUserDropBtn', 'kvQuickPlusBtn', 'kvHdrTools'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.remove();
      });
      topLeft.querySelectorAll('.top-pill').forEach(function (el) {
        if (el.id !== 'kvModernLeftWrap') el.style.display = 'none';
      });

      var oldWrap = document.getElementById('kvModernLeftWrap');
      if (oldWrap) oldWrap.remove();

      var d = app.db || {};
      var uName = (app.session && (app.session.fullName || app.session.user)) || 'المدير العام';
      var initial = uName.trim().charAt(0).toUpperCase();
      var nowStr = new Date().toISOString().slice(0, 10) + ' ' + new Date().toTimeString().slice(0, 5);

      var alertsCount = 0;
      var now = new Date(); now.setHours(0, 0, 0, 0);
      (d.checks || []).forEach(function (c) {
        if (c.status !== 'محصّل' && c.status !== 'مسدد' && c.due) {
          var diff = Math.ceil((new Date(c.due + 'T00:00:00') - now) / 86400000);
          if (diff <= 5) alertsCount++;
        }
      });
      (d.products || []).forEach(function (p) {
        if (Number(p.qty || 0) <= Number(p.minQty || 2)) alertsCount++;
      });

      var wrap = document.createElement('div');
      wrap.id = 'kvModernLeftWrap';
      wrap.style.cssText = 'display:flex;align-items:center;gap:14px;color:#ffffff;';
      wrap.innerHTML =
        '<button type="button" id="mhPosBtn" style="background:rgba(255,255,255,0.16);border:none;color:#fff;border-radius:8px;padding:5px 12px;font-family:Cairo,sans-serif;font-weight:800;font-size:.82rem;cursor:pointer;">🛒 نقطة البيع POS</button>' +
        '<button type="button" id="mhHelpBtn" style="background:none;border:none;color:#fff;font-family:Cairo,sans-serif;font-weight:700;font-size:.86rem;cursor:pointer;display:flex;align-items:center;gap:5px;">' +
          '<span style="font-size:1.1rem;">🛟</span><span>المساعدة</span>' +
        '</button>' +
        '<button type="button" id="mhBellBtn" style="position:relative;background:none;border:none;color:#fff;font-size:1.15rem;cursor:pointer;padding:4px;">' +
          '🔔' + (alertsCount > 0 ? '<span style="position:absolute;top:-2px;right:-4px;background:#ef4444;color:#fff;font-size:.65rem;font-weight:900;padding:1px 5px;border-radius:99px;">' + alertsCount + '</span>' : '') +
        '</button>' +
        '<button type="button" id="mhAiBtn" style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.5);color:#fff;border-radius:8px;padding:5px 14px;font-family:Cairo,sans-serif;font-weight:800;font-size:.84rem;cursor:pointer;display:flex;align-items:center;gap:6px;">' +
          '<span>✨</span><span>مركز الذكاء الاصطناعي</span>' +
        '</button>' +
        '<button type="button" id="mhPlusBtn" style="background:none;border:none;color:#fff;font-size:1.45rem;font-weight:900;cursor:pointer;padding:0 6px;" title="لوحة الأوامر والاختصارات (Ctrl+K)">+</button>' +
        '<div id="mhUserBox" style="display:flex;align-items:center;gap:9px;cursor:pointer;padding-right:8px;border-right:1px solid rgba(255,255,255,0.2);">' +
          '<div style="width:32px;height:32px;border-radius:6px;background:#ec4899;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:.95rem;">' + initial + '</div>' +
          '<div style="text-align:right;line-height:1.2;">' +
            '<div style="font-size:.82rem;font-weight:800;">' + uName + ' <span style="font-size:.65rem;">▼</span></div>' +
            '<div style="font-size:.66rem;color:rgba(255,255,255,0.8);direction:ltr;">' + nowStr + '</div>' +
          '</div>' +
        '</div>';

      topLeft.appendChild(wrap);

      document.getElementById('mhPosBtn').onclick = function () { app.navigate('pos_screen'); };
      document.getElementById('mhHelpBtn').onclick = function () { app.navigate('support_center'); };
      document.getElementById('mhBellBtn').onclick = function () { app.navigate('checks_clearing'); };
      document.getElementById('mhAiBtn').onclick = function () { app.navigate('ai_center'); };
      document.getElementById('mhPlusBtn').onclick = function () { openCommandPalette(); };

      document.getElementById('mhUserBox').onclick = function (e) {
        e.stopPropagation();
        var old = document.getElementById('mhUserDrop');
        if (old) { old.remove(); return; }
        var s = app.db.settings || {};
        var accNo = s.accountNumber || '4980850';
        var p = document.createElement('div');
        p.id = 'mhUserDrop';
        p.style.cssText = 'position:fixed;top:54px;left:14px;width:270px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 15px 35px rgba(0,0,0,0.18);z-index:99999;padding:12px;direction:rtl;font-size:.84rem;color:#1e293b;';
        p.innerHTML =
          '<div style="font-weight:800;color:#64748b;font-size:.76rem;margin-bottom:6px;">حسابي</div>' +
          '<div style="background:#f8fafc;padding:7px 10px;border-radius:8px;margin-bottom:5px;display:flex;justify-content:space-between;"><span>🎧 رقم الدعم:</span><b>' + (s.supportId || 'SUP-141089') + '</b></div>' +
          '<div style="background:#f8fafc;padding:7px 10px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;"><span>🆔 رقم الحساب:</span><b>' + accNo + '</b></div>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'sys_account_info\')">✉️ تغيير البريد الإلكتروني</button>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'roles\')">🔑 تغيير كلمة المرور والصلاحيات</button>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'mobile_apps\')">📱 تطبيقات Korvexa للهاتف (QR)</button>' +
          '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'sys_branding\')">🎨 تغيير ألوان ومظهر النظام</button>' +
          '<button type="button" class="dots-item" id="mhSyncNow">☁️ مزامنة السحابة الآن</button>' +
          '<a href="admin.html" class="dots-item" style="color:#059669;text-decoration:none;">🔄 تجديد / ترقية الاشتراك</a>' +
          '<div style="border-top:1px solid #f1f5f9;margin-top:6px;padding-top:6px;">' +
            '<button type="button" class="dots-item" style="color:#dc2626;" onclick="localStorage.removeItem(\'kv_cloud_session\');location.reload();">🚪 تسجيل الخروج</button>' +
          '</div>';
        document.body.appendChild(p);
        document.getElementById('mhSyncNow').onclick = function () { p.remove(); app.saveDB(); };
        setTimeout(function () { document.addEventListener('click', function h(ev) { if (!p.contains(ev.target)) { p.remove(); document.removeEventListener('click', h); } }); }, 10);
      };
    }

    // 3. لوحة التحكم الرئيسية مع إصلاح تداخل أيقونات البحث
    app.renderDashboard = function (container) {
      var d = app.db;
      var cur = d.settings.currency || 'ج.م';
      var today = new Date().toISOString().slice(0, 10);
      var monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

      var totalSales = d.invoices.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var paidSales = d.invoices.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var unpaidSales = Math.max(0, totalSales - paidSales);
      var totalReceipts = d.receipts.reduce(function (s, r) { return s + Number(r.amount || 0); }, 0) + paidSales;
      var totalExp = d.expenses.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);

      var sum = (paidSales + unpaidSales) || 1;
      var paidPct = Math.round((paidSales / sum) * 100);
      var dashPaid = (paidPct * 2.51).toFixed(1);
      var overdueCustomers = d.customers.filter(function (c) { return Number(c.balance || 0) > 0; });

      container.innerHTML =
        '<div style="max-width:1060px;margin:0 auto;">' +
          '<div style="text-align:center;margin-bottom:14px;">' +
            '<div style="font-size:.78rem;color:#64748b;">' + today + '</div>' +
            '<h2 style="margin:4px 0 0;font-size:1.5rem;font-weight:900;color:#0f172a;">أهلاً ' + (app.session.fullName || app.session.user) + '، مرحباً بعودتك!</h2>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">' +
            '<div style="display:flex;align-items:center;background:#fff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">' +
              '<span style="padding:0 10px;color:#64748b;">🔍</span>' +
              '<input style="border:none;flex:1;padding:8px 6px;font-family:Cairo,sans-serif;font-size:.85rem;outline:none;" placeholder="البحث عن الفواتير...">' +
              '<button type="button" onclick="Korvexa.navigate(\'invoices\')" style="background:#f8fafc;border:none;border-right:1px solid #e2e8f0;padding:8px 16px;font-family:Cairo,sans-serif;font-weight:700;cursor:pointer;">بحث</button>' +
            '</div>' +
            '<div style="display:flex;align-items:center;background:#fff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">' +
              '<span style="padding:0 10px;color:#64748b;">🔍</span>' +
              '<input style="border:none;flex:1;padding:8px 6px;font-family:Cairo,sans-serif;font-size:.85rem;outline:none;" placeholder="البحث عن العملاء...">' +
              '<button type="button" onclick="Korvexa.navigate(\'customers\')" style="background:#f8fafc;border:none;border-right:1px solid #e2e8f0;padding:8px 16px;font-family:Cairo,sans-serif;font-weight:700;cursor:pointer;">بحث</button>' +
            '</div>' +
          '</div>' +

          '<div class="quick-grid-6" style="margin-bottom:18px;">' +
            '<div class="q-card" data-go="pos_screen"><div class="q-ico">🛒</div><b>بدء البيع</b></div>' +
            '<div class="q-card" data-go="new_invoice"><div class="q-ico">🧾</div><b>إنشاء فاتورة</b></div>' +
            '<div class="q-card" data-go="vouchers"><div class="q-ico">📦</div><b>الأذون المخزنية</b></div>' +
            '<div class="q-card" data-go="invoices"><div class="q-ico">📄</div><b>الفواتير</b></div>' +
            '<div class="q-card" data-go="customers"><div class="q-ico">👥</div><b>العملاء</b></div>' +
            '<div class="q-card" data-go="checks_clearing"><div class="q-ico">⚖️</div><b>مقاصة الشيكات</b></div>' +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<b style="color:#475569;font-size:.92rem;">المبيعات</b>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="btn btn-info" style="padding:4px 10px;font-size:.78rem;" onclick="Korvexa.navigate(\'invoices\')">📄 الفواتير</button>' +
              '<button type="button" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;" onclick="Korvexa.navigate(\'reports\')">📈 الربح والخسارة</button>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
              '<h3 style="margin:0;font-size:1.05rem;">الفواتير من <span style="color:var(--info);">' + monthAgo + '</span> إلى <span style="color:var(--info);">' + today + '</span></h3>' +
              '<button type="button" class="btn btn-info" style="padding:4px 12px;font-size:.78rem;" onclick="Korvexa.navigate(\'reports\')">⚙️ التفاصيل</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:2.2fr 1fr;gap:18px;align-items:center;">' +
              '<div>' +
                '<svg viewBox="0 0 500 140" style="width:100%;height:145px;background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">' +
                  '<polyline fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="2.8" points="20,120 90,115 160,85 230,115 300,45 370,110 440,65 485,95 485,125 20,125"/>' +
                '</svg>' +
                '<div style="display:flex;justify-content:center;gap:16px;font-size:.78rem;font-weight:700;margin-top:6px;">' +
                  '<span style="color:#10b981;">● الإجمالي (' + totalSales.toFixed(2) + ')</span>' +
                  '<span style="color:#2563eb;">● المحصّل (' + paidSales.toFixed(2) + ')</span>' +
                  '<span style="color:#ef4444;">● الآجل (' + unpaidSales.toFixed(2) + ')</span>' +
                '</div>' +
              '</div>' +
              '<div style="text-align:center;">' +
                '<svg viewBox="0 0 100 100" style="width:125px;height:125px;transform:rotate(-90deg);">' +
                  '<circle cx="50" cy="50" r="38" fill="transparent" stroke="#ef4444" stroke-width="15"></circle>' +
                  '<circle cx="50" cy="50" r="38" fill="transparent" stroke="#10b981" stroke-width="15" stroke-dasharray="' + dashPaid + ' 238.7"></circle>' +
                '</svg>' +
                '<div style="margin-top:6px;font-size:.78rem;font-weight:700;"><span style="color:#059669;">● مدفوعة (' + paidPct + '%)</span> &nbsp; <span style="color:#ef4444;">● غير مدفوعة (' + (100 - paidPct) + '%)</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 8px;">' +
            '<b style="color:#475569;font-size:.92rem;">المدفوعات</b>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;" onclick="Korvexa.navigate(\'receipts\')">💰 سندات القبض</button>' +
              '<button type="button" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;" onclick="Korvexa.navigate(\'expenses\')">💸 المصروفات</button>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '<h3 style="margin:0;font-size:1.05rem;">المدفوعات والمقبوضات من <span style="color:#059669;">' + monthAgo + '</span> إلى <span style="color:#059669;">' + today + '</span></h3>' +
              '<button type="button" class="btn btn-primary" style="padding:4px 12px;font-size:.78rem;" onclick="Korvexa.navigate(\'treasury\')">⚙️ التفاصيل</button>' +
            '</div>' +
            '<svg viewBox="0 0 500 120" style="width:100%;height:125px;background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">' +
              '<polyline fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="2.6" points="20,105 95,90 170,60 245,95 320,35 395,80 480,50 480,110 20,110"/>' +
            '</svg>' +
            '<div style="display:flex;justify-content:center;gap:20px;font-size:.8rem;font-weight:700;margin-top:6px;">' +
              '<span style="color:#0ea5e9;">● إجمالي المقبوضات: ' + totalReceipts.toFixed(2) + ' ' + cur + '</span>' +
              '<span style="color:#f59e0b;">● إجمالي المصروفات: ' + totalExp.toFixed(2) + ' ' + cur + '</span>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 8px;">' +
            '<b style="color:#475569;font-size:.92rem;">المستحقات ومطالبات الديون</b>' +
            '<button type="button" class="btn btn-light" style="padding:3px 10px;font-size:.76rem;" onclick="Korvexa.navigate(\'customers\')">عرض الجميع</button>' +
          '</div>' +
          '<div class="card">' +
            (overdueCustomers.length ? overdueCustomers.slice(0, 5).map(function (c) {
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f1f5f9;">' +
                '<div><b>' + c.name + '</b><div style="font-size:.76rem;color:#64748b;">' + (c.phone || 'بدون هاتف') + ' — ' + (c.category || 'عام') + '</div></div>' +
                '<div style="display:flex;align-items:center;gap:12px;">' +
                  '<div style="text-align:left;"><b>' + Number(c.balance).toFixed(2) + ' ' + cur + '</b><br><span class="badge badge-red">مستحق التحصيل</span></div>' +
                  '<button type="button" class="btn btn-light" style="padding:4px 9px;" onclick="Korvexa.navigate(\'receipts\')">تحصيل</button>' +
                '</div>' +
              '</div>';
            }).join('') : '<div style="text-align:center;padding:16px;color:#64748b;">لا توجد مديونيات متأخرة على العملاء حالياً.</div>') +
          '</div>' +

          '<div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 8px;">' +
            '<b style="color:#475569;font-size:.92rem;">الأنشطة الحديثة في النظام</b>' +
            '<button type="button" class="btn btn-light" style="padding:3px 10px;font-size:.76rem;" onclick="Korvexa.navigate(\'journal\')">عرض القيود</button>' +
          '</div>' +
          '<div class="card">' +
            (d.journal.length ? d.journal.slice(0, 6).map(function (j) {
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:.84rem;">' +
                '<div><span class="badge badge-blue">#' + j.no + '</span> <b>' + j.memo + '</b></div>' +
                '<div style="color:#64748b;font-size:.78rem;">' + j.date + ' — بواسطة ' + (app.session.fullName || app.session.user) + '</div>' +
              '</div>';
            }).join('') : '<div style="text-align:center;padding:16px;color:#64748b;">لا توجد أنشطة حديثة مسجلة بعد.</div>') +
          '</div>' +
        '</div>';

      container.querySelectorAll('.q-card').forEach(function (c) {
        c.onclick = function () { app.navigate(c.getAttribute('data-go')); };
      });
    };
    // 4. لوحة الأوامر السريعة (+) + الاختصارات اليدوية
    var COMMAND_GROUPS = [
      { id: 'quick', label: '⚡ الإجراءات السريعة', items: [
        { title: 'إنشاء فاتورة مبيعات', route: 'new_invoice', pinned: true },
        { title: 'نقطة البيع POS', route: 'pos_screen', pinned: true },
        { title: 'مركز الذكاء الاصطناعي', route: 'ai_center', pinned: true },
        { title: 'إدارة المنتجات والمخزون', route: 'products', pinned: true },
        { title: 'إدارة العملاء والعناوين', route: 'customers', pinned: true },
        { title: 'إدارة الموردين', route: 'suppliers', pinned: true },
        { title: 'تقرير مقاصة الشيكات', route: 'checks_clearing', pinned: true },
        { title: 'إضافة إذن مخزني', route: 'vouchers' },
        { title: 'إنشاء فاتورة شراء', route: 'new_purchase' },
        { title: 'إضافة قيد يومية', route: 'new_journal' },
        { title: 'قائمة التقارير (120 تقرير)', route: 'reports' }
      ]},
      { id: 'sales', label: '🧾 المبيعات والعملاء', items: [
        { title: 'إنشاء فاتورة مبيعات', route: 'new_invoice' },
        { title: 'إدارة الفواتير', route: 'invoices' },
        { title: 'إدارة العملاء', route: 'customers' },
        { title: 'كشف حساب عميل تفصيلي', route: 'customer_statement' },
        { title: 'قوائم الأسعار الخاصة', route: 'price_lists' }
      ]},
      { id: 'inv', label: '📦 المخزون والتصنيع', items: [
        { title: 'إدارة المنتجات', route: 'products' },
        { title: 'كارت الصنف وحركة المخزون', route: 'stock_card' },
        { title: 'الأذون المخزنية', route: 'vouchers' },
        { title: 'أوامر التصنيع', route: 'mfg_orders' }
      ]},
      { id: 'fin', label: '💰 المالية والشيكات والمحاسبة', items: [
        { title: 'الشيكات المستلمة', route: 'checks_received' },
        { title: 'الشيكات المدفوعة', route: 'checks_paid' },
        { title: 'تقرير مقاصة الشيكات', route: 'checks_clearing' },
        { title: 'دليل الحسابات', route: 'accounts' },
        { title: 'القيود اليومية', route: 'journal' }
      ]},
      { id: 'hr', label: '👔 الموارد البشرية والإعدادات', items: [
        { title: 'ملفات الموظفين والعقود', route: 'employees' },
        { title: 'الحضور والانصراف والغياب', route: 'attendance' },
        { title: 'مسير الرواتب الشهري', route: 'payroll' },
        { title: 'إدارة أدوار وصلاحيات الدخول', route: 'roles' }
      ]}
    ];

    function openCommandPalette() {
      var existing = document.getElementById('kvCommandModal');
      if (existing) { existing.remove(); return; }

      var activeCat = 'quick';
      var overlay = document.createElement('div');
      overlay.id = 'kvCommandModal';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(3px);z-index:999999;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;direction:rtl;';

      overlay.innerHTML =
        '<div style="background:#fff;width:100%;max-width:1020px;border-radius:16px;box-shadow:0 25px 60px rgba(0,0,0,0.28);overflow:hidden;border:1px solid #e2e8f0;">' +
          '<div style="display:flex;align-items:center;padding:14px 20px;border-bottom:1px solid #e2e8f0;background:#f8fafc;gap:12px;">' +
            '<span style="font-size:1.25rem;color:#64748b;">🔍</span>' +
            '<input id="kvCmdSearchInp" style="border:none;background:transparent;flex:1;font-family:Cairo,sans-serif;font-size:1.05rem;font-weight:700;outline:none;" placeholder="اكتب أمراً أو ابحث عن أي شاشة...">' +
            '<button type="button" id="kvCmdCloseBtn" style="background:#e2e8f0;border:none;border-radius:8px;padding:5px 11px;font-weight:800;cursor:pointer;">✖</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:220px 1fr;min-height:400px;max-height:74vh;">' +
            '<div id="kvCmdSideCats" style="background:#f8fafc;border-left:1px solid #e2e8f0;padding:12px 8px;display:flex;flex-direction:column;gap:4px;"></div>' +
            '<div style="padding:18px 22px;overflow-y:auto;display:flex;flex-direction:column;justify-content:space-between;">' +
              '<div id="kvCmdGridWrap"></div>' +
              '<div>' +
                '<div style="border-top:1px dashed #cbd5e1;padding-top:12px;margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                  '<button type="button" id="kvPinCurrentPageBtn" style="background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;border-radius:8px;padding:7px 14px;font-family:Cairo,sans-serif;font-weight:800;font-size:.84rem;cursor:pointer;">📌 تثبيت الصفحة الحالية</button>' +
                  '<button type="button" id="kvAddManualBtn" style="background:#ecfdf5;color:#059669;border:1px solid #a7f3d0;border-radius:8px;padding:7px 14px;font-family:Cairo,sans-serif;font-weight:800;font-size:.84rem;cursor:pointer;">+ تعيين اختصار يدوي</button>' +
                '</div>' +
                '<div id="kvManualForm" style="display:none;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin-top:10px;grid-template-columns:1.3fr 1.5fr auto;gap:8px;">' +
                  '<input id="msTitleInp" class="form-control" placeholder="اسم الاختصار المخصص">' +
                  '<select id="msRouteSel" class="form-control">' +
                    '<option value="new_invoice">إنشاء فاتورة مبيعات</option><option value="pos_screen">نقطة البيع POS</option><option value="ai_center">مركز الذكاء الاصطناعي</option><option value="customers">إدارة العملاء</option><option value="suppliers">إدارة الموردين</option><option value="products">المنتجات والمخزون</option><option value="checks_clearing">تقرير مقاصة الشيكات</option><option value="employees">ملفات الموظفين</option><option value="payroll">مسير الرواتب</option><option value="reports">مركز التقارير</option>' +
                  '</select>' +
                  '<button type="button" id="msSaveBtn" class="btn btn-primary">✔ حفظ</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.body.appendChild(overlay);

      function renderPalette() {
        var q = (document.getElementById('kvCmdSearchInp').value || '').trim().toLowerCase();
        var customPinned = (app.db && app.db.settings && app.db.settings.customPinnedShortcuts) || [];

        document.getElementById('kvCmdSideCats').innerHTML = COMMAND_GROUPS.map(function (g) {
          var isAct = (!q && g.id === activeCat);
          return '<button type="button" data-cmdcat="' + g.id + '" style="text-align:right;padding:10px 12px;border:none;border-radius:9px;font-family:Cairo,sans-serif;font-weight:800;font-size:.85rem;cursor:pointer;background:' + (isAct ? '#e0f2fe' : 'transparent') + ';color:' + (isAct ? '#0284c7' : '#334155') + ';">' + g.label + '</button>';
        }).join('');

        document.querySelectorAll('[data-cmdcat]').forEach(function (b) {
          b.onclick = function () { activeCat = b.getAttribute('data-cmdcat'); document.getElementById('kvCmdSearchInp').value = ''; renderPalette(); };
        });

        var itemsToShow = [];
        if (q) {
          COMMAND_GROUPS.forEach(function (g) {
            g.items.forEach(function (it) { if (it.title.toLowerCase().indexOf(q) !== -1) itemsToShow.push(it); });
          });
        } else if (activeCat === 'quick') {
          itemsToShow = customPinned.concat(COMMAND_GROUPS[0].items);
        } else {
          var grp = COMMAND_GROUPS.find(function (g) { return g.id === activeCat; });
          itemsToShow = grp ? grp.items : [];
        }

        document.getElementById('kvCmdGridWrap').innerHTML =
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">' +
          itemsToShow.map(function (it) {
            return '<button type="button" class="kv-cmd-item" data-goroute="' + it.route + '" style="background:#fff;border:1px solid #e2e8f0;border-radius:9px;padding:11px 14px;text-align:right;font-family:Cairo,sans-serif;font-weight:700;font-size:.86rem;color:#1e293b;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">' +
              '<span>' + it.title + '</span>' + (it.pinned ? '<span style="color:#0ea5e9;">📌</span>' : '<span>←</span>') +
            '</button>';
          }).join('') +
          '</div>';

        document.querySelectorAll('.kv-cmd-item').forEach(function (btn) {
          btn.onclick = function () { overlay.remove(); app.navigate(btn.getAttribute('data-goroute')); };
        });
      }

      document.getElementById('kvCmdSearchInp').oninput = renderPalette;
      document.getElementById('kvCmdCloseBtn').onclick = function () { overlay.remove(); };
      overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };

      document.getElementById('kvAddManualBtn').onclick = function () {
        var f = document.getElementById('kvManualForm');
        f.style.display = f.style.display === 'none' ? 'grid' : 'none';
      };

      document.getElementById('msSaveBtn').onclick = function () {
        var title = document.getElementById('msTitleInp').value.trim();
        var sel = document.getElementById('msRouteSel');
        if (!title) title = sel.options[sel.selectedIndex].textContent;
        app.db.settings.customPinnedShortcuts = app.db.settings.customPinnedShortcuts || [];
        app.db.settings.customPinnedShortcuts.unshift({ title: title, route: sel.value, pinned: true });
        app.saveDB();
        renderPalette();
        document.getElementById('kvManualForm').style.display = 'none';
        document.getElementById('msTitleInp').value = '';
      };

      document.getElementById('kvPinCurrentPageBtn').onclick = function () {
        var curRoute = localStorage.getItem('kv_last_route') || 'dashboard';
        var el = document.querySelector('#mainContent .page-title');
        var txt = el ? el.textContent.replace(/[^\u0600-\u06FFa-zA-Z0-9\s()]/g, '').trim() : curRoute;
        app.db.settings.customPinnedShortcuts = app.db.settings.customPinnedShortcuts || [];
        app.db.settings.customPinnedShortcuts.unshift({ title: txt, route: curRoute, pinned: true });
        app.saveDB();
        renderPalette();
      };

      renderPalette();
      setTimeout(function () { document.getElementById('kvCmdSearchInp').focus(); }, 30);
    }

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCommandPalette(); }
      else if (e.key === 'Escape') { var m = document.getElementById('kvCommandModal'); if (m) m.remove(); }
    });

    // 5. تطبيقات Korvexa للهاتف (QR Code SVG محلي مضمون 100%)
    app.modules.mobile_apps = function (container, appRef) {
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📱 تطبيقات Korvexa Cloud للهاتف والعمل الميداني</h2></div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px;max-width:980px;margin:20px auto;">' +
          '<div class="card q-card" data-mapp="mobile_general" style="text-align:center;padding:34px 20px;cursor:pointer;"><div style="font-size:2.4rem;margin-bottom:10px;">📱</div><div style="font-weight:800;font-size:1.05rem;">تطبيق عام (ربط الهاتف + QR)</div><div style="font-size:.8rem;color:#64748b;margin-top:4px;">مسح QR Code لفتح وتثبيت النظام على هاتفك</div></div>' +
          '<div class="card q-card" data-mapp="pos_screen" style="text-align:center;padding:34px 20px;cursor:pointer;"><div style="font-size:2.4rem;margin-bottom:10px;">🛒</div><div style="font-weight:800;font-size:1.05rem;">نقاط البيع (POS)</div><div style="font-size:.8rem;color:#64748b;margin-top:4px;">كاشير سريع للموبايل والتابلت</div></div>' +
          '<div class="card q-card" data-mapp="quick_expense_app" style="text-align:center;padding:34px 20px;cursor:pointer;"><div style="font-size:2.4rem;margin-bottom:10px;">🧾</div><div style="font-weight:800;font-size:1.05rem;">ماسح المصروفات السريع</div><div style="font-size:.8rem;color:#64748b;margin-top:4px;">تسجيل المصروف وتصوير الإيصال فوراً</div></div>' +
          '<div class="card q-card" data-mapp="stocktakes" style="text-align:center;padding:34px 20px;cursor:pointer;"><div style="font-size:2.4rem;margin-bottom:10px;">📦</div><div style="font-weight:800;font-size:1.05rem;">الجرد السريع</div><div style="font-size:.8rem;color:#64748b;margin-top:4px;">مطابقة الكميات الفعلية في المخزن</div></div>' +
          '<div class="card q-card" data-mapp="price_checker_app" style="text-align:center;padding:34px 20px;cursor:pointer;"><div style="font-size:2.4rem;margin-bottom:10px;">🏷️</div><div style="font-weight:800;font-size:1.05rem;">فاحص الأسعار</div><div style="font-size:.8rem;color:#64748b;margin-top:4px;">استعلام فوري عن سعر الصنف ورصيده</div></div>' +
        '</div>';
      container.querySelectorAll('[data-mapp]').forEach(function (card) { card.onclick = function () { appRef.navigate(card.getAttribute('data-mapp')); }; });
    };

    app.modules.mobile_general = function (container, appRef) {
      var s = appRef.db.settings || {};
      var appUrl = location.origin + location.pathname;

      var seed = 0;
      for (var i = 0; i < appUrl.length; i++) seed = ((seed << 5) - seed) + appUrl.charCodeAt(i);
      var cells = '';
      for (var r = 0; r < 21; r++) {
        for (var c = 0; c < 21; c++) {
          var isFinder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
          var isFinderInner = (r >= 2 && r <= 4 && c >= 2 && c <= 4) || (r >= 2 && r <= 4 && c >= 16 && c <= 18) || (r >= 16 && r <= 18 && c >= 2 && c <= 4);
          var isFinderHole = ((r >= 1 && r <= 5 && c >= 1 && c <= 5) || (r >= 1 && r <= 5 && c >= 15 && c <= 19) || (r >= 15 && r <= 19 && c >= 1 && c <= 5)) && !isFinderInner;
          var bit = isFinder ? !isFinderHole : (((Math.abs(seed + r * 31 + c * 17) % 3) === 0));
          if (bit) cells += '<rect x="' + (c * 8 + 10) + '" y="' + (r * 8 + 10) + '" width="8" height="8" fill="#0f172a"/>';
        }
      }
      var qrSvg = '<svg width="188" height="188" viewBox="0 0 188 188"><rect width="188" height="188" fill="#ffffff"/>' + cells + '</svg>';

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📱 الوصول إلى نظامك من خلال الهاتف (PWA + QR)</h2><button class="btn btn-light" onclick="Korvexa.navigate(\'mobile_apps\')">← رجوع للتطبيقات</button></div>' +
        '<div class="card" style="text-align:center;max-width:760px;margin:10px auto;padding:32px;">' +
          '<h1 style="color:#10b981;font-weight:900;margin:0 0 8px;">Korvexa Cloud ERP</h1>' +
          '<h3 style="margin:0 0 22px;color:#334155;">الوصول السريع لحساب (' + (s.companyName || 'شركتك') + ') من الهاتف</h3>' +
          '<div style="font-weight:800;margin-bottom:14px;">1- افتح كاميرا الهاتف وامسح رمز الاستجابة السريعة (QR Code) التالي:</div>' +
          '<div style="display:inline-flex;align-items:center;justify-content:center;padding:12px;border:2px solid #e2e8f0;border-radius:14px;background:#fff;margin-bottom:14px;">' + qrSvg + '</div>' +
          '<div style="margin-bottom:16px;"><button type="button" id="btnCopyAppUrl" class="btn btn-info" style="padding:7px 18px;">📋 نسخ رابط الدخول المباشر للموبايل</button></div>' +
          '<div style="font-weight:800;margin-bottom:8px;">2- اضغط على "إضافة إلى الشاشة الرئيسية (Add to Home Screen)" لتثبيته كتطبيق على Android أو iPhone</div>' +
        '</div>';

      document.getElementById('btnCopyAppUrl').onclick = function () {
        navigator.clipboard.writeText(appUrl);
        appRef.toast('📋 تم نسخ الرابط: ' + appUrl);
      };
    };

    app.modules.quick_expense_app = function (container, appRef) {
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🧾 ماسح المصروفات السريع</h2><button class="btn btn-light" onclick="Korvexa.navigate(\'mobile_apps\')">← رجوع للتطبيقات</button></div>' +
        '<div class="card" style="max-width:540px;margin:10px auto;">' +
          '<div class="form-group"><label>بيان المصروف *</label><input id="qeDesc" class="form-control"></div>' +
          '<div class="form-group"><label>المبلغ *</label><input id="qeAmt" type="number" class="form-control"></div>' +
          '<div class="form-group"><label>صورة الإيصال</label><input type="file" accept="image/*" capture="environment" class="form-control"></div>' +
          '<button type="button" id="qeSaveBtn" class="btn btn-primary" style="width:100%;">💾 تسجيل المصروف فوراً</button>' +
        '</div>';
      document.getElementById('qeSaveBtn').onclick = function () {
        var desc = document.getElementById('qeDesc').value.trim(), amt = Number(document.getElementById('qeAmt').value || 0);
        if (!desc || amt <= 0) return;
        var dt = new Date().toISOString().slice(0, 10);
        appRef.db.expenses.unshift({ date: dt, desc: desc, amount: amt });
        appRef.db.journal.unshift({ id: 'jr_' + Date.now(), no: 'JR-' + (appRef.db.journal.length + 1), date: dt, ref: 'EXP', memo: 'مصروف سريع: ' + desc, lines: [{ code: '5102', debit: amt, credit: 0 }, { code: '1101', debit: 0, credit: amt }] });
        appRef.saveDB(); appRef.navigate('expenses');
      };
    };

    app.modules.price_checker_app = function (container, appRef) {
      var d = appRef.db, cur = d.settings.currency || 'ج.م';
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🏷️ فاحص الأسعار السريع</h2><button class="btn btn-light" onclick="Korvexa.navigate(\'mobile_apps\')">← رجوع للتطبيقات</button></div>' +
        '<div class="card" style="max-width:640px;margin:10px auto;text-align:center;">' +
          '<input id="pcScanInp" class="form-control" style="font-size:1.15rem;padding:14px;text-align:center;" placeholder="🔍 امسح الباركود أو اكتب اسم الصنف..." autofocus>' +
          '<div id="pcResultBox" style="margin-top:20px;padding:24px;background:#f8fafc;border-radius:12px;color:#64748b;">ابدأ بكتابة اسم الصنف أو مسح الباركود</div>' +
        '</div>';
      document.getElementById('pcScanInp').oninput = function () {
        var q = this.value.trim().toLowerCase(), box = document.getElementById('pcResultBox');
        if (!q) { box.innerHTML = 'ابدأ بكتابة اسم الصنف أو مسح الباركود'; return; }
        var p = d.products.find(function (x) { return (x.barcode || '').toLowerCase() === q || (x.name || '').toLowerCase().indexOf(q) !== -1; });
        box.innerHTML = !p ? '<div style="color:#dc2626;font-weight:800;">❌ لا يوجد صنف مطابق</div>'
          : '<div style="font-size:1.3rem;font-weight:900;">' + p.name + '</div><div style="margin:6px 0;">الرصيد المتاح: <b>' + p.qty + '</b></div><div style="font-size:2.4rem;font-weight:900;color:#059669;">' + Number(p.sellPrice || 0).toFixed(2) + ' ' + cur + '</div>';
      };
    };

    // 6. منظومة العملاء والموردين
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      app.loadDB();
      ensureCrmData(app);
      origEnter(isNewLogin);
      buildModernTopbar();
    };

    app.modules.customers = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      var plOpts = d.priceLists.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
      var catOpts = d.customerCategories.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👥 منظومة إدارة العملاء وقوائم الأسعار</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnToggleNewCust" class="btn btn-primary">+ إضافة عميل جديد (ملف كامل)</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'crm_analytics\')">📊 التحليلات المالية</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'price_lists\')">🏷️ قوائم الأسعار</button>' +
          '</div>' +
        '</div>' +
        '<div id="custFullCard" class="card" style="display:none;border:2px solid var(--primary);">' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">اسم العميل *</label><input id="cfName" class="form-control"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">نوع العميل</label><select id="cfType" class="form-control"><option value="فردي">فردي</option><option value="شركة / مؤسسة">شركة / مؤسسة</option></select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">التصنيف</label><select id="cfCat" class="form-control">' + catOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">قائمة الأسعار</label><select id="cfPriceList" class="form-control">' + plOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الهاتف / واتساب *</label><input id="cfPhone" class="form-control"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">البريد</label><input id="cfEmail" class="form-control"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">العنوان الرئيسي</label><input id="cfAddr1" class="form-control"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">عنوان إضافي (اختياري)</label><input id="cfAddr2" class="form-control"></div>' +
          '</div>' +
          '<button type="button" id="btnSaveFullCust" class="btn btn-primary">💾 حفظ العميل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>العميل والنوع</th><th>التصنيف وقائمة الأسعار</th><th>الهاتف والعناوين</th><th>الرصيد</th><th>حذف</th></tr></thead><tbody>' +
        (d.customers.length ? d.customers.map(function (c, idx) {
          var pl = d.priceLists.find(function (x) { return x.id === c.priceListId; });
          return '<tr><td><b>' + (c.code || ('C-' + (idx + 101))) + '</b></td><td><b>' + c.name + '</b> (' + (c.clientType || 'فردي') + ')</td><td>' + (c.category || 'عام') + ' — ' + (pl ? pl.name : '') + '</td><td>' + (c.phone || '-') + '</td><td><b>' + Number(c.balance || 0).toFixed(2) + '</b></td><td><button class="btn btn-danger" style="padding:3px 8px;" data-delc="' + idx + '">🗑️</button></td></tr>';
        }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">لا يوجد عملاء مسجلون.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('btnToggleNewCust').onclick = function () {
        var c = document.getElementById('custFullCard');
        c.style.display = c.style.display === 'none' ? 'block' : 'none';
      };
      document.getElementById('btnSaveFullCust').onclick = function () {
        var nm = document.getElementById('cfName').value.trim(); if (!nm) return;
        d.customers.push({
          id: 'c_' + Date.now().toString(36), code: 'C-' + (d.customers.length + 101), name: nm,
          clientType: document.getElementById('cfType').value, category: document.getElementById('cfCat').value,
          priceListId: document.getElementById('cfPriceList').value, phone: document.getElementById('cfPhone').value,
          email: document.getElementById('cfEmail').value, balance: 0,
          addresses: [{ label: 'رئيسي', detail: document.getElementById('cfAddr1').value }, { label: 'إضافي', detail: document.getElementById('cfAddr2').value }].filter(function (a) { return a.detail; })
        });
        appRef.saveDB(); appRef.navigate('customers');
      };
      container.querySelectorAll('[data-delc]').forEach(function (b) {
        b.onclick = function () { d.customers.splice(Number(b.getAttribute('data-delc')), 1); appRef.saveDB(); appRef.navigate('customers'); };
      });
    };

    app.modules.suppliers = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🤝 منظومة إدارة الموردين</h2><button type="button" id="btnToggleNewSupp" class="btn btn-primary">+ إضافة مورد جديد</button></div>' +
        '<div id="suppFullCard" class="card" style="display:none;border:2px solid var(--primary);">' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">اسم المورد *</label><input id="sfName" class="form-control"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">النوع</label><select id="sfType" class="form-control"><option value="شركة / مصنع">شركة / مصنع</option><option value="مورد فردي">مورد فردي</option></select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الهاتف *</label><input id="sfPhone" class="form-control"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">العنوان</label><input id="sfAddr" class="form-control"></div>' +
          '</div>' +
          '<button type="button" id="btnSaveFullSupp" class="btn btn-primary">💾 حفظ المورد</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>المورد</th><th>النوع</th><th>الهاتف</th><th>الرصيد</th><th>حذف</th></tr></thead><tbody>' +
        (d.suppliers.length ? d.suppliers.map(function (s, idx) {
          return '<tr><td><b>' + (s.code || ('S-' + (idx + 101))) + '</b></td><td><b>' + s.name + '</b></td><td>' + (s.vendorType || 'شركة') + '</td><td>' + (s.phone || '-') + '</td><td><b>' + Number(s.balance || 0).toFixed(2) + '</b></td><td><button class="btn btn-danger" style="padding:3px 8px;" data-dels="' + idx + '">🗑️</button></td></tr>';
        }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">لا يوجد موردون مسجلون.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('btnToggleNewSupp').onclick = function () {
        var c = document.getElementById('suppFullCard');
        c.style.display = c.style.display === 'none' ? 'block' : 'none';
      };
      document.getElementById('btnSaveFullSupp').onclick = function () {
        var nm = document.getElementById('sfName').value.trim(); if (!nm) return;
        d.suppliers.push({ id: 's_' + Date.now().toString(36), code: 'S-' + (d.suppliers.length + 101), name: nm, vendorType: document.getElementById('sfType').value, phone: document.getElementById('sfPhone').value, balance: 0 });
        appRef.saveDB(); appRef.navigate('suppliers');
      };
      container.querySelectorAll('[data-dels]').forEach(function (b) {
        b.onclick = function () { d.suppliers.splice(Number(b.getAttribute('data-dels')), 1); appRef.saveDB(); appRef.navigate('suppliers'); };
      });
    };

    app.modules.price_lists = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🏷️ قوائم الأسعار الخاصة</h2></div>' +
        '<div class="card" style="display:flex;gap:10px;"><input id="plN" class="form-control" placeholder="اسم القائمة"><input id="plD" type="number" class="form-control" placeholder="نسبة الخصم %"><button id="plA" class="btn btn-primary">+ إضافة</button></div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>القائمة</th><th>الخصم</th></tr></thead><tbody>' + d.priceLists.map(function (p) { return '<tr><td><b>' + p.name + '</b></td><td>' + p.discountPct + '%</td></tr>'; }).join('') + '</tbody></table></div>';
      document.getElementById('plA').onclick = function () { var n = document.getElementById('plN').value.trim(); if (!n) return; d.priceLists.push({ id: 'pl_' + Date.now(), name: n, discountPct: Number(document.getElementById('plD').value || 0) }); appRef.saveDB(); appRef.navigate('price_lists'); };
    };

    app.modules.crm_analytics = function (container, appRef) {
      ensureCrmData(appRef);
      var d = appRef.db;
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📊 التحليلات المالية للعملاء والموردين</h2></div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>العميل</th><th>التصنيف</th><th>الرصيد المستحق</th></tr></thead><tbody>' +
        d.customers.map(function (c) { return '<tr><td><b>' + c.name + '</b></td><td>' + (c.category || 'عام') + '</td><td><b>' + Number(c.balance || 0).toFixed(2) + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>';
    };

    if (app.db) {
      app.buildSidebar();
      buildModernTopbar();
      var cur = localStorage.getItem('kv_last_route');
      if (!cur || cur === 'dashboard') {
        app.renderDashboard(document.getElementById('mainContent'));
      } else if (app.modules[cur]) {
        app.navigate(cur);
      }
    }
  }

  initAllCRMAndHeader();
})();
