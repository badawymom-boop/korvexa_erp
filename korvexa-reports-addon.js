/* korvexa-reports-addon.js v2.0 — توسعة منظومة التقارير الاستخباراتية + محرك الجداول التحليلية المخصصة لكل قطاع */
(function () {
  'use strict';

  var EXTRA_REPORTS_PACK = {
    sales: [
      { code: 'S13', name: 'المبيعات حسب المخزن / الفرع المنصرف منه', icon: '🏪', color: '#0284c7', type: 'sales_by_wh', dual: false },
      { code: 'S14', name: 'المبيعات حسب مصدر الطلب (مباشر / أونلاين / عرض سعر)', icon: '🌐', color: '#6366f1', type: 'sales_by_src', dual: false },
      { code: 'S15', name: 'تحليل الضرائب المحصلة على المبيعات (VAT Output)', icon: '🧾', color: '#e11d48', type: 'sales_vat_out', dual: false },
      { code: 'S16', name: 'الفواتير المسددة بالكامل vs المسددة جزئياً', icon: '⚖️', color: '#0d9488', type: 'sales_status_split', dual: false },
      { code: 'S17', name: 'متوسط قيمة الفاتورة لكل عميل (AOV)', icon: '📊', color: '#8b5cf6', type: 'sales_aov', dual: false },
      { code: 'S18', name: 'العملاء الأكثر تكراراً للشراء (الولاء)', icon: '⭐', color: '#f59e0b', type: 'sales_loyalty', dual: false }
    ],
    pos: [
      { code: 'PS04', name: 'مبيعات الكاشير حسب طريقة الدفع (كاش / فيزا / إنستا باي)', icon: '💳', color: '#0284c7', type: 'fin_pay_methods', dual: false },
      { code: 'PS05', name: 'متوسط سلة المشتريات في نقاط البيع', icon: '🧺', color: '#10b981', type: 'sales_aov', dual: false },
      { code: 'PS06', name: 'حركة المبيعات اليومية والذروة', icon: '⏰', color: '#7c3aed', type: 'sales_monthly', dual: false },
      { code: 'PS07', name: 'الخصومات الممنوحة في نقاط البيع', icon: '🏷️', color: '#d97706', type: 'sales_discounts', dual: false },
      { code: 'PS08', name: 'مرتجعات نقاط البيع واستبدال الأصناف', icon: '↩️', color: '#dc2626', type: 'sales_returns_rep', dual: false },
      { code: 'PS09', name: 'جرد النقدية الفعلي مقابل مبيعات الكاشير', icon: '💵', color: '#059669', type: 'treasury_rep', dual: false },
      { code: 'PS10', name: 'أداء البائعين والكاشيرية في نقاط البيع', icon: '👤', color: '#2563eb', type: 'sales_commissions', dual: false }
    ],
    purchases: [
      { code: 'P06', name: 'المشتريات النقدية مقابل المشتريات الآجلة', icon: '⚖️', color: '#0284c7', type: 'pur_pay_split', dual: false },
      { code: 'P07', name: 'ضريبة المدخلات القابلة للخصم على المشتريات (VAT Input)', icon: '🧾', color: '#10b981', type: 'pur_vat_in', dual: false },
      { code: 'P08', name: 'تطور أسعار شراء الأصناف (مقارنة التكلفة)', icon: '📈', color: '#7c3aed', type: 'inv_potential_profit', dual: false },
      { code: 'P09', name: 'أكبر الموردين توريداً خلال الفترة', icon: '🏆', color: '#f59e0b', type: 'pur_supp', dual: false },
      { code: 'P10', name: 'الموردون أصحاب الأرصدة الدائنة المستحقة', icon: '⏳', color: '#dc2626', type: 'supp_bal', dual: false },
      { code: 'P11', name: 'تحليل المشتريات حسب تصنيف الأصناف', icon: '🗂️', color: '#0d9488', type: 'inv_by_cat', dual: false },
      { code: 'P12', name: 'ملخص أوامر الشراء والتوريدات المخزنية', icon: '📋', color: '#475569', type: 'pur_list', dual: false }
    ],
    inventory: [
      { code: 'I08', name: 'الأصناف الراكدة (لم تُبع خلال الفترة)', icon: '🧊', color: '#64748b', type: 'inv_stagnant', dual: false },
      { code: 'I09', name: 'تقرير الأرباح المتوقعة من المخزون الحالي (سعر البيع - التكلفة)', icon: '💎', color: '#10b981', type: 'inv_potential_profit', dual: false },
      { code: 'I10', name: 'تحليل الخامات الأولية مقابل المنتجات التامة', icon: '🧱', color: '#0284c7', type: 'inv_type_split', dual: false },
      { code: 'I11', name: 'تقرير الوحدات المتعددة ومعاملات التحويل (كرتونة / قطعة)', icon: '📦', color: '#6366f1', type: 'inv_uom_rep', dual: false },
      { code: 'I12', name: 'سجل التحويلات المخزنية بين الفروع والمستودعات', icon: '🔄', color: '#0d9488', type: 'inv_transfers_rep', dual: false },
      { code: 'I13', name: 'الأصناف التي وصلت لرصيد صفر (نفدت من المخزن)', icon: '🚨', color: '#dc2626', type: 'inv_zero_stock', dual: false },
      { code: 'I14', name: 'تحليل قيمة المخزون حسب المخزن / المستودع', icon: '🏭', color: '#f59e0b', type: 'inv_bal', dual: false },
      { code: 'I15', name: 'تقرير أذون الصرف المخزني المسلسلة', icon: '📤', color: '#e11d48', type: 'inv_vouchers_out', dual: false },
      { code: 'I16', name: 'تقرير أذون الإضافة المخزنية المسلسلة', icon: '📥', color: '#059669', type: 'inv_vouchers_in', dual: false }
    ],
    mfg: [
      { code: 'M03', name: 'تحليل استهلاك المواد الخام في أوامر التصنيع', icon: '🧱', color: '#d97706', type: 'mfg_raw_usage', dual: false },
      { code: 'M04', name: 'مقارنة التكلفة المعيارية (BOM) بالتكلفة الفعلية للإنتاج', icon: '⚖️', color: '#7c3aed', type: 'mfg_boms_rep', dual: false },
      { code: 'M05', name: 'أوامر التصنيع المكتملة والمستلمة بالمخازن', icon: '✅', color: '#059669', type: 'mfg_completed', dual: false },
      { code: 'M06', name: 'أوامر التصنيع قيد التشغيل وتحت التنفيذ', icon: '⏳', color: '#0284c7', type: 'mfg_wip', dual: false },
      { code: 'M07', name: 'تحليل التكاليف الصناعية غير المباشرة (كهرباء / عمالة)', icon: '⚡', color: '#e11d48', type: 'mfg_orders_rep', dual: false },
      { code: 'M08', name: 'إنتاجية محطات العمل وخطوط الإنتاج', icon: '🔧', color: '#475569', type: 'mfg_orders_rep', dual: false },
      { code: 'M09', name: 'أذون صرف الخامات للإنتاج المسلسلة', icon: '📤', color: '#f59e0b', type: 'inv_vouchers_out', dual: false },
      { code: 'M10', name: 'أذون استلام الإنتاج التام بالمستودعات', icon: '📥', color: '#10b981', type: 'inv_vouchers_in', dual: false }
    ],
    finance: [
      { code: 'FN07', name: 'تحليل المتحصلات حسب بوابات الدفع (إنستا باي / فيزا / كاش)', icon: '💳', color: '#7c3aed', type: 'fin_pay_methods', dual: false },
      { code: 'FN08', name: 'عمولات التحصيل الإلكتروني وبوابات الدفع', icon: '🏦', color: '#d97706', type: 'fin_pay_methods', dual: false },
      { code: 'FN09', name: 'المصروفات حسب تصنيف البند (إيجار / كهرباء / تسويق)', icon: '📊', color: '#dc2626', type: 'exp_by_cat', dual: false },
      { code: 'FN10', name: 'مقارنة التدفقات النقدية الداخلة بالخارجة', icon: '🌊', color: '#0284c7', type: 'cash_flow', dual: false },
      { code: 'FN11', name: 'كشف حركة الخزينة الرئيسية التفصيلي', icon: '💰', color: '#059669', type: 'treasury_rep', dual: false },
      { code: 'FN12', name: 'كشف حركة الحسابات البنكية والمحافظ الإلكترونية', icon: '🏛️', color: '#2563eb', type: 'treasury_rep', dual: false },
      { code: 'FN13', name: 'الأقساط المتأخرة عن السداد وتنبيهات التحصيل', icon: '🚨', color: '#e11d48', type: 'installments_rep', dual: false },
      { code: 'FN14', name: 'ملخص السيولة النقدية المتاحة مقابل الالتزامات العاجلة', icon: '⚖️', color: '#0d9488', type: 'working_capital', dual: false }
    ],
    accounting: [
      { code: 'A08', name: 'دفتر الأستاذ العام التفصيلي لجميع الحسابات', icon: '📖', color: '#0284c7', route: 'general_ledger', dual: false },
      { code: 'A09', name: 'سجل القيود اليومية المرحّلة واليدوية', icon: '📒', color: '#475569', route: 'journal', dual: false },
      { code: 'A10', name: 'تحليل النسب المالية (نسبة التداول والسيولة السريعة)', icon: '📐', color: '#7c3aed', type: 'fin_ratios', dual: false },
      { code: 'A11', name: 'تحليل هامش مجمل الربح وصافي الربح %', icon: '💹', color: '#10b981', type: 'fin_ratios', dual: false },
      { code: 'A12', name: 'جدول الإهلاك السنوي والشهري للأصول الثابتة', icon: '📉', color: '#f59e0b', type: 'assets_rep', dual: false },
      { code: 'A13', name: 'صافي القيمة الدفترية للأصول الثابتة بالميزانية', icon: '🏢', color: '#0d9488', type: 'assets_rep', dual: false },
      { code: 'A14', name: 'مقارنة أداء الفروع ومراكز التكلفة', icon: '🎯', color: '#6366f1', type: 'cost_centers_rep', dual: false },
      { code: 'A15', name: 'تحليل المصروفات إلى الإيرادات (Expense-to-Revenue)', icon: '⚖️', color: '#e11d48', type: 'fin_ratios', dual: false },
      { code: 'A16', name: 'شجرة الحسابات الكاملة بأرصدتها الحية', icon: '🌳', color: '#059669', route: 'accounts', dual: false }
    ],
    checks: [
      { code: 'F03', name: 'شيكات القبض الواردة من العملاء تحت التحصيل', icon: '📥', color: '#0284c7', type: 'checks_in_rep', dual: false },
      { code: 'F04', name: 'شيكات الدفع الصادرة للموردين تحت السداد', icon: '📤', color: '#d97706', type: 'checks_out_rep', dual: false },
      { code: 'F05', name: 'الشيكات المستحقة خلال 7 أيام (تنبيه عاجل)', icon: '⏰', color: '#dc2626', type: 'checks_due_soon', dual: false },
      { code: 'F06', name: 'الشيكات المحصلة والمنصرفة فعلياً', icon: '✅', color: '#059669', type: 'checks_rep', dual: false },
      { code: 'F07', name: 'الشيكات المرتدة / المرفوضة من البنك', icon: '⚠️', color: '#e11d48', type: 'checks_bounced', dual: false },
      { code: 'F08', name: 'ملخص حافظة الشيكات حسب البنك المسحوب عليه', icon: '🏦', color: '#6366f1', type: 'checks_rep', dual: false }
    ],
    customers: [
      { code: 'C04', name: 'العملاء المتجاوزون للحد الائتماني المسموح', icon: '🚨', color: '#dc2626', type: 'cust_over_limit', dual: false },
      { code: 'C05', name: 'كشف حساب عميل تفصيلي قابل للطباعة', icon: '📄', color: '#0284c7', route: 'customer_statement', dual: false },
      { code: 'C06', name: 'العملاء الجدد المضافون خلال الفترة', icon: '🆕', color: '#10b981', type: 'cust_bal', dual: false },
      { code: 'C07', name: 'العملاء ذوو الرصيد الصفري (منتظمو السداد)', icon: '🌟', color: '#059669', type: 'cust_zero_bal', dual: false },
      { code: 'C08', name: 'قوائم الأسعار الخاصة المربوطة بالعملاء', icon: '🏷️', color: '#7c3aed', route: 'price_lists', dual: false }
    ],
    hr: [
      { code: 'H04', name: 'تحليل البدلات والامتيازات والحوافز للموظفين', icon: '🎁', color: '#10b981', type: 'hr_staff_rep', dual: false },
      { code: 'H05', name: 'أرصدة السلف القائمة على الموظفين', icon: '💳', color: '#dc2626', type: 'hr_loans_rep', dual: false },
      { code: 'H06', name: 'سجل الحضور والانصراف والتأخيرات', icon: '🕒', color: '#0284c7', type: 'hr_attend_rep', dual: false },
      { code: 'H07', name: 'رصيد الإجازات السنوية والمرضية للموظفين', icon: '🌴', color: '#f59e0b', route: 'hr_leaves', dual: false },
      { code: 'H08', name: 'توزيع الموظفين والرواتب حسب الأقسام والإدارات', icon: '🏢', color: '#6366f1', type: 'hr_staff_rep', dual: false },
      { code: 'H09', name: 'عقود العمل وتواريخ التجديد والانتهاء', icon: '📜', color: '#0d9488', route: 'hr_contracts', dual: false },
      { code: 'H10', name: 'تقييم الأداء السنوي والشهري للموظفين', icon: '🏆', color: '#7c3aed', route: 'hr_appraisals', dual: false }
    ],
    fleet: [
      { code: 'FL03', name: 'تحليل مصروفات الوقود والسولار لكل سيارة (51041)', icon: '⛽', color: '#d97706', type: 'fleet_fuel_rep', dual: false },
      { code: 'FL04', name: 'تحليل مصروفات الزيوت والفلاتر لكل سيارة (51042)', icon: '🛢️', color: '#0284c7', type: 'fleet_oil_rep', dual: false },
      { code: 'FL05', name: 'تحليل مصروفات الصيانة وقطع الغيار (51043)', icon: '🔧', color: '#4f46e5', type: 'fleet_maint_only', dual: false },
      { code: 'FL06', name: 'تحليل مصروفات الكاوتش والبطاريات (51044)', icon: '🛞', color: '#dc2626', type: 'fleet_tires_rep', dual: false },
      { code: 'FL07', name: 'سجل الرحلات وخطوط السير والمسافات المقطوعة', icon: '🗺️', color: '#059669', type: 'fleet_trips_rep', dual: false },
      { code: 'FL08', name: 'تقرير انتهاء تراخيص وتأمينات السيارات', icon: '🪪', color: '#e11d48', type: 'fleet_lic_rep', dual: false }
    ],
    contracting: [
      { code: 'CN04', name: 'تحليل محجوز الضمان لدى العملاء (Retention 11036)', icon: '🔒', color: '#d97706', type: 'con_retention_rep', dual: false },
      { code: 'CN05', name: 'مستخلصات ومستحقات مقاولي الباطن (51051)', icon: '👷', color: '#dc2626', type: 'con_subs_rep', dual: false },
      { code: 'CN06', name: 'تحليل توريدات الخامات والمون لكل موقع (51052)', icon: '🧱', color: '#0284c7', type: 'con_mats_rep', dual: false },
      { code: 'CN07', name: 'تحليل عمالة المواقع بتخصصاتهم ومرتباتهم وامتيازاتهم (51053)', icon: '🦺', color: '#7c3aed', type: 'con_labor_rep', dual: false },
      { code: 'CN08', name: 'تحليل المعدات الهندسية ومواقعها ونقلها ووقت خدمتها (51054)', icon: '🚜', color: '#f59e0b', type: 'con_equip_rep', dual: false },
      { code: 'CN09', name: 'نسب الإنجاز الفعلي للمشاريع مقارنة بقيمة العقود', icon: '📈', color: '#10b981', type: 'con_projects_rep', dual: false },
      { code: 'CN10', name: 'ملخص ضريبة القيمة المضافة على مستخلصات المقاولات', icon: '🧾', color: '#475569', type: 'con_retention_rep', dual: false }
    ],
    edu_med_rep: [
      { code: 'EM03', name: 'كشف الطلاب المتأخرين في سداد المصروفات الدراسية', icon: '🎓', color: '#dc2626', type: 'edu_unpaid_rep', dual: false },
      { code: 'EM04', name: 'كشف رواتب وامتيازات هيئة التدريس والعاملين بالمدرسة (51061)', icon: '👩‍🏫', color: '#2563eb', type: 'edu_staff_rep', dual: false },
      { code: 'EM05', name: 'تقرير مصروفات حافلات ووسائل نقل المدرسة (51062)', icon: '🚌', color: '#d97706', type: 'edu_bus_rep', dual: false },
      { code: 'EM06', name: 'تقرير إيرادات العيادات والكشوفات حسب الطبيب المعالج (4105)', icon: '🩺', color: '#059669', type: 'med_doctors_rep', dual: false },
      { code: 'EM07', name: 'تقرير الفحوصات الطبية (التحاليل والأشعة المنفذة)', icon: '🔬', color: '#0284c7', type: 'med_labs_rep', dual: false },
      { code: 'EM08', name: 'تقرير مبيعات الصيدلية الداخلية وصرف الأدوية (4106)', icon: '💊', color: '#7c3aed', type: 'med_phar_rep', dual: false },
      { code: 'EM09', name: 'تقرير إشغال غرف المرضى وحسابات الإقامة الداخلية', icon: '🛏️', color: '#0d9488', type: 'med_rooms_rep', dual: false },
      { code: 'EM10', name: 'تقرير سيارات الإسعاف والنقل الطبي وأصول المستشفى (1202)', icon: '🚑', color: '#e11d48', type: 'med_assets_rep', dual: false }
    ]
  };
  // محرك الجداول التحليلية المخصصة للتقارير الإضافية
  function buildCustomAddonReport(d, item, filters) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var type = item.type || '';
    var fFrom = filters.from || '';
    var fTo = filters.to || '';
    var fSearch = (filters.search || '').toLowerCase();

    function inRange(dt) {
      if (!dt) return true;
      if (fFrom && dt < fFrom) return false;
      if (fTo && dt > fTo) return false;
      return true;
    }

    // 1. تقارير الأسطول التفصيلية (وقود 51041 / زيوت 51042 / صيانة 51043 / كاوتش 51044)
    var fleetAccMap = {
      fleet_fuel_rep: { code: '51041', label: 'الوقود والسولار' },
      fleet_oil_rep: { code: '51042', label: 'الزيوت والفلاتر' },
      fleet_maint_only: { code: '51043', label: 'الصيانة وقطع الغيار' },
      fleet_tires_rep: { code: '51044', label: 'الكاوتش والبطاريات' }
    };
    if (fleetAccMap[type]) {
      var targetAcc = fleetAccMap[type].code;
      var targetLbl = fleetAccMap[type].label;
      var recs = (d.fleetMaintenance || []).filter(function (m) {
        return m.accCode === targetAcc && inRange(m.date);
      });
      var tot = recs.reduce(function (s, m) { return s + Number(m.amount || 0); }, 0);
      return {
        kpis: [
          { lbl: 'البند المحاسبي', val: targetLbl + ' (' + targetAcc + ')', color: '#0284c7' },
          { lbl: 'عدد حركات الصرف', val: recs.length, color: '#6366f1' },
          { lbl: 'إجمالي التكلفة خلال الفترة', val: tot.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'متوسط الحركة الواحدة', val: (recs.length ? (tot / recs.length) : 0).toFixed(2) + ' ' + cur, color: '#f59e0b' }
        ],
        charts: recs.slice(0, 8).map(function (r) { return { label: r.vehicleName + ' (' + r.date + ')', val: Number(r.amount || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>المرجع</th><th>التاريخ</th><th>السيارة</th><th>التفاصيل والعداد</th><th>المبلغ</th></tr></thead><tbody>' +
          (recs.length ? recs.map(function (r) {
            return '<tr><td><b>#' + r.id + '</b></td><td>' + r.date + '</td><td><b>' + r.vehicleName + '</b></td><td>' + (r.detail || '-') + (r.odometer ? (' | عداد: ' + r.odometer + ' كم') : '') + '</td><td style="color:#dc2626;"><b>' + Number(r.amount).toFixed(2) + ' ' + cur + '</b></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد حركات مسجلة لهذا البند.</td></tr>') +
          '</tbody></table>'
      };
    }

    // 2. تقارير المقاولات التخصصية (خامات المواقع / عمالة المواقع / معدات المواقع / محجوز الضمان)
    if (type === 'con_mats_rep') {
      var mats = (d.conSiteMaterials || []).filter(function (m) { return inRange(m.date); });
      var totM = mats.reduce(function (s, m) { return s + Number(m.total || 0); }, 0);
      return {
        kpis: [
          { lbl: 'حركات توريد الخامات', val: mats.length, color: '#0284c7' },
          { lbl: 'إجمالي قيمة الخامات (51052)', val: totM.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'توريد من المخزن', val: mats.filter(function (x) { return x.sourceLabel.indexOf('المخزن') !== -1; }).length, color: '#059669' },
          { lbl: 'توريد مباشر للمواقع', val: mats.filter(function (x) { return x.sourceLabel.indexOf('مباشر') !== -1; }).length, color: '#d97706' }
        ],
        charts: mats.slice(0, 8).map(function (m) { return { label: m.projectName + ' - ' + m.productName, val: Number(m.total || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>التاريخ</th><th>الموقع / المشروع</th><th>المصدر</th><th>الخامة</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>' +
          mats.map(function (m) { return '<tr><td>' + m.date + '</td><td><b>' + m.projectName + '</b></td><td>' + m.sourceLabel + '</td><td>' + m.productName + '</td><td>' + m.qty + '</td><td style="color:#dc2626;"><b>' + Number(m.total).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    if (type === 'con_labor_rep') {
      var labs = (d.conSiteLabor || []).filter(function (l) { return inRange(l.date); });
      var totL = labs.reduce(function (s, l) { return s + Number(l.total || 0); }, 0);
      return {
        kpis: [
          { lbl: 'إجمالي طواقم العمالة', val: labs.reduce(function (s, l) { return s + Number(l.count || 0); }, 0) + ' فرد', color: '#0284c7' },
          { lbl: 'إجمالي الأجور والامتيازات (51053)', val: totL.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'إجمالي المرتبات الأساسية', val: labs.reduce(function (s, l) { return s + Number(l.wages || 0); }, 0).toFixed(2), color: '#6366f1' },
          { lbl: 'إجمالي الامتيازات والبدلات', val: labs.reduce(function (s, l) { return s + Number(l.perks || 0); }, 0).toFixed(2), color: '#d97706' }
        ],
        charts: labs.slice(0, 8).map(function (l) { return { label: l.projectName + ' (' + l.spec + ')', val: Number(l.total || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>التاريخ</th><th>الموقع</th><th>التخصص</th><th>العدد</th><th>المرتبات</th><th>الامتيازات</th><th>الإجمالي</th></tr></thead><tbody>' +
          labs.map(function (l) { return '<tr><td>' + l.date + '</td><td><b>' + l.projectName + '</b></td><td>' + l.spec + '</td><td>' + l.count + '</td><td>' + Number(l.wages).toFixed(2) + '</td><td>' + Number(l.perks).toFixed(2) + '</td><td style="color:#dc2626;"><b>' + Number(l.total).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    if (type === 'con_equip_rep') {
      var eqLogs = (d.conEquipLogs || []).filter(function (e) { return inRange(e.date); });
      var totE = eqLogs.reduce(function (s, e) { return s + Number(e.total || 0); }, 0);
      return {
        kpis: [
          { lbl: 'عدد المعدات الهندسية', val: (d.conEquipments || []).length, color: '#0284c7' },
          { lbl: 'حركات النقل والتشغيل', val: eqLogs.length, color: '#6366f1' },
          { lbl: 'إجمالي تكلفة المعدات (51054)', val: totE.toFixed(2) + ' ' + cur, color: '#dc2626' },
          { lbl: 'تكاليف نقل المعدات', val: eqLogs.reduce(function (s, e) { return s + Number(e.moveCost || 0); }, 0).toFixed(2), color: '#d97706' }
        ],
        charts: eqLogs.slice(0, 8).map(function (e) { return { label: e.eqName + ' -> ' + e.projectName, val: Number(e.total || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>التاريخ</th><th>المعدة</th><th>الموقع</th><th>وقت الخدمة</th><th>تكلفة النقل</th><th>مصروفات التشغيل</th><th>الإجمالي</th></tr></thead><tbody>' +
          eqLogs.map(function (e) { return '<tr><td>' + e.date + '</td><td><b>' + e.eqName + '</b></td><td>' + e.projectName + '</td><td>' + (e.serviceTime || '-') + '</td><td>' + Number(e.moveCost).toFixed(2) + '</td><td>' + Number(e.opCost).toFixed(2) + '</td><td style="color:#dc2626;"><b>' + Number(e.total).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    if (type === 'con_retention_rep') {
      var exts = (d.conExtracts || []).filter(function (e) { return inRange(e.date); });
      return {
        kpis: [
          { lbl: 'عدد المستخلصات', val: exts.length, color: '#0284c7' },
          { lbl: 'قيمة الأعمال المعتمدة', val: exts.reduce(function (s, e) { return s + Number(e.grossAmount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'محجوز الضمان (11036)', val: exts.reduce(function (s, e) { return s + Number(e.retentionAmount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#d97706' },
          { lbl: 'ضريبة القيمة المضافة', val: exts.reduce(function (s, e) { return s + Number(e.vatAmount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#6366f1' }
        ],
        charts: exts.slice(0, 8).map(function (e) { return { label: '#' + e.no + ' ' + e.projectName, val: Number(e.retentionAmount || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>رقم المستخلص</th><th>التاريخ</th><th>المشروع</th><th>قيمة الأعمال</th><th>محجوز الضمان</th><th>الضريبة</th><th>صافي المستحق</th></tr></thead><tbody>' +
          exts.map(function (e) { return '<tr><td><b>#' + e.no + '</b></td><td>' + e.date + '</td><td>' + e.projectName + '</td><td>' + Number(e.grossAmount).toFixed(2) + '</td><td style="color:#d97706;"><b>' + Number(e.retentionAmount).toFixed(2) + '</b></td><td>' + Number(e.vatAmount).toFixed(2) + '</td><td style="color:#059669;"><b>' + Number(e.netReceivable).toFixed(2) + '</b></td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    // 3. تقارير المستشفيات والصيدليات والغرف والأصول الطبية
    if (type === 'med_phar_rep') {
      var rxs = (d.medPharmacyRx || []).filter(function (r) { return inRange(r.date); });
      var totRx = rxs.reduce(function (s, r) { return s + Number(r.total || 0); }, 0);
      return {
        kpis: [
          { lbl: 'عدد الروشتات المنصرفة', val: rxs.length, color: '#0284c7' },
          { lbl: 'إجمالي مبيعات الصيدلية (4106)', val: totRx.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'إجمالي العبوات المنصرفة', val: rxs.reduce(function (s, r) { return s + Number(r.qty || 0); }, 0), color: '#6366f1' },
          { lbl: 'متوسط الروشتة', val: (rxs.length ? (totRx / rxs.length) : 0).toFixed(2) + ' ' + cur, color: '#7c3aed' }
        ],
        charts: rxs.slice(0, 8).map(function (r) { return { label: r.drugName + ' (' + r.patientName + ')', val: Number(r.total || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>رقم الصرف</th><th>التاريخ</th><th>المريض</th><th>الدواء</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>' +
          rxs.map(function (r) { return '<tr><td><b>#' + r.no + '</b></td><td>' + r.date + '</td><td>' + r.patientName + '</td><td><b>' + r.drugName + '</b></td><td>' + r.qty + '</td><td style="color:#059669;"><b>' + Number(r.total).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    if (type === 'med_rooms_rep') {
      var rooms = d.medRooms || [];
      var busy = rooms.filter(function (r) { return r.status === 'مشغولة'; }).length;
      return {
        kpis: [
          { lbl: 'إجمالي الغرف والأسرة', val: rooms.length, color: '#0284c7' },
          { lbl: 'الغرف المشغولة حالياً', val: busy, color: '#dc2626' },
          { lbl: 'الغرف المتاحة للتسكين', val: rooms.length - busy, color: '#059669' },
          { lbl: 'نسبة الإشغال %', val: (rooms.length ? Math.round((busy / rooms.length) * 100) : 0) + '%', color: '#7c3aed' }
        ],
        charts: rooms.map(function (r) { return { label: r.code + ' - ' + r.type, val: Number(r.dailyRate || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>كود الغرفة</th><th>الدرجة / القسم</th><th>سعر الليلة</th><th>الحالة</th><th>المريض المقيم</th></tr></thead><tbody>' +
          rooms.map(function (r) { return '<tr><td><b>' + r.code + '</b></td><td>' + r.type + '</td><td>' + Number(r.dailyRate).toFixed(2) + ' ' + cur + '</td><td><span class="badge ' + (r.status === 'متاحة' ? 'badge-green' : 'badge-red') + '">' + r.status + '</span></td><td>' + (r.currentPatient || '-') + '</td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    if (type === 'med_assets_rep') {
      var mas = d.medAssets || [];
      return {
        kpis: [
          { lbl: 'عدد الأجهزة والأسرة الطبية', val: mas.length, color: '#0284c7' },
          { lbl: 'قيمة الأصول الطبية (1202)', val: mas.reduce(function (s, a) { return s + Number(a.value || 0); }, 0).toFixed(2) + ' ' + cur, color: '#4f46e5' },
          { lbl: 'سيارات الإسعاف', val: (d.medAmbulances || []).length, color: '#dc2626' },
          { lbl: 'حركات الإسعاف', val: (d.medAmbLogs || []).length, color: '#059669' }
        ],
        charts: mas.map(function (a) { return { label: a.name + ' (' + a.dept + ')', val: Number(a.value || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>كود الأصل</th><th>الجهاز / السرير الطبي</th><th>القسم</th><th>الحالة الفنية</th><th>القيمة الدفترية</th></tr></thead><tbody>' +
          mas.map(function (a) { return '<tr><td><b>' + a.code + '</b></td><td><b>' + a.name + '</b></td><td>' + a.dept + '</td><td>' + a.state + '</td><td><b>' + Number(a.value).toFixed(2) + ' ' + cur + '</b></td></tr>'; }).join('') +
          '</tbody></table>'
      };
    }

    // 4. تقارير طرق الدفع والشيكات المستحقة
    if (type === 'fin_pay_methods') {
      var pms = d.paymentMethods || [];
      var trs = d.treasuries || [];
      return {
        kpis: [
          { lbl: 'طرق الدفع المفعلة', val: pms.filter(function (p) { return p.active; }).length, color: '#0284c7' },
          { lbl: 'عدد الخزائن والبنوك', val: trs.length, color: '#059669' },
          { lbl: 'إجمالي التحويلات المالية', val: (d.treasuryTransfers || []).length, color: '#6366f1' },
          { lbl: 'إجمالي الأرصدة النقدية والبنكية', val: trs.reduce(function (s, t) { return s + Number(t.balance || 0); }, 0).toFixed(2) + ' ' + cur, color: '#7c3aed' }
        ],
        charts: pms.map(function (p) { return { label: p.name, val: Number(p.feePct || 1) }; }),
        table: '<table class="kv-table"><thead><tr><th>طريقة الدفع</th><th>الخزينة / البنك المرتبط</th><th>عمولة التحصيل %</th><th>الحالة</th></tr></thead><tbody>' +
          pms.map(function (p) {
            var tr = trs.find(function (t) { return t.id === p.treasuryId; });
            return '<tr><td><b>' + p.name + '</b></td><td>' + (tr ? tr.name : 'الخزينة الرئيسية') + '</td><td>' + Number(p.feePct || 0) + '%</td><td><span class="badge ' + (p.active ? 'badge-green' : 'badge-red') + '">' + (p.active ? 'نشط' : 'موقوف') + '</span></td></tr>';
          }).join('') +
          '</tbody></table>'
      };
    }

    if (type === 'checks_due_soon' || type === 'checks_in_rep' || type === 'checks_out_rep' || type === 'checks_bounced') {
      var chks = (d.checks || []).filter(function (c) {
        if (type === 'checks_in_rep') return c.type === 'in' || c.dir === 'in';
        if (type === 'checks_out_rep') return c.type === 'out' || c.dir === 'out';
        if (type === 'checks_bounced') return (c.status || '').indexOf('مرتد') !== -1;
        return true;
      });
      var totChk = chks.reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      return {
        kpis: [
          { lbl: 'عدد الشيكات', val: chks.length, color: '#0284c7' },
          { lbl: 'إجمالي قيمة الشيكات', val: totChk.toFixed(2) + ' ' + cur, color: '#059669' },
          { lbl: 'تحت التحصيل / السداد', val: chks.filter(function (c) { return c.status !== 'محصل'; }).length, color: '#d97706' },
          { lbl: 'الشيكات المرتدة', val: chks.filter(function (c) { return (c.status || '').indexOf('مرتد') !== -1; }).length, color: '#dc2626' }
        ],
        charts: chks.slice(0, 8).map(function (c) { return { label: '#' + (c.no || '') + ' ' + (c.party || c.bank || ''), val: Number(c.amount || 0) }; }),
        table: '<table class="kv-table"><thead><tr><th>رقم الشيك</th><th>تاريخ الاستحقاق</th><th>الجهة / البنك</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>' +
          (chks.length ? chks.map(function (c) {
            return '<tr><td><b>#' + (c.no || '-') + '</b></td><td><b>' + (c.dueDate || c.date || '-') + '</b></td><td>' + (c.party || c.bank || '-') + '</td><td><b>' + Number(c.amount || 0).toFixed(2) + ' ' + cur + '</b></td><td>' + (c.status || 'قائم') + '</td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد شيكات مطابقة.</td></tr>') +
          '</tbody></table>'
      };
    }

    return null;
  }

  function initAddonReportsEngine() {
    var app = window.Korvexa;
    if (!app || app._addonReportsV2Done) return;
    app._addonReportsV2Done = true;

    // ربط محرك التقارير الإضافي بمحرك التقارير الأساسي
    if (typeof window.buildReportTableAndKpis === 'function') {
      var origBuilder = window.buildReportTableAndKpis;
      window.buildReportTableAndKpis = function (d, item, mode, filters) {
        var customRes = buildCustomAddonReport(d, item, filters || {});
        if (customRes) return customRes;
        return origBuilder(d, item, mode, filters);
      };
    }

    setTimeout(function () {
      if (typeof window.DAF_REPORTS !== 'undefined' && Array.isArray(window.DAF_REPORTS)) {
        window.DAF_REPORTS.forEach(function (sec) {
          var extras = EXTRA_REPORTS_PACK[sec.id];
          if (extras && extras.length && sec.groups && sec.groups.length) {
            extras.forEach(function (item) {
              var exists = sec.groups.some(function (g) {
                return g.rows.some(function (r) { return r.code === item.code; });
              });
              if (!exists) {
                sec.groups[sec.groups.length - 1].rows.push(item);
              }
            });
          }
        });
      }
    }, 150);
  }

  initAddonReportsEngine();
})();
