/* korvexa-ai.js v7.0 — مركز الذكاء الاصطناعي والتحليلات المالية والتنبؤية المتقدم (رسوم بيانية حية + تحديد الفترة + السيولة المطلوبة + خطة الإجراءات التنفيذية) */
(function () {
  'use strict';

  function computeCompanyFinancialSnapshot(d, fromDate, toDate, forecastDays) {
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    var invs = (d.invoices || []).filter(function (i) {
      if (fromDate && i.date < fromDate) return false;
      if (toDate && i.date > toDate) return false;
      return true;
    });
    var purs = (d.purchases || []).filter(function (p) {
      if (fromDate && p.date < fromDate) return false;
      if (toDate && p.date > toDate) return false;
      return true;
    });
    var exps = (d.expenses || []).filter(function (e) {
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      return true;
    });

    var totalSales = invs.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
    var totalCollected = invs.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
    var totalReceivables = (d.customers || []).reduce(function (s, c) { return s + Math.max(0, Number(c.balance || 0)); }, 0);
    var totalPayables = (d.suppliers || []).reduce(function (s, sup) { return s + Math.max(0, Number(sup.balance || 0)); }, 0);
    var totalPurchases = purs.reduce(function (s, p) { return s + Number(p.total || 0); }, 0);
    var totalExpenses = exps.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    var monthlyPayroll = (d.employees || []).reduce(function (s, emp) { return s + Number(emp.salary || 0); }, 0);

    // حساب السيولة الحية في الخزائن والبنوك من القيود
    var cashAndBank = 0;
    (d.treasuries || []).forEach(function (t) {
      var code = t.code || '1101';
      (d.journal || []).forEach(function (j) {
        (j.lines || []).forEach(function (l) {
          if (l.code === code) cashAndBank += (Number(l.debit || 0) - Number(l.credit || 0));
        });
      });
    });

    var inventoryValue = (d.products || []).reduce(function (s, p) {
      return s + (Number(p.qty || 0) * Number(p.costPrice || 0));
    }, 0);

    var lowStockItems = (d.products || []).filter(function (p) {
      return Number(p.qty || 0) <= Number(p.minQty || 0);
    });

    // حساب صافي الربح التقديري والتنبؤ المستقبلي
    var cogsApprox = totalSales * 0.65;
    var netProfit = totalSales - cogsApprox - totalExpenses;
    var periodDays = 30;
    if (fromDate && toDate) {
      var diff = (new Date(toDate) - new Date(fromDate)) / (1000 * 3600 * 24);
      periodDays = Math.max(1, Math.round(diff) + 1);
    }

    var dailyBurnRate = (totalExpenses + totalPurchases + (monthlyPayroll * (periodDays / 30))) / periodDays;
    var dailyRevRate = totalSales / periodDays;
    var projectedRevenue = Number((dailyRevRate * forecastDays * 1.08).toFixed(2)); // توقع نمو +8%
    var requiredLiquidity = Number(((dailyBurnRate * forecastDays) + totalPayables).toFixed(2));
    var liquidityGap = Number((requiredLiquidity - cashAndBank).toFixed(2));

    return {
      cur: cur,
      periodDays: periodDays,
      forecastDays: forecastDays,
      invCount: invs.length,
      totalSales: totalSales,
      totalCollected: totalCollected,
      collectionRate: totalSales > 0 ? Math.round((totalCollected / totalSales) * 100) : 100,
      totalReceivables: totalReceivables,
      totalPayables: totalPayables,
      totalPurchases: totalPurchases,
      totalExpenses: totalExpenses,
      monthlyPayroll: monthlyPayroll,
      cashAndBank: cashAndBank,
      inventoryValue: inventoryValue,
      lowStockItems: lowStockItems,
      netProfit: netProfit,
      projectedRevenue: projectedRevenue,
      requiredLiquidity: requiredLiquidity,
      liquidityGap: liquidityGap
    };
  }

  function buildVisualChartsHtml(snap) {
    var cur = snap.cur;
    var maxBar = Math.max(snap.totalSales, snap.projectedRevenue, snap.requiredLiquidity, snap.cashAndBank, 1);

    var bars = [
      { label: 'المبيعات الفعلية للفترة', val: snap.totalSales, color: '#1D4ED8' },
      { label: 'المبيعات المتوقعة (' + snap.forecastDays + ' يوم)', val: snap.projectedRevenue, color: '#06B6D4' },
      { label: 'السيولة النقدية والبنكية المتاحة', val: Math.max(0, snap.cashAndBank), color: '#10B981' },
      { label: 'السيولة المطلوبة لتغطية الفترة', val: snap.requiredLiquidity, color: '#F59E0B' }
    ];

    var barsHtml = bars.map(function (b) {
      var pct = Math.max(6, Math.round((b.val / maxBar) * 100));
      return '<div style="margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:4px;">' +
          '<span style="font-weight:800;color:#1E293B;">' + b.label + '</span>' +
          '<b style="color:' + b.color + ';">' + b.val.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</b>' +
        '</div>' +
        '<div style="width:100%;height:11px;background:#F1F5F9;border-radius:99px;overflow:hidden;">' +
          '<div style="width:' + pct + '%;height:100%;background:' + b.color + ';border-radius:99px;transition:width .4s ease;"></div>' +
        '</div>' +
      '</div>';
    }).join('');

    var covPct = snap.requiredLiquidity > 0 ? Math.min(100, Math.max(0, Math.round((snap.cashAndBank / snap.requiredLiquidity) * 100))) : 100;
    var gaugeColor = covPct >= 100 ? '#10B981' : (covPct >= 60 ? '#F59E0B' : '#DC2626');

    return '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:16px;margin-bottom:16px;">' +
      '<div class="card" style="margin:0;padding:18px;">' +
        '<h4 style="margin:0 0 14px;color:#0F172A;font-size:.95rem;">📊 التحليل المقارن: الأداء الفعلي مقابل التنبؤ المستقبلي</h4>' +
        barsHtml +
      '</div>' +
      '<div class="card" style="margin:0;padding:18px;text-align:center;display:flex;flex-direction:column;justify-content:center;">' +
        '<h4 style="margin:0 0 10px;color:#0F172A;font-size:.95rem;">💧 مؤشر كفاية السيولة المطلوبة</h4>' +
        '<div style="font-size:2.2rem;font-weight:900;color:' + gaugeColor + ';">' + covPct + '%</div>' +
        '<div style="font-size:.78rem;color:#64748B;margin:4px 0 12px;">نسبة تغطية السيولة المتاحة لالتزامات الـ ' + snap.forecastDays + ' يوم القادمة</div>' +
        '<div style="padding:10px;border-radius:10px;background:' + (snap.liquidityGap > 0 ? '#FEF2F2' : '#ECFDF5') + ';color:' + (snap.liquidityGap > 0 ? '#991B1B' : '#065F46') + ';font-size:.8rem;font-weight:800;">' +
          (snap.liquidityGap > 0
            ? '⚠️ فجوة سيولة متوقعة: ' + snap.liquidityGap.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur
            : '✅ فائض سيولة آمن: ' + Math.abs(snap.liquidityGap).toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function buildExecutiveInsightsHtml(snap, scopeName) {
    var cur = snap.cur;
    var actions = [];

    if (snap.liquidityGap > 0) {
      actions.push({
        priority: 'عاجل',
        badge: 'badge-red',
        task: 'توفير سيولة إضافية بقيمة ' + snap.liquidityGap.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + ' لتغطية المصروفات والرواتب والموردين خلال الـ ' + snap.forecastDays + ' يوم القادمة.',
        route: 'treasuries_mgr',
        btnText: 'فتح الخزائن'
      });
    }
    if (snap.totalReceivables > 0) {
      actions.push({
        priority: 'أولوية قصوى',
        badge: 'badge-amber',
        task: 'تحصيل مديونيات العملاء الآجلة البالغة ' + snap.totalReceivables.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + ' لرفع التدفق النقدي الفوري.',
        route: 'customers',
        btnText: 'متابعة العملاء'
      });
    }
    if (snap.lowStockItems.length > 0) {
      actions.push({
        priority: 'تنبيه مخزني',
        badge: 'badge-amber',
        task: 'إعادة طلب (' + snap.lowStockItems.length + ') أصناف وصلت للحد الأدنى لضمان عدم توقف المبيعات المتوقعة.',
        route: 'products',
        btnText: 'مراجعة النواقص'
      });
    }
    actions.push({
      priority: 'تحسين الربحية',
      badge: 'badge-blue',
      task: 'مراجعة قائمة الدخل ومراكز التكلفة وضبط المصروفات التشغيلية (' + snap.totalExpenses.toFixed(2) + ' ' + cur + ') لتحقيق مستهدف النمو (+8%).',
      route: 'reports',
      btnText: 'قائمة الدخل'
    });

    return '<div class="card" style="margin-bottom:16px;padding:20px;border-right:5px solid #1D4ED8;">' +
      '<h4 style="margin:0 0 12px;color:#0F172A;">🧠 التقرير التحليلي والمحاسبي الشامل — ' + scopeName + '</h4>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;">' +
        '<div style="padding:10px;background:#F8FAFC;border-radius:10px;border:1px solid #E2E8F0;"><div style="font-size:.72rem;color:#64748B;">مبيعات الفترة (' + snap.invCount + ' فاتورة)</div><b style="font-size:1.05rem;color:#1D4ED8;">' + snap.totalSales.toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="padding:10px;background:#F8FAFC;border-radius:10px;border:1px solid #E2E8F0;"><div style="font-size:.72rem;color:#64748B;">المصروفات والمشتريات</div><b style="font-size:1.05rem;color:#DC2626;">' + (snap.totalExpenses + snap.totalPurchases).toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="padding:10px;background:#F8FAFC;border-radius:10px;border:1px solid #E2E8F0;"><div style="font-size:.72rem;color:#64748B;">قيمة المخزون الحالي</div><b style="font-size:1.05rem;color:#0891B2;">' + snap.inventoryValue.toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="padding:10px;background:#F8FAFC;border-radius:10px;border:1px solid #E2E8F0;"><div style="font-size:.72rem;color:#64748B;">نسبة التحصيل النقدي</div><b style="font-size:1.05rem;color:#059669;">' + snap.collectionRate + '%</b></div>' +
      '</div>' +

      '<h4 style="margin:14px 0 10px;color:#1D4ED8;">⚡ خطة الإجراءات التنفيذية المطلوبة خلال الـ ' + snap.forecastDays + ' يوم القادمة:</h4>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        actions.map(function (a, i) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;flex-wrap:wrap;">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span class="badge ' + a.badge + '">' + a.priority + '</span>' +
              '<span style="font-size:.85rem;font-weight:700;color:#0F172A;">' + (i + 1) + '. ' + a.task + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-info" style="padding:4px 12px;font-size:.76rem;" onclick="Korvexa.navigate(\'' + a.route + '\')">' + a.btnText + ' ↗</button>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderAIHubFullScreen(container, appRef) {
    var d = appRef.db;
    d.aiReportsHistory = d.aiReportsHistory || [];
    var today = new Date().toISOString().slice(0, 10);
    var monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

    var initialSnap = computeCompanyFinancialSnapshot(d, monthAgo, today, 30);

    container.innerHTML =
      /* 1. الترويسة */
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">🤖 مركز الذكاء الاصطناعي والتحليلات المالية والتنبؤية</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">تحليل مالي ومحاسبي حي مبني على أرقام شركتك الفعلية مع حساب السيولة المطلوبة وخطة التنفيذ</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-light" onclick="KorvexaExportHub.preview(event)">👁️ معاينة</button>' +
          '<button type="button" class="btn btn-primary" onclick="KorvexaExportHub.printNow(false, event)">🖨️ طباعة التقرير</button>' +
        '</div>' +
      '</div>' +

      /* 2. التبويبات الرئيسية (مطابقة لصورك + بوابة الربط السحابي MCP) */
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">' +
        '<button type="button" class="btn btn-primary ai-main-tab" data-tab="insights">🔍 التحليل المالي والتنبؤات</button>' +
        '<button type="button" class="btn btn-light ai-main-tab" data-tab="chat">💬 المستشار المحاسبي الذكي</button>' +
        '<button type="button" class="btn btn-light ai-main-tab" data-tab="history">🗂️ سجل التحليلات (' + d.aiReportsHistory.length + ')</button>' +
        '<button type="button" class="btn btn-light ai-main-tab" data-tab="mcp">🔗 ربط نماذج الذكاء الاصطناعي (AI / MCP)</button>' +
      '</div>' +

      /* التبويب 1: التحليل المالي والتنبؤات والرسوم البيانية */
      '<div id="aiTabPane_insights" class="ai-tab-pane">' +
        '<div class="card" style="margin-bottom:16px;">' +
          '<div style="display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div>' +
              '<label style="font-size:.75rem;font-weight:800;">نطاق التحليل المالي</label>' +
              '<select id="aiScopeSel" class="form-control">' +
                '<option value="نظرة عامة تنفيذية شاملة">نظرة عامة تنفيذية شاملة</option>' +
                '<option value="تحليل السيولة والتدفقات النقدية">تحليل السيولة والتدفقات النقدية</option>' +
                '<option value="المبيعات وربحية العملاء">المبيعات وربحية العملاء</option>' +
                '<option value="المخزون وتكاليف المشتريات">المخزون وتكاليف المشتريات</option>' +
                '<option value="الموارد البشرية والرواتب">الموارد البشرية والرواتب</option>' +
              '</select>' +
            '</div>' +
            '<div><label style="font-size:.75rem;font-weight:800;">من تاريخ</label><input id="aiFromDate" type="date" class="form-control" value="' + monthAgo + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:800;">إلى تاريخ</label><input id="aiToDate" type="date" class="form-control" value="' + today + '"></div>' +
            '<div>' +
              '<label style="font-size:.75rem;font-weight:800;">أفق التنبؤ المستقبلي</label>' +
              '<select id="aiForecastHorizon" class="form-control">' +
                '<option value="30" selected>الـ 30 يوماً القادمة</option>' +
                '<option value="90">الـ 90 يوماً القادمة (ربع سنوي)</option>' +
                '<option value="180">الـ 6 أشهر القادمة</option>' +
                '<option value="365">سنة كاملة (365 يوماً)</option>' +
              '</select>' +
            '</div>' +
            '<button type="button" id="btnRunAiAnalysisNow" class="btn btn-primary" style="padding:9px 20px;">✨ بدء التحليل والتنبؤ</button>' +
          '</div>' +
        '</div>' +

        '<div id="aiVisualChartsArea">' + buildVisualChartsHtml(initialSnap) + '</div>' +
        '<div id="aiExecutiveReportArea">' + buildExecutiveInsightsHtml(initialSnap, 'نظرة عامة تنفيذية شاملة') + '</div>' +
      '</div>' +

      /* التبويب 2: المستشار المحاسبي الذكي (سؤال وجواب فوري على أرقام الشركة) */
      '<div id="aiTabPane_chat" class="ai-tab-pane" style="display:none;">' +
        '<div class="card">' +
          '<div id="aiChatMessagesBox" style="min-height:220px;max-height:380px;overflow-y:auto;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:16px;margin-bottom:12px;display:flex;flex-direction:column;gap:10px;">' +
            '<div style="background:#EFF6FF;color:#1E3A8A;padding:10px 14px;border-radius:10px;font-size:.86rem;font-weight:700;">' +
              '👋 أهلاً بك! أنا مستشارك المالي والمحاسبي في Korvexa. اسألني عن: <b>السيولة المطلوبة، صافي الربح، ديون العملاء، نواقص المخزون، أو خطة المبيعات القادمة</b>.' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<input id="aiChatPromptInp" class="form-control" placeholder="اكتب سؤالك المالي أو المحاسبي هنا...">' +
            '<button type="button" id="btnSendAiChat" class="btn btn-primary" style="padding:8px 22px;">إرسال</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* التبويب 3: سجل التحليلات المحفوظة */
      '<div id="aiTabPane_history" class="ai-tab-pane" style="display:none;">' +
        '<div class="card">' +
          (d.aiReportsHistory.length ? '<table class="kv-table"><thead><tr><th>نطاق التحليل</th><th>التاريخ</th><th>السيولة المطلوبة</th><th>المبيعات المتوقعة</th><th>حذف</th></tr></thead><tbody>' +
            d.aiReportsHistory.map(function (h, i) {
              return '<tr><td><b>' + h.scope + '</b></td><td>' + h.date + '</td><td style="color:#D97706;"><b>' + h.reqLiq + '</b></td><td style="color:#1D4ED8;"><b>' + h.projRev + '</b></td><td><button type="button" class="btn btn-light" style="color:#DC2626;padding:3px 9px;" onclick="Korvexa.db.aiReportsHistory.splice(' + i + ',1);Korvexa.saveDB();Korvexa.navigate(\'ai_hub\');">🗑️ حذف</button></td></tr>';
            }).join('') +
          '</tbody></table>' : '<div style="text-align:center;padding:24px;color:#64748b;">لا توجد تقارير محفوظة في السجل بعد.</div>') +
        '</div>' +
      '</div>' +

      /* التبويب 4: بوابة ربط نماذج الذكاء الاصطناعي (Gemini / ChatGPT / Claude MCP — مطابقة للصورة الثانية) */
      '<div id="aiTabPane_mcp" class="ai-tab-pane" style="display:none;">' +
        '<div class="card" style="padding:22px;">' +
          '<h4 style="margin:0 0 14px;text-align:center;">🔗 اربط نموذج الذكاء الاصطناعي (MCP & API Bridge)</h4>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:18px;">' +
            '<div style="border:2px solid #1D4ED8;background:#EFF6FF;border-radius:12px;padding:16px;text-align:center;font-weight:900;color:#1D4ED8;">✨ Google Gemini (مفعّل)</div>' +
            '<div style="border:1px solid #CBD5E1;background:#F8FAFC;border-radius:12px;padding:16px;text-align:center;font-weight:800;color:#334155;">🤖 ChatGPT / OpenAI MCP</div>' +
            '<div style="border:1px solid #CBD5E1;background:#F8FAFC;border-radius:12px;padding:16px;text-align:center;font-weight:800;color:#334155;">🧠 Claude AI MCP</div>' +
          '</div>' +
          '<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
            '<div><div style="font-size:.78rem;color:#64748b;">رابط خادم Korvexa MCP المباشر:</div><code style="font-weight:800;color:#1D4ED8;">https://korvexa.cloud</code></div>' +
            '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'settings_api\')">⚙️ ضبط مفاتيح API</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    // تبديل التبويبات
    container.querySelectorAll('.ai-main-tab').forEach(function (tb) {
      tb.onclick = function () {
        container.querySelectorAll('.ai-main-tab').forEach(function (b) { b.className = 'btn btn-light ai-main-tab'; });
        tb.className = 'btn btn-primary ai-main-tab';
        container.querySelectorAll('.ai-tab-pane').forEach(function (p) { p.style.display = 'none'; });
        var pane = document.getElementById('aiTabPane_' + tb.getAttribute('data-tab'));
        if (pane) pane.style.display = 'block';
      };
    });

    // تشغيل التحليل وحفظه في السجل
    document.getElementById('btnRunAiAnalysisNow').onclick = function () {
      var scope = document.getElementById('aiScopeSel').value;
      var fDate = document.getElementById('aiFromDate').value;
      var tDate = document.getElementById('aiToDate').value;
      var fDays = Number(document.getElementById('aiForecastHorizon').value || 30);

      var snap = computeCompanyFinancialSnapshot(d, fDate, tDate, fDays);
      document.getElementById('aiVisualChartsArea').innerHTML = buildVisualChartsHtml(snap);
      document.getElementById('aiExecutiveReportArea').innerHTML = buildExecutiveInsightsHtml(snap, scope);

      d.aiReportsHistory.unshift({
        scope: scope + ' (' + fDays + ' يوم)',
        date: new Date().toLocaleString('ar-EG'),
        reqLiq: snap.requiredLiquidity.toFixed(2) + ' ' + snap.cur,
        projRev: snap.projectedRevenue.toFixed(2) + ' ' + snap.cur
      });
      appRef.saveDB();
      appRef.toast('✨ تم تحديث التحليل المالي والتنبؤات وحفظ التقرير');
    };

    // المحادثة التفاعلية على أرقام الشركة
    function sendChatQuestion() {
      var inp = document.getElementById('aiChatPromptInp');
      var q = (inp.value || '').trim();
      if (!q) return;
      inp.value = '';

      var box = document.getElementById('aiChatMessagesBox');
      box.innerHTML += '<div style="align-self:flex-start;background:#1D4ED8;color:#fff;padding:9px 14px;border-radius:10px;font-size:.85rem;font-weight:700;">' + q + '</div>';

      var snap = computeCompanyFinancialSnapshot(d, '', '', 30);
      var reply =
        '📊 بناءً على أرقام شركتك الحية الآن:\n' +
        '• السيولة المتاحة في الخزائن والبنوك: ' + snap.cashAndBank.toFixed(2) + ' ' + snap.cur + '\n' +
        '• السيولة المطلوبة لتغطية الـ 30 يوماً القادمة: ' + snap.requiredLiquidity.toFixed(2) + ' ' + snap.cur + '\n' +
        '• المبيعات المتوقعة الشهر القادم: ' + snap.projectedRevenue.toFixed(2) + ' ' + snap.cur + '\n' +
        '• ديون العملاء المستحقة للتحصيل: ' + snap.totalReceivables.toFixed(2) + ' ' + snap.cur;

      box.innerHTML += '<div style="align-self:flex-end;background:#FFFFFF;border:1px solid #CBD5E1;color:#0F172A;padding:10px 14px;border-radius:10px;font-size:.85rem;white-space:pre-line;line-height:1.6;">' + reply + '</div>';
      box.scrollTop = box.scrollHeight;
    }

    document.getElementById('btnSendAiChat').onclick = sendChatQuestion;
    document.getElementById('aiChatPromptInp').onkeydown = function (e) {
      if (e.key === 'Enter') sendChatQuestion();
    };
  }

      function initAiHubModule() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initAiHubModule, 200); return; }
    app.modules.ai_center = renderAIHubFullScreen;
    app.modules.ai_hub = renderAIHubFullScreen;
    app.modules.ai = renderAIHubFullScreen;
    var cur = localStorage.getItem('kv_last_route');
    if (app.db && (cur === 'ai_center' || cur === 'ai_hub' || cur === 'ai')) {
      app.navigate('ai_center');
    }
  }

  initAiHubModule();
})();

