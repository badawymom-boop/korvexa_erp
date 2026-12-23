/* korvexa-reports-pro.js v15.0 — نظام التقارير المطابق لتصميم دفترة (قائمة السايدبار المطوية + بطاقات الأقسام والتفاصيل/الملخص + التقرير التحليلي) */
(function () {
  'use strict';

  var DAF_REPORTS = [
    {
      id: 'sales', menuTitle: 'تقارير المبيعات', pageTitle: 'تقارير المبيعات',
      groups: [
        {
          title: 'تقارير متابعة الفواتير المقسمة',
          rows: [
            { code: 'S01', name: 'المبيعات حسب العميل', icon: '👤', color: '#0284c7', type: 'sales_cust', dual: true },
            { code: 'S02', name: 'المبيعات حسب سجل الفاتورة', icon: '🧾', color: '#e11d48', type: 'sales_prod', dual: true },
            { code: 'S03', name: 'المبيعات حسب مندوب المبيعات', icon: '🧑‍💼', color: '#64748b', type: 'sales_cust', dual: true },
            { code: 'S04', name: 'مطابقة الفواتير والمرتجعات', icon: '🔄', color: '#0d9488', type: 'sales_cust', dual: false },
            { code: 'S05', name: 'تقرير صافي وضع الفواتير', icon: '📋', color: '#94a3b8', type: 'sales_profit', dual: false }
          ]
        },
        {
          title: 'تقارير مبيعات المنتجات بالمدة الزمنية',
          rows: [
            { code: 'S06', name: 'المبيعات اليومية للمنتجات', icon: '📅', color: '#0284c7', type: 'sales_prod', dual: true },
            { code: 'S07', name: 'المبيعات الأسبوعية للمنتجات', icon: '📆', color: '#6366f1', type: 'sales_prod', dual: true },
            { code: 'S08', name: 'المبيعات الشهرية للمنتجات', icon: '🗓️', color: '#64748b', type: 'sales_prod', dual: true },
            { code: 'S09', name: 'المبيعات السنوية للمنتجات', icon: '📈', color: '#10b981', type: 'sales_prod', dual: true }
          ]
        },
        {
          title: 'تقارير المدفوعات المقسمة',
          rows: [
            { code: 'S10', name: 'المدفوعات حسب العميل', icon: '💳', color: '#f59e0b', type: 'sales_paid', dual: true },
            { code: 'S11', name: 'المدفوعات حسب سجل العملاء', icon: '📂', color: '#10b981', type: 'sales_paid', dual: true },
            { code: 'S12', name: 'المدفوعات حسب طريقة الدفع', icon: '🏦', color: '#64748b', type: 'sales_paid', dual: true },
            { code: 'S13', name: 'الدفعات المقدمة والأقساط', icon: '💰', color: '#0284c7', type: 'sales_unpaid', dual: true }
          ]
        },
        {
          title: 'تقارير الفواتير حسب المدة الزمنية',
          rows: [
            { code: 'S14', name: 'المبيعات اليومية', icon: '🧾', color: '#0284c7', type: 'sales_cust', dual: true },
            { code: 'S15', name: 'المبيعات الأسبوعية', icon: '📊', color: '#6366f1', type: 'sales_cust', dual: true },
            { code: 'S16', name: 'المبيعات الشهرية', icon: '📉', color: '#64748b', type: 'sales_cust', dual: true },
            { code: 'S17', name: 'المبيعات السنوية', icon: '🏆', color: '#10b981', type: 'sales_cust', dual: true }
          ]
        }
      ]
    },
    {
      id: 'purchases', menuTitle: 'تقارير المشتريات', pageTitle: 'تقارير المشتريات والموردين',
      groups: [
        {
          title: 'تقارير متابعة فواتير الشراء',
          rows: [
            { code: 'P01', name: 'المشتريات حسب المورد', icon: '🚚', color: '#0d9488', type: 'pur_supp', dual: true },
            { code: 'P02', name: 'المشتريات حسب الصنف', icon: '📦', color: '#0284c7', type: 'pur_supp', dual: true },
            { code: 'P03', name: 'أرصدة الموردين والمستحقات', icon: '💳', color: '#e11d48', type: 'pur_supp', dual: false },
            { code: 'P04', name: 'أعمار ديون الموردين', icon: '⏳', color: '#f59e0b', type: 'pur_supp', dual: false }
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
          title: 'الضرائب والأصول الثابتة ومراكز التكلفة',
          rows: [
            { code: 'A06', name: 'إقرار ضريبة القيمة المضافة (VAT)', icon: '🧾', color: '#e11d48', type: 'general', dual: false },
            { code: 'A07', name: 'الأصول الثابتة ومجمع الإهلاك', icon: '🏢', color: '#6366f1', route: 'assets', dual: false },
            { code: 'A08', name: 'فحص التوازن المحاسبي للنظام', icon: '🛡️', color: '#059669', route: 'system_diagnostics', dual: false }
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
      id: 'customers', menuTitle: 'تقارير العملاء', pageTitle: 'تقارير العملاء والمديونيات',
      groups: [
        {
          title: 'كشوف حسابات العملاء وأعمار الديون',
          rows: [
            { code: 'C01', name: 'أرصدة العملاء ومديونياتهم الحالية', icon: '👥', color: '#0284c7', type: 'cust_bal', dual: true },
            { code: 'C02', name: 'أعمار الديون للعملاء (Aging Report)', icon: '⏳', color: '#e11d48', type: 'ar_aging', dual: false },
            { code: 'C03', name: 'العملاء حسب التصنيف والفئة', icon: '🏷️', color: '#10b981', type: 'sales_cust_cat', dual: true }
          ]
        }
      ]
    },
    {
      id: 'inventory', menuTitle: 'تقارير المخزون', pageTitle: 'تقارير المخزون والمستودعات',
      groups: [
        {
          title: 'تقييم المخزون وحركة الأصناف',
          rows: [
            { code: 'I01', name: 'أرصدة المخزون الحالية والكميات', icon: '📦', color: '#0284c7', type: 'inv_bal', dual: true },
            { code: 'I02', name: 'تقييم المخزون بالتكلفة وسعر البيع', icon: '💰', color: '#10b981', type: 'inv_val', dual: true },
            { code: 'I03', name: 'تحليل المخزون حسب التصنيف', icon: '🗂️', color: '#7c3aed', type: 'inv_by_cat', dual: true },
            { code: 'I04', name: 'نواقص المخزون (تحت حد الطلب)', icon: '⚠️', color: '#f59e0b', type: 'inv_low', dual: false },
            { code: 'I05', name: 'حركة كارت الصنف التفصيلية', icon: '🔄', color: '#0d9488', route: 'stock_card', dual: false }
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
  var activeViewMode = 'details'; // 'details' | 'summary'
  var sidebarExpanded = true;

  function buildReportTableAndKpis(d, item, mode, filters) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var type = item.type || 'sales_cust';
    var fFrom = filters.from || '';
    var fTo = filters.to || '';
    var fCat = filters.cat || 'ALL';
    var isSummary = (mode === 'summary' || filters.group === 'category');

    function inRange(dt) {
      if (!dt) return true;
      if (fFrom && dt < fFrom) return false;
      if (fTo && dt > fTo) return false;
      return true;
    }

    if (type.indexOf('sales') === 0 || type === 'cust_bal' || type === 'ar_aging') {
      var invs = (d.invoices || []).filter(function (i) {
        if (!inRange(i.date)) return false;
        if (type === 'sales_unpaid' && Number(i.total || 0) <= Number(i.paid || 0)) return false;
        if (type === 'sales_paid' && Number(i.paid || 0) <= 0) return false;
        if (fCat !== 'ALL') {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          if (!cObj || (cObj.category || 'عام') !== fCat) return false;
        }
        return true;
      });

      var totS = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var totP = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var totR = Math.max(0, totS - totP);

      var kpis = [
        { lbl: 'عدد الفواتير', val: invs.length, color: '#0284c7' },
        { lbl: 'إجمالي المبيعات', val: totS.toFixed(2) + ' ' + cur, color: '#0a1931' },
        { lbl: 'إجمالي المحصّل', val: totP.toFixed(2) + ' ' + cur, color: '#059669' },
        { lbl: 'المتبقي الآجل', val: totR.toFixed(2) + ' ' + cur, color: '#dc2626' }
      ];

      if (isSummary) {
        var cMap = {};
        invs.forEach(function (i) {
          var cObj = (d.customers || []).find(function (c) { return c.name === i.customerName; });
          var key = (type === 'sales_cust_cat' || filters.group === 'category') ? ((cObj && cObj.category) || 'عام') : (i.customerName || 'عميل نقدي');
          if (!cMap[key]) cMap[key] = { count: 0, total: 0, paid: 0 };
          cMap[key].count++; cMap[key].total += Number(i.total || 0); cMap[key].paid += Number(i.paid || 0);
        });
        var sRows = Object.keys(cMap).map(function (k) {
          var r = cMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.count + '</td><td><b>' + r.total.toFixed(2) + '</b></td><td style="color:#059669;">' + r.paid.toFixed(2) + '</td><td style="color:#dc2626;">' + (r.total - r.paid).toFixed(2) + '</td></tr>';
        }).join('');
        return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>البند / التصنيف</th><th>عدد الفواتير</th><th>الإجمالي</th><th>المحصّل</th><th>المتبقي</th></tr></thead><tbody>' + (sRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
      }

      var rows = invs.map(function (i) {
        return '<tr><td><b>#' + i.no + '</b></td><td>' + i.date + '</td><td>' + (i.customerName || 'نقدي') + '</td><td><b>' + Number(i.total).toFixed(2) + '</b></td><td style="color:#059669;">' + Number(i.paid || 0).toFixed(2) + '</td><td style="color:#dc2626;">' + (Number(i.total) - Number(i.paid || 0)).toFixed(2) + '</td></tr>';
      }).join('');
      return { kpis: kpis, table: '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' + (rows || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد بيانات مطابقة.</td></tr>') + '</tbody></table>' };
    }

    if (type.indexOf('inv') === 0) {
      var prods = (d.products || []).filter(function (p) {
        if (fCat !== 'ALL' && (p.category || 'عام') !== fCat) return false;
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

      if (isSummary) {
        var pMap = {};
        prods.forEach(function (p) {
          var c = p.category || 'عام';
          if (!pMap[c]) pMap[c] = { cnt: 0, qty: 0, cost: 0, sell: 0 };
          pMap[c].cnt++; pMap[c].qty += Number(p.qty || 0); pMap[c].cost += Number(p.qty || 0) * Number(p.costPrice || 0); pMap[c].sell += Number(p.qty || 0) * Number(p.sellPrice || 0);
        });
        var pCatRows = Object.keys(pMap).map(function (k) {
          var r = pMap[k];
          return '<tr><td><b>' + k + '</b></td><td>' + r.cnt + '</td><td><b>' + r.qty + '</b></td><td>' + r.cost.toFixed(2) + '</td><td style="color:#059669;"><b>' + r.sell.toFixed(2) + '</b></td></tr>';
        }).join('');
        return { kpis: invKpis, table: '<table class="kv-table"><thead><tr><th>التصنيف</th><th>الأصناف</th><th>الكمية</th><th>قيمة التكلفة</th><th>القيمة البيعية</th></tr></thead><tbody>' + (pCatRows || '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد بيانات.</td></tr>') + '</tbody></table>' };
      }

      var pRows = prods.map(function (p) {
        return '<tr><td><b>' + p.name + '</b></td><td>' + (p.category || 'عام') + '</td><td><b>' + p.qty + '</b></td><td>' + Number(p.costPrice || 0).toFixed(2) + '</td><td>' + Number(p.sellPrice || 0).toFixed(2) + '</td><td><b>' + (Number(p.qty || 0) * Number(p.costPrice || 0)).toFixed(2) + '</b></td></tr>';
      }).join('');
      return { kpis: invKpis, table: '<table class="kv-table"><thead><tr><th>الصنف</th><th>التصنيف</th><th>الرصيد</th><th>التكلفة</th><th>سعر البيع</th><th>إجمالي التكلفة</th></tr></thead><tbody>' + (pRows || '<tr><td colspan="6" style="text-align:center;padding:18px;">لا توجد أصناف.</td></tr>') + '</tbody></table>' };
    }

    var purs = (d.purchases || []).filter(function (p) { return inRange(p.date); });
    return {
      kpis: [
        { lbl: 'المشتريات', val: purs.reduce(function (s, p) { return s + Number(p.total || 0); }, 0).toFixed(2) + ' ' + cur, color: '#0284c7' },
        { lbl: 'المصروفات', val: (d.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0).toFixed(2) + ' ' + cur, color: '#dc2626' },
        { lbl: 'الشيكات', val: (d.checks || []).length, color: '#d97706' },
        { lbl: 'الموظفون', val: (d.employees || []).length, color: '#059669' }
      ],
      table: '<table class="kv-table"><thead><tr><th>المرجع / البيان</th><th>التاريخ</th><th>القيمة</th></tr></thead><tbody>' +
        ((d.journal || []).slice(0, 30).map(function (j) {
          var amt = (j.lines || []).reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
          return '<tr><td><b>#' + j.no + '</b> — ' + j.memo + '</td><td>' + j.date + '</td><td><b>' + amt.toFixed(2) + ' ' + cur + '</b></td></tr>';
        }).join('') || '<tr><td colspan="3" style="text-align:center;padding:18px;">لا توجد بيانات في الفترة المحددة.</td></tr>') +
        '</tbody></table>'
    };
  }

  // تثبيت قائمة الأقسام الفرعية مطوية في السايدبار تحت "التقارير" باستخدام MutationObserver
  function syncReportsSubmenuInSidebar() {
    var sb = document.querySelector('.sidebar');
    if (!sb) return;

    var repRow = null;
    sb.querySelectorAll('div, a, li').forEach(function (el) {
      if (!repRow && el.children.length <= 2) {
        var txt = el.textContent.replace(/\s+/g, ' ').trim();
        if (txt === 'التقارير' || txt === '📊 التقارير' || txt === '📈 التقارير') {
          repRow = el.parentElement === sb ? el : (el.closest('.sidebar > *') || el);
        }
      }
    });
    if (!repRow) return;

    var subList = document.getElementById('kvDaftraReportsSubmenu');
    if (!subList) {
      subList = document.createElement('div');
      subList.id = 'kvDaftraReportsSubmenu';
      subList.style.cssText = 'width:100%;box-sizing:border-box;background:#f8fafc;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:4px 0;';

      subList.innerHTML = DAF_REPORTS.map(function (sec) {
        var isSel = (sec.id === currentSectionId && !activeSingleReport);
        return '<div class="kv-rep-subitem" data-secid="' + sec.id + '" style="padding:8px 28px 8px 12px;font-size:.82rem;font-weight:' + (isSel ? '800' : '600') + ';color:' + (isSel ? '#0284c7' : '#334155') + ';background:' + (isSel ? '#e0f2fe' : 'transparent') + ';cursor:pointer;transition:.15s;">' +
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
      });
    }

    subList.style.display = sidebarExpanded ? 'block' : 'none';
    if (subList.parentNode !== sb || subList.previousSibling !== repRow) {
      sb.insertBefore(subList, repRow.nextSibling);
    }

    if (!repRow.getAttribute('data-daf-rep-bound')) {
      repRow.setAttribute('data-daf-rep-bound', '1');
      repRow.addEventListener('click', function () {
        sidebarExpanded = !sidebarExpanded;
        subList.style.display = sidebarExpanded ? 'block' : 'none';
      });
    }
  }

  function initDaftraReportsSystem() {
    var app = window.Korvexa;
    if (!app || app._daftraReportsV15Done) return;
    app._daftraReportsV15Done = true;

    // مراقب مستمر للسايدبار يضمن بقاء قائمة التقارير الفرعية ثابتة تحت "التقارير" دائماً
    var obs = new MutationObserver(function () {
      syncReportsSubmenuInSidebar();
    });
    obs.observe(document.body, { childList: true, subtree: true });

    app.modules.reports = function (container, appRef) {
      var d = appRef.db;
      var sec = DAF_REPORTS.find(function (s) { return s.id === currentSectionId; }) || DAF_REPORTS[0];

      // 1. إذا لم يتم فتح تقرير محدد بعد: اعرض بطاقات القسم المصنفة (مطابقة 100% لتصميم دفترة)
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

      // 2. شاشة التقرير التحليلي عند فتح (التفاصيل أو الملخص)
      var allCats = ['ALL'].concat(d.customerCategories || []).concat(d.productCategories || []);
      var uniqueCats = allCats.filter(function (v, idx, self) { return v && self.indexOf(v) === idx; });
      var catOpts = uniqueCats.map(function (c) {
        return '<option value="' + c + '">' + (c === 'ALL' ? 'جميع التصنيفات' : c) + '</option>';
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
                '<button type="button" class="dots-item" data-fmt="pdf_full">📄 تصدير PDF (كامل)</button>' +
                '<button type="button" class="dots-item" data-fmt="pdf_no_chart">📑 تصدير PDF (جداول فقط)</button>' +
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
          '<div><label style="font-size:.76rem;font-weight:700;">نوع العرض</label><select id="fRepGroup" class="form-control"><option value="detail" ' + (activeViewMode === 'details' ? 'selected' : '') + '>عرض تفصيلي</option><option value="category" ' + (activeViewMode === 'summary' ? 'selected' : '') + '>ملخص مجمع حسب التصنيف</option></select></div>' +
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
