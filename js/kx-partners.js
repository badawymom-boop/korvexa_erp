/* ============================================================================
   Korvexa Cloud ERP v14.0 — Production Partners (Customers & Suppliers)
   Full Replacement: Syncs Partners & Balances directly with Supabase PostgreSQL
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* Shared statement builder: collects postings for a partner. */
  async function buildStatement(partnerId) {
    const id = typeof partnerId === 'object' ? partnerId.id : partnerId;
    const sales = (await KX.DB.byIndex('salesDocs', 'partnerId', id)).filter(function (d) { return d.status !== 'ملغي'; });
    const purchases = (await KX.DB.byIndex('purchases', 'partnerId', id)).filter(function (d) { return d.status !== 'ملغي'; });
    const vouchers = (await KX.DB.all('vouchers')).filter(function (v) { return v.partnerId === id && v.status !== 'ملغي'; });
    const rows = [];
    sales.forEach(function (d) {
      const tot = (d.totals && d.totals.total) || d.total || 0;
      rows.push({
        date: d.date,
        kind: 'sale',
        label: ({ invoice: 'فاتورة مبيعات', pos: 'فاتورة نقاط بيع', order: 'أمر بيع', quote: 'عرض سعر', return: 'مرتجع مبيعات' })[d.kind] || d.kind,
        no: d.no,
        debit: d.kind === 'return' ? 0 : tot,
        credit: d.kind === 'return' ? tot : 0,
        ref: d.id,
        payType: d.payType
      });
    });
    purchases.forEach(function (d) {
      const tot = (d.totals && d.totals.total) || d.total || 0;
      rows.push({
        date: d.date,
        kind: 'purchase',
        label: d.kind === 'return' ? 'مرتجع شراء' : 'فاتورة شراء',
        no: d.no,
        debit: d.kind === 'return' ? tot : 0,
        credit: d.kind === 'return' ? 0 : tot,
        ref: d.id
      });
    });
    vouchers.forEach(function (v) {
      rows.push({
        date: v.date,
        kind: 'voucher',
        label: v.kind === 'receipt' ? 'سند قبض' : 'سند صرف',
        no: v.no,
        debit: v.kind === 'payment' ? v.amount : 0,
        credit: v.kind === 'receipt' ? v.amount : 0,
        ref: v.id
      });
    });
    rows.sort(function (a, b) { return (a.date + (a.no || '')).localeCompare(b.date + (b.no || '')); });
    let bal = 0;
    rows.forEach(function (r) { bal += (r.debit || 0) - (r.credit || 0); r.balance = KX.round2(bal); });
    return rows;
  }

  function statementView(root, partner, rows, settings) {
    let html = '<div class="kpi-row">' +
      UI.stat('الرصيد الحالي', KX.money(Math.abs(partner.balance || 0)), (partner.balance || 0) > 0 ? 'c-amber' : 'c-green', (partner.balance || 0) > 0 ? (partner.kind === 'customer' ? 'مستحق على العميل' : 'مستحق للمورد') : 'لا مديونية') +
      '</div>' + UI.table({
        columns: [
          { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'المستند', fmt: function (r) { return KX.esc(r.label) + ' <b class="mono">' + KX.esc(r.no || '') + '</b>'; } },
          { label: 'مدين', fmt: function (r) { return r.debit > 0 ? '<b class="num">' + KX.fmt(r.debit) + '</b>' : '—'; }, cls: 'num' },
          { label: 'دائن', fmt: function (r) { return r.credit > 0 ? '<b class="num">' + KX.fmt(r.credit) + '</b>' : '—'; }, cls: 'num' },
          { label: 'الرصيد', key: 'balance', fmt: function (v) { return '<b class="num">' + KX.fmt(Math.abs(v)) + '</b>'; }, cls: 'num' }
        ],
        rows: rows, emptyMsg: 'لا توجد حركات على هذا الحساب بعد'
      });
    const card = UI.el('<div class="card">' + html + '<div id="stActions" style="margin-top:12px;"></div></div>');
    root.appendChild(card);
    card.querySelector('#stActions').appendChild(UI.reportBar(
      function () {
        UI.csv('statement_' + partner.code, ['التاريخ', 'المستند', 'الرقم', 'مدين', 'دائن', 'الرصيد'],
          rows.map(function (r) { return [r.date, r.label, r.no || '', r.debit || 0, r.credit || 0, r.balance]; }));
      },
      function () {
        UI.printDoc('كشف حساب — ' + partner.name, '<div class="meta"><span>الكود: <b>' + KX.esc(partner.code) + '</b></span><span>الهاتف: <b>' + KX.esc(partner.phone || '—') + '</b></span><span>تاريخ الكشف: <b>' + KX.dateAr(KX.today()) + '</b></span></div>' +
          '<table><thead><tr><th>التاريخ</th><th>المستند</th><th>مدين</th><th>دائن</th><th>الرصيد</th></tr></thead><tbody>' +
          rows.map(function (r) { return '<tr><td>' + r.date + '</td><td>' + KX.esc(r.label) + ' ' + KX.esc(r.no || '') + '</td><td>' + (r.debit > 0 ? KX.fmt(r.debit) : '—') + '</td><td>' + (r.credit > 0 ? KX.fmt(r.credit) : '—') + '</td><td>' + KX.fmt(r.balance) + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td colspan="4">الرصيد النهائي</td><td>' + KX.fmt(Math.abs(partner.balance || 0)) + '</td></tr></tfoot></table>', { settings: settings });
      }
    ));
  }

  /* ============================================================
     PAGE: Customers / Suppliers (kind parameterized)
     ============================================================ */
  function partnersPage(kind, meta) {
    return async function (root) {
      const s = await KX.DB.getSettings();
      const rows = (await KX.DB.byIndex('partners', 'kind', kind)).sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });

      root.appendChild(UI.pageHeader(meta.title, meta.icon, meta.desc,
        '<button class="btn btn-primary" id="ptAdd">+ إضافة ' + meta.single + '</button>'));

      const overdue = rows.filter(function (p) { return (p.balance || 0) > 0; });
      root.appendChild(UI.el('<div class="kpi-row">' +
        UI.stat('عدد ' + meta.plural, KX.num(rows.length)) +
        UI.stat(kind === 'customer' ? 'إجمالي المديونية (على العملاء)' : 'إجمالي المستحق للموردين', KX.money(KX.sum(overdue.map(function (p) { return p.balance; }))), kind === 'customer' ? 'c-amber' : 'c-cyan', overdue.length + ' حساب به رصيد') +
        '</div>'));

      const card = UI.el('<div class="card"><div class="filters">' +
        '<div class="form-group" style="min-width:230px;"><label>بحث</label><input class="form-control" id="ptSearch" placeholder="الاسم / الهاتف / الكود"></div>' +
        '</div><div id="ptTable"></div></div>');
      root.appendChild(card);

      function render() {
        const q = (document.getElementById('ptSearch').value || '').trim().toLowerCase();
        const list = rows.filter(function (p) { return !q || (p.name + ' ' + (p.phone || '') + ' ' + p.code).toLowerCase().includes(q); });
        document.getElementById('ptTable').innerHTML = UI.table({
          columns: [
            { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
            { label: 'الاسم', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b>' + (r.taxNo ? '<div class="form-hint">ض.ق.م: ' + KX.esc(r.taxNo) + '</div>' : ''); } },
            { label: 'الهاتف', key: 'phone', fmt: function (v) { return KX.esc(v || '—'); } },
            { label: 'العنوان', key: 'address', fmt: function (v) { return KX.esc(v || '—'); } },
            { label: 'الرصيد', fmt: function (v, r) { const b = r.balance || 0; return '<b class="num" style="color:' + (b > 0 ? 'var(--amber)' : 'var(--green)') + ';">' + KX.fmt(Math.abs(b)) + '</b>'; }, cls: 'num' },
            { label: 'الحالة', fmt: function (v, r) { return r.active === false ? UI.badge('موقوف', 'red') : UI.badge('نشط', 'green'); } },
            { label: 'إجراء', fmt: function (v, r) { return '<button class="btn btn-outline btn-sm" data-st="' + r.id + '">📄 كشف حساب</button> <button class="btn btn-danger-soft btn-sm" data-del="' + r.id + '">حذف</button>'; } }
          ],
          rows: list, emptyMsg: 'لا توجد بيانات — أضف أول ' + meta.single,
          onRow: function (p) { KX.App.navigate('partner_detail', p.id); }
        });
        root.querySelectorAll('[data-st]').forEach(function (b) {
          b.onclick = function (e) {
            e.stopPropagation();
            KX.App.navigate(kind === 'customer' ? 'customer_statement' : 'supplier_statement', b.getAttribute('data-st'));
          };
        });
        root.querySelectorAll('[data-del]').forEach(function (b) {
          b.onclick = async function (e) {
            e.stopPropagation();
            const ok = await UI.confirm('حذف الحساب؟ سيتم فقدان رصيده الظاهر.', { danger: true });
            if (!ok) return;
            const delId = b.getAttribute('data-del');
            await KX.DB.del('partners', delId);
            if (KX.Cloud && KX.Cloud.getTenantId && KX.Cloud.getTenantId() && delId.length === 36) {
              KX.Cloud.table('partners').remove('?id=eq.' + delId).catch(function () {});
            }
            UI.toast('تم الحذف', 'success');
            KX.App.navigate(kind === 'customer' ? 'customers' : 'suppliers');
          };
        });
      }
      document.getElementById('ptSearch').oninput = render;
      render();

      document.getElementById('ptAdd').onclick = async function () {
        await UI.formModal({
          title: 'إضافة ' + meta.single,
          fields: [
            { name: 'name', label: 'الاسم / اسم الشركة', type: 'text', required: true },
            { name: 'phone', label: 'الهاتف', type: 'text' },
            { name: 'email', label: 'البريد الإلكتروني', type: 'email' },
            { name: 'address', label: 'العنوان', type: 'text' },
            { name: 'taxNo', label: 'الرقم الضريبي', type: 'text' },
            { name: 'creditLimit', label: 'حد الائتمان (عملاء)', type: 'number', value: kind === 'customer' ? 0 : undefined, min: 0 }
          ],
          submitLabel: 'حفظ ومزامنة',
          onSubmit: async function (v) {
            const seq = await KX.DB.nextNo(kind === 'customer' ? 'customer' : 'supplier');
            const code = (kind === 'customer' ? 'C-' : 'S-') + String(100 + seq - 1);
            let recordId = KX.uid('pt');

            // Sync directly to Supabase PostgreSQL `partners` table
            if (KX.Cloud && KX.Cloud.getTenantId && KX.Cloud.getTenantId()) {
              try {
                const inserted = await KX.Cloud.table('partners').insert([{
                  tenant_id: KX.Cloud.getTenantId(),
                  code: code,
                  name: v.name.trim(),
                  type: kind,
                  phone: v.phone || '',
                  email: v.email || '',
                  tax_number: v.taxNo || '',
                  address: v.address || '',
                  currency_code: s.currency || 'EGP',
                  balance: 0
                }]);
                if (inserted && inserted[0] && inserted[0].id) {
                  recordId = inserted[0].id;
                }
              } catch (err) {
                console.warn('[Cloud Partner Sync]', err.message);
              }
            }

            await KX.DB.put('partners', {
              id: recordId,
              kind: kind,
              code: code,
              name: v.name.trim(),
              phone: v.phone || '',
              email: v.email || '',
              address: v.address || '',
              taxNo: v.taxNo || '',
              creditLimit: Number(v.creditLimit) || 0,
              balance: 0,
              active: true,
              createdAt: KX.now()
            });
            await KX.DB.audit('partner_create', (kind === 'customer' ? 'عميل: ' : 'مورد: ') + v.name);
            UI.toast('تم حفظ بيانات ' + meta.single + ' ومزامنتها سحابياً', 'success');
            KX.App.navigate(kind === 'customer' ? 'customers' : 'suppliers');
          }
        });
      };
    };
  }

  PAGES.customers = partnersPage('customer', { title: 'العملاء', icon: '👥', desc: 'قاعدة بيانات العملاء مع الأرصدة وحدود الائتمان', single: 'عميل', plural: 'العملاء' });
  PAGES.suppliers = partnersPage('supplier', { title: 'الموردون', icon: '🤝', desc: 'قاعدة بيانات الموردين مع المستحقات', single: 'مورد', plural: 'الموردين' });

  /* ============================================================
     Statements
     ============================================================ */
  PAGES.customer_statement = async function (root, presetId) { return statementPage(root, 'customer', 'كشف حساب عميل تفصيلي', '📄', presetId); };
  PAGES.supplier_statement = async function (root, presetId) { return statementPage(root, 'supplier', 'كشف حساب مورد تفصيلي', '📄', presetId); };

  async function statementPage(root, kind, title, icon, presetId) {
    const s = await KX.DB.getSettings();
    const list = (await KX.DB.byIndex('partners', 'kind', kind)).sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    root.appendChild(UI.pageHeader(title, icon, 'جميع الحركات (فواتير، مرتجعات، سندات) مع الرصيد التراكمي'));

    const card = UI.el('<div class="card"><div class="filters">' +
      '<div class="form-group" style="min-width:240px;"><label>' + (kind === 'customer' ? 'العميل' : 'المورد') + ' *</label><select class="form-control" id="stP">' +
      '<option value="">— اختر —</option>' + list.map(function (p) { return '<option value="' + p.id + '"' + (p.id === presetId ? ' selected' : '') + '>' + KX.esc(p.name) + ' (' + p.code + ')</option>'; }).join('') +
      '</select></div><div class="form-group"><button class="btn btn-primary" id="stGo">عرض الكشف</button></div></div><div id="stOut"></div></div>');
    root.appendChild(card);
    document.getElementById('stGo').onclick = load;
    if (presetId) load();

    async function load() {
      const pid = document.getElementById('stP').value;
      const out = document.getElementById('stOut');
      if (!pid) { out.innerHTML = UI.empty('👇', 'اختر الحساب ثم اضغط عرض الكشف'); return; }
      const p = await KX.DB.get('partners', pid);
      const rows = await buildStatement(p);
      out.innerHTML = '';
      statementView(out, p, rows, s);
    }
  }

  KX.Partners = { buildStatement: buildStatement };
})();
