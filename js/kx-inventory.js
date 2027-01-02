/* ============================================================================
   Korvexa Cloud ERP v19.9 — Enterprise Inventory, WAC Costing & BI Analytics
   Full Replacement (Part 1 of 2):
   - Interactive Analytics Button (📊) in Products & Stock Levels
   - Smart Row Action Dropdown Menu (•••) with Edit Product, Stock Card, Quick Adjust & Delete
   - Collapsible Standard Search/Filter/Sort Bar (UI.filterBar) & Numeric Pagination (UI.pagination)
   - Auto-syncs Products, Stock Qty & WAC Cost to PostgreSQL
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const Inv = (KX.Inventory = {});
  const PAGES = KX.pages;
  const UI = KX.UI;
  const MOVE_KIND = {
    open: 'رصيد افتتاحي', purchase: 'شراء', sale: 'صرف بيع', sret: 'مرتجع بيع',
    pret: 'مرتجع شراء', transfer_out: 'تحويل صادر', transfer_in: 'تحويل وارد',
    adjust_in: 'جرد زيادة', adjust_out: 'جرد عجز'
  };

  /* Helper to sync product stock & WAC cost to Supabase `products` table */
  function syncProductCloud(product) {
    if (!KX.Cloud || !KX.Cloud.getTenantId || !KX.Cloud.getTenantId() || !product) return;
    if (product.id && product.id.length === 36) {
      KX.Cloud.table('products').update('?id=eq.' + product.id, {
        name_ar: product.name,
        cost_price: Number(product.cost || 0),
        sale_price: Number(product.price || 0),
        min_stock: Number(product.minQty || 0),
        stock_qty: Number(product.qtyAll || 0)
      }).catch(function () {});
    }
  }

  /* ============================================================
     STOCK ENGINE
     ============================================================ */
  Inv.moveIn = async function (m) {
    const product = await KX.DB.get('products', m.productId);
    if (!product) throw new Error('الصنف غير موجود');
    const qty = Number(m.qty);
    if (!(qty > 0)) throw new Error('الكمية يجب أن تكون أكبر من صفر');
    const unitCost = Number(m.unitCost) || 0;

    const key = [m.productId, m.warehouseId];
    const level = (await KX.DB.get('stockLevels', key)) || { productId: m.productId, warehouseId: m.warehouseId, qty: 0 };
    const oldQty = Number(product.qtyAll || 0), oldCost = Number(product.cost || 0);
    const newAll = oldQty + qty;
    product.cost = newAll > 0 ? KX.round2((oldQty * oldCost + qty * unitCost) / newAll) : unitCost;
    product.qtyAll = newAll;
    product.qty = product.qty || {};
    product.qty[m.warehouseId] = KX.round2((Number(product.qty[m.warehouseId]) || 0) + qty);
    level.qty = product.qty[m.warehouseId];

    const move = {
      id: KX.uid('sm'), date: m.date || KX.today(), kind: m.kind || 'open', dir: 'in',
      productId: m.productId, productName: product.name, warehouseId: m.warehouseId,
      qty: qty, unitCost: unitCost, value: KX.round2(qty * unitCost),
      balanceAfter: level.qty, ref: m.ref || '', refId: m.refId || null,
      note: m.note || '', createdAt: KX.now(), createdBy: (KX.session && KX.session.username) || 'نظام'
    };
    await KX.DB.atomic(['products', 'stockMoves', 'stockLevels'], async function (h) {
      await h.put('products', product);
      await h.put('stockMoves', move);
      await h.put('stockLevels', level);
    });

    syncProductCloud(product);
    return move;
  };

  Inv.moveOut = async function (m) {
    const product = await KX.DB.get('products', m.productId);
    if (!product) throw new Error('الصنف غير موجود');
    const s = await KX.DB.getSettings();
    const qty = Number(m.qty);
    if (!(qty > 0)) throw new Error('الكمية يجب أن تكون أكبر من صفر');

    const level = (await KX.DB.get('stockLevels', [m.productId, m.warehouseId])) || { productId: m.productId, warehouseId: m.warehouseId, qty: 0 };
    const available = Number(level.qty) || 0;
    if (qty > available && !s.allowNegativeStock) {
      throw new Error('الكمية غير كافية للصنف "' + product.name + '" في المخزن — المتاح: ' + available + ' ' + (product.unit || ''));
    }
    const unitCost = Number(product.cost) || 0;
    product.qtyAll = Math.max(0, (Number(product.qtyAll) || 0) - qty);
    product.qty = product.qty || {};
    product.qty[m.warehouseId] = KX.round2(available - qty);
    level.qty = product.qty[m.warehouseId];

    const move = {
      id: KX.uid('sm'), date: m.date || KX.today(), kind: m.kind || 'sale', dir: 'out',
      productId: m.productId, productName: product.name, warehouseId: m.warehouseId,
      qty: qty, unitCost: unitCost, value: KX.round2(qty * unitCost),
      balanceAfter: level.qty, ref: m.ref || '', refId: m.refId || null,
      note: m.note || '', createdAt: KX.now(), createdBy: (KX.session && KX.session.username) || 'نظام'
    };
    await KX.DB.atomic(['products', 'stockMoves', 'stockLevels'], async function (h) {
      await h.put('products', product);
      await h.put('stockMoves', move);
      await h.put('stockLevels', level);
    });

    syncProductCloud(product);
    return { move: move, cogs: KX.round2(qty * unitCost) };
  };

  Inv.levelOf = async function (productId, warehouseId) {
    const l = await KX.DB.get('stockLevels', [productId, warehouseId]);
    return Number(l && l.qty) || 0;
  };

  /* ---------- Product CRUD (Synced with Supabase `products`) ---------- */
  Inv.addProduct = async function (data) {
    const s = await KX.DB.getSettings();
    const code = data.code || ('P-' + (1000 + (s.nextSeq.product || 1)));
    let recordId = KX.uid('prd');

    if (KX.Cloud && KX.Cloud.getTenantId && KX.Cloud.getTenantId()) {
      try {
        const inserted = await KX.Cloud.table('products').insert([{
          tenant_id: KX.Cloud.getTenantId(),
          sku: code,
          barcode: data.barcode || code,
          name_ar: data.name.trim(),
          name_en: data.nameEn || data.name.trim(),
          unit: data.unit || 'قطعة',
          cost_price: Number(data.cost) || 0,
          sale_price: Number(data.price) || 0,
          tax_rate: Number(s.taxRate) || 14,
          stock_qty: 0,
          min_stock: Number(data.minQty) || 0,
          is_service: false
        }]);
        if (inserted && inserted[0] && inserted[0].id) {
          recordId = inserted[0].id;
        }
      } catch (err) {
        console.warn('[Cloud Product Sync]', err.message);
      }
    }

    const rec = {
      id: recordId,
      code: code,
      name: data.name.trim(),
      categoryId: data.categoryId || '',
      unit: data.unit || 'قطعة',
      cost: Number(data.cost) || 0,
      price: Number(data.price) || 0,
      minQty: Number(data.minQty) || 0,
      barcode: data.barcode || code,
      qty: {},
      qtyAll: 0,
      active: true,
      createdAt: KX.now()
    };
    if (!data.code) {
      s.nextSeq.product = (s.nextSeq.product || 1) + 1;
      await KX.DB.saveSettings({ nextSeq: s.nextSeq });
    }
    await KX.DB.put('products', rec);
    await KX.DB.audit('product_create', 'إضافة صنف: ' + rec.name);
    return rec.id;
  };

  /* ============================================================
     PAGE: Products (With 📊 Analytics + ••• Row Menu + FilterBar + Pager)
     ============================================================ */
  PAGES.products = async function (root) {
    const s = await KX.DB.getSettings();
    const cats = await KX.DB.all('categories');
    const whs = await KX.DB.all('warehouses');
    const prods = await KX.DB.all('products');
    const moves = await KX.DB.all('stockMoves');
    prods.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });

    root.appendChild(UI.pageHeader(
      'الأصناف والمخزون',
      '📦',
      'إدارة كتالوج الأصناف مع أسعار التكلفة والبيع، التحليلات، وكروت الصنف',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="pAdd">+ صنف جديد</button>' +
        '<button class="btn btn-outline" id="catAdd">🏷️ التصنيفات</button>' +
        UI.analyticsBtnHtml('prodAnalyticsBtn') +
      '</div>'
    ));

    // BI Analytics Dashboard (📊)
    document.getElementById('prodAnalyticsBtn').onclick = function () {
      UI.openAnalytics({
        title: 'المخزون والأصناف',
        getDataset: function (days) {
          const curStart = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
          const costVal = KX.sum(prods.map(function (p) { return (Number(p.qtyAll) || 0) * (Number(p.cost) || 0); }));
          const saleVal = KX.sum(prods.map(function (p) { return (Number(p.qtyAll) || 0) * (Number(p.price) || 0); }));
          const potProfit = Math.max(0, saleVal - costVal);

          let inVal = 0, outVal = 0;
          const byCat = {}, byWh = {};
          moves.forEach(function (m) {
            if (m.date >= curStart) {
              if (m.dir === 'in') inVal += Number(m.value || 0);
              else outVal += Number(m.value || 0);
            }
          });

          prods.forEach(function (p) {
            const cObj = cats.find(function (c) { return c.id === p.categoryId; });
            const cName = cObj ? cObj.name : 'بدون تصنيف';
            byCat[cName] = (byCat[cName] || 0) + ((Number(p.qtyAll) || 0) * (Number(p.cost) || 0));

            whs.forEach(function (w) {
              const q = Number((p.qty || {})[w.id] || 0);
              byWh[w.name] = (byWh[w.name] || 0) + (q * (Number(p.cost) || 0));
            });
          });

          const topProds = prods.slice()
            .map(function (p) { return { label: p.name, val: (Number(p.qtyAll) || 0) * (Number(p.cost) || 0) }; })
            .sort(function (a, b) { return b.val - a.val; }).slice(0, 7);

          const catItems = Object.keys(byCat).map(function (k) { return { label: k, val: byCat[k] }; }).sort(function (a, b) { return b.val - a.val; });
          const whItems = Object.keys(byWh).map(function (k, i) { return { label: k, value: byWh[k], color: UI.chart.PALETTE[i % UI.chart.PALETTE.length] }; });

          return {
            kpis: [
              { label: 'قيمة المخزون بالتكلفة (WAC)', val: costVal, prev: 0, color: 'c-cyan' },
              { label: 'القيمة السوقية بسعر البيع', val: saleVal, prev: 0, color: 'c-green' },
              { label: 'الأرباح الكامنة المتوقعة', val: potProfit, prev: 0, color: 'c-violet' }
            ],
            trendTitle: 'حركة الوارد مقابل المنصرف بالفترة',
            trendLabels: ['الوارد للمخازن', 'المنصرف من المخازن'],
            trendSeries: [
              { label: 'القيمة', color: '#2563eb', data: [inVal, outVal] }
            ],
            breakdownTitle: 'أعلى الأصناف قيمةً في المخزون',
            breakdownItems: topProds.length ? topProds : [{ label: 'لا توجد أصناف', val: 0 }],
            sourceTitle: 'توزيع قيمة المخزون حسب التصنيف',
            sourceItems: catItems.length ? catItems : [{ label: 'عام', val: costVal }],
            donutTitle: 'توزيع المخزون على المخازن',
            donutItems: whItems.length ? whItems : [{ label: 'المخزن الرئيسي', value: costVal, color: '#2563eb' }]
          };
        }
      });
    };

    const lowStockCount = prods.filter(function (p) { return (Number(p.qtyAll) || 0) <= (Number(p.minQty) || 0) && p.minQty > 0; }).length;
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('عدد الأصناف', KX.num(prods.length), '', 'نشط في الكتالوج') +
      UI.stat('قيمة المخزون (بالتكلفة)', KX.money(KX.sum(prods.map(function (p) { return (Number(p.qtyAll) || 0) * (Number(p.cost) || 0); }))), 'c-cyan', 'WAC × الكميات') +
      UI.stat('أصناف تحت الحد الأدنى', KX.num(lowStockCount), 'c-amber', 'تحتاج إعادة شراء') +
      '</div>'));

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '', cat: '', stockState: '', sort: 'name_asc' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم الصنف أو الكود أو الباركود…',
      expanded: false,
      sortOptions: [
        { value: 'name_asc', label: 'الاسم (أ-ي)' },
        { value: 'qty_desc', label: 'الأكثر رصيداً' },
        { value: 'qty_asc', label: 'الأقل رصيداً' },
        { value: 'price_desc', label: 'الأعلى سعراً' }
      ],
      filters: [
        { name: 'cat', label: 'التصنيف', type: 'select', options: [{ value: '', label: 'جميع التصنيفات' }].concat(cats.map(function (c) { return { value: c.id, label: c.name }; })) },
        { name: 'stockState', label: 'حالة الرصيد', type: 'select', options: [{ value: '', label: 'الكل' }, { value: 'low', label: '⚠️ تحت الحد الأدنى' }, { value: 'zero', label: '🔴 نفد المخزون (0)' }, { value: 'avail', label: '🟢 متاح بالمخزن' }] }
      ],
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="pTable"></div><div id="pPager"></div></div>');
    root.appendChild(card);

    function render() {
      let rows = prods.filter(function (p) {
        if (fState.q && !(p.name + ' ' + p.code + ' ' + (p.barcode || '')).toLowerCase().includes(fState.q)) return false;
        if (fState.cat && p.categoryId !== fState.cat) return false;
        const qty = Number(p.qtyAll) || 0;
        if (fState.stockState === 'low' && !(p.minQty > 0 && qty <= p.minQty)) return false;
        if (fState.stockState === 'zero' && qty > 0) return false;
        if (fState.stockState === 'avail' && qty <= 0) return false;
        return true;
      });

      if (fState.sort === 'qty_desc') rows.sort(function (a, b) { return (b.qtyAll || 0) - (a.qtyAll || 0); });
      else if (fState.sort === 'qty_asc') rows.sort(function (a, b) { return (a.qtyAll || 0) - (b.qtyAll || 0); });
      else if (fState.sort === 'price_desc') rows.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });

      const slice = rows.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('pTable').innerHTML = UI.table({
        columns: [
          { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'الصنف', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.unit) + (r.barcode ? ' • ' + KX.esc(r.barcode) : '') + '</div>'; } },
          { label: 'التصنيف', fmt: function (v, r) { const c = cats.find(function (x) { return x.id === r.categoryId; }); return KX.esc(c ? c.name : '—'); } },
          { label: 'التكلفة (WAC)', fmt: function (v, r) { return KX.money(r.cost); }, cls: 'num' },
          { label: 'سعر البيع', fmt: function (v, r) { const m = r.cost > 0 ? Math.round((r.price - r.cost) / r.cost * 100) : 0; return '<b>' + KX.money(r.price) + '</b><div class="form-hint">' + (m > 0 ? 'هامش ' + m + '%' : '') + '</div>'; }, cls: 'num' },
          { label: 'الرصيد', fmt: function (v, r) { return '<b>' + KX.fmt(r.qtyAll) + '</b>' + (r.minQty > 0 && r.qtyAll <= r.minQty ? ' ' + UI.badge('تحت الحد', 'amber') : ''); }, cls: 'num' },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '🧾', label: 'كارت حركة الصنف', onClick: function () { KX.App.navigate('stock_card', r.id); } },
                { icon: '👁️', label: 'بطاقة تفاصيل الصنف', onClick: function () { KX.App.navigate('product_detail', r.id); } },
                {
                  icon: '✏️',
                  label: 'تعديل الصنف والأسعار',
                  onClick: async function () {
                    await UI.formModal({
                      title: 'تعديل صنف: ' + r.name,
                      fields: [
                        { name: 'name', label: 'اسم الصنف', type: 'text', value: r.name, required: true },
                        { name: 'barcode', label: 'الباركود', type: 'text', value: r.barcode || '' },
                        { name: 'categoryId', label: 'التصنيف', type: 'select', value: r.categoryId || '', options: cats.map(function (c) { return { value: c.id, label: c.name }; }) },
                        { name: 'unit', label: 'الوحدة', type: 'select', value: r.unit, options: s.units },
                        { name: 'cost', label: 'سعر التكلفة', type: 'number', value: r.cost, min: 0, step: 0.01 },
                        { name: 'price', label: 'سعر البيع', type: 'number', value: r.price, min: 0, step: 0.01 },
                        { name: 'minQty', label: 'الحد الأدنى للتنبيه', type: 'number', value: r.minQty || 0, min: 0 }
                      ],
                      submitLabel: 'حفظ التعديلات',
                      onSubmit: async function (v) {
                        r.name = v.name.trim();
                        r.barcode = v.barcode || r.code;
                        r.categoryId = v.categoryId;
                        r.unit = v.unit;
                        r.cost = Number(v.cost) || 0;
                        r.price = Number(v.price) || 0;
                        r.minQty = Number(v.minQty) || 0;
                        await KX.DB.put('products', r);
                        syncProductCloud(r);
                        UI.toast('✅ تم تحديث بيانات الصنف بنجاح', 'success');
                        render();
                      }
                    });
                  }
                },
                { divider: true },
                {
                  icon: '🗑️',
                  label: 'حذف الصنف',
                  danger: true,
                  onClick: async function () {
                    const ok = await UI.confirm('حذف الصنف لا يمسح حركاته السابقة من كارت الصنف. متابعة الحذف؟', { danger: true });
                    if (!ok) return;
                    await KX.DB.del('products', r.id);
                    if (KX.Cloud && KX.Cloud.getTenantId && KX.Cloud.getTenantId() && r.id.length === 36) {
                      KX.Cloud.table('products').remove('?id=eq.' + r.id).catch(function () {});
                    }
                    UI.toast('تم حذف الصنف', 'success');
                    KX.App.navigate('products');
                  }
                }
              ];
            }
          }
        ],
        rows: slice,
        emptyMsg: 'لا توجد أصناف مطابقة — أضف صنفك الأول',
        onRow: function (p) { KX.App.navigate('product_detail', p.id); }
      });

      const pagerHost = document.getElementById('pPager');
      pagerHost.innerHTML = '';
      pagerHost.appendChild(UI.pagination({
        total: rows.length,
        pageSize: pageSize,
        page: curPage,
        onPage: function (p) { curPage = p; render(); }
      }));
    }

    render();

    document.getElementById('pAdd').onclick = async function () {
      await UI.formModal({
        title: 'إضافة صنف جديد',
        fields: [
          { name: 'name', label: 'اسم الصنف', type: 'text', required: true },
          { name: 'barcode', label: 'الباركود (اختياري)', type: 'text' },
          { name: 'categoryId', label: 'التصنيف', type: 'select', options: cats.map(function (c) { return { value: c.id, label: c.name }; }) },
          { name: 'unit', label: 'وحدة القياس', type: 'select', options: s.units },
          { name: 'cost', label: 'تكلفة الوحدة', type: 'number', value: 0, min: 0, step: 0.01 },
          { name: 'price', label: 'سعر البيع', type: 'number', value: 0, min: 0, step: 0.01 },
          { name: 'minQty', label: 'الحد الأدنى للتنبيه', type: 'number', value: 0, min: 0 },
          { name: 'openQty', label: 'رصيد افتتاحي (اختياري)', type: 'number', value: 0, min: 0 },
          { name: 'openWh', label: 'مخزن الرصيد الافتتاحي', type: 'select', options: whs.map(function (w) { return { value: w.id, label: w.name }; }) }
        ],
        submitLabel: 'حفظ ومزامنة',
        onSubmit: async function (v) {
          const pid = await Inv.addProduct({ name: v.name, barcode: v.barcode, categoryId: v.categoryId, unit: v.unit, cost: v.cost, price: v.price, minQty: v.minQty });
          if (v.openQty > 0 && v.openWh) {
            await Inv.moveIn({ productId: pid, warehouseId: v.openWh, qty: v.openQty, unitCost: v.cost, date: KX.today(), ref: 'OPEN', note: 'رصيد افتتاحي', kind: 'open' });
          }
          UI.toast('تم حفظ الصنف ومزامنته سحابياً', 'success');
          KX.App.navigate('products');
        }
      });
    };

    document.getElementById('catAdd').onclick = async function () {
      await UI.formModal({
        title: 'تصنيفات الأصناف',
        fields: [{ name: 'name', label: 'اسم التصنيف الجديد', type: 'text', required: true }],
        submitLabel: 'إضافة تصنيف',
        onSubmit: async function (v) {
          await KX.DB.put('categories', { id: KX.uid('cat'), name: v.name });
          UI.toast('تم إضافة التصنيف', 'success');
        }
      });
    };
  };
  /* ============================================================
     PAGE: Warehouses (With ••• Action Menu)
     ============================================================ */
  PAGES.warehouses = async function (root) {
    const whs = await KX.DB.all('warehouses');
    const prods = await KX.DB.all('products');
    root.appendChild(UI.pageHeader('المخازن والمستودعات', '🏭', 'مخازن المنشأة وقيمة المخزون في كل مخزن', '<button class="btn btn-primary" id="whAdd">+ إضافة مخزن</button>'));

    const card = UI.el('<div class="card"><div id="whTable"></div></div>');
    root.appendChild(card);

    function render() {
      const rows = whs.map(function (w) {
        let val = 0, cnt = 0;
        prods.forEach(function (p) {
          const q = (p.qty || {})[w.id] || 0;
          if (q > 0) { cnt++; val += q * (p.cost || 0); }
        });
        return { w: w, cnt: cnt, val: val };
      });
      document.getElementById('whTable').innerHTML = UI.table({
        columns: [
          { label: 'الكود', fmt: function (r) { return '<b class="mono">' + KX.esc(r.w.code || '') + '</b>'; } },
          { label: 'المخزن', fmt: function (r) { return '<b>' + KX.esc(r.w.name) + '</b><div class="form-hint">' + KX.esc(r.w.location || '') + '</div>'; } },
          { label: 'عدد الأصناف', fmt: function (r) { return KX.num(r.cnt); }, cls: 'num' },
          { label: 'قيمة المخزون', fmt: function (r) { return '<b>' + KX.money(r.val) + '</b>'; }, cls: 'num' },
          { label: 'الحالة', fmt: function (r) { return r.w.active === false ? UI.badge('موقوف', 'red') : UI.badge('نشط', 'green'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                {
                  icon: '✏️',
                  label: 'تعديل بيانات المخزن',
                  onClick: async function () {
                    await UI.formModal({
                      title: 'تعديل مخزن: ' + r.w.name,
                      fields: [
                        { name: 'name', label: 'اسم المخزن', type: 'text', value: r.w.name, required: true },
                        { name: 'location', label: 'الموقع / العنوان', type: 'text', value: r.w.location || '' },
                        { name: 'active', label: 'المخزن نشط', type: 'checkbox', value: r.w.active !== false }
                      ],
                      submitLabel: 'حفظ التعديلات',
                      onSubmit: async function (v) {
                        r.w.name = v.name.trim();
                        r.w.location = v.location || '';
                        r.w.active = !!v.active;
                        await KX.DB.put('warehouses', r.w);
                        UI.toast('✅ تم تحديث بيانات المخزن', 'success');
                        render();
                      }
                    });
                  }
                }
              ];
            }
          }
        ],
        rows: rows,
        emptyMsg: 'لا توجد مخازن'
      });
    }
    render();

    document.getElementById('whAdd').onclick = async function () {
      await UI.formModal({
        title: 'إضافة مخزن جديد',
        fields: [
          { name: 'name', label: 'اسم المخزن', type: 'text', required: true },
          { name: 'location', label: 'الموقع', type: 'text' }
        ],
        submitLabel: 'حفظ',
        onSubmit: async function (v) {
          const seq = await KX.DB.nextNo('warehouse');
          await KX.DB.put('warehouses', { id: KX.uid('wh'), code: 'WH-' + String(seq).padStart(2, '0'), name: v.name, location: v.location || '', active: true });
          UI.toast('تم إضافة المخزن', 'success');
          KX.App.navigate('warehouses');
        }
      });
    };
  };

  /* ============================================================
     PAGE: Stock card (ledger of one product)
     ============================================================ */
  PAGES.stock_card = async function (root, presetProduct) {
    const prods = await KX.DB.all('products');
    const whs = await KX.DB.all('warehouses');
    prods.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    root.appendChild(UI.pageHeader('كارت الصنف (حركة المخزون)', '🧾', 'كشف تفصيلي بكل الحركات الداخلة والخارجة والرصيد بعد كل حركة'));

    const card = UI.el('<div class="card"><div class="filters">' +
      '<div class="form-group" style="min-width:230px;"><label>الصنف *</label><select class="form-control" id="scProd"><option value="">— اختر الصنف —</option>' +
      prods.map(function (p) { return '<option value="' + p.id + '">' + KX.esc(p.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>المخزن</label><select class="form-control" id="scWh"><option value="">كل المخازن</option>' +
      whs.map(function (w) { return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>من تاريخ</label><input type="date" class="form-control" id="scFrom"></div>' +
      '<div class="form-group"><label>إلى تاريخ</label><input type="date" class="form-control" id="scTo"></div>' +
      '<div class="form-group"><button class="btn btn-primary" id="scGo">عرض الحركة</button></div></div><div id="scOut"></div></div>');
    root.appendChild(card);
    if (presetProduct) document.getElementById('scProd').value = presetProduct;

    document.getElementById('scGo').onclick = render;
    if (presetProduct) render();

    async function render() {
      const pid = document.getElementById('scProd').value;
      const wid = document.getElementById('scWh').value;
      const from = document.getElementById('scFrom').value, to = document.getElementById('scTo').value;
      const out = document.getElementById('scOut');
      if (!pid) { out.innerHTML = UI.empty('👇', 'اختر صنفاً ثم اضغط عرض الحركة'); return; }
      const p = await KX.DB.get('products', pid);
      let moves = (await KX.DB.byIndex('stockMoves', 'productId', pid)).slice();
      if (wid) moves = moves.filter(function (m) { return m.warehouseId === wid; });
      if (from) moves = moves.filter(function (m) { return m.date >= from; });
      if (to) moves = moves.filter(function (m) { return m.date <= to; });
      moves.sort(function (a, b) { return (a.date + a.createdAt).localeCompare(b.date + b.createdAt); });

      let inQ = 0, outQ = 0, inV = 0, outV = 0;
      moves.forEach(function (m) { if (m.dir === 'in') { inQ += m.qty; inV += m.value; } else { outQ += m.qty; outV += m.value; } });

      out.innerHTML =
        '<div class="kpi-row">' + UI.stat('إجمالي الوارد', KX.fmt(inQ) + ' ' + p.unit, 'c-green', 'قيمة: ' + KX.money(inV)) +
        UI.stat('إجمالي الصادر', KX.fmt(outQ) + ' ' + p.unit, 'c-red', 'قيمة: ' + KX.money(outV)) +
        UI.stat('الرصيد الحالي', KX.fmt(p.qtyAll) + ' ' + p.unit, 'c-cyan', 'تكلفة WAC: ' + KX.money(p.cost)) + '</div>' +
        UI.table({
          columns: [
            { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
            { label: 'الحركة', key: 'kind', fmt: function (v, r) { return UI.badge(MOVE_KIND[v] || v, r.dir === 'in' ? 'green' : 'red') + (r.ref ? ' <span class="form-hint mono">' + KX.esc(r.ref) + '</span>' : ''); } },
            { label: 'المخزن', fmt: function (v, r) { const w = whs.find(function (x) { return x.id === r.warehouseId; }); return KX.esc(w ? w.name : '—'); } },
            { label: 'وارد', fmt: function (v, r) { return r.dir === 'in' ? '<b class="text-green num">' + KX.fmt(r.qty) + '</b>' : '—'; }, cls: 'num' },
            { label: 'صادر', fmt: function (v, r) { return r.dir === 'out' ? '<b class="text-red num">' + KX.fmt(r.qty) + '</b>' : '—'; }, cls: 'num' },
            { label: 'تكلفة الوحدة', key: 'unitCost', fmt: function (v) { return KX.money(v); }, cls: 'num' },
            { label: 'الرصيد بعد الحركة', key: 'balanceAfter', fmt: function (v) { return '<b>' + KX.fmt(v) + '</b>'; }, cls: 'num' },
            { label: 'ملاحظة', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } }
          ],
          rows: moves, emptyMsg: 'لا توجد حركات في الفترة المحددة'
        });
    }
  };

  /* ============================================================
     PAGE: Stock levels (With FilterBar & Pagination)
     ============================================================ */
  PAGES.stock_levels = async function (root) {
    const prods = await KX.DB.all('products');
    const whs = await KX.DB.all('warehouses');
    prods.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });

    const totVal = KX.sum(prods.map(function (p) { return (Number(p.qtyAll) || 0) * (Number(p.cost) || 0); }));
    root.appendChild(UI.pageHeader('أرصدة المخزون', '📊', 'الكميات المتاحة في كل مخزن وقيمة المخزون الحالية'));

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('إجمالي قيمة المخزون', KX.money(totVal), 'c-cyan', 'مقيّم بالتكلفة WAC') +
      UI.stat('إجمالي وحدات المخزون', KX.fmt(KX.sum(prods.map(function (p) { return Number(p.qtyAll) || 0; }))), 'c-green', prods.length + ' صنف') +
      '</div>'));

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم الصنف أو الكود…',
      expanded: false,
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="slvHost"></div><div id="slvPager"></div></div>');
    root.appendChild(card);

    function render() {
      const list = prods.filter(function (p) {
        if (fState.q && !(p.name + ' ' + p.code).toLowerCase().includes(fState.q)) return false;
        return true;
      });
      const slice = list.slice((curPage - 1) * pageSize, curPage * pageSize);

      let rowsHtml = '';
      slice.forEach(function (p) {
        rowsHtml += '<tr><td><b class="mono">' + KX.esc(p.code) + '</b></td><td><b>' + KX.esc(p.name) + '</b></td><td>' + KX.esc(p.unit) + '</td>' +
          whs.map(function (w) { return '<td class="num">' + KX.fmt((p.qty || {})[w.id] || 0) + '</td>'; }).join('') +
          '<td class="num"><b>' + KX.fmt(p.qtyAll) + '</b></td><td class="num">' + KX.money((Number(p.qtyAll) || 0) * (Number(p.cost) || 0)) + '</td></tr>';
      });

      document.getElementById('slvHost').innerHTML =
        '<div class="table-wrap"><table class="kx-table"><thead><tr><th>الكود</th><th>الصنف</th><th>الوحدة</th>' +
        whs.map(function (w) { return '<th>' + KX.esc(w.name) + '</th>'; }).join('') + '<th>الإجمالي</th><th>القيمة بالتكلفة</th></tr></thead><tbody>' +
        (slice.length ? rowsHtml : '<tr><td colspan="' + (5 + whs.length) + '">' + UI.empty('📦', 'لا توجد أصناف') + '</td></tr>') +
        '</tbody></table></div>';

      const pagerHost = document.getElementById('slvPager');
      pagerHost.innerHTML = '';
      pagerHost.appendChild(UI.pagination({
        total: list.length,
        pageSize: pageSize,
        page: curPage,
        onPage: function (p) { curPage = p; render(); }
      }));
    }

    render();
  };

  /* ============================================================
     PAGE: Transfers between warehouses
     ============================================================ */
  PAGES.stock_transfers = async function (root) {
    const prods = await KX.DB.all('products');
    const whs = await KX.DB.all('warehouses');
    root.appendChild(UI.pageHeader('تحويلات بين المخازن', '🔁', 'نقل أصناف بين المخازن مع تسجيل الحركتين (صادر ووارد)'));

    const formCard = UI.el('<div class="card"><div class="card-title">تحويل جديد</div><div class="form-grid">' +
      '<div class="form-group"><label>الصنف *</label><select class="form-control" id="tfProd"><option value="">— اختر —</option>' +
      prods.map(function (p) { return '<option value="' + p.id + '">' + KX.esc(p.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>من مخزن *</label><select class="form-control" id="tfFrom">' +
      whs.map(function (w) { return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>إلى مخزن *</label><select class="form-control" id="tfTo">' +
      whs.map(function (w) { return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>الكمية *</label><input type="number" class="form-control" id="tfQty" min="0.01" step="0.01"></div>' +
      '<div class="form-group"><label>ملاحظة</label><input class="form-control" id="tfNote"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-primary" id="tfGo">↔️ تنفيذ التحويل</button></div>' +
      '</div><div id="tfAvail" class="form-hint" style="margin-top:8px;"></div></div>');
    root.appendChild(formCard);

    async function showAvail() {
      const pid = document.getElementById('tfProd').value;
      const wid = document.getElementById('tfFrom').value;
      if (!pid) { document.getElementById('tfAvail').textContent = ''; return; }
      const q = await Inv.levelOf(pid, wid);
      document.getElementById('tfAvail').textContent = 'المتاح في المخزن المحدد: ' + KX.fmt(q);
    }
    document.getElementById('tfProd').onchange = showAvail;
    document.getElementById('tfFrom').onchange = showAvail;

    document.getElementById('tfGo').onclick = async function () {
      const pid = document.getElementById('tfProd').value;
      const from = document.getElementById('tfFrom').value, to = document.getElementById('tfTo').value;
      const qty = Number(document.getElementById('tfQty').value || 0);
      if (!pid) return UI.toast('اختر الصنف', 'warn');
      if (from === to) return UI.toast('اختر مخزنين مختلفين', 'warn');
      if (!(qty > 0)) return UI.toast('أدخل كمية صحيحة', 'warn');
      const p = await KX.DB.get('products', pid);
      const ref = 'TRF-' + String(Date.now()).slice(-6);
      try {
        await Inv.moveOut({ productId: pid, warehouseId: from, qty: qty, kind: 'transfer_out', ref: ref, note: document.getElementById('tfNote').value });
        await Inv.moveIn({ productId: pid, warehouseId: to, qty: qty, unitCost: p.cost, kind: 'transfer_in', ref: ref, note: document.getElementById('tfNote').value });
        await KX.DB.audit('stock_transfer', ref + ' — ' + p.name + ' × ' + qty);
        UI.toast('تم تنفيذ التحويل ' + ref, 'success');
        KX.App.navigate('stock_transfers');
      } catch (e) { UI.toast(e.message, 'error'); }
    };

    const moves = (await KX.DB.all('stockMoves')).filter(function (m) { return m.kind === 'transfer_out'; });
    moves.sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    root.appendChild(UI.el('<div class="card"><div class="card-title">آخر التحويلات</div>' + UI.table({
      columns: [
        { label: 'المرجع', key: 'ref', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'الصنف', key: 'productName' },
        { label: 'الكمية', key: 'qty', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
        { label: 'ملاحظة', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } }
      ],
      rows: moves.slice(0, 12), emptyMsg: 'لا توجد تحويلات بعد'
    }) + '</div>'));
  };

  /* ============================================================
     PAGE: Stock adjustments (inventory count)
     ============================================================ */
  PAGES.stock_adjustments = async function (root) {
    const prods = await KX.DB.all('products');
    const whs = await KX.DB.all('warehouses');
    root.appendChild(UI.pageHeader('جرد وتسوية المخزون', '🧮', 'تسجيل زيادة أو عجز الجرد مع قيد محاسبي تلقائي لفرق الجرد'));

    const card = UI.el('<div class="card"><div class="card-title">تسوية جرد جديدة</div><div class="form-grid">' +
      '<div class="form-group"><label>الصنف *</label><select class="form-control" id="ajProd"><option value="">— اختر —</option>' +
      prods.map(function (p) { return '<option value="' + p.id + '">' + KX.esc(p.name) + ' (الرصيد الدفتري: ' + KX.fmt(p.qtyAll) + ')</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>المخزن *</label><select class="form-control" id="ajWh">' +
      whs.map(function (w) { return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>الكمية الفعلية بعد الجرد *</label><input type="number" class="form-control" id="ajReal" min="0" step="0.01"></div>' +
      '<div class="form-group"><label>ملاحظة</label><input class="form-control" id="ajNote"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-primary" id="ajGo">✅ تسجيل التسوية</button></div>' +
      '</div><div id="ajInfo" class="form-hint" style="margin-top:8px;"></div></div>');
    root.appendChild(card);

    document.getElementById('ajProd').onchange = async function () {
      const pid = document.getElementById('ajProd').value, wid = document.getElementById('ajWh').value;
      if (!pid || !wid) return;
      const q = await Inv.levelOf(pid, wid);
      document.getElementById('ajInfo').textContent = 'الرصيد الدفتري في هذا المخزن: ' + KX.fmt(q) + ' — أدخل الكمية الفعلية المعدودة';
    };

    document.getElementById('ajGo').onclick = async function () {
      const pid = document.getElementById('ajProd').value, wid = document.getElementById('ajWh').value;
      const real = Number(document.getElementById('ajReal').value);
      if (!pid || !wid) return UI.toast('اختر الصنف والمخزن', 'warn');
      if (isNaN(real) || real < 0) return UI.toast('أدخل كمية فعلية صحيحة', 'warn');
      const book = await Inv.levelOf(pid, wid);
      const diff = KX.round2(real - book);
      if (Math.abs(diff) < 0.0001) return UI.toast('لا يوجد فرق بين الدفتري والفعلي', 'info');
      const p = await KX.DB.get('products', pid);
      const ref = 'ADJ-' + String(Date.now()).slice(-6);
      const note = document.getElementById('ajNote').value || 'تسوية جرد';
      if (diff > 0) {
        await Inv.moveIn({ productId: pid, warehouseId: wid, qty: diff, unitCost: p.cost, kind: 'adjust_in', ref: ref, note: note });
        await KX.Acc.post({
          date: KX.today(), ref: ref, memo: 'جرد — زيادة مخزون: ' + p.name + ' × ' + diff, source: 'opening',
          lines: [{ code: '1104', debit: KX.round2(diff * p.cost), credit: 0 }, { code: '5102', debit: 0, credit: KX.round2(diff * p.cost) }]
        });
      } else {
        await Inv.moveOut({ productId: pid, warehouseId: wid, qty: -diff, kind: 'adjust_out', ref: ref, note: note });
        await KX.Acc.post({
          date: KX.today(), ref: ref, memo: 'جرد — عجز مخزون: ' + p.name + ' × ' + (-diff), source: 'opening',
          lines: [{ code: '5102', debit: KX.round2(-diff * p.cost), credit: 0 }, { code: '1104', debit: 0, credit: KX.round2(-diff * p.cost) }]
        });
      }
      await KX.DB.audit('stock_adjust', ref + ' — ' + p.name + ' فرق ' + diff);
      UI.toast('تم تسجيل التسوية بمقدار ' + (diff > 0 ? 'زيادة ' : 'عجز ') + KX.fmt(Math.abs(diff)), 'success');
      KX.App.navigate('stock_adjustments');
    };

    const moves = (await KX.DB.all('stockMoves')).filter(function (m) { return m.kind === 'adjust_in' || m.kind === 'adjust_out'; });
    moves.sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    root.appendChild(UI.el('<div class="card"><div class="card-title">سجل التسويات</div>' + UI.table({
      columns: [
        { label: 'المرجع', key: 'ref', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'الصنف', key: 'productName' },
        { label: 'النوع', key: 'kind', fmt: function (v) { return MOVE_KIND[v] ? UI.badge(MOVE_KIND[v], v === 'adjust_in' ? 'green' : 'amber') : v; } },
        { label: 'الكمية', key: 'qty', fmt: function (v) { return KX.fmt(v); }, cls: 'num' },
        { label: 'القيمة', key: 'value', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'ملاحظة', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } }
      ],
      rows: moves.slice(0, 15), emptyMsg: 'لا توجد تسويات بعد'
    }) + '</div>'));
  };
})();
