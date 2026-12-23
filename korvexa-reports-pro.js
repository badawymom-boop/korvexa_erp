/* korvexa-reports-pro.js v4.0 — مركز التقارير الشامل (130 تقريراً مطوية في السايدبار + صفحة تحليلية نظيفة + طباعة وتصدير موحد) */
(function () {
  'use strict';

  var FULL_130_REPORTS = [
    {
      id: 'rep_grp_sales', title: '📊 المبيعات والعملاء (22)',
      items: [
        { code: 'S01', name: 'المبيعات التفصيلي حسب العميل', type: 'sales_cust' },
        { code: 'S02', name: 'المبيعات حسب تصنيف العملاء', type: 'sales_cust_cat' },
        { code: 'S03', name: 'المبيعات حسب الصنف والكميات', type: 'sales_prod' },
        { code: 'S04', name: 'المبيعات حسب تصنيف الأصناف', type: 'sales_prod_cat' },
        { code: 'S05', name: 'ربحية الفواتير ومجمل الربح', type: 'sales_profit' },
        { code: 'S06', name: 'الفواتير الآجلة والمستحقة التحصيل', type: 'sales_unpaid' },
        { code: 'S07', name: 'الفواتير المسددة بالكامل', type: 'sales_paid' },
        { code: 'S08', name: 'أعمار الديون للعملاء (Aging Report)', type: 'ar_aging' },
        { code: 'S09', name: 'مبيعات نقاط البيع (POS) اليومية', type: 'sales_pos' },
        { code: 'S10', name: 'ملخص ورديات الكاشير والدرج', type: 'pos_shifts' },
        { code: 'S11', name: 'مرتجعات المبيعات وإشعارات الدائن', type: 'sales_ret' },
        { code: 'S12', name: 'عروض الأسعار وأوامر البيع', type: 'sales_quotes' },
        { code: 'S13', name: 'أرصدة العملاء ومديونياتهم الحالية', type: 'cust_bal' },
        { code: 'S14', name: 'العملاء الأكثر شراءً وربحية (Top VIP)', type: 'top_cust' },
        { code: 'S15', name: 'العملاء المتوقفون عن الشراء (الخاملون)', type: 'inactive_cust' },
        { code: 'S16', name: 'تحليل قوائم الأسعار والخصومات الممنوحة', type: 'price_lists' },
        { code: 'S17', name: 'مبيعات المناديب والعمولات المستحقة', type: 'sales_reps' },
        { code: 'S18', name: 'المبيعات الشهرية المقارنة', type: 'sales_monthly' },
        { code: 'S19', name: 'ضرائب المبيعات المحصّلة', type: 'sales_tax' },
        { code: 'S20', name: 'مبيعات الفروع والمناطق الجغرافية', type: 'sales_region' },
        { code: 'S21', name: 'حركة التوصيل والشحن للعملاء', type: 'sales_delivery' },
        { code: 'S22', name: 'كشوف حسابات العملاء المجمعة', type: 'cust_stmt_all' }
      ]
    },
    {
      id: 'rep_grp_inv', title: '📦 المخزون والتصنيع (22)',
      items: [
        { code: 'I01', name: 'أرصدة المخزون الحالية والكميات', type: 'inv_bal' },
        { code: 'I02', name: 'تقييم المخزون بسعر التكلفة', type: 'inv_val' },
        { code: 'I03', name: 'تقييم المخزون بسعر البيع والربح المتوقع', type: 'inv_sell_val' },
        { code: 'I04', name: 'تحليل المخزون حسب التصنيف', type: 'inv_by_cat' },
        { code: 'I05', name: 'تحليل المخزون حسب الماركة', type: 'inv_by_brand' },
        { code: 'I06', name: 'نواقص المخزون (تحت حد الطلب)', type: 'inv_low' },
        { code: 'I07', name: 'الأصناف المنتهية من المخزن (رصيد 0)', type: 'inv_zero' },
        { code: 'I08', name: 'الأصناف الراكدة وبطيئة الحركة', type: 'inv_slow' },
        { code: 'I09', name: 'الأصناف الأكثر مبيعاً ودوراناً', type: 'inv_fast' },
        { code: 'I10', name: 'حركة كارت الصنف التفصيلية', type: 'inv_moves' },
        { code: 'I11', name: 'الأذون المخزنية (إضافة / صرف)', type: 'inv_vouchers' },
        { code: 'I12', name: 'التحويلات المخزنية بين المخازن', type: 'inv_trans' },
        { code: 'I13', name: 'أرصدة المخازن المتعددة مقارنة', type: 'inv_wh_comp' },
        { code: 'I14', name: 'تقرير الجرد الفعلي وفروق التسويات', type: 'inv_stocktake' },
        { code: 'I15', name: 'قائمة الأسعار والباركود الشاملة', type: 'inv_barcode' },
        { code: 'I16', name: 'أوامر التصنيع والتشغيل', type: 'mfg_orders' },
        { code: 'I17', name: 'تكلفة الإنتاج الفعلي مقابل المعياري', type: 'mfg_cost' },
        { code: 'I18', name: 'استهلاك المواد الخام في التصنيع', type: 'mfg_raw' },
        { code: 'I19', name: 'قوائم مكونات التصنيع (BOM)', type: 'mfg_bom' },
        { code: 'I20', name: 'المنتجات المجمعة ومكوناتها', type: 'inv_bundles' },
        { code: 'I21', name: 'صلاحية الأصناف وتواريخ الانتهاء', type: 'inv_expiry' },
        { code: 'I22', name: 'تقرير الهالك والتالف المخزني', type: 'inv_waste' }
      ]
    },
    {
      id: 'rep_grp_pur', title: '🚚 المشتريات والموردون (16)',
      items: [
        { code: 'P01', name: 'فواتير المشتريات التفصيلي', type: 'pur_list' },
        { code: 'P02', name: 'المشتريات حسب المورد', type: 'pur_supp' },
        { code: 'P03', name: 'المشتريات حسب الصنف', type: 'pur_prod' },
        { code: 'P04', name: 'المشتريات حسب تصنيف الموردين', type: 'pur_cat' },
        { code: 'P05', name: 'أرصدة الموردين والمستحقات الدائنة', type: 'supp_bal' },
        { code: 'P06', name: 'أعمار ديون الموردين (AP Aging)', type: 'ap_aging' },
        { code: 'P07', name: 'مرتجعات المشتريات وإشعارات المدين', type: 'pur_ret' },
        { code: 'P08', name: 'أوامر الشراء قيد الاستلام', type: 'pur_po' },
        { code: 'P09', name: 'مقارنة أسعار الموردين لنفس الصنف', type: 'pur_price_comp' },
        { code: 'P10', name: 'ضرائب المشتريات القابلة للخصم', type: 'pur_tax' },
        { code: 'P11', name: 'المشتريات النقدية مقابل الآجلة', type: 'pur_mode' },
        { code: 'P12', name: 'الموردون الأكثر توريداً', type: 'top_supp' },
        { code: 'P13', name: 'سجل مدفوعات الموردين', type: 'supp_pay' },
        { code: 'P14', name: 'المشتريات الشهرية والسنوية', type: 'pur_monthly' },
        { code: 'P15', name: 'تكاليف الشحن والجمارك على المشتريات', type: 'pur_landed' },
        { code: 'P16', name: 'كشوف حسابات الموردين المجمعة', type: 'supp_stmt_all' }
      ]
    },
    {
      id: 'rep_grp_acc', title: '📒 الحسابات العامة والضرائب (20)',
      items: [
        { code: 'A01', name: 'قائمة الدخل (الأرباح والخسائر)', type: 'go_fin' },
        { code: 'A02', name: 'الميزانية العمومية (المركز المالي)', type: 'go_fin' },
        { code: 'A03', name: 'ميزان المراجعة بالأرصدة', type: 'go_tb' },
        { code: 'A04', name: 'ميزان المراجعة بالمجاميع والأرصدة', type: 'go_tb' },
        { code: 'A05', name: 'دفتر الأستاذ العام (كشف حساب)', type: 'go_gl' },
        { code: 'A06', name: 'دفتر القيود اليومية التفصيلي', type: 'go_jr' },
        { code: 'A07', name: 'دليل الحسابات وأرصدتها الحية', type: 'go_coa' },
        { code: 'A08', name: 'إقرار ضريبة القيمة المضافة (VAT)', type: 'tax_vat' },
        { code: 'A09', name: 'ضريبة الخصم والتحصيل من المنبع', type: 'tax_wht' },
        { code: 'A10', name: 'الأصول الثابتة ومجمع الإهلاك', type: 'assets_rep' },
        { code: 'A11', name: 'جدول الإهلاك السنوي والشهري للأصول', type: 'assets_dep' },
        { code: 'A12', name: 'مراكز التكلفة والربحية', type: 'cc_rep' },
        { code: 'A13', name: 'قائمة التدفقات النقدية', type: 'cash_flow' },
        { code: 'A14', name: 'تحليل المصروفات العمومية والإدارية', type: 'exp_analysis' },
        { code: 'A15', name: 'تحليل الإيرادات المتنوعة', type: 'rev_analysis' },
        { code: 'A16', name: 'القيود اليدوية والتسويات الجردية', type: 'jr_manual' },
        { code: 'A17', name: 'النسب والمؤشرات المالية للشركة', type: 'fin_ratios' },
        { code: 'A18', name: 'مقارنة الأداء المالي الشهري', type: 'fin_monthly' },
        { code: 'A19', name: 'حسابات رأس المال والمسحوبات', type: 'equity_rep' },
        { code: 'A20', name: 'فحص التوازن المحاسبي وسلامة القيود', type: 'go_diag' }
      ]
    },
    {
      id: 'rep_grp_fin', title: '📑 الخزينة والشيكات والأقساط (18)',
      items: [
        { code: 'F01', name: 'تقرير مقاصة الشيكات الشامل', type: 'go_clearing' },
        { code: 'F02', name: 'الشيكات المستلمة تحت التحصيل', type: 'chk_rec' },
        { code: 'F03', name: 'الشيكات المدفوعة وأوراق الدفع', type: 'chk_paid' },
        { code: 'F04', name: 'الشيكات المستحقة خلال 5 أيام', type: 'chk_due' },
        { code: 'F05', name: 'الشيكات المحصّلة والمسددة', type: 'chk_done' },
        { code: 'F06', name: 'الشيكات المرتدة والمرفوضة', type: 'chk_bounced' },
        { code: 'F07', name: 'دفاتر الشيكات الصادرة وأوراقها', type: 'chk_books' },
        { code: 'F08', name: 'أرصدة الخزائن والحسابات البنكية', type: 'tr_bal' },
        { code: 'F09', name: 'حركة الخزينة اليومية التفصيلية', type: 'tr_daily' },
        { code: 'F10', name: 'سندات القبض والتحصيلات النقدية', type: 'rec_list' },
        { code: 'F11', name: 'سندات الصرف والمدفوعات', type: 'exp_list' },
        { code: 'F12', name: 'التحويلات بين الخزائن والبنوك', type: 'tr_trans' },
        { code: 'F13', name: 'الأقساط المستحقة والمتأخرة', type: 'inst_list' },
        { code: 'F14', name: 'جدول تحصيلات الأقساط القادمة', type: 'inst_future' },
        { code: 'F15', name: 'عهد الموظفين وتصفياتها', type: 'emp_custody' },
        { code: 'F16', name: 'ملخص السيولة النقدية المتاحة', type: 'liquidity_rep' },
        { code: 'F17', name: 'تقرير الفروق النقدية والعملات', type: 'fx_rep' },
        { code: 'F18', name: 'كشف حساب البنك ومطابقة الرصيد', type: 'bank_recon' }
      ]
    },
    {
      id: 'rep_grp_hr', title: '👔 الموارد البشرية والرواتب (16)',
      items: [
        { code: 'H01', name: 'كشف بيانات الموظفين الشامل', type: 'emp_rep' },
        { code: 'H02', name: 'مسير الرواتب الشهري والبدلات', type: 'go_pay' },
        { code: 'H03', name: 'التأمينات الاجتماعية والضرائب', type: 'hr_ins_tax' },
        { code: 'H04', name: 'الحضور والانصراف اليومي', type: 'att_rep' },
        { code: 'H05', name: 'الغياب والتأخيرات والجزاءات', type: 'att_absent' },
        { code: 'H06', name: 'ساعات العمل الإضافي (Overtime)', type: 'att_ot' },
        { code: 'H07', name: 'أرصدة الإجازات السنوية والمرضية', type: 'hr_leaves' },
        { code: 'H08', name: 'السلف والقروض المستحقة على الموظفين', type: 'loan_rep' },
        { code: 'H09', name: 'المكافآت والحوافز الشهرية', type: 'hr_bonus' },
        { code: 'H10', name: 'تواريخ انتهاء عقود العمل', type: 'hr_contracts' },
        { code: 'H11', name: 'توزيع الموظفين حسب الأقسام', type: 'hr_depts' },
        { code: 'H12', name: 'تكلفة الرواتب حسب القسم', type: 'hr_dept_cost' },
        { code: 'H13', name: 'قسائم رواتب الموظفين (Payslips)', type: 'go_pay' },
        { code: 'H14', name: 'الموظفون المفعل لهم صلاحيات دخول', type: 'hr_users' },
        { code: 'H15', name: 'تقييم أداء الموظفين', type: 'hr_perf' },
        { code: 'H16', name: 'سجل الموظفين المنتهية خدمتهم', type: 'hr_archived' }
      ]
    },
    {
      id: 'rep_grp_sectors', title: '🚚 الأسطول والقطاعات والرقابة (16)',
      items: [
        { code: 'X01', name: 'ربحية السيارات والرحلات', type: 'fleet_rep' },
        { code: 'X02', name: 'مصروفات الوقود والصيانة للأسطول', type: 'fleet_maint' },
        { code: 'X03', name: 'تنبيهات انتهاء رخص وتأمين السيارات', type: 'fleet_lic' },
        { code: 'X04', name: 'إيرادات وعهد السائقين', type: 'fleet_drivers' },
        { code: 'X05', name: 'طلاب المدارس والمصروفات الدراسية', type: 'edu_rep' },
        { code: 'X06', name: 'متأخرات الرسوم الدراسية للطلاب', type: 'edu_due' },
        { code: 'X07', name: 'إيرادات العيادات والمستشفيات', type: 'med_rep' },
        { code: 'X08', name: 'سجل زيارات المرضى والأطباء', type: 'med_visits' },
        { code: 'X09', name: 'المقاولات والمشاريع ومستخلصاتها', type: 'con_rep' },
        { code: 'X10', name: 'تكاليف وأرباح كل مشروع مقاولات', type: 'con_profit' },
        { code: 'X11', name: 'سجل المراقبة والتدقيق (Audit Trail)', type: 'go_audit' },
        { code: 'X12', name: 'سجل عمليات الحذف والتعديل الحساسة', type: 'go_audit' },
        { code: 'X13', name: 'تقرير النسخ الاحتياطي وسلامة النظام', type: 'go_diag' },
        { code: 'X14', name: 'تقرير بوابات العملاء والموردين النشطة', type: 'portals_rep' },
        { code: 'X15', name: 'ملخص الأداء التنفيذي للإدارة العليا', type: 'exec_summary' },
        { code: 'X16', name: 'تقرير النمو السنوي المقارن', type: 'yoy_growth' }
      ]
    }
  ];

  var currentReport = FULL_130_REPORTS[0].items[0];

  function generateReportView(d, item, filters) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var type = item.type;
    var fFrom = filters.from || '';
    var fTo = filters.to || '';
    var fCat = filters.cat || 'ALL';
    var fGroup = filters.group || 'detail';

    function inRange(dt) {
      if (!dt) return true;
      if (fFrom && dt < fFrom) return false;
      if (fTo && dt > fTo) return false;
      return true;
    }

    if (type.indexOf('sales') === 0 || type === 'cust_bal' || type === 'ar_aging' || type === 'top_cust' || type === 'inactive_cust' || type === 'cust_stmt_all') {
      var invs = (d.invoices || []).filter(function (i) {
        if (!inRange(i.date)) return false;
        if (type === 'sales_unpaid' && Number(i.total || 0) <= Number(i.paid || 0)) return false;
        if (type === 'sales_paid' && Number(i.total || 0) > Number(i.paid || 0)) return false;
        if (fCat !== 'ALL') {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          if (!cObj || (cObj.category || 'عام') !== fCat) return false;
        }
        return true;
      });

      var totS = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var totP = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var totR = Math.max(0, totS - totP);
      var paidRatio = totS > 0 ? Math.round((totP / totS) * 100) : 0;

      var kpis = [
        { lbl: 'عدد الفواتير / الحركات', val: invs.length, color: '#0284c7' },
        { lbl: 'إجمالي المبيعات', val: totS.toFixed(2) + ' ' + cur, color: '#0a1931' },
        { lbl: 'إجمالي المحصّل', val: totP.toFixed(2) + ' ' + cur, color: '#059669' },
        { lbl: 'المتبقي الآجل', val: totR.toFixed(2) + ' ' + cur, color: '#dc2626' }
      ];

      var chartHtml =
        '<div class="rep-chart-box" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:.78rem;font-weight:800;margin-bottom:6px;">' +
            '<span>📊 مؤشر التحصيل والربحية للفترة المحددة</span>' +
            '<span style="color:#059669;">نسبة التحصيل: ' + paidRatio + '%</span>' +
          '</div>' +
          '<div style="height:12px;background:#fee2e2;border-radius:99px;overflow:hidden;">' +
            '<div style="height:100%;width:' + paidRatio + '%;background:linear-gradient(90deg,#10b981,#059669);"></div>' +
          '</div>' +
        '</div>';

      if (type === 'sales_cust_cat' || fGroup === 'category') {
        var catMap = {};
        invs.forEach(function (i) {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          var cat = (cObj && cObj.category) || 'عام';
          if (!catMap[cat]) catMap[cat] = { count: 0, total: 0, paid: 0 };
          catMap[cat].count++; catMap[cat].total += Number(i.total || 0); catMap[cat].paid += Number(i.paid || 0);
        });
        var rows = Object.keys(catMap).map(function (k) {
          var r = catMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.count + '</td><td><b>' + r.total.toFixed(2) + '</b></td><td style="color:#059669;">' + r.paid.toFixed(2) + '</td><td style="color:#dc2626;">' + (r.total - r.paid).toFixed(2) + '</td></tr>';
        }).join('');
        return { kpis: kpis, chart: chartHtml, table: '<table class="kv-table"><thead><tr><th>التصنيف</th><th>عدد الفواتير</th><th>الإجمالي</th><th>المحصّل</th><th>المتبقي</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
      }

      var detRows = invs.map(function (i) {
        return '<tr><td><b>#' + i.no + '</b></td><td>' + i.date + '</td><td>' + (i.customerName || 'نقدي') + '</td><td><b>' + Number(i.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(i.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + (Number(i.total) - Number(i.paid || 0)).toFixed(2) + '</td></tr>';
      }).join('');
      return { kpis: kpis, chart: chartHtml, table: '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' + (detRows || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
    }

    if (type.indexOf('inv') === 0 || type.indexOf('mfg') === 0) {
      var prods = (d.products || []).filter(function (p) {
        if (fCat !== 'ALL' && (p.category || 'عام') !== fCat) return false;
        if (type === 'inv_low' && Number(p.qty || 0) > Number(p.minQty || 5)) return false;
        if (type === 'inv_zero' && Number(p.qty || 0) > 0) return false;
        return true;
      });
      var sumQ = prods.reduce(function (s, p) { return s + Number(p.qty || 0); }, 0);
      var sumC = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.costPrice || 0)); }, 0);
      var sumS = prods.reduce(function (s, p) { return s + (Number(p.qty || 0) * Number(p.sellPrice || 0)); }, 0);
      var marginPct = sumS > 0 ? Math.round(((sumS - sumC) / sumS) * 100) : 0;

      var invKpis = [
        { lbl: 'عدد الأصناف', val: prods.length, color: '#0284c7' },
        { lbl: 'إجمالي الكميات', val: sumQ, color: '#0a1931' },
        { lbl: 'تقييم التكلفة', val: sumC.toFixed(2) + ' ' + cur, color: '#d97706' },
        { lbl: 'القيمة البيعية', val: sumS.toFixed(2) + ' ' + cur, color: '#059669' }
      ];

      var invChart =
        '<div class="rep-chart-box" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:.78rem;font-weight:800;margin-bottom:6px;">' +
            '<span>📦 هامش الربح المتوقع للمخزون الحالي</span>' +
            '<span style="color:#0284c7;">هامش الربح: ' + marginPct + '%</span>' +
          '</div>' +
          '<div style="height:12px;background:#e0f2fe;border-radius:99px;overflow:hidden;">' +
            '<div style="height:100%;width:' + marginPct + '%;background:linear-gradient(90deg,#06b6d4,#0284c7);"></div>' +
          '</div>' +
        '</div>';

      if (type === 'inv_by_cat' || fGroup === 'category') {
        var pMap = {};
        prods.forEach(function (p) {
          var c = p.category || 'عام';
          if (!pMap[c]) pMap[c] = { cnt: 0, qty: 0, cost: 0, sell: 0 };
          pMap[c].cnt++; pMap[c].qty += Number(p.qty || 0); pMap[c].cost += Number(p.qty || 0) * Number(p.costPrice || 0); pMap[c].sell += Number(p.qty || 0) * Number(p.sellPrice || 0);
        });
        var cRows = Object.keys(pMap).map(function (k) {
          var r = pMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.cnt + '</td><td><b>' + r.qty + '</b></td><td>' + r.cost.toFixed(2) + '</td><td style="color:#059669;"><b>' + r.sell.toFixed(2) + '</b></td></tr>';
        }).join('');
        return { kpis: invKpis, chart: invChart, table: '<table class="kv-table"><thead><tr><th>التصنيف</th><th>الأصناف</th><th>الكمية</th><th>قيمة التكلفة</th><th>القيمة البيعية</th></tr></thead><tbody>' + (cRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات.</td></tr>') + '</tbody></table>' };
      }

      var pRows = prods.map(function (p) {
        return '<tr><td><b>' + p.name + '</b></td><td>' + (p.category || 'عام') + '</td><td><b>' + p.qty + '</b></td><td>' + Number(p.costPrice || 0).toFixed(2) + '</td><td>' + Number(p.sellPrice || 0).toFixed(2) + '</td><td><b>' + (Number(p.qty || 0) * Number(p.costPrice || 0)).toFixed(2) + '</b></td></tr>';
      }).join('');
      return { kpis: invKpis, chart: invChart, table: '<table class="kv-table"><thead><tr><th>الصنف</th><th>التصنيف</th><th>الرصيد</th><th>التكلفة</th><th>سعر البيع</th><th>إجمالي التكلفة</th></tr></thead><tbody>' + (pRows || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد أصناف.</td></tr>') + '</tbody></table>' };
    }

    var purs = (d.purchases || []).filter(function (p) { return inRange(p.date); });
    return {
      kpis: [
        { lbl: 'المشتريات', val: purs.reduce(function (s, p) { return s + Number(p.total || 0); }, 0).toFixed(2) + ' ' + cur, color: '#0284c7' },
        { lbl: 'المصروفات', val: (d.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#dc2626' },
        { lbl: 'الشيكات', val: (d.checks || []).length, color: '#d97706' },
        { lbl: 'الموظفون', val: (d.employees || []).length, color: '#059669' }
      ],
      chart: '',
      table: '<table class="kv-table"><thead><tr><th>المرجع / البيان</th><th>التاريخ</th><th>القيمة</th></tr></thead><tbody>' +
        ((d.journal || []).slice(0, 30).map(function (j) {
          var amt = (j.lines || []).reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
          return '<tr><td><b>#' + j.no + '</b> — ' + j.memo + '</td><td>' + j.date + '</td><td><b>' + amt.toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('') || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد حركات مسجلة في الفترة المحددة.</td></tr>') +
        '</tbody></table>'
    };
  }

  function initReportsProV4() {
    var app = window.Korvexa;
    if (!app || app._reportsProV4Done) return;
    app._reportsProV4Done = true;

    // 1. وضع الـ 130 تقريراً مطوية بالكامل داخل القائمة الجانبية (السايدبار)
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      origBuildSb();
      var sb = document.getElementById('appSidebar');
      if (!sb || document.getElementById('kvReports130Tree')) return;

      var repNode = null;
      sb.querySelectorAll('.nav-item, .nav-group-title, div').forEach(function (el) {
        if (!repNode && el.textContent && el.textContent.trim() === 'التقارير' && el.children.length <= 2) {
          repNode = el;
        }
      });

      var treeWrap = document.createElement('div');
      treeWrap.id = 'kvReports130Tree';
      treeWrap.style.cssText = 'display:none;background:rgba(15,23,42,0.04);padding:6px 8px;border-right:2px solid #0284c7;margin:2px 8px 8px;';

      treeWrap.innerHTML =
        '<div style="padding-bottom:6px;"><input id="sbRepSearch" style="width:100%;padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-family:Cairo,sans-serif;font-size:.76rem;" placeholder="🔍 ابحث في الـ 130 تقرير..."></div>' +
        FULL_130_REPORTS.map(function (grp) {
          return '<div class="sb-rgrp" style="margin-bottom:4px;">' +
            '<div class="sb-rgrp-hdr" style="padding:6px 8px;font-size:.78rem;font-weight:800;color:#0a1931;cursor:pointer;display:flex;justify-content:space-between;align-items:center;border-radius:6px;background:#fff;border:1px solid #e2e8f0;">' +
              '<span>' + grp.title + '</span><span class="arr" style="font-size:.65rem;">◀</span>' +
            '</div>' +
            '<div class="sb-rgrp-list" style="display:none;padding:4px 6px 2px 0;">' +
              grp.items.map(function (it) {
                return '<div class="sb-rep-leaf" data-rcode="' + it.code + '" style="padding:5px 8px;font-size:.74rem;color:#334155;cursor:pointer;border-radius:5px;margin-bottom:2px;font-weight:600;">' +
                  '<span style="color:#64748b;">' + it.code + '</span> • ' + it.name +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        }).join('');

      if (repNode && repNode.parentNode) {
        repNode.parentNode.insertBefore(treeWrap, repNode.nextSibling);
        repNode.addEventListener('click', function () {
          treeWrap.style.display = (treeWrap.style.display === 'none') ? 'block' : 'none';
        });
      } else {
        sb.appendChild(treeWrap);
        treeWrap.style.display = 'block';
      }

      treeWrap.querySelectorAll('.sb-rgrp-hdr').forEach(function (hdr) {
        hdr.onclick = function () {
          var list = hdr.nextElementSibling;
          var isOpen = list.style.display === 'block';
          list.style.display = isOpen ? 'none' : 'block';
          hdr.querySelector('.arr').textContent = isOpen ? '◀' : '▼';
        };
      });

      document.getElementById('sbRepSearch').oninput = function () {
        var q = this.value.trim().toLowerCase();
        treeWrap.querySelectorAll('.sb-rgrp').forEach(function (gBox) {
          var anyMatch = false;
          gBox.querySelectorAll('.sb-rep-leaf').forEach(function (leaf) {
            var match = !q || leaf.textContent.toLowerCase().indexOf(q) !== -1;
            leaf.style.display = match ? 'block' : 'none';
            if (match) anyMatch = true;
          });
          gBox.style.display = anyMatch ? 'block' : 'none';
          if (q && anyMatch) gBox.querySelector('.sb-rgrp-list').style.display = 'block';
        });
      };

      treeWrap.querySelectorAll('.sb-rep-leaf').forEach(function (leaf) {
        leaf.onmouseover = function () { leaf.style.background = '#e0f2fe'; };
        leaf.onmouseout = function () { leaf.style.background = 'transparent'; };
        leaf.onclick = function () {
          var code = leaf.getAttribute('data-rcode');
          FULL_130_REPORTS.forEach(function (g) {
            g.items.forEach(function (it) { if (it.code === code) currentReport = it; });
          });

          var tp = currentReport.type;
          if (tp === 'go_fin') { app.navigate('financial_statements'); return; }
          if (tp === 'go_tb') { app.navigate('trial_balance'); return; }
          if (tp === 'go_gl') { app.navigate('general_ledger'); return; }
          if (tp === 'go_jr') { app.navigate('journal'); return; }
          if (tp === 'go_coa') { app.navigate('coa'); return; }
          if (tp === 'go_clearing') { app.navigate('checks_clearing'); return; }
          if (tp === 'go_pay') { app.navigate('payroll'); return; }
          if (tp === 'go_audit') { app.navigate('audit_trail'); return; }
          if (tp === 'go_diag') { app.navigate('system_diagnostics'); return; }

          app.navigate('reports');
        };
      });
    };

    // 2. شاشة التقرير النظيفة بـ (زر طباعة فورية ثابت + زر تصدير بقائمة منسدلة موحدة)
    app.modules.reports = function (container, appRef) {
      var d = appRef.db;
      var allCats = ['ALL'].concat(d.customerCategories || []).concat(d.productCategories || []);
      var uniqueCats = allCats.filter(function (v, idx, self) { return v && self.indexOf(v) === idx; });
      var catOpts = uniqueCats.map(function (c) {
        return '<option value="' + c + '">' + (c === 'ALL' ? 'جميع التصنيفات' : c) + '</option>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📊 [' + currentReport.code + '] ' + currentReport.name + '</h2>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<button type="button" id="repInstantPrintBtn" class="btn btn-primary">🖨️ طباعة فورية</button>' +
            '<div style="position:relative;">' +
              '<button type="button" id="repUnifiedExportBtn" class="btn btn-info">📤 تصدير التقرير ▼</button>' +
              '<div id="repUnifiedExportMenu" style="display:none;position:absolute;left:0;top:42px;min-width:230px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,0.16);z-index:9999;padding:6px;">' +
                '<button type="button" class="dots-item" data-fmt="pdf_full">📄 تصدير PDF (كامل بالرسوم)</button>' +
                '<button type="button" class="dots-item" data-fmt="pdf_no_chart">📑 تصدير PDF (بدون رسوم بيانية)</button>' +
                '<button type="button" class="dots-item" data-fmt="excel">📊 تصدير Excel (.xls)</button>' +
                '<button type="button" class="dots-item" data-fmt="csv">📋 تصدير CSV</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card" style="display:grid;grid-template-columns:1fr 1fr 1.2fr 1.2fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.76rem;font-weight:700;">من تاريخ</label><input id="fRepFrom" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">إلى تاريخ</label><input id="fRepTo" type="date" class="form-control"></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">التصنيف / الفئة</label><select id="fRepCat" class="form-control">' + catOpts + '</select></div>' +
          '<div><label style="font-size:.76rem;font-weight:700;">التجميع والعرض</label><select id="fRepGroup" class="form-control"><option value="detail">عرض تفصيلي</option><option value="category">تجميع حسب التصنيف</option></select></div>' +
          '<button type="button" id="fRepApplyBtn" class="btn btn-primary">🔍 تحديث</button>' +
        '</div>' +

        '<div id="repFullExportWrap">' +
          '<div id="repKpisRow" style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px;"></div>' +
          '<div id="repChartArea"></div>' +
          '<div class="card" id="repTableArea"></div>' +
        '</div>';

      function refreshView() {
        var res = generateReportView(d, currentReport, {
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

        document.getElementById('repChartArea').innerHTML = res.chart || '';
        document.getElementById('repTableArea').innerHTML = res.table;
      }

      document.getElementById('fRepApplyBtn').onclick = refreshView;

      // زر الطباعة الفورية الثابت
      document.getElementById('repInstantPrintBtn').onclick = function () {
        if (window.KorvexaPrint) {
          window.KorvexaPrint.printHTML(currentReport.name, document.getElementById('repFullExportWrap').innerHTML);
        }
      };

      // زر التصدير الموحد بالقائمة المنسدلة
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
            if (window.KorvexaPrint) window.KorvexaPrint.printHTML(currentReport.name, document.getElementById('repFullExportWrap').innerHTML);
          } else if (fmt === 'pdf_no_chart') {
            var noChartHtml = document.getElementById('repKpisRow').outerHTML + (tbl ? tbl.outerHTML : '');
            if (window.KorvexaPrint) window.KorvexaPrint.printHTML(currentReport.name + ' (بدون رسوم)', noChartHtml);
          } else if (fmt === 'excel') {
            if (!tbl) return;
            var blob = new Blob(['\ufeff<html dir="rtl"><head><meta charset="utf-8"></head><body>' + tbl.outerHTML + '</body></html>'], { type: 'application/vnd.ms-excel' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'Korvexa_' + currentReport.code + '.xls';
            a.click();
          } else if (fmt === 'csv') {
            if (!tbl) return;
            var rows = [];
            tbl.querySelectorAll('tr').forEach(function (tr) {
              var cols = [];
              tr.querySelectorAll('th,td').forEach(function (td) { cols.push(td.textContent.trim()); });
              rows.push(cols);
            });
            if (window.KorvexaPrint && rows.length > 1) window.KorvexaPrint.exportCSV('Korvexa_' + currentReport.code, rows[0], rows.slice(1));
          }
        };
      });

      refreshView();
    };

    if (app.db) {
      app.buildSidebar();
      if (localStorage.getItem('kv_last_route') === 'reports') {
        app.navigate('reports');
      }
    }
  }

  initReportsProV4();
})();
