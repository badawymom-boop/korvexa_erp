/* korvexa-reports-pro.js v18.0 — نظام التقارير الشامل (قائمة السايدبار المطوية + بطاقات التفاصيل/الملخص + التحليل المتقدم حسب التصنيفات) */
(function () {
  'use strict';

  var DAF_REPORTS = [
    {
      id: 'sales', menuTitle: 'تقارير المبيعات', pageTitle: 'تقارير المبيعات والربحية',
      groups: [
        {
          title: 'تقارير متابعة الفواتير المقسمة وحسب التصنيفات',
          rows: [
            { code: 'S01', name: 'المبيعات حسب العميل', icon: '👤', color: '#0284c7', type: 'sales_cust', dual: true },
            { code: 'S02', name: 'المبيعات حسب تصنيف العملاء', icon: '🏷️', color: '#8b5cf6', type: 'sales_cust_cat', dual: true },
            { code: 'S03', name: 'المبيعات حسب الصنف والكميات', icon: '🧾', color: '#e11d48', type: 'sales_prod', dual: true },
            { code: 'S04', name: 'المبيعات حسب تصنيف الأصناف', icon: '🗂️', color: '#0d9488', type: 'sales_prod_cat', dual: true },
            { code: 'S05', name: 'ربحية الفواتير ومجمل الربح', icon: '📈', color: '#10b981', type: 'sales_profit', dual: true },
            { code: 'S06', name: 'مطابقة الفواتير والمرتجعات', icon: '🔄', color: '#64748b', type: 'sales_cust', dual: false }
          ]
        },
        {
          title: 'تقارير مبيعات المنتجات والفواتير بالمدة الزمنية',
          rows: [
            { code: 'S07', name: 'المبيعات اليومية للمنتجات', icon: '📅', color: '#0284c7', type: 'sales_prod', dual: true },
            { code: 'S08', name: 'المبيعات الأسبوعية للمنتجات', icon: '📆', color: '#6366f1', type: 'sales_prod', dual: true },
            { code: 'S09', name: 'المبيعات الشهرية للمنتجات', icon: '🗓️', color: '#64748b', type: 'sales_prod', dual: true },
            { code: 'S10', name: 'المبيعات السنوية للمنتجات', icon: '🏆', color: '#10b981', type: 'sales_prod', dual: true }
          ]
        },
        {
          title: 'تقارير المدفوعات والتحصيلات المقسمة',
          rows: [
            { code: 'S11', name: 'المدفوعات حسب العميل', icon: '💳', color: '#f59e0b', type: 'sales_paid', dual: true },
            { code: 'S12', name: 'المدفوعات حسب تصنيف العملاء', icon: '📂', color: '#10b981', type: 'sales_paid_cat', dual: true },
            { code: 'S13', name: 'الفواتير الآجلة والمستحقة التحصيل', icon: '⏳', color: '#dc2626', type: 'sales_unpaid', dual: true },
            { code: 'S14', name: 'مبيعات نقاط البيع (POS) اليومية', icon: '🖥️', color: '#0284c7', type: 'sales_cust', dual: true }
          ]
        }
      ]
    },
    {
      id: 'purchases', menuTitle: 'تقارير المشتريات', pageTitle: 'تقارير المشتريات والموردين',
      groups: [
        {
          title: 'تقارير متابعة فواتير الشراء والتصنيفات',
          rows: [
            { code: 'P01', name: 'المشتريات حسب المورد', icon: '🚚', color: '#0d9488', type: 'pur_supp', dual: true },
            { code: 'P02', name: 'المشتريات حسب تصنيف الموردين', icon: '🏷️', color: '#8b5cf6', type: 'pur_supp_cat', dual: true },
            { code: 'P03', name: 'أرصدة الموردين والمستحقات الدائنة', icon: '💳', color: '#e11d48', type: 'supp_bal', dual: false },
            { code: 'P04', name: 'أعمار ديون الموردين (AP Aging)', icon: '⏳', color: '#f59e0b', type: 'supp_bal', dual: false }
          ]
        },
        {
          title: 'تقارير المشتريات حسب المدة الزمنية',
          rows: [
            { code: 'P05', name: 'المشتريات اليومية والشهرية', icon: '📅', color: '#6366f1', type: 'pur_supp', dual: true },
            { code: 'P06', name: 'ضرائب المشتريات القابلة للخصم', icon: '🏛️', color: '#10b981', type: 'pur_supp', dual: false }
          ]
        }
      ]
    },
    {
      id: 'accounting', menuTitle: 'تقارير الحسابات العامة', pageTitle: 'تقارير الحسابات العامة والقوائم المالية',
      groups: [
        {
          title: 'القوائم المالية الختامية وموازين المراجعة',
          rows: [
            { code: 'A01', name: 'قائمة الدخل (الأرباح والخسائر)', icon: '📈', color: '#10b981', route: 'financial_statements', dual: false },
            { code: 'A02', name: 'الميزانية العمومية (المركز المالي)', icon: '🏛️', color: '#0284c7', route: 'financial_statements', dual: false },
            { code: 'A03', name: 'ميزان المراجعة بالأرصدة', icon: '⚖️', color: '#7c3aed', route: 'trial_balance', dual: false },
            { code: 'A04', name: 'دفتر الأستاذ العام (كشف حساب)', icon: '📖', color: '#0f172a', route: 'general_ledger', dual: false },
            { code: 'A05', name: 'دفتر القيود اليومية التفصيلي', icon: '📒', color: '#d97706', route: 'journal', dual: false }
          ]
        },
        {
          title: 'الضرائب والأصول الثابتة والمصروفات',
          rows: [
            { code: 'A06', name: 'إقرار ضريبة القيمة المضافة (VAT)', icon: '🧾', color: '#e11d48', type: 'exp_list', dual: false },
            { code: 'A07', name: 'تحليل المصروفات حسب البند والتصنيف', icon: '💸', color: '#f59e0b', type: 'exp_list', dual: true },
            { code: 'A08', name: 'الأصول الثابتة ومجمع الإهلاك', icon: '🏢', color: '#6366f1', route: 'assets', dual: false },
            { code: 'A09', name: 'فحص التوازن المحاسبي للنظام', icon: '🛡️', color: '#059669', route: 'system_diagnostics', dual: false }
          ]
        }
      ]
    },
    {
      id: 'checks', menuTitle: 'تقارير الشيكات', pageTitle: 'تقارير الشيكات والمقاصة والخزينة',
      groups: [
        {
          title: 'حافظة الشيكات والمقاصة',
          rows: [
            { code: 'F01', name: 'تقرير مقاصة الشيكات الشامل', icon: '📑', color: '#0284c7', route: 'checks_clearing', dual: false },
            { code: 'F02', name: 'الشيكات المستلمة تحت التحصيل', icon: '📥', color: '#10b981', route: 'checks_received', dual: false },
            { code: 'F03', name: 'الشيكات المدفوعة وأوراق الدفع', icon: '📤', color: '#e11d48', route: 'checks_paid', dual: false },
            { code: 'F04', name: 'أرصدة الخزائن والحسابات البنكية', icon: '🏦', color: '#f59e0b', route: 'treasury', dual: false }
          ]
        }
      ]
    },
    {
      id: 'mfg', menuTitle: 'تقارير التصنيع', pageTitle: 'تقارير التصنيع والإنتاج (BOM)',
      groups: [
        {
          title: 'أوامر التشغيل وتكلفة الإنتاج',
          rows: [
            { code: 'M01', name: 'أوامر التصنيع والتشغيل', icon: '🏭', color: '#0284c7', route: 'mfg_orders', dual: true },
            { code: 'M02', name: 'قوائم مكونات التصنيع (BOM)', icon: '⚙️', color: '#6366f1', route: 'mfg_bom', dual: false },
            { code: 'M03', name: 'تقييم تكلفة الإنتاج الفعلي', icon: '📊', color: '#10b981', type: 'inv_val', dual: false }
          ]
        }
      ]
    },
    {
      id: 'hr', menuTitle: 'تقارير الموظفين', pageTitle: 'تقارير الموارد البشرية والرواتب',
      groups: [
        {
          title: 'شؤون العاملين ومسير الرواتب',
          rows: [
            { code: 'H01', name: 'كشف بيانات الموظفين الشامل', icon: '👔', color: '#0284c7', route: 'employees', dual: false },
            { code: 'H02', name: 'مسير الرواتب الشهري والبدلات', icon: '💵', color: '#10b981', route: 'payroll', dual: true },
            { code: 'H03', name: 'الحضور والانصراف والغياب', icon: '🕒', color: '#f59e0b', route: 'attendance', dual: false },
            { code: 'H04', name: 'السلف والمكافآت والخصومات', icon: '📋', color: '#7c3aed', route: 'loans', dual: false }
          ]
        }
      ]
    },
    {
      id: 'customers', menuTitle: 'تقارير العملاء', pageTitle: 'تقارير العملاء والمديونيات والتصنيفات',
      groups: [
        {
          title: 'كشوف حسابات العملاء وأعمار الديون',
          rows: [
            { code: 'C01', name: 'أرصدة العملاء ومديونياتهم الحالية', icon: '👥', color: '#0284c7', type: 'cust_bal', dual: true },
            { code: 'C02', name: 'تحليل العملاء حسب التصنيف والفئة', icon: '🏷️', color: '#10b981', type: 'cust_by_cat', dual: true },
            { code: 'C03', name: 'أعمار الديون للعملاء (Aging Report)', icon: '⏳', color: '#e11d48', type: 'ar_aging', dual: false }
          ]
        }
      ]
    },
    {
      id: 'inventory', menuTitle: 'تقارير المخزون', pageTitle: 'تقارير المخزون والمستودعات والتصنيفات',
      groups: [
        {
          title: 'تقييم المخزون وحركة الأصناف حسب التصنيف والماركة',
          rows: [
            { code: 'I01', name: 'أرصدة المخزون الحالية والكميات', icon: '📦', color: '#0284c7', type: 'inv_bal', dual: true },
            { code: 'I02', name: 'تقييم المخزون بالتكلفة وسعر البيع', icon: '💰', color: '#10b981', type: 'inv_val', dual: true },
            { code: 'I03', name: 'تحليل المخزون حسب التصنيف', icon: '🗂️', color: '#7c3aed', type: 'inv_by_cat', dual: true },
            { code: 'I04', name: 'تحليل المخزون حسب الماركة', icon: '🔖', color: '#0d9488', type: 'inv_by_brand', dual: true },
            { code: 'I05', name: 'نواقص المخزون (تحت حد الطلب)', icon: '⚠️', color: '#f59e0b', type: 'inv_low', dual: false },
            { code: 'I06', name: 'حركة كارت الصنف التفصيلية', icon: '🔄', color: '#64748b', route: 'stock_card', dual: false }
          ]
        }
      ]
    },
    {
      id: 'audit', menuTitle: 'سجل النشاطات للحساب', pageTitle: 'سجل النشاطات والمراقبة والتدقيق',
      groups: [
        {
          title: 'الرقابة والأمان وسجل المستخدمين',
          rows: [
            { code: 'X01', name: 'سجل مراقبة حركات المستخدمين (Audit Trail)', icon: '🛡️', color: '#0f172a', route: 'audit_trail', dual: false },
            { code: 'X02', name: 'فحص سلامة وتوازن النظام', icon: '✅', color: '#059669', route: 'system_diagnostics', dual: false }
          ]
        }
      ]
    }
  ];

  var currentSectionId = 'sales';
  var activeSingleReport = null;
  var activeViewMode = 'details';
  var sidebarExpanded = true;

  function buildReportTableAndKpis(d, item, mode, filters) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var type = item.type || 'sales_cust';
    var fFrom = filters.from || '';
    var fTo = filters.to || '';
    var fCat = filters.cat || 'ALL';
    var groupMode = filters.group || (mode === 'summary' ? 'category' : 'detail');

    function inRange(dt) {
      if (!dt) return true;
      if (fFrom && dt < fFrom) return false;
      if (fTo && dt > fTo) return false;
      return true;
    }

    // 1. تقارير المبيعات والعملاء
    if (type.indexOf('sales') === 0 || type.indexOf('cust') === 0 || type === 'ar_aging') {
      var invs = (d.invoices || []).filter(function (i) {
        if (!inRange(i.date)) return false;
        if (type === 'sales_unpaid' && Number(i.total || 0) <= Number(i.paid || 0)) return false;
        if ((type === 'sales_paid' || type === 'sales_paid_cat') && Number(i.paid || 0) <= 0) return false;
        if (fCat !== 'ALL') {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          var custCat = (cObj && cObj.category) || 'عام';
          // فحص تصنيف العميل أو تصنيف الصنف داخل الفاتورة
          var hasProdCat = (i.items || []).some(function (it) {
            var pObj = (d.products || []).find(function (p) { return p.name === it.name || p.id === it.productId; });
            return pObj && (pObj.category || 'عام') === fCat;
          });
          if (custCat !== fCat && !hasProdCat) return false;
        }
        return true;
      });

      var totS = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var totP = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var totR = Math.max(0, totS - totP);

      var kpis = [
        { lbl: 'عدد الفواتير / العمليات', val: invs.length, color: '#0284c7' },
        { lbl: 'إجمالي المبيعات', val: totS.toFixed(2) + ' ' + cur, color: '#0a1931' },
        { lbl: 'إجمالي المحصّل', val: totP.toFixed(2) + ' ' + cur, color: '#059669' },
        { lbl: 'المتبقي الآجل', val: totR.toFixed(2) + ' ' + cur, color: '#dc2626' }
      ];

      if (type === 'cust_by_cat' || type === 'cust_bal' || type === 'ar_aging') {
        var custs = (d.customers || []).filter(function (c) {
          return fCat === 'ALL' || (c.category || 'عام') === fCat;
        });
        if (type === 'cust_by_cat' || groupMode === 'category') {
          var catGrp = {};
          custs.forEach(function (c) {
            var k = c.category || 'عام';
            if (!catGrp[k]) catGrp[k] = { cnt: 0, bal: 0 };
            catGrp[k].cnt++;
            catGrp[k].bal += Number(c.balance || 0);
          });
          var cgRows = Object.keys(catGrp).map(function (k) {
            return '<tr><td><b>' + k + '</b></td><td>' + catGrp[k].cnt + '</td><td style="color:#dc2626;"><b>' + catGrp[k].bal.toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('');
          return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>تصنيف العملاء</th><th>عدد العملاء</th><th>إجمالي المديونية</th></tr></thead><tbody>' + (cgRows || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد بيانات.</td></tr>') + '</tbody></table>' };
        }
        var cListRows = custs.map(function (c) {
          return '<tr><td><b>' + c.name + '</b></td><td><span class="badge badge-blue">' + (c.category || 'عام') + '</span></td><td>' + (c.phone || '-') + '</td><td style="color:#dc2626;"><b>' + Number(c.balance || 0).toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('');
        return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>اسم العميل</th><th>التصنيف</th><th>الهاتف</th><th>الرصيد المستحق</th></tr></thead><tbody>' + (cListRows || '<tr><td colspan="4" style="text-align:center;padding:18px;">لا يوجد عملاء مطابقون.</td></tr>') + '</tbody></table>' };
      }

      if (type === 'sales_cust_cat' || type === 'sales_paid_cat' || type === 'sales_prod_cat' || groupMode === 'category' || groupMode === 'prod_category') {
        var map = {};
        if (type === 'sales_prod_cat' || groupMode === 'prod_category') {
          invs.forEach(function (i) {
            (i.items || []).forEach(function (it) {
              var pObj = (d.products || []).find(function (p) { return p.name === it.name || p.id === it.productId; });
              var pCat = (pObj && pObj.category) || 'عام';
              if (fCat !== 'ALL' && pCat !== fCat) return;
              if (!map[pCat]) map[pCat] = { count: 0, total: 0, paid: 0 };
              map[pCat].count += Number(it.qty || 1);
              map[pCat].total += Number(it.total || (Number(it.qty || 1) * Number(it.price || 0)));
            });
          });
          var pcRows = Object.keys(map).map(function (k) {
            return '<tr><td><b>' + k + '</b></td><td>' + map[k].count + '</td><td><b>' + map[k].total.toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('');
          return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>تصنيف الأصناف</th><th>الكمية المباعة</th><th>إجمالي المبيعات</th></tr></thead><tbody>' + (pcRows || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
        }

        invs.forEach(function (i) {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          var key = (cObj && cObj.category) || 'عام';
          if (!map[key]) map[key] = { count: 0, total: 0, paid: 0 };
          map[key].count++; map[key].total += Number(i.total || 0); map[key].paid += Number(i.paid || 0);
        });
        var sRows = Object.keys(map).map(function (k) {
          var r = map[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.count + '</td><td><b>' + r.total.toFixed(2) + '</b></td><td style="color:#059669;">' + r.paid.toFixed(2) + '</td><td style="color:#dc2626;">' + (r.total - r.paid).toFixed(2) + '</td></tr>';
        }).join('');
        return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>تصنيف العملاء</th><th>عدد الفواتير</th><th>الإجمالي</th><th>المحصّل</th><th>المتبقي</th></tr></thead><tbody>' + (sRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
      }

      var rows = invs.map(function (i) {
        var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
        var cCat = (cObj && cObj.category) || 'عام';
        return '<tr><td><b>#' + i.no + '</b></td><td>' + i.date + '</td><td>' + (i.customerName || 'نقدي') + '</td><td><span class="badge badge-blue">' + cCat + '</span></td><td><b>' + Number(i.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(i.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + (Number(i.total) - Number(i.paid || 0)).toFixed(2) + '</td></tr>';
      }).join('');
      return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>التصنيف</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' + (rows || '<tr><td colspan="7" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
    }

    // 2. تقارير المخزون والتصنيفات والماركات
    if (type.indexOf('inv') === 0) {
      var prods = (d.products || []).filter(function (p) {
        if (fCat !== 'ALL' && (p.category || 'عام') !== fCat && (p.brand || '') !== fCat) return false;
        if (type === 'inv_low' && Number(p.qty || 0) > Number(p.minQty || 5)) return false;
        return true;
      });
      var sumQ = prods.reduce(function (s, p) { return s + Number(p.qty || 0); }, 0);
      var sumC = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);
      var sumS = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.sellPrice || 0)); }, 0);

      var invKpis = [
        { lbl: 'عدد الأصناف', val: prods.length, color: '#0284c7' },
        { lbl: 'إجمالي الكميات', val: sumQ, color: '#0a1931' },
        { lbl: 'تقييم التكلفة', val: sumC.toFixed(2) + ' ' + cur, color: '#d97706' },
        { lbl: 'القيمة البيعية', val: sumS.toFixed(2) + ' ' + cur, color: '#059669' }
      ];

      if (type === 'inv_by_cat' || type === 'inv_by_brand' || groupMode === 'category' || groupMode === 'prod_category') {
        var isBrand = (type === 'inv_by_brand');
        var pMap = {};
        prods.forEach(function (p) {
          var key = isBrand ? (p.brand || 'بدون ماركة') : (p.category || 'عام');
          if (!pMap[key]) pMap[key] = { cnt: 0, qty: 0, cost: 0, sell: 0 };
          pMap[key].cnt++; pMap[key].qty += Number(p.qty || 0); pMap[key].cost += Number(p.qty || 0) * Number(p.costPrice || 0); pMap[key].sell += Number(p.qty || 0) * Number(p.sellPrice || 0);
        });
        var pCatRows = Object.keys(pMap).map(function (k) {
          var r = pMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.cnt + '</td><td><b>' + r.qty + '</b></td><td>' + r.cost.toFixed(2) + '</td><td style="color:#059669;"><b>' + r.sell.toFixed(2) + '</b></td></tr>';
        }).join('');
        return { kpis: invKpis, table: '<table class="kv-table"><thead><tr><th>' + (isBrand ? 'الماركة' : 'التصنيف') + '</th><th>الأصناف</th><th>الكمية</th><th>قيمة التكلفة</th><th>القيمة البيعية</th></tr></thead><tbody>' + (pCatRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات.</td></tr>') + '</tbody></table>' };
      }

      var pRows = prods.map(function (p) {
        return '<tr><td><b>' + p.name + '</b></td><td><span class="badge badge-blue">' + (p.category || 'عام') + '</span></td><td>' + (p.brand || '-') + '</td><td><b>' + p.qty + '</b></td><td>' + Number(p.costPrice || 0).toFixed(2) + '</td><td>' + Number(p.sellPrice || 0).toFixed(2) + '</td><td><b>' + (Number(p.qty || 0) * Number(p.costPrice || 0)).toFixed(2) + '</b></td></tr>';
      }).join('');
      return { kpis: invKpis, table: '<table class="kv-table"><thead><tr><th>الصنف</th><th>التصنيف</th><th>الماركة</th><th>الرصيد</th><th>التكلفة</th><th>سعر البيع</th><th>إجمالي التكلفة</th></tr></thead><tbody>' + (pRows || '<tr><td colspan="7" style="text-align:center;padding:18px;">لا توجد أصناف.</td></tr>') + '</tbody></table>' };
    }

    // 3. تقارير المشتريات والمصروفات
    var purs = (d.purchases || []).filter(function (p) { return inRange(p.date); });
    var exps = (d.expenses || []).filter(function (e) { return inRange(e.date); });
    return {
      kpis: [
        { lbl: 'المشتريات', val: purs.reduce(function (s, p) { return s + Number(p.total || 0); }, 0).toFixed(2) + ' ' + cur, color: '#0284c7' },
        { lbl: 'المصروفات', val: exps.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#dc2626' },
        { lbl: 'الشيكات', val: (d.checks || []).length, color: '#d97706' },
        { lbl: 'الموظفون', val: (d.employees || []).length, color: '#059669' }
      ],
      table: '<table class="kv-table"><thead><tr><th>المرجع / البيان</th><th>التاريخ</th><th>القيمة</th></tr></thead><tbody>' +
        ((type === 'exp_list' ? exps : (d.journal || []).slice(0, 30)).map(function (row) {
          if (type === 'exp_list') {
            return '<tr><td><b>' + row.desc + '</b></td><td>' + row.date + '</td><td style="color:#dc2626;"><b>' + Number(row.amount || 0).toFixed(2) + ' ' + cur + '</b></td></tr>';
          }
          var amt = (row.lines || []).reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
          return '<tr><td><b>#' + row.no + '</b> — ' + row.memo + '</td><td>' + row.date + '</td><td><b>' + amt.toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('') || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد بيانات في الفترة المحددة.</td></tr>') +
        '</tbody></table>'
    };
  }

  function syncReportsSubmenuInSidebar() {
    var sb = document.querySelector('.sidebar');
    if (!sb) return;

    var repRow = null;
    var candidates = sb.querySelectorAll('div, a, li, button');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.offsetHeight > 20 && el.offsetHeight < 65 && el.textContent.trim() === 'التقارير') {
        repRow = el;
        break;
      }
    }
    if (!repRow) return;

    var subList = document.getElementById('kvDaftraReportsSubmenu');
    if (!subList) {
      subList = document.createElement('div');
      subList.id = 'kvDaftraReportsSubmenu';
      subList.style.cssText = 'width:100%;box-sizing:border-box;background:#f8fafc;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:4px 0;display:block;';

      subList.innerHTML = DAF_REPORTS.map(function (sec) {
        var isSel = (sec.id === currentSectionId && !activeSingleReport);
        return '<div class="kv-rep-subitem" data-secid="' + sec.id + '" style="padding:8px 32px 8px 12px;font-size:.82rem;font-weight:' + (isSel ? '800' : '600') + ';color:' + (isSel ? '#0284c7' : '#334155') + ';background:' + (isSel ? '#e0f2fe' : 'transparent') + ';cursor:pointer;transition:.15s;border-right:3px solid ' + (isSel ? '#0284c7' : 'transparent') + ';">' +
          sec.menuTitle +
        '</div>';
      }).join('');

      subList.querySelectorAll('.kv-rep-subitem').forEach(function (item) {
        item.onclick = function (e) {
          e.stopPropagation();
          currentSectionId = item.getAttribute('data-secid');
          activeSingleReport = null;
          syncReportsSubmenuInSidebar();
          if (window.Korvexa) window.Korvexa.navigate('reports');
        };
      });
    } else {
      subList.querySelectorAll('.kv-rep-subitem').forEach(function (item) {
        var isSel = (item.getAttribute('data-secid') === currentSectionId && !activeSingleReport);
        item.style.fontWeight = isSel ? '800' : '600';
        item.style.color = isSel ? '#0284c7' : '#334155';
        item.style.background = isSel ? '#e0f2fe' : 'transparent';
        item.style.borderRightColor = isSel ? '#0284c7' : 'transparent';
      });
    }

    subList.style.display = sidebarExpanded ? 'block' : 'none';

    if (subList.parentNode !== repRow.parentNode || subList.previousSibling !== repRow) {
      repRow.parentNode.insertBefore(subList, repRow.nextSibling);
    }

    if (!repRow.getAttribute('data-daf-rep-bound')) {
      repRow.setAttribute('data-daf-rep-bound', '1');
      repRow.style.cursor = 'pointer';
      repRow.addEventListener('click', function () {
        sidebarExpanded = !sidebarExpanded;
        subList.style.display = sidebarExpanded ? 'block' : 'none';
      });
    }
  }

  function initDaftraReportsSystem() {
    var app = window.Korvexa;
    if (!app || app._daftraReportsV18Done) return;
    app._daftraReportsV18Done = true;

    var obs = new MutationObserver(function () {
      syncReportsSubmenuInSidebar();
    });
    obs.observe(document.body, { childList: true, subtree: true });

    app.modules.reports = function (container, appRef) {
      var d = appRef.db;
      var sec = DAF_REPORTS.find(function (s) { return s.id === currentSectionId; }) || DAF_REPORTS[0];

      // 1. شاشة بطاقات القسم المصنفة
      if (!activeSingleReport) {
        container.innerHTML =
          '<div class="page-header">' +
            '<h2 class="page-title">📊 ' + sec.pageTitle + '</h2>' +
            '<div style="display:flex;gap:8px;">' +
              '<input id="dafRepQuickSearch" class="form-control" style="width:240px;" placeholder="🔍 ابحث في تقارير القسم...">' +
            '</div>' +
          '</div>' +
          '<div id="dafRepCardsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">' +
            sec.groups.map(function (grp) {
              return '<div class="card daf-rep-card" style="margin:0;padding:18px 20px;">' +
                '<div style="display:flex;align-items:center;gap:8px;font-weight:900;font-size:.98rem;color:#0f172a;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #f1f5f9;">' +
                  '<span style="font-size:1.1rem;">📑</span><span>' + grp.title + '</span>' +
                '</div>' +
                grp.rows.map(function (r) {
                  var btnsHtml = r.dual
                    ? '<div style="display:flex;gap:14px;align-items:center;">' +
                        '<span class="daf-open-rep" data-rcode="' + r.code + '" data-mode="details" style="cursor:pointer;font-size:.82rem;font-weight:700;color:#475569;display:inline-flex;align-items:center;gap:4px;">📄 التفاصيل</span>' +
                        '<span class="daf-open-rep" data-rcode="' + r.code + '" data-mode="summary" style="cursor:pointer;font-size:.82rem;font-weight:700;color:#475569;display:inline-flex;align-items:center;gap:4px;">📊 الملخص</span>' +
                      '</div>'
                    : '<span class="daf-open-rep" data-rcode="' + r.code + '" data-mode="details" style="cursor:pointer;font-size:.82rem;font-weight:700;color:#475569;display:inline-flex;align-items:center;gap:4px;">👁️ عرض</span>';

                  return '<div class="daf-rep-row" style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f8fafc;">' +
                    '<div style="display:flex;align-items:center;gap:12px;">' +
                      '<div style="width:36px;height:36px;border-radius:9px;background:' + r.color + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.05rem;">' + r.icon + '</div>' +
                      '<span style="font-weight:700;font-size:.88rem;color:#1e293b;">' + r.name + '</span>' +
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

      // 2. شاشة التقرير التحليلي بالفلاتر المتقدمة والتصنيفات
      var allCats = ['ALL'].concat(d.customerCategories || []).concat(d.productCategories || []);
      var uniqueCats = allCats.filter(function (v, idx, self) { return v && self.indexOf(v) === idx; });
      var catOpts = uniqueCats.map(function (c) {
        return '<option value="' + c + '">' + (c === 'ALL' ? 'جميع التصنيفات والفئات' : c) + '</option>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📊 ' + activeSingleReport.name + ' (' + (activeViewMode === 'summary' ? 'ملخص' : 'تفصيلي') + ')</h2>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<button type="button" id="backToSecReportsBtn" class="btn btn-light">➡️ عودة لـ ' + sec.menuTitle + '</button>' +
            '<button type="button" id="repInstantPrintBtn" class="btn btn-primary">🖨️ طباعة فورية</button>' +
            '<div style="position:relative;">' +
              '<button type="button" id="repUnifiedExportBtn" class="btn btn-info">📤 تصدير التقرير ▼</button>' +
              '<div id="repUnifiedExportMenu" style="display:none;position:absolute;left:0;top:42px;min-width:230px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,0.16);z-index:9999;padding:6px;">' +
                '<button type="button" class="dots-item" data-fmt="pdf_full">📄 تصدير PDF (كامل بالملخص)</button>' +
                '<button type="button" class="dots-item" data-fmt="pdf_no_chart">📑 تصدير PDF (جداول فقط)</button>' +
                '<button type="button" class="dots-item" data-fmt="excel">📊 تصدير Excel (.xls)</button>' +
                '<button type="button" class="dots-item" data-fmt="csv">📋 تصدير CSV</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card" style="display:grid;grid-template-columns:1fr 1fr 1.2fr 1.3fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.76rem;font-weight:700;">من تاريخ</label><input id="fRepFrom" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">إلى تاريخ</label><input id="fRepTo" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">فلتر التصنيف / الفئة</label><select id="fRepCat" class="form-control">' + catOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">التجميع والتحليل</label><select id="fRepGroup" class="form-control">' +
            '<option value="detail" ' + (activeViewMode === 'details' ? 'selected' : '') + '>عرض تفصيلي (بند ببند)</option>' +
            '<option value="category" ' + (activeViewMode === 'summary' ? 'selected' : '') + '>تجميع حسب تصنيف العملاء/الفئة</option>' +
            '<option value="prod_category">تجميع حسب تصنيف الأصناف</option>' +
          '</select></div>' +
          '<button type="button" id="fRepApplyBtn" class="btn btn-primary">🔍 تحديث</button>' +
        '</div>' +

        '<div id="repFullExportWrap">' +
          '<div id="repKpisRow" style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px;"></div>' +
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
          group: document.getElementById('fRepGroup').value
        });

        document.getElementById('repKpisRow').innerHTML = (res.kpis || []).map(function (k) {
          return '<div class="card" style="margin:0;text-align:center;padding:14px;">' +
            '<div style="font-size:.78rem;color:#64748b;font-weight:700;">' + k.lbl + '</div>' +
            '<div style="font-size:1.3rem;font-weight:900;color:' + k.color + ';margin-top:4px;">' + k.val + '</div>' +
          '</div>';
        }).join('');

        document.getElementById('repTableArea').innerHTML = res.table;
      }

      document.getElementById('fRepApplyBtn').onclick = refreshView;
      document.getElementById('repInstantPrintBtn').onclick = function () {
        if (window.KorvexaPrint) window.KorvexaPrint.printHTML(activeSingleReport.name, document.getElementById('repFullExportWrap').innerHTML);
      };

      var expBtn = document.getElementById('repUnifiedExportBtn');
      var expMenu = document.getElementById('repUnifiedExportMenu');
      expBtn.onclick = function (e) {
        e.stopPropagation();
        expMenu.style.display = (expMenu.style.display === 'none') ? 'block' : 'none';
      };
      document.addEventListener('click', function () { if (expMenu) expMenu.style.display = 'none'; });

      expMenu.querySelectorAll('[data-fmt]').forEach(function (itemBtn) {
        itemBtn.onclick = function () {
          var fmt = itemBtn.getAttribute('data-fmt');
          expMenu.style.display = 'none';
          var tbl = document.querySelector('#repTableArea table');
          if (fmt === 'pdf_full') {
            if (window.KorvexaPrint) window.KorvexaPrint.printHTML(activeSingleReport.name, document.getElementById('repFullExportWrap').innerHTML);
          } else if (fmt === 'pdf_no_chart') {
            if (window.KorvexaPrint) window.KorvexaPrint.printHTML(activeSingleReport.name, tbl ? tbl.outerHTML : '');
          } else if (fmt === 'excel' && tbl) {
            var blob = new Blob(['\ufeff<html dir="rtl"><head><meta charset="utf-8"></head><body>' + tbl.outerHTML + '</body></html>'], { type: 'application/vnd.ms-excel' });
            var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Korvexa_' + activeSingleReport.code + '.xls'; a.click();
          } else if (fmt === 'csv' && tbl) {
            var rows = [];
            tbl.querySelectorAll('tr').forEach(function (tr) {
              var cols = []; tr.querySelectorAll('th,td').forEach(function (td) { cols.push(td.textContent.trim()); }); rows.push(cols);
            });
            if (window.KorvexaPrint && rows.length > 1) window.KorvexaPrint.exportCSV('Korvexa_' + activeSingleReport.code, rows[0], rows.slice(1));
          }
        };
      });

      refreshView();
    };

    syncReportsSubmenuInSidebar();
  }

  initDaftraReportsSystem();
})();
