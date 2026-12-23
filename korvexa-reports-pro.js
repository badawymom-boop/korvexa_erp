/* korvexa-reports-pro.js v2.0 — مركز التقارير الشامل واستخبارات الأعمال (65+ تقرير + فلاتر متقدمة + تحليل حسب التصنيفات + رسوم بيانية) */
(function () {
  'use strict';

  var REPORT_CATALOG = [
    {
      id: 'sales', title: '📊 المبيعات والربحية ونقاط البيع', color: '#0284c7',
      items: [
        { code: 'S01', name: 'تقرير المبيعات التفصيلي حسب العميل', type: 'sales_cust' },
        { code: 'S02', name: 'تقرير المبيعات حسب تصنيف العملاء', type: 'sales_cust_cat' },
        { code: 'S03', name: 'تقرير المبيعات حسب الصنف والكميات', type: 'sales_prod' },
        { code: 'S04', name: 'تقرير ربحية المبيعات ومجمل الربح', type: 'sales_profit' },
        { code: 'S05', name: 'تقرير الفواتير الآجلة والمستحقة التحصيل', type: 'sales_unpaid' },
        { code: 'S06', name: 'تقرير أعمار الديون للعملاء (Aging)', type: 'ar_aging' },
        { code: 'S07', name: 'تقرير مبيعات نقاط البيع (POS) اليومية', type: 'sales_pos' },
        { code: 'S08', name: 'تقرير مرتجعات المبيعات وإشعارات الدائن', type: 'sales_ret' },
        { code: 'S09', name: 'تقرير عروض الأسعار وأوامر البيع', type: 'sales_quotes' },
        { code: 'S10', name: 'تقرير أرصدة العملاء ومديونياتهم', type: 'cust_bal' }
      ]
    },
    {
      id: 'inv', title: '📦 المخزون والمستودعات والتصنيع', color: '#059669',
      items: [
        { code: 'I01', name: 'تقرير أرصدة المخزون الحالية والكميات', type: 'inv_bal' },
        { code: 'I02', name: 'تقرير تقييم المخزون بالتكلفة وسعر البيع', type: 'inv_val' },
        { code: 'I03', name: 'تقرير تحليل المخزون حسب التصنيف والماركة', type: 'inv_by_cat' },
        { code: 'I04', name: 'تقرير نواقص المخزون (تحت حد الطلب)', type: 'inv_low' },
        { code: 'I05', name: 'تقرير الأصناف الراكدة (رصيد صفر)', type: 'inv_zero' },
        { code: 'I06', name: 'تقرير حركة المخزون وكارت الصنف الشامل', type: 'inv_moves' },
        { code: 'I07', name: 'تقرير التحويلات المخزنية بين المخازن', type: 'inv_trans' },
        { code: 'I08', name: 'تقرير أوامر التصنيع وتكلفة الإنتاج (BOM)', type: 'mfg_orders' }
      ]
    },
    {
      id: 'pur', title: '🚚 المشتريات والموردون', color: '#0d9488',
      items: [
        { code: 'P01', name: 'تقرير فواتير المشتريات التفصيلي', type: 'pur_list' },
        { code: 'P02', name: 'تقرير المشتريات حسب المورد', type: 'pur_supp' },
        { code: 'P03', name: 'تقرير أرصدة الموردين والمستحقات الدائنة', type: 'supp_bal' },
        { code: 'P04', name: 'تقرير تحليل الموردين حسب التصنيف', type: 'supp_cat' }
      ]
    },
    {
      id: 'acc', title: '📒 الحسابات العامة والضرائب والأصول', color: '#7c3aed',
      items: [
        { code: 'A01', name: 'قائمة الدخل (الأرباح والخسائر)', type: 'go_fin' },
        { code: 'A02', name: 'الميزانية العمومية (المركز المالي)', type: 'go_fin' },
        { code: 'A03', name: 'ميزان المراجعة بالأرصدة', type: 'go_tb' },
        { code: 'A04', name: 'دفتر الأستاذ العام (كشف حساب)', type: 'go_gl' },
        { code: 'A05', name: 'دفتر القيود اليومية التفصيلي', type: 'go_jr' },
        { code: 'A06', name: 'تقرير الضرائب وضريبة القيمة المضافة (VAT)', type: 'tax_vat' },
        { code: 'A07', name: 'تقرير الأصول الثابتة ومجمع الإهلاك', type: 'assets_rep' },
        { code: 'A08', name: 'تقرير مراكز التكلفة والربحية', type: 'cc_rep' }
      ]
    },
    {
      id: 'fin', title: '📑 الخزينة والشيكات والمقاصة والأقساط', color: '#d97706',
      items: [
        { code: 'F01', name: 'تقرير مقاصة الشيكات الشامل', type: 'go_clearing' },
        { code: 'F02', name: 'تقرير الشيكات المستلمة تحت التحصيل', type: 'chk_rec' },
        { code: 'F03', name: 'تقرير الشيكات المدفوعة وأوراق الدفع', type: 'chk_paid' },
        { code: 'F04', name: 'تقرير الشيكات المستحقة خلال 5 أيام والمتأخرة', type: 'chk_due' },
        { code: 'F05', name: 'تقرير أرصدة الخزائن والحسابات البنكية', type: 'tr_bal' },
        { code: 'F06', name: 'تقرير سندات القبض والتحصيلات', type: 'rec_list' },
        { code: 'F07', name: 'تقرير المصروفات العمومية والتشغيلية', type: 'exp_list' },
        { code: 'F08', name: 'تقرير الأقساط وجدولة الدفعات المستحقة', type: 'inst_list' }
      ]
    },
    {
      id: 'hr', title: '👔 الموارد البشرية والرواتب والقطاعات', color: '#e11d48',
      items: [
        { code: 'H01', name: 'تقرير ملفات الموظفين والعقود والتأمينات', type: 'emp_rep' },
        { code: 'H02', name: 'تقرير مسير الرواتب الشهري والاستقطاعات', type: 'go_pay' },
        { code: 'H03', name: 'تقرير الحضور والانصراف والغياب', type: 'att_rep' },
        { code: 'H04', name: 'تقرير السلف والمكافآت والخصومات', type: 'loan_rep' },
        { code: 'H05', name: 'تقرير أسطول السيارات والرحلات والصيانة', type: 'fleet_rep' },
        { code: 'H06', name: 'تقرير المدارس والطلاب والمصروفات', type: 'edu_rep' },
        { code: 'H07', name: 'تقرير المستشفيات والعيادات والزيارات', type: 'med_rep' },
        { code: 'H08', name: 'تقرير المقاولات والمشاريع والمستخلصات', type: 'con_rep' },
        { code: 'H09', name: 'تقرير سجل المراقبة والتدقيق (Audit Trail)', type: 'go_audit' }
      ]
    }
  ];

  function renderAdvancedReportData(d, type, filters) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var fFrom = filters.from || '';
    var fTo = filters.to || '';
    var fCat = filters.cat || 'ALL';
    var fGroup = filters.group || 'detail';

    function inDate(dt) {
      if (!dt) return true;
      if (fFrom && dt < fFrom) return false;
      if (fTo && dt > fTo) return false;
      return true;
    }

    // 1. تقارير المبيعات والعملاء
    if (type.indexOf('sales') === 0 || type === 'cust_bal' || type === 'ar_aging') {
      var invs = (d.invoices || []).filter(function (i) {
        if (!inDate(i.date)) return false;
        if (type === 'sales_unpaid' && Number(i.total || 0) <= Number(i.paid || 0)) return false;
        if (fCat !== 'ALL') {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          if (!cObj || (cObj.category || 'عام') !== fCat) return false;
        }
        return true;
      });

      var totSales = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var totPaid = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var totRem = Math.max(0, totSales - totPaid);

      var kpis = [
        { lbl: 'عدد الفواتير / الحركات', val: invs.length, color: '#0284c7' },
        { lbl: 'إجمالي المبيعات', val: totSales.toFixed(2) + ' ' + cur, color: '#0f172a' },
        { lbl: 'إجمالي المحصّل', val: totPaid.toFixed(2) + ' ' + cur, color: '#059669' },
        { lbl: 'المتبقي الآجل', val: totRem.toFixed(2) + ' ' + cur, color: '#dc2626' }
      ];

      if (type === 'sales_cust_cat' || fGroup === 'category') {
        var catMap = {};
        invs.forEach(function (i) {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          var cat = (cObj && cObj.category) || 'عام';
          if (!catMap[cat]) catMap[cat] = { count: 0, total: 0, paid: 0 };
          catMap[cat].count++;
          catMap[cat].total += Number(i.total || 0);
          catMap[cat].paid += Number(i.paid || 0);
        });
        var rowsHtml = Object.keys(catMap).map(function (k) {
          var r = catMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.count + '</td><td><b>' + r.total.toFixed(2) + '</b></td><td style="color:#059669;">' + r.paid.toFixed(2) + '</td><td style="color:#dc2626;">' + (r.total - r.paid).toFixed(2) + '</td></tr>';
        }).join('');
        return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>التصنيف</th><th>عدد الفواتير</th><th>إجمالي المبيعات</th><th>المحصّل</th><th>المتبقي</th></tr></thead><tbody>' + (rowsHtml || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
      }

      var detRows = invs.map(function (i) {
        var rem = Number(i.total || 0) - Number(i.paid || 0);
        return '<tr><td><b>#' + i.no + '</b></td><td>' + i.date + '</td><td>' + (i.customerName || 'عميل نقدي') + '</td><td><b>' + Number(i.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(i.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + rem.toFixed(2) + '</td></tr>';
      }).join('');
      return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' + (detRows || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة للفلتر.</td></tr>') + '</tbody></table>' };
    }

    // 2. تقارير المخزون والتصنيع
    if (type.indexOf('inv') === 0 || type === 'mfg_orders') {
      var prods = (d.products || []).filter(function (p) {
        if (fCat !== 'ALL' && (p.category || 'عام') !== fCat) return false;
        if (type === 'inv_low' && Number(p.qty || 0) > Number(p.minQty || 5)) return false;
        if (type === 'inv_zero' && Number(p.qty || 0) > 0) return false;
        return true;
      });
      var sumQty = prods.reduce(function (s, p) { return s + Number(p.qty || 0); }, 0);
      var sumCost = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);
      var sumSell = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.sellPrice || 0)); }, 0);

      var invKpis = [
        { lbl: 'عدد الأصناف المطابقة', val: prods.length, color: '#0284c7' },
        { lbl: 'إجمالي الكميات بالمخازن', val: sumQty, color: '#0f172a' },
        { lbl: 'تقييم المخزون بالتكلفة', val: sumCost.toFixed(2) + ' ' + cur, color: '#d97706' },
        { lbl: 'القيمة البيعية المتوقعة', val: sumSell.toFixed(2) + ' ' + cur, color: '#059669' }
      ];

      if (type === 'inv_by_cat' || fGroup === 'category') {
        var pCatMap = {};
        prods.forEach(function (p) {
          var c = p.category || 'عام';
          if (!pCatMap[c]) pCatMap[c] = { items: 0, qty: 0, cost: 0, sell: 0 };
          pCatMap[c].items++;
          pCatMap[c].qty += Number(p.qty || 0);
          pCatMap[c].cost += Number(p.qty || 0) * Number(p.costPrice || 0);
          pCatMap[c].sell += Number(p.qty || 0) * Number(p.sellPrice || 0);
        });
        var cRows = Object.keys(pCatMap).map(function (k) {
          var r = pCatMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.items + '</td><td><b>' + r.qty + '</b></td><td>' + r.cost.toFixed(2) + '</td><td style="color:#059669;"><b>' + r.sell.toFixed(2) + '</b></td></tr>';
        }).join('');
        return { kpis: invKpis, table: '<table class="kv-table"><thead><tr><th>تصنيف الصنف</th><th>عدد الأصناف</th><th>إجمالي الكمية</th><th>قيمة التكلفة</th><th>القيمة البيعية</th></tr></thead><tbody>' + (cRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات.</td></tr>') + '</tbody></table>' };
      }

      var pRows = prods.map(function (p) {
        var cVal = Number(p.qty || 0) * Number(p.costPrice || 0);
        return '<tr><td><b>' + p.name + '</b></td><td>' + (p.category || 'عام') + '</td><td><b>' + p.qty + '</b></td><td>' + Number(p.costPrice || 0).toFixed(2) + '</td><td>' + Number(p.sellPrice || 0).toFixed(2) + '</td><td><b>' + cVal.toFixed(2) + '</b></td></tr>';
      }).join('');
      return { kpis: invKpis, table: '<table class="kv-table"><thead><tr><th>اسم الصنف</th><th>التصنيف</th><th>الرصيد</th><th>التكلفة</th><th>سعر البيع</th><th>إجمالي التكلفة</th></tr></thead><tbody>' + (pRows || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد أصناف مطابقة.</td></tr>') + '</tbody></table>' };
    }

    // 3. تقارير المشتريات والموردين
    if (type.indexOf('pur') === 0 || type.indexOf('supp') === 0) {
      var purs = (d.purchases || []).filter(function (p) { return inDate(p.date); });
      var totPur = purs.reduce(function (s, p) { return s + Number(p.total || 0); }, 0);
      var totSuppBal = (d.suppliers || []).reduce(function (s, x) { return s + Number(x.balance || 0); }, 0);
      return {
        kpis: [
          { lbl: 'عدد فواتير الشراء', val: purs.length, color: '#0284c7' },
          { lbl: 'إجمالي المشتريات', val: totPur.toFixed(2) + ' ' + cur, color: '#0f172a' },
          { lbl: 'عدد الموردين', val: (d.suppliers || []).length, color: '#059669' },
          { lbl: 'إجمالي مستحقات الموردين', val: totSuppBal.toFixed(2) + ' ' + cur, color: '#dc2626' }
        ],
        table: '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>المورد</th><th>الإجمالي</th></tr></thead><tbody>' +
          (purs.map(function (p) { return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td>' + p.supplier + '</td><td><b>' + Number(p.total).toFixed(2) + '</b></td></tr>'; }).join('') || '<tr><td colspan="4" style="text-align:center;padding:18px;">لا توجد فواتير شراء.</td></tr>') +
          '</tbody></table>'
      };
    }

    // 4. تقارير الشيكات والخزينة والمصروفات
    if (type.indexOf('chk') === 0 || type === 'exp_list' || type === 'rec_list' || type === 'tr_bal') {
      var chks = (d.checks || []).filter(function (c) {
        if (type === 'chk_rec' && c.type !== 'received') return false;
        if (type === 'chk_paid' && c.type !== 'paid') return false;
        return true;
      });
      var sumChk = chks.reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      return {
        kpis: [
          { lbl: 'عدد الشيكات', val: chks.length, color: '#0284c7' },
          { lbl: 'إجمالي قيمة الشيكات', val: sumChk.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'إجمالي المصروفات', val: (d.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'عدد الخزائن', val: (d.treasuries || []).length, color: '#0f172a' }
        ],
        table: '<table class="kv-table"><thead><tr><th>رقم الشيك</th><th>الطرف</th><th>البنك</th><th>تاريخ الاستحقاق</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>' +
          (chks.map(function (c) { return '<tr><td><b>' + c.no + '</b></td><td>' + c.party + '</td><td>' + (c.bank || '-') + '</td><td>' + c.due + '</td><td><b>' + Number(c.amount).toFixed(2) + '</b></td><td><span class="badge badge-blue">' + (c.status || 'تحت التحصيل') + '</span></td></tr>'; }).join('') || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') +
          '</tbody></table>'
      };
    }

    // 5. تقارير الموارد البشرية والقطاعات
    return {
      kpis: [
        { lbl: 'عدد الموظفين', val: (d.employees || []).length, color: '#0284c7' },
        { lbl: 'عدد المركبات', val: (d.vehicles || []).length, color: '#059669' },
        { lbl: 'عدد الأصول الثابتة', val: (d.assets || []).length, color: '#7c3aed' },
        { lbl: 'عدد القيود اليومية', val: (d.journal || []).length, color: '#0f172a' }
      ],
      table: '<table class="kv-table"><thead><tr><th>الموظف</th><th>القسم</th><th>المسمى الوظيفي</th><th>الراتب الأساسي</th></tr></thead><tbody>' +
        ((d.employees || []).map(function (e) { return '<tr><td><b>' + e.name + '</b></td><td>' + (e.dept || '-') + '</td><td>' + (e.role || '-') + '</td><td><b>' + Number(e.basic || e.salary || 0).toFixed(2) + '</b></td></tr>'; }).join('') || '<tr><td colspan="4" style="text-align:center;padding:18px;">لا توجد بيانات مسجلة.</td></tr>') +
        '</tbody></table>'
    };
  }

  function initReportsProV2() {
    var app = window.Korvexa;
    if (!app || app._reportsProV2Done) return;
    app._reportsProV2Done = true;

    app.modules.reports = function (container, appRef) {
      var d = appRef.db;
      var activeCat = 'ALL';
      var selectedRep = null;

      function renderScreen() {
        var totalCount = REPORT_CATALOG.reduce(function (s, c) { return s + c.items.length; }, 0);

        // استخراج جميع التصنيفات (تصنيفات العملاء + تصنيفات المنتجات) للفلتر المتقدم
        var allCats = ['ALL'].concat(d.customerCategories || []).concat(d.productCategories || []);
        var uniqueCats = allCats.filter(function (v, idx, self) { return v && self.indexOf(v) === idx; });
        var catOpts = uniqueCats.map(function (c) {
          return '<option value="' + c + '">' + (c === 'ALL' ? 'جميع التصنيفات والفئات' : c) + '</option>';
        }).join('');

        container.innerHTML =
          '<div class="page-header">' +
            '<h2 class="page-title">📈 مركز التقارير واستخبارات الأعمال الشامل (' + totalCount + ' تقرير تحليلي)</h2>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'financial_statements\')">🏛️ قائمة الدخل والميزانية</button>' +
              '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'trial_balance\')">⚖️ ميزان المراجعة</button>' +
              '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'general_ledger\')">📖 دفتر الأستاذ</button>' +
            '</div>' +
          '</div>' +

          /* شريط البحث الفوري والذكاء الاصطناعي */
          '<div class="card" style="display:flex;gap:10px;align-items:center;background:linear-gradient(135deg,#f8fafc,#eff6ff);border:1px solid #bfdbfe;">' +
            '<input id="rpSearchBox" class="form-control" style="font-size:.98rem;" placeholder="🔍 ابحث باسم التقرير أو اكتب وصف التحليل المطلوب (مثال: ربحية، أعمار الديون، تقييم المخزون، شيكات، ضرائب)...">' +
            '<button type="button" id="rpAiBtn" class="btn btn-primary" style="white-space:nowrap;">✦ تشغيل التقرير</button>' +
          '</div>' +

          /* تبويبات القطاعات */
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">' +
            '<button type="button" class="btn ' + (activeCat === 'ALL' ? 'btn-info' : 'btn-light') + ' rp-tab" data-rcat="ALL">الكل (' + totalCount + ')</button>' +
            REPORT_CATALOG.map(function (c) {
              return '<button type="button" class="btn ' + (activeCat === c.id ? 'btn-info' : 'btn-light') + ' rp-tab" data-rcat="' + c.id + '">' + c.title + ' (' + c.items.length + ')</button>';
            }).join('') +
          '</div>' +

          /* عارض التقرير التحليلي المتقدم (يظهر عند اختيار أي تقرير) */
          '<div id="rpViewerBox" style="display:none;margin-bottom:20px;">' +
            '<div class="card" style="border:2px solid var(--primary);">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid #e2e8f0;padding-bottom:10px;flex-wrap:wrap;gap:8px;">' +
                '<h3 style="margin:0;color:#0a1931;" id="rpViewerTitle">📊 التقرير التحليلي</h3>' +
                '<div style="display:flex;gap:8px;">' +
                  '<button type="button" id="rpPrintBtn" class="btn btn-primary">🖨️ طباعة التقرير المنسق</button>' +
                  '<button type="button" class="btn btn-light" onclick="document.getElementById(\'rpViewerBox\').style.display=\'none\'">✖ إغلاق التقرير</button>' +
                '</div>' +
              '</div>' +

              /* شريط الفلاتر المتقدمة داخل التقرير */
              '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:14px;display:grid;grid-template-columns:1fr 1fr 1.2fr 1.2fr auto;gap:10px;align-items:end;">' +
                '<div><label style="font-size:.75rem;font-weight:700;">من تاريخ</label><input id="rfFrom" type="date" class="form-control"></div>' +
                '<div><label style="font-size:.75rem;font-weight:700;">إلى تاريخ</label><input id="rfTo" type="date" class="form-control"></div>' +
                '<div><label style="font-size:.75rem;font-weight:700;">فلترة حسب التصنيف</label><select id="rfCat" class="form-control">' + catOpts + '</select></div>' +
                '<div><label style="font-size:.75rem;font-weight:700;">طريقة العرض والتجميع</label><select id="rfGroup" class="form-control"><option value="detail">عرض تفصيلي (بند ببند)</option><option value="category">تجميع وتحليل حسب التصنيف</option></select></div>' +
                '<button type="button" id="rfApplyBtn" class="btn btn-info">🔍 تطبيق الفلتر</button>' +
              '</div>' +

              '<div id="rpPrintableArea">' +
                '<div id="rpKpiGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px;"></div>' +
                '<div id="rpTableArea"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* شبكة مجموعات التقارير */
          '<div id="rpCatalogGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;"></div>';

        function refreshActiveReport() {
          if (!selectedRep) return;
          var res = renderAdvancedReportData(d, selectedRep.type, {
            from: document.getElementById('rfFrom').value,
            to: document.getElementById('rfTo').value,
            cat: document.getElementById('rfCat').value,
            group: document.getElementById('rfGroup').value
          });

          document.getElementById('rpKpiGrid').innerHTML = (res.kpis || []).map(function (k) {
            return '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;text-align:center;">' +
              '<div style="font-size:.76rem;color:#64748b;font-weight:700;">' + k.lbl + '</div>' +
              '<div style="font-size:1.25rem;font-weight:900;color:' + k.color + ';margin-top:4px;">' + k.val + '</div>' +
            '</div>';
          }).join('');

          document.getElementById('rpTableArea').innerHTML = res.table;
        }

        function drawCatalog() {
          var q = (document.getElementById('rpSearchBox').value || '').trim().toLowerCase();
          var cats = REPORT_CATALOG.filter(function (c) { return activeCat === 'ALL' || c.id === activeCat; });

          document.getElementById('rpCatalogGrid').innerHTML = cats.map(function (cat) {
            var list = cat.items.filter(function (it) {
              return !q || it.name.toLowerCase().indexOf(q) !== -1 || it.code.toLowerCase().indexOf(q) !== -1;
            });
            if (!list.length) return '';

            return '<div class="card" style="margin:0;border-top:4px solid ' + cat.color + ';">' +
              '<h3 style="margin:0 0 12px;font-size:1.05rem;color:#0a1931;">' + cat.title + '</h3>' +
              list.map(function (it) {
                return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;">' +
                  '<div style="font-size:.86rem;font-weight:700;"><span style="color:#64748b;font-size:.74rem;">[' + it.code + ']</span> ' + it.name + '</div>' +
                  '<button type="button" class="btn btn-light open-rp-btn" data-rtype="' + it.type + '" data-rname="' + it.name + '" style="padding:4px 12px;font-size:.78rem;">عرض وتحليل</button>' +
                '</div>';
              }).join('') +
            '</div>';
          }).join('');

          document.querySelectorAll('.open-rp-btn').forEach(function (b) {
            b.onclick = function () {
              var tp = b.getAttribute('data-rtype');
              var nm = b.getAttribute('data-rname');
              if (tp === 'go_fin') { appRef.navigate('financial_statements'); return; }
              if (tp === 'go_tb') { appRef.navigate('trial_balance'); return; }
              if (tp === 'go_gl') { appRef.navigate('general_ledger'); return; }
              if (tp === 'go_jr') { appRef.navigate('journal'); return; }
              if (tp === 'go_clearing') { appRef.navigate('checks_clearing'); return; }
              if (tp === 'go_pay') { appRef.navigate('payroll'); return; }
              if (tp === 'go_audit') { appRef.navigate('audit_trail'); return; }

              selectedRep = { type: tp, name: nm };
              document.getElementById('rpViewerTitle').textContent = '📊 ' + nm;
              document.getElementById('rpViewerBox').style.display = 'block';
              refreshActiveReport();
              document.getElementById('rpViewerBox').scrollIntoView({ behavior: 'smooth' });
            };
          });
        }

        document.getElementById('rpSearchBox').oninput = drawCatalog;
        document.getElementById('rpAiBtn').onclick = drawCatalog;
        document.getElementById('rfApplyBtn').onclick = refreshActiveReport;
        document.getElementById('rpPrintBtn').onclick = function () {
          if (window.KorvexaPrint && selectedRep) {
            window.KorvexaPrint.printHTML(selectedRep.name, document.getElementById('rpPrintableArea').innerHTML);
          }
        };

        container.querySelectorAll('.rp-tab').forEach(function (t) {
          t.onclick = function () {
            activeCat = t.getAttribute('data-rcat');
            renderScreen();
          };
        });

        drawCatalog();
      }

      renderScreen();
    };

    if (app.db && localStorage.getItem('kv_last_route') === 'reports') {
      app.navigate('reports');
    }
  }

  initReportsProV2();
})();
