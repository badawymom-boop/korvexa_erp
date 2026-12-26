/* korvexa-subscription-center.js v1.0 — منظومة معلومات الحساب واستهلاك الباقة + صفحة خطط الدفع والترقية والأسئلة الشائعة */
(function () {
  'use strict';

  var PLANS_DATA = [
    {
      id: 'basic',
      name: 'الأساسية',
      monthlyPrice: 699,
      yearlyMonthlyPrice: 489.50,
      badge: '',
      limits: { users: 2, pos: 1, customers: 100, employees: 5, invoices: 100, treasuries: 2, warehouses: 1, storageMb: 500 },
      features: {
        sales: ['الفاتورة الإلكترونية', 'نقاط بيع سحابية (1 POS)', 'عروض الأسعار', 'قوائم الأسعار'],
        crm: ['متابعة العملاء', 'العملاء (حتى 100 عميل)'],
        inv: ['المنتجات والخدمات', 'إدارة الموردين', 'إدارة المشتريات'],
        acc: ['سندات الصرف والقبض', 'دليل الحسابات', 'القيود اليومية', 'التقارير المالية', 'الخزائن والبنوك (2)'],
        ops: []
      }
    },
    {
      id: 'pro',
      name: 'المتقدمة',
      monthlyPrice: 1395,
      yearlyMonthlyPrice: 977.50,
      badge: 'الأكثر طلباً',
      limits: { users: 5, pos: 3, customers: 500, employees: 25, invoices: 500, treasuries: 5, warehouses: 3, storageMb: 2048 },
      features: {
        sales: ['الفاتورة الإلكترونية', 'نقاط بيع سحابية (3 POS)', 'عروض الأسعار', 'قوائم الأسعار', 'العمولات والمبيعات المستهدفة', 'إدارة الأقساط'],
        crm: ['متابعة العملاء', 'إدارة العضويات', 'العملاء (حتى 500 عميل)'],
        inv: ['المنتجات والخدمات', 'إدارة الموردين', 'تتبع المخزون', 'جرد المخازن', 'الرقم التسلسلي وتاريخ الانتهاء', 'إدارة المشتريات'],
        acc: ['الأصول الثابتة والإهلاك', 'سندات الصرف والقبض', 'دليل الحسابات', 'القيود اليومية', 'التقارير المالية', 'دورة الشيكات', 'مراكز التكلفة', 'الخزائن والبنوك (5)'],
        ops: ['التصنيع وأوامر الشغل']
      }
    },
    {
      id: 'enterprise',
      name: 'الشاملة (Premium)',
      monthlyPrice: 2800,
      yearlyMonthlyPrice: 1960.00,
      badge: 'غير محدود',
      limits: { users: 999, pos: 999, customers: 99999, employees: 999, invoices: 99999, treasuries: 999, warehouses: 999, storageMb: 10240 },
      features: {
        sales: ['الفاتورة الإلكترونية', 'نقاط بيع سحابية غير محدودة', 'عروض الأسعار', 'قوائم الأسعار', 'العمولات والمبيعات المستهدفة', 'نقاط الولاء', 'إدارة الأقساط', 'نقاط بيع بدون إنترنت (Offline POS)'],
        crm: ['متابعة العملاء', 'إدارة العضويات', 'ربط SMS و WhatsApp', 'عملاء غير محدودين'],
        inv: ['المنتجات والخدمات', 'إدارة الموردين', 'تتبع المخزون', 'جرد المخازن', 'الرقم التسلسلي وتاريخ الانتهاء', 'إدارة المشتريات', 'المنتجات المجمعة', 'توزيع المصروفات'],
        acc: ['الأصول الثابتة والإهلاك', 'سندات الصرف والقبض', 'دليل الحسابات', 'القيود اليومية', 'التقارير المالية', 'حسابات الأستاذ', 'دورة الشيكات', 'مراكز التكلفة', 'خزائن وبنوك غير محدودة'],
        ops: ['التصنيع والإنتاج (BOM)', 'المقاولات والمستخلصات', 'السيارات والأسطول', 'المدارس والعيادات', 'مساعد Korvexa AI الذكي']
      }
    }
  ];

  var FAQ_ITEMS = [
    { q: '1. ما المزايا التي سأحصل عليها عند ترقية حساب Korvexa الخاص بي؟', a: 'تمنح الترقية وحدات متقدمة مثل التصنيع، الأصول الثابتة، مراكز التكلفة، نقاط البيع المتعددة، ومساعد الذكاء الاصطناعي، بالإضافة إلى مستخدمين وفروع ومستودعات غير محدودة.' },
    { q: '2. ما طرق الدفع المتاحة؟', a: 'ندعم الدفع عبر البطاقات البنكية (Visa / MasterCard)، إنستا باي (InstaPay)، فوري، التحويل البنكي المباشر، والمحافظ الإلكترونية.' },
    { q: '3. هل ستتأثر بياناتي عند الترقية؟', a: 'لا إطلاقاً؛ جميع فواتيرك وقيودك وعملائك ومخزونك تبقى محفوظة بالكامل وتنتقل فوراً للباقة الجديدة بدون أي توقف.' },
    { q: '4. هل يمكنني ترقية أو تخفيض خطتي في أي وقت؟', a: 'نعم، يمكنك الترقية في أي لحظة مع احتساب فرق المدة المتبقية تلقائياً.' },
    { q: '5. هل أحتاج إلى عقد طويل الأمد أو التزام سنوي؟', a: 'لا يوجد أي التزام طويل الأمد؛ يمكنك الاشتراك شهرياً أو اختيار الباقة السنوية للحصول على خصم 30%.' },
    { q: '6. هل يوجد نسخة تجريبية مجانية قبل الترقية؟', a: 'نعم، نوفر فترة تجريبية مجانية كاملة الصلاحيات لتجربة جميع وحدات النظام على بيانات شركتك.' },
    { q: '7. هل يمكنني إضافة المزيد من المستخدمين أو الفروع لاحقاً؟', a: 'نعم، يمكنك طلب مستخدمين إضافيين أو فروع ومستودعات في أي وقت بضغطة زر من صفحة معلومات الحساب.' },
    { q: '8. ما نوع الدعم الذي تحصل عليه الحسابات المرقّاة؟', a: 'تحصل الحسابات المرقّاة على دعم فني مباشر ذي أولوية عبر واتساب والهاتف ومدير حساب مخصص.' },
    { q: '9. هل يمكنني ربط النظام مع أنظمة خارجية أو بوابات دفع؟', a: 'نعم، يدعم Korvexa الربط السحابي المباشر وبوابات الدفع الإلكتروني (Paymob, Fawry, Stripe, PayPal) والفاتورة الإلكترونية.' },
    { q: '10. هل يمكنني استيراد بياناتي من نظام آخر إلى Korvexa؟', a: 'نعم، يمكنك استيراد العملاء والمنتجات والأصناف والأرصدة الافتتاحية بسهولة من ملفات Excel و CSV.' }
  ];

  // 1. شاشة معلومات الحساب واستهلاك الباقة (مطابقة للصورة الأولى)
  function renderAccountInfoScreen(container, appRef) {
    var d = appRef.db;
    var s = d.settings || {};
    var cur = s.currency || 'ج.م';
    var compName = s.companyName || 'الشركة الرئيسية';
    var planKey = s.subscriptionPlan || 'enterprise';
    var activePlan = PLANS_DATA.find(function (p) { return p.id === planKey; }) || PLANS_DATA[2];
    var lim = activePlan.limits;

    var quotas = [
      { label: 'مستخدمين إضافيين', used: (d.users || [1]).length, max: lim.users },
      { label: 'نقاط بيع بدون إنترنت (POS)', used: 1, max: lim.pos },
      { label: 'العملاء', used: (d.customers || []).length, max: lim.customers },
      { label: 'الموظفين', used: (d.employees || []).length, max: lim.employees },
      { label: 'الفواتير وعروض الأسعار', used: (d.invoices || []).length, max: lim.invoices },
      { label: 'الخزائن النقدية والبنوك', used: (d.treasuries || []).length, max: lim.treasuries },
      { label: 'المستودعات', used: (d.warehouses || [1]).length, max: lim.warehouses },
      { label: 'مساحة التخزين الاحتياطي (MB)', used: Math.max(12, Math.round(JSON.stringify(d).length / 1024)), max: lim.storageMb }
    ];

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">🏢 معلومات الحساب والاشتراك</h2><div style="font-size:.82rem;color:#64748b;">بيانات المؤسسة، الباقة النشطة، ومؤشرات استهلاك الموارد السحابية</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'upgrade_plans\')">🚀 ترقية الباقة والأسعار</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'my_accounts_hub\')">🗂️ لوحة الحسابات</button>' +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:18px;align-items:start;">' +

        /* العمود الأيمن: بطاقة بيانات المؤسسة */
        '<div class="card" style="margin:0;padding:22px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:start;border-bottom:1px solid #E2E8F0;padding-bottom:14px;margin-bottom:14px;">' +
            '<div>' +
              '<h3 style="margin:0;font-size:1.25rem;font-weight:900;color:#0F172A;">' + compName + '</h3>' +
              '<div style="font-size:.82rem;color:#1D4ED8;font-weight:700;margin-top:3px;">korvexa.cloud/' + compName.replace(/\s+/g, '-').toLowerCase() + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-light" style="padding:4px 12px;font-size:.78rem;" onclick="Korvexa.navigate(\'settings_acc\')">✏️ تعديل</button>' +
          '</div>' +

          '<table class="kv-table"><tbody>' +
            '<tr><td style="color:#64748b;">العملة الافتراضية</td><td><b>' + cur + '</b></td></tr>' +
            '<tr><td style="color:#64748b;">مجال العمل</td><td><b>' + (s.sector || 'تجارة عامة وتصنيع') + '</b></td></tr>' +
            '<tr><td style="color:#64748b;">المنطقة الزمنية</td><td><b>Cairo (UTC+02:00)</b></td></tr>' +
            '<tr><td style="color:#64748b;">حالة الربط السحابي</td><td><span class="badge badge-green">● نشط ومتزامن</span></td></tr>' +
          '</tbody></table>' +

          '<div style="margin-top:18px;display:flex;flex-direction:column;gap:8px;">' +
            '<button type="button" class="btn btn-light" style="background:#0B1120!important;color:#fff!important;" onclick="Korvexa.navigate(\'my_accounts_hub\')">🔄 إدارة الحسابات والفروع</button>' +
          '</div>' +
        '</div>' +

        /* العمود الأيسر: الباقة الحالية وأشرطة الاستهلاك (مطابقة للصورة الأولى) */
        '<div class="card" style="margin:0;padding:22px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E2E8F0;padding-bottom:14px;margin-bottom:16px;">' +
            '<div>' +
              '<div style="font-size:1.2rem;font-weight:900;color:#1D4ED8;">' + activePlan.name + '</div>' +
              '<div style="font-size:.78rem;color:#64748b;">تاريخ التجديد القادم: <b>2027-08-08</b></div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'upgrade_plans\')">⚡ ترقية الباقة</button>' +
              '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'my_accounts_hub\')">لوحة الحسابات</button>' +
            '</div>' +
          '</div>' +

          '<div style="font-weight:900;font-size:.9rem;margin-bottom:12px;color:#0F172A;">📊 استهلاك الباقة والموارد</div>' +
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            quotas.map(function (q) {
              var pct = q.max >= 900 ? Math.min(18, Math.max(4, q.used)) : Math.min(100, Math.round((q.used / q.max) * 100));
              var barColor = pct > 85 ? '#DC2626' : (pct > 60 ? '#F59E0B' : '#0284C7');
              var maxLabel = q.max >= 900 ? 'غير محدود' : q.max;
              return '<div style="display:grid;grid-template-columns:1.2fr 1.5fr auto;gap:10px;align-items:center;font-size:.8rem;">' +
                '<span style="font-weight:700;color:#334155;">' + q.label + '</span>' +
                '<div>' +
                  '<div style="font-size:.72rem;color:#64748b;margin-bottom:2px;">مستخدم <b>' + q.used + '</b> / ' + maxLabel + '</div>' +
                  '<div style="width:100%;height:7px;background:#F1F5F9;border-radius:99px;overflow:hidden;"><div style="width:' + pct + '%;height:100%;background:' + barColor + ';border-radius:99px;"></div></div>' +
                '</div>' +
                '<button type="button" class="btn btn-light" style="padding:3px 9px;font-size:.72rem;" onclick="Korvexa.navigate(\'upgrade_plans\')">+ طلب إضافي</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +

      '</div>';
  }

  // 2. شاشة لوحة الحسابات (مطابقة للصورة الثانية)
  function renderMyAccountsHubScreen(container, appRef) {
    var d = appRef.db;
    var s = d.settings || {};
    var compName = s.companyName || 'الشركة الرئيسية';

    container.innerHTML =
      '<div class="page-header">' +
        '<div><h2 class="page-title" style="margin:0;">🗂️ لوحة الحسابات والاشتراكات</h2></div>' +
        '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'account_info\')">➡️ عودة لمعلومات الحساب</button>' +
      '</div>' +

      '<div class="card" style="padding:26px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">' +
        '<div>' +
          '<h3 style="margin:0 0 6px;font-size:1.35rem;font-weight:900;">' + compName + '</h3>' +
          '<div style="font-size:.92rem;font-weight:800;color:#0F172A;">تنتهي في: <span style="color:#1D4ED8;">8 أغسطس 2027</span></div>' +
          '<div style="font-size:.78rem;color:#64748b;margin-top:4px;">الباقة الحالية: <b>الشاملة • سنوي</b></div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary" style="padding:9px 22px;" onclick="Korvexa.navigate(\'upgrade_plans\')">🔄 تجديد / ترقية</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'upgrade_plans\')">+ الإضافات</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'dashboard\')">↗ دخول النظام</button>' +
        '</div>' +
      '</div>' +

      '<div class="card" style="padding:24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">' +
        '<div>' +
          '<h4 style="margin:0 0 4px;font-weight:900;">➕ إضافة حساب شركة / ملف أعمال آخر</h4>' +
          '<div style="font-size:.82rem;color:#64748b;">ابدأ حساب Korvexa جديد لشركة أخرى أو نشاط مستقل بقاعدة بيانات معزولة</div>' +
        '</div>' +
        '<button type="button" id="btnCreateNewTenantAcc" class="btn btn-primary" style="background:#10B981!important;">+ إنشاء حساب جديد</button>' +
      '</div>';

    document.getElementById('btnCreateNewTenantAcc').onclick = function () {
      var newComp = prompt('أدخل اسم الشركة أو النشاط الجديد:');
      if (!newComp || !newComp.trim()) return;
      localStorage.setItem('kv_saved_tenant_name', newComp.trim());
      appRef.db.settings.companyName = newComp.trim();
      appRef.saveDB();
      appRef.toast('✅ تم تجهيز الحساب الجديد: ' + newComp.trim());
      appRef.navigate('account_info');
    };
  }

  // 3. شاشة خطط الدفع والأسعار والأسئلة الشائعة (مطابقة للصور من 3 إلى 7)
  function renderUpgradePlansScreen(container, appRef) {
    var d = appRef.db;
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var isYearly = true;

    function drawPlansUI() {
      var activePlanId = (d.settings && d.settings.subscriptionPlan) || 'enterprise';

      container.innerHTML =
        '<div class="page-header">' +
          '<div><h2 class="page-title" style="margin:0;">💎 خطط دفع مرنة لتناسب احتياجاتك</h2><div style="font-size:.82rem;color:#64748b;">اختر الباقة المناسبة لحجم أعمالك مع خصم 30% عند الاشتراك السنوي</div></div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<button type="button" id="btnToggleBillingCycle" class="btn btn-info">' + (isYearly ? '📅 سنوي (خصم 30% مُفعّل)' : '📆 شهري (التبديل للسنوي)') + '</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'account_info\')">➡️ معلومات الحساب</button>' +
          '</div>' +
        '</div>' +

        /* بطاقات الباقات الثلاث */
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-bottom:22px;">' +
          PLANS_DATA.map(function (pl) {
            var price = isYearly ? pl.yearlyMonthlyPrice : pl.monthlyPrice;
            var isCurrent = (pl.id === activePlanId);
            return '<div class="card" style="margin:0;padding:24px;text-align:center;border:' + (pl.id === 'enterprise' ? '2px solid #1D4ED8' : '1px solid #E2E8F0') + ';position:relative;">' +
              (pl.badge ? '<span class="badge badge-blue" style="margin-bottom:8px;display:inline-block;">' + pl.badge + '</span>' : '') +
              '<h3 style="margin:4px 0 10px;font-size:1.3rem;font-weight:900;">' + pl.name + '</h3>' +
              '<div style="font-size:2rem;font-weight:900;color:#0F172A;">' + price.toFixed(2) + ' <small style="font-size:.85rem;color:#64748b;">' + cur + ' / شهرياً</small></div>' +
              '<div style="font-size:.75rem;color:#64748b;margin:4px 0 16px;">' + (isYearly ? ('تُدفع ' + (price * 12).toFixed(0) + ' ' + cur + ' سنوياً') : 'فوترة شهرية مرنة') + '</div>' +
              '<button type="button" class="btn ' + (isCurrent ? 'btn-light' : 'btn-primary') + ' pl-select-btn" data-id="' + pl.id + '" style="width:100%;padding:10px;margin-bottom:16px;">' +
                (isCurrent ? '✔ باقتك الحالية' : '🚀 اشترك / ترقية الآن') +
              '</button>' +
              '<div style="text-align:right;font-size:.8rem;border-top:1px solid #F1F5F9;padding-top:12px;">' +
                '<div style="font-weight:800;color:#1D4ED8;margin-bottom:6px;">أبرز المميزات المشمولة:</div>' +
                pl.features.sales.concat(pl.features.acc).slice(0, 7).map(function (f) {
                  return '<div style="padding:3px 0;color:#334155;">✅ ' + f + '</div>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +

        /* قسم الأسئلة الشائعة القابل للطي (FAQ — مطابق للصورة الخامسة) */
        '<div class="card" style="padding:24px;">' +
          '<h3 style="margin:0 0 16px;text-align:center;font-weight:900;font-size:1.3rem;">❓ الأسئلة الشائعة</h3>' +
          '<div style="display:flex;flex-direction:column;gap:8px;">' +
            FAQ_ITEMS.map(function (item, idx) {
              return '<div style="border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;">' +
                '<div class="faq-q-row" data-idx="' + idx + '" style="padding:12px 16px;background:#F8FAFC;font-weight:800;font-size:.88rem;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">' +
                  '<span>' + item.q + '</span><span>▾</span>' +
                '</div>' +
                '<div id="faqAns_' + idx + '" style="display:' + (idx === 0 ? 'block' : 'none') + ';padding:12px 16px;background:#FFFFFF;font-size:.84rem;color:#475569;line-height:1.6;border-top:1px solid #F1F5F9;">' +
                  item.a +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';

      document.getElementById('btnToggleBillingCycle').onclick = function () {
        isYearly = !isYearly;
        drawPlansUI();
      };

      container.querySelectorAll('.pl-select-btn').forEach(function (btn) {
        btn.onclick = function () {
          var pid = btn.getAttribute('data-id');
          d.settings.subscriptionPlan = pid;
          appRef.saveDB();
          appRef.toast('🎉 تم تفعيل الباقة بنجاح!');
          appRef.navigate('account_info');
        };
      });

      container.querySelectorAll('.faq-q-row').forEach(function (row) {
        row.onclick = function () {
          var ans = document.getElementById('faqAns_' + row.getAttribute('data-idx'));
          if (ans) ans.style.display = (ans.style.display === 'none') ? 'block' : 'none';
        };
      });
    }

    drawPlansUI();
  }

  function initSubscriptionCenter() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initSubscriptionCenter, 200); return; }

    app.modules.account_info = renderAccountInfoScreen;
    app.modules.my_accounts_hub = renderMyAccountsHubScreen;
    app.modules.upgrade_plans = renderUpgradePlansScreen;
    app.modules.subscriptions = renderUpgradePlansScreen;

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var setGrp = app.navTree.find(function (n) { return n.id === 'grp_set' || (n.title || '').indexOf('الإعدادات') !== -1; });
        if (setGrp && Array.isArray(setGrp.children)) {
          if (!setGrp.children.some(function (c) { return c.id === 'account_info'; })) {
            setGrp.children.unshift({ id: 'account_info', title: 'معلومات الحساب والباقة' });
          }
          if (!setGrp.children.some(function (c) { return c.id === 'upgrade_plans'; })) {
            setGrp.children.push({ id: 'upgrade_plans', title: 'خطط الدفع والترقية' });
          }
        }
      }
      origBuildSb();
    };

    if (app.db) {
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (curR === 'account_info' || curR === 'my_accounts_hub' || curR === 'upgrade_plans') {
        app.navigate(curR);
      }
    }
  }

  initSubscriptionCenter();
})();
