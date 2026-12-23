/* korvexa-manufacturing.js v1.0 — موديول التصنيع المتكامل (BOM + أوامر التصنيع + التكلفة الفعلية + محطات العمل + التكاليف غير المباشرة) */
(function () {
  'use strict';

  function G(id) { return document.getElementById(id); }

  // 1. الوصول لقاعدة البيانات الحية والمحلية
  function getLiveDB() {
    var res = { dbObj: null, lsKey: null, isLive: false };
    if (typeof db !== 'undefined' && db && typeof db === 'object') {
      res.dbObj = db; res.isLive = true;
    } else if (window.db && typeof window.db === 'object') {
      res.dbObj = window.db; res.isLive = true;
    }
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var raw = localStorage.getItem(k);
        if (raw && raw.indexOf('"products"') !== -1 && raw.indexOf('"journal"') !== -1) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.products)) {
            res.lsKey = k;
            if (!res.dbObj) res.dbObj = parsed;
            break;
          }
        }
      }
    } catch (e) {}
    return res;
  }

  function saveAll(live, msg) {
    if (live.lsKey && live.dbObj) {
      live.dbObj.updatedAt = new Date().toISOString();
      localStorage.setItem(live.lsKey, JSON.stringify(live.dbObj));
    }
    if (typeof db !== 'undefined' && db) {
      if (!live.isLive && live.dbObj) Object.assign(db, live.dbObj);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
    }
    if (typeof toast === 'function') toast('✅ ' + msg);
  }

  function getMfgData() {
    return {
      boms: JSON.parse(localStorage.getItem('kv_mfg_boms') || '[]'),
      orders: JSON.parse(localStorage.getItem('kv_mfg_orders') || '[]'),
      stations: JSON.parse(localStorage.getItem('kv_mfg_stations') || '[{"code":"WS-01","name":"خط التجميع الرئيسي","hourlyCost":50},{"code":"WS-02","name":"قسم التقطيع والتجهيز","hourlyCost":40}]'),
      indirects: JSON.parse(localStorage.getItem('kv_mfg_indirects') || '[]'),
      plans: JSON.parse(localStorage.getItem('kv_mfg_plans') || '[]'),
      cfg: JSON.parse(localStorage.getItem('kv_mfg_cfg') || '{"wipAcc":"1205","fgAcc":"1104","rmAcc":"1104","moPrefix":"MO-","bomPrefix":"BOM-"}')
    };
  }

  function saveMfgData(data) {
    if (data.boms) localStorage.setItem('kv_mfg_boms', JSON.stringify(data.boms));
    if (data.orders) localStorage.setItem('kv_mfg_orders', JSON.stringify(data.orders));
    if (data.stations) localStorage.setItem('kv_mfg_stations', JSON.stringify(data.stations));
    if (data.indirects) localStorage.setItem('kv_mfg_indirects', JSON.stringify(data.indirects));
    if (data.plans) localStorage.setItem('kv_mfg_plans', JSON.stringify(data.plans));
    if (data.cfg) localStorage.setItem('kv_mfg_cfg', JSON.stringify(data.cfg));
  }

  // 2. تحديث قائمة "التصنيع" في السايدبار بكل العناصر الـ 6 كما في الصورة
  function upgradeManufacturingSidebar() {
    var navWrap = G('kvGroupedNav');
    if (!navWrap || navWrap.dataset.mfgUpgraded === '1') return;

    var groups = navWrap.querySelectorAll('.kv-nav-group');
    groups.forEach(function (grp) {
      var titleEl = grp.querySelector('.kv-grp-title-txt');
      if (!titleEl || titleEl.textContent.indexOf('المخزون والتصنيع') === -1) return;

      // إضافة مجموعة مستقلة باسم "التصنيع" مثل دفترة تماماً
      if (!G('kv_grp_mfg_dedicated')) {
        var mfgGrp = document.createElement('div');
        mfgGrp.id = 'kv_grp_mfg_dedicated';
        mfgGrp.className = 'kv-nav-group';

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kv-grp-btn';
        btn.innerHTML =
          '<span class="kv-grp-left"><span class="kv-grp-icon">🏭</span><span class="kv-grp-title-txt">التصنيع</span></span>' +
          '<span class="kv-grp-arrow">▼</span>';

        var subBox = document.createElement('div');
        subBox.className = 'kv-grp-items';

        var mfgItems = [
          { label: 'قائمة مواد الإنتاج (BOM)', fn: openBOMListScreen },
          { label: 'خطط الإنتاج', fn: openProductionPlansModal },
          { label: 'أوامر التصنيع', fn: openManufacturingOrdersScreen },
          { label: 'التكاليف غير المباشرة', fn: openIndirectCostsModal },
          { label: 'محطات العمل', fn: openWorkstationsModal },
          { label: 'إعدادات التصنيع', isSettings: true, fn: openMfgSettingsModal }
        ];

        mfgItems.forEach(function (it) {
          var sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'kv-sub-item' + (it.isSettings ? ' is-settings' : '');
          sb.innerHTML = '<span>' + (it.isSettings ? '⚙️ ' : '• ') + it.label + '</span>';
          sb.onclick = function () {
            navWrap.querySelectorAll('.kv-grp-btn').forEach(function (x) { x.classList.remove('active-group'); });
            btn.classList.add('active-group');
            it.fn();
          };
          subBox.appendChild(sb);
        });

        btn.onclick = function () {
          var isOpen = subBox.classList.contains('open');
          navWrap.querySelectorAll('.kv-grp-items').forEach(function (x) { x.classList.remove('open'); });
          navWrap.querySelectorAll('.kv-grp-btn').forEach(function (x) { x.classList.remove('open'); });
          if (!isOpen) { subBox.classList.add('open'); btn.classList.add('open'); }
        };

        mfgGrp.appendChild(btn);
        mfgGrp.appendChild(subBox);
        grp.parentElement.insertBefore(mfgGrp, grp.nextSibling);
      }

      navWrap.dataset.mfgUpgraded = '1';
    });
  }

  // 3. شاشة "قائمة مواد الإنتاج (BOM)" — مطابقة للصورة 1
  function openBOMListScreen() {
    var old = G('kvMfgScreen'); if (old) old.remove();
    var mfg = getMfgData();

    var screen = document.createElement('div');
    screen.id = 'kvMfgScreen';
    screen.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99990;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';

    function renderList(filterText) {
      var q = (filterText || '').trim().toLowerCase();
      var list = mfg.boms.filter(function (b) {
        if (!q) return true;
        return (b.name + ' ' + b.code + ' ' + b.productName).toLowerCase().indexOf(q) !== -1;
      });

      var rowsHtml = list.length ? list.map(function (b, idx) {
        return '<tr style="border-bottom:1px solid #f1f5f9;cursor:pointer;" class="bom-row" data-idx="' + idx + '">' +
          '<td style="padding:12px;font-weight:700;color:#0f172a;">' + b.name + '</td>' +
          '<td style="padding:12px;"><span style="background:#f1f5f9;padding:4px 10px;border-radius:6px;font-weight:600;color:#334155;">' + b.productName + ' <small style="color:#64748b;">#' + b.code + '</small></span></td>' +
          '<td style="padding:12px;text-align:center;font-weight:bold;">' + b.outputQty + '</td>' +
          '<td style="padding:12px;font-weight:800;color:#0f172a;">' + Number(b.totalCost || 0).toFixed(2) + ' ج.م</td>' +
          '<td style="padding:12px;"><span style="color:#10b981;font-weight:bold;">● نشط</span></td>' +
          '<td style="padding:12px;text-align:center;">' +
            '<button type="button" class="bom-dots" data-idx="' + idx + '" style="background:#e2e8f0;border:none;border-radius:6px;padding:4px 10px;font-weight:bold;cursor:pointer;">•••</button>' +
          '</td></tr>';
      }).join('') : '<tr><td colspan="6" style="text-align:center;padding:30px;color:#64748b;">لا توجد قوائم مواد إنتاج مسجلة. اضغط على <b>+ أضف قائمة مواد الإنتاج</b> للبدء.</td></tr>';

      screen.innerHTML =
        '<div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;">' +
          '<div style="display:flex;gap:10px;align-items:center;">' +
            '<button type="button" id="bomNewBtn" style="background:#10b981;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:bold;cursor:pointer;">+ أضف قائمة مواد الإنتاج</button>' +
            '<button type="button" id="bomGoOrders" style="background:#2563eb;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:bold;cursor:pointer;">🏭 أوامر التصنيع</button>' +
            '<button type="button" id="bomClose" style="background:#fee2e2;color:#dc2626;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">✖ إغلاق</button>' +
          '</div>' +
          '<h3 style="margin:0;color:#0f172a;">📋 قائمة مواد الإنتاج (BOM)</h3>' +
        '</div>' +

        '<div style="max-width:1180px;margin:20px auto;padding:0 16px;">' +
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:16px;display:flex;gap:10px;">' +
            '<input id="bomSearchInp" value="' + (filterText || '') + '" placeholder="🔍 البحث بواسطة الاسم أو الكود أو المنتج الرئيسي..." style="flex:1;padding:9px 14px;border:1px solid #cbd5e1;border-radius:8px;">' +
            '<button type="button" id="bomSearchBtn" style="background:#f1f5f9;border:1px solid #cbd5e1;padding:0 18px;border-radius:8px;font-weight:bold;cursor:pointer;">بحث</button>' +
          '</div>' +

          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">' +
            '<table style="width:100%;border-collapse:collapse;font-size:.88rem;">' +
              '<thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#475569;">' +
                '<th style="padding:12px;text-align:right;">الاسم</th>' +
                '<th style="padding:12px;text-align:right;">المنتج الرئيسي</th>' +
                '<th style="padding:12px;text-align:center;">كمية الإنتاج</th>' +
                '<th style="padding:12px;text-align:right;">التكلفة الإجمالية</th>' +
                '<th style="padding:12px;text-align:right;">الحالة</th>' +
                '<th style="padding:12px;text-align:center;">إجراءات</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      G('bomClose').onclick = function () { screen.remove(); };
      G('bomNewBtn').onclick = function () { openBOMEditorModal(null); };
      G('bomGoOrders').onclick = function () { screen.remove(); openManufacturingOrdersScreen(); };
      G('bomSearchBtn').onclick = function () { renderList(G('bomSearchInp').value); };

      screen.querySelectorAll('.bom-row').forEach(function (r) {
        r.onclick = function (ev) {
          if (ev.target.closest('.bom-dots')) return;
          var bObj = list[Number(r.getAttribute('data-idx'))];
          openBOMDetailsScreen(bObj);
        };
      });

      screen.querySelectorAll('.bom-dots').forEach(function (btn) {
        btn.onclick = function (ev) {
          ev.stopPropagation();
          var bObj = list[Number(btn.getAttribute('data-idx'))];
          openBOMDetailsScreen(bObj);
        };
      });
    }

    document.body.appendChild(screen);
    renderList('');
  }

  // 4. شاشة تفاصيل قائمة مواد الإنتاج (مطابقة للصورة 2 مع زر "+ إنشاء أمر تصنيع" والشريط الأسود للتكلفة)
  function openBOMDetailsScreen(bom) {
    var old = G('kvBomDetail'); if (old) old.remove();
    var mfg = getMfgData();

    var matRows = (bom.materials || []).map(function (m) {
      var sub = Number(m.price || 0) * Number(m.qty || 0);
      return '<tr style="border-bottom:1px solid #f1f5f9;">' +
        '<td style="padding:10px;font-weight:bold;">' + m.name + '</td>' +
        '<td style="padding:10px;">' + Number(m.price || 0).toFixed(2) + ' ج.م</td>' +
        '<td style="padding:10px;">' + m.qty + '</td>' +
        '<td style="padding:10px;">المخزن الرئيسي</td>' +
        '<td style="padding:10px;font-weight:bold;">' + sub.toFixed(2) + ' ج.م</td></tr>';
    }).join('');

    var expTotal = (bom.expenses || []).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    var opTotal = (bom.operations || []).reduce(function (s, o) { return s + Number(o.cost || 0); }, 0);
    var scrapTotal = (bom.scrap || []).reduce(function (s, sc) { return s + Number(sc.cost || 0); }, 0);

    var modal = document.createElement('div');
    modal.id = 'kvBomDetail';
    modal.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99995;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;">' +
        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="bdCreateMO" style="background:#2563eb;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:bold;cursor:pointer;">🏭 + إنشاء أمر تصنيع</button>' +
          '<button type="button" id="bdEdit" style="background:#f59e0b;color:#fff;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">✏️ تعديل</button>' +
          '<button type="button" id="bdDel" style="background:#fee2e2;color:#dc2626;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">🗑️ حذف</button>' +
          '<button type="button" id="bdClose" style="background:#f1f5f9;color:#334155;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">رجوع</button>' +
        '</div>' +
        '<h3 style="margin:0;color:#0f172a;">' + bom.name + ' <small style="color:#64748b;">#' + bom.code + '</small></h3>' +
      '</div>' +

      '<div style="max-width:1050px;margin:20px auto;padding:0 16px 40px;">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:16px;">' +
          '<h4 style="margin:0 0 14px;color:#334155;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">معلومات قوائم مواد الإنتاج</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:.9rem;">' +
            '<div><span style="color:#64748b;">الاسم:</span> <b>' + bom.name + '</b></div>' +
            '<div><span style="color:#64748b;">الكمية المنتجة:</span> <b>' + bom.outputQty + ' وحدة</b></div>' +
            '<div><span style="color:#64748b;">الكود:</span> <b>#' + bom.code + '</b></div>' +
            '<div><span style="color:#64748b;">المنتج الرئيسي:</span> <span style="background:#eff6ff;color:#2563eb;padding:3px 10px;border-radius:6px;font-weight:bold;">' + bom.productName + '</span></div>' +
            '<div><span style="color:#64748b;">الحساب:</span> <b>خامات تحت التشغيل (' + mfg.cfg.wipAcc + ')</b></div>' +
            '<div><span style="color:#64748b;">التكلفة الإجمالية:</span> <b style="color:#10b981;font-size:1.05rem;">' + Number(bom.totalCost || 0).toFixed(2) + ' ج.م</b></div>' +
          '</div>' +
        '</div>' +

        // قسم المواد الخام
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-bottom:12px;">' +
          '<h4 style="margin:0 0 12px;color:#0f172a;">📦 المواد (' + (bom.materials || []).length + ')</h4>' +
          '<table style="width:100%;border-collapse:collapse;font-size:.86rem;">' +
            '<thead><tr style="background:#f8fafc;color:#475569;"><th style="padding:8px;text-align:right;">المنتج / الخامة</th><th style="padding:8px;text-align:right;">السعر</th><th style="padding:8px;text-align:right;">الكمية</th><th style="padding:8px;text-align:right;">مسار الإيداع</th><th style="padding:8px;text-align:right;">الإجمالي الفرعي</th></tr></thead>' +
            '<tbody>' + matRows + '</tbody>' +
          '</table>' +
        '</div>' +

        // ملخص المصاريف وعمليات التصنيع والهالك
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:18px;">' +
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;display:flex;justify-content:space-between;"><span>💰 المصاريف (' + (bom.expenses || []).length + ')</span><b>' + expTotal.toFixed(2) + ' ج.م</b></div>' +
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;display:flex;justify-content:space-between;"><span>⚙️ عمليات التصنيع (' + (bom.operations || []).length + ')</span><b>' + opTotal.toFixed(2) + ' ج.م</b></div>' +
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;display:flex;justify-content:space-between;"><span>♻️ المواد الهالكة (' + (bom.scrap || []).length + ')</span><b>' + scrapTotal.toFixed(2) + ' ج.م</b></div>' +
        '</div>' +

        // الشريط الأسود للتكلفة الإجمالية (نفس تصميم الصورة 2)
        '<div style="display:flex;justify-content:flex-end;">' +
          '<div style="background:#1e293b;color:#fff;padding:12px 24px;border-radius:10px;font-size:1.05rem;font-weight:800;display:flex;gap:20px;">' +
            '<span>التكلفة الإجمالية :</span>' +
            '<span style="color:#34d399;">' + Number(bom.totalCost || 0).toFixed(2) + ' ج.م</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    G('bdClose').onclick = function () { modal.remove(); };
    G('bdEdit').onclick = function () { modal.remove(); openBOMEditorModal(bom); };
    G('bdDel').onclick = function () {
      if (!confirm('⚠️ هل تريد حذف قائمة مواد الإنتاج هذه؟')) return;
      mfg.boms = mfg.boms.filter(function (x) { return x.id !== bom.id; });
      saveMfgData(mfg);
      modal.remove();
      openBOMListScreen();
    };
    G('bdCreateMO').onclick = function () {
      modal.remove();
      openCreateOrderFromBOM(bom);
    };
  }

  // 5. نافذة إنشاء / تعديل قائمة مواد إنتاج (BOM)
  function openBOMEditorModal(editBom) {
    var old = G('kvBomModal'); if (old) old.remove();
    var live = getLiveDB();
    var products = (live.dbObj && live.dbObj.products) || [];
    var mfg = getMfgData();

    var prodOpts = '<option value="">-- اختر المنتج --</option>' + products.map(function (p) {
      return '<option value="' + p.id + '" data-cost="' + (p.costPrice || p.cost || p.sellPrice || 0) + '">' + p.name + '</option>';
    }).join('');

    var modal = document.createElement('div');
    modal.id = 'kvBomModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.7);z-index:99998;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:740px;border-radius:14px;padding:22px;margin:auto;box-shadow:0 20px 50px rgba(0,0,0,.3);">' +
        '<h3 style="margin:0 0 16px;color:#0f172a;">📋 ' + (editBom ? 'تعديل قائمة مواد الإنتاج' : 'إضافة قائمة مواد إنتاج (BOM)') + '</h3>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:14px;">' +
          '<label style="font-size:.84rem;font-weight:bold;">اسم القائمة<input id="bmName" value="' + (editBom ? editBom.name : '') + '" placeholder="مثال: تصنيع رف أبيض" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">المنتج الرئيسي النهائي<select id="bmMainProd" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;">' + prodOpts + '</select></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">كمية الإنتاج<input id="bmOutQty" type="number" value="' + (editBom ? editBom.outputQty : 1) + '" min="1" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '</div>' +

        '<div style="font-weight:bold;font-size:.88rem;margin-bottom:8px;color:#334155;">📦 المواد الخام الداخلة في التصنيع:</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:.85rem;margin-bottom:10px;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">المادة الخام</th><th style="padding:8px;width:110px;">التكلفة/وحدة</th><th style="padding:8px;width:90px;">الكمية</th><th style="padding:8px;width:110px;">الإجمالي</th><th></th></tr></thead>' +
          '<tbody id="bmMatBody"></tbody>' +
        '</table>' +
        '<button type="button" id="bmAddMat" style="background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;padding:6px 12px;border-radius:6px;font-weight:bold;cursor:pointer;margin-bottom:14px;">+ إضافة مادة خام</button>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">' +
          '<label style="font-size:.84rem;font-weight:bold;">مصاريف تشغيل إضافية (ج.م)<input id="bmExp" type="number" value="' + (editBom && editBom.expenses && editBom.expenses[0] ? editBom.expenses[0].amount : 0) + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">تكلفة عمالة / محطة عمل (ج.م)<input id="bmOp" type="number" value="' + (editBom && editBom.operations && editBom.operations[0] ? editBom.operations[0].cost : 0) + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '</div>' +

        '<div style="background:#1e293b;color:#fff;padding:10px 16px;border-radius:8px;display:flex;justify-content:space-between;font-weight:bold;margin-bottom:14px;">' +
          '<span>إجمالي تكلفة القائمة:</span><span id="bmTotPreview" style="color:#34d399;">0.00 ج.م</span>' +
        '</div>' +

        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="bmSave" style="flex:2;padding:10px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ القائمة</button>' +
          '<button type="button" id="bmCancel" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إلغاء</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    if (editBom && editBom.productId) G('bmMainProd').value = editBom.productId;

    function addMatRow(mat) {
      mat = mat || {};
      var tr = document.createElement('tr');
      tr.className = 'bm-mrow';
      var s = 'width:100%;padding:6px;border:1px solid #cbd5e1;border-radius:6px;box-sizing:border-box;';
      tr.innerHTML =
        '<td style="padding:4px;"><select class="m-sel" style="' + s + '">' + prodOpts + '</select></td>' +
        '<td style="padding:4px;"><input type="number" class="m-prc" value="' + (mat.price || 0) + '" step="0.01" style="' + s + '"></td>' +
        '<td style="padding:4px;"><input type="number" class="m-qty" value="' + (mat.qty || 1) + '" step="0.01" style="' + s + '"></td>' +
        '<td style="padding:4px;font-weight:bold;" class="m-sub">0.00</td>' +
        '<td style="padding:4px;"><button type="button" class="m-del" style="color:#dc2626;background:none;border:none;cursor:pointer;font-weight:bold;">✖</button></td>';
      G('bmMatBody').appendChild(tr);

      if (mat.productId) tr.querySelector('.m-sel').value = mat.productId;
      tr.querySelector('.m-sel').onchange = function () {
        var opt = this.options[this.selectedIndex];
        if (opt && opt.value) tr.querySelector('.m-prc').value = opt.getAttribute('data-cost') || 0;
        calcBom();
      };
      tr.querySelector('.m-del').onclick = function () { tr.remove(); calcBom(); };
    }

    function calcBom() {
      var tot = 0;
      modal.querySelectorAll('.bm-mrow').forEach(function (r) {
        var p = Number(r.querySelector('.m-prc').value || 0);
        var q = Number(r.querySelector('.m-qty').value || 0);
        var sub = p * q;
        r.querySelector('.m-sub').textContent = sub.toFixed(2);
        tot += sub;
      });
      tot += Number(G('bmExp').value || 0) + Number(G('bmOp').value || 0);
      G('bmTotPreview').textContent = tot.toFixed(2) + ' ج.م';
    }

    modal.addEventListener('input', calcBom);
    modal.addEventListener('change', calcBom);
    G('bmAddMat').onclick = function () { addMatRow(); calcBom(); };
    G('bmCancel').onclick = function () { modal.remove(); };

    if (editBom && editBom.materials && editBom.materials.length) {
      editBom.materials.forEach(addMatRow);
    } else {
      addMatRow();
    }
    calcBom();

    G('bmSave').onclick = function () {
      var mainSel = G('bmMainProd');
      var mainName = mainSel.options[mainSel.selectedIndex] ? mainSel.options[mainSel.selectedIndex].textContent : 'منتج مصنّع';
      var bName = G('bmName').value.trim() || mainName;
      var mats = [];
      modal.querySelectorAll('.bm-mrow').forEach(function (r) {
        var sel = r.querySelector('.m-sel');
        var mName = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : 'خامة';
        var prc = Number(r.querySelector('.m-prc').value || 0);
        var qty = Number(r.querySelector('.m-qty').value || 0);
        if (sel.value && qty > 0) mats.push({ productId: sel.value, name: mName, price: prc, qty: qty });
      });

      if (!mats.length) { alert('⚠️ يرجى اختيار مادة خام واحدة على الأقل.'); return; }

      var expV = Number(G('bmExp').value || 0);
      var opV = Number(G('bmOp').value || 0);
      var totalCost = mats.reduce(function (s, m) { return s + (m.price * m.qty); }, 0) + expV + opV;

      var bomObj = {
        id: editBom ? editBom.id : ('bom_' + Date.now().toString(36)),
        code: editBom ? editBom.code : ('0000' + (mfg.boms.length + 1)),
        name: bName,
        productId: mainSel.value,
        productName: mainName,
        outputQty: Number(G('bmOutQty').value || 1),
        materials: mats,
        expenses: expV > 0 ? [{ name: 'مصاريف تشغيل', amount: expV }] : [],
        operations: opV > 0 ? [{ name: 'عمالة وتصنيع', cost: opV }] : [],
        scrap: [],
        totalCost: totalCost
      };

      if (editBom) {
        var idx = mfg.boms.findIndex(function (x) { return x.id === editBom.id; });
        if (idx !== -1) mfg.boms[idx] = bomObj;
      } else {
        mfg.boms.unshift(bomObj);
      }

      saveMfgData(mfg);
      if (typeof toast === 'function') toast('✅ تم حفظ قائمة مواد الإنتاج بنجاح');
      modal.remove();
      openBOMListScreen();
    };
  }

  // 6. شاشة "أوامر التصنيع" (مطابقة للصورة 3 والصورة 4 مع ترحيل فعلي للمخزون والقيود)
  function openManufacturingOrdersScreen() {
    var old = G('kvMfgScreen'); if (old) old.remove();
    var mfg = getMfgData();

    var screen = document.createElement('div');
    screen.id = 'kvMfgScreen';
    screen.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99990;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';

    var rowsHtml = mfg.orders.length ? mfg.orders.map(function (mo, idx) {
      var badgeColor = mo.status === 'منتهية' ? '#10b981' : '#2563eb';
      return '<tr style="border-bottom:1px solid #f1f5f9;cursor:pointer;" class="mo-row" data-idx="' + idx + '">' +
        '<td style="padding:12px;font-weight:bold;">' + mo.name + '<br><small style="color:#64748b;">#' + mo.no + '</small></td>' +
        '<td style="padding:12px;"><span style="background:#f1f5f9;padding:4px 10px;border-radius:6px;font-weight:600;">' + mo.productName + '</span></td>' +
        '<td style="padding:12px;text-align:center;font-weight:bold;">' + mo.qty + '</td>' +
        '<td style="padding:12px;font-size:.82rem;">البدء: ' + mo.startDate + '<br>الانتهاء: ' + mo.endDate + '</td>' +
        '<td style="padding:12px;font-weight:800;">' + Number(mo.actualCost || mo.estCost || 0).toFixed(2) + ' ج.م</td>' +
        '<td style="padding:12px;"><span style="background:' + badgeColor + ';color:#fff;padding:3px 10px;border-radius:6px;font-size:.78rem;font-weight:bold;">' + mo.status + '</span></td>' +
        '<td style="padding:12px;text-align:center;"><button type="button" style="background:#e2e8f0;border:none;border-radius:6px;padding:4px 10px;font-weight:bold;">•••</button></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="7" style="text-align:center;padding:30px;color:#64748b;">لا توجد أوامر تصنيع مسجلة. اضغط <b>+ أضف أمر تصنيع</b> للبدء.</td></tr>';

    screen.innerHTML =
      '<div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;">' +
        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="moNewBtn" style="background:#10b981;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:bold;cursor:pointer;">+ أضف أمر تصنيع</button>' +
          '<button type="button" id="moGoBom" style="background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">📋 قوائم مواد الإنتاج</button>' +
          '<button type="button" id="moClose" style="background:#fee2e2;color:#dc2626;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">✖ إغلاق</button>' +
        '</div>' +
        '<h3 style="margin:0;color:#0f172a;">🏭 أوامر التصنيع</h3>' +
      '</div>' +

      '<div style="max-width:1180px;margin:20px auto;padding:0 16px;">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">' +
          '<table style="width:100%;border-collapse:collapse;font-size:.88rem;">' +
            '<thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#475569;">' +
              '<th style="padding:12px;text-align:right;">الاسم / الرقم</th>' +
              '<th style="padding:12px;text-align:right;">المنتج الرئيسي</th>' +
              '<th style="padding:12px;text-align:center;">الكمية</th>' +
              '<th style="padding:12px;text-align:right;">التاريخ</th>' +
              '<th style="padding:12px;text-align:right;">التكلفة الإجمالية</th>' +
              '<th style="padding:12px;text-align:right;">الحالة</th>' +
              '<th style="padding:12px;text-align:center;">خيارات</th>' +
            '</tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';

    document.body.appendChild(screen);
    G('moClose').onclick = function () { screen.remove(); };
    G('moGoBom').onclick = function () { screen.remove(); openBOMListScreen(); };
    G('moNewBtn').onclick = function () {
      if (!mfg.boms.length) {
        alert('ℹ️ أنشئ قائمة مواد إنتاج (BOM) أولاً ثم أصدر منها أمر تصنيع.');
        openBOMEditorModal(null);
        return;
      }
      openCreateOrderFromBOM(mfg.boms[0]);
    };

    screen.querySelectorAll('.mo-row').forEach(function (r) {
      r.onclick = function () {
        var moObj = mfg.orders[Number(r.getAttribute('data-idx'))];
        openOrderDetailsScreen(moObj);
      };
    });
  }

  // إصدار أمر تصنيع جديد من قائمة مواد الإنتاج
  function openCreateOrderFromBOM(bom) {
    var mfg = getMfgData();
    var qtyStr = prompt('أدخل الكمية المطلوب تصنيعها من (' + bom.productName + '):', String(bom.outputQty || 1));
    var qty = Number(qtyStr || 0);
    if (qty <= 0) return;

    var ratio = qty / (bom.outputQty || 1);
    var estCost = Number(bom.totalCost || 0) * ratio;
    var today = new Date().toISOString().slice(0, 10);

    var order = {
      id: 'mo_' + Date.now().toString(36),
      no: (mfg.cfg.moPrefix || 'MO-') + (mfg.orders.length + 601),
      name: bom.name,
      bomId: bom.id,
      productId: bom.productId,
      productName: bom.productName,
      qty: qty,
      startDate: today,
      endDate: today,
      estCost: estCost,
      actualCost: estCost,
      status: 'قيد التشغيل',
      materials: (bom.materials || []).map(function (m) {
        return { productId: m.productId, name: m.name, price: m.price, estQty: m.qty * ratio, actualQty: m.qty * ratio };
      })
    };

    mfg.orders.unshift(order);
    saveMfgData(mfg);
    if (typeof toast === 'function') toast('✅ تم إنشاء أمر التصنيع #' + order.no);
    openOrderDetailsScreen(order);
  }

  // شاشة تفاصيل أمر التصنيع (مطابقة للصورة 4 مع مقارنة التكلفة الفعلية/المبدئية وإنهاء الأمر)
  function openOrderDetailsScreen(mo) {
    var old = G('kvMoDetail'); if (old) old.remove();
    var mfg = getMfgData();

    var matRows = (mo.materials || []).map(function (m) {
      var estSub = Number(m.price || 0) * Number(m.estQty || 0);
      var actSub = Number(m.price || 0) * Number(m.actualQty || 0);
      return '<tr style="border-bottom:1px solid #f1f5f9;">' +
        '<td style="padding:10px;font-weight:bold;">' + m.name + '</td>' +
        '<td style="padding:10px;">' + Number(m.actualQty || 0).toFixed(2) + ' / <small style="color:#64748b;">' + Number(m.estQty || 0).toFixed(2) + '</small></td>' +
        '<td style="padding:10px;">' + Number(m.price || 0).toFixed(2) + ' ج.م</td>' +
        '<td style="padding:10px;font-weight:bold;">' + actSub.toFixed(2) + ' / <small style="color:#64748b;">' + estSub.toFixed(2) + '</small></td></tr>';
    }).join('');

    var modal = document.createElement('div');
    modal.id = 'kvMoDetail';
    modal.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99996;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;">' +
        '<div style="display:flex;gap:10px;">' +
          (mo.status !== 'منتهية'
            ? '<button type="button" id="moFinishBtn" style="background:#10b981;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:bold;cursor:pointer;">✅ إنهاء وترحيل أمر التصنيع</button>'
            : '<span style="background:#dcfce7;color:#15803d;padding:8px 14px;border-radius:8px;font-weight:bold;">✔ تم الترحيل للمخزون والقيود</span>') +
          '<button type="button" id="moDelBtn" style="background:#fee2e2;color:#dc2626;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">🗑️ حذف</button>' +
          '<button type="button" id="moBackBtn" style="background:#f1f5f9;color:#334155;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">رجوع</button>' +
        '</div>' +
        '<h3 style="margin:0;color:#0f172a;">أمر تصنيع: ' + mo.name + ' <small style="color:#64748b;">#' + mo.no + '</small></h3>' +
      '</div>' +

      '<div style="max-width:1050px;margin:20px auto;padding:0 16px 40px;">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:16px;">' +
          '<h4 style="margin:0 0 14px;color:#334155;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">معلومات أمر التصنيع</h4>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;font-size:.9rem;">' +
            '<div><span style="color:#64748b;">المنتج:</span> <b>' + mo.productName + '</b></div>' +
            '<div><span style="color:#64748b;">الكمية:</span> <b>' + mo.qty + ' وحدة</b></div>' +
            '<div><span style="color:#64748b;">تاريخ البدء:</span> <b>' + mo.startDate + '</b></div>' +
            '<div><span style="color:#64748b;">الحساب:</span> <b>خامات تحت التشغيل (' + mfg.cfg.wipAcc + ')</b></div>' +
            '<div><span style="color:#64748b;">تاريخ الانتهاء:</span> <b>' + mo.endDate + '</b></div>' +
            '<div><span style="color:#64748b;">الحالة:</span> <b>' + mo.status + '</b></div>' +
          '</div>' +
        '</div>' +

        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-bottom:18px;">' +
          '<h4 style="margin:0 0 12px;">📦 المواد المستخدمة (الفعلية / المبدئية)</h4>' +
          '<table style="width:100%;border-collapse:collapse;font-size:.86rem;">' +
            '<thead><tr style="background:#f8fafc;color:#475569;"><th style="padding:8px;text-align:right;">المادة</th><th style="padding:8px;text-align:right;">الكمية الفعلية/المبدئية</th><th style="padding:8px;text-align:right;">السعر</th><th style="padding:8px;text-align:right;">التكلفة الفعلية/المبدئية</th></tr></thead>' +
            '<tbody>' + matRows + '</tbody>' +
          '</table>' +
        '</div>' +

        // الشريط الأسود للتكلفة الفعلية/المبدئية (مطابق للصورة 4)
        '<div style="display:flex;justify-content:flex-end;">' +
          '<div style="background:#1e293b;color:#fff;padding:12px 24px;border-radius:10px;font-size:1.05rem;font-weight:800;display:flex;gap:20px;">' +
            '<span>التكلفة الفعلية / المبدئية :</span>' +
            '<span style="color:#34d399;">' + Number(mo.actualCost || 0).toFixed(2) + ' / ' + Number(mo.estCost || 0).toFixed(2) + ' ج.م</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    G('moBackBtn').onclick = function () { modal.remove(); openManufacturingOrdersScreen(); };
    G('moDelBtn').onclick = function () {
      if (!confirm('⚠️ هل تريد حذف أمر التصنيع هذا؟')) return;
      mfg.orders = mfg.orders.filter(function (x) { return x.id !== mo.id; });
      saveMfgData(mfg);
      modal.remove();
      openManufacturingOrdersScreen();
    };

    if (G('moFinishBtn')) {
      G('moFinishBtn').onclick = function () {
        if (!confirm('هل تريد إنهاء أمر التصنيع؟ سيتم خصم الخامات وإضافة المنتج التام للمخزون وتوليد القيد المحاسبي.')) return;
        var live = getLiveDB();
        var d = live.dbObj;

        if (d && Array.isArray(d.products)) {
          // 1. خصم الخامات من المخزون
          (mo.materials || []).forEach(function (m) {
            var p = d.products.find(function (x) { return String(x.id) === String(m.productId); });
            if (p) {
              if (typeof p.qty === 'number') p.qty = Math.max(0, p.qty - m.actualQty);
              if (typeof p.stock === 'number') p.stock = Math.max(0, p.stock - m.actualQty);
            }
          });
          // 2. إضافة المنتج التام للمخزون
          var fg = d.products.find(function (x) { return String(x.id) === String(mo.productId); });
          if (fg) {
            if (typeof fg.qty === 'number') fg.qty += mo.qty;
            if (typeof fg.stock === 'number') fg.stock += mo.qty;
            fg.costPrice = Number((mo.actualCost / (mo.qty || 1)).toFixed(2));
          }
          // 3. توليد القيد المحاسبي الآلي للتصنيع
          d.journal = d.journal || [];
          d.journal.unshift({
            id: 'jr_' + Date.now().toString(36),
            date: new Date().toISOString().slice(0, 10),
            ref: mo.no,
            src: 'mfg',
            memo: 'إتمام أمر تصنيع #' + mo.no + ' — ' + mo.productName + ' (' + mo.qty + ' وحدة)',
            lines: [
              { code: mfg.cfg.fgAcc || '1104', debit: mo.actualCost, credit: 0, memo: 'إضافة إنتاج تام للمخزن' },
              { code: mfg.cfg.wipAcc || '1205', debit: 0, credit: mo.actualCost, memo: 'إقفال خامات تحت التشغيل' }
            ]
          });
          saveAll(live, 'تم ترحيل أمر التصنيع للمخزون والقيود بنجاح');
        }

        mo.status = 'منتهية';
        mo.endDate = new Date().toISOString().slice(0, 10);
        var idx = mfg.orders.findIndex(function (x) { return x.id === mo.id; });
        if (idx !== -1) mfg.orders[idx] = mo;
        saveMfgData(mfg);

        modal.remove();
        openOrderDetailsScreen(mo);
      };
    }
  }

  // 7. نوافذ محطات العمل، التكاليف غير المباشرة، خطط الإنتاج، وإعدادات التصنيع
  function openWorkstationsModal() {
    var mfg = getMfgData();
    var old = G('kvMfgSub'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'kvMfgSub';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:560px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">⚙️ محطات العمل وخطوط الإنتاج</h3>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:8px;margin-bottom:12px;">' +
          '<input id="wsName" placeholder="اسم المحطة / الماكينة" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="wsCost" type="number" placeholder="تكلفة الساعة (ج.م)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<button type="button" id="wsAdd" style="background:#10b981;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">+ إضافة</button>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">الكود</th><th style="padding:8px;text-align:right;">المحطة</th><th style="padding:8px;text-align:right;">تكلفة الساعة</th></tr></thead>' +
          '<tbody>' + mfg.stations.map(function (s) { return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;">' + s.code + '</td><td style="padding:8px;font-weight:bold;">' + s.name + '</td><td style="padding:8px;">' + s.hourlyCost + ' ج.م</td></tr>'; }).join('') + '</tbody>' +
        '</table>' +
        '<button type="button" id="wsClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div>';
    document.body.appendChild(modal);
    G('wsClose').onclick = function () { modal.remove(); };
    G('wsAdd').onclick = function () {
      var nm = G('wsName').value.trim(), cs = Number(G('wsCost').value || 0);
      if (!nm) return;
      mfg.stations.push({ code: 'WS-0' + (mfg.stations.length + 1), name: nm, hourlyCost: cs });
      saveMfgData(mfg);
      openWorkstationsModal();
    };
  }

  function openIndirectCostsModal() {
    var mfg = getMfgData();
    var old = G('kvMfgSub'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'kvMfgSub';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:560px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">💡 التكاليف الصناعية غير المباشرة</h3>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:8px;margin-bottom:12px;">' +
          '<input id="icName" placeholder="البند (كهرباء / إيجار مصنع / صيانة)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="icAmt" type="number" placeholder="القيمة الشهرية" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<button type="button" id="icAdd" style="background:#10b981;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">+ إضافة</button>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">البند</th><th style="padding:8px;text-align:right;">القيمة</th></tr></thead>' +
          '<tbody>' + (mfg.indirects.length ? mfg.indirects.map(function (c) { return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-weight:bold;">' + c.name + '</td><td style="padding:8px;">' + c.amount + ' ج.م</td></tr>'; }).join('') : '<tr><td colspan="2" style="text-align:center;padding:14px;color:#64748b;">لا توجد تكاليف غير مباشرة مسجلة.</td></tr>') + '</tbody>' +
        '</table>' +
        '<button type="button" id="icClose" style="width:100%;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
      '</div>';
    document.body.appendChild(modal);
    G('icClose').onclick = function () { modal.remove(); };
    G('icAdd').onclick = function () {
      var nm = G('icName').value.trim(), am = Number(G('icAmt').value || 0);
      if (!nm || am <= 0) return;
      mfg.indirects.push({ name: nm, amount: am });
      saveMfgData(mfg);
      openIndirectCostsModal();
    };
  }

  function openProductionPlansModal() {
    var mfg = getMfgData();
    var old = G('kvMfgSub'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'kvMfgSub';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:560px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">📅 خطط الإنتاج</h3>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:8px;margin-bottom:12px;">' +
          '<input id="plName" placeholder="اسم الخطة (خطة إنتاج الأسبوع الأول)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<input id="plDate" type="date" value="' + new Date().toISOString().slice(0, 10
) + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
'+ خطة' +
'' +
'' +
'اسم الخطةالتاريخ' +
'' + (mfg.plans.length ? mfg.plans.map(function (p) { return '' + p.name + '' + p.date + ''; }).join('') : 'لا توجد خطط إنتاج مجدولة.') + '' +
'' +
'إغلاق' +
'';
document.body.appendChild(modal);
G('plClose').onclick = function () { modal.remove(); };
G('plAdd').onclick = function () {
var nm = G('plName').value.trim();
if (!nm) return;
mfg.plans.push({ name: nm, date: G('plDate').value });
saveMfgData(mfg);
openProductionPlansModal();
};
}
function openMfgSettingsModal() {
var mfg = getMfgData();
var old = G('kvMfgSub'); if (old) old.remove();
var modal = document.createElement('div');
modal.id = 'kvMfgSub';
modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
modal.innerHTML =
'' +
'⚙️ إعدادات التصنيع والحسابات' +
'حساب خامات تحت التشغيل (WIP)' +
'حساب مخزون الإنتاج التام' +
'بادئة أوامر التصنيع' +
'' +
'💾 حفظ الإعدادات' +
'إغلاق' +
'' +
'';
document.body.appendChild(modal);
G('mcClose').onclick = function () { modal.remove(); };
G('mcSave').onclick = function () {
mfg.cfg.wipAcc = G('mcWip').value.trim();
mfg.cfg.fgAcc = G('mcFg').value.trim();
mfg.cfg.moPrefix = G('mcPref').value.trim();
saveMfgData(mfg);
if (typeof toast === 'function') toast('✅ تم حفظ إعدادات التصنيع');
modal.remove();
};
}
setInterval(upgradeManufacturingSidebar, 600);
setTimeout(upgradeManufacturingSidebar, 300);
console.log('[Korvexa] ✅ Manufacturing Module (BOM + MO + Costing) v1.0 Active');
})();
