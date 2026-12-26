/* korvexa-taxes-numbering-pro.js v1.0 — منظومة إعدادات الضرائب المتعددة + إعدادات الترقيم المتسلسل التلقائي لكل مستندات النظام */
(function () {
  'use strict';

  var NUMBERING_DOC_TYPES = [
    { key: 'invoice', label: 'فاتورة مبيعات', defaultPrefix: 'INV-', digits: 5 },
    { key: 'sales_return', label: 'فاتورة مرتجعة', defaultPrefix: 'SR-', digits: 5 },
    { key: 'credit_note', label: 'إشعار دائن', defaultPrefix: 'CN-', digits: 5 },
    { key: 'quote', label: 'عرض سعر', defaultPrefix: 'QT-', digits: 5 },
    { key: 'purchase', label: 'فاتورة شراء', defaultPrefix: 'PUR-', digits: 5 },
    { key: 'purchase_return', label: 'مرتجع مشتريات', defaultPrefix: 'PR-', digits: 5 },
    { key: 'customer', label: 'العميل', defaultPrefix: 'C-', digits: 4 },
    { key: 'supplier', label: 'المورد', defaultPrefix: 'S-', digits: 4 },
    { key: 'auto_journal', label: 'قيد تلقائي', defaultPrefix: 'AJR-', digits: 6 },
    { key: 'manual_journal', label: 'قيد يدوي', defaultPrefix: 'JR-', digits: 6 },
    { key: 'expense', label: 'مصروف / سند صرف', defaultPrefix: 'EXP-', digits: 5 },
    { key: 'receipt', label: 'سند قبض', defaultPrefix: 'RCV-', digits: 5 },
    { key: 'stock_in', label: 'إذن إضافة مخزن', defaultPrefix: 'SIN-', digits: 5 },
    { key: 'stock_out', label: 'إذن صرف مخزن', defaultPrefix: 'SOUT-', digits: 5 },
    { key: 'stock_transfer', label: 'إذن تحويل مخزني', defaultPrefix: 'STR-', digits: 5 },
    { key: 'stocktaking', label: 'ورق الجرد', defaultPrefix: 'STK-', digits: 5 },
    { key: 'product', label: 'المنتجات', defaultPrefix: 'PRD-', digits: 5 },
    { key: 'asset', label: 'الأصول الثابتة', defaultPrefix: 'AST-', digits: 6 },
    { key: 'bom', label: 'قوائم مواد الإنتاج (BOM)', defaultPrefix: 'BOM-', digits: 4 },
    { key: 'mfg_order', label: 'أوامر التصنيع', defaultPrefix: 'MFG-', digits: 5 },
    { key: 'employee', label: 'الموظفين', defaultPrefix: 'EMP-', digits: 4 }
  ];

  function ensureTaxesAndNumberingData(d) {
    d.settings = d.settings || {};
    if (!Array.isArray(d.taxRatesList) || !d.taxRatesList.length) {
      d.taxRatesList = [
        { id: 'tax_vat14', name: 'VAT (ضريبة القيمة المضافة)', rate: 14, inclusive: false, active: true },
        { id: 'tax_wht1', name: 'ضريبة خصم وتحصيل (1%)', rate: 1, inclusive: false, active: true },
        { id: 'tax_zero', name: 'معفى من الضريبة (0%)', rate: 0, inclusive: false, active: true }
      ];
    }
    if (!d.numberingRules) {
      d.numberingRules = {};
      NUMBERING_DOC_TYPES.forEach(function (doc) {
        d.numberingRules[doc.key] = {
          format: 'numeric',
          digits: doc.digits,
          unique: true,
          usePrefix: true,
          prefix: doc.defaultPrefix,
          nextSeq: 1
        };
      });
    }
  }

  // 1. شاشة إعدادات الضرائب المتعددة (مطابقة للصورة الأولى)
  function renderTaxesSettingsScreen(container, appRef) {
    var d = appRef.db;
    ensureTaxesAndNumberingData(d);

    function drawTaxesTable() {
      container.innerHTML =
        '<div class="page-header">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<button type="button" id="btnSaveTaxesList" class="btn btn-primary" style="padding:8px 24px;">💾 حفظ</button>' +
            '<button type="button" id="btnAddNewTaxRow" class="btn btn-info">+ إضافة ضريبة</button>' +
          '</div>' +
          '<div><h2 class="page-title" style="margin:0;">🧾 إعدادات الضرائب</h2><div style="font-size:.8rem;color:#64748b;">تعريف معدلات الضرائب (متضمنة أو غير متضمنة) المطبقة على المبيعات والمشتريات</div></div>' +
        '</div>' +

        '<div class="card" style="padding:0;overflow:hidden;">' +
          '<table class="kv-table" style="margin:0;">' +
            '<thead>' +
              '<tr>' +
                '<th style="width:35%;">اسم الضريبة</th>' +
                '<th style="width:22%;">قيمة الضريبة (%)</th>' +
                '<th style="width:28%;">متضمنة في السعر؟</th>' +
                '<th style="width:15%;text-align:center;">حذف</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody id="taxRowsBody">' +
              d.taxRatesList.map(function (tx, idx) {
                return '<tr>' +
                  '<td><input class="form-control tx-name-inp" data-idx="' + idx + '" value="' + tx.name + '"></td>' +
                  '<td><div style="display:flex;align-items:center;gap:6px;"><input type="number" step="0.01" class="form-control tx-rate-inp" data-idx="' + idx + '" value="' + tx.rate + '" style="font-weight:800;"><b>%</b></div></td>' +
                  '<td>' +
                    '<select class="form-control tx-inc-sel" data-idx="' + idx + '">' +
                      '<option value="0" ' + (!tx.inclusive ? 'selected' : '') + '>غير متضمن (تُضاف فوق السعر)</option>' +
                      '<option value="1" ' + (tx.inclusive ? 'selected' : '') + '>متضمنة داخل السعر</option>' +
                    '</select>' +
                  '</td>' +
                  '<td style="text-align:center;">' +
                    (idx > 0 ? '<button type="button" class="btn btn-light tx-del-btn" data-idx="' + idx + '" style="color:#DC2626;padding:5px 10px;">⛔ حذف</button>' : '<span class="badge badge-green">أساسية</span>') +
                  '</td>' +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
          '<div style="padding:12px 18px;background:#F8FAFC;border-top:1px solid #E2E8F0;">' +
            '<button type="button" id="btnAddNewTaxRowBottom" class="btn btn-light" style="color:#1D4ED8;font-weight:800;">➕ إضافة ضريبة جديدة</button>' +
          '</div>' +
        '</div>';

      function addRow() {
        d.taxRatesList.push({ id: 'tax_' + Date.now().toString(36), name: 'ضريبة جديدة', rate: 5, inclusive: false, active: true });
        drawTaxesTable();
      }

      document.getElementById('btnAddNewTaxRow').onclick = addRow;
      document.getElementById('btnAddNewTaxRowBottom').onclick = addRow;

      container.querySelectorAll('.tx-name-inp').forEach(function (inp) {
        inp.oninput = function () { d.taxRatesList[Number(inp.getAttribute('data-idx'))].name = inp.value; };
      });
      container.querySelectorAll('.tx-rate-inp').forEach(function (inp) {
        inp.oninput = function () { d.taxRatesList[Number(inp.getAttribute('data-idx'))].rate = Number(inp.value || 0); };
      });
      container.querySelectorAll('.tx-inc-sel').forEach(function (sel) {
        sel.onchange = function () { d.taxRatesList[Number(sel.getAttribute('data-idx'))].inclusive = (sel.value === '1'); };
      });
      container.querySelectorAll('.tx-del-btn').forEach(function (btn) {
        btn.onclick = function () {
          d.taxRatesList.splice(Number(btn.getAttribute('data-idx')), 1);
          drawTaxesTable();
        };
      });

      document.getElementById('btnSaveTaxesList').onclick = function () {
        if (d.taxRatesList[0]) {
          d.settings.defaultTaxRate = Number(d.taxRatesList[0].rate || 0);
        }
        appRef.saveDB();
        appRef.toast('✅ تم حفظ إعدادات الضرائب بنجاح');
      };
    }

    drawTaxesTable();
  }

  // 2. شاشة إعدادات الترقيم المتسلسل التلقائي لكل مستندات النظام (مطابقة للصور من 2 إلى 6)
  function renderNumberingSettingsScreen(container, appRef) {
    var d = appRef.db;
    ensureTaxesAndNumberingData(d);
    var activeDocKey = 'invoice';

    function formatPreviewSample(rule) {
      var numStr = String(rule.nextSeq || 1).padStart(Math.max(1, Number(rule.digits || 5)), '0');
      return (rule.usePrefix && rule.prefix ? rule.prefix : '') + numStr;
    }

    function drawNumberingUI() {
      var docMeta = NUMBERING_DOC_TYPES.find(function (x) { return x.key === activeDocKey; }) || NUMBERING_DOC_TYPES[0];
      var rule = d.numberingRules[activeDocKey];

      var sideListHtml = NUMBERING_DOC_TYPES.map(function (doc) {
        var isSel = (doc.key === activeDocKey);
        var r = d.numberingRules[doc.key];
        return '<div class="num-doc-tab" data-key="' + doc.key + '" style="padding:9px 12px;border-radius:9px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:.82rem;font-weight:' + (isSel ? '800' : '700') + ';background:' + (isSel ? '#EFF6FF' : 'transparent') + ';color:' + (isSel ? '#1D4ED8' : '#334155') + ';border:1px solid ' + (isSel ? '#BFDBFE' : 'transparent') + ';">' +
          '<span>' + doc.label + '</span>' +
          '<code style="font-size:.72rem;color:#64748b;">' + formatPreviewSample(r) + '</code>' +
        '</div>';
      }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<button type="button" id="btnSaveNumberingRules" class="btn btn-primary" style="padding:8px 24px;">💾 حفظ</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'dashboard\')">✖ تجاهل</button>' +
          '</div>' +
          '<div><h2 class="page-title" style="margin:0;">🔢 إعدادات الترقيم المتسلسل التلقائي</h2><div style="font-size:.8rem;color:#64748b;">تخصيص البادئة وعدد الخانات والتسلسل التلقائي لكل مستند في البرنامج</div></div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:290px 1fr;gap:18px;align-items:start;">' +
          /* قائمة مستندات النظام */
          '<div class="card" style="margin:0;padding:12px;max-height:72vh;overflow-y:auto;">' +
            '<div style="font-weight:900;font-size:.86rem;color:#0F172A;padding:4px 8px 10px;border-bottom:1px solid #E2E8F0;margin-bottom:8px;">⊞ مستندات النظام (' + NUMBERING_DOC_TYPES.length + ')</div>' +
            sideListHtml +
          '</div>' +

          /* لوحة ضبط قواعد الترقيم للمستند المختار */
          '<div class="card" style="margin:0;padding:24px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E2E8F0;padding-bottom:12px;margin-bottom:18px;">' +
              '<h3 style="margin:0;font-size:1.1rem;color:#0F172A;">⚙️ إعدادات الترقيم: <span style="color:#1D4ED8;">' + docMeta.label + '</span></h3>' +
              '<div style="background:#EFF6FF;border:1px solid #BFDBFE;padding:6px 14px;border-radius:10px;font-size:.84rem;">معاينة الرقم القادم: <b id="numLivePreviewBadge" style="color:#1D4ED8;font-size:1rem;">' + formatPreviewSample(rule) + '</b></div>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">' +
              '<div>' +
                '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:6px;">تنسيق الترقيم</label>' +
                '<select id="numFormatSel" class="form-control">' +
                  '<option value="numeric" ' + (rule.format === 'numeric' ? 'selected' : '') + '>الأرقام الرقمية (0, 1, 2...)</option>' +
                  '<option value="alpha" ' + (rule.format === 'alpha' ? 'selected' : '') + '>أحرف وأرقام متسلسلة</option>' +
                '</select>' +
              '</div>' +
              '<div>' +
                '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:6px;">عدد الأرقام (الخانات)</label>' +
                '<input id="numDigitsInp" type="number" min="1" max="12" class="form-control" value="' + rule.digits + '">' +
                '<div style="font-size:.72rem;color:#64748b;margin-top:4px;">إذا كان الرقم أقل من هذا العدد، يضاف أصفار من اليسار (مثال: 00001).</div>' +
              '</div>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-bottom:16px;padding:14px;background:#F8FAFC;border-radius:12px;border:1px solid #E2E8F0;">' +
              '<div>' +
                '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:6px;">غير مكرر (منع التكرار)</label>' +
                '<label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:800;color:#059669;">' +
                  '<input type="checkbox" id="numUniqueChk" ' + (rule.unique ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#10B981;"> مفعّل' +
                '</label>' +
              '</div>' +
              '<div>' +
                '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:6px;">تفعيل البادئة (Prefix)</label>' +
                '<label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:800;color:#1D4ED8;">' +
                  '<input type="checkbox" id="numUsePrefixChk" ' + (rule.usePrefix ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#1D4ED8;"> مفعّل' +
                '</label>' +
              '</div>' +
              '<div>' +
                '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:6px;">نص البادئة (مثال: INV-)</label>' +
                '<input id="numPrefixInp" class="form-control" value="' + (rule.prefix || '') + '" placeholder="INV-">' +
              '</div>' +
            '</div>' +

            '<div>' +
              '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:6px;">الرقم التسلسلي التالي (Next Sequence)</label>' +
              '<input id="numNextSeqInp" type="number" min="1" class="form-control" value="' + (rule.nextSeq || 1) + '" style="max-width:200px;font-weight:900;">' +
            '</div>' +
          '</div>' +
        '</div>';

      function refreshPreview() {
        rule.format = document.getElementById('numFormatSel').value;
        rule.digits = Math.max(1, Number(document.getElementById('numDigitsInp').value || 5));
        rule.unique = document.getElementById('numUniqueChk').checked;
        rule.usePrefix = document.getElementById('numUsePrefixChk').checked;
        rule.prefix = document.getElementById('numPrefixInp').value;
        rule.nextSeq = Math.max(1, Number(document.getElementById('numNextSeqInp').value || 1));
        document.getElementById('numLivePreviewBadge').textContent = formatPreviewSample(rule);
      }

      ['numFormatSel', 'numDigitsInp', 'numUniqueChk', 'numUsePrefixChk', 'numPrefixInp', 'numNextSeqInp'].forEach(function (id) {
        var el = document.getElementById(id);
        el.oninput = refreshPreview;
        el.onchange = refreshPreview;
      });

      container.querySelectorAll('.num-doc-tab').forEach(function (tab) {
        tab.onclick = function () {
          activeDocKey = tab.getAttribute('data-key');
          drawNumberingUI();
        };
      });

      document.getElementById('btnSaveNumberingRules').onclick = function () {
        if (d.numberingRules.invoice) {
          d.settings.invPrefix = d.numberingRules.invoice.usePrefix ? d.numberingRules.invoice.prefix : '';
        }
        if (d.numberingRules.manual_journal) {
          d.settings.jrPrefix = d.numberingRules.manual_journal.usePrefix ? d.numberingRules.manual_journal.prefix : '';
          d.settings.jrNext = d.numberingRules.manual_journal.nextSeq;
        }
        appRef.saveDB();
        appRef.toast('✅ تم حفظ قواعد الترقيم التسلسلي لجميع المستندات');
        drawNumberingUI();
      };
    }

    drawNumberingUI();
  }

  function initTaxesAndNumberingSuite() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initTaxesAndNumberingSuite, 200); return; }

    app.modules.taxes_settings = renderTaxesSettingsScreen;
    app.modules.numbering_settings = renderNumberingSettingsScreen;

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var setGrp = app.navTree.find(function (n) { return n.id === 'grp_set' || (n.title || '').indexOf('الإعدادات') !== -1; });
        if (setGrp && Array.isArray(setGrp.children)) {
          if (!setGrp.children.some(function (c) { return c.id === 'numbering_settings'; })) {
            setGrp.children.push({ id: 'numbering_settings', title: 'إعدادات الترقيم المتسلسل' });
          }
          if (!setGrp.children.some(function (c) { return c.id === 'taxes_settings'; })) {
            setGrp.children.push({ id: 'taxes_settings', title: 'إعدادات الضرائب' });
          }
        }
      }
      origBuildSb();
    };

    if (app.db) {
      ensureTaxesAndNumberingData(app.db);
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (curR === 'taxes_settings' || curR === 'numbering_settings') {
        app.navigate(curR);
      }
    }
  }

  initTaxesAndNumberingSuite();
})();
