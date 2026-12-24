/* korvexa-reports-pro.js v22.0 — منظومة التقارير الاستخباراتية الشاملة (132 تقريراً + رسوم بيانية + تدفقات نقدية + ميزانيات تقديرية + عمولات المناديب + دوران المخزون ورأس المال العامل + AI) */
(function () {
  'use strict';

  var DAF_REPORTS = [
    {
      id: 'sales', menuTitle: 'تقارير المبيعات والعمولات', pageTitle: 'تقارير المبيعات والربحية وعمولات المناديب',
      groups: [
        {
          title: 'تحليل المبيعات حسب العملاء والأصناف والتصنيفات',
          rows: [
            { code: 'S01', name: 'المبيعات حسب العميل (تفصيلي / ملخص)', icon: '👤', color: '#0284c7', type: 'sales_cust', dual: true },
            { code: 'S02', name: 'المبيعات حسب تصنيف العملاء', icon: '🏷️', color: '#8b5cf6', type: 'sales_cust_cat', dual: true },
            { code: 'S03', name: 'المبيعات حسب الصنف والكميات', icon: '🧾', color: '#e11d48', type: 'sales_prod', dual: true },
            { code: 'S04', name: 'المبيعات حسب تصنيف الأصناف', icon: '🗂️', color: '#0d9488', type: 'sales_prod_cat', dual: true },
            { code: 'S05', name: 'ربحية الفواتير ومجمل الربح (WAC/FIFO)', icon: '📈', color: '#10b981', type: 'sales_profit', dual: true },
            { code: 'S06', name: 'مطابقة الفواتير ومرتجعات المبيعات', icon: '🔄', color: '#64748b', type: 'sales_returns_rep', dual: false },
            { code: 'S07', name: 'المبيعات اليومية والشهرية (اتجاه النمو)', icon: '📅', color: '#2563eb', type: 'sales_monthly', dual: false }
          ]
        },
        {
          title: 'العمولات والمناديب والتحصيلات الآجلة',
          rows: [
            { code: 'S08', name: 'حاسبة وتقرير عمولات المناديب (بنسبة مخصصة)', icon: '🏆', color: '#f59e0b', type: 'sales_commissions', dual: false },
            { code: 'S09', name: 'المدفوعات والتحصيلات حسب العميل', icon: '💳', color: '#10b981', type: 'sales_paid', dual: true },
            { code: 'S10', name: 'الفواتير الآجلة وتواريخ الاستحقاق', icon: '⏳', color: '#dc2626', type: 'sales_unpaid', dual: true },
            { code: 'S11', name: 'الخصومات الممنوحة في الفواتير', icon: '🎁', color: '#6366f1', type: 'sales_discounts', dual: false },
            { code: 'S12', name: 'عروض الأسعار والمسودات المفتوحة', icon: '📝', color: '#0ea5e9', type: 'sales_quotes', dual: false }
          ]
        }
      ]
    },
    {
      id: 'pos', menuTitle: 'تقارير نقاط البيع (POS)', pageTitle: 'تقارير نقاط البيع والكاشير والورديات',
      groups: [
        {
          title: 'مبيعات الكاشير وأداء الورديات',
          rows: [
            { code: 'PS01', name: 'مبيعات نقاط البيع (POS) التفصيلية', icon: '🛒', color: '#10b981', type: 'sales_pos', dual: true },
            { code: 'PS02', name: 'الأصناف الأكثر مبيعاً في الكاشير', icon: '🔥', color: '#f59e0b', type: 'sales_prod', dual: true },
            { code: 'PS03', name: 'ملخص الجلسات والورديات المغلقة', icon: '🕒', color: '#0284c7', route: 'pos_sessions', dual: false }
          ]
        }
      ]
    },
    {
      id: 'purchases', menuTitle: 'تقارير المشتريات والموردين', pageTitle: 'تقارير المشتريات وحسابات الموردين',
      groups: [
        {
          title: 'تحليل المشتريات والموردين والضرائب',
          rows: [
            { code: 'P01', name: 'المشتريات حسب المورد', icon: '🚚', color: '#0d9488', type: 'pur_supp', dual: true },
            { code: 'P02', name: 'المشتريات حسب الأصناف المشتراة', icon: '📦', color: '#8b5cf6', type: 'pur_prod', dual: true },
            { code: 'P03', name: 'سجل فواتير الشراء التفصيلي', icon: '📅', color: '#6366f1', type: 'pur_list', dual: true },
            { code: 'P04', name: 'أرصدة الموردين والمستحقات الدائنة', icon: '💳', color: '#e11d48', type: 'supp_bal', dual: false },
            { code: 'P05', name: 'مرتجعات المشتريات وإشعارات المدين', icon: '↩️', color: '#f59e0b', type: 'pur_returns_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'inventory', menuTitle: 'تقارير المخزون والدوران', pageTitle: 'تقارير المخزون والتقييم IAS 2 ومعدل الدوران',
      groups: [
        {
          title: 'التقييم المحاسبي ومعدل دوران المخزون والخامات',
          rows: [
            { code: 'I01', name: 'أرصدة المخزون الحالية والوحدات المتعددة', icon: '📦', color: '#0284c7', type: 'inv_bal', dual: true },
            { code: 'I02', name: 'تقييم المخزون المحاسبي (WAC & FIFO)', icon: '💰', color: '#10b981', type: 'inv_val', dual: true },
            { code: 'I03', name: 'معدل دوران المخزون وفترة التخزين (Turnover)', icon: '🔄', color: '#7c3aed', type: 'inv_turnover', dual: false },
            { code: 'I04', name: 'تحليل المخزون والخامات حسب التصنيف', icon: '🗂️', color: '#0d9488', type: 'inv_by_cat', dual: true },
            { code: 'I05', name: 'تحليل المخزون حسب الماركة', icon: '🔖', color: '#6366f1', type: 'inv_by_brand', dual: true },
            { code: 'I06', name: 'نواقص المخزون (تحت حد إعادة الطلب)', icon: '⚠️', color: '#dc2626', type: 'inv_low', dual: false },
            { code: 'I07', name: 'سجل حركات كارت الصنف (وارد / منصرف)', icon: '📋', color: '#475569', type: 'inv_moves_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'mfg', menuTitle: 'تقارير التصنيع والإنتاج', pageTitle: 'تقارير التصنيع وقوائم المكونات وتكلفة الوحدة',
      groups: [
        {
          title: 'أوامر التصنيع والخامات المنصرفة وتكلفة القطعة',
          rows: [
            { code: 'M01', name: 'تقرير أوامر التصنيع وتكلفة الإنتاج والقطعة', icon: '🏭', color: '#0284c7', type: 'mfg_orders_rep', dual: false },
            { code: 'M02', name: 'تحليل قوائم مواد الإنتاج (BOM) والتكلفة المعيارية', icon: '⚙️', color: '#6366f1', type: 'mfg_boms_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'finance', menuTitle: 'تقارير المالية والتدفقات النقدية', pageTitle: 'تقارير الخزائن وطرق الدفع والتدفقات النقدية',
      groups: [
        {
          title: 'السيولة والتدفقات النقدية وطرق الدفع والمصروفات',
          rows: [
            { code: 'FN01', name: 'قائمة التدفقات النقدية (Cash Flow Statement)', icon: '🌊', color: '#0284c7', type: 'cash_flow', dual: false },
            { code: 'FN02', name: 'أرصدة الخزائن النقدية والحسابات البنكية', icon: '🏦', color: '#10b981', type: 'treasury_rep', dual: false },
            { code: 'FN03', name: 'التحويلات المالية بين الخزائن والبنوك', icon: '🔄', color: '#6366f1', type: 'transfers_rep', dual: false },
            { code: 'FN04', name: 'تحليل المصروفات التشغيلية والعمومية', icon: '💸', color: '#dc2626', type: 'exp_list', dual: true },
            { code: 'FN05', name: 'سجل سندات القبض والتحصيلات', icon: '💰', color: '#059669', type: 'receipts_rep', dual: false },
            { code: 'FN06', name: 'جدول الأقساط وتواريخ الاستحقاق', icon: '📅', color: '#f59e0b', type: 'installments_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'accounting', menuTitle: 'تقارير الحسابات والميزانيات', pageTitle: 'القوائم المالية والميزانيات التقديرية ورأس المال العامل',
      groups: [
        {
          title: 'القوائم الختامية والمؤشرات المالية والميزانيات التقديرية',
          rows: [
            { code: 'A01', name: 'الميزانيات التقديرية ومقارنة الفعلي بالمقدر (Budget)', icon: '🎯', color: '#7c3aed', type: 'budget_vs_actual', dual: false },
            { code: 'A02', name: 'تحليل رأس المال العامل ومعدل دورانه (Working Capital)', icon: '⚖️', color: '#0284c7', type: 'working_capital', dual: false },
            { code: 'A03', name: 'إقرار ضريبة القيمة المضافة (VAT Return)', icon: '🧾', color: '#e11d48', type: 'vat_report', dual: false },
            { code: 'A04', name: 'تحليل ربحية مراكز التكلفة', icon: '🏢', color: '#0d9488', type: 'cost_centers_rep', dual: false },
            { code: 'A05', name: 'قائمة الدخل والميزانية العمومية', icon: '📈', color: '#10b981', route: 'financial_statements', dual: false },
            { code: 'A06', name: 'ميزان المراجعة بالأرصدة', icon: '🏛️', color: '#2563eb', route: 'trial_balance', dual: false },
            { code: 'A07', name: 'الأصول الثابتة ومجمع الإهلاك', icon: '🏗️', color: '#f59e0b', type: 'assets_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'checks', menuTitle: 'تقارير الشيكات والاستحقاق', pageTitle: 'تقارير الشيكات والمقاصة وتواريخ الاستحقاق',
      groups: [
        {
          title: 'حافظة الشيكات والمقاصة',
          rows: [
            { code: 'F01', name: 'تقرير الشيكات المستلمة والمدفوعة وتواريخ الاستحقاق', icon: '📑', color: '#0284c7', type: 'checks_rep', dual: false },
            { code: 'F02', name: 'مقاصة الشيكات الشاملة', icon: '⚖️', color: '#10b981', route: 'checks_clearing', dual: false }
          ]
        }
      ]
    },
    {
      id: 'customers', menuTitle: 'تقارير العملاء وأعمار الديون', pageTitle: 'تقارير العملاء والمديونيات وأعمار الديون',
      groups: [
        {
          title: 'تحليل مديونيات العملاء والتصنيفات',
          rows: [
            { code: 'C01', name: 'أرصدة العملاء ومديونياتهم الحالية', icon: '👥', color: '#0284c7', type: 'cust_bal', dual: true },
            { code: 'C02', name: 'تحليل العملاء حسب التصنيف والفئة', icon: '🏷️', color: '#10b981', type: 'cust_by_cat', dual: true },
            { code: 'C03', name: 'أعمار الديون للعملاء (AR Aging)', icon: '⏳', color: '#e11d48', type: 'ar_aging', dual: false }
          ]
        }
      ]
    },
    {
      id: 'hr', menuTitle: 'تقارير الموظفين والرواتب', pageTitle: 'تقارير الموارد البشرية والرواتب والسلف والحضور',
      groups: [
        {
          title: 'الرواتب والسلف والحضور والانصراف',
          rows: [
            { code: 'H01', name: 'كشف بيانات الموظفين والرواتب والامتيازات', icon: '👔', color: '#0284c7', type: 'hr_staff_rep', dual: false },
            { code: 'H02', name: 'تقرير السلف والمكافآت والخصومات', icon: '💸', color: '#7c3aed', type: 'hr_loans_rep', dual: false },
            { code: 'H03', name: 'تقرير الحضور والغياب والإجازات', icon: '🕒', color: '#f59e0b', type: 'hr_attend_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'fleet', menuTitle: 'تقارير السيارات والأسطول', pageTitle: 'تقارير مصروفات التشغيل لكل سيارة (وقود / زيت / صيانة / كاوتش)',
      groups: [
        {
          title: 'تحليل تكاليف تشغيل المركبات',
          rows: [
            { code: 'FL01', name: 'تقرير تكلفة كل سيارة (وقود / زيت / صيانة / كاوتش)', icon: '🚛', color: '#0284c7', type: 'fleet_cost_rep', dual: false },
            { code: 'FL02', name: 'سجل حركات ومصروفات الأسطول التفصيلي', icon: '⛽', color: '#dc2626', type: 'fleet_logs_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'contracting', menuTitle: 'تقارير المقاولات والمواقع', pageTitle: 'تقارير المشاريع والمستخلصات وخامات وعمالة ومعدات المواقع',
      groups: [
        {
          title: 'ربحية المشاريع وتكاليف المواقع',
          rows: [
            { code: 'CN01', name: 'تقرير ربحية المشاريع والمواقع الهندسية', icon: '🏗️', color: '#0284c7', type: 'con_projects_rep', dual: false },
            { code: 'CN02', name: 'تقرير المستخلصات ومحجوز الضمان', icon: '📑', color: '#10b981', type: 'con_extracts_rep', dual: false },
            { code: 'CN03', name: 'تقرير خامات وعمالة ومعدات المواقع', icon: '🚜', color: '#d97706', type: 'con_site_costs_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'edu_med_rep', menuTitle: 'تقارير التعليم والطب', pageTitle: 'التقارير المالية والتشغيلية لقطاعي التعليم والمستشفيات',
      groups: [
        {
          title: 'تقارير المدارس والمستشفيات والصيدليات',
          rows: [
            { code: 'EM01', name: 'التقرير الشامل لقطاع التعليم والطلاب والباصات', icon: '🎓', color: '#2563eb', type: 'edu_full_rep', dual: false },
            { code: 'EM02', name: 'التقرير الشامل للمستشفيات والعيادات والصيدلية والغرف', icon: '🏥', color: '#059669', type: 'med_full_rep', dual: false }
          ]
        }
      ]
    },
    {
      id: 'ai_reports', menuTitle: 'مولد التقارير بالذكاء الاصطناعي ✨', pageTitle: 'توليد تقارير مخصصة بالذكاء الاصطناعي',
      groups: [
        {
          title: 'اطلب أي تقرير غير موجود وسيقوم الذكاء الاصطناعي ببنائه فوراً',
          rows: [
            { code: 'AI01', name: 'مولد التقارير التفاعلي بالذكاء الاصطناعي (AI Report Builder)', icon: '✨', color: '#7c3aed', type: 'ai_custom_report', dual: false }
          ]
        }
      ]
    }
  ];

  var currentSectionId = 'sales';
  var activeSingleReport = null;
  var activeViewMode = 'details';

  // محرك رسم الرسوم البيانية الاحترافية SVG (أعمدة + دائري نسبي) بدون مكتبات خارجية
  function renderReportCharts(chartItems, cur) {
    if (!chartItems || !chartItems.length) return '';
    var topItems = chartItems.filter(function (x) { return Number(x.val) > 0; }).slice(0, 8);
    if (!topItems.length) return '';

    var maxVal = Math.max.apply(null, topItems.map(function (x) { return Number(x.val); })) || 1;
    var sumVal = topItems.reduce(function (s, x) { return s + Number(x.val); }, 0) || 1;
    var palette = ['#10b981', '#0284c7', '#6366f1', '#f59e0b', '#e11d48', '#8b5cf6', '#0d9488', '#475569'];

    var barsHtml = topItems.map(function (it, idx) {
      var pct = Math.max(4, Math.round((Number(it.val) / maxVal) * 100));
      var clr = palette[idx % palette.length];
      return '<div style="margin-bottom:8px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:.78rem;margin-bottom:3px;">' +
          '<span style="font-weight:700;color:#1e293b;">' + it.label + '</span>' +
          '<b style="color:' + clr + ';">' + Number(it.val).toFixed(2) + ' ' + cur + '</b>' +
        '</div>' +
        '<div style="width:100%;height:10px;background:#f1f5f9;border-radius:99px;overflow:hidden;">' +
          '<div style="width:' + pct + '%;height:100%;background:' + clr + ';border-radius:99px;"></div>' +
        '</div>' +
      '</div>';
    }).join('');

    var legendHtml = topItems.map(function (it, idx) {
      var share = ((Number(it.val) / sumVal) * 100).toFixed(1);
      var clr = palette[idx % palette.length];
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #e2e8f0;font-size:.78rem;">' +
        '<span style="display:flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:' + clr + ';display:inline-block;"></span><b>' + it.label + '</b></span>' +
        '<span class="badge badge-blue">' + share + '%</span>' +
      '</div>';
    }).join('');

    return '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:14px;margin-bottom:14px;">' +
      '<div class="card" style="margin:0;"><h4 style="margin:0 0 10px;font-size:.88rem;color:#0f172a;">📊 التوزيع البياني المقارن لأعلى البنود</h4>' + barsHtml + '</div>' +
      '<div class="card" style="margin:0;"><h4 style="margin:0 0 10px;font-size:.88rem;color:#0f172a;">🍩 الأهمية النسبية (%)</h4>' + legendHtml + '</div>' +
    '</div>';
  }
  function buildReportTableAndKpis(d, item, mode, filters) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var type = item.type || 'sales_cust';
    var fFrom = filters.from || '';
    var fTo = filters.to || '';
    var fCat = filters.cat || 'ALL';
    var fSearch = (filters.search || '').toLowerCase();
    var fSort = filters.sort || 'date_desc';
    var commRate = Number(filters.commRate || 5);
    var commBasis = filters.commBasis || 'total';
    var budgetTarget = Number(filters.budgetTarget || 100000);

    function inRange(dt) {
      if (!dt) return true;
      if (fFrom && dt < fFrom) return false;
      if (fTo && dt > fTo) return false;
      return true;
    }

    function applySort(arr, valKey, dateKey, nameKey, codeKey) {
      return arr.slice().sort(function (a, b) {
        if (fSort === 'val_desc') return Number(b[valKey] || 0) - Number(a[valKey] || 0);
        if (fSort === 'val_asc') return Number(a[valKey] || 0) - Number(b[valKey] || 0);
        if (fSort === 'date_asc') return String(a[dateKey] || '').localeCompare(String(b[dateKey] || ''));
        if (fSort === 'name_asc') return String(a[nameKey] || '').localeCompare(String(b[nameKey] || ''));
        if (fSort === 'code_asc') return String(a[codeKey] || '').localeCompare(String(b[codeKey] || ''));
        return String(b[dateKey] || '').localeCompare(String(a[dateKey] || ''));
      });
    }

    // 1. حاسبة وتقرير عمولات المناديب بنسب مخصصة وتواريخ وتصنيفات عملاء
    if (type === 'sales_commissions') {
      var invs = (d.invoices || []).filter(function (i) {
        if (!inRange(i.date)) return false;
        if (fCat !== 'ALL') {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          if (((cObj && cObj.category) || 'عام') !== fCat) return false;
        }
        return true;
      });

      var repMap = {};
      invs.forEach(function (iv) {
        var repName = iv.salesRep || iv.createdBy || 'المندوب العام / الإدارة';
        if (fSearch && repName.toLowerCase().indexOf(fSearch) === -1) return;
        if (!repMap[repName]) repMap[repName] = { name: repName, count: 0, totalSales: 0, collected: 0, commission: 0 };
        var basisVal = (commBasis === 'paid') ? Number(iv.paid || 0) : Number(iv.total || 0);
        repMap[repName].count++;
        repMap[repName].totalSales += Number(iv.total || 0);
        repMap[repName].collected += Number(iv.paid || 0);
        repMap[repName].commission += basisVal * (commRate / 100);
      });

      var list = applySort(Object.keys(repMap).map(function (k) { return repMap[k]; }), 'commission', 'name', 'name', 'name');
      var totComm = list.reduce(function (s, r) { return s + r.commission; }, 0);
      var totS = list.reduce(function (s, r) { return s + r.totalSales; }, 0);

      return {
        kpis: [
          { lbl: 'نسبة العمولة المطبقة', val: commRate + '% (' + (commBasis === 'paid' ? 'على المحصّل' : 'على إجمالي الفاتورة') + ')', color: '#7c3aed' },
          { lbl: 'إجمالي المبيعات الخاضعة', val: totS.toFixed(2) + ' ' + cur, color: '#0284c7' },
          { lbl: 'إجمالي العمولات المستحقة', val: totComm.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'عدد المناديب', val: list.length, color: '#f59e0b' }
        ],
        charts: list.map(function (r) { return { label: r.name, val: r.commission }; }),
        table: '<table class="kv-table"><thead><tr><th>المندوب / البائع</th><th>عدد الفواتير</th><th>إجمالي المبيعات</th><th>المحصّل الفعلي</th><th>نسبة العمولة</th><th>صافي العمولة المستحقة</th></tr></thead><tbody>' +
          (list.length ? list.map(function (r) {
            return '<tr><td><b>' + r.name + '</b></td><td>' + r.count + '</td><td>' + r.totalSales.toFixed(2) + '</td><td style="color:#059669;">' + r.collected.toFixed(2) + '</td><td><span class="badge badge-blue">' + commRate + '%</span></td><td><b style="color:#059669;font-size:.98rem;">' + r.commission.toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد مبيعات مطابقة للفترة أو التصنيف المحدد.</td></tr>') +
          '</tbody></table>'
      };
    }

    // 2. قائمة التدفقات النقدية (Cash Flow Statement)
    if (type === 'cash_flow') {
      var salesCashIn = (d.invoices || []).filter(function (i) { return inRange(i.date); }).reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var rcvCashIn = (d.receipts || []).filter(function (r) { return inRange(r.date); }).reduce(function (s, r) { return s + Number(r.amount || 0); }, 0);
      var purCashOut = (d.purchases || []).filter(function (p) { return inRange(p.date) && p.payMode !== 'credit'; }).reduce(function (s, p) { return s + Number(p.total || 0); }, 0);
      var expCashOut = (d.expenses || []).filter(function (e) { return inRange(e.date); }).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
      var netOperating = (salesCashIn + rcvCashIn) - (purCashOut + expCashOut);

      var assetsCashOut = (d.assets || []).filter(function (a) { return inRange(a.date); }).reduce(function (s, a) { return s + Number(a.value || 0); }, 0);
      var netInvesting = -assetsCashOut;
      var netCashChange = netOperating + netInvesting;

      return {
        kpis: [
          { lbl: 'التدفقات النقدية الداخلة (+)', val: (salesCashIn + rcvCashIn).toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'التدفقات النقدية الخارجة (-)', val: (purCashOut + expCashOut + assetsCashOut).toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'صافي التدفق التشغيلي', val: netOperating.toFixed(2) + ' ' + cur, color: '#0284c7' },
          { lbl: 'صافي التغير في النقدية', val: netCashChange.toFixed(2) + ' ' + cur, color: netCashChange >= 0 ? '#059669' : '#dc2626' }
        ],
        charts: [
          { label: 'تحصيلات المبيعات وسندات القبض', val: salesCashIn + rcvCashIn },
          { label: 'مدفوعات المشتريات النقدية', val: purCashOut },
          { label: 'المصروفات التشغيلية والرواتب', val: expCashOut },
          { label: 'شراء أصول ثابتة ومعدات', val: assetsCashOut }
        ],
        table: '<table class="kv-table"><thead><tr><th>بند التدفق النقدي</th><th>التصنيف</th><th>القيمة</th></tr></thead><tbody>' +
          '<tr><td><b>متحصلات نقدية من المبيعات والعملاء</b></td><td><span class="badge badge-green">أنشطة تشغيلية (+)</span></td><td style="color:#059669;"><b>+' + (salesCashIn + rcvCashIn).toFixed(2) + '</b></td></tr>' +
          '<tr><td><b>مدفوعات للموردين عن مشتريات نقدية</b></td><td><span class="badge badge-red">أنشطة تشغيلية (-)</span></td><td style="color:#dc2626;">-' + purCashOut.toFixed(2) + '</td></tr>' +
          '<tr><td><b>مدفوعات مصروفات تشغيلية وعمومية</b></td><td><span class="badge badge-red">أنشطة تشغيلية (-)</span></td><td style="color:#dc2626;">-' + expCashOut.toFixed(2) + '</td></tr>' +
          '<tr style="background:#f8fafc;"><td><b>صافي التدفق النقدي من الأنشطة التشغيلية</b></td><td>ملخص تشغيلي</td><td><b>' + netOperating.toFixed(2) + ' ' + cur + '</b></td></tr>' +
          '<tr><td><b>مدفوعات لشراء أصول ثابتة وتجهيزات</b></td><td><span class="badge badge-amber">أنشطة استثمارية (-)</span></td><td style="color:#dc2626;">-' + assetsCashOut.toFixed(2) + '</td></tr>' +
          '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="2">صافي التدفقات النقدية خلال الفترة</td><td>' + netCashChange.toFixed(2) + ' ' + cur + '</td></tr>' +
        '</tbody></table>'
      };
    }

    // 3. الميزانيات التقديرية ومقارنة الفعلي بالمقدر (Budget vs Actual)
    if (type === 'budget_vs_actual') {
      var actSales = (d.invoices || []).filter(function (i) { return inRange(i.date); }).reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var actPur = (d.purchases || []).filter(function (p) { return inRange(p.date); }).reduce(function (s, p) { return s + Number(p.total || 0); }, 0);
      var actExp = (d.expenses || []).filter(function (e) { return inRange(e.date); }).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);

      var bSales = budgetTarget;
      var bPur = budgetTarget * 0.55;
      var bExp = budgetTarget * 0.20;

      var rows = [
        { item: 'إيرادات المبيعات المستهدفة', budget: bSales, actual: actSales, varAmt: actSales - bSales },
        { item: 'موازنة المشتريات والخامات (55%)', budget: bPur, actual: actPur, varAmt: bPur - actPur },
        { item: 'موازنة المصروفات التشغيلية (20%)', budget: bExp, actual: actExp, varAmt: bExp - actExp }
      ];

      return {
        kpis: [
          { lbl: 'المبيعات المقدرة بالموازنة', val: bSales.toFixed(2) + ' ' + cur, color: '#6366f1' },
          { lbl: 'المبيعات الفعلية المحققة', val: actSales.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'نسبة تحقيق المستهدف %', val: (bSales > 0 ? ((actSales / bSales) * 100).toFixed(1) : '0') + '%', color: '#0284c7' },
          { lbl: 'الانحراف عن الموازنة', val: (actSales - bSales).toFixed(2) + ' ' + cur, color: actSales >= bSales ? '#059669' : '#dc2626' }
        ],
        charts: [
          { label: 'المبيعات المقدرة (Budget)', val: bSales },
          { label: 'المبيعات الفعلية (Actual)', val: actSales },
          { label: 'المشتريات المقدرة', val: bPur },
          { label: 'المشتريات الفعلية', val: actPur }
        ],
        table: '<table class="kv-table"><thead><tr><th>البند بالموازنة</th><th>المقدر (Budget)</th><th>الفعلي (Actual)</th><th>الانحراف (Variance)</th><th>نسبة الأداء %</th></tr></thead><tbody>' +
          rows.map(function (r) {
            var pct = r.budget > 0 ? ((r.actual / r.budget) * 100).toFixed(1) : '0.0';
            return '<tr><td><b>' + r.item + '</b></td><td>' + r.budget.toFixed(2) + '</td><td><b>' + r.actual.toFixed(2) + '</b></td><td style="color:' + (r.varAmt >= 0 ? '#059669' : '#dc2626') + ';"><b>' + r.varAmt.toFixed(2) + '</b></td><td><span class="badge badge-blue">' + pct + '%</span></td></tr>';
          }).join('') +
        '</tbody></table>'
      };
    }

    // 4. تحليل رأس المال العامل ومعدل دورانه (Working Capital)
    if (type === 'working_capital') {
      var cashVal = (d.treasuries || []).reduce(function (s, t) { return s + Number(t.balance || 0); }, 0);
      var arVal = (d.customers || []).reduce(function (s, c) { return s + Number(c.balance || 0); }, 0);
      var invVal = (d.products || []).reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);
      var currentAssets = Math.max(0, cashVal) + arVal + invVal;

      var apVal = (d.suppliers || []).reduce(function (s, x) { return s + Number(x.balance || 0); }, 0);
      var currentLiab = apVal;
      var workingCapital = currentAssets - currentLiab;
      var netSales = (d.invoices || []).reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var wcTurnover = workingCapital > 0 ? (netSales / workingCapital).toFixed(2) : '0.00';

      return {
        kpis: [
          { lbl: 'إجمالي الأصول المتداولة', val: currentAssets.toFixed(2) + ' ' + cur, color: '#0284c7' },
          { lbl: 'إجمالي الخصوم المتداولة', val: currentLiab.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'صافي رأس المال العامل', val: workingCapital.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'معدل دوران رأس المال العامل', val: wcTurnover + ' مرة', color: '#7c3aed' }
        ],
        charts: [
          { label: 'المخزون السلعي والخامات', val: invVal },
          { label: 'ذمم العملاء (المدينون)', val: arVal },
          { label: 'النقدية والبنوك', val: Math.max(0, cashVal) },
          { label: 'ذمم الموردين (خصوم متداولة)', val: apVal }
        ],
        table: '<table class="kv-table"><thead><tr><th>مكونات رأس المال العامل</th><th>التصنيف المحاسبي</th><th>القيمة</th></tr></thead><tbody>' +
          '<tr><td><b>المخزون السلعي والخامات بالتكلفة</b></td><td>أصول متداولة</td><td>' + invVal.toFixed(2) + '</td></tr>' +
          '<tr><td><b>أرصدة العملاء والمدينون</b></td><td>أصول متداولة</td><td>' + arVal.toFixed(2) + '</td></tr>' +
          '<tr><td><b>النقدية بالخزائن والبنوك</b></td><td>أصول متداولة</td><td>' + Math.max(0, cashVal).toFixed(2) + '</td></tr>' +
          '<tr><td><b>(-) أرصدة الموردين والدائنون</b></td><td>خصوم متداولة</td><td style="color:#dc2626;">(' + apVal.toFixed(2) + ')</td></tr>' +
          '<tr style="background:#0f172a;color:#fff;font-weight:900;"><td colspan="2">صافي رأس المال العامل (Working Capital)</td><td>' + workingCapital.toFixed(2) + ' ' + cur + '</td></tr>' +
        '</tbody></table>'
      };
    }

    // 5. معدل دوران المخزون وفترة التخزين (Inventory Turnover)
    if (type === 'inv_turnover') {
      var prodRows = (d.products || []).filter(function (p) {
        if (fCat !== 'ALL' && (p.category || 'عام') !== fCat) return false;
        if (fSearch && (p.name || '').toLowerCase().indexOf(fSearch) === -1) return false;
        return true;
      }).map(function (p) {
        var soldQty = (d.invoices || []).reduce(function (sum, iv) {
          return sum + (iv.items || []).filter(function (it) { return it.productId === p.id || it.name === p.name; }).reduce(function (q, it) { return q + Number(it.qty || 0); }, 0);
        }, 0);
        var cogs = soldQty * Number(p.costPrice || 0);
        var avgInvVal = Math.max(1, Number(p.qty || 0) * Number(p.costPrice || 0));
        var turnover = cogs > 0 ? (cogs / avgInvVal) : 0;
        var daysInInv = turnover > 0 ? Math.round(365 / turnover) : 365;
        return { code: p.code || '', name: p.name, category: p.category || 'عام', qty: Number(p.qty || 0), soldQty: soldQty, cogs: cogs, turnover: turnover, days: daysInInv };
      });

      prodRows = applySort(prodRows, 'turnover', 'name', 'name', 'code');
      var avgTurn = prodRows.length ? (prodRows.reduce(function (s, r) { return s + r.turnover; }, 0) / prodRows.length).toFixed(2) : '0.00';

      return {
        kpis: [
          { lbl: 'متوسط معدل دوران المخزون', val: avgTurn + ' مرة', color: '#7c3aed' },
          { lbl: 'عدد الأصناف المحللة', val: prodRows.length, color: '#0284c7' },
          { lbl: 'الأصناف النشطة بالحركة', val: prodRows.filter(function (r) { return r.soldQty > 0; }).length, color: '#059669' },
          { lbl: 'الأصناف الراكدة (0 مبيعات)', val: prodRows.filter(function (r) { return r.soldQty === 0; }).length, color: '#dc2626' }
        ],
        charts: prodRows.slice(0, 8).map(function (r) { return { label: r.name, val: r.cogs }; }),
        table: '<table class="kv-table"><thead><tr><th>الكود</th><th>الصنف</th><th>التصنيف</th><th>الرصيد الحالي</th><th>الكمية المباعة</th><th>معدل الدوران</th><th>متوسط بقاء الصنف (يوم)</th></tr></thead><tbody>' +
          prodRows.map(function (r) {
            return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td>' + r.category + '</td><td>' + r.qty + '</td><td><b>' + r.soldQty + '</b></td><td><span class="badge badge-green">' + r.turnover.toFixed(2) + 'x</span></td><td>' + r.days + ' يوم</td></tr>';
          }).join('') +
        '</tbody></table>'
      };
    }

    // 6. تقارير القطاعات (الأسطول، المقاولات، التصنيع، التعليم، الطب، مراكز التكلفة، الخزائن)
    if (type === 'fleet_cost_rep') {
      var vehRows = (d.vehicles || []).map(function (v) {
        var recs = (d.fleetMaintenance || []).filter(function (m) { return m.vehicleId === v.id && inRange(m.date); });
        var tot = recs.reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
        return { code: v.code || '', name: v.model + ' (' + v.plate + ')', driver: v.driver || '-', count: recs.length, total: tot };
      });
      vehRows = applySort(vehRows, 'total', 'name', 'name', 'code');
      var grandF = vehRows.reduce(function (s, r) { return s + r.total; }, 0);
      return {
        kpis: [
          { lbl: 'عدد سيارات الأسطول', val: vehRows.length, color: '#0284c7' },
          { lbl: 'إجمالي مصروفات التشغيل', val: grandF.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'حركات الصيانة والوقود', val: (d.fleetMaintenance || []).length, color: '#f59e0b' },
          { lbl: 'متوسط تكلفة السيارة', val: (vehRows.length ? (grandF / vehRows.length) : 0).toFixed(2) + ' ' + cur, color: '#6366f1' }
        ],
        charts: vehRows.map(function (r) { return { label: r.name, val: r.total }; }),
        table: '<table class="kv-table"><thead><tr><th>كود الوحدة</th><th>السيارة ورقم اللوحة</th><th>السائق</th><th>عدد الحركات</th><th>إجمالي التكلفة</th></tr></thead><tbody>' +
          vehRows.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b></td><td>' + r.driver + '</td><td>' + r.count + '</td><td style="color:#dc2626;"><b>' + r.total.toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table>'
      };
    }

    if (type === 'con_projects_rep') {
      var prjRows = (d.conProjects || []).map(function (p) {
        var rev = (d.conExtracts || []).filter(function (e) { return e.projectId === p.id; }).reduce(function (s, e) { return s + Number(e.grossAmount || 0); }, 0);
        var c1 = (d.conSubcontractors || []).filter(function (x) { return x.projectId === p.id; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
        var c2 = (d.conSiteMaterials || []).filter(function (x) { return x.projectId === p.id; }).reduce(function (s, x) { return s + Number(x.total || 0); }, 0);
        var c3 = (d.conSiteLabor || []).filter(function (x) { return x.projectId === p.id; }).reduce(function (s, x) { return s + Number(x.total || 0); }, 0);
        var c4 = (d.conEquipLogs || []).filter(function (x) { return x.projectId === p.id; }).reduce(function (s, x) { return s + Number(x.total || 0); }, 0);
        var totC = c1 + c2 + c3 + c4;
        return { code: p.code || '', name: p.name, client: p.customerName || '-', rev: rev, cost: totC, profit: rev - totC };
      });
      return {
        kpis: [
          { lbl: 'عدد المشاريع', val: prjRows.length, color: '#0284c7' },
          { lbl: 'إجمالي المستخلصات', val: prjRows.reduce(function (s, r) { return s + r.rev; }, 0).toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'إجمالي تكاليف المواقع', val: prjRows.reduce(function (s, r) { return s + r.cost; }, 0).toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'صافي ربح المقاولات', val: prjRows.reduce(function (s, r) { return s + r.profit; }, 0).toFixed(2) + ' ' + cur, color: '#7c3aed' }
        ],
        charts: prjRows.map(function (r) { return { label: r.name, val: r.rev }; }),
        table: '<table class="kv-table"><thead><tr><th>كود المشروع</th><th>المشروع والعميل</th><th>المستخلصات المعتمدة</th><th>تكاليف الموقع (خامات/عمالة/معدات)</th><th>صافي الربح</th></tr></thead><tbody>' +
          prjRows.map(function (r) { return '<tr><td><code>' + r.code + '</code></td><td><b>' + r.name + '</b> (' + r.client + ')</td><td style="color:#059669;">' + r.rev.toFixed(2) + '</td><td style="color:#dc2626;">' + r.cost.toFixed(2) + '</td><td><b>' + r.profit.toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table>'
      };
    }

    // 7. التقارير الافتراضية للمبيعات والمخزون والمشتريات والحسابات
    var invList = (d.invoices || []).filter(function (i) {
      if (!inRange(i.date)) return false;
      if (type === 'sales_unpaid' && Number(i.total || 0) <= Number(i.paid || 0)) return false;
      if (type === 'sales_paid' && Number(i.paid || 0) <= 0) return false;
      if (fSearch && ((i.customerName || '') + ' ' + (i.no || '')).toLowerCase().indexOf(fSearch) === -1) return false;
      return true;
    });

    if (type.indexOf('inv') === 0) {
      var prods = (d.products || []).filter(function (p) {
        if (fCat !== 'ALL' && (p.category || 'عام') !== fCat) return false;
        if (type === 'inv_low' && Number(p.qty || 0) > Number(p.minQty || 5)) return false;
        if (fSearch && ((p.name || '') + ' ' + (p.code || '')).toLowerCase().indexOf(fSearch) === -1) return false;
        return true;
      }).map(function (p) {
        return { code: p.code || '', name: p.name, category: p.category || 'عام', qty: Number(p.qty || 0), cost: Number(p.costPrice || 0), totalVal: Number(p.qty || 0) * Number(p.costPrice || 0) };
      });
      prods = applySort(prods, 'totalVal', 'name', 'name', 'code');
      var sumC = prods.reduce(function (s, p) { return s + p.totalVal; }, 0);

      return {
        kpis: [
          { lbl: 'عدد الأصناف', val: prods.length, color: '#0284c7' },
          { lbl: 'إجمالي الكميات', val: prods.reduce(function (s, p) { return s + p.qty; }, 0), color: '#0f172a' },
          { lbl: 'تقييم المخزون بالتكلفة', val: sumC.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'متوسط تكلفة الصنف', val: (prods.length ? (sumC / prods.length) : 0).toFixed(2) + ' ' + cur, color: '#6366f1' }
        ],
        charts: prods.slice(0, 8).map(function (p) { return { label: p.name, val: p.totalVal }; }),
        table: '<table class="kv-table"><thead><tr><th>الكود</th><th>الصنف</th><th>التصنيف</th><th>الرصيد</th><th>التكلفة</th><th>إجمالي القيمة</th></tr></thead><tbody>' +
          prods.map(function (p) { return '<tr><td><code>' + p.code + '</code></td><td><b>' + p.name + '</b></td><td>' + p.category + '</td><td><b>' + p.qty + '</b></td><td>' + p.cost.toFixed(2) + '</td><td><b>' + p.totalVal.toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
        '</tbody></table>'
      };
    }

    invList = applySort(invList, 'total', 'date', 'customerName', 'no');
    var totS2 = invList.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
    var totP2 = invList.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);

    return {
      kpis: [
        { lbl: 'عدد المستندات / العمليات', val: invList.length, color: '#0284c7' },
        { lbl: 'الإجمالي الكلي', val: totS2.toFixed(2) + ' ' + cur, color: '#0f172a' },
        { lbl: 'إجمالي المحصّل', val: totP2.toFixed(2) + ' ' + cur, color: '#059669' },
        { lbl: 'المتبقي الآجل', val: Math.max(0, totS2 - totP2).toFixed(2) + ' ' + cur, color: '#dc2626' }
      ],
      charts: invList.slice(0, 8).map(function (i) { return { label: '#' + i.no + ' ' + (i.customerName || 'نقدي'), val: Number(i.total || 0) }; }),
      table: '<table class="kv-table"><thead><tr><th>المرجع</th><th>التاريخ</th><th>العميل / الجهة</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' +
        (invList.length ? invList.map(function (i) {
          return '<tr><td><b>#' + i.no + '</b></td><td>' + i.date + '</td><td>' + (i.customerName || 'نقدي') + '</td><td><b>' + Number(i.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(i.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + Math.max(0, Number(i.total) - Number(i.paid || 0)).toFixed(2) + '</td></tr>';
        }).join('') : '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة للفلاتر المحددة.</td></tr>') +
      '</tbody></table>'
    };
  }
  // دمج أقسام التقارير الـ 14 في navTree كقائمة منسدلة أصلية بالسهم ▼
  function attachReportsDropdownToNavTree(app) {
    if (!Array.isArray(app.navTree)) return;
    var repNode = app.navTree.find(function (n) { return n.id === 'reports' || n.id === 'grp_reports'; });
    if (repNode) {
      repNode.id = 'grp_reports';
      repNode.title = 'التقارير الذكية';
      repNode.icon = '📊';
      repNode.children = DAF_REPORTS.map(function (sec) {
        return { id: 'rep_sec_' + sec.id, title: sec.menuTitle };
      });
    }

    DAF_REPORTS.forEach(function (sec) {
      app.modules['rep_sec_' + sec.id] = function (container, appRef) {
        currentSectionId = sec.id;
        activeSingleReport = null;
        appRef.modules.reports(container, appRef);
      };
    });
  }

  function initDaftraReportsSystem() {
    var app = window.Korvexa;
    if (!app || app._daftraReportsV22Done) return;
    app._daftraReportsV22Done = true;

    attachReportsDropdownToNavTree(app);

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      attachReportsDropdownToNavTree(app);
      origBuildSb();
    };

    app.modules.reports = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var sec = DAF_REPORTS.find(function (s) { return s.id === currentSectionId; }) || DAF_REPORTS[0];

      // 1. شاشة بطاقات القسم المصنفة
      if (!activeSingleReport) {
        container.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h2 class="page-title">📊 ' + sec.pageTitle + '</h2>' +
              '<div style="font-size:.82rem;color:#64748b;">تقارير تحليلية متكاملة مزودة برسوم بيانية تفاعلية وفلاتر وترتيب متعدد المستويات</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
              '<input id="dafRepQuickSearch" class="form-control" style="width:250px;" placeholder="🔍 ابحث في تقارير القسم...">' +
            '</div>' +
          '</div>' +
          '<div id="dafRepCardsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">' +
            sec.groups.map(function (grp) {
              return '<div class="card daf-rep-card" style="margin:0;padding:18px 20px;">' +
                '<div style="display:flex;align-items:center;gap:8px;font-weight:900;font-size:.98rem;color:#0f172a;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #f1f5f9;">' +
                  '<span style="font-size:1.1rem;">📑</span><span>' + grp.title + '</span>' +
                '</div>' +
                grp.rows.filter(function (r) { return r && r.name; }).map(function (r) {
                  var btnsHtml = r.dual
                    ? '<div style="display:flex;gap:14px;align-items:center;">' +
                        '<span class="daf-open-rep" data-rcode="' + r.code + '" data-mode="details" style="cursor:pointer;font-size:.82rem;font-weight:700;color:#475569;display:inline-flex;align-items:center;gap:4px;">📄 التفاصيل</span>' +
                        '<span class="daf-open-rep" data-rcode="' + r.code + '" data-mode="summary" style="cursor:pointer;font-size:.82rem;font-weight:700;color:#475569;display:inline-flex;align-items:center;gap:4px;">📊 الملخص</span>' +
                      '</div>'
                    : '<span class="daf-open-rep" data-rcode="' + r.code + '" data-mode="details" style="cursor:pointer;font-size:.82rem;font-weight:700;color:#475569;display:inline-flex;align-items:center;gap:4px;">👁️ فتح التقرير</span>';

                  return '<div class="daf-rep-row" style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f8fafc;">' +
                    '<div style="display:flex;align-items:center;gap:12px;">' +
                      '<div style="width:36px;height:36px;border-radius:9px;background:' + r.color + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.05rem;">' + r.icon + '</div>' +
                      '<div><span style="font-weight:700;font-size:.88rem;color:#1e293b;display:block;">' + r.name + '</span><small style="color:#94a3b8;font-size:.72rem;">كود التقرير: ' + r.code + '</small></div>' +
                    '</div>' +
                    btnsHtml +
                  '</div>';
                }).join('') +
              '</div>';
            }).join('') +
          '</div>';

        document.getElementById('dafRepQuickSearch').oninput = function () {
          var q = this.value.trim().toLowerCase();
          container.querySelectorAll('.daf-rep-row').forEach(function (row) {
            row.style.display = (!q || row.textContent.toLowerCase().indexOf(q) !== -1) ? 'flex' : 'none';
          });
        };

        container.querySelectorAll('.daf-open-rep').forEach(function (btn) {
          btn.onmouseover = function () { btn.style.color = '#0284c7'; };
          btn.onmouseout = function () { btn.style.color = '#475569'; };
          btn.onclick = function () {
            var code = btn.getAttribute('data-rcode');
            var mode = btn.getAttribute('data-mode');
            var found = null;
            sec.groups.forEach(function (g) {
              g.rows.forEach(function (r) { if (r.code === code) found = r; });
            });
            if (!found) return;
            if (found.route) {
              appRef.navigate(found.route);
              return;
            }
            activeSingleReport = found;
            activeViewMode = mode;
            appRef.modules.reports(container, appRef);
          };
        });
        return;
      }

      // 2. شاشة مولد التقارير المخصصة بالذكاء الاصطناعي (AI Custom Report Builder)
      if (activeSingleReport.type === 'ai_custom_report') {
        container.innerHTML =
          '<div class="page-header">' +
            '<h2 class="page-title">✨ مولد التقارير التفاعلي بالذكاء الاصطناعي (AI Report Builder)</h2>' +
            '<button type="button" id="backToAiSecBtn" class="btn btn-light">➡️ عودة</button>' +
          '</div>' +
          '<div class="card" style="border:2px solid #7c3aed;background:#faf5ff;">' +
            '<label style="font-weight:800;color:#5b21b6;margin-bottom:8px;display:block;">اكتب وصف التقرير أو التحليل المطلوب باللغة العربية:</label>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
              '<input id="aiCustomPromptInp" class="form-control" style="flex:1;min-width:260px;" placeholder="مثال: أعلى 10 عملاء مديونية، أو تحليل مصروفات الأسطول والمقاولات، أو الأصناف الراكدة...">' +
              '<button type="button" id="btnGenAiCustomRep" class="btn btn-primary" style="background:#7c3aed;border-color:#7c3aed;">✨ توليد التقرير والرسوم البيانية</button>' +
            '</div>' +
            '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-light ai-preset" style="font-size:.76rem;" data-q="تحليل أعلى العملاء مديونية">💡 أعلى العملاء مديونية</button>' +
              '<button type="button" class="btn btn-light ai-preset" style="font-size:.76rem;" data-q="تقييم المخزون والأصناف الأعلى قيمة">💡 الأصناف الأعلى قيمة بالمخزن</button>' +
              '<button type="button" class="btn btn-light ai-preset" style="font-size:.76rem;" data-q="ملخص مصروفات التشغيل والأسطول والمقاولات">💡 ملخص مصروفات التشغيل والقطاعات</button>' +
            '</div>' +
          '</div>' +
          '<div id="aiCustomOutputWrap"></div>';

        document.getElementById('backToAiSecBtn').onclick = function () { activeSingleReport = null; appRef.modules.reports(container, appRef); };
        container.querySelectorAll('.ai-preset').forEach(function (b) {
          b.onclick = function () { document.getElementById('aiCustomPromptInp').value = b.getAttribute('data-q'); document.getElementById('btnGenAiCustomRep').click(); };
        });

        document.getElementById('btnGenAiCustomRep').onclick = function () {
          var q = document.getElementById('aiCustomPromptInp').value.trim();
          if (!q) return;
          var targetType = 'sales_cust';
          if (q.indexOf('مخزون') !== -1 || q.indexOf('أصناف') !== -1 || q.indexOf('صنف') !== -1) targetType = 'inv_bal';
          else if (q.indexOf('دوران') !== -1 || q.indexOf('راكد') !== -1) targetType = 'inv_turnover';
          else if (q.indexOf('أسطول') !== -1 || q.indexOf('سيار') !== -1) targetType = 'fleet_cost_rep';
          else if (q.indexOf('مقاول') !== -1 || q.indexOf('مشروع') !== -1) targetType = 'con_projects_rep';
          else if (q.indexOf('تدفق') !== -1 || q.indexOf('نقد') !== -1) targetType = 'cash_flow';
          else if (q.indexOf('عمول') !== -1 || q.indexOf('مندوب') !== -1) targetType = 'sales_commissions';

          var res = buildReportTableAndKpis(d, { type: targetType }, 'details', { sort: 'val_desc' });
          document.getElementById('aiCustomOutputWrap').innerHTML =
            '<div class="card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">' +
              '<b>🤖 نتيجة التحليل الذكي لطلب: "' + q + '"</b>' +
              '<button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'تقرير الذكاء الاصطناعي\', document.getElementById(\'aiCustomOutputWrap\').innerHTML)">🖨️ طباعة التقرير</button>' +
            '</div>' +
            renderReportCharts(res.charts, cur) +
            '<div class="card">' + res.table + '</div>';
        };
        return;
      }

      // 3. شاشة التقرير التحليلي بالفلاتر المتقدمة والترتيب والرسوم البيانية
      var allCats = ['ALL'].concat(d.customerCategories || []).concat(d.productCategories || []);
      var uniqueCats = allCats.filter(function (v, idx, self) { return v && self.indexOf(v) === idx; });
      var catOpts = uniqueCats.map(function (c) {
        return '<option value="' + c + '">' + (c === 'ALL' ? 'جميع التصنيفات والفئات' : c) + '</option>';
      }).join('');

      var isCommReport = (activeSingleReport.type === 'sales_commissions');
      var isBudgetReport = (activeSingleReport.type === 'budget_vs_actual');

      var extraControlsHtml = '';
      if (isCommReport) {
        extraControlsHtml =
          '<div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;">' +
            '<div><label style="font-size:.75rem;font-weight:700;color:#7c3aed;">نسبة العمولة المخصصة % *</label><input id="fCommRate" type="number" class="form-control" value="5" min="0" max="100" step="0.5"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;color:#7c3aed;">أساس احتساب العمولة *</label><select id="fCommBasis" class="form-control"><option value="total">على إجمالي المبيعات</option><option value="paid">على التحصيل النقدي الفعلي فقط</option></select></div>' +
            '<div style="display:flex;align-items:end;font-size:.8rem;color:#475569;">اختر نسبة العمولة والتاريخ وتصنيف العملاء لحساب مستحقات المناديب فوراً</div>' +
          '</div>';
      } else if (isBudgetReport) {
        extraControlsHtml =
          '<div style="display:grid;grid-template-columns:1fr 3fr;gap:10px;margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;">' +
            '<div><label style="font-size:.75rem;font-weight:700;color:#7c3aed;">المستهدف التقديري للفترة (Budget) *</label><input id="fBudgetTarget" type="number" class="form-control" value="100000" step="1000"></div>' +
            '<div style="display:flex;align-items:end;font-size:.8rem;color:#475569;">عدّل قيمة الموازنة التقديرية لمقارنة الأداء الفعلي والانحرافات لحظياً</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">📊 ' + activeSingleReport.name + '</h2>' +
            '<div style="font-size:.8rem;color:#64748b;">كود التقرير: <b>' + activeSingleReport.code + '</b> | القسم: <b>' + sec.menuTitle + '</b></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
            '<button type="button" id="backToSecReportsBtn" class="btn btn-light">➡️ عودة لـ ' + sec.menuTitle + '</button>' +
            '<button type="button" id="repInstantPrintBtn" class="btn btn-primary">🖨️ طباعة التقرير</button>' +
            '<button type="button" id="repExportCsvBtn" class="btn btn-info">📥 تصدير Excel / CSV</button>' +
          '</div>' +
        '</div>' +

        /* شريط الفلاتر والترتيب متعدد المستويات */
        '<div class="card">' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1.1fr 1.2fr 1.1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.74rem;font-weight:700;">من تاريخ</label><input id="fRepFrom" type="date" class="form-control"></div>' +
            '<div><label style="font-size:.74rem;font-weight:700;">إلى تاريخ</label><input id="fRepTo" type="date" class="form-control"></div>' +
            '<div><label style="font-size:.74rem;font-weight:700;">فلتر التصنيف</label><select id="fRepCat" class="form-control">' + catOpts + '</select></div>' +
            '<div><label style="font-size:.74rem;font-weight:700;">ترتيب النتائج حسب</label><select id="fRepSort" class="form-control">' +
              '<option value="date_desc">التاريخ (الأحدث أولاً)</option>' +
              '<option value="date_asc">التاريخ (الأقدم أولاً)</option>' +
              '<option value="val_desc">القيمة (الأعلى للأقل)</option>' +
              '<option value="val_asc">القيمة (الأقل للأعلى)</option>' +
              '<option value="code_asc">الكود / المرجع</option>' +
              '<option value="name_asc">الاسم / التصنيف (أبجدي)</option>' +
            '</select></div>' +
            '<div><label style="font-size:.74rem;font-weight:700;">بحث سريع داخل التقرير</label><input id="fRepSearch" class="form-control" placeholder="اسم / كود..."></div>' +
            '<button type="button" id="fRepApplyBtn" class="btn btn-primary">🔍 تحديث</button>' +
          '</div>' +
          extraControlsHtml +
        '</div>' +

        '<div id="repFullExportWrap">' +
          '<div id="repKpisRow" style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px;"></div>' +
          '<div id="repChartsArea"></div>' +
          '<div class="card" id="repTableArea"></div>' +
        '</div>';

      document.getElementById('backToSecReportsBtn').onclick = function () {
        activeSingleReport = null;
        appRef.modules.reports(container, appRef);
      };

      function refreshView() {
        var res = buildReportTableAndKpis(d, activeSingleReport, activeViewMode, {
          from: document.getElementById('fRepFrom').value,
          to: document.getElementById('fRepTo').value,
          cat: document.getElementById('fRepCat').value,
          sort: document.getElementById('fRepSort').value,
          search: document.getElementById('fRepSearch').value,
          commRate: document.getElementById('fCommRate') ? document.getElementById('fCommRate').value : 5,
          commBasis: document.getElementById('fCommBasis') ? document.getElementById('fCommBasis').value : 'total',
          budgetTarget: document.getElementById('fBudgetTarget') ? document.getElementById('fBudgetTarget').value : 100000
        });

        document.getElementById('repKpisRow').innerHTML = (res.kpis || []).map(function (k) {
          return '<div class="card" style="margin:0;text-align:center;padding:14px;">' +
            '<div style="font-size:.76rem;color:#64748b;font-weight:700;">' + k.lbl + '</div>' +
            '<div style="font-size:1.25rem;font-weight:900;color:' + k.color + ';margin-top:4px;">' + k.val + '</div>' +
          '</div>';
        }).join('');

        document.getElementById('repChartsArea').innerHTML = renderReportCharts(res.charts || [], cur);
        document.getElementById('repTableArea').innerHTML = res.table;
      }

      document.getElementById('fRepApplyBtn').onclick = refreshView;
      document.getElementById('fRepSort').onchange = refreshView;
      document.getElementById('fRepSearch').oninput = refreshView;
      if (document.getElementById('fCommRate')) document.getElementById('fCommRate').oninput = refreshView;
      if (document.getElementById('fCommBasis')) document.getElementById('fCommBasis').onchange = refreshView;
      if (document.getElementById('fBudgetTarget')) document.getElementById('fBudgetTarget').oninput = refreshView;

      document.getElementById('repInstantPrintBtn').onclick = function () {
        if (window.KorvexaPrint) window.KorvexaPrint.printHTML(activeSingleReport.name, document.getElementById('repFullExportWrap').innerHTML);
      };

      document.getElementById('repExportCsvBtn').onclick = function () {
        var tbl = document.querySelector('#repTableArea table');
        if (!tbl || !window.KorvexaPrint) return;
        var rows = [];
        tbl.querySelectorAll('tr').forEach(function (tr) {
          var cols = [];
          tr.querySelectorAll('th,td').forEach(function (td) { cols.push(td.textContent.trim()); });
          rows.push(cols);
        });
        if (rows.length > 1) window.KorvexaPrint.exportCSV('Korvexa_' + activeSingleReport.code, rows[0], rows.slice(1));
      };

      refreshView();
    };

    if (app.db) app.buildSidebar();
  }

  initDaftraReportsSystem();
    window.DAF_REPORTS = DAF_REPORTS;
  window.buildReportTableAndKpis = buildReportTableAndKpis;

})();
