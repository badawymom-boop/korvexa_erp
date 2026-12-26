/* korvexa-export-audit.js v6.0 — التصدير الحقيقي المباشر (تنزيل ملف PDF حقيقي بدون فتح نافذة الطباعة + Excel + CSV + الطباعة المعزولة) */
(function () {
  'use strict';

  function ensureHtml2PdfLib(callback) {
    if (window.html2pdf) { callback(); return; }
    var sc = document.createElement('script');
    sc.src = 'https://cloudflare.com';
    sc.onload = callback;
    sc.onerror = function () {
      alert('تعذر تحميل مكتبة PDF المباشر، سيتم فتح الحفظ كـ PDF من المتصفح.');
      window.KorvexaExportHub.printNow(false);
    };
    document.head.appendChild(sc);
  }

  function buildIsolatedPrintDocument(title, innerHtml) {
    var app = window.Korvexa || {};
    var s = (app.db && app.db.settings) || {};
    var comp = s.companyName || 'Korvexa Cloud ERP';
    var addr = s.address || '';
    var taxId = s.taxId ? ('الرقم الضريبي: ' + s.taxId) : '';
    var paper = (s.printCfg && s.printCfg.paper) || 'A4';
    var isThermal = (paper === '80mm');

    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + title + '</title>' +
      '<style>' +
        '*{box-sizing:border-box;}' +
        'body{font-family:"Cairo",Tahoma,Arial,sans-serif;direction:rtl;margin:0;padding:' + (isThermal ? '6px' : '24px') + ';color:#0F172A;background:#FFFFFF;' + (isThermal ? 'max-width:300px;margin:auto;font-size:12px;' : 'font-size:13px;') + '}' +
        '.print-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #1D4ED8;padding-bottom:14px;margin-bottom:20px;}' +
        '.comp-name{font-size:20px;font-weight:900;color:#0B1120;margin:0;}' +
        '.doc-title{font-size:16px;font-weight:900;color:#1D4ED8;}' +
        'table{width:100%;border-collapse:collapse;margin-top:12px;font-size:' + (isThermal ? '11px' : '13px') + ';}' +
        'th,td{border:1px solid #CBD5E1;padding:8px 10px;text-align:right;}' +
        'th{background:#F1F5F9;font-weight:800;color:#0F172A;}' +
        '.card{border:1px solid #E2E8F0;border-radius:10px;padding:14px;margin-bottom:14px;box-shadow:none!important;}' +
        '.badge{padding:2px 8px;border-radius:6px;font-size:11px;font-weight:800;border:1px solid #CBD5E1;}' +
        '.no-print,button,select,input,.kv-doc8-menu,.tr-act-menu,.cust-act-menu{display:none!important;}' +
        '.print-ftr{margin-top:28px;padding-top:10px;border-top:1px dashed #CBD5E1;display:flex;justify-content:space-between;font-size:11px;color:#64748B;}' +
        '@media print{@page{size:' + (isThermal ? '80mm auto' : 'A4') + ';margin:' + (isThermal ? '4mm' : '12mm') + ';}}' +
      '</style></head><body>' +
      '<div class="print-hdr">' +
        '<div><h1 class="comp-name">' + comp + '</h1><div style="font-size:12px;color:#475569;margin-top:3px;">' + addr + ' ' + taxId + '</div></div>' +
        '<div style="text-align:left;"><div class="doc-title">' + title + '</div><div style="font-size:11px;color:#64748B;margin-top:3px;">تاريخ الإصدار: ' + new Date().toLocaleDateString('ar-EG') + '</div></div>' +
      '</div>' +
      '<div class="print-body">' + innerHtml + '</div>' +
      '<div class="print-ftr"><span>صادر عن نظام Korvexa Cloud ERP</span><span>توقيع واعتماد الإدارة: __________________</span></div>' +
      '</body></html>';
  }

  function printIsolatedHTML(title, bodyHtml) {
    var fullHtml = buildIsolatedPrintDocument(title, bodyHtml);
    var oldFrame = document.getElementById('kvIsolatedPrintFrame');
    if (oldFrame) oldFrame.remove();

    var iframe = document.createElement('iframe');
    iframe.id = 'kvIsolatedPrintFrame';
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(iframe);

    var doc = iframe.contentWindow.document;
    doc.open();
    doc.write(fullHtml);
    doc.close();

    setTimeout(function () {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 350);
  }

  window.KorvexaPrint = window.KorvexaPrint || {};
  window.KorvexaPrint.printHTML = function (title, html) {
    printIsolatedHTML(title, html);
  };

  window.KorvexaExportHub = {
    getTargetElement: function () {
      var openModalBody = document.querySelector('#jfDetailModal[style*="flex"] #jfModalBody');
      if (openModalBody) return openModalBody;

      return document.getElementById('repFullExportWrap') ||
        document.getElementById('finStmtWrap') ||
        document.getElementById('patCardPrintArea') ||
        document.getElementById('eduRepArea') ||
        document.getElementById('medRepArea') ||
        document.getElementById('ccTableWrap') ||
        document.getElementById('trListWrap') ||
        (document.querySelector('#mainContent .card table') && document.querySelector('#mainContent .card table').closest('.card')) ||
        document.getElementById('mainContent');
    },

    getCleanHTML: function (stripCharts) {
      var el = this.getTargetElement();
      if (!el) return '<p>لا توجد بيانات قابلة للتصدير.</p>';
      var clone = el.cloneNode(true);
      clone.querySelectorAll('button, select, input, .no-print, .kv-doc8-menu, .tr-act-menu, .cust-act-menu, .kv-unified-export-bar').forEach(function (n) {
        n.remove();
      });
      if (stripCharts) {
        var chartsBox = clone.querySelector('#repChartsArea');
        if (chartsBox) chartsBox.remove();
        clone.querySelectorAll('svg, canvas').forEach(function (c) {
          c.remove();
        });
      }
      return clone.innerHTML;
    },

    getPageTitle: function () {
      var modalTitle = document.querySelector('#jfDetailModal[style*="flex"] #jfModalTitle');
      if (modalTitle) return modalTitle.textContent.trim();
      var h = document.querySelector('#mainContent .page-title');
      return h ? h.textContent.trim() : 'تقرير Korvexa Cloud ERP';
    },

    // تنزيل ملف PDF حقيقي مباشرة على الجهاز دون فتح الطباعة
    downloadPDF: function (stripCharts, e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var self = this;
      var title = self.getPageTitle();
      var cleanBody = self.getCleanHTML(stripCharts);
      var app = window.Korvexa || {};
      var s = (app.db && app.db.settings) || {};
      var comp = s.companyName || 'Korvexa Cloud ERP';

      if (app.toast) app.toast('⏳ جاري تجهيز وتنزيل ملف PDF...');

      ensureHtml2PdfLib(function () {
        var wrapper = document.createElement('div');
        wrapper.style.cssText = 'direction:rtl;font-family:"Cairo",Tahoma,Arial,sans-serif;padding:24px;background:#fff;color:#0F172A;width:780px;';
        wrapper.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1D4ED8;padding-bottom:12px;margin-bottom:18px;">' +
            '<div><h2 style="margin:0;color:#0B1120;">' + comp + '</h2><div style="font-size:12px;color:#64748B;">' + (s.address || '') + '</div></div>' +
            '<div style="text-align:left;"><b style="color:#1D4ED8;font-size:15px;">' + title + '</b><div style="font-size:11px;color:#64748B;">' + new Date().toLocaleDateString('ar-EG') + '</div></div>' +
          '</div>' +
          cleanBody;

        var safeName = title.replace(/[^\w\u0600-\u06FF]+/g, '_') + '_' + new Date().toISOString().slice(0, 10) + '.pdf';
        var opt = {
          margin: 10,
          filename: safeName,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        window.html2pdf().set(opt).from(wrapper).save().then(function () {
          if (app.toast) app.toast('✅ تم تنزيل ملف PDF بنجاح: ' + safeName);
        });
      });
    },

    preview: function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var title = this.getPageTitle();
      var bodyHtml = this.getCleanHTML(false);
      var app = window.Korvexa || {};
      var s = (app.db && app.db.settings) || {};
      var comp = s.companyName || 'Korvexa Cloud ERP';

      var modal = document.getElementById('kvUniversalPreviewModal');
      if (modal) modal.remove();

      modal = document.createElement('div');
      modal.id = 'kvUniversalPreviewModal';
      modal.style.cssText = 'position:fixed;inset:0;background:rgba(11,17,32,0.88);z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;';
      modal.innerHTML =
        '<div style="background:#fff;max-width:960px;width:100%;max-height:92vh;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 25px 50px rgba(0,0,0,0.45);">' +
          '<div style="background:#0B1120;color:#fff;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;">' +
            '<span style="font-weight:800;">👁️ معاينة المستند — ' + title + '</span>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" id="kvPrevDoPdf" class="btn btn-info" style="padding:6px 14px;">📄 تنزيل PDF</button>' +
              '<button type="button" id="kvPrevDoPrint" class="btn btn-primary" style="padding:6px 16px;">🖨️ طباعة الآن</button>' +
              '<button type="button" id="kvPrevClose" class="btn btn-light" style="padding:6px 12px;">✖ إغلاق</button>' +
            '</div>' +
          '</div>' +
          '<div style="padding:28px;overflow-y:auto;background:#F1F5F9;">' +
            '<div style="background:#fff;padding:28px;border-radius:10px;border:1px solid #CBD5E1;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #1D4ED8;padding-bottom:12px;margin-bottom:18px;">' +
                '<div><h2 style="margin:0;color:#0B1120;">' + comp + '</h2><div style="font-size:.82rem;color:#64748B;">' + (s.address || '') + '</div></div>' +
                '<div style="text-align:left;"><b style="color:#1D4ED8;font-size:1.05rem;">' + title + '</b><div style="font-size:.78rem;color:#64748B;">' + new Date().toLocaleDateString('ar-EG') + '</div></div>' +
              '</div>' +
              bodyHtml +
            '</div>' +
          '</div>' +
        '</div>';

      document.body.appendChild(modal);
      document.getElementById('kvPrevClose').onclick = function () { modal.remove(); };
      document.getElementById('kvPrevDoPdf').onclick = function (ev) { modal.remove(); window.KorvexaExportHub.downloadPDF(false, ev); };
      document.getElementById('kvPrevDoPrint').onclick = function () { modal.remove(); printIsolatedHTML(title, bodyHtml); };
    },

    printNow: function (stripCharts, e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var title = this.getPageTitle();
      var html = this.getCleanHTML(stripCharts);
      printIsolatedHTML(title, html);
    },

    exportExcel: function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var el = this.getTargetElement();
      var tbl = el ? el.querySelector('table') : null;
      if (!tbl) {
        alert('لا يوجد جدول بيانات لتصديره إلى Excel في هذه الشاشة.');
        return;
      }
      var title = this.getPageTitle().replace(/[^\w\u0600-\u06FF]+/g, '_');
      var html = '<html dir="rtl"><head><meta charset="UTF-8"></head><body>' + tbl.outerHTML + '</body></html>';
      var blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = title + '_' + new Date().toISOString().slice(0, 10) + '.xls';
      a.click();
    },

    exportCSV: function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var el = this.getTargetElement();
      var tbl = el ? el.querySelector('table') : null;
      if (!tbl) {
        alert('لا يوجد جدول بيانات لتصديره إلى CSV في هذه الشاشة.');
        return;
      }
      var rows = [];
      tbl.querySelectorAll('tr').forEach(function (tr) {
        var cols = [];
        tr.querySelectorAll('th,td').forEach(function (td) {
          cols.push('"' + td.textContent.trim().replace(/"/g, '""') + '"');
        });
        if (cols.length) rows.push(cols.join(','));
      });
      var title = this.getPageTitle().replace(/[^\w\u0600-\u06FF]+/g, '_');
      var blob = new Blob(['\ufeff', rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = title + '_' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
    }
  };

  function injectUnifiedExportToolbar() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) return;
    var header = mainEl.querySelector('.page-header');
    if (!header || header.querySelector('.kv-unified-export-bar')) return;

    var isReportIndexPage = !!document.getElementById('dafRepCardsGrid');
    var hasExportableData = !!(
      document.getElementById('repFullExportWrap') ||
      document.getElementById('finStmtWrap') ||
      document.getElementById('patCardPrintArea') ||
      document.getElementById('eduRepArea') ||
      document.getElementById('medRepArea') ||
      mainEl.querySelector('table.kv-table')
    );

    if (isReportIndexPage || !hasExportableData) return;

    header.querySelectorAll('button').forEach(function (btn) {
      var txt = btn.textContent || '';
      if (txt.indexOf('طباعة') !== -1 || txt.indexOf('تصدير') !== -1 || txt.indexOf('CSV') !== -1 || txt.indexOf('Excel') !== -1) {
        if (btn.id !== 'btnInvSaveAndPrint' && btn.id !== 'btnInvPreview') {
          btn.style.display = 'none';
        }
      }
    });

    var bar = document.createElement('div');
    bar.className = 'kv-unified-export-bar';
    bar.style.cssText = 'display:inline-flex;align-items:center;gap:8px;position:relative;';
    bar.innerHTML =
      '<button type="button" class="btn btn-light" onclick="KorvexaExportHub.preview(event)">👁️ معاينة</button>' +
      '<button type="button" class="btn btn-primary" onclick="KorvexaExportHub.printNow(false, event)">🖨️ طباعة</button>' +
      '<div style="position:relative;display:inline-block;">' +
        '<button type="button" class="btn btn-info kv-exp-toggle">📥 تصدير ▾</button>' +
        '<div class="kv-exp-menu" style="display:none;position:absolute;left:0;top:110%;min-width:240px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 14px 30px rgba(15,23,42,0.2);z-index:9999;overflow:hidden;">' +
          '<div class="kv-exp-item" onclick="KorvexaExportHub.downloadPDF(false, event)" style="padding:10px 14px;font-size:.83rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">📄 تنزيل PDF (شامل الرسوم البيانية)</div>' +
          '<div class="kv-exp-item" onclick="KorvexaExportHub.downloadPDF(true, event)" style="padding:10px 14px;font-size:.83rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">📑 تنزيل PDF (بدون رسوم بيانية)</div>' +
          '<div class="kv-exp-item" onclick="KorvexaExportHub.exportExcel(event)" style="padding:10px 14px;font-size:.83rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;color:#059669;">📊 تصدير Excel (.xls)</div>' +
          '<div class="kv-exp-item" onclick="KorvexaExportHub.exportCSV(event)" style="padding:10px 14px;font-size:.83rem;font-weight:700;cursor:pointer;color:#0284c7;">📋 تصدير CSV (.csv)</div>' +
        '</div>' +
      '</div>';

    var instantPrintBtn = header.querySelector('#repInstantPrintBtn');
    var btnContainer = (instantPrintBtn && instantPrintBtn.parentElement) ? instantPrintBtn.parentElement : header;
    btnContainer.appendChild(bar);

    var toggle = bar.querySelector('.kv-exp-toggle');
    var menu = bar.querySelector('.kv-exp-menu');
    toggle.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      menu.style.display = (menu.style.display === 'none') ? 'block' : 'none';
    };
    document.addEventListener('click', function () {
      if (menu) menu.style.display = 'none';
    });
    bar.querySelectorAll('.kv-exp-item').forEach(function (it) {
      it.onmouseover = function () { it.style.background = '#f8fafc'; };
      it.onmouseout = function () { it.style.background = '#fff'; };
    });
  }

  function initExportAndAudit() {
    var app = window.Korvexa;
    if (!app || app._exportAuditV6Done) return;
    app._exportAuditV6Done = true;

    var origNav = app.navigate.bind(app);
    app.navigate = function (route) {
      origNav(route);
      setTimeout(injectUnifiedExportToolbar, 80);
    };

    var mainEl = document.getElementById('mainContent');
    if (mainEl) {
      var obs = new MutationObserver(function () {
        injectUnifiedExportToolbar();
      });
      obs.observe(mainEl, { childList: true, subtree: true });
    }

    setTimeout(injectUnifiedExportToolbar, 350);
  }

  initExportAndAudit();
})();
