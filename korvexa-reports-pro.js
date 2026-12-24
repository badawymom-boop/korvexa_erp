/* korvexa-reports-pro.js v21.0 — منظومة التقارير الشاملة (12 قسماً بالقائمة المنسدلة الأصلية + محرك التحليل الكامل) */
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
            { code: 'S06', name: 'مطابقة الفواتير والمرتجعات', icon: '🔄', color: '#64748b', type: 'sales_returns_rep', dual: false }
          ]
        },
        {
          title: 'تقارير مبيعات المنتجات والمدفوعات',
          rows: [
            { code: 'S07', name: 'المبيعات اليومية والشهرية للمنتجات', icon: '📅', color: '#0284c7', type: 'sales_prod', dual: true },
            { code: 'S08', name: 'المدفوعات والتحصيلات حسب العميل', icon: '💳', color: '#f59e0b', type: 'sales_paid', dual: true },
            { code: 'S09', name: 'الفواتير الآجلة والمستحقة التحصيل', icon: '⏳', color: '#dc2626', type: 'sales_unpaid', dual: true },
            { code: 'S10', name: 'إشعارات الدائن والخصومات الممنوحة', icon: '📑', color: '#6366f1', route: 'credit_notes', dual: false }
          ]
        }
      ]
    },
    {
      id: 'pos', menuTitle: 'تقارير نقاط البيع (POS)', pageTitle: 'تقارير نقاط البيع والكاشير والورديات',
      groups: [
        {
          title: 'مبيعات الكاشير والورديات',
          rows: [
            { code: 'PS01', name: 'مبيعات نقاط البيع (POS) التفصيلية', icon: '🛒', color: '#10b981', type: 'sales_pos', dual: true },
            { code: 'PS02', name: 'ملخص الجلسات والورديات المغلقة', icon: '🕒', color: '#0284c7', route: 'pos_sessions', dual: false },
            { code: 'PS03', name: 'الأصناف الأكثر مبيعاً في الكاشير', icon: '🏆', color: '#f59e0b', type: 'sales_prod', dual: true }
          ]
        }
      ]
    },
    {
      id: 'purchases', menuTitle: 'تقارير المشتريات', pageTitle: 'تقارير المشتريات والموردين',
      groups: [
        {
          title: 'تقارير متابعة فواتير الشراء والموردين',
          rows: [
            { code: 'P01', name: 'المشتريات حسب المورد', icon: '🚚', color: '#0d9488', type: 'pur_supp', dual: true },
            { code: 'P02', name: 'المشتريات حسب الأصناف المشتراة', icon: '📦', color: '#8b5cf6', type: 'pur_prod', dual: true },
            { code: 'P03', name: 'سجل فواتير الشراء التفصيلي', icon: '📅', color: '#6366f1', type: 'pur_list', dual: true },
            { code: 'P04', name: 'أرصدة الموردين والمستحقات الدائنة', icon: '💳', color: '#e11d48', type: 'supp_bal', dual: false },
            { code: 'P05', name: 'أعمار ديون الموردين (AP Aging)', icon: '⏳', color: '#f59e0b', type: 'supp_bal', dual: false },
            { code: 'P06', name: 'ضرائب المشتريات القابلة للخصم', icon: '🏛️', color: '#10b981', type: 'vat_report', dual: false }
          ]
        }
      ]
    },
    {
      id: 'inventory', menuTitle: 'تقارير المخزون', pageTitle: 'تقارير المخزون والمستودعات والتصنيفات',
      groups: [
        {
          title: 'تقييم المخزون وحركة الأصناف',
          rows: [
            { code: 'I01', name: 'أرصدة المخزون الحالية والكميات', icon: '📦', color: '#0284c7', type: 'inv_bal', dual: true },
            { code: 'I02', name: 'تقييم المخزون بالتكلفة وسعر البيع', icon: '💰', color: '#10b981', type: 'inv_val', dual: true },
            { code: 'I03', name: 'تحليل المخزون حسب التصنيف', icon: '🗂️', color: '#7c3aed', type: 'inv_by_cat', dual: true },
            { code: 'I04', name: 'تحليل المخزون حسب الماركة', icon: '🔖', color: '#0d9488', type: 'inv_by_brand', dual: true },
            { code: 'I05', name: 'نواقص المخزون (تحت حد الطلب)', icon: '⚠️', color: '#f59e0b', type: 'inv_low', dual: false },
            { code: 'I06', name: 'حركة كارت الصنف التفصيلية', icon: '🔄', color: '#64748b', route: 'stock_card', dual: false },
            { code: 'I07', name: 'سجل التحويلات بين المخازن', icon: '🏭', color: '#0284c7', route: 'warehouses_mgr', dual: false }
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
            { code: 'M02', name: 'قوائم مكونات التصنيع (BOM)', icon: '⚙️', color: '#6366f1', route: 'boms', dual: false },
            { code: 'M03', name: 'تقييم تكلفة المخزون والإنتاج', icon: '📊', color: '#10b981', type: 'inv_val', dual: false }
          ]
        }
      ]
    },
    {
      id: 'finance', menuTitle: 'تقارير المالية والخزائن', pageTitle: 'تقارير المالية والخزائن والمصروفات والأقساط',
      groups: [
        {
          title: 'الخزائن وسندات القبض والصرف والأقساط',
          rows: [
            { code: 'FN01', name: 'أرصدة الخزائن والحسابات البنكية', icon: '🏦', color: '#10b981', route: 'treasury', dual: false },
            { code: 'FN02', name: 'تحليل المصروفات حسب البند والتاريخ', icon: '💸', color: '#dc2626', type: 'exp_list', dual: true },
            { code: 'FN03', name: 'سجل سندات القبض والتحصيلات', icon: '💰', color: '#0284c7', route: 'receipts', dual: false },
            { code: 'FN04', name: 'جدول الأقساط المستحقة والمتأخرة', icon: '📅', color: '#f59e0b', route: 'installments', dual: false }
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
            { code: 'A04', name: 'دفتر القيود اليومية التفصيلي', icon: '📒', color: '#d97706', route: 'journal', dual: false },
            { code: 'A05', name: 'تقرير مراكز التكلفة', icon: '🎯', color: '#0d9488', route: 'cost_centers', dual: false }
          ]
        },
        {
          title: 'الضرائب والأصول الثابتة والفحص المحاسبي',
          rows: [
            { code: 'A06', name: 'إقرار ضريبة القيمة المضافة (VAT)', icon: '🧾', color: '#e11d48', type: 'vat_report', dual: false },
            { code: 'A08', name: 'الأصول الثابتة ومجمع الإهلاك', icon: '🏢', color: '#6366f1', route: 'assets', dual: false },
            { code: 'A09', name: 'فحص التوازن المحاسبي للنظام', icon: '🛡️', color: '#059669', route: 'system_diagnostics', dual: false }
          ]
        }
      ]
    },
    {
      id: 'checks', menuTitle: 'تقارير الشيكات', pageTitle: 'تقارير الشيكات والمقاصة',
      groups: [
        {
          title: 'حافظة الشيكات والمقاصة والرسوم البيانية',
          rows: [
            { code: 'F01', name: 'تقرير مقاصة الشيكات الشامل', icon: '📑', color: '#0284c7', route: 'checks_clearing', dual: false },
            { code: 'F02', name: 'الشيكات المستلمة تحت التحصيل', icon: '📥', color: '#10b981', route: 'checks_received', dual: false },
            { code: 'F03', name: 'الشيكات المدفوعة وأوراق الدفع', icon: '📤', color: '#e11d48', route: 'checks_paid', dual: false },
            { code: 'F04', name: 'دفاتر الشيكات البنكية', icon: '📒', color: '#f59e0b', route: 'cheque_books', dual: false },
            { code: 'F05', name: 'لوحة تحليلات الشيكات والرسوم', icon: '📊', color: '#6366f1', route: 'checks_analytics', dual: false }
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
            { code: 'C03', name: 'أعمار الديون للعملاء (Aging Report)', icon: '⏳', color: '#e11d48', type: 'ar_aging', dual: false },
            { code: 'C04', name: 'كشف حساب عميل تفصيلي', icon: '📄', color: '#6366f1', route: 'customer_statement', dual: false }
          ]
        }
      ]
    },
    {
      id: 'hr', menuTitle: 'تقارير الموظفين والرواتب', pageTitle: 'تقارير الموارد البشرية والرواتب والسلف',
      groups: [
        {
          title: 'شؤون العاملين ومسير الرواتب',
          rows: [
            { code: 'H01', name: 'كشف بيانات الموظفين الشامل', icon: '👔', color: '#0284c7', route: 'employees', dual: false },
            { code: 'H02', name: 'مسير الرواتب الشهري والبدلات', icon: '💵', color: '#10b981', route: 'payroll', dual: true },
            { code: 'H03', name: 'السلف والمكافآت والخصومات', icon: '📋', color: '#7c3aed', route: 'loans', dual: false },
            { code: 'H04', name: 'الأقسام والمسميات الوظيفية', icon: '🏢', color: '#f59e0b', route: 'departments', dual: false }
          ]
        }
      ]
    },
    {
      id: 'fleet', menuTitle: 'تقارير السيارات والحركة', pageTitle: 'تقارير السيارات والأسطول والصيانة',
      groups: [
        {
          title: 'إدارة المركبات والرحلات والتكاليف',
          rows: [
            { code: 'FL01', name: 'بيان المركبات والسائقين والعدادات', icon: '🚛', color: '#0284c7', route: 'fleet_vehicles', dual: false },
            { code: 'FL02', name: 'تقرير ربحية كل سيارة', icon: '📈', color: '#10b981', route: 'fleet_profit', dual: false },
            { code: 'FL03', name: 'الصيانة والوقود والمخالفات', icon: '⛽', color: '#e11d48', route: 'fleet_maint', dual: false }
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
            { code: 'X01', name: 'سجل دخول المستخدمين للنظام', icon: '🛡️', color: '#0f172a', route: 'sys_login_logs', dual: false },
            { code: 'X02', name: 'فحص سلامة وتوازن النظام', icon: '✅', color: '#059669', route: 'system_diagnostics', dual: false }
          ]
        }
      ]
    }
  ];

  var currentSectionId = 'sales';
  var activeSingleReport = null;
  var activeViewMode = 'details';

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

    // 1. تقارير المبيعات والربحية والأصناف والعملاء
    if (type.indexOf('sales') === 0 || type.indexOf('cust') === 0 || type === 'ar_aging') {
      var invs = (d.invoices || []).filter(function (i) {
        if (!inRange(i.date)) return false;
        if (type === 'sales_unpaid' && Number(i.total || 0) <= Number(i.paid || 0)) return false;
        if ((type === 'sales_paid' || type === 'sales_paid_cat') && Number(i.paid || 0) <= 0) return false;
        if (type === 'sales_pos' && String(i.no || '').indexOf('POS') !== 0 && i.customerName !== 'عميل كاشير POS') return false;
        if (fCat !== 'ALL') {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          var custCat = (cObj && cObj.category) || 'عام';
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

      if (type === 'sales_profit') {
        var grandCost = 0;
        var profRows = invs.map(function (iv) {
          var invCost = 0;
          (iv.items || []).forEach(function (it) {
            var pObj = (d.products || []).find(function (p) { return p.id === it.productId || p.name === it.name; });
            invCost += Number((pObj && pObj.costPrice) || 0) * Number(it.qty || 1);
          });
          grandCost += invCost;
          var rev = Number(iv.total || 0);
          var profit = rev - invCost;
          var margin = rev > 0 ? ((profit / rev) * 100).toFixed(1) : '0.0';
          return '<tr><td><b>#' + iv.no + '</b></td><td>' + iv.date + '</td><td>' + (iv.customerName || 'نقدي') + '</td>' +
            '<td><b>' + rev.toFixed(2) + '</b></td><td style="color:#d97706;">' + invCost.toFixed(2) + '</td>' +
            '<td style="color:' + (profit >= 0 ? '#059669' : '#dc2626') + ';font-weight:800;">' + profit.toFixed(2) + '</td>' +
            '<td><span class="badge ' + (profit >= 0 ? 'badge-green' : 'badge-red') + '">' + margin + '%</span></td></tr>';
        }).join('');

        kpis[2] = { lbl: 'تكلفة البضاعة المباعة', val: grandCost.toFixed(2) + ' ' + cur, color: '#d97706' };
        kpis[3] = { lbl: 'مجمل الربح الفعلي', val: (totS - grandCost).toFixed(2) + ' ' + cur, color: '#059669' };

        return {
          kpis: kpis,
          table: '<table class="kv-table"><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>العميل</th><th>قيمة البيع</th><th>التكلفة</th><th>مجمل الربح</th><th>الهامش %</th></tr></thead><tbody>' +
            (profRows || '<tr><td colspan="7" style="text-align:center;padding:18px;">لا توجد فواتير لحساب الربحية.</td></tr>') + '</tbody></table>'
        };
      }

      if (type === 'sales_prod') {
        var prodMap = {};
        invs.forEach(function (iv) {
          (iv.items || []).forEach(function (it) {
            var key = it.name || 'صنف غير مسمى';
            if (!prodMap[key]) prodMap[key] = { qty: 0, total: 0, count: 0 };
            prodMap[key].qty += Number(it.qty || 1);
            prodMap[key].total += Number(it.total || (Number(it.qty || 1) * Number(it.price || 0)));
            prodMap[key].count++;
          });
        });
        var spRows = Object.keys(prodMap).map(function (k) {
          var r = prodMap[k];
          var avg = r.qty > 0 ? (r.total / r.qty) : 0;
          return '<tr><td><b>' + k + '</b></td><td>' + r.count + '</td><td><b>' + r.qty + '</b></td><td>' + avg.toFixed(2) + '</td><td style="color:#059669;"><b>' + r.total.toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('');
        return {
          kpis: kpis,
          table: '<table class="kv-table"><thead><tr><th>اسم الصنف</th><th>مرات البيع</th><th>إجمالي الكمية المباعة</th><th>متوسط السعر</th><th>إجمالي الإيراد</th></tr></thead><tbody>' +
            (spRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد مبيعات أصناف في الفترة المحددة.</td></tr>') + '</tbody></table>'
        };
      }

      if (type === 'sales_returns_rep') {
        var rets = (d.salesReturns || []).concat(d.returns || []).filter(function (r) { return inRange(r.date); });
        var retTot = rets.reduce(function (s, r) { return s + Number(r.total || 0); }, 0);
        kpis[0] = { lbl: 'عدد المرتجعات', val: rets.length, color: '#dc2626' };
        kpis[1] = { lbl: 'إجمالي المرتجعات', val: retTot.toFixed(2) + ' ' + cur, color: '#dc2626' };
        var rRows = rets.map(function (r) {
          return '<tr><td>' + (r.date || '-') + '</td><td><b>' + (r.customer || r.customerName || 'نقدي') + '</b></td><td>' + (r.product || (r.items && r.items[0] && r.items[0].name) || 'مرتجع فاتورة') + '</td><td><b>' + Number(r.total || 0).toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('');
        return {
          kpis: kpis,
          table: '<table class="kv-table"><thead><tr><th>التاريخ</th><th>العميل</th><th>البيان / الصنف</th><th>قيمة المرتجع</th></tr></thead><tbody>' +
            (rRows || '<tr><td colspan="4" style="text-align:center;padding:18px;">لا توجد مرتجعات مبيعات.</td></tr>') + '</tbody></table>'
        };
      }
      // تقارير العملاء وأعمار الديون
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

      // تجميع حسب تصنيف العملاء أو الأصناف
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

    // 3. تقارير المشتريات والموردين وإقرار ضريبة القيمة المضافة (VAT)
    var purs = (d.purchases || []).filter(function (p) { return inRange(p.date); });
    var exps = (d.expenses || []).filter(function (e) { return inRange(e.date); });
    var purTotal = purs.reduce(function (s, p) { return s + Number(p.total || 0); }, 0);
    var expTotal = exps.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);

    var purKpis = [
      { lbl: 'فواتير الشراء', val: purs.length, color: '#0284c7' },
      { lbl: 'إجمالي المشتريات', val: purTotal.toFixed(2) + ' ' + cur, color: '#0d9488' },
      { lbl: 'إجمالي المصروفات', val: expTotal.toFixed(2) + ' ' + cur, color: '#dc2626' },
      { lbl: 'مستحقات الموردين', val: (d.suppliers || []).reduce(function (s, x) { return s + Number(x.balance || 0); }, 0).toFixed(2) + ' ' + cur, color: '#d97706' }
    ];

    if (type === 'vat_report') {
      var vatRate = Number((d.settings && d.settings.taxRate) || 14);
      var salesList = (d.invoices || []).filter(function (i) { return inRange(i.date); });
      var salesGross = salesList.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var salesNet = salesGross / (1 + (vatRate / 100));
      var outputVat = salesGross - salesNet;

      var purNet = purTotal / (1 + (vatRate / 100));
      var inputVat = purTotal - purNet;
      var netVatPayable = outputVat - inputVat;

      return {
        kpis: [
          { lbl: 'نسبة الضريبة المطبقة', val: vatRate + '%', color: '#0284c7' },
          { lbl: 'ضريبة المخرجات (مبيعات)', val: outputVat.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'ضريبة المدخلات (مشتريات)', val: inputVat.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'صافي الضريبة المستحقة', val: netVatPayable.toFixed(2) + ' ' + cur, color: '#0f172a' }
        ],
        table:
          '<table class="kv-table"><thead><tr><th>البند الضريبي</th><th>المبلغ الخاضع (صافي)</th><th>قيمة الضريبة (' + vatRate + '%)</th><th>الإجمالي شامل الضريبة</th></tr></thead><tbody>' +
            '<tr><td><b>مبيعات خاضعة للضريبة (مخرجات)</b></td><td>' + salesNet.toFixed(2) + '</td><td style="color:#dc2626;"><b>' + outputVat.toFixed(2) + '</b></td><td>' + salesGross.toFixed(2) + '</td></tr>' +
            '<tr><td><b>مشتريات قابلة للخصم (مدخلات)</b></td><td>' + purNet.toFixed(2) + '</td><td style="color:#059669;"><b>(' + inputVat.toFixed(2) + ')</b></td><td>' + purTotal.toFixed(2) + '</td></tr>' +
            '<tr style="background:#0f172a;color:#fff;"><td><b>صافي الضريبة الواجب توريدها / (رصيد دائن)</b></td><td>-</td><td><b>' + netVatPayable.toFixed(2) + ' ' + cur + '</b></td><td>-</td></tr>' +
          '</tbody></table>'
      };
    }

    if (type === 'supp_bal') {
      var sRowsList = (d.suppliers || []).map(function (s) {
        return '<tr><td><b>' + s.name + '</b></td><td>' + (s.vendorType || 'شركة') + '</td><td>' + (s.phone || '-') + '</td><td style="color:#dc2626;"><b>' + Number(s.balance || 0).toFixed(2) + ' ' + cur + '</b></td></tr>';
      }).join('');
      return {
        kpis: purKpis,
        table: '<table class="kv-table"><thead><tr><th>المورد</th><th>النوع</th><th>الهاتف</th><th>الرصيد الدائن المستحق</th></tr></thead><tbody>' +
          (sRowsList || '<tr><td colspan="4" style="text-align:center;padding:18px;">لا يوجد موردون مسجلون.</td></tr>') + '</tbody></table>'
      };
    }

    if (type === 'pur_supp') {
      var smap = {};
      purs.forEach(function (p) {
        var k = p.supplier || 'مورد نقدي';
        if (!smap[k]) smap[k] = { cnt: 0, tot: 0 };
        smap[k].cnt++;
        smap[k].tot += Number(p.total || 0);
      });
      var psRows = Object.keys(smap).map(function (k) {
        return '<tr><td><b>' + k + '</b></td><td>' + smap[k].cnt + '</td><td><b>' + smap[k].tot.toFixed(2) + ' ' + cur + '</b></td></tr>';
      }).join('');
      return {
        kpis: purKpis,
        table: '<table class="kv-table"><thead><tr><th>المورد</th><th>عدد الفواتير</th><th>إجمالي المشتريات</th></tr></thead><tbody>' +
          (psRows || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد مشتريات في الفترة المحددة.</td></tr>') + '</tbody></table>'
      };
    }

    if (type === 'pur_prod') {
      var ppmap = {};
      purs.forEach(function (p) {
        (p.items || []).forEach(function (it) {
          var k = it.name || 'صنف';
          if (!ppmap[k]) ppmap[k] = { qty: 0, tot: 0 };
          ppmap[k].qty += Number(it.qty || 1);
          ppmap[k].tot += Number(it.total || 0);
        });
      });
      var ppRows = Object.keys(ppmap).map(function (k) {
        return '<tr><td><b>' + k + '</b></td><td><b>' + ppmap[k].qty + '</b></td><td><b>' + ppmap[k].tot.toFixed(2) + ' ' + cur + '</b></td></tr>';
      }).join('');
      return {
        kpis: purKpis,
        table: '<table class="kv-table"><thead><tr><th>الصنف</th><th>الكمية المشتراة</th><th>إجمالي التكلفة</th></tr></thead><tbody>' +
          (ppRows || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد أصناف مشتراة مسجلة.</td></tr>') + '</tbody></table>'
      };
    }

    if (type === 'pur_list') {
      var plRows = purs.map(function (p) {
        return '<tr><td><b>#' + p.no + '</b></td><td>' + p.date + '</td><td>' + p.supplier + '</td><td><b>' + Number(p.total || 0).toFixed(2) + ' ' + cur + '</b></td></tr>';
      }).join('');
      return {
        kpis: purKpis,
        table: '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>المورد</th><th>الإجمالي</th></tr></thead><tbody>' +
          (plRows || '<tr><td colspan="4" style="text-align:center;padding:18px;">لا توجد فواتير شراء.</td></tr>') + '</tbody></table>'
      };
    }

    return {
      kpis: purKpis,
      table: '<table class="kv-table"><thead><tr><th>التاريخ</th><th>البيان</th><th>القيمة</th></tr></thead><tbody>' +
        (exps.map(function (row) {
          return '<tr><td>' + row.date + '</td><td><b>' + row.desc + '</b></td><td style="color:#dc2626;"><b>' + Number(row.amount || 0).toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('') || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد مصروفات في الفترة المحددة.</td></tr>') +
        '</tbody></table>'
    };
  }

  // دمج أقسام التقارير في navTree كقائمة منسدلة أصلية بالسهم ▼
  function attachReportsDropdownToNavTree(app) {
    if (!Array.isArray(app.navTree)) return;
    var repNode = app.navTree.find(function (n) { return n.id === 'reports' || n.id === 'grp_reports'; });
    if (repNode) {
      repNode.id = 'grp_reports';
      repNode.title = 'التقارير';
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
    if (!app || app._daftraReportsV21Done) return;
    app._daftraReportsV21Done = true;

    attachReportsDropdownToNavTree(app);

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      attachReportsDropdownToNavTree(app);
      origBuildSb();
    };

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
                grp.rows.filter(function (r) { return r && r.name; }).map(function (r) {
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
      var allCats = ['ALL'].concat(d.customerCategories || []).concat((d.settings && d.settings.categories) || []);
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

    if (app.db) app.buildSidebar();
  }

  initDaftraReportsSystem();
})();
