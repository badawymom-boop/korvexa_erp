/* ============================================================================
   Korvexa Cloud ERP v23.0 — Enterprise Master-Detail Drill-Down Engine
   Full Replacement (Part 1 of 2):
   - Every Entity Opens as a Full Tabbed Page in the Same Browser Tab
   - Covers: Documents, Journals, Vouchers, Partners, Products, Employees,
     Expenses, Stock Vouchers, Treasuries/Banks, Fixed Assets, Checks & Vehicles
   - Separated Print/PDF Dropdown & CSV Export Buttons
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const UI = KX.UI;
  const PAGES = KX.pages;
  const D = (KX.Detail = {});

  function backBtn(route, label) {
    return '<button type="button" class="btn btn-outline btn-sm" data-back="' + route + '">↩ ' + KX.esc(label || 'رجوع') + '</button>';
  }
  D.bindBack = function (root) {
    root.querySelectorAll('[data-back]').forEach(function (b) {
      b.onclick = function () { KX.App.navigate(b.getAttribute('data-back')); };
    });
  };
  function infoTable(pairs) {
    let html = '<div class="table-wrap"><table class="kx-table"><tbody>';
    pairs.forEach(function (p) {
      if (!p) return;
      html += '<tr><td style="width:210px;color:var(--muted);font-weight:700;">' + p[0] + '</td><td style="font-weight:700;">' + p[1] + '</td></tr>';
    });
    return html + '</tbody></table></div>';
  }
  function go(route, param) { return function () { KX.App.navigate(route, param || null); }; }

  function buildTabbedContainer(tabsDef) {
    const wrap = UI.el('<div></div>');
    const bar = UI.el('<div class="tabs" style="margin-bottom:14px;"></div>');
    const body = UI.el('<div></div>');

    tabsDef.forEach(function (t, idx) {
      const btn = UI.el('<button type="button" class="tab-btn' + (idx === 0 ? ' active' : '') + '">' + t.icon + ' ' + KX.esc(t.label) + (t.badge != null ? ' <span class="badge blue" style="margin-inline-start:4px;">' + t.badge + '</span>' : '') + '</button>');
      btn.onclick = function () {
        bar.querySelectorAll('.tab-btn').forEach(function (x) { x.classList.remove('active'); });
        btn.classList.add('active');
        body.innerHTML = '';
        t.render(body);
      };
      bar.appendChild(btn);
    });

    wrap.appendChild(bar);
    wrap.appendChild(body);
    if (tabsDef.length) tabsDef[0].render(body);
    return wrap;
  }

  /* ============================================================
     Automatic Stock Vouchers Builder
     ============================================================ */
  const SV_META = {
    sale:     { label: 'إذن صرف مخزني (بيع)',      icon: '📤', color: 'amber' },
    purchase: { label: 'إذن استلام مخزني (توريد)', icon: '📥', color: 'green' },
    sret:     { label: 'إذن استلام (مرتجع بيع)',   icon: '📥', color: 'cyan' },
    pret:     { label: 'إذن صرف (مرتجع شراء)',     icon: '📤', color: 'amber' },
    transfer: { label: 'إذن تحويل مخزني',          icon: '🔁', color: 'blue' },
    adjust:   { label: 'إذن تسوية جرد',            icon: '🧮', color: 'violet' },
    open:     { label: 'إذن رصيد افتتاحي',         icon: '🏁', color: 'gray' }
  };
  const MOVE_LABEL = {
    open: 'رصيد افتتاحي', purchase: 'شراء', sale: 'صرف بيع', sret: 'مرتجع بيع',
    pret: 'مرتجع شراء', transfer_out: 'تحويل صادر', transfer_in: 'تحويل وارد',
    adjust_in: 'جرد زيادة', adjust_out: 'جرد عجز'
  };
  function svKind(k) {
    if (k === 'transfer_out' || k === 'transfer_in') return 'transfer';
    if (k === 'adjust_in' || k === 'adjust_out') return 'adjust';
    return k;
  }

  D.buildStockVouchers = async function () {
    const moves = await KX.DB.all('stockMoves');
    const whs = await KX.DB.all('warehouses');
    const whName = {};
    whs.forEach(function (w) { whName[w.id] = w.name; });
    const groups = {};
    moves.forEach(function (m) {
      const key = m.refId || ('ref~' + (m.ref || m.id));
      let g = groups[key];
      if (!g) {
        g = groups[key] = { id: key, refId: m.refId || null, ref: m.ref || '', date: m.date || KX.today(), kindSet: {}, moves: [], inVal: 0, outVal: 0, warehouses: {} };
      }
      g.kindSet[svKind(m.kind)] = true;
      if (m.dir === 'in') g.inVal = KX.round2(g.inVal + (Number(m.value) || 0));
      else g.outVal = KX.round2(g.outVal + (Number(m.value) || 0));
      if (m.date && m.date < g.date) g.date = m.date;
      g.warehouses[whName[m.warehouseId] || ('مخزن ' + m.warehouseId)] = true;
      g.moves.push(m);
    });
    return Object.keys(groups).map(function (k) {
      const g = groups[k];
      const kinds = Object.keys(g.kindSet);
      const kind = kinds.length === 1 ? kinds[0] : 'transfer';
      const meta = SV_META[kind] || SV_META.open;
      g.kind = kind;
      g.label = meta.label;
      g.icon = meta.icon;
      g.color = meta.color;
      g.warehouseNames = Object.keys(g.warehouses).join('، ');
      g.moves.sort(function (a, b) { return (a.date + a.id).localeCompare(b.date + b.id); });
      return g;
    }).sort(function (a, b) { return (b.date + (b.ref || '')).localeCompare(a.date + (a.ref || '')); });
  };

  D.stockVoucherById = async function (gid) {
    const list = await D.buildStockVouchers();
    return list.find(function (g) { return g.id === gid; }) || null;
  };

  D.journalByRef = async function (ref) {
    if (!ref) return null;
    const all = await KX.DB.all('journal');
    return all.find(function (e) { return e.ref === ref && !e.reversed; }) ||
           all.find(function (e) { return e.ref === ref; }) || null;
  };

  /* ============================================================
     1. Stock Vouchers List & Detail
     ============================================================ */
  PAGES.stock_vouchers = async function (root) {
    const vouchers = await D.buildStockVouchers();
    root.appendChild(UI.pageHeader('الأذون المخزنية التلقائية', '📑',
      'كل حركة في النظام (بيع، شراء، مرتجع، تحويل، جرد) تولّد إذناً مخزنياً تلقائياً مرتبطاً بمستنده وقيده المحاسبي'));

    const ym = KX.today().slice(0, 7);
    const month = vouchers.filter(function (v) { return (v.date || '').slice(0, 7) === ym; });
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('أذون هذا الشهر', KX.num(month.length), 'c-cyan') +
      UI.stat('قيمة الوارد (شهر)', KX.money(KX.sum(month.map(function (v) { return v.inVal; }))), 'c-green') +
      UI.stat('قيمة المنصرف (شهر)', KX.money(KX.sum(month.map(function (v) { return v.outVal; }))), 'c-amber') +
      UI.stat('إجمالي الأذون', KX.num(vouchers.length)) +
      '</div>'));

    const card = UI.el('<div class="card"><div class="filters">' +
      '<div class="form-group"><label>النوع</label><select class="form-control" id="svKind"><option value="">الكل</option>' +
      Object.keys(SV_META).map(function (k) { return '<option value="' + k + '">' + SV_META[k].icon + ' ' + SV_META[k].label + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="form-group"><label>من تاريخ</label><input type="date" class="form-control" id="svFrom"></div>' +
      '<div class="form-group"><label>إلى تاريخ</label><input type="date" class="form-control" id="svTo"></div>' +
      '<div class="form-group" style="min-width:190px;"><label>بحث</label><input class="form-control" id="svQ" placeholder="مرجع / اسم صنف"></div>' +
      '</div><div id="svTable"></div></div>');
    root.appendChild(card);

    function render() {
      const kind = document.getElementById('svKind').value;
      const from = document.getElementById('svFrom').value, to = document.getElementById('svTo').value;
      const q = (document.getElementById('svQ').value || '').trim().toLowerCase();
      const list = vouchers.filter(function (v) {
        if (kind && v.kind !== kind) return false;
        if (from && v.date < from) return false;
        if (to && v.date > to) return false;
        if (q && !(v.ref + ' ' + v.moves.map(function (m) { return m.productName; }).join(' ')).toLowerCase().includes(q)) return false;
        return true;
      }).slice(0, 300);

      document.getElementById('svTable').innerHTML = UI.table({
        columns: [
          { label: 'نوع الإذن', fmt: function (v, r) { return UI.badge(r.icon + ' ' + r.label, r.color); } },
          { label: 'المرجع', fmt: function (v, r) { return '<b class="mono">' + KX.esc(r.ref || '—') + '</b>'; } },
          { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'المخازن', key: 'warehouseNames' },
          { label: 'أصناف', fmt: function (v, r) { return String(r.moves.length); }, cls: 'num' },
          { label: 'الوارد', fmt: function (v, r) { return r.inVal > 0 ? '<b style="color:var(--green);">' + KX.fmt(r.inVal) + '</b>' : '—'; }, cls: 'num' },
          { label: 'المنصرف', fmt: function (v, r) { return r.outVal > 0 ? '<b style="color:var(--amber);">' + KX.fmt(r.outVal) + '</b>' : '—'; }, cls: 'num' },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [{ icon: '👁️', label: 'عرض الإذن المخزني', onClick: function () { KX.App.navigate('stock_voucher_detail', r.id); } }];
            }
          }
        ],
        rows: list, emptyMsg: 'لا توجد أذون مطابقة',
        onRow: function (r) { KX.App.navigate('stock_voucher_detail', r.id); }
      });
    }
    ['svKind', 'svFrom', 'svTo', 'svQ'].forEach(function (id) {
      const el = document.getElementById(id); el.oninput = render; el.onchange = render;
    });
    render();
  };

  PAGES.stock_voucher_detail = async function (root, gid) {
    const s = await KX.DB.getSettings();
    const g = await D.stockVoucherById(gid);
    if (!g) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'الإذن غير موجود') + '<div style="margin-top:10px;">' + backBtn('stock_vouchers', 'رجوع للأذون') + '</div></div>'));
      D.bindBack(root); return;
    }
    root.appendChild(UI.pageHeader(g.label, g.icon, 'إذن مخزني تلقائي — ' + (g.ref || 'بدون مرجع'), backBtn('stock_vouchers', 'رجوع للأذون')));
    D.bindBack(root);
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('قيمة الوارد', KX.money(g.inVal), 'c-green') +
      UI.stat('قيمة المنصرف', KX.money(g.outVal), 'c-amber') +
      UI.stat('عدد الحركات', KX.num(g.moves.length), 'c-cyan') +
      UI.stat('تاريخ الإذن', KX.dateAr(g.date)) +
      '</div>'));

    let srcDoc = null;
    if (g.refId) srcDoc = (await KX.DB.get('salesDocs', g.refId)) || (await KX.DB.get('purchases', g.refId));
    const jr = await D.journalByRef(g.ref);

    root.appendChild(UI.el('<div class="card">' + infoTable([
      ['المرجع / الرقم', '<b class="mono">' + KX.esc(g.ref || '—') + '</b>'],
      ['المستند المصدر', srcDoc ? '<button class="btn btn-outline btn-sm" data-src="' + srcDoc.id + '">📄 فتح المستند المصدر (' + KX.esc(srcDoc.no) + ')</button>' : 'حركة مخزنية مباشرة'],
      ['القيد المحاسبي', jr ? '<button class="btn btn-outline btn-sm" data-jr="' + jr.id + '">📋 عرض القيد ' + KX.esc(jr.no) + '</button>' : 'لا يوجد'],
      ['المخازن', KX.esc(g.warehouseNames || '—')]
    ]) + '<div class="flex-row" style="margin-top:12px;gap:8px;" id="svActions"></div></div>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">حركات الإذن</div>' +
      UI.table({
        columns: [
          { label: '#', fmt: function (v, r, i) { return String(i + 1); } },
          { label: 'الصنف', key: 'productName', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'الاتجاه', fmt: function (v, r) { return r.dir === 'in' ? UI.badge('⬆️ وارد', 'green') : UI.badge('⬇️ منصرف', 'amber'); } },
          { label: 'الكمية', fmt: function (v, r) { return KX.fmt(r.qty); }, cls: 'num' },
          { label: 'تكلفة الوحدة', key: 'unitCost', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'القيمة', key: 'value', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
          { label: 'الرصيد بعد', key: 'balanceAfter', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
          { label: 'نوع الحركة', fmt: function (v, r) { return KX.esc(MOVE_LABEL[r.kind] || r.kind); } }
        ],
        rows: g.moves, emptyMsg: 'لا توجد حركات',
        onRow: function (m) { KX.App.navigate('product_detail', m.productId); }
      }) + '</div>'));

    const srcBtn = root.querySelector('[data-src]');
    if (srcBtn && srcDoc) srcBtn.onclick = go('doc_detail', srcDoc.id);
    const jrBtn = root.querySelector('[data-jr]');
    if (jrBtn) jrBtn.onclick = go('journal_detail', jr.id);

    const acts = document.getElementById('svActions');
    const doPrint = function () {
      const rows = g.moves.map(function (m, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + KX.esc(m.productName) + '</td><td>' + (m.dir === 'in' ? 'وارد' : 'منصرف') + '</td><td>' + KX.fmt(m.qty) + '</td><td>' + KX.fmt(m.unitCost) + '</td><td>' + KX.fmt(m.value) + '</td><td>' + KX.fmt(m.balanceAfter) + '</td></tr>';
      }).join('');
      UI.printDoc(g.label + ' — ' + (g.ref || ''),
        '<table><thead><tr><th>#</th><th>الصنف</th><th>الاتجاه</th><th>الكمية</th><th>التكلفة</th><th>القيمة</th><th>الرصيد بعد</th></tr></thead><tbody>' + rows + '</tbody></table>', { settings: s });
    };
    acts.appendChild(UI.createPrintMenuBtn(doPrint, doPrint));
    const csvBtn = UI.el('<button class="btn btn-outline btn-sm">📥 تصدير CSV</button>');
    csvBtn.onclick = function () {
      UI.csv('stock_voucher_' + (g.ref || g.id), ['الصنف', 'الاتجاه', 'الكمية', 'التكلفة', 'القيمة', 'الرصيد بعد'],
        g.moves.map(function (m) { return [m.productName, m.dir === 'in' ? 'وارد' : 'منصرف', m.qty, m.unitCost, m.value, m.balanceAfter]; }));
    };
    acts.appendChild(csvBtn);
  };

  /* ============================================================
     2. Document Detail (Sales / Purchases)
     ============================================================ */
  PAGES.doc_detail = async function (root, id) {
    const s = await KX.DB.getSettings();
    let doc = await KX.DB.get('salesDocs', id);
    let store = 'salesDocs';
    if (!doc) { doc = await KX.DB.get('purchases', id); store = 'purchases'; }
    if (!doc) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'المستند غير موجود') + '<div style="margin-top:10px;">' + backBtn('invoices') + '</div></div>'));
      D.bindBack(root); return;
    }

    const S_LABEL = { invoice: 'فاتورة مبيعات', pos: 'فاتورة نقاط بيع', order: 'أمر بيع', quote: 'عرض سعر', return: 'مرتجع مبيعات' };
    const S_LIST = { invoice: 'invoices', pos: 'invoices', order: 'sales_orders', quote: 'quotes', return: 'sales_returns' };
    const isPurch = store === 'purchases';
    const title = isPurch ? (doc.kind === 'return' ? 'مرتجع شراء' : 'فاتورة شراء') : (S_LABEL[doc.kind] || 'مستند');
    const listRoute = isPurch ? (doc.kind === 'return' ? 'purchase_returns' : 'purchases') : (S_LIST[doc.kind] || 'invoices');
    const noPost = !isPurch && (doc.kind === 'order' || doc.kind === 'quote');
    const partnerLabel = isPurch ? 'المورد' : 'العميل';

    root.appendChild(UI.pageHeader(title + ' ' + doc.no, isPurch ? '🚚' : '🧾',
      noPost ? 'مستند تجاري (غير مرحّل للمخزون والمحاسبة)' : 'مستند مرحّل — المخزون والقيود والأرصدة تتبع آلياً', backBtn(listRoute, 'رجوع للقائمة')));
    D.bindBack(root);

    const total = doc.totals ? doc.totals.total : 0;
    const paid = Number(doc.paid) || 0;
    const rem = KX.round2(total - paid);
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('إجمالي المستند', KX.money(total), 'c-cyan') +
      UI.stat('المدفوع', KX.money(paid), 'c-green') +
      UI.stat('المتبقي', KX.money(rem), rem > 0 ? 'c-amber' : '') +
      UI.stat('عدد الأصناف', KX.num((doc.lines || []).length)) +
      '</div>'));

    const wh = doc.warehouseId ? await KX.DB.get('warehouses', doc.warehouseId) : null;
    const partner = doc.partnerId ? await KX.DB.get('partners', doc.partnerId) : null;
    const payLabel = { cash: 'نقدي مدفوع', credit: 'آجل على الحساب', partial: 'دفعة + آجل' }[doc.payType] || doc.payType || '—';

    root.appendChild(UI.el('<div class="card">' +
      '<div class="card-title">بيانات المستند</div>' + infoTable([
        ['رقم المستند', '<b class="mono">' + KX.esc(doc.no) + '</b> &nbsp; ' + UI.badge(doc.status || 'معتمد', doc.status === 'معتمد' ? 'green' : 'red')],
        ['التاريخ', KX.dateAr(doc.date)],
        [partnerLabel, partner ? '<button class="btn btn-outline btn-sm" data-pt="' + partner.id + '">👤 ' + KX.esc(partner.name) + ' (' + KX.esc(partner.code) + ') — فتح ملف الحساب</button>' : KX.esc(doc.partnerName || '—')],
        ['المخزن', wh ? KX.esc(wh.name) : '—'],
        ['طريقة السداد', KX.esc(payLabel)],
        ['ملاحظات', KX.esc(doc.note || '—')]
      ]) + '<div class="flex-row" style="margin-top:12px;gap:8px;" id="ddActions"></div></div>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">أصناف المستند</div>' +
      UI.table({
        columns: [
          { label: '#', fmt: function (v, r, i) { return String(i + 1); } },
          { label: 'الصنف', key: 'productName', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'الكمية', key: 'qty', fmt: function (v, r) { return KX.fmt(v) + ' ' + KX.esc(r.unit || ''); }, cls: 'num' },
          { label: 'السعر', key: 'price', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'خصم %', key: 'disc', fmt: function (v) { return v ? v + '%' : '—'; } },
          { label: 'الإجمالي', key: 'total', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' }
        ],
        rows: doc.lines || [], emptyMsg: 'لا توجد أصناف',
        onRow: function (l) { if (l.productId) KX.App.navigate('product_detail', l.productId); }
      }) + '</div>'));

    const acts = document.getElementById('ddActions');
    const doPrint = function () {
      const rows = (doc.lines || []).map(function (l, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + KX.esc(l.productName) + '</td><td>' + KX.fmt(l.qty) + '</td><td>' + KX.fmt(l.price) + '</td><td>' + KX.fmt(l.total) + '</td></tr>';
      }).join('');
      UI.printDoc(title + ' ' + doc.no,
        '<table><thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' + rows + '</tbody></table>',
        { settings: s, thermal: doc.kind === 'pos' });
    };
    acts.appendChild(UI.createPrintMenuBtn(doPrint, doPrint));

    const csvBtn = UI.el('<button class="btn btn-outline btn-sm">📥 تصدير CSV</button>');
    csvBtn.onclick = function () {
      UI.csv((isPurch ? 'purchase_' : 'sales_') + doc.no, ['الصنف', 'الكمية', 'الوحدة', 'السعر', 'خصم %', 'الإجمالي'],
        (doc.lines || []).map(function (l) { return [l.productName, l.qty, l.unit || '', l.price, l.disc || 0, l.total]; }));
    };
    acts.appendChild(csvBtn);

    if (!noPost && doc.status === 'معتمد' && ((isPurch && KX.Purchases && KX.Purchases.cancel) || (!isPurch && KX.Sales && KX.Sales.cancel))) {
      const cancelBtn = UI.el('<button class="btn btn-danger-soft btn-sm">⛔ إلغاء المستند (عكس الآثار)</button>');
      cancelBtn.onclick = async function () {
        const ok = await UI.confirm('إلغاء المستند سينشئ قيداً عكسياً ويعيد الكميات للمخزن ويعكس أثر الأرصدة. متابعة؟', { danger: true });
        if (!ok) return;
        if (isPurch) await KX.Purchases.cancel(doc.id);
        else await KX.Sales.cancel(doc.id);
        UI.toast('تم إلغاء المستند وعكس أثره بالكامل', 'success');
        KX.App.navigate('doc_detail', doc.id);
      };
      acts.appendChild(cancelBtn);
    }
    const pt2 = root.querySelector('[data-pt]');
    if (pt2) pt2.onclick = go('partner_detail', partner.id);
  };
  /* ============================================================
     Part 2 of 2: Journal, Voucher, Expense & Full Tabbed Pages
     (Partner, Product, Employee, Treasury, Asset, Check & Vehicle)
     ============================================================ */
  PAGES.journal_detail = async function (root, id) {
    const s = await KX.DB.getSettings();
    const e = await KX.DB.get('journal', id);
    if (!e) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'القيد غير موجود') + '<div style="margin-top:10px;">' + backBtn('journal') + '</div></div>'));
      D.bindBack(root); return;
    }
    root.appendChild(UI.pageHeader('قيد يومية ' + e.no, '📋', 'قيد مزدوج متوازن — لا يُعدل بعد الترحيل، يُعكس فقط', backBtn('journal', 'رجوع لدفتر اليومية')));
    D.bindBack(root);
    const totD = KX.sum(e.lines.map(function (l) { return l.debit; }));
    const totC = KX.sum(e.lines.map(function (l) { return l.credit; }));
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('إجمالي المدين', KX.money(totD), 'c-green') +
      UI.stat('إجمالي الدائن', KX.money(totC), 'c-amber') +
      UI.stat('الحالة', e.reversed ? 'معكوس' : 'مرحّل') +
      UI.stat('التاريخ', KX.dateAr(e.date)) +
      '</div>'));

    root.appendChild(UI.el('<div class="card">' +
      '<div class="card-title">بيانات القيد</div>' + infoTable([
        ['رقم القيد', '<b class="mono">' + KX.esc(e.no) + '</b> &nbsp; ' + (e.reversed ? UI.badge('معكوس', 'red') : UI.badge('مرحّل', 'green'))],
        ['المصدر', KX.esc((KX.Acc.SOURCES || {})[e.source] || e.source || 'يدوي')],
        ['المرجع', '<b class="mono">' + KX.esc(e.ref || '—') + '</b>'],
        ['البيان', KX.esc(e.memo || '—')],
        ['أنشأه', KX.esc(e.createdBy || '—') + ' في ' + KX.dateTimeAr(e.createdAt)]
      ]) + '<div class="flex-row" style="margin-top:12px;gap:8px;" id="jdActions"></div></div>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">سطور القيد</div>' +
      UI.table({
        columns: [
          { label: 'الحساب', fmt: function (v, r) { return '<b class="mono">' + KX.esc(r.code) + '</b> ' + KX.esc(r.name || ''); } },
          { label: 'مدين', fmt: function (v, r) { return r.debit ? '<b class="num">' + KX.fmt(r.debit) + '</b>' : '—'; }, cls: 'num' },
          { label: 'دائن', fmt: function (v, r) { return r.credit ? '<b class="num">' + KX.fmt(r.credit) + '</b>' : '—'; }, cls: 'num' }
        ],
        rows: e.lines,
        foot: ['الإجمالي', '<b class="num">' + KX.fmt(totD) + '</b>', '<b class="num">' + KX.fmt(totC) + '</b>'],
        emptyMsg: 'لا توجد سطور'
      }) + '</div>'));

    const acts = document.getElementById('jdActions');
    const doPrint = function () {
      UI.printDoc('قيد يومية ' + e.no,
        '<table><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th></tr></thead><tbody>' +
        e.lines.map(function (l) { return '<tr><td>' + KX.esc(l.code) + ' ' + KX.esc(l.name || '') + '</td><td>' + (l.debit ? KX.fmt(l.debit) : '—') + '</td><td>' + (l.credit ? KX.fmt(l.credit) : '—') + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td>الإجمالي</td><td>' + KX.fmt(totD) + '</td><td>' + KX.fmt(totC) + '</td></tr></tfoot></table>', { settings: s });
    };
    acts.appendChild(UI.createPrintMenuBtn(doPrint, doPrint));
    const csvBtn = UI.el('<button class="btn btn-outline btn-sm">📥 تصدير CSV</button>');
    csvBtn.onclick = function () {
      UI.csv('journal_' + e.no, ['الحساب', 'كود الحساب', 'مدين', 'دائن'],
        e.lines.map(function (l) { return [l.name || '', l.code, l.debit, l.credit]; }));
    };
    acts.appendChild(csvBtn);

    if (!e.reversed && KX.can('journal')) {
      const revBtn = UI.el('<button class="btn btn-danger-soft btn-sm">↩️ إنشاء قيد عكسي</button>');
      revBtn.onclick = async function () {
        const ok = await UI.confirm('سيتم إنشاء قيد عكسي لهذا القيد وإلغاء أثره. متابعة؟', { danger: true });
        if (!ok) return;
        await KX.Acc.reverse(e.id);
        UI.toast('تم إنشاء القيد العكسي', 'success');
        KX.App.navigate('journal_detail', e.id);
      };
      acts.appendChild(revBtn);
    }
  };

  PAGES.voucher_detail = async function (root, id) {
    const s = await KX.DB.getSettings();
    const v = await KX.DB.get('vouchers', id);
    if (!v) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'السند غير موجود') + '<div style="margin-top:10px;">' + backBtn('vouchers') + '</div></div>'));
      D.bindBack(root); return;
    }
    const isRec = v.kind === 'receipt';
    root.appendChild(UI.pageHeader((isRec ? 'سند قبض ' : 'سند صرف ') + v.no, isRec ? '📥' : '📤',
      isRec ? 'سند تحصيل نقدية مرتبط بقيد محاسبي متوازن' : 'سند صرف نقدية مرتبط بقيد محاسبي متوازن', backBtn('vouchers', 'رجوع للسندات')));
    D.bindBack(root);
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('مبلغ السند', KX.money(v.amount), isRec ? 'c-green' : 'c-amber') +
      UI.stat('الحالة', v.status || 'معتمد') +
      UI.stat('التاريخ', KX.dateAr(v.date)) +
      '</div>'));

    root.appendChild(UI.el('<div class="card">' +
      '<div class="card-title">بيانات السند</div>' + infoTable([
        ['رقم السند', '<b class="mono">' + KX.esc(v.no) + '</b> &nbsp; ' + UI.badge(v.status || 'معتمد', v.status === 'معتمد' ? 'green' : 'red')],
        ['التاريخ', KX.dateAr(v.date)],
        ['الطرف', v.partnerId ? '<button class="btn btn-outline btn-sm" id="vdPt">👤 ' + KX.esc(v.partnerName || '') + ' — فتح تفاصيل الحساب</button>' : KX.esc(v.partnerName || 'طرف عام')],
        ['الخزينة / البنك', v.treasuryId ? '<button class="btn btn-outline btn-sm" id="vdTr">🏦 ' + KX.esc(v.treasuryName || '') + '</button>' : KX.esc(v.treasuryName || '—')],
        ['البيان', KX.esc(v.note || '—')]
      ]) + '<div class="flex-row" style="margin-top:12px;gap:8px;" id="vdActions"></div></div>'));

    const acts = document.getElementById('vdActions');
    const doPrint = function () {
      UI.printDoc((isRec ? 'سند قبض' : 'سند صرف') + ' ' + v.no,
        '<table class="totals" style="width:70%;margin:14px auto;"><tbody>' +
        '<tr><td class="lbl grand">المبلغ</td><td class="grand">' + KX.fmt(v.amount) + ' ' + KX.esc(s.currency) + '</td></tr>' +
        '<tr><td class="lbl">الطرف</td><td>' + KX.esc(v.partnerName || '—') + '</td></tr>' +
        '<tr><td class="lbl">البيان</td><td>' + KX.esc(v.note || '—') + '</td></tr></tbody></table>', { settings: s });
    };
    acts.appendChild(UI.createPrintMenuBtn(doPrint, doPrint));
    const ptBtn = document.getElementById('vdPt');
    if (ptBtn && v.partnerId) ptBtn.onclick = go('partner_detail', v.partnerId);
    const trBtn = document.getElementById('vdTr');
    if (trBtn && v.treasuryId) trBtn.onclick = go('treasury_detail', v.treasuryId);
  };

  /* ============================================================
     TABBED MASTER-DETAIL: Partner (Customer / Supplier)
     ============================================================ */
  PAGES.partner_detail = async function (root, id) {
    const s = await KX.DB.getSettings();
    const p = await KX.DB.get('partners', id);
    if (!p) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'الحساب غير موجود') + '<div style="margin-top:10px;">' + backBtn('customers') + '</div></div>'));
      D.bindBack(root); return;
    }
    const isCust = p.kind === 'customer';
    const backRoute = isCust ? 'customers' : 'suppliers';

    root.appendChild(UI.pageHeader(
      p.name + ' (#' + p.code + ')',
      isCust ? '👥' : '🤝',
      isCust ? 'ملف العميل الشامل — الفواتير، المدفوعات، كشف الحساب، والإجراءات السريعة' : 'ملف المورد الشامل — فواتير الشراء، المدفوعات، وكشف الحساب',
      '<div class="flex-row" style="gap:8px;flex-wrap:wrap;">' +
        '<button class="btn btn-primary btn-sm" id="pdNewDoc">+ ' + (isCust ? 'إنشاء فاتورة بيع' : 'إنشاء فاتورة شراء') + '</button>' +
        '<button class="btn btn-green btn-sm" id="pdNewPay">+ ' + (isCust ? 'تسجيل دفعة / قبض' : 'تسجيل سداد / صرف') + '</button>' +
        '<button class="btn btn-outline btn-sm" id="pdEditTop">✏️ تعديل</button>' +
        backBtn(backRoute, 'رجوع') +
      '</div>'
    ));
    D.bindBack(root);

    document.getElementById('pdNewDoc').onclick = go(isCust ? 'new_invoice' : 'new_purchase');
    document.getElementById('pdNewPay').onclick = go('vouchers');

    const sales = (await KX.DB.byIndex('salesDocs', 'partnerId', p.id)).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    const purchs = (await KX.DB.byIndex('purchases', 'partnerId', p.id)).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    const vchs = (await KX.DB.all('vouchers')).filter(function (v) { return v.partnerId === p.id; }).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    const docs = isCust ? sales : purchs;
    const docsTotal = KX.sum(docs.filter(function (d) { return d.status !== 'ملغي'; }).map(function (d) { return d.totals.total; }));
    const settled = KX.sum(vchs.filter(function (v) { return v.status !== 'ملغي'; }).map(function (v) { return v.amount; }));

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('الرصيد الحالي المتبقي', KX.money(Math.abs(p.balance || 0)), (p.balance || 0) > 0 ? 'c-amber' : 'c-green', (p.balance || 0) > 0 ? (isCust ? 'مستحق على العميل' : 'مستحق للمورد') : 'لا مديونية') +
      UI.stat('إجمالي الفواتير', KX.money(docsTotal), 'c-cyan', docs.length + ' مستند') +
      UI.stat(isCust ? 'إجمالي المدفوعات المحصلة' : 'إجمالي السدادات', KX.money(settled), 'c-green', vchs.length + ' سند') +
      UI.stat('الحد الائتماني', p.creditLimit > 0 ? KX.money(p.creditLimit) : 'غير محدد', 'c-violet') +
      '</div>'));

    async function editPartner() {
      await UI.formModal({
        title: 'تعديل بيانات: ' + p.name,
        fields: [
          { name: 'name', label: 'الاسم / اسم الشركة', type: 'text', required: true, value: p.name },
          { name: 'phone', label: 'الهاتف', type: 'text', value: p.phone || '' },
          { name: 'address', label: 'العنوان', type: 'text', value: p.address || '' },
          { name: 'taxNo', label: 'الرقم الضريبي', type: 'text', value: p.taxNo || '' },
          { name: 'creditLimit', label: 'حد الائتمان', type: 'number', value: p.creditLimit || 0, min: 0 },
          { name: 'active', label: 'الحساب نشط', type: 'checkbox', value: p.active !== false }
        ],
        submitLabel: 'حفظ التعديلات',
        onSubmit: async function (vv) {
          p.name = vv.name; p.phone = vv.phone || ''; p.address = vv.address || '';
          p.taxNo = vv.taxNo || ''; p.creditLimit = Number(vv.creditLimit) || 0; p.active = !!vv.active;
          await KX.DB.put('partners', p);
          UI.toast('تم حفظ التعديلات', 'success');
          KX.App.navigate('partner_detail', p.id);
        }
      });
    }
    document.getElementById('pdEditTop').onclick = editPartner;

    root.appendChild(buildTabbedContainer([
      {
        icon: '📋',
        label: 'التفاصيل والملخص',
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            '<div class="card-title">البيانات الأساسية والتجارية</div>' +
            infoTable([
              ['كود الحساب', '<b class="mono">' + KX.esc(p.code) + '</b> &nbsp; ' + (p.active === false ? UI.badge('موقوف', 'red') : UI.badge('نشط', 'green'))],
              ['الاسم الكامل', '<b>' + KX.esc(p.name) + '</b>'],
              ['رقم الهاتف / واتساب', KX.esc(p.phone || '—')],
              ['البريد الإلكتروني', KX.esc(p.email || '—')],
              ['العنوان', KX.esc(p.address || '—')],
              ['الرقم الضريبي', KX.esc(p.taxNo || '—')],
              ['نقاط الولاء', KX.num(p.loyaltyPts || 0) + ' نقطة'],
              ['تاريخ الإنشاء', KX.dateTimeAr(p.createdAt)]
            ]) +
            '<div class="flex-row" style="margin-top:14px;gap:8px;">' +
              '<button class="btn btn-outline btn-sm" id="pdEditBtn">✏️ تعديل البيانات</button>' +
              '<button class="btn btn-danger-soft btn-sm" id="pdDelBtn">🗑️ حذف الحساب</button>' +
            '</div>' +
          '</div>';
          pane.querySelector('#pdEditBtn').onclick = editPartner;
          pane.querySelector('#pdDelBtn').onclick = async function () {
            if (docs.length || vchs.length) return UI.toast('لا يمكن حذف حساب عليه حركات', 'error');
            if (!(await UI.confirm('حذف الحساب نهائياً؟', { danger: true }))) return;
            await KX.DB.del('partners', p.id);
            UI.toast('تم حذف الحساب', 'success');
            KX.App.navigate(backRoute);
          };
        }
      },
      {
        icon: '🧾',
        label: isCust ? 'الفواتير والمرتجعات' : 'فواتير الشراء والمرتجعات',
        badge: docs.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'النوع', fmt: function (v, r) { return KX.esc(r.kind === 'return' ? 'مرتجع' : (r.kind === 'pos' ? 'نقاط بيع' : 'فاتورة')); } },
                { label: 'الرقم', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
                { label: 'الإجمالي', fmt: function (v, r) { return '<b>' + KX.money(r.totals.total) + '</b>'; }, cls: 'num' },
                { label: 'المدفوع', fmt: function (v, r) { return KX.money(r.paid || 0); }, cls: 'num' },
                { label: 'المتبقي', fmt: function (v, r) { const rm = KX.round2(r.totals.total - (r.paid || 0)); return rm > 0 ? '<b style="color:var(--amber);">' + KX.fmt(rm) + '</b>' : '—'; }, cls: 'num' },
                { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v || 'معتمد', v === 'معتمد' || !v ? 'green' : 'red'); } }
              ],
              rows: docs, emptyMsg: 'لا توجد فواتير مسجلة لهذا الحساب',
              onRow: function (d) { KX.App.navigate('doc_detail', d.id); }
            }) + '</div>';
        }
      },
      {
        icon: '💵',
        label: isCust ? 'المدفوعات وسندات القبض' : 'المدفوعات وسندات الصرف',
        badge: vchs.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'رقم السند', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
                { label: 'الخزينة / البنك', key: 'treasuryName' },
                { label: 'المبلغ', key: 'amount', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
                { label: 'البيان', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } },
                { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v || 'معتمد', v === 'معتمد' || !v ? 'green' : 'red'); } }
              ],
              rows: vchs, emptyMsg: 'لا توجد سندات مسجلة لهذا الحساب',
              onRow: function (v) { KX.App.navigate('voucher_detail', v.id); }
            }) + '</div>';
        }
      },
      {
        icon: '📄',
        label: 'حركة الحساب (كشف تفصيلي)',
        render: async function (pane) {
          pane.innerHTML = '<div class="card" style="padding:30px;text-align:center;">⏳ جارٍ تجهيز حركة الحساب…</div>';
          const stmtRows = await KX.Partners.buildStatement(p.id);
          const tblHtml = UI.table({
            columns: [
              { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
              { label: 'نوع الحركة', key: 'label' },
              { label: 'المرجع', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v || '—') + '</b>'; } },
              { label: 'مدين', key: 'debit', fmt: function (v) { return v ? KX.fmt(v) : '—'; }, cls: 'num' },
              { label: 'دائن', key: 'credit', fmt: function (v) { return v ? KX.fmt(v) : '—'; }, cls: 'num' },
              { label: 'الرصيد التراكمي', key: 'balance', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' }
            ],
            rows: stmtRows, emptyMsg: 'لا توجد حركات مالية'
          });
          pane.innerHTML = '<div class="card">' +
            '<div class="card-title">كشف حساب تفصيلي: ' + KX.esc(p.name) + ' <div id="stmtPrintHost" style="display:flex;gap:8px;"></div></div>' +
            tblHtml +
          '</div>';
          const doPrint = function () { UI.printDoc('كشف حساب: ' + p.name, tblHtml, { settings: s }); };
          pane.querySelector('#stmtPrintHost').appendChild(UI.createPrintMenuBtn(doPrint, doPrint));
          const csvBtn = UI.el('<button class="btn btn-outline btn-sm">📥 تصدير CSV</button>');
          csvBtn.onclick = function () {
            UI.csv('statement_' + p.code, ['التاريخ', 'المستند', 'الرقم', 'مدين', 'دائن', 'الرصيد'],
              stmtRows.map(function (r) { return [r.date, r.label, r.no || '', r.debit || 0, r.credit || 0, r.balance]; }));
          };
          pane.querySelector('#stmtPrintHost').appendChild(csvBtn);
        }
      }
    ]));
  };

  /* ============================================================
     TABBED MASTER-DETAIL: Product
     ============================================================ */
  PAGES.product_detail = async function (root, id) {
    const pr = await KX.DB.get('products', id);
    if (!pr) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'الصنف غير موجود') + '<div style="margin-top:10px;">' + backBtn('products') + '</div></div>'));
      D.bindBack(root); return;
    }
    root.appendChild(UI.pageHeader(pr.name + ' (' + pr.code + ')', '📦', 'ملف الصنف الكامل — الأرصدة، كارت الصنف، المبيعات والمشتريات', backBtn('products', 'رجوع للأصناف')));
    D.bindBack(root);

    const moves = (await KX.DB.byIndex('stockMoves', 'productId', pr.id)).sort(function (a, b) { return (a.date + a.id).localeCompare(b.date + b.id); });
    const whs = await KX.DB.all('warehouses');
    const cats = await KX.DB.all('categories');
    const cat = cats.find(function (c) { return c.id === pr.categoryId; });

    const salesAll = await KX.DB.all('salesDocs');
    const purchAll = await KX.DB.all('purchases');
    const itsSales = [];
    salesAll.forEach(function (d) {
      (d.lines || []).forEach(function (l) { if (l.productId === pr.id) itsSales.push({ doc: d, line: l }); });
    });
    const itsPurch = [];
    purchAll.forEach(function (d) {
      (d.lines || []).forEach(function (l) { if (l.productId === pr.id) itsPurch.push({ doc: d, line: l }); });
    });

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('الرصيد الحالي', KX.fmt(pr.qtyAll || 0) + ' ' + KX.esc(pr.unit || ''), (pr.qtyAll || 0) <= (pr.minQty || 0) ? 'c-amber' : 'c-green') +
      UI.stat('متوسط التكلفة (WAC)', KX.money(pr.cost)) +
      UI.stat('سعر البيع', KX.money(pr.price), 'c-cyan') +
      UI.stat('قيمة المخزون', KX.money(KX.round2((pr.qtyAll || 0) * (pr.cost || 0))), 'c-green') +
      '</div>'));

    const levels = whs.map(function (w) {
      const q = Number((pr.qty || {})[w.id]) || 0;
      return { name: w.name, qty: q };
    });

    root.appendChild(buildTabbedContainer([
      {
        icon: '📋',
        label: 'التفاصيل وأرصدة المخازن',
        render: function (pane) {
          pane.innerHTML =
            '<div class="card" style="margin-bottom:14px;"><div class="card-title">بيانات الصنف</div>' +
              infoTable([
                ['الكود', '<b class="mono">' + KX.esc(pr.code) + '</b>'],
                ['الفئة', KX.esc(cat ? cat.name : '—')],
                ['الوحدة', KX.esc(pr.unit || 'قطعة')],
                ['حد الطلب', KX.fmt(pr.minQty || 0)],
                ['الباركود', KX.esc(pr.barcode || '—')]
              ]) +
            '</div>' +
            '<div class="card"><div class="card-title">توزيع الأرصدة على المخازن</div>' +
              UI.table({
                columns: [
                  { label: 'المخزن', key: 'name' },
                  { label: 'الكمية', fmt: function (v, r) { return '<b>' + KX.fmt(r.qty) + '</b> ' + KX.esc(pr.unit || ''); }, cls: 'num' },
                  { label: 'القيمة', fmt: function (v, r) { return KX.money(KX.round2(r.qty * (pr.cost || 0))); }, cls: 'num' }
                ],
                rows: levels, emptyMsg: 'لا توجد مخازن'
              }) +
            '</div>';
        }
      },
      {
        icon: '🧾',
        label: 'كارت الصنف',
        badge: moves.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'النوع', fmt: function (v, r) { return KX.esc(MOVE_LABEL[r.kind] || r.kind); } },
                { label: 'الاتجاه', fmt: function (v, r) { return r.dir === 'in' ? UI.badge('وارد ⬆️', 'green') : UI.badge('منصرف ⬇️', 'amber'); } },
                { label: 'الكمية', key: 'qty', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
                { label: 'الرصيد بعد', key: 'balanceAfter', fmt: function (v) { return '<b>' + KX.fmt(v) + '</b>'; }, cls: 'num' },
                { label: 'المرجع', key: 'ref', fmt: function (v) { return '<b class="mono">' + KX.esc(v || '—') + '</b>'; } }
              ],
              rows: moves.slice().reverse(), emptyMsg: 'لا توجد حركات',
              onRow: function (m) { KX.App.navigate('stock_voucher_detail', m.refId || ('ref~' + (m.ref || m.id))); }
            }) + '</div>';
        }
      },
      {
        icon: '📤',
        label: 'مبيعات الصنف',
        badge: itsSales.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', fmt: function (v, r) { return KX.dateAr(r.doc.date); } },
                { label: 'الفاتورة', fmt: function (v, r) { return '<b class="mono">' + KX.esc(r.doc.no) + '</b>'; } },
                { label: 'العميل', fmt: function (v, r) { return KX.esc(r.doc.partnerName || '—'); } },
                { label: 'الكمية', fmt: function (v, r) { return KX.fmt(r.line.qty); }, cls: 'num' },
                { label: 'الإجمالي', fmt: function (v, r) { return '<b>' + KX.money(r.line.total) + '</b>'; }, cls: 'num' }
              ],
              rows: itsSales, emptyMsg: 'لم يُبع هذا الصنف بعد',
              onRow: function (x) { KX.App.navigate('doc_detail', x.doc.id); }
            }) + '</div>';
        }
      },
      {
        icon: '📥',
        label: 'مشتريات الصنف',
        badge: itsPurch.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', fmt: function (v, r) { return KX.dateAr(r.doc.date); } },
                { label: 'الفاتورة', fmt: function (v, r) { return '<b class="mono">' + KX.esc(r.doc.no) + '</b>'; } },
                { label: 'المورد', fmt: function (v, r) { return KX.esc(r.doc.partnerName || '—'); } },
                { label: 'الكمية', fmt: function (v, r) { return KX.fmt(r.line.qty); }, cls: 'num' },
                { label: 'الإجمالي', fmt: function (v, r) { return '<b>' + KX.money(r.line.total) + '</b>'; }, cls: 'num' }
              ],
              rows: itsPurch, emptyMsg: 'لم يُشترَ هذا الصنف بعد',
              onRow: function (x) { KX.App.navigate('doc_detail', x.doc.id); }
            }) + '</div>';
        }
      }
    ]));
  };

  /* ============================================================
     TABBED MASTER-DETAIL: Employee
     ============================================================ */
  PAGES.employee_detail = async function (root, id) {
    const em = await KX.DB.get('employees', id);
    if (!em) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'ملف الموظف غير موجود') + '<div style="margin-top:10px;">' + backBtn('employees') + '</div></div>'));
      D.bindBack(root); return;
    }
    root.appendChild(UI.pageHeader(em.name + ' (' + em.code + ')', '👔', 'ملف الموظف الشامل — البيانات، الحضور، والإجازات', backBtn('employees', 'رجوع للموظفين')));
    D.bindBack(root);

    const att = (await KX.DB.byIndex('attendance', 'employeeId', em.id)).sort(function (a, b) { return b.date.localeCompare(a.date); });
    const lvs = (await KX.DB.byIndex('leaves', 'employeeId', em.id)).sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
    const gross = (em.basic || 0) + (em.housing || 0) + (em.transport || 0);

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('الراتب الأساسي', KX.money(em.basic), 'c-cyan') +
      UI.stat('البدلات', KX.money((em.housing || 0) + (em.transport || 0))) +
      UI.stat('الإجمالي الشهري', KX.money(gross), 'c-green') +
      UI.stat('أيام الحضور', KX.num(att.filter(function (r) { return r.status === 'حاضر'; }).length), 'c-green') +
      '</div>'));

    root.appendChild(buildTabbedContainer([
      {
        icon: '👔',
        label: 'بيانات الموظف والراتب',
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            infoTable([
              ['الكود', '<b class="mono">' + KX.esc(em.code) + '</b>'],
              ['القسم', KX.esc(em.dept || '—')],
              ['المسمى الوظيفي', KX.esc(em.jobTitle || '—')],
              ['تاريخ التعيين', KX.dateAr(em.hireDate)],
              ['الهاتف', KX.esc(em.phone || '—')],
              ['الرقم التأميني', KX.esc(em.insuranceNo || '—')]
            ]) + '</div>';
        }
      },
      {
        icon: '🕒',
        label: 'سجل الحضور والانصراف',
        badge: att.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v, v === 'حاضر' ? 'green' : 'amber'); } },
                { label: 'الحضور', key: 'checkIn', fmt: function (v) { return v || '—'; } },
                { label: 'الانصراف', key: 'checkOut', fmt: function (v) { return v || '—'; } }
              ],
              rows: att, emptyMsg: 'لا توجد سجلات حضور'
            }) + '</div>';
        }
      },
      {
        icon: '🌴',
        label: 'الإجازات',
        badge: lvs.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'النوع', key: 'type', fmt: function (v) { return UI.badge(v, 'blue'); } },
                { label: 'من', key: 'from', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'إلى', key: 'to', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'الأيام', key: 'days', fmt: function (v) { return KX.num(v); }, cls: 'num' }
              ],
              rows: lvs, emptyMsg: 'لا توجد إجازات مسجلة'
            }) + '</div>';
        }
      }
    ]));
  };

  /* ============================================================
     TABBED MASTER-DETAIL: Treasury / Bank Account (Same Tab Page)
     ============================================================ */
  PAGES.treasury_detail = async function (root, id) {
    const s = await KX.DB.getSettings();
    const tr = await KX.DB.get('treasuries', id);
    if (!tr) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'الخزينة أو الحساب البنكي غير موجود') + '<div style="margin-top:10px;">' + backBtn('treasuries', 'رجوع للخزائن') + '</div></div>'));
      D.bindBack(root); return;
    }

    const baseCur = KX.currency();
    const trCur = tr.currency || baseCur;
    const isBank = tr.kind === 'bank';

    root.appendChild(UI.pageHeader(
      tr.name + ' (' + tr.code + ')',
      isBank ? '🏦' : '💵',
      (isBank ? 'حساب بنكي بعملة ' : 'خزينة / محفظة بعملة ') + trCur + ' — كشف الحركة والعمليات والبيانات',
      '<div class="flex-row" style="gap:8px;flex-wrap:wrap;">' +
        '<button class="btn btn-green btn-sm" id="tdVouchers">+ سند قبض / صرف</button>' +
        '<button class="btn btn-primary btn-sm" id="tdTransfer">💱 تحويل سيولة</button>' +
        backBtn('treasuries', 'رجوع') +
      '</div>'
    ));
    D.bindBack(root);

    document.getElementById('tdVouchers').onclick = go('vouchers');
    document.getElementById('tdTransfer').onclick = go('treasury_transfers');

    const journals = await KX.DB.all('journal');
    const moves = [];
    journals.forEach(function (j) {
      (j.lines || []).forEach(function (ln) {
        if (ln.code === tr.accountCode) {
          moves.push({
            id: j.id,
            date: j.date,
            ref: j.ref || j.no || '—',
            memo: j.memo || '—',
            debit: Number(ln.debit || 0),
            credit: Number(ln.credit || 0),
            createdAt: j.createdAt || j.date
          });
        }
      });
    });

    moves.sort(function (a, b) { return (a.date + a.createdAt).localeCompare(b.date + b.createdAt); });
    let running = 0;
    const rowsWithBal = moves.map(function (m) {
      running = KX.round2(running + m.debit - m.credit);
      return Object.assign({}, m, { running: running });
    });

    const totIn = KX.sum(moves.map(function (m) { return m.debit; }));
    const totOut = KX.sum(moves.map(function (m) { return m.credit; }));
    const vchs = (await KX.DB.all('vouchers')).filter(function (v) { return v.treasuryId === tr.id; });

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('الرصيد الفعلي الحالي', KX.fmt(tr.balance) + ' ' + trCur, 'c-cyan', trCur !== baseCur ? '≈ ' + KX.money(KX.round2(tr.balance * (tr.rate || 1))) : 'حساب: ' + tr.accountCode) +
      UI.stat('إجمالي الوارد (+)', KX.money(totIn), 'c-green', moves.length + ' حركة') +
      UI.stat('إجمالي الصادر (-)', KX.money(totOut), 'c-red') +
      UI.stat('السندات المرتبطة', KX.num(vchs.length), 'c-violet') +
    '</div>'));

    root.appendChild(buildTabbedContainer([
      {
        icon: '📊',
        label: 'كشف الحركة والقيود',
        badge: moves.length,
        render: function (pane) {
          const tblHtml = UI.table({
            columns: [
              { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
              { label: 'المرجع', key: 'ref', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
              { label: 'البيان', key: 'memo', fmt: function (v) { return KX.esc(v); } },
              { label: 'وارد (+)', key: 'debit', fmt: function (v) { return v > 0 ? '<b style="color:var(--green);">' + KX.money(v) + '</b>' : '—'; }, cls: 'num' },
              { label: 'صادر (-)', key: 'credit', fmt: function (v) { return v > 0 ? '<b style="color:var(--red);">' + KX.money(v) + '</b>' : '—'; }, cls: 'num' },
              { label: 'الرصيد التراكمي', key: 'running', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' }
            ],
            rows: rowsWithBal.slice().reverse(),
            emptyMsg: 'لا توجد حركات مسجلة على هذا الحساب حتى الآن',
            onRow: function (r) { KX.App.navigate('journal_detail', r.id); }
          });

          pane.innerHTML = '<div class="card">' +
            '<div class="card-title">كشف حركة: ' + KX.esc(tr.name) + ' <div id="trPrintHost" style="display:flex;gap:8px;"></div></div>' +
            tblHtml +
          '</div>';

          const doPrint = function () { UI.printDoc('كشف حركة: ' + tr.name + ' (' + tr.accountCode + ')', tblHtml, { settings: s }); };
          pane.querySelector('#trPrintHost').appendChild(UI.createPrintMenuBtn(doPrint, doPrint));
          const csvBtn = UI.el('<button class="btn btn-outline btn-sm">📥 تصدير CSV</button>');
          csvBtn.onclick = function () {
            UI.csv('treasury_' + tr.code, ['التاريخ', 'المرجع', 'البيان', 'وارد', 'صادر', 'الرصيد'],
              rowsWithBal.map(function (r) { return [r.date, r.ref, r.memo, r.debit, r.credit, r.running]; }));
          };
          pane.querySelector('#trPrintHost').appendChild(csvBtn);
        }
      },
      {
        icon: '🧾',
        label: 'سندات القبض والصرف',
        badge: vchs.length,
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            UI.table({
              columns: [
                { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
                { label: 'رقم السند', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
                { label: 'النوع', key: 'kind', fmt: function (v) { return v === 'receipt' ? UI.badge('قبض', 'green') : UI.badge('صرف', 'amber'); } },
                { label: 'الطرف', key: 'partnerName', fmt: function (v) { return KX.esc(v || '—'); } },
                { label: 'المبلغ', key: 'amount', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' }
              ],
              rows: vchs,
              emptyMsg: 'لا توجد سندات على هذه الخزينة',
              onRow: function (v) { KX.App.navigate('voucher_detail', v.id); }
            }) + '</div>';
        }
      },
      {
        icon: '⚙️',
        label: 'بيانات الحساب والعملة',
        render: function (pane) {
          pane.innerHTML = '<div class="card">' +
            infoTable([
              ['كود الخزينة / الحساب', '<b class="mono">' + KX.esc(tr.code) + '</b>'],
              ['الاسم', '<b>' + KX.esc(tr.name) + '</b>'],
              ['النوع', isBank ? 'حساب بنكي' : 'خزينة نقدية / محفظة'],
              ['العملة', '<b>' + KX.esc(trCur) + '</b> (سعر الصرف: ' + (tr.rate || 1) + ')'],
              ['الحساب المحاسبي بدليل الحسابات', '<b class="mono">' + KX.esc(tr.accountCode) + '</b>'],
              ['اسم البنك / الفرع', KX.esc(tr.bank || '—')],
              ['رقم الحساب / IBAN', KX.esc(tr.iban || '—')]
            ]) + '</div>';
        }
      }
    ]));
  };

  /* ============================================================
     Expense, Fixed Asset, Check & Fleet Vehicle Detail Pages
     ============================================================ */
  PAGES.expense_detail = async function (root, id) {
    const s = await KX.DB.getSettings();
    const ex = await KX.DB.get('expenses', id);
    if (!ex) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'المصروف غير موجود') + '<div style="margin-top:10px;">' + backBtn('expenses') + '</div></div>'));
      D.bindBack(root); return;
    }
    root.appendChild(UI.pageHeader('مصروف ' + ex.no, '💸', 'مصروف تشغيلي مرتبط بقيد صرف تلقائي', backBtn('expenses', 'رجوع للمصروفات')));
    D.bindBack(root);
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('المبلغ', KX.money(ex.amount), 'c-red') +
      UI.stat('التاريخ', KX.dateAr(ex.date)) +
      '</div>'));
    root.appendChild(UI.el('<div class="card">' +
      infoTable([
        ['الرقم', '<b class="mono">' + KX.esc(ex.no) + '</b>'],
        ['التاريخ', KX.dateAr(ex.date)],
        ['الحساب', '<b class="mono">' + KX.esc(ex.accCode) + '</b> ' + KX.esc(ex.accName || '')],
        ['المستفيد', KX.esc(ex.beneficiary || '—')],
        ['الخزينة', KX.esc(ex.treasuryName || '—')],
        ['البيان', KX.esc(ex.note || '—')]
      ]) + '<div class="flex-row" style="margin-top:12px;gap:8px;" id="edActions"></div></div>'));
    const acts = document.getElementById('edActions');
    const doPrint = function () {
      UI.printDoc('إيصال مصروف ' + ex.no,
        '<table class="totals" style="width:70%;margin:14px auto;"><tbody>' +
        '<tr><td class="lbl grand">المبلغ</td><td class="grand">' + KX.fmt(ex.amount) + ' ' + KX.esc(s.currency) + '</td></tr>' +
        '<tr><td class="lbl">المستفيد</td><td>' + KX.esc(ex.beneficiary || '—') + '</td></tr>' +
        '<tr><td class="lbl">البيان</td><td>' + KX.esc(ex.note || '—') + '</td></tr></tbody></table>', { settings: s });
    };
    acts.appendChild(UI.createPrintMenuBtn(doPrint, doPrint));
  };

  PAGES.asset_detail = async function (root, id) {
    const as = await KX.DB.get('assets', id);
    if (!as) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'الأصل غير موجود') + '<div style="margin-top:10px;">' + backBtn('assets') + '</div></div>'));
      D.bindBack(root); return;
    }
    const netBook = KX.round2(as.cost - as.accDep);
    root.appendChild(UI.pageHeader(as.name + ' (' + as.code + ')', '🏗️', 'ملف الأصل الثابت والقيمة الدفترية والإهلاك', backBtn('assets', 'رجوع للأصول')));
    D.bindBack(root);
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('تكلفة الشراء', KX.money(as.cost), 'c-cyan') +
      UI.stat('مجمع الإهلاك', KX.money(as.accDep), 'c-amber') +
      UI.stat('صافي القيمة الدفترية', KX.money(netBook), 'c-green') +
      UI.stat('القسط الشهري', KX.money(as.monthlyDep), 'c-violet') +
      '</div>'));
    root.appendChild(UI.el('<div class="card">' + infoTable([
      ['كود الأصل', '<b class="mono">' + KX.esc(as.code) + '</b>'],
      ['اسم الأصل', '<b>' + KX.esc(as.name) + '</b>'],
      ['تاريخ الشراء', KX.dateAr(as.date)],
      ['العمر الإنتاجي', KX.num(as.lifeMonths) + ' شهر'],
      ['آخر شهر إهلاك مرحّل', KX.esc(as.lastDepMonth || 'لم يُرحّل بعد')]
    ]) + '</div>'));
  };

  PAGES.check_detail = async function (root, id) {
    const chk = await KX.DB.get('checks', id);
    if (!chk) {
      root.appendChild(UI.el('<div class="card">' + UI.empty('🤷', 'الشيك غير موجود') + '<div style="margin-top:10px;">' + backBtn('checks') + '</div></div>'));
      D.bindBack(root); return;
    }
    root.appendChild(UI.pageHeader('شيك رقم ' + chk.checkNo, '📑', 'تفاصيل الشيك وحالة التحصيل والبنك', backBtn('checks', 'رجوع للشيكات')));
    D.bindBack(root);
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('مبلغ الشيك', KX.money(chk.amount), 'c-cyan') +
      UI.stat('النوع', chk.kind === 'in' ? 'وارد (قبض)' : 'صادر (دفع)', chk.kind === 'in' ? 'c-green' : 'c-amber') +
      UI.stat('تاريخ الاستحقاق', KX.dateAr(chk.dueDate)) +
      '</div>'));
    root.appendChild(UI.el('<div class="card">' + infoTable([
      ['رقم الشيك', '<b class="mono">' + KX.esc(chk.checkNo) + '</b>'],
      ['الطرف', KX.esc(chk.partnerName || '—')],
      ['البنك المسحوب عليه', KX.esc(chk.bankName || '—')],
      ['الحالة', chk.status === 'cleared' ? UI.badge('محصّل / مسدد', 'green') : (chk.status === 'bounced' ? UI.badge('مرتد', 'red') : UI.badge('تحت التحصيل', 'amber'))]
    ]) + '</div>'));
  };
})();
