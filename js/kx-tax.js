/* =========================================================
   Korvexa Cloud ERP v10 — kx-tax.js
   Arab-world tax & e-invoicing compliance center:
   - 22 countries matrix (VAT rate, currency, authority, e-inv status)
   - ZATCA Phase-2 QR (TLV / Base64) — Saudi Arabia
   - ETA e-invoice JSON payload — Egypt
   - VAT return computed live from the double-entry journal
   ========================================================= */
(function () {
  'use strict';

  const KX = window.KX;
  const Tax = (KX.Tax = {});
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* ============================================================
     COUNTRY MATRIX (Arab world)
     eInv: mandatory | phased | voluntary | none
     ============================================================ */
  Tax.COUNTRIES = [
    { code: 'EG', name: 'مصر', flag: '🇪🇬', vat: 14, currency: 'ج.م', authority: 'الجهاز الضريبي المصري (ETA)', eInv: 'mandatory', eInvLabel: 'الفوترة الإلكترونية إلزامية', note: 'منظومة الفوترة الإلكترونية ETA — إرسال الفواتير والتعديلات' },
    { code: 'SA', name: 'السعودية', flag: '🇸🇦', vat: 15, currency: 'ر.س', authority: 'هيئة الزكاة والضريبة والجمارك (ZATCA)', eInv: 'mandatory', eInvLabel: 'فاتورة (المرحلة الثانية - التكامل)', note: 'فاتورة: QR بصيغة TLV/Base64 + ربط API عبر موجات حسب الإيراد' },
    { code: 'AE', name: 'الإمارات', flag: '🇦🇪', vat: 5, currency: 'د.إ', authority: 'الهيئة الاتحادية للضرائب (FTA)', eInv: 'phased', eInvLabel: 'الفوترة الإلكترونية على مراحل 2026-2027', note: 'المرحلة الطوعية بدأت يوليو 2026 والإلزام على مراحل حتى أكتوبر 2027 عبر مزودي خدمة معتمدين' },
    { code: 'BH', name: 'البحرين', flag: '🇧🇭', vat: 10, currency: 'د.ب', authority: 'هيئة تنظيم السوق (SITRA)', eInv: 'voluntary', eInvLabel: 'متطلب إصدار فاتورة ضريبية سليمة', note: 'ضريبة القيمة المضافة 10% منذ 2022' },
    { code: 'OM', name: 'عُمان', flag: '🇴🇲', vat: 5, currency: 'ر.ع', authority: 'الهيئة العامة للضرائب (OTA)', eInv: 'phased', eInvLabel: 'نظام الفوترة الإلكترونية يُنفّذ على مراحل', note: 'رخصة ضريبية رقمية وترقيم متسلسل للفواتير' },
    { code: 'KW', name: 'الكويت', flag: '🇰🇼', vat: 0, currency: 'د.ك', authority: 'إدارة الضرائب - وزارة المالية', eInv: 'none', eInvLabel: 'لا توجد ضريبة قيمة مضافة بعد', note: 'ضريبة الدخل/الحد الأدنى العالمي 15% على الشركات الكبرى (DMTT)' },
    { code: 'QA', name: 'قطر', flag: '🇶🇦', vat: 0, currency: 'ر.ق', authority: 'الإدارة العامة للضرائب - وزارة المالية', eInv: 'none', eInvLabel: 'ضريبة القيمة المضافة قيد الإعداد', note: 'الالتزامات الحالية: ضريبة دخل الشركات' },
    { code: 'JO', name: 'الأردن', flag: '🇯🇴', vat: 16, currency: 'د.أ', authority: 'dept ضريبة الدخل والمبيعات (IST)', eInv: 'mandatory', eInvLabel: 'الفوترة الإلكترونية الوطنية إلزامية', note: 'نظام الفوترة الإلكترونية الوطني على مراحل حسب حجم المنشأة' },
    { code: 'LB', name: 'لبنان', flag: '🇱🇧', vat: 11, currency: 'ل.ل', authority: 'وزارة المالية - إدارة الضرائب', eInv: 'voluntary', eInvLabel: 'فوترة إلكترونية اختيارية', note: 'فواتير ضريبية مطبوعة مع أرقام متسلسلة' },
    { code: 'PS', name: 'فلسطين', flag: '🇵🇸', vat: 16, currency: '₪', authority: 'وزارة المالية الفلسطينية', eInv: 'voluntary', eInvLabel: 'نظام ممارسة مهنية/فاتورة ضريبية', note: 'ضريبة القيمة المضافة 16% مع نظام المقاصة مع إسرائيل' },
    { code: 'IQ', name: 'العراق', flag: '🇮🇶', vat: null, currency: 'د.ع', authority: 'هيئة الضرائب الاتحادية', eInv: 'none', eInvLabel: 'ضريبة مبيعات على مختارات حسب النشاط', note: 'تُحدَّد نسب الضريبة حسب نوع السلعة/الخدمة' },
    { code: 'MA', name: 'المغرب', flag: '🇲🇦', vat: 20, currency: 'د.م', authority: 'الإدارة العامة للضرائب (DGI)', eInv: 'phased', eInvLabel: 'الفوترة الإلكترونية قيد التطبيق المرحلي', note: 'نظام التبادل الإلكتروني للفواتير مع الإدارة الضريبية' },
    { code: 'DZ', name: 'الجزائر', flag: '🇩🇿', vat: 19, currency: 'د.ج', authority: 'المديرية العامة للضرائب', eInv: 'voluntary', eInvLabel: 'فوترة ورقية بأرقام متسلسلة معتمدة', note: 'ضريبة القيمة المضافة 19% (9% لبعض الخدمات)' },
    { code: 'TN', name: 'تونس', flag: '🇹🇳', vat: 19, currency: 'د.ت', authority: 'الإدارة العامة للضرائب', eInv: 'phased', eInvLabel: 'نظام التفوترة الإلكترونية على مراحل', note: 'التلفترة: نظام تبادل الفواتير مع الإدارة' },
    { code: 'LY', name: 'ليبيا', flag: '🇱🇾', vat: null, currency: 'د.ل', authority: 'هيئة الضرائب الليبية', eInv: 'none', eInvLabel: 'الضرائب تُحدد حسب النشاط', note: 'ضريبة الإنتاج والخدمات والجبايات المخصصة' },
    { code: 'SD', name: 'السودان', flag: '🇸🇩', vat: null, currency: 'ج.س', authority: 'هيئة الضرائب الضريبية', eInv: 'none', eInvLabel: 'الضريبة والرسوم حسب النشاط', note: 'ضريبة القيمة المضافة والرسم التنموي حسب القطاع' },
    { code: 'YE', name: 'اليمن', flag: '🇾🇪', vat: null, currency: 'ر.ي', authority: 'هيئة الضرائب', eInv: 'none', eInvLabel: 'ضرائب عامة ورسوم حسب النشاط', note: 'ضريبة المبيعات العامة والرسوم الجمركية' },
    { code: 'SY', name: 'سوريا', flag: '🇸🇾', vat: null, currency: 'ل.س', authority: 'المديرية العامة للضرائب', eInv: 'none', eInvLabel: 'ضرائب ورسوم حسب النشاط', note: 'ضريبة الدخل ورسوم الخدمات' },
    { code: 'SO', name: 'الصومال', flag: '🇸🇴', vat: null, currency: 'ش.ص', authority: 'وزارة المالية', eInv: 'none', eInvLabel: 'ضرائب ورسوم محلية', note: 'رسوم المبيعات والجمارك حسب الولاية' },
    { code: 'MR', name: 'موريتانيا', flag: '🇲🇷', vat: null, currency: 'أ.م', authority: 'الوكالة العامة للضرائب', eInv: 'none', eInvLabel: 'ضريبة القيمة المضافة حسب النشاط', note: 'نظام الالتزامات الضريبية للشركات والأفراد' },
    { code: 'DJ', name: 'جيبوتي', flag: '🇩🇯', vat: null, currency: 'ف.ج', authority: 'المديرية العامة للضرائب', eInv: 'none', eInvLabel: 'ضرائب غير مباشرة حسب النشاط', note: 'ضريبة المبيعات والرسوم الداخلية' },
    { code: 'KM', name: 'جزر القمر', flag: '🇰🇲', vat: null, currency: 'ف.ق', authority: 'المديرية العامة للضرائب', eInv: 'none', eInvLabel: 'ضرائب عامة', note: 'ضريبة القيمة المضافة والرسوم المحلية' }
  ];

  Tax.country = function (code) {
    return Tax.COUNTRIES.find(function (c) { return c.code === code; }) || Tax.COUNTRIES[0];
  };

  /** Apply a country: saves currency + VAT rate + compliance fields. */
  Tax.applyCountry = async function (code) {
    const c = Tax.country(code);
    const patch = { country: c.code, currency: c.currency };
    if (c.vat != null) patch.taxRate = c.vat;
    await KX.DB.saveSettings(patch);
    await KX.DB.audit('country_apply', 'تطبيق امتثال الدولة: ' + c.name);
    return c;
  };

  /* ============================================================
     ZATCA Phase-2 QR — TLV / Base64 (tags 1..5)
     ============================================================ */
  Tax.zatcaQR = function (sellerName, vatNo, timestamp, totalWithVat, vatAmount) {
    const enc = new TextEncoder();
    const fields = [
      [1, String(sellerName || '')],
      [2, String(vatNo || '')],
      [3, String(timestamp || new Date().toISOString())],
      [4, String(totalWithVat || 0)],
      [5, String(vatAmount || 0)]
    ];
    const bytes = [];
    fields.forEach(function (f) {
      const val = enc.encode(f[1]);
      bytes.push(f[0], val.length);
      for (let i = 0; i < val.length; i++) bytes.push(val[i]);
    });
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  };

  /* ============================================================
     ETA (Egypt) e-invoice JSON payload
     ============================================================ */
  Tax.etaPayload = function (doc, s) {
    return {
      issuer: { type: 'B', id: s.taxNo || '', name: s.companyName || '', address: { country: 'EG', governate: '', region: '', street: '', buildingNumber: '' } },
      receiver: { type: doc.partnerId ? 'B' : 'P', id: (doc.partnerTaxNo || ''), name: doc.partnerName || 'عميل نقدي', address: { country: 'EG', governate: '', region: '', street: '' } },
      documentType: 'I', documentTypeVersion: '1.0',
      dateTimeIssued: new Date(doc.date + 'T10:00:00Z').toISOString().replace('.000', ''),
      taxpayerActivityCode: '4620',
      invoiceLines: (doc.lines || []).map(function (l, i) {
        return {
          description: l.productName, itemType: 'EGS', itemCode: 'EG-' + (i + 1),
          unitType: 'EA', quantity: l.qty,
          salesTotal: KX.round2(l.total), netTotal: KX.round2(l.total),
          unitValue: { currencySold: s.currency || 'EGP', amountEGP: KX.round2(l.price) },
          total: KX.round2(l.total), valueDifference: 0,
          taxableItems: doc.applyTax ? [{ taxType: 'T1', amount: KX.round2(l.total * (doc.taxRate || 0) / 100), subType: 'V001', rate: doc.taxRate || 0 }] : []
        };
      }),
      taxTotals: doc.applyTax && doc.totals.tax > 0 ? [{ taxType: 'T1', amount: doc.totals.tax }] : [],
      totalSales: doc.totals.net, netAmount: doc.totals.net,
      totalAmount: doc.totals.total, extraDiscountAmount: doc.totals.discount
    };
  };

  /** Hook after each posted sales document — build the compliant e-invoice draft. */
  Tax.onSalesDoc = async function (doc) {
    try {
      const s = await KX.DB.getSettings();
      if (!s.eInvEnabled) return;
      if (!(doc.kind === 'invoice' || doc.kind === 'pos')) return;
      const c = Tax.country(s.country);
      let payload = null, qr = '';
      if (c.code === 'SA') {
        qr = Tax.zatcaQR(s.companyName, s.taxNo || '', new Date().toISOString(), doc.totals.total, doc.totals.tax);
        payload = { invoice: { sellerName: s.companyName, vatNumber: s.taxNo, timestamp: new Date().toISOString(), totalWithVAT: doc.totals.total, VATtotal: doc.totals.tax, qr: qr }, lines: doc.lines };
      } else {
        payload = Tax.etaPayload(doc, s);
      }
      await KX.DB.put('taxDocs', {
        id: KX.uid('td'), docId: doc.id, docNo: doc.no, kind: doc.kind, date: doc.date,
        country: c.code, countryName: c.name, total: doc.totals.total, vat: doc.totals.tax,
        status: 'جاهزة للإرسال', payload: payload, qr: qr,
        createdAt: KX.now()
      });
    } catch (e) { console.warn('[tax hook]', e); }
  };

  /* ============================================================
     PAGE: tax center
     ============================================================ */
  PAGES.tax_center = async function (root) {
    const s = await KX.DB.getSettings();
    const c = Tax.country(s.country);
    root.appendChild(UI.pageHeader('مركز الضرائب والفوترة الإلكترونية', '🏛️',
      'امتثال الفوترة الإلكترونية حسب دولة المشترك + إقرار ضريبي مستخرج من دفتر اليومية المزدوج'));

    const docs = (await KX.DB.all('taxDocs')).sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
    const ready = docs.filter(function (d) { return d.status === 'جاهزة للإرسال'; }).length;
    const sent = docs.filter(function (d) { return d.status === 'مرسلة'; }).length;
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('دولة الامتثال', c.flag + ' ' + c.name, 'c-cyan', c.eInvLabel) +
      UI.stat('فواتير جاهزة للإرسال', KX.num(ready), 'c-amber', 'من مجموع ' + docs.length + ' مستند') +
      UI.stat('فواتير مرسلة', KX.num(sent), 'c-green', s.taxNo ? 'الرقم الضريبي: ' + s.taxNo : '⚠️ سجّل الرقم الضريبي') +
      '</div>'));

    /* ----- country & authority card ----- */
    const cc = UI.el('<div class="card"><div class="card-title">🌍 دولة الامتثال الضريبي — تحدد نسبة الضريبة والعملة ومنظومة الفوترة</div><div class="filters">' +
      '<div class="form-group" style="min-width:230px;"><label>الدولة</label><select class="form-control" id="txCountry">' +
      Tax.COUNTRIES.map(function (x) { return '<option value="' + x.code + '"' + (x.code === s.country ? ' selected' : '') + '>' + x.flag + ' ' + x.name + (x.vat != null ? ' (ض.ق.م ' + x.vat + '%)' : '') + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="form-group" style="min-width:220px;"><label>الرقم الضريبي للمنشأة</label><input class="form-control" id="txTaxNo" value="' + KX.esc(s.taxNo || '') + '" placeholder="الرقم الضريبي / TRN / TIN"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-primary" id="txApply">💾 تطبيق الدولة والرقم</button></div>' +
      '</div><div id="txInfo"></div></div>');
    root.appendChild(cc);

    function renderInfo() {
      const sel = document.getElementById('txCountry').value;
      const x = Tax.country(sel);
      const invColor = { mandatory: 'red', phased: 'amber', voluntary: 'blue', none: 'gray' }[x.eInv];
      document.getElementById('txInfo').innerHTML =
        '<div class="grid-3" style="margin-top:6px;">' +
        '<div class="stat-card"><div class="s-label">الجهة الضريبية</div><div class="s-value" style="font-size:1rem;">' + x.flag + ' ' + KX.esc(x.authority) + '</div></div>' +
        '<div class="stat-card"><div class="s-label">حالة الفوترة الإلكترونية</div><div class="s-value" style="font-size:1rem;">' + UI.badge(x.eInvLabel, invColor) + '</div><div class="s-hint">' + KX.esc(x.note) + '</div></div>' +
        '<div class="stat-card"><div class="s-label">نسبة ض.ق.م / العملة</div><div class="s-value" style="font-size:1rem;">' + (x.vat != null ? x.vat + '%' : 'حسب النشاط') + ' — ' + x.currency + '</div></div>' +
        '</div>';
    }
    renderInfo();
    document.getElementById('txCountry').onchange = renderInfo;
    document.getElementById('txApply').onclick = async function () {
      await Tax.applyCountry(document.getElementById('txCountry').value);
      await KX.DB.saveSettings({ taxNo: document.getElementById('txTaxNo').value.trim() });
      UI.toast('تم تطبيق امتثال الدولة (نسبة الضريبة والعملة والجهة)', 'success');
      KX.App.refresh();
    };

    /* ----- e-invoicing toggle ----- */
    const ei = UI.el('<div class="card"><div class="card-title">⚡ منظومة الفوترة الإلكترونية</div>' +
      '<label class="check-line"><input type="checkbox" id="txEInv" ' + (s.eInvEnabled ? 'checked' : '') + '> توليد الفاتورة الإلكترونية المتوافقة تلقائياً مع كل فاتورة مبيعات/POS</label>' +
      '<div class="form-hint" style="margin-top:8px;">تُبنى الحمولة المتوافقة (JSON للجهة الضريبية أو QR بصيغة TLV/Base64 للسعودية) وتُحفظ هنا جاهزة للإرسال عبر موصل Korvexa للجهة المعتمدة.</div>' +
      '</div>');
    root.appendChild(ei);
    document.getElementById('txEInv').onchange = async function () {
      await KX.DB.saveSettings({ eInvEnabled: this.checked });
      UI.toast(this.checked ? 'تم تفعيل الفوترة الإلكترونية' : 'تم إيقاف الفوترة الإلكترونية', 'success');
    };

    /* ----- e-invoice documents ----- */
    root.appendChild(UI.el('<div class="card"><div class="card-title">🧾 مستندات الفوترة الإلكترونية</div><div id="tdTable"></div></div>'));
    document.getElementById('tdTable').innerHTML = UI.table({
      columns: [
        { label: 'المستند', key: 'docNo', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'الجهة', key: 'countryName', fmt: function (v) { return KX.esc(v); } },
        { label: 'الإجمالي', key: 'total', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'الضريبة', key: 'vat', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v, v === 'مرسلة' ? 'green' : 'amber'); } },
        { label: 'إجراء', fmt: function (v, r) {
            return '<div class="flex-row" style="gap:4px;">' +
              '<button class="btn btn-outline btn-sm" data-v="' + r.id + '">👁️ الحمولة</button>' +
              '<button class="btn btn-outline btn-sm" data-dl="' + r.id + '">⬇️ JSON</button>' +
              (r.status !== 'مرسلة' ? '<button class="btn btn-green btn-sm" data-sn="' + r.id + '">📤 تسجيل الإرسال</button>' : '') +
              '</div>';
          } }
      ],
      rows: docs.slice(0, 100), emptyMsg: 'لا توجد مستندات فوترة إلكترونية — فعّل المنظومة وأنشئ فاتورة مبيعات'
    });
    root.querySelectorAll('[data-v]').forEach(function (b) {
      b.onclick = function () {
        const d = docs.find(function (x) { return x.id === b.getAttribute('data-v'); });
        UI.modal({
          title: 'حمولة الفاتورة الإلكترونية — ' + d.docNo,
          wide: true,
          body: (d.qr ? '<div class="form-hint" style="margin-bottom:8px;">QR (ZATCA TLV/Base64):</div><div class="mono" style="word-break:break-all;background:var(--primary-50);padding:10px;border-radius:9px;font-size:.75rem;max-height:110px;overflow:auto;">' + KX.esc(d.qr) + '</div>' : '') +
            '<div class="form-hint" style="margin:12px 0 8px;">الحمولة (JSON) الجاهزة للجهة الضريبية:</div>' +
            '<pre style="background:#0f172a;color:#e2e8f0;padding:14px;border-radius:10px;font-size:.74rem;overflow:auto;max-height:320px;direction:ltr;text-align:left;">' + KX.esc(JSON.stringify(d.payload, null, 2)) + '</pre>',
          footer: true
        });
      };
    });
    root.querySelectorAll('[data-dl]').forEach(function (b) {
      b.onclick = function () {
        const d = docs.find(function (x) { return x.id === b.getAttribute('data-dl'); });
        UI.download('einvoice-' + d.docNo + '.json', JSON.stringify(d.payload, null, 2), 'application/json');
      };
    });
    root.querySelectorAll('[data-sn]').forEach(function (b) {
      b.onclick = async function () {
        const d = docs.find(function (x) { return x.id === b.getAttribute('data-sn'); });
        d.status = 'مرسلة'; d.submittedAt = KX.now();
        await KX.DB.put('taxDocs', d);
        await KX.DB.audit('einvoice_submit', 'تسجيل إرسال الفاتورة الإلكترونية ' + d.docNo);
        UI.toast('تم تسجيل الإرسال للجهة الضريبية', 'success');
        KX.App.refresh();
      };
    });

    /* ----- VAT return (from journal account 2104) ----- */
    const journal = (await KX.DB.all('journal')).filter(function (e) { return !e.reversed; });
    const byMonth = {};
    journal.forEach(function (e) {
      e.lines.forEach(function (l) {
        if (l.code !== '2104') return;
        const m = KX.monthOf(e.date);
        byMonth[m] = byMonth[m] || { output: 0, input: 0 };
        byMonth[m].output += l.credit || 0;
        byMonth[m].input += l.debit || 0;
      });
    });
    const months = Object.keys(byMonth).sort().slice(-12);
    root.appendChild(UI.el('<div class="card"><div class="card-title">📋 إقرار ضريبة القيمة المضافة (مستخرج آلياً من القيود) — آخر 12 شهراً</div>' +
      UI.table({
        columns: [
          { label: 'الشهر', key: 'm', fmt: function (v) { return '<b>' + v + '</b>'; } },
          { label: 'ضريبة المخرجات (مبيعات)', key: 'output', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'ضريبة المدخلات (مشتريات ومصروفات)', key: 'input', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'الصافي المستحق للجهة', fmt: function (v, r) { const n = KX.round2(r.output - r.input); return '<b class="' + (n >= 0 ? 'text-red' : 'text-green') + '">' + KX.money(Math.abs(n)) + '</b>'; }, cls: 'num' }
        ],
        rows: months.slice().reverse().map(function (m) { return { m: m, output: KX.round2(byMonth[m].output), input: KX.round2(byMonth[m].input) }; }),
        emptyMsg: 'لا توجد حركات ضريبية بعد — أنشئ فواتير ضريبية'
      }) + '<div id="vatAct" style="margin-top:10px;"></div></div>'));
    document.getElementById('vatAct').appendChild(UI.reportBar(function () {
      UI.csv('vat_return', ['الشهر', 'ضريبة المخرجات', 'ضريبة المدخلات'],
        months.map(function (m) { return [m, KX.round2(byMonth[m].output), KX.round2(byMonth[m].input)]; }));
    }, null));
  };
})();
