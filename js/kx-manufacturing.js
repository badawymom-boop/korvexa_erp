/* ============================================================================
   Korvexa Cloud ERP v28.3 — Enterprise Manufacturing & Production Module
   - Full-Page BOM & Manufacturing Order Editors (No Small Popups)
   - Automated Stock Issue & Finished Goods Receipt Vouchers
   - Weighted Average Unit Costing, Scrap Accounting & Automated Journal Entries
   ============================================================================ */
(function () {
  'use strict';

  const KX = (window.KX = window.KX || {});
  const PAGES = (KX.pages = KX.pages || {});
  const UI = KX.UI;

  function nowDateTime() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function toInputDateTime(dtStr) {
    if (!dtStr) return nowDateTime().replace(' ', 'T');
    return String(dtStr).trim().replace(' ', 'T').slice(0, 16);
  }

  async function getMfgState() {
    const s = await KX.DB.getSettings();
    const mfg = Object.assign({
      boms: [],
      orders: [],
      plans: [],
      stations: [
        { id: 'ws_1', code: 'WS-101', name: 'خط التقطيع والتجهيز', hourlyRate: 75, capacityPerDay: 8, active: true },
        { id: 'ws_2', code: 'WS-102', name: 'خط التجميع والتشطيب', hourlyRate: 90, capacityPerDay: 8, active: true },
        { id: 'ws_3', code: 'WS-103', name: 'قسم الفحص والتغليف', hourlyRate: 50, capacityPerDay: 8, active: true }
      ],
      overheads: [
        { id: 'ov_1', name: 'كهرباء وقوى محركة', type: 'fixed_per_unit', value: 5 },
        { id: 'ov_2', name: 'صيانة وإهلاك معدات', type: 'pct_of_mat', value: 3 }
      ],
      cfg: {
        rawWarehouseId: '',
        fgWarehouseId: '',
        scrapWarehouseId: '',
        wipAccountCode: '1104',
        rawAccountCode: '1103',
        fgAccountCode: '1103',
        overheadAccountCode: '5201',
        scrapLossAccountCode: '5205',
        autoPostJournal: true
      }
    }, s.manufacturing || {});
    return { settings: s, mfg: mfg };
  }

  async function saveMfgState(mfg) {
    await KX.DB.saveSettings({ manufacturing: mfg });
  }

  async function adjustProductWarehouseQty(product, warehouseId, deltaQty, newUnitCostIfIn) {
    const whMap = Object.assign({}, product.stockByWh || {});
    const curWhQty = Number(whMap[warehouseId] || 0);
    whMap[warehouseId] = KX.round2(curWhQty + deltaQty);
    product.stockByWh = whMap;

    const totalAll = Object.values(whMap).reduce(function (acc, v) { return acc + (Number(v) || 0); }, 0);
    if (deltaQty > 0 && typeof newUnitCostIfIn === 'number' && newUnitCostIfIn > 0) {
      const oldQty = Math.max(0, Number(product.qtyAll || 0));
      const oldCost = Number(product.cost || 0);
      const totalNewQty = oldQty + deltaQty;
      if (totalNewQty > 0) {
        product.cost = KX.round2(((oldQty * oldCost) + (deltaQty * newUnitCostIfIn)) / totalNewQty);
      }
    }
    product.qtyAll = KX.round2(totalAll);
    await KX.DB.put('products', product);
  }

  async function recordStockDocument(opts) {
    const voucherSeq = await KX.DB.nextNo('voucher');
    const docNo = (opts.kind === 'issue' ? 'ISS-' : 'RCV-') + String(1000 + voucherSeq);
    const docRecord = {
      id: KX.uid('sv'),
      no: docNo,
      kind: opts.kind === 'issue' ? 'out' : 'in',
      date: KX.today(),
      dateTime: opts.dateTime || nowDateTime(),
      warehouseId: opts.warehouseId,
      ref: opts.refNo,
      memo: opts.memo,
      lines: opts.lines,
      status: 'معتمد',
      createdAt: KX.now()
    };
    await KX.DB.put('stockVouchers', docRecord).catch(function () {});

    for (let i = 0; i < opts.lines.length; i++) {
      const ln = opts.lines[i];
      await KX.DB.put('stockMoves', {
        id: KX.uid('sm'),
        date: KX.today(),
        dateTime: opts.dateTime || nowDateTime(),
        productId: ln.productId,
        productName: ln.productName,
        warehouseId: opts.warehouseId,
        qtyIn: opts.kind === 'receipt' ? ln.qty : 0,
        qtyOut: opts.kind === 'issue' ? ln.qty : 0,
        unitCost: ln.unitCost,
        ref: docNo + ' (' + opts.refNo + ')',
        memo: opts.memo
      }).catch(function () {});
    }
    return docRecord;
  }

  async function postMfgJournal(memo, refNo, lines) {
    const validLines = lines.filter(function (l) { return (Number(l.debit) > 0 || Number(l.credit) > 0); });
    if (!validLines.length) return null;
    const jSeq = await KX.DB.nextNo('journal');
    const jNo = 'JE-' + String(1000 + jSeq);
    const entry = {
      id: KX.uid('je'),
      no: jNo,
      date: KX.today(),
      ref: refNo,
      memo: memo,
      lines: validLines.map(function (l) {
        return {
          accountCode: l.accountCode,
          accountName: l.accountName,
          debit: KX.round2(l.debit || 0),
          credit: KX.round2(l.credit || 0),
          memo: l.memo || memo
        };
      }),
      createdAt: KX.now()
    };
    await KX.DB.put('journal', entry).catch(function () {});
    return entry;
  }

  /* ==========================================================================
     1. قوائم مواد الإنتاج (Bill of Materials — BOM)
     ========================================================================== */
  PAGES.mfg_bom = async function (root) {
    const state = await getMfgState();
    const mfg = state.mfg;
    const products = await KX.DB.all('products');
    const warehouses = await KX.DB.all('warehouses');

    const prodMap = {};
    products.forEach(function (p) { prodMap[p.id] = p; });

    function calcBomTotals(bom) {
      let matCost = 0;
      (bom.materials || []).forEach(function (m) {
        const p = prodMap[m.productId];
        const unitPrice = p ? Number(p.cost || 0) : Number(m.unitCost || 0);
        const grossQty = Number(m.qty || 0) * (1 + (Number(m.scrapPct || 0) / 100));
        matCost += grossQty * unitPrice;
      });
      let opsCost = 0;
      (bom.operations || []).forEach(function (op) {
        const st = mfg.stations.find(function (x) { return x.id === op.stationId; });
        const rate = st ? Number(st.hourlyRate || 0) : Number(op.hourlyRate || 0);
        opsCost += Number(op.hours || 0) * rate;
      });
      let ovCost = 0;
      const batchQty = Math.max(1, Number(bom.outputQty || 1));
      (mfg.overheads || []).forEach(function (ov) {
        if (ov.type === 'fixed_per_unit') ovCost += Number(ov.value || 0) * batchQty;
        else if (ov.type === 'pct_of_mat') ovCost += matCost * (Number(ov.value || 0) / 100);
      });
      const totalCost = KX.round2(matCost + opsCost + ovCost);
      const unitCost = KX.round2(totalCost / batchQty);
      return { matCost: KX.round2(matCost), opsCost: KX.round2(opsCost), ovCost: KX.round2(ovCost), totalCost: totalCost, unitCost: unitCost };
    }

    root.appendChild(UI.pageHeader(
      'قوائم مواد الإنتاج (BOM)',
      '📋',
      'تعريف مكونات المنتجات التامة، نسب الهالك المتوقعة، محطات التشغيل، وحساب تكلفة الوحدة المعيارية',
      '<button type="button" class="btn btn-green" id="btnAddBom">+ أضف قائمة مواد الإنتاج</button>'
    ));

    let fQ = '', fStatus = 'all';
    const filterBox = UI.el(
      '<div class="filters">' +
        '<div class="form-group" style="flex:1;min-width:200px;"><label>بحث بالاسم أو الكود أو المنتج</label><input class="form-control" id="bomSearch" placeholder="ابحث عن قائمة مواد إنتاج..."></div>' +
        '<div class="form-group"><label>الحالة</label><select class="form-control" id="bomStatusF"><option value="all">الكل</option><option value="active">نشط</option><option value="inactive">موقوف</option></select></div>' +
      '</div>'
    );
    root.appendChild(filterBox);

    const tableHost = UI.el('<div class="card" style="padding:0;overflow:hidden;"><div id="bomTableWrap"></div></div>');
    root.appendChild(tableHost);

    function renderTable() {
      const list = mfg.boms.filter(function (b) {
        if (fStatus === 'active' && b.active === false) return false;
        if (fStatus === 'inactive' && b.active !== false) return false;
        if (fQ) {
          const pName = (prodMap[b.productId] && prodMap[b.productId].name) || '';
          const hay = (b.code + ' ' + b.name + ' ' + pName).toLowerCase();
          if (!hay.includes(fQ.toLowerCase())) return false;
        }
        return true;
      });

      document.getElementById('bomTableWrap').innerHTML = UI.table({
        columns: [
          { label: 'الكود والاسم', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint mono">#' + KX.esc(r.code) + '</div>'; } },
          { label: 'المنتج التام الرئيسي', fmt: function (r) {
            const p = prodMap[r.productId];
            return p ? ('<b>' + KX.esc(p.name) + '</b><div class="form-hint mono">#' + KX.esc(p.code) + '</div>') : '<span class="text-red">صنف محذوف</span>';
          } },
          { label: 'كمية الإنتاج', cls: 'num', fmt: function (r) {
            const p = prodMap[r.productId];
            return '<b>' + KX.fmt(r.outputQty) + '</b> <small class="text-muted">' + KX.esc((p && p.unit) || 'وحدة') + '</small>';
          } },
          { label: 'التكلفة الإجمالية', cls: 'num', fmt: function (r) {
            const c = calcBomTotals(r);
            return '<b>' + KX.money(c.totalCost) + '</b><div class="form-hint">تكلفة الوحدة: ' + KX.money(c.unitCost) + '</div>';
          } },
          { label: 'الحالة', fmt: function (r) { return r.active === false ? UI.badge('موقوف', 'gray') : UI.badge('نشط', 'green'); } },
          { label: 'افتراضي', fmt: function (r) { return r.isDefault ? UI.badge('✓ افتراضي', 'blue') : '—'; } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '👁️', label: 'عرض بطاقة التكلفة', onClick: function () { openBomViewModal(r); } },
                { icon: '✏️', label: 'تعديل القائمة', onClick: function () { openBomEditor(r); } },
                { icon: '⚙️', label: 'إنشاء أمر تصنيع فوراً', onClick: function () { KX.App.navigate('mfg_orders', { createFromBomId: r.id }); } },
                {
                  icon: '📋',
                  label: 'نسخ القائمة',
                  onClick: async function () {
                    const seq = await KX.DB.nextNo('journal');
                    const copy = JSON.parse(JSON.stringify(r));
                    copy.id = KX.uid('bom');
                    copy.code = 'BOM-' + String(100 + seq);
                    copy.name = r.name + ' (نسخة)';
                    copy.isDefault = false;
                    mfg.boms.unshift(copy);
                    await saveMfgState(mfg);
                    UI.toast('📋 تم نسخ قائمة مواد الإنتاج', 'success');
                    renderTable();
                  }
                },
                { divider: true },
                {
                  icon: '🗑️',
                  label: 'حذف',
                  danger: true,
                  onClick: async function () {
                    if (!(await UI.confirm('حذف قائمة مواد الإنتاج نهائياً؟', { danger: true }))) return;
                    mfg.boms = mfg.boms.filter(function (x) { return x.id !== r.id; });
                    await saveMfgState(mfg);
                    UI.toast('تم الحذف', 'success');
                    renderTable();
                  }
                }
              ];
            }
          }
        ],
        rows: list,
        emptyMsg: 'لا توجد قوائم مواد إنتاج بعد — اضغط «+ أضف قائمة مواد الإنتاج» للبدء'
      });
    }

    function openBomViewModal(bom) {
      const p = prodMap[bom.productId] || {};
      const c = calcBomTotals(bom);
      const matRows = (bom.materials || []).map(function (m, i) {
        const mp = prodMap[m.productId] || {};
        const unitCost = Number(mp.cost || m.unitCost || 0);
        const grossQty = KX.round2(Number(m.qty || 0) * (1 + (Number(m.scrapPct || 0) / 100)));
        return '<tr><td>' + (i + 1) + '</td><td><b>' + KX.esc(mp.name || 'خامة') + '</b></td><td class="num">' + m.qty + '</td><td class="num">' + (m.scrapPct || 0) + '%</td><td class="num"><b>' + grossQty + '</b></td><td class="num">' + KX.money(unitCost) + '</td><td class="num"><b>' + KX.money(grossQty * unitCost) + '</b></td></tr>';
      }).join('');

      UI.modal({
        title: '📋 بطاقة تكلفة التصنيع: ' + bom.name + ' (#' + bom.code + ')',
        wide: true,
        body:
          '<div class="kpi-row" style="grid-template-columns:repeat(4,1fr);">' +
            UI.stat('تكلفة الخامات (بالهالك)', KX.money(c.matCost), 'c-amber') +
            UI.stat('تكلفة محطات التشغيل', KX.money(c.opsCost), 'c-cyan') +
            UI.stat('التكاليف غير المباشرة', KX.money(c.ovCost), 'c-violet') +
            UI.stat('تكلفة الوحدة التامة', KX.money(c.unitCost), 'c-green', 'لعدد ' + bom.outputQty + ' ' + (p.unit || 'وحدة')) +
          '</div>' +
          '<div class="table-wrap"><table class="kx-table"><thead><tr><th>#</th><th>المادة الخام</th><th>الكمية الصافية</th><th>هالك متوقع %</th><th>الكمية شاملة الهالك</th><th>تكلفة الوحدة</th><th>الإجمالي</th></tr></thead><tbody>' + matRows + '</tbody></table></div>',
        footer: false
      });
    }

    function openBomEditor(existing) {
      const isNew = !existing;
      const bom = existing ? JSON.parse(JSON.stringify(existing)) : {
        id: KX.uid('bom'),
        code: 'BOM-' + Math.floor(100 + Math.random() * 899),
        name: '',
        productId: products[0] ? products[0].id : '',
        outputQty: 1,
        rawWarehouseId: mfg.cfg.rawWarehouseId || (warehouses[0] ? warehouses[0].id : ''),
        fgWarehouseId: mfg.cfg.fgWarehouseId || (warehouses[0] ? warehouses[0].id : ''),
        active: true,
        isDefault: true,
        materials: [{ productId: products[0] ? products[0].id : '', qty: 1, scrapPct: 2 }],
        operations: mfg.stations[0] ? [{ stationId: mfg.stations[0].id, hours: 1 }] : []
      };

      const prodOpts = products.map(function (p) {
        return '<option value="' + p.id + '">' + KX.esc(p.name) + ' (#' + KX.esc(p.code) + ' — التكلفة: ' + KX.fmt(p.cost) + ')</option>';
      }).join('');
      const whOpts = warehouses.map(function (w) {
        return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>';
      }).join('');

      root.innerHTML = '';
      root.appendChild(UI.pageHeader(
        isNew ? 'إضافة قائمة مواد إنتاج جديدة (BOM)' : ('تعديل قائمة مواد الإنتاج: ' + bom.name),
        '📋',
        'تحديد المنتج التام، مكونات الخامات ونسب الهالك، ومحطات التشغيل في صفحة كاملة',
        '<button type="button" class="btn btn-outline" id="beBackBtn">↩️ رجوع لقوائم مواد الإنتاج</button>'
      ));

      const pageCard = UI.el(
        '<div class="card">' +
          '<div class="card-title">1️⃣ البيانات الأساسية لقائمة الإنتاج</div>' +
          '<div class="form-grid" style="margin-bottom:18px;">' +
            '<div class="form-group"><label class="req">اسم القائمة / الوصفة</label><input class="form-control" id="beName" value="' + KX.esc(bom.name) + '" placeholder="مثال: تجميع رف أبيض 120 سم"></div>' +
            '<div class="form-group"><label class="req">المنتج التام الناتج</label><select class="form-control" id="beProd">' + prodOpts + '</select></div>' +
            '<div class="form-group"><label class="req">كمية الإنتاج المعيارية</label><input type="number" class="form-control" id="beOutQty" value="' + bom.outputQty + '" min="0.01" step="0.01"></div>' +
            '<div class="form-group"><label>مستودع صرف الخامات</label><select class="form-control" id="beRawWh">' + whOpts + '</select></div>' +
            '<div class="form-group"><label>مستودع استلام الإنتاج التام</label><select class="form-control" id="beFgWh">' + whOpts + '</select></div>' +
            '<div class="form-group" style="justify-content:center;"><label class="check-line"><input type="checkbox" id="beDef"' + (bom.isDefault ? ' checked' : '') + '> تعيين كقائمة افتراضية للمنتج</label></div>' +
          '</div>' +

          '<div class="card-title">2️⃣ المواد الخام ونسب الهالك المتوقعة <button type="button" class="btn btn-primary btn-sm" id="beAddMat">+ إضافة خامة</button></div>' +
          '<div style="display:grid;grid-template-columns:2.2fr 1fr 1fr 42px;gap:8px;padding:6px 8px;background:#f8fafc;border-radius:8px;font-weight:800;font-size:.78rem;color:var(--muted);margin-bottom:6px;">' +
            '<div>المادة الخام</div><div>الكمية الصافية</div><div>نسبة الهالك المتوقعة %</div><div></div>' +
          '</div>' +
          '<div id="beMatsHost" style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px;"></div>' +

          '<div class="card-title">3️⃣ محطات العمل وساعات التشغيل <button type="button" class="btn btn-primary btn-sm" id="beAddOp">+ إضافة مرحلة تشغيل</button></div>' +
          '<div style="display:grid;grid-template-columns:2.2fr 1fr 42px;gap:8px;padding:6px 8px;background:#f8fafc;border-radius:8px;font-weight:800;font-size:.78rem;color:var(--muted);margin-bottom:6px;">' +
            '<div>محطة العمل / الخط الإنتاجي</div><div>ساعات التشغيل المطلوبة</div><div></div>' +
          '</div>' +
          '<div id="beOpsHost" style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px;"></div>' +

          '<div id="beCostSummary" style="padding:14px;background:var(--primary-50);border:1px solid #bfdbfe;border-radius:10px;margin-bottom:16px;font-weight:800;"></div>' +
          '<div class="flex-row" style="gap:10px;">' +
            '<button type="button" class="btn btn-green" id="beSaveBtn" style="padding:10px 24px;">💾 حفظ قائمة مواد الإنتاج</button>' +
            '<button type="button" class="btn btn-outline" id="beCancelBtn">إلغاء</button>' +
          '</div>' +
        '</div>'
      );
      root.appendChild(pageCard);

      document.getElementById('beProd').value = bom.productId;
      document.getElementById('beRawWh').value = bom.rawWarehouseId;
      document.getElementById('beFgWh').value = bom.fgWarehouseId;
      document.getElementById('beBackBtn').onclick = function () { KX.App.navigate('mfg_bom'); };
      document.getElementById('beCancelBtn').onclick = function () { KX.App.navigate('mfg_bom'); };

      function renderMatsAndOps() {
        const matsHost = document.getElementById('beMatsHost');
        matsHost.innerHTML = bom.materials.map(function (mat, idx) {
          return '<div style="display:grid;grid-template-columns:2.2fr 1fr 1fr 42px;gap:8px;align-items:center;">' +
            '<select class="form-control bm-prod" data-i="' + idx + '">' + prodOpts + '</select>' +
            '<input type="number" class="form-control bm-qty" data-i="' + idx + '" value="' + mat.qty + '" min="0.001" step="0.001">' +
            '<input type="number" class="form-control bm-scrap" data-i="' + idx + '" value="' + (mat.scrapPct || 0) + '" min="0" max="100" step="0.5">' +
            '<button type="button" class="btn btn-danger-soft btn-sm bm-del" data-i="' + idx + '">✕</button>' +
          '</div>';
        }).join('');

        matsHost.querySelectorAll('.bm-prod').forEach(function (sel) {
          const i = Number(sel.getAttribute('data-i'));
          sel.value = bom.materials[i].productId;
          sel.onchange = function () { bom.materials[i].productId = sel.value; updateLiveCost(); };
        });
        matsHost.querySelectorAll('.bm-qty').forEach(function (inp) {
          const i = Number(inp.getAttribute('data-i'));
          inp.oninput = function () { bom.materials[i].qty = Number(inp.value) || 0; updateLiveCost(); };
        });
        matsHost.querySelectorAll('.bm-scrap').forEach(function (inp) {
          const i = Number(inp.getAttribute('data-i'));
          inp.oninput = function () { bom.materials[i].scrapPct = Number(inp.value) || 0; updateLiveCost(); };
        });
        matsHost.querySelectorAll('.bm-del').forEach(function (btn) {
          btn.onclick = function () { bom.materials.splice(Number(btn.getAttribute('data-i')), 1); renderMatsAndOps(); };
        });

        const stOpts = mfg.stations.map(function (st) {
          return '<option value="' + st.id + '">' + KX.esc(st.name) + ' (' + KX.fmt(st.hourlyRate) + '/ساعة)</option>';
        }).join('');
        const opsHost = document.getElementById('beOpsHost');
        opsHost.innerHTML = bom.operations.map(function (op, idx) {
          return '<div style="display:grid;grid-template-columns:2.2fr 1fr 42px;gap:8px;align-items:center;">' +
            '<select class="form-control bo-st" data-i="' + idx + '">' + stOpts + '</select>' +
            '<input type="number" class="form-control bo-hr" data-i="' + idx + '" value="' + op.hours + '" min="0.1" step="0.1">' +
            '<button type="button" class="btn btn-danger-soft btn-sm bo-del" data-i="' + idx + '">✕</button>' +
          '</div>';
        }).join('');

        opsHost.querySelectorAll('.bo-st').forEach(function (sel) {
          const i = Number(sel.getAttribute('data-i'));
          sel.value = bom.operations[i].stationId;
          sel.onchange = function () { bom.operations[i].stationId = sel.value; updateLiveCost(); };
        });
        opsHost.querySelectorAll('.bo-hr').forEach(function (inp) {
          const i = Number(inp.getAttribute('data-i'));
          inp.oninput = function () { bom.operations[i].hours = Number(inp.value) || 0; updateLiveCost(); };
        });
        opsHost.querySelectorAll('.bo-del').forEach(function (btn) {
          btn.onclick = function () { bom.operations.splice(Number(btn.getAttribute('data-i')), 1); renderMatsAndOps(); };
        });

        updateLiveCost();
      }

      function updateLiveCost() {
        bom.outputQty = Math.max(0.01, Number(document.getElementById('beOutQty').value) || 1);
        const c = calcBomTotals(bom);
        document.getElementById('beCostSummary').innerHTML =
          '💰 ملخص التكلفة المعيارية: خامات (شاملة الهالك): <b>' + KX.money(c.matCost) + '</b> + تشغيل: <b>' + KX.money(c.opsCost) + '</b> + غير مباشرة: <b>' + KX.money(c.ovCost) + '</b> = الإجمالي: <b>' + KX.money(c.totalCost) + '</b> | <span style="color:var(--green);">تكلفة الوحدة التامة: ' + KX.money(c.unitCost) + '</span>';
      }

      document.getElementById('beOutQty').oninput = updateLiveCost;
      document.getElementById('beAddMat').onclick = function () {
        bom.materials.push({ productId: products[0] ? products[0].id : '', qty: 1, scrapPct: 0 });
        renderMatsAndOps();
      };
      document.getElementById('beAddOp').onclick = function () {
        if (!mfg.stations.length) return UI.toast('أضف محطة عمل أولاً', 'warn');
        bom.operations.push({ stationId: mfg.stations[0].id, hours: 1 });
        renderMatsAndOps();
      };

      renderMatsAndOps();

      document.getElementById('beSaveBtn').onclick = async function () {
        bom.name = document.getElementById('beName').value.trim();
        bom.productId = document.getElementById('beProd').value;
        bom.rawWarehouseId = document.getElementById('beRawWh').value;
        bom.fgWarehouseId = document.getElementById('beFgWh').value;
        bom.isDefault = document.getElementById('beDef').checked;

        if (!bom.name) return UI.toast('يرجى إدخال اسم قائمة مواد الإنتاج', 'error');
        if (!bom.materials.length) return UI.toast('أضف مادة خام واحدة على الأقل', 'error');

        if (bom.isDefault) {
          mfg.boms.forEach(function (x) { if (x.productId === bom.productId) x.isDefault = false; });
        }
        if (isNew) mfg.boms.unshift(bom);
        else {
          const i = mfg.boms.findIndex(function (x) { return x.id === bom.id; });
          if (i >= 0) mfg.boms[i] = bom;
        }
        await saveMfgState(mfg);
        await KX.DB.audit('mfg_bom_save', 'حفظ قائمة مواد إنتاج: ' + bom.name);
        UI.toast('✅ تم حفظ قائمة مواد الإنتاج بنجاح', 'success');
        KX.App.navigate('mfg_bom');
      };
    }

    document.getElementById('btnAddBom').onclick = function () { openBomEditor(null); };
    document.getElementById('bomSearch').oninput = function () { fQ = this.value; renderTable(); };
    document.getElementById('bomStatusF').onchange = function () { fStatus = this.value; renderTable(); };
    renderTable();
  };
  /* ==========================================================================
     2. أوامر التصنيع (Manufacturing Orders — MO)
        صرف الخامات آلياً + استلام الإنتاج التام + قيود اليومية + الهوالك
     ========================================================================== */
  PAGES.mfg_orders = async function (root, param) {
    const state = await getMfgState();
    const mfg = state.mfg;
    const products = await KX.DB.all('products');
    const warehouses = await KX.DB.all('warehouses');

    const prodMap = {};
    products.forEach(function (p) { prodMap[p.id] = p; });
    const whMap = {};
    warehouses.forEach(function (w) { whMap[w.id] = w.name; });

    root.appendChild(UI.pageHeader(
      'أوامر التصنيع والإنتاج (MO)',
      '⚙️',
      'إدارة دورة التصنيع الكاملة: صرف الخامات بإذن صرف مخزني، تسجيل الهوالك، استلام الإنتاج التام، وترحيل قيود اليومية',
      '<button type="button" class="btn btn-green" id="btnNewMo">+ أمر تصنيع جديد</button>'
    ));

    const kpiHost = UI.el('<div id="moKpis"></div>');
    const tableHost = UI.el('<div class="card" style="padding:0;overflow:hidden;"><div id="moTableWrap"></div></div>');
    root.appendChild(kpiHost);
    root.appendChild(tableHost);

    function renderOrders() {
      const draftCnt = mfg.orders.filter(function (o) { return o.status === 'مسودة'; }).length;
      const wipCnt = mfg.orders.filter(function (o) { return o.status === 'قيد التصنيع'; }).length;
      const doneCnt = mfg.orders.filter(function (o) { return o.status === 'مكتمل'; }).length;
      const totalProdCost = KX.sum(mfg.orders.filter(function (o) { return o.status === 'مكتمل'; }).map(function (o) { return Number(o.totalCost || 0); }));

      kpiHost.innerHTML = '<div class="kpi-row" style="grid-template-columns:repeat(4,1fr);">' +
        UI.stat('إجمالي أوامر التصنيع', String(mfg.orders.length), 'c-cyan') +
        UI.stat('قيد التصنيع (WIP)', String(wipCnt), 'c-amber', draftCnt + ' مسودة') +
        UI.stat('أوامر مكتملة', String(doneCnt), 'c-green') +
        UI.stat('تكلفة الإنتاج التام', KX.money(totalProdCost), 'c-violet') +
      '</div>';

      document.getElementById('moTableWrap').innerHTML = UI.table({
        columns: [
          { label: 'رقم الأمر', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'المنتج التام', fmt: function (r) {
            const p = prodMap[r.productId];
            return '<b>' + KX.esc((p && p.name) || r.productName || 'منتج') + '</b><div class="form-hint">الكمية: <b>' + r.qty + '</b> • وحدة: ' + KX.money(r.unitCost || 0) + '</div>';
          } },
          { label: 'التوقيت (البدء / الانتهاء)', fmt: function (r) {
            return '<div class="mono" style="font-size:.78rem;">▶ ' + KX.esc(r.startAt || '—') + '</div>' +
                   '<div class="mono" style="font-size:.78rem;color:var(--muted);">⏹ ' + KX.esc(r.endAt || '—') + '</div>';
          } },
          { label: 'الأذون والقيود المرتبطة', fmt: function (r) {
            const tags = [];
            if (r.issueVoucherNo) tags.push('<span class="badge amber">صرف: ' + KX.esc(r.issueVoucherNo) + '</span>');
            if (r.receiptVoucherNo) tags.push('<span class="badge green">إضافة: ' + KX.esc(r.receiptVoucherNo) + '</span>');
            if (r.journalNos && r.journalNos.length) tags.push('<span class="badge blue">قيود: ' + KX.esc(r.journalNos.join(', ')) + '</span>');
            return tags.length ? tags.join(' ') : '<span class="form-hint">لم يصدر إذن بعد</span>';
          } },
          { label: 'التكلفة الإجمالية', cls: 'num', fmt: function (r) { return '<b>' + KX.money(r.totalCost || 0) + '</b>'; } },
          { label: 'الحالة', fmt: function (r) {
            const cls = r.status === 'مكتمل' ? 'green' : (r.status === 'قيد التصنيع' ? 'amber' : 'gray');
            return UI.badge(r.status, cls);
          } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              const items = [];
              if (r.status === 'مسودة') {
                items.push({
                  icon: '📤',
                  label: 'بدء التصنيع وصرف الخامات (إذن صرف)',
                  onClick: function () { issueRawMaterialsForOrder(r); }
                });
              }
              if (r.status === 'قيد التصنيع') {
                items.push({
                  icon: '✅',
                  label: 'إنهاء التصنيع وإضافة الإنتاج التام للمخزن',
                  onClick: function () { completeManufacturingOrder(r); }
                });
              }
              items.push({
                icon: '🖨️',
                label: 'طباعة أمر التصنيع',
                onClick: function () { printManufacturingOrder(r); }
              });
              if (r.status === 'مسودة') {
                items.push({ divider: true });
                items.push({
                  icon: '🗑️',
                  label: 'حذف الأمر',
                  danger: true,
                  onClick: async function () {
                    if (!(await UI.confirm('حذف أمر التصنيع؟', { danger: true }))) return;
                    mfg.orders = mfg.orders.filter(function (x) { return x.id !== r.id; });
                    await saveMfgState(mfg);
                    renderOrders();
                  }
                });
              }
              return items;
            }
          }
        ],
        rows: mfg.orders,
        emptyMsg: 'لا توجد أوامر تصنيع بعد — اضغط «+ أمر تصنيع جديد» لبدء دورة الإنتاج'
      });
    }

    async function issueRawMaterialsForOrder(order) {
      const ok = await UI.confirm(
        'سيتم إصدار إذن صرف مخزني آلي وسحب كميات المواد الخام (شاملة الهالك) من مستودع (' + (whMap[order.rawWarehouseId] || 'الرئيسي') + ') وترحيل قيد يومية إنتاج تحت التشغيل (WIP). متابعة؟'
      );
      if (!ok) return;

      const issueLines = [];
      let totalMatCost = 0;

      for (let i = 0; i < order.materials.length; i++) {
        const m = order.materials[i];
        const prod = prodMap[m.productId];
        if (!prod) continue;
        const grossQty = KX.round2(Number(m.reqQty || 0) + Number(m.scrapQty || 0));
        const unitCost = Number(prod.cost || 0);
        const lineCost = KX.round2(grossQty * unitCost);
        totalMatCost = KX.round2(totalMatCost + lineCost);

        await adjustProductWarehouseQty(prod, order.rawWarehouseId, -grossQty, null);
        issueLines.push({ productId: prod.id, productName: prod.name, qty: grossQty, unitCost: unitCost, total: lineCost });
      }

      const startStamp = nowDateTime();
      const issueDoc = await recordStockDocument({
        kind: 'issue',
        dateTime: startStamp,
        warehouseId: order.rawWarehouseId,
        refNo: order.no,
        memo: 'صرف خامات لأمر تصنيع رقم ' + order.no + ' (' + order.productName + ')',
        lines: issueLines
      });

      const journalNos = order.journalNos || [];
      if (mfg.cfg.autoPostJournal && totalMatCost > 0) {
        const je = await postMfgJournal(
          'صرف مواد خام لأمر تصنيع ' + order.no + ' — إذن ' + issueDoc.no,
          order.no,
          [
            { accountCode: mfg.cfg.wipAccountCode || '1104', accountName: 'إنتاج تحت التشغيل (WIP)', debit: totalMatCost, credit: 0 },
            { accountCode: mfg.cfg.rawAccountCode || '1103', accountName: 'مخزون المواد الخام', debit: 0, credit: totalMatCost }
          ]
        );
        if (je) journalNos.push(je.no);
      }

      order.status = 'قيد التصنيع';
      order.startAt = startStamp;
      order.issueVoucherNo = issueDoc.no;
      order.actualMatCost = totalMatCost;
      order.journalNos = journalNos;
      await saveMfgState(mfg);
      await KX.DB.audit('mfg_mo_issue', 'صرف خامات أمر التصنيع ' + order.no + ' بإذن ' + issueDoc.no);
      UI.toast('✅ تم صرف الخامات بإذن (' + issueDoc.no + ') وبدء التصنيع', 'success');
      renderOrders();
    }

    async function completeManufacturingOrder(order) {
      const m = UI.modal({
        title: '✅ إنهاء أمر التصنيع واستلام الإنتاج التام: ' + order.no,
        body:
          '<div class="form-grid">' +
            '<div class="form-group"><label>الكمية التامة المنتجة فعلياً</label><input type="number" class="form-control" id="moFinQty" value="' + order.qty + '" min="0.01" step="0.01"></div>' +
            '<div class="form-group"><label>كمية الهالك / التالف غير الصالح</label><input type="number" class="form-control" id="moScrapOut" value="0" min="0" step="0.01"></div>' +
            '<div class="form-group"><label>تاريخ وساعة الانتهاء الفعلي</label><input type="datetime-local" class="form-control" id="moEndAt" value="' + toInputDateTime(nowDateTime()) + '"></div>' +
            '<div class="form-group"><label>مستودع استلام الإنتاج التام</label><select class="form-control" id="moFgWh">' +
              warehouses.map(function (w) { return '<option value="' + w.id + '"' + (w.id === order.fgWarehouseId ? ' selected' : '') + '>' + KX.esc(w.name) + '</option>'; }).join('') +
            '</select></div>' +
          '</div>' +
          '<button type="button" class="btn btn-green" id="moConfirmDone" style="width:100%;margin-top:14px;padding:11px;">🏭 اعتماد الإنهاء وإضافة الإنتاج التام للمخزن</button>',
        footer: false
      });

      m.body.querySelector('#moConfirmDone').onclick = async function () {
        const goodQty = Math.max(0.01, Number(m.body.querySelector('#moFinQty').value) || order.qty);
        const scrapOutQty = Math.max(0, Number(m.body.querySelector('#moScrapOut').value) || 0);
        const endStamp = (m.body.querySelector('#moEndAt').value || '').replace('T', ' ') || nowDateTime();
        const targetWh = m.body.querySelector('#moFgWh').value || order.fgWarehouseId;

        const matCost = Number(order.actualMatCost || order.matCost || 0);
        const opsAndOvCost = KX.round2(Number(order.opsCost || 0) + Number(order.ovCost || 0));
        const grandCost = KX.round2(matCost + opsAndOvCost);

        const totalUnits = goodQty + scrapOutQty;
        const unitCost = KX.round2(grandCost / goodQty);
        const scrapLossValue = scrapOutQty > 0 ? KX.round2((grandCost / totalUnits) * scrapOutQty) : 0;
        const finishedGoodsValue = KX.round2(grandCost - scrapLossValue);

        const fgProd = prodMap[order.productId];
        if (fgProd) {
          await adjustProductWarehouseQty(fgProd, targetWh, goodQty, unitCost);
        }

        const rcvDoc = await recordStockDocument({
          kind: 'receipt',
          dateTime: endStamp,
          warehouseId: targetWh,
          refNo: order.no,
          memo: 'استلام إنتاج تام من أمر تصنيع ' + order.no + ' — تكلفة الوحدة: ' + KX.fmt(unitCost),
          lines: [{
            productId: order.productId,
            productName: order.productName,
            qty: goodQty,
            unitCost: unitCost,
            total: finishedGoodsValue
          }]
        });

        const journalNos = order.journalNos || [];
        if (mfg.cfg.autoPostJournal && grandCost > 0) {
          const jLines = [
            { accountCode: mfg.cfg.fgAccountCode || '1103', accountName: 'مخزون الإنتاج التام', debit: finishedGoodsValue, credit: 0 }
          ];
          if (scrapLossValue > 0) {
            jLines.push({ accountCode: mfg.cfg.scrapLossAccountCode || '5205', accountName: 'خسائر وهوالك التصنيع', debit: scrapLossValue, credit: 0 });
          }
          if (matCost > 0) {
            jLines.push({ accountCode: mfg.cfg.wipAccountCode || '1104', accountName: 'إنتاج تحت التشغيل (WIP)', debit: 0, credit: matCost });
          }
          if (opsAndOvCost > 0) {
            jLines.push({ accountCode: mfg.cfg.overheadAccountCode || '5201', accountName: 'تكاليف التشغيل والصناعية غير المباشرة', debit: 0, credit: opsAndOvCost });
          }
          const je = await postMfgJournal('إقفال أمر تصنيع ' + order.no + ' واستلام الإنتاج التام بإذن ' + rcvDoc.no, order.no, jLines);
          if (je) journalNos.push(je.no);
        }

        order.status = 'مكتمل';
        order.endAt = endStamp;
        order.producedQty = goodQty;
        order.scrapOutQty = scrapOutQty;
        order.receiptVoucherNo = rcvDoc.no;
        order.totalCost = grandCost;
        order.unitCost = unitCost;
        order.journalNos = journalNos;

        await saveMfgState(mfg);
        await KX.DB.audit('mfg_mo_complete', 'إنهاء أمر التصنيع ' + order.no + ' وإضافة ' + goodQty + ' وحدة بإذن ' + rcvDoc.no);
        m.close();
        UI.toast('✅ تم إنهاء التصنيع وإضافة الإنتاج التام بإذن (' + rcvDoc.no + ') وترحيل القيد!', 'success');
        renderOrders();
      };
    }

    function printManufacturingOrder(order) {
      const matRows = (order.materials || []).map(function (m, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + KX.esc(m.productName) + '</td><td>' + m.reqQty + '</td><td>' + m.scrapQty + '</td><td><b>' + KX.round2(m.reqQty + m.scrapQty) + '</b></td></tr>';
      }).join('');
      UI.printDoc('أمر تصنيع رقم ' + order.no,
        '<div class="meta"><div>المنتج التام: <b>' + KX.esc(order.productName) + '</b></div><div>الكمية المطلوبة: <b>' + order.qty + '</b></div><div>الحالة: <b>' + order.status + '</b></div></div>' +
        '<div class="meta"><div>توقيت البدء: <b>' + KX.esc(order.startAt || '—') + '</b></div><div>توقيت الانتهاء: <b>' + KX.esc(order.endAt || '—') + '</b></div><div>إذن الصرف / الإضافة: <b>' + KX.esc((order.issueVoucherNo || '—') + ' / ' + (order.receiptVoucherNo || '—')) + '</b></div></div>' +
        '<table><thead><tr><th>#</th><th>المادة الخام</th><th>الكمية الصافية</th><th>الهالك</th><th>الإجمالي المسحوب</th></tr></thead><tbody>' + matRows + '</tbody></table>' +
        '<div style="margin-top:12px;font-weight:900;">التكلفة الإجمالية: ' + KX.money(order.totalCost || 0) + ' | تكلفة الوحدة التامة: ' + KX.money(order.unitCost || 0) + '</div>'
      );
    }

    async function openNewMoPage(presetBomId) {
      if (!mfg.boms.length) {
        return UI.toast('يرجى إنشاء قائمة مواد إنتاج (BOM) أولاً قبل إصدار أمر تصنيع', 'warn');
      }
      const bomOpts = mfg.boms.map(function (b) {
        const p = prodMap[b.productId];
        return '<option value="' + b.id + '"' + (b.id === presetBomId ? ' selected' : '') + '>' + KX.esc(b.name) + ' — (' + KX.esc((p && p.name) || '') + ')</option>';
      }).join('');
      const whOpts = warehouses.map(function (w) {
        return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>';
      }).join('');

      root.innerHTML = '';
      root.appendChild(UI.pageHeader(
        'إصدار أمر تصنيع جديد (MO)',
        '⚙️',
        'تحديد قائمة مواد الإنتاج، الكمية، توقيت البدء بالساعة، ومستودعات الصرف والاستلام في صفحة كاملة',
        '<button type="button" class="btn btn-outline" id="nmBackBtn">↩️ رجوع لأوامر التصنيع</button>'
      ));

      const card = UI.el(
        '<div class="card">' +
          '<div class="form-grid" style="margin-bottom:16px;">' +
            '<div class="form-group"><label class="req">قائمة مواد الإنتاج (BOM)</label><select class="form-control" id="nmBom">' + bomOpts + '</select></div>' +
            '<div class="form-group"><label class="req">الكمية المطلوب تصنيعها</label><input type="number" class="form-control" id="nmQty" value="10" min="0.01" step="0.01"></div>' +
            '<div class="form-group"><label>تاريخ وساعة البدء المجدولة</label><input type="datetime-local" class="form-control" id="nmStart" value="' + toInputDateTime(nowDateTime()) + '"></div>' +
            '<div class="form-group"><label>مستودع سحب الخامات</label><select class="form-control" id="nmRawWh">' + whOpts + '</select></div>' +
            '<div class="form-group"><label>مستودع الإنتاج التام</label><select class="form-control" id="nmFgWh">' + whOpts + '</select></div>' +
          '</div>' +
          '<div id="nmPreviewBox" style="margin:14px 0;"></div>' +
          '<div class="flex-row" style="gap:10px;">' +
            '<button type="button" class="btn btn-green" id="nmCreateBtn" style="padding:10px 24px;">💾 حفظ أمر التصنيع (مسودة)</button>' +
            '<button type="button" class="btn btn-outline" id="nmCancelBtn">إلغاء</button>' +
          '</div>' +
        '</div>'
      );
      root.appendChild(card);

      document.getElementById('nmBackBtn').onclick = function () { KX.App.navigate('mfg_orders'); };
      document.getElementById('nmCancelBtn').onclick = function () { KX.App.navigate('mfg_orders'); };

      function refreshPreview() {
        const bom = mfg.boms.find(function (b) { return b.id === document.getElementById('nmBom').value; }) || mfg.boms[0];
        const qty = Math.max(0.01, Number(document.getElementById('nmQty').value) || 1);
        const ratio = qty / Math.max(0.01, Number(bom.outputQty || 1));

        let matCost = 0;
        const rows = (bom.materials || []).map(function (mat) {
          const p = prodMap[mat.productId] || {};
          const reqQty = KX.round2(Number(mat.qty || 0) * ratio);
          const scrapQty = KX.round2(reqQty * (Number(mat.scrapPct || 0) / 100));
          const totalReq = KX.round2(reqQty + scrapQty);
          const unitCost = Number(p.cost || 0);
          matCost += totalReq * unitCost;
          const avail = Number((p.stockByWh && p.stockByWh[document.getElementById('nmRawWh').value]) ?? p.qtyAll ?? 0);
          const okStock = avail >= totalReq;
          return '<tr><td><b>' + KX.esc(p.name || 'خامة') + '</b></td><td class="num">' + reqQty + '</td><td class="num">' + scrapQty + '</td><td class="num"><b>' + totalReq + '</b></td><td class="num">' + (okStock ? '<span class="text-green">' + avail + ' متاح</span>' : '<span class="text-red">' + avail + ' (نقص)</span>') + '</td></tr>';
        }).join('');

        let opsCost = 0;
        (bom.operations || []).forEach(function (op) {
          const st = mfg.stations.find(function (x) { return x.id === op.stationId; });
          opsCost += (Number(op.hours || 0) * ratio) * (st ? Number(st.hourlyRate || 0) : 0);
        });
        let ovCost = 0;
        (mfg.overheads || []).forEach(function (ov) {
          if (ov.type === 'fixed_per_unit') ovCost += Number(ov.value || 0) * qty;
          else if (ov.type === 'pct_of_mat') ovCost += matCost * (Number(ov.value || 0) / 100);
        });

        const total = KX.round2(matCost + opsCost + ovCost);
        const uCost = KX.round2(total / qty);

        document.getElementById('nmPreviewBox').innerHTML =
          '<div class="table-wrap"><table class="kx-table"><thead><tr><th>المادة الخام</th><th>الكمية الصافية</th><th>الهالك</th><th>الإجمالي المطلوب</th><th>رصيد المخزن</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<div style="margin-top:8px;padding:12px;background:var(--primary-50);border:1px solid #bfdbfe;border-radius:8px;font-weight:800;">' +
            'التكلفة التقديرية الإجمالية: <b>' + KX.money(total) + '</b> • تكلفة الوحدة المتوقعة: <b style="color:var(--green);">' + KX.money(uCost) + '</b>' +
          '</div>';
      }

      document.getElementById('nmBom').onchange = function () {
        const b = mfg.boms.find(function (x) { return x.id === this.value; });
        if (b && b.rawWarehouseId) document.getElementById('nmRawWh').value = b.rawWarehouseId;
        if (b && b.fgWarehouseId) document.getElementById('nmFgWh').value = b.fgWarehouseId;
        refreshPreview();
      };
      document.getElementById('nmQty').oninput = refreshPreview;
      document.getElementById('nmRawWh').onchange = refreshPreview;
      refreshPreview();

      document.getElementById('nmCreateBtn').onclick = async function () {
        const bom = mfg.boms.find(function (b) { return b.id === document.getElementById('nmBom').value; });
        const qty = Math.max(0.01, Number(document.getElementById('nmQty').value) || 1);
        const ratio = qty / Math.max(0.01, Number(bom.outputQty || 1));
        const prod = prodMap[bom.productId] || {};

        let matCost = 0;
        const mats = (bom.materials || []).map(function (mat) {
          const p = prodMap[mat.productId] || {};
          const reqQty = KX.round2(Number(mat.qty || 0) * ratio);
          const scrapQty = KX.round2(reqQty * (Number(mat.scrapPct || 0) / 100));
          matCost += (reqQty + scrapQty) * Number(p.cost || 0);
          return { productId: mat.productId, productName: p.name || 'خامة', reqQty: reqQty, scrapQty: scrapQty };
        });

        let opsCost = 0;
        (bom.operations || []).forEach(function (op) {
          const st = mfg.stations.find(function (x) { return x.id === op.stationId; });
          opsCost += (Number(op.hours || 0) * ratio) * (st ? Number(st.hourlyRate || 0) : 0);
        });
        let ovCost = 0;
        (mfg.overheads || []).forEach(function (ov) {
          if (ov.type === 'fixed_per_unit') ovCost += Number(ov.value || 0) * qty;
          else if (ov.type === 'pct_of_mat') ovCost += matCost * (Number(ov.value || 0) / 100);
        });

        const seq = await KX.DB.nextNo('order');
        const moNo = 'MO-' + String(1000 + seq);
        const totalCost = KX.round2(matCost + opsCost + ovCost);

        const newOrder = {
          id: KX.uid('mo'),
          no: moNo,
          bomId: bom.id,
          productId: bom.productId,
          productName: prod.name || bom.name,
          qty: qty,
          startAt: (document.getElementById('nmStart').value || '').replace('T', ' ') || nowDateTime(),
          endAt: '',
          rawWarehouseId: document.getElementById('nmRawWh').value,
          fgWarehouseId: document.getElementById('nmFgWh').value,
          materials: mats,
          matCost: KX.round2(matCost),
          opsCost: KX.round2(opsCost),
          ovCost: KX.round2(ovCost),
          totalCost: totalCost,
          unitCost: KX.round2(totalCost / qty),
          status: 'مسودة',
          journalNos: [],
          createdAt: KX.now()
        };

        mfg.orders.unshift(newOrder);
        await saveMfgState(mfg);
        await KX.DB.audit('mfg_mo_create', 'إنشاء أمر تصنيع ' + moNo);
        UI.toast('✅ تم إنشاء أمر التصنيع ' + moNo + ' بنجاح', 'success');
        KX.App.navigate('mfg_orders');
      };
    }

    document.getElementById('btnNewMo').onclick = function () { openNewMoPage(null); };
    renderOrders();
    if (param && param.createFromBomId) openNewMoPage(param.createFromBomId);
  };

  /* ==========================================================================
     3. خطط الإنتاج (Production Plans)
     ========================================================================== */
  PAGES.mfg_plans = async function (root) {
    const state = await getMfgState();
    const mfg = state.mfg;
    const products = await KX.DB.all('products');
    const prodMap = {};
    products.forEach(function (p) { prodMap[p.id] = p; });

    root.appendChild(UI.pageHeader(
      'خطط الإنتاج والجدولة',
      '📅',
      'جدولة دفعات الإنتاج الشهرية والأسبوعية وتحويلها إلى أوامر تصنيع مباشرة',
      '<button type="button" class="btn btn-green" id="btnAddPlan">+ خطة إنتاج جديدة</button>'
    ));

    const host = UI.el('<div class="card" style="padding:0;overflow:hidden;"><div id="planTableWrap"></div></div>');
    root.appendChild(host);

    function renderPlans() {
      document.getElementById('planTableWrap').innerHTML = UI.table({
        columns: [
          { label: 'رقم الخطة', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'اسم الخطة', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'المنتج المستهدف', fmt: function (r) { return KX.esc((prodMap[r.productId] && prodMap[r.productId].name) || '—'); } },
          { label: 'الكمية المخططة', cls: 'num', key: 'targetQty', fmt: function (v) { return '<b>' + KX.fmt(v) + '</b>'; } },
          { label: 'الفترة الزمنية', fmt: function (r) { return KX.esc(r.fromDate + ' → ' + r.toDate); } },
          { label: 'الحالة', fmt: function (r) { return UI.badge(r.status || 'مجدولة', 'blue'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '⚙️', label: 'تحويل إلى أمر تصنيع', onClick: function () { KX.App.navigate('mfg_orders'); } },
                {
                  icon: '🗑️',
                  label: 'حذف',
                  danger: true,
                  onClick: async function () {
                    mfg.plans = mfg.plans.filter(function (x) { return x.id !== r.id; });
                    await saveMfgState(mfg);
                    renderPlans();
                  }
                }
              ];
            }
          }
        ],
        rows: mfg.plans,
        emptyMsg: 'لا توجد خطط إنتاج مجدولة حالياً'
      });
    }

    document.getElementById('btnAddPlan').onclick = async function () {
      await UI.formModal({
        title: '+ إضافة خطة إنتاج',
        fields: [
          { name: 'name', label: 'عنوان خطة الإنتاج', required: true, placeholder: 'مثال: خطة إنتاج شهر يناير' },
          { name: 'productId', label: 'المنتج المستهدف', type: 'select', options: products.map(function (p) { return { value: p.id, label: p.name }; }) },
          { name: 'targetQty', label: 'الكمية المستهدفة', type: 'number', value: 100, min: 1 },
          { name: 'fromDate', label: 'تاريخ البدء', type: 'date', value: KX.today() },
          { name: 'toDate', label: 'تاريخ الانتهاء', type: 'date', value: KX.today() }
        ],
        submitLabel: 'حفظ الخطة',
        onSubmit: async function (v) {
          mfg.plans.unshift({
            id: KX.uid('pln'),
            code: 'PLN-' + Math.floor(100 + Math.random() * 899),
            name: v.name,
            productId: v.productId,
            targetQty: Number(v.targetQty) || 1,
            fromDate: v.fromDate,
            toDate: v.toDate,
            status: 'مجدولة'
          });
          await saveMfgState(mfg);
          UI.toast('✅ تم حفظ خطة الإنتاج', 'success');
          renderPlans();
        }
      });
    };

    renderPlans();
  };

  /* ==========================================================================
     4. محطات العمل (Workstations)
     ========================================================================== */
  PAGES.mfg_stations = async function (root) {
    const state = await getMfgState();
    const mfg = state.mfg;

    root.appendChild(UI.pageHeader(
      'محطات العمل وخطوط الإنتاج',
      '🏭',
      'إدارة خطوط الإنتاج والماكينات وتحديد تكلفة الساعة التشغيلية لكل محطة',
      '<button type="button" class="btn btn-green" id="btnAddWs">+ محطة عمل جديدة</button>'
    ));

    const host = UI.el('<div class="card" style="padding:0;overflow:hidden;"><div id="wsTableWrap"></div></div>');
    root.appendChild(host);

    function renderStations() {
      document.getElementById('wsTableWrap').innerHTML = UI.table({
        columns: [
          { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'اسم محطة العمل', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'تكلفة الساعة التشغيلية', cls: 'num', key: 'hourlyRate', fmt: function (v) { return '<b>' + KX.money(v) + '</b> / ساعة'; } },
          { label: 'ساعات العمل اليومية', cls: 'num', key: 'capacityPerDay', fmt: function (v) { return v + ' ساعة'; } },
          { label: 'الحالة', fmt: function (r) { return r.active === false ? UI.badge('موقوف', 'gray') : UI.badge('نشط', 'green'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                {
                  icon: '🗑️',
                  label: 'حذف',
                  danger: true,
                  onClick: async function () {
                    mfg.stations = mfg.stations.filter(function (x) { return x.id !== r.id; });
                    await saveMfgState(mfg);
                    renderStations();
                  }
                }
              ];
            }
          }
        ],
        rows: mfg.stations,
        emptyMsg: 'لا توجد محطات عمل مسجلة'
      });
    }

    document.getElementById('btnAddWs').onclick = async function () {
      await UI.formModal({
        title: '+ إضافة محطة عمل / خط إنتاج',
        fields: [
          { name: 'name', label: 'اسم محطة العمل', required: true },
          { name: 'hourlyRate', label: 'تكلفة الساعة التشغيلية (عمالة + طاقة)', type: 'number', value: 80, min: 0 },
          { name: 'capacityPerDay', label: 'ساعات العمل اليومية', type: 'number', value: 8, min: 1 }
        ],
        submitLabel: 'حفظ المحطة',
        onSubmit: async function (v) {
          mfg.stations.push({
            id: KX.uid('ws'),
            code: 'WS-' + Math.floor(100 + Math.random() * 899),
            name: v.name,
            hourlyRate: Number(v.hourlyRate) || 0,
            capacityPerDay: Number(v.capacityPerDay) || 8,
            active: true
          });
          await saveMfgState(mfg);
          UI.toast('✅ تم إضافة محطة العمل', 'success');
          renderStations();
        }
      });
    };

    renderStations();
  };

  /* ==========================================================================
     5. التكاليف الصناعية غير المباشرة (Indirect Manufacturing Overheads)
     ========================================================================== */
  PAGES.mfg_overhead = async function (root) {
    const state = await getMfgState();
    const mfg = state.mfg;

    root.appendChild(UI.pageHeader(
      'التكاليف الصناعية غير المباشرة',
      '💸',
      'تحديد بنود التكاليف الإضافية المحمّلة على أوامر التصنيع (كهرباء، صيانة، إهلاك، إشراف)',
      '<button type="button" class="btn btn-green" id="btnAddOv">+ بند تكلفة غير مباشرة</button>'
    ));

    const host = UI.el('<div class="card" style="padding:0;overflow:hidden;"><div id="ovTableWrap"></div></div>');
    root.appendChild(host);

    function renderOverheads() {
      document.getElementById('ovTableWrap').innerHTML = UI.table({
        columns: [
          { label: 'بند التكلفة', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'طريقة التحميل', key: 'type', fmt: function (v) { return v === 'fixed_per_unit' ? 'مبلغ ثابت لكل وحدة منتجة' : 'نسبة مئوية % من تكلفة الخامات'; } },
          { label: 'القيمة / النسبة', cls: 'num', fmt: function (r) { return r.type === 'fixed_per_unit' ? ('<b>' + KX.money(r.value) + '</b> / وحدة') : ('<b>' + r.value + '%</b>'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                {
                  icon: '🗑️',
                  label: 'حذف',
                  danger: true,
                  onClick: async function () {
                    mfg.overheads = mfg.overheads.filter(function (x) { return x.id !== r.id; });
                    await saveMfgState(mfg);
                    renderOverheads();
                  }
                }
              ];
            }
          }
        ],
        rows: mfg.overheads,
        emptyMsg: 'لا توجد بنود تكاليف غير مباشرة'
      });
    }

    document.getElementById('btnAddOv').onclick = async function () {
      await UI.formModal({
        title: '+ إضافة بند تكلفة غير مباشرة',
        fields: [
          { name: 'name', label: 'اسم البند', required: true, placeholder: 'مثال: إهلاك ماكينات / كهرباء صناعية' },
          { name: 'type', label: 'طريقة التحميل', type: 'select', options: [
            { value: 'fixed_per_unit', label: 'مبلغ ثابت لكل وحدة منتجة' },
            { value: 'pct_of_mat', label: 'نسبة مئوية % من تكلفة الخامات' }
          ] },
          { name: 'value', label: 'القيمة أو النسبة', type: 'number', value: 5, min: 0, step: 0.1 }
        ],
        submitLabel: 'حفظ البند',
        onSubmit: async function (v) {
          mfg.overheads.push({ id: KX.uid('ov'), name: v.name, type: v.type, value: Number(v.value) || 0 });
          await saveMfgState(mfg);
          UI.toast('✅ تم إضافة البند', 'success');
          renderOverheads();
        }
      });
    };

    renderOverheads();
  };

  /* ==========================================================================
     6. إعدادات التصنيع والتوجيه المحاسبي (Manufacturing Settings)
     ========================================================================== */
  PAGES.mfg_settings = async function (root) {
    const state = await getMfgState();
    const mfg = state.mfg;
    const warehouses = await KX.DB.all('warehouses');
    const whOpts = '<option value="">— الفرع / المستودع الافتراضي —</option>' +
      warehouses.map(function (w) { return '<option value="' + w.id + '">' + KX.esc(w.name) + '</option>'; }).join('');

    root.appendChild(UI.pageHeader(
      'إعدادات التصنيع والتوجيه المحاسبي',
      '🔧',
      'ضبط مستودعات الخامات والإنتاج التام الافتراضية وحسابات قيود اليومية الآلية للتصنيع'
    ));

    const card = UI.el(
      '<div class="card">' +
        '<div class="card-title">🏬 المستودعات الافتراضية للتصنيع</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>مستودع صرف المواد الخام الافتراضي</label><select class="form-control" id="mcRawWh">' + whOpts + '</select></div>' +
          '<div class="form-group"><label>مستودع استلام الإنتاج التام الافتراضي</label><select class="form-control" id="mcFgWh">' + whOpts + '</select></div>' +
        '</div>' +
        '<div class="card-title" style="margin-top:18px;">📒 التوجيه المحاسبي لقيود التصنيع الآلية</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>كود حساب إنتاج تحت التشغيل (WIP)</label><input class="form-control mono" id="mcWipAcc" value="' + KX.esc(mfg.cfg.wipAccountCode || '1104') + '"></div>' +
          '<div class="form-group"><label>كود حساب مخزون المواد الخام</label><input class="form-control mono" id="mcRawAcc" value="' + KX.esc(mfg.cfg.rawAccountCode || '1103') + '"></div>' +
          '<div class="form-group"><label>كود حساب مخزون الإنتاج التام</label><input class="form-control mono" id="mcFgAcc" value="' + KX.esc(mfg.cfg.fgAccountCode || '1103') + '"></div>' +
          '<div class="form-group"><label>كود حساب التكاليف الصناعية غير المباشرة</label><input class="form-control mono" id="mcOvAcc" value="' + KX.esc(mfg.cfg.overheadAccountCode || '5201') + '"></div>' +
          '<div class="form-group"><label>كود حساب خسائر وهوالك التصنيع</label><input class="form-control mono" id="mcScrapAcc" value="' + KX.esc(mfg.cfg.scrapLossAccountCode || '5205') + '"></div>' +
          '<div class="form-group" style="justify-content:center;"><label class="check-line"><input type="checkbox" id="mcAutoJe"' + (mfg.cfg.autoPostJournal !== false ? ' checked' : '') + '> ترحيل قيود اليومية آلياً عند الصرف والإنهاء</label></div>' +
        '</div>' +
        '<button type="button" class="btn btn-primary" id="mcSaveBtn" style="margin-top:16px;">💾 حفظ إعدادات التصنيع</button>' +
      '</div>'
    );
    root.appendChild(card);

    document.getElementById('mcRawWh').value = mfg.cfg.rawWarehouseId || '';
    document.getElementById('mcFgWh').value = mfg.cfg.fgWarehouseId || '';

    document.getElementById('mcSaveBtn').onclick = async function () {
      mfg.cfg.rawWarehouseId = document.getElementById('mcRawWh').value;
      mfg.cfg.fgWarehouseId = document.getElementById('mcFgWh').value;
      mfg.cfg.wipAccountCode = document.getElementById('mcWipAcc').value.trim() || '1104';
      mfg.cfg.rawAccountCode = document.getElementById('mcRawAcc').value.trim() || '1103';
      mfg.cfg.fgAccountCode = document.getElementById('mcFgAcc').value.trim() || '1103';
      mfg.cfg.overheadAccountCode = document.getElementById('mcOvAcc').value.trim() || '5201';
      mfg.cfg.scrapLossAccountCode = document.getElementById('mcScrapAcc').value.trim() || '5205';
      mfg.cfg.autoPostJournal = document.getElementById('mcAutoJe').checked;
      await saveMfgState(mfg);
      UI.toast('✅ تم حفظ إعدادات التصنيع والتوجيه المحاسبي', 'success');
    };
  };
})();
