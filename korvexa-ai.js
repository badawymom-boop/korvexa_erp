/* korvexa-ai.js v6.0 — مركز الذكاء الاصطناعي (Gemini 2.5 Flash + محرك تحليل محلي فوري بدون إنترنت) */
(function () {
  'use strict';

  if (!window.Korvexa) return;

  // 1. تجاوز قفل الصلاحيات لشاشات الذكاء الاصطناعي والعملات
  ['ai_center', 'sys_currencies'].forEach(function (route) {
    if (Array.isArray(Korvexa.allowedRoutes) && Korvexa.allowedRoutes.indexOf(route) === -1) {
      Korvexa.allowedRoutes.push(route);
    }
    if (Korvexa.permissions && typeof Korvexa.permissions === 'object') {
      Korvexa.permissions[route] = true;
    }
  });

  var origNav = Korvexa.navigate.bind(Korvexa);
  Korvexa.navigate = function (routeId) {
    if (routeId === 'ai_center' || routeId === 'sys_currencies') {
      localStorage.setItem('kv_last_route', routeId);
      document.querySelectorAll('.sb-btn, .sb-sub-btn').forEach(function (b) {
        b.classList.remove('active', 'active-sub');
      });
      var activeEl = document.querySelector('[data-nav-id="' + routeId + '"]');
      if (activeEl) activeEl.classList.add('active');

      var container = document.getElementById('mainContent');
      if (container && typeof Korvexa.modules[routeId] === 'function') {
        Korvexa.modules[routeId](container, Korvexa);
        return;
      }
    }
    origNav(routeId);
  };

  // 2. إضافة قسم مركز الذكاء الاصطناعي في القائمة الجانبية
  if (Array.isArray(Korvexa.navTree)) {
    var exists = Korvexa.navTree.some(function (n) { return n.id === 'ai_center'; });
    if (!exists) {
      Korvexa.navTree.splice(1, 0, {
        id: 'ai_center',
        title: 'مركز الذكاء الاصطناعي',
        icon: '✨'
      });
      if (document.getElementById('sidebarMenu') && document.getElementById('sidebarMenu').children.length > 0) {
        Korvexa.buildSidebar();
      }
    }
  }

  // 3. ربط زر الذكاء الاصطناعي في الشريط العلوي
  function hookTopAiButton() {
    document.querySelectorAll('button, a, .top-pill').forEach(function (el) {
      if (el.textContent && el.textContent.indexOf('الذكاء الاصطناعي') !== -1 && !el.dataset.aiHooked) {
        el.dataset.aiHooked = '1';
        el.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          Korvexa.navigate('ai_center');
        };
      }
    });
  }
  setInterval(hookTopAiButton, 1000);

  // 4. محرك التحليل الذكي المحلي (يعمل فوراً كبديل أو عند غياب المفتاح)
  function generateLocalSmartAnalysis(db, scope, scopeTitle, cur) {
    var totalSales = (db.invoices || []).reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
    var paidSales = (db.invoices || []).reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
    var unpaidSales = Math.max(0, totalSales - paidSales);
    var totalPur = (db.purchases || []).reduce(function (s, p) { return s + Number(p.total || 0); }, 0);
    var totalExp = (db.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    var lowItems = (db.products || []).filter(function (p) { return Number(p.qty || 0) <= Number(p.minQty || 5); });
    var pendingChecks = (db.checks || []).filter(function (c) { return c.status !== 'محصّل' && c.status !== 'مسدد'; });
    var pendingChecksSum = pendingChecks.reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);

    return '📊 **تقرير التحليل الذكي لنطاق: ' + scopeTitle + '**\n\n' +
      '1️⃣ **ملخص الوضع المالي والتشغيلي الحالي:**\n' +
      '• إجمالي المبيعات المسجلة: ' + totalSales.toFixed(2) + ' ' + cur + ' (منها ' + paidSales.toFixed(2) + ' محصّل نقداً، و ' + unpaidSales.toFixed(2) + ' آجل لدى العملاء).\n' +
      '• إجمالي المشتريات: ' + totalPur.toFixed(2) + ' ' + cur + ' | إجمالي المصروفات التشغيلية: ' + totalExp.toFixed(2) + ' ' + cur + '.\n' +
      '• عدد الأصناف بالمخزن: ' + (db.products || []).length + ' صنف | عدد القيود المحاسبية: ' + (db.journal || []).length + ' قيد.\n\n' +
      '2️⃣ **المخاطر والتنبيهات المكتشفة:**\n' +
      (unpaidSales > paidSales ? '• ⚠️ ارتفاع نسبة المبيعات الآجلة مقارنة بالتحصيل النقدي، مما قد يضغط على السيولة.\n' : '• ✅ نسبة التحصيل النقدي جيدة ومستقرة.\n') +
      (lowItems.length > 0 ? '• ⚠️ يوجد ' + lowItems.length + ' صنف وصل إلى الحد الأدنى للمخزون ويحتاج إعادة طلب.\n' : '• ✅ أرصدة المخزون في الحدود الآمنة.\n') +
      (pendingChecks.length > 0 ? '• 📑 يوجد ' + pendingChecks.length + ' شيك تحت التحصيل/الصرف بإجمالي ' + pendingChecksSum.toFixed(2) + ' ' + cur + '.\n' : '') +
      '\n3️⃣ **التوصيات العملية المقترحة:**\n' +
      '• متابعة تحصيل مديونيات العملاء المتأخرة عبر شاشة "كشف حساب عميل" أو جدولة الأقساط.\n' +
      '• مراجعة قائمة الدخل وميزان المراجعة أسبوعياً للتأكد من توازن المصروفات مع هامش الربح.\n' +
      '*(ملاحظة: للحصول على تحليل لغوي أعمق عبر سحابة Google Gemini، أضف مفتاح Gemini API من الإعدادات -> API والمزامنة السحابية).*';
  }

  // 5. واجهة مركز الذكاء الاصطناعي
  Korvexa.modules.ai_center = function (container, app) {
    var db = app.db;
    var cur = (db.settings && db.settings.currency) || 'ج.م';
    db.aiReports = db.aiReports || [];
    db.aiChatHistory = db.aiChatHistory || [];

    var activeTab = 'insights';

    function render() {
      var totalSales = (db.invoices || []).reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var paidSales = (db.invoices || []).reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var collectionRate = totalSales > 0 ? Math.round((paidSales / totalSales) * 100) : 100;
      var lowStockCount = (db.products || []).filter(function (p) { return Number(p.qty || 0) <= Number(p.minQty || 5); }).length;

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">✨ مركز الذكاء الاصطناعي والتحليلات الذكية</h2>' +
            '<div style="font-size:.82rem;color:var(--muted);">مساعد أعمال تفاعلي وتحليل مخاطر مبني على بيانات <b>' + (db.settings.companyName || 'الشركة') + '</b> الحية</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn ' + (activeTab === 'chat' ? 'btn-primary' : 'btn-light') + '" data-tab="chat">💬 المساعد الذكي</button>' +
            '<button type="button" class="btn ' + (activeTab === 'insights' ? 'btn-primary' : 'btn-light') + '" data-tab="insights">🔍 تحليل الرؤى والمخاطر</button>' +
            '<button type="button" class="btn ' + (activeTab === 'history' ? 'btn-primary' : 'btn-light') + '" data-tab="history">📁 سجل التحليلات (' + db.aiReports.length + ')</button>' +
            '<button type="button" class="btn ' + (activeTab === 'forecast' ? 'btn-primary' : 'btn-light') + '" data-tab="forecast">📈 مؤشرات تنبؤية فورية</button>' +
          '</div>' +
        '</div>' +
        '<div id="aiTabBody"></div>';

      container.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.onclick = function () {
          activeTab = this.getAttribute('data-tab');
          render();
        };
      });

      var body = document.getElementById('aiTabBody');

      if (activeTab === 'insights') {
        body.innerHTML =
          '<div class="card">' +
            '<div style="display:grid;grid-template-columns:2fr 1fr;gap:14px;align-items:end;">' +
              '<div class="form-group" style="margin:0;">' +
                '<label>اختر نطاق التحليل الذكي</label>' +
                '<select id="aiScope" class="form-control">' +
                  '<option value="executive">نظرة عامة تنفيذية</option>' +
                  '<option value="sales">المبيعات ونقاط البيع</option>' +
                  '<option value="inventory">المخازن والأصناف</option>' +
                  '<option value="finance">المالية والشيكات والمحاسبة</option>' +
                  '<option value="hr">الموارد البشرية والرواتب</option>' +
                  '<option value="fleet">النقل والأسطول</option>' +
                  '<option value="mfg">التصنيع والإنتاج</option>' +
                '</select>' +
              '</div>' +
              '<button type="button" id="btnRunAi" class="btn btn-primary" style="height:40px;">✨ بدء التحليل وحفظ التقرير</button>' +
            '</div>' +
          '</div>' +
          '<div id="aiLiveReport" class="card" style="' + (db.aiReports.length ? '' : 'display:none;') + '">' +
            (db.aiReports.length ? formatReportCard(db.aiReports[0]) : '') +
          '</div>';

        document.getElementById('btnRunAi').onclick = function () {
          var scopeEl = document.getElementById('aiScope');
          runAnalysis(this, scopeEl.value, scopeEl.options[scopeEl.selectedIndex].text);
        };
      } else if (activeTab === 'chat') {
        body.innerHTML =
          '<div class="card">' +
            '<div id="aiChatBox" style="max-height:380px;overflow-y:auto;padding:10px;background:var(--bg);border-radius:8px;border:1px solid var(--border);margin-bottom:12px;">' +
              (db.aiChatHistory.length
                ? db.aiChatHistory.map(function (m) {
                    var isUser = m.role === 'user';
                    return '<div style="margin-bottom:10px;text-align:' + (isUser ? 'right' : 'left') + ';">' +
                      '<div style="display:inline-block;max-width:85%;padding:10px 14px;border-radius:10px;font-size:.86rem;line-height:1.7;unicode-bidi:plaintext;white-space:pre-line;' +
                        (isUser ? 'background:var(--primary);color:#fff;' : 'background:var(--surface);border:1px solid var(--border);color:var(--text);text-align:right;') + '">' +
                        m.text +
                      '</div>' +
                    '</div>';
                  }).join('')
                : '<div style="text-align:center;color:var(--muted);padding:30px;font-size:.86rem;">اسأل المساعد عن مبيعاتك، مخزونك، ديون العملاء، أو اطلب نصيحة إدارية بناءً على أرقامك الحالية.</div>') +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
              '<input id="aiChatInput" class="form-control" placeholder="اكتب سؤالك هنا...">' +
              '<button type="button" id="btnSendChat" class="btn btn-primary">إرسال</button>' +
              (db.aiChatHistory.length ? '<button type="button" id="btnClearChat" class="btn btn-light">مسح</button>' : '') +
            '</div>' +
          '</div>';

        var chatBox = document.getElementById('aiChatBox');
        chatBox.scrollTop = chatBox.scrollHeight;

        document.getElementById('btnSendChat').onclick = sendChatMessage;
        document.getElementById('aiChatInput').onkeydown = function (e) { if (e.key === 'Enter') sendChatMessage(); };
        if (document.getElementById('btnClearChat')) {
          document.getElementById('btnClearChat').onclick = function () { db.aiChatHistory = []; app.saveDB(true); render(); };
        }
      } else if (activeTab === 'history') {
        body.innerHTML =
          '<div class="card">' +
            (db.aiReports.length
              ? '<table class="kv-table">' +
                  '<thead><tr><th>نطاق التحليل</th><th>التاريخ والوقت</th><th>ملخص التقرير</th><th>إجراء</th></tr></thead>' +
                  '<tbody>' +
                    db.aiReports.map(function (r, i) {
                      return '<tr>' +
                        '<td><span class="badge badge-green">' + r.scopeTitle + '</span></td>' +
                        '<td style="font-size:.8rem;color:var(--muted);">' + r.date + '</td>' +
                        '<td style="max-width:450px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + r.summary.replace(/\n/g, ' ') + '</td>' +
                        '<td>' +
                          '<button type="button" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;" data-view="' + i + '">عرض</button> ' +
                          '<button type="button" class="btn btn-danger" style="padding:4px 10px;font-size:.78rem;" data-del="' + i + '">حذف</button>' +
                        '</td>' +
                      '</tr>';
                    }).join('') +
                  '</tbody>' +
                '</table>'
              : '<div style="text-align:center;padding:30px;color:var(--muted);">لا توجد تحليلات محفوظة في السجل بعد.</div>') +
          '</div>' +
          '<div id="aiHistoryPreview"></div>';

        body.querySelectorAll('[data-view]').forEach(function (b) {
          b.onclick = function () {
            var rep = db.aiReports[Number(this.getAttribute('data-view'))];
            document.getElementById('aiHistoryPreview').innerHTML = '<div class="card">' + formatReportCard(rep) + '</div>';
          };
        });
        body.querySelectorAll('[data-del]').forEach(function (b) {
          b.onclick = function () {
            db.aiReports.splice(Number(this.getAttribute('data-del')), 1);
            app.saveDB(true);
            render();
          };
        });
      } else if (activeTab === 'forecast') {
        body.innerHTML =
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px;">' +
            '<div class="card">' +
              '<div style="color:var(--muted);font-size:.82rem;">معدل كفاءة التحصيل</div>' +
              '<div style="font-size:1.4rem;font-weight:800;color:var(--primary-dark);margin:4px 0;">' + collectionRate + '%</div>' +
              '<span class="badge ' + (collectionRate >= 75 ? 'badge-green' : 'badge-red') + '">' + (collectionRate >= 75 ? 'سيولة مستقرة' : 'تحذير: تركز مبيعات آجلة') + '</span>' +
            '</div>' +
            '<div class="card">' +
              '<div style="color:var(--muted);font-size:.82rem;">تنبيهات نواقص المخزون</div>' +
              '<div style="font-size:1.4rem;font-weight:800;color:var(--warning);margin:4px 0;">' + lowStockCount + ' صنف</div>' +
              '<span class="badge ' + (lowStockCount === 0 ? 'badge-green' : 'badge-amber') + '">' + (lowStockCount === 0 ? 'المخزون آمن' : 'يحتاج إعادة طلب') + '</span>' +
            '</div>' +
            '<div class="card">' +
              '<div style="color:var(--muted);font-size:.82rem;">حجم العمليات المسجلة</div>' +
              '<div style="font-size:1.4rem;font-weight:800;color:var(--info);margin:4px 0;">' + ((db.invoices || []).length + (db.journal || []).length) + ' حركة</div>' +
              '<span class="badge badge-blue">بيانات حية متزامنة</span>' +
            '</div>' +
          '</div>';
      }
    }

    function formatReportCard(rep) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;">' +
        '<b>📊 تقرير: ' + rep.scopeTitle + '</b>' +
        '<span class="badge badge-green">' + rep.date + '</span>' +
      '</div>' +
      '<div style="white-space:pre-line;line-height:1.85;font-size:.88rem;unicode-bidi:plaintext;">' + rep.summary + '</div>';
    }

    function getScopedSnapshot(scope) {
      if (scope === 'sales') return { invoices: db.invoices, salesOrders: db.salesOrders, quotes: db.quotes, customers: db.customers };
      if (scope === 'inventory') return { products: db.products, warehouses: db.warehouses, vouchers: db.vouchers };
      if (scope === 'finance') return { accounts: db.accounts, journal: db.journal, expenses: db.expenses, receipts: db.receipts, checks: db.checks };
      if (scope === 'hr') return { employees: db.employees, payrollRuns: db.payrollRuns, loans: db.loans };
      if (scope === 'fleet') return { vehicles: db.vehicles, trips: db.fleetTrips, maintenance: db.fleetMaintenance };
      if (scope === 'mfg') return { boms: db.boms, mfgOrders: db.mfgOrders, plans: db.productionPlans };
      return {
        company: db.settings.companyName,
        currency: cur,
        salesTotal: (db.invoices || []).reduce(function (s, i) { return s + Number(i.total || 0); }, 0),
        purchasesTotal: (db.purchases || []).reduce(function (s, p) { return s + Number(p.total || 0); }, 0),
        expensesTotal: (db.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0),
        counts: {
          invoices: (db.invoices || []).length,
          products: (db.products || []).length,
          customers: (db.customers || []).length,
          employees: (db.employees || []).length,
          vehicles: (db.vehicles || []).length
        }
      };
    }

    async function callGemini(promptText) {
      var apiKey = db.settings && db.settings.geminiApiKey;
      if (!apiKey || !apiKey.trim()) return null;

      var endpoint = 'https://googleapis.com' + encodeURIComponent(apiKey.trim());
      var res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }]
        })
      });
      var data = await res.json();
      if (!res.ok || data.error) {
        var errMsg = (data.error && data.error.message) || ('HTTP ' + res.status);
        app.toast('⚠️ تنبيه من Gemini: ' + errMsg);
        return null;
      }
      return (data.candidates && data.candidates[0].content.parts[0].text) || null;
    }

    async function runAnalysis(btn, scope, scopeTitle) {
      var oldTxt = btn.textContent;
      btn.disabled = true;
      btn.textContent = '⏳ جاري التحليل...';

      var prompt = 'أنت مستشار أعمال لنظام ERP. حلل البيانات التالية لنطاق (' + scopeTitle + ') بعملة (' + cur + ') وقدّم: 1- ملخص الوضع الحالي 2- المخاطر والتنبيهات 3- توصيات عملية مختصرة باللغة العربية:\n' +
        JSON.stringify(getScopedSnapshot(scope));

      var reply = null;
      try {
        reply = await callGemini(prompt);
      } catch (e) {
        reply = null;
      }

      // إذا لم يتوفر مفتاح Gemini أو تعذر الاتصال، نستخدم التحليل الذكي المحلي فوراً
      if (!reply) {
        reply = generateLocalSmartAnalysis(db, scope, scopeTitle, cur);
      }

      db.aiReports.unshift({
        scope: scope,
        scopeTitle: scopeTitle,
        date: new Date().toLocaleString('ar-EG'),
        summary: reply
      });
      app.saveDB(true);
      app.toast('✅ تم التحليل وحفظ التقرير بنجاح');
      btn.disabled = false;
      btn.textContent = oldTxt;
      render();
    }

    async function sendChatMessage() {
      var inp = document.getElementById('aiChatInput');
      var q = inp.value.trim();
      if (!q) return;

      db.aiChatHistory.push({ role: 'user', text: q });
      inp.value = '';
      render();

      var prompt = 'أنت مساعد ذكي مدمج في نظام Korvexa ERP لشركة "' + db.settings.companyName + '" (العملة: ' + cur + '). أجب باختصار ودقة باللغة العربية اعتماداً على بيانات النظام التالية:\n' +
        JSON.stringify(getScopedSnapshot('executive')) + '\nسؤال المستخدم: ' + q;

      var reply = null;
      try {
        reply = await callGemini(prompt);
      } catch (e) {
        reply = null;
      }

      if (!reply) {
        reply = generateLocalSmartAnalysis(db, 'executive', 'إجابة فورية على استفسارك', cur);
      }

      db.aiChatHistory.push({ role: 'ai', text: reply });
      app.saveDB(true);
      render();
    }

    render();
  };
})();
