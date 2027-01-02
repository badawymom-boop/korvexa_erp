/* ============================================================================
   Korvexa Cloud ERP v38.0 — Ultra-Fast Performance Engine (Zero Lag),
   Clean Titles, Topbar AI Button, Full-Chart PDF Export & Excel/CSV Importer
   ============================================================================ */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  const UI = (KX.UI = KX.UI || {});
  const PAGES = (KX.pages = KX.pages || {});

  // تحميل مكتبات التصدير والاستيراد عند الحاجة فقط (Lazy Load) لتسريع فتح البرنامج
  function ensureLib(url, globalCheck) {
    if (window[globalCheck]) return Promise.resolve();
    return new Promise(function (resolve) {
      let s = document.querySelector('script[src="' + url + '"]');
      if (!s) {
        s = document.createElement('script');
        s.src = url;
        s.async = true;
        document.head.appendChild(s);
      }
      s.addEventListener('load', resolve);
      setTimeout(resolve, 1500);
    });
  }

  /* ==========================================================================
     1. تنسيقات CSS خفيفة لتنظيف العناوين وتصغير الرسوم البيانية بدون جافاسكريبت ثقيل
     ========================================================================== */
  (function injectFastCss() {
    if (document.getElementById('kxCompactUiCss')) return;
    const st = document.createElement('style');
    st.id = 'kxCompactUiCss';
    st.textContent =
      '.topbar #topSub, .topbar .company-sub, .topbar #topSupportBadges, .topbar .kx-support-pill, .topbar .tb-support-badges { display: none !important; }' +
      '.page-header p, .ph-sub, .page-sub, .card-sub { display: none !important; }' +
      '#biChartArea { max-height: 235px; overflow: hidden; }' +
      '#biChartArea svg, .chart-box svg { max-height: 205px !important; height: 205px !important; width: 100% !important; }' +
      '#biChartArea.kx-chart-hidden { display: none !important; }' +
      '.kx-pdf-rendering #biChartArea, .kx-pdf-rendering svg { max-height: none !important; height: 220px !important; overflow: visible !important; }' +
      '.kx-chart-toggle-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 9px; border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b; font-size: .8rem; font-weight: 800; cursor: pointer; }' +
      '.kx-chart-toggle-btn:hover { background: var(--primary-50); border-color: #93c5fd; color: var(--primary-600); }' +
      '.kx-chart-toggle-btn.is-hidden { background: #f1f5f9; color: #64748b; }';
    document.head.appendChild(st);
  })();

  function mountTopbarAiButton() {
    const actions = document.querySelector('.topbar .tb-actions');
    if (!actions || document.getElementById('btnTopAiCopilot')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnTopAiCopilot';
    btn.className = 'kx-lang-pill';
    btn.style.cssText = 'background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;border:none;font-weight:800;display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:9px;cursor:pointer;';
    btn.innerHTML = '🤖 <span>المساعد الذكي</span>';
    btn.onclick = function () { if (KX.App) KX.App.navigate('ai_copilot'); };
    actions.prepend(btn);
  }

  function cleanModuleTitles(scope) {
    const root = scope || document;
    root.querySelectorAll('#repHubDomainFilter option, .page-header h1, .card-title').forEach(function (el) {
      if (el.dataset.cleaned === '1') return;
      el.dataset.cleaned = '1';
      if (el.children.length === 0) {
        el.textContent = el.textContent
          .replace(/\s*\(\d+\)\s*/g, '')
          .replace(/\s*\((?:BI|POS|BOQ|Korvexa AI Copilot)\)\s*/gi, '')
          .trim();
      }
    });
  }

  /* ==========================================================================
     2. الطباعة المباشرة وتنزيل PDF الحقيقي
     ========================================================================== */
  function buildPrintableHtml(title, bodyHtml, settings) {
    const s = settings || {};
    const company = s.companyName || (document.getElementById('topCompany') && document.getElementById('topCompany').textContent) || 'Korvexa Cloud ERP';
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">' +
      '<title>' + KX.esc(title) + '</title>' +
      '<style>' +
        'body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl;color:#0f172a;margin:0;padding:18px;background:#fff;font-size:12px;}' +
        '.pr-head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1e293b;padding-bottom:10px;margin-bottom:14px;}' +
        '.pr-head h2{margin:0;font-size:18px;}' +
        '.meta{display:flex;flex-wrap:wrap;gap:14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin-bottom:12px;}' +
        'table{width:100%;border-collapse:collapse;margin-top:8px;font-size:11.5px;}' +
        'th{background:#1e293b;color:#fff;padding:7px 8px;text-align:right;border:1px solid #1e293b;}' +
        'td{padding:6px 8px;border:1px solid #cbd5e1;text-align:right;}' +
        'tr:nth-child(even) td{background:#f8fafc;}' +
        '@media print{@page{margin:10mm;}body{padding:0;}}' +
      '</style></head><body>' +
      '<div class="pr-head"><div><h2>' + KX.esc(company) + '</h2></div>' +
      '<div style="text-align:left;"><b>' + KX.esc(title) + '</b><div style="color:#64748b;font-size:11px;">' + KX.today() + '</div></div></div>' +
      bodyHtml + '</body></html>';
  }

  UI.printDoc = function (title, bodyHtml, opts) {
    opts = opts || {};
    if (opts.asPdf) return UI.downloadPdf(title, bodyHtml, opts.settings);

    const fullHtml = buildPrintableHtml(title, bodyHtml, opts.settings);
    let iframe = document.getElementById('kxHiddenPrintFrame');
    if (iframe) iframe.remove();
    iframe = document.createElement('iframe');
    iframe.id = 'kxHiddenPrintFrame';
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(fullHtml);
    doc.close();

    setTimeout(function () {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 200);
  };

  UI.downloadPdf = async function (title, bodyHtml, settings) {
    const pdfUrl = ['https:/', '/cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js'].join('');
    await ensureLib(pdfUrl, 'html2pdf');
    if (!window.html2pdf) return UI.toast('⚠️ تعذر تحميل مكتبة PDF', 'warn');

    const company = (settings && settings.companyName) || (document.getElementById('topCompany') && document.getElementById('topCompany').textContent) || 'Korvexa Cloud ERP';
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:99999;overflow:auto;padding:24px;display:flex;justify-content:center;align-items:flex-start;';

    const sheet = document.createElement('div');
    sheet.dir = 'rtl';
    sheet.className = 'kx-pdf-rendering';
    sheet.style.cssText = 'width:1040px;background:#ffffff;color:#0f172a;padding:22px;border-radius:10px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;';
    sheet.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">' +
        '<div><h2 style="margin:0;font-size:18px;">' + KX.esc(company) + '</h2></div>' +
        '<div style="text-align:left;"><b style="font-size:14px;">' + KX.esc(title) + '</b><div style="font-size:11px;color:#475569;">' + KX.today() + '</div></div>' +
      '</div>' +
      '<style>table{width:100% !important;border-collapse:collapse;font-size:11px;}th{background:#1e293b !important;color:#fff !important;padding:6px 8px;border:1px solid #1e293b;}td{padding:5px 8px;border:1px solid #cbd5e1;}</style>' +
      bodyHtml;

    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    sheet.querySelectorAll('tr[data-zero-hidden="1"]').forEach(function (tr) { tr.remove(); });

    const safeName = String(title || 'report').replace(/[\\/:*?"<>|]/g, '_') + '_' + KX.today() + '.pdf';
    try {
      await new Promise(function (r) { setTimeout(r, 120); });
      await window.html2pdf().set({
        margin: 8,
        filename: safeName,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 1.8, useCORS: true, backgroundColor: '#ffffff', scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
      }).from(sheet).save();
      UI.toast('✅ تم تنزيل ملف PDF بنجاح', 'success');
    } finally {
      overlay.remove();
    }
  };

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('#expPdfChartBtn, #expPdfNoChartBtn');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    const includeChart = btn.id === 'expPdfChartBtn';
    const titleEl = document.querySelector('#biOutputHost .card div[style*="font-weight:900"]');
    const title = titleEl ? titleEl.textContent.trim() : 'تقرير Korvexa ERP';
    const chartDom = document.getElementById('biChartArea');
    const tblWrap = document.querySelector('#biOutputHost .card:last-child');

    let html = '';
    if (includeChart && chartDom && chartDom.innerHTML.trim() && !chartDom.classList.contains('kx-chart-hidden')) {
      html += '<div style="margin-bottom:12px;">' + chartDom.innerHTML + '</div>';
    }
    if (tblWrap) html += tblWrap.innerHTML;

    const dd = document.getElementById('exportDropdownList');
    if (dd) dd.style.display = 'none';
    UI.downloadPdf(title, html);
  }, true);

  /* ==========================================================================
     3. معزز التقارير السريع (Debounced — بدون أي ثقل على المتصفح)
     ========================================================================== */
  function parseNum(txt) {
    if (!txt) return 0;
    return parseFloat(String(txt).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[^0-9.\-]/g, '')) || 0;
  }

  function enhanceBiReportOutput() {
    const host = document.getElementById('pageHost');
    if (!host) return;
    cleanModuleTitles(host);

    const outHost = document.getElementById('biOutputHost');
    if (!outHost) return;

    const headerBar = outHost.querySelector('.card .flex-row');
    const chartArea = document.getElementById('biChartArea');
    const table = outHost.querySelector('table.kx-table');

    if (headerBar && chartArea && !document.getElementById('kxToggleChartBtn')) {
      const tBtn = document.createElement('button');
      tBtn.type = 'button';
      tBtn.id = 'kxToggleChartBtn';
      tBtn.className = 'kx-chart-toggle-btn';
      const savedHidden = localStorage.getItem('kx_hide_rep_chart') === '1';
      if (savedHidden) {
        chartArea.classList.add('kx-chart-hidden');
        tBtn.classList.add('is-hidden');
        tBtn.innerHTML = '📊 إظهار الرسم البياني';
      } else {
        tBtn.innerHTML = '📉 إخفاء الرسم البياني';
      }
      tBtn.onclick = function () {
        const nowHidden = chartArea.classList.toggle('kx-chart-hidden');
        tBtn.classList.toggle('is-hidden', nowHidden);
        tBtn.innerHTML = nowHidden ? '📊 إظهار الرسم البياني' : '📉 إخفاء الرسم البياني';
        localStorage.setItem('kx_hide_rep_chart', nowHidden ? '1' : '0');
      };
      headerBar.prepend(tBtn);
    }

    if (!table || table.dataset.enhanced === '1') return;
    table.dataset.enhanced = '1';

    if (headerBar && !document.getElementById('kxHideZeroWrap')) {
      const wrap = document.createElement('label');
      wrap.id = 'kxHideZeroWrap';
      wrap.className = 'check-line';
      wrap.style.cssText = 'background:#f8fafc;border:1px solid var(--border);padding:5px 10px;border-radius:8px;font-size:.78rem;cursor:pointer;';
      wrap.innerHTML = '<input type="checkbox" id="kxHideZeroChk"> <span>إخفاء الأرصدة الصفرية (0.00)</span>';
      headerBar.prepend(wrap);

      document.getElementById('kxHideZeroChk').onchange = function () {
        const hideZero = this.checked;
        table.querySelectorAll('tbody tr').forEach(function (tr) {
          if (tr.dataset.isZero === '1') {
            tr.style.display = hideZero ? 'none' : '';
            tr.dataset.zeroHidden = hideZero ? '1' : '0';
          }
        });
      };
    }

    const headers = Array.from(table.querySelectorAll('thead th')).map(function (th) { return th.textContent.trim(); });
    const amountColIdx = headers.findIndex(function (h) {
      return h.includes('الإجمالي') || h.includes('الرصيد') || h.includes('المتبقي') || h.includes('الصافي') || h.includes('القيمة');
    });
    if (amountColIdx === -1) return;

    const fragRows = table.querySelectorAll('tbody tr');
    for (let i = 0; i < fragRows.length; i++) {
      const tr = fragRows[i];
      const targetCell = tr.cells[amountColIdx];
      if (!targetCell) continue;
      const val = parseNum(targetCell.textContent);
      const isZero = Math.abs(val) < 0.005;
      tr.dataset.isZero = isZero ? '1' : '0';
      const badge = isZero
        ? ' <span class="badge gray" style="font-size:.68rem;">متزن</span>'
        : (val > 0 ? ' <span class="badge red" style="font-size:.68rem;">مدين</span>' : ' <span class="badge green" style="font-size:.68rem;">دائن</span>');
      targetCell.insertAdjacentHTML('beforeend', badge);
    }
  }

  let debounceTimer = null;
  document.addEventListener('DOMContentLoaded', function () {
    mountTopbarAiButton();
    const host = document.getElementById('pageHost');
    if (!host) return;
    const obs = new MutationObserver(function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(enhanceBiReportOutput, 80);
    });
    obs.observe(host, { childList: true, subtree: true });
  });

  /* ==========================================================================
     4. شاشة استيراد البيانات من Excel و CSV
     ========================================================================== */
  const IMPORT_SCHEMAS = {
    customers: {
      title: 'استيراد العملاء',
      sampleName: 'قالب_استيراد_العملاء',
      headers: ['اسم العميل', 'رقم الهاتف', 'البريد الإلكتروني', 'الرقم الضريبي', 'حد الائتمان', 'الرصيد الافتتاحي', 'العنوان'],
      sampleRow: ['شركة النور للتجارة', '01001234567', 'info@alnoor.com', '300123456789', '50000', '0', 'القاهرة']
    },
    suppliers: {
      title: 'استيراد الموردين',
      sampleName: 'قالب_استيراد_الموردين',
      headers: ['اسم المورد', 'رقم الهاتف', 'البريد الإلكتروني', 'الرقم الضريبي', 'الرصيد الافتتاحي', 'العنوان'],
      sampleRow: ['مصنع الأمل للتوريدات', '01119876543', 'sales@alamal.com', '400987654321', '0', 'العاشر من رمضان']
    },
    products: {
      title: 'استيراد المنتجات والخدمات',
      sampleName: 'قالب_استيراد_المنتجات',
      headers: ['كود الصنف', 'اسم المنتج', 'الباركود', 'الوحدة', 'سعر البيع', 'سعر التكلفة', 'الرصيد الافتتاحي', 'حد إعادة الطلب'],
      sampleRow: ['PRD-501', 'شاشة عرض 24 بوصة', '6221000501', 'قطعة', '4500', '3600', '25', '5']
    },
    pricelists: {
      title: 'استيراد وتحديث قوائم الأسعار',
      sampleName: 'قالب_تحديث_قوائم_الأسعار',
      headers: ['كود الصنف أو الباركود', 'اسم المنتج', 'سعر البيع الجديد', 'سعر الجملة', 'سعر التكلفة الجديد'],
      sampleRow: ['PRD-501', 'شاشة عرض 24 بوصة', '4750', '4400', '3650']
    }
  };

  PAGES.data_import = async function (root, presetType) {
    const xlsxUrl = ['https:/', '/cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'].join('');
    ensureLib(xlsxUrl, 'XLSX');

    let curType = IMPORT_SCHEMAS[presetType] ? presetType : 'products';
    let parsedRows = [];

    root.appendChild(UI.pageHeader('استيراد البيانات من Excel و CSV', '📥'));

    const controlCard = UI.el(
      '<div class="card" style="margin-bottom:16px;">' +
        '<div class="form-grid" style="align-items:end;">' +
          '<div class="form-group">' +
            '<label class="req">1️⃣ اختر نوع البيانات</label>' +
            '<select class="form-control" id="impEntityType" style="font-weight:800;">' +
              '<option value="products">🏷️ المنتجات والخدمات</option>' +
              '<option value="customers">👥 العملاء</option>' +
              '<option value="suppliers">🏭 الموردون</option>' +
              '<option value="pricelists">💲 قوائم الأسعار</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-group">' +
            '<label>2️⃣ تحميل القالب الجاهز</label>' +
            '<div class="flex-row" style="gap:6px;">' +
              '<button type="button" class="btn btn-outline" id="impDownloadXlsx" style="flex:1;">📊 قالب Excel</button>' +
              '<button type="button" class="btn btn-outline" id="impDownloadCsv" style="flex:1;">📄 قالب CSV</button>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="req">3️⃣ اختر الملف (.xlsx, .xls, .csv)</label>' +
            '<input type="file" class="form-control" id="impFileInput" accept=".xlsx,.xls,.csv">' +
          '</div>' +
        '</div>' +
        '<div id="impSchemaHint" style="margin-top:12px;padding:10px 14px;background:var(--primary-50);border:1px solid #bfdbfe;border-radius:8px;font-size:.82rem;"></div>' +
      '</div>'
    );
    root.appendChild(controlCard);

    const previewCard = UI.el('<div class="card" id="impPreviewCard" style="display:none;"></div>');
    root.appendChild(previewCard);

    document.getElementById('impEntityType').value = curType;

    function updateHint() {
      const sch = IMPORT_SCHEMAS[curType];
      document.getElementById('impSchemaHint').innerHTML =
        '<b>الأعمدة المطلوبة:</b> ' + sch.headers.map(function (h) { return '<span class="badge blue" style="margin:2px;">' + KX.esc(h) + '</span>'; }).join(' ');
    }
    updateHint();

    document.getElementById('impEntityType').onchange = function () {
      curType = this.value;
      parsedRows = [];
      previewCard.style.display = 'none';
      document.getElementById('impFileInput').value = '';
      updateHint();
    };

    document.getElementById('impDownloadXlsx').onclick = async function () {
      await ensureLib(xlsxUrl, 'XLSX');
      const sch = IMPORT_SCHEMAS[curType];
      if (window.XLSX) {
        const ws = window.XLSX.utils.aoa_to_sheet([sch.headers, sch.sampleRow]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, 'Template');
        window.XLSX.writeFile(wb, sch.sampleName + '.xlsx');
      } else {
        UI.csv(sch.sampleName, sch.headers, [sch.sampleRow]);
      }
    };

    document.getElementById('impDownloadCsv').onclick = function () {
      const sch = IMPORT_SCHEMAS[curType];
      UI.csv(sch.sampleName, sch.headers, [sch.sampleRow]);
    };

    document.getElementById('impFileInput').onchange = async function (e) {
      await ensureLib(xlsxUrl, 'XLSX');
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function (evt) {
        try {
          let matrix = [];
          if (window.XLSX) {
            const wb = window.XLSX.read(evt.target.result, { type: 'binary' });
            matrix = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
          } else {
            const text = new TextDecoder('utf-8').decode(evt.target.result);
            matrix = text.split(/\r?\n/).filter(Boolean).map(function (line) { return line.split(','); });
          }
          if (matrix.length < 2) return UI.toast('الملف فارغ', 'error');

          const headers = matrix[0].map(function (h) { return String(h || '').trim(); });
          parsedRows = matrix.slice(1).filter(function (r) { return r.some(function (c) { return String(c || '').trim() !== ''; }); });

          previewCard.style.display = 'block';
          previewCard.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
              '<b>👁️ معاينة (' + parsedRows.length + ' سجل)</b>' +
              '<button type="button" class="btn btn-green" id="impCommitBtn">✅ اعتماد واستيراد الآن</button>' +
            '</div>' +
            '<div class="table-wrap" style="max-height:360px;overflow:auto;"><table class="kx-table"><thead><tr><th>#</th>' +
              headers.map(function (h) { return '<th>' + KX.esc(h) + '</th>'; }).join('') +
            '</tr></thead><tbody>' +
              parsedRows.slice(0, 100).map(function (r, idx) {
                return '<tr><td>' + (idx + 1) + '</td>' + headers.map(function (_, ci) { return '<td>' + KX.esc(String(r[ci] ?? '')) + '</td>'; }).join('') + '</tr>';
              }).join('') +
            '</tbody></table></div>';

          document.getElementById('impCommitBtn').onclick = commitImport;
        } catch (err) {
          UI.toast('خطأ: ' + err.message, 'error');
        }
      };
      reader.readAsBinaryString(file);
    };

    async function commitImport() {
      if (!parsedRows.length) return;
      let imported = 0;
      if (curType === 'customers' || curType === 'suppliers') {
        const kind = curType === 'customers' ? 'customer' : 'supplier';
        const existing = await KX.DB.all('partners');
        let seq = existing.length + 1;
        for (let i = 0; i < parsedRows.length; i++) {
          const r = parsedRows[i], name = String(r[0] || '').trim();
          if (!name) continue;
          const isCust = kind === 'customer';
          await KX.DB.put('partners', {
            id: KX.uid('pt'), code: (isCust ? 'C-' : 'S-') + String(1000 + seq++), kind: kind, name: name,
            phone: String(r[1] || '').trim(), email: String(r[2] || '').trim(), taxNo: String(r[3] || '').trim(),
            creditLimit: isCust ? (Number(r[4]) || 0) : 0, balance: Number(isCust ? r[5] : r[4]) || 0,
            address: String((isCust ? r[6] : r[5]) || '').trim(), active: true, createdAt: KX.now()
          });
          imported++;
        }
      } else if (curType === 'products') {
        const warehouses = await KX.DB.all('warehouses');
        const defaultWh = warehouses[0] ? warehouses[0].id : 'wh_main';
        const existing = await KX.DB.all('products');
        let seq = existing.length + 1;
        for (let i = 0; i < parsedRows.length; i++) {
          const r = parsedRows[i], name = String(r[1] || r[0] || '').trim();
          if (!name) continue;
          const code = String(r[0] || ('PRD-' + (1000 + seq++))).trim(), qty = Number(r[6]) || 0;
          const stockByWh = {}; stockByWh[defaultWh] = qty;
          await KX.DB.put('products', {
            id: KX.uid('prd'), code: code, name: name, barcode: String(r[2] || code).trim(),
            unit: String(r[3] || 'قطعة').trim(), price: Number(r[4]) || 0, cost: Number(r[5]) || 0,
            qtyAll: qty, stockByWh: stockByWh, minQty: Number(r[7]) || 5, active: true, createdAt: KX.now()
          });
          imported++;
        }
      } else if (curType === 'pricelists') {
        const allProds = await KX.DB.all('products');
        for (let i = 0; i < parsedRows.length; i++) {
          const r = parsedRows[i], key = String(r[0] || '').trim().toLowerCase(), nameKey = String(r[1] || '').trim().toLowerCase();
          const match = allProds.find(function (p) {
            return (key && (String(p.code).toLowerCase() === key || String(p.barcode).toLowerCase() === key)) || (nameKey && String(p.name).toLowerCase() === nameKey);
          });
          if (match) {
            if (r[2] !== '' && !isNaN(Number(r[2]))) match.price = Number(r[2]);
            if (r[3] !== '' && !isNaN(Number(r[3]))) match.wholesalePrice = Number(r[3]);
            if (r[4] !== '' && !isNaN(Number(r[4]))) match.cost = Number(r[4]);
            await KX.DB.put('products', match);
            imported++;
          }
        }
      }
      UI.toast('🎉 تم استيراد ' + imported + ' سجل بنجاح!', 'success');
      previewCard.style.display = 'none';
      parsedRows = [];
    }
  };
})();
