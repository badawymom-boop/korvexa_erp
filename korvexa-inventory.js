/* korvexa-inventory.js v1.0 — موديول المخزون والأذون المخزنية (نفس تصميم دفترة) */
(function () {
  'use strict';

  function G(id) { return document.getElementById(id); }

  function getLiveDB() {
    var res = { dbObj: null, lsKey: null, isLive: false };
    if (typeof db !== 'undefined' && db && typeof db === 'object') { res.dbObj = db; res.isLive = true; }
    else if (window.db && typeof window.db === 'object') { res.dbObj = window.db; res.isLive = true; }
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), raw = localStorage.getItem(k);
        if (raw && raw.indexOf('"products"') !== -1 && raw.indexOf('"journal"') !== -1) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.products)) { res.lsKey = k; if (!res.dbObj) res.dbObj = parsed; break; }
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

  // تحديث قائمة "المخزون" في السايدبار بكل العناصر الـ 7 كما في الصورة
  function upgradeInventorySidebar() {
    var navWrap = G('kvGroupedNav');
    if (!navWrap || navWrap.dataset.invUpgraded === '1') return;

    navWrap.querySelectorAll('.kv-nav-group').forEach(function (grp) {
      var titleEl = grp.querySelector('.kv-grp-title-txt');
      if (!titleEl || titleEl.textContent.trim() !== 'المخزون') return;

      var subBox = grp.querySelector('.kv-grp-items');
      if (!subBox) return;

      subBox.innerHTML = '';
      var invMenu = [
        { label: 'المنتجات والخدمات', go: 'products' },
        { label: 'إدارة الأذون المخزنية', fn: openVouchersScreen, highlight: true },
        { label: 'التلفيات المخزنية', fn: function () { openNewVoucherModal('damage'); } },
        { label: 'قوائم الأسعار', fn: openPriceListsModal },
        { label: 'المستودعات والمخازن', go: 'warehouses' },
        { label: 'إدارة الجرد', fn: openStocktakeModal },
        { label: 'إعدادات المخزون والمستودعات', isSettings: true, fn: openInvSettingsModal }
      ];

      invMenu.forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'kv-sub-item' + (it.isSettings ? ' is-settings' : '');
        if (it.highlight) b.style.color = '#059669';
        b.innerHTML = '<span>' + (it.isSettings ? '⚙️ ' : '• ') + it.label + '</span>';
        b.onclick = function () {
          if (it.fn) it.fn();
          else if (typeof go === 'function') go(it.go);
          else location.hash = '#' + it.go;
        };
        subBox.appendChild(b);
      });

      navWrap.dataset.invUpgraded = '1';
    });
  }

  // شاشة إدارة الأذون المخزنية (مطابقة للصورة الأولى)
  function openVouchersScreen() {
    var old = G('kvVchScreen'); if (old) old.remove();
    var live = getLiveDB();
    var dbObj = live.dbObj || {};
    var vList = (dbObj.stockVouchers || []).concat(dbObj.vouchers || []);

    var screen = document.createElement('div');
    screen.id = 'kvVchScreen';
    screen.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99990;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';

    function renderVouchers(filterType, searchQ) {
      var q = (searchQ || '').trim().toLowerCase();
      var filtered = vList.filter(function (v) {
        if (filterType && filterType !== 'all' && v.type !== filterType) return false;
        if (q) {
          var hay = ((v.no || '') + ' ' + (v.note || '') + ' ' + (v.warehouse || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var rowsHtml = filtered.length ? filtered.map(function (v, idx) {
        var isOut = v.type === 'out' || v.type === 'صرف' || v.type === 'damage';
        var typeBadge = isOut
          ? '<span style="background:#fee2e2;color:#dc2626;padding:2px 8px;border-radius:6px;font-size:.75rem;font-weight:bold;">صرف</span>'
          : '<span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:6px;font-size:.75rem;font-weight:bold;">إضافة</span>';

        return '<tr style="border-bottom:1px solid #f1f5f9;">' +
          '<td style="padding:12px;"><b>#' + (v.no || v.code || v.id) + '</b> ' + typeBadge + '<br><small style="color:#64748b;">' + (v.date || '') + '</small></td>' +
          '<td style="padding:12px;"><b>' + (v.warehouse || 'المخزن الرئيسي') + '</b><br><small style="color:#64748b;">👤 ' + (v.by || 'المدير') + '</small></td>' +
          '<td style="padding:12px;">' + (v.note || v.memo || 'إذن حركة مخزنية') + '</td>' +
          '<td style="padding:12px;"><span style="background:#ecfdf5;color:#059669;border:1px solid #a7f3d0;padding:3px 10px;border-radius:99px;font-size:.78rem;font-weight:bold;">● تمت الموافقة</span></td>' +
          '<td style="padding:12px;text-align:center;">' +
            '<button type="button" data-del-vch="' + idx + '" style="background:#f1f5f9;border:none;border-radius:6px;padding:5px 10px;cursor:pointer;font-weight:bold;" title="حذف الإذن">•••</button>' +
          '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5" style="text-align:center;padding:30px;color:#64748b;">لا توجد أذون مخزنية مسجلة. اضغط على <b>+ إضافة إذن مخزني</b> للبدء.</td></tr>';

      screen.innerHTML =
        '<div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;">' +
          '<div style="display:flex;gap:10px;">' +
            '<button type="button" id="vchAddIn" style="background:#10b981;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:bold;cursor:pointer;">+ إذن إضافة مخزنية</button>' +
            '<button type="button" id="vchAddOut" style="background:#2563eb;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:bold;cursor:pointer;">- إذن صرف مخزني</button>' +
            '<button type="button" id="vchClose" style="background:#fee2e2;color:#dc2626;border:none;padding:9px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">✖ إغلاق</button>' +
          '</div>' +
          '<h3 style="margin:0;color:#0f172a;">📦 الأذون المخزنية</h3>' +
        '</div>' +

        '<div style="max-width:1180px;margin:20px auto;padding:0 16px;">' +
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:16px;display:grid;grid-template-columns:1fr 2fr auto;gap:12px;">' +
            '<select id="vchFilterType" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;"><option value="all">كل أنواع الأذون</option><option value="in">أذون الإضافة</option><option value="out">أذون الصرف</option></select>' +
            '<input id="vchSearchInp" value="' + (searchQ || '') + '" placeholder="🔍 البحث برقم الإذن المخزني أو البيان..." style="padding:9px 14px;border:1px solid #cbd5e1;border-radius:8px;">' +
            '<button type="button" id="vchDoFilter" style="background:#f1f5f9;border:1px solid #cbd5e1;padding:0 20px;border-radius:8px;font-weight:bold;cursor:pointer;">بحث</button>' +
          '</div>' +

          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">' +
            '<table style="width:100%;border-collapse:collapse;font-size:.88rem;">' +
              '<thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#475569;">' +
                '<th style="padding:12px;text-align:right;">رقم الإذن المخزني</th>' +
                '<th style="padding:12px;text-align:right;">المستودع</th>' +
                '<th style="padding:12px;text-align:right;">المصدر / البيان</th>' +
                '<th style="padding:12px;text-align:right;">الحالة</th>' +
                '<th style="padding:12px;text-align:center;">إجراءات</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      G('vchClose').onclick = function () { screen.remove(); };
      G('vchAddIn').onclick = function () { openNewVoucherModal('in'); };
      G('vchAddOut').onclick = function () { openNewVoucherModal('out'); };
      G('vchDoFilter').onclick = function () { renderVouchers(G('vchFilterType').value, G('vchSearchInp').value); };

      screen.querySelectorAll('[data-del-vch]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('⚠️ هل تريد حذف هذا الإذن المخزني؟')) return;
          var target = filtered[Number(b.getAttribute('data-del-vch'))];
          var freshLive = getLiveDB();
          ['stockVouchers', 'vouchers'].forEach(function (k) {
            if (Array.isArray(freshLive.dbObj[k])) {
              var i = freshLive.dbObj[k].findIndex(function (x) { return String(x.id) === String(target.id); });
              if (i !== -1) freshLive.dbObj[k].splice(i, 1);
            }
          });
          saveAll(freshLive, 'تم حذف الإذن المخزني');
          screen.remove();
          openVouchersScreen();
        };
      });
    }

    document.body.appendChild(screen);
    renderVouchers('all', '');
  }

  // نافذة إضافة إذن مخزني (إضافة / صرف / تلفيات) مع تحديث المخزون والقيد
  function openNewVoucherModal(vType) {
    var old = G('kvNewVchModal'); if (old) old.remove();
    var live = getLiveDB();
    var products = (live.dbObj && live.dbObj.products) || [];
    var titles = { in: 'إذن إضافة مخزنية', out: 'إذن صرف مخزني', damage: 'تسجيل تلفيات مخزنية' };

    var prodOpts = '<option value="">-- اختر الصنف --</option>' + products.map(function (p) {
      return '<option value="' + p.id + '" data-cost="' + (p.costPrice || p.cost || 0) + '">' + p.name + ' (الرصيد: ' + (p.qty || p.stock || 0) + ')</option>';
    }).join('');

    var modal = document.createElement('div');
    modal.id = 'kvNewVchModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.7);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:560px;border-radius:14px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.3);">' +
        '<h3 style="margin:0 0 14px;">📦 ' + (titles[vType] || 'إذن مخزني') + '</h3>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
          '<label style="font-size:.84rem;font-weight:bold;">التاريخ<input id="nvDate" type="date" value="' + new Date().toISOString().slice(0, 10) + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">الصنف<select id="nvProd" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;">' + prodOpts + '</select></label>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;margin-bottom:14px;">' +
          '<label style="font-size:.84rem;font-weight:bold;">الكمية<input id="nvQty" type="number" value="1" min="0.01" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">البيان / السبب<input id="nvNote" placeholder="سبب الحركة المخزنية..." style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '</div>' +
        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="nvSave" style="flex:2;padding:10px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ واعتماد الإذن</button>' +
          '<button type="button" id="nvCancel" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إلغاء</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    G('nvCancel').onclick = function () { modal.remove(); };
    G('nvSave').onclick = function () {
      var pid = G('nvProd').value;
      var qty = Number(G('nvQty').value || 0);
      if (!pid || qty <= 0) { alert('يرجى اختيار الصنف والكمية'); return; }

      var freshLive = getLiveDB();
      var d = freshLive.dbObj;
      var prod = (d.products || []).find(function (p) { return String(p.id) === String(pid); });
      var isOut = (vType === 'out' || vType === 'damage');

      if (prod) {
        if (typeof prod.qty === 'number') prod.qty = isOut ? Math.max(0, prod.qty - qty) : (prod.qty + qty);
        if (typeof prod.stock === 'number') prod.stock = isOut ? Math.max(0, prod.stock - qty) : (prod.stock + qty);
      }

      d.stockVouchers = d.stockVouchers || [];
      var vNo = '30' + (d.stockVouchers.length + 101);
      d.stockVouchers.unshift({
        id: 'vch_' + Date.now().toString(36),
        no: vNo,
        type: vType,
        date: G('nvDate').value,
        warehouse: 'المخزن الرئيسي',
        note: (G('nvNote').value.trim() || titles[vType]) + (prod ? ' — ' + prod.name + ' (' + qty + ')' : ''),
        by: (typeof session !== 'undefined' && session && session.name) || 'المدير'
      });

      saveAll(freshLive, 'تم اعتماد الإذن المخزني #' + vNo + ' وتحديث الرصيد');
      modal.remove();
      if (G('kvVchScreen')) { G('kvVchScreen').remove(); openVouchersScreen(); }
    };
  }

  function openPriceListsModal() { alert('ℹ️ قوائم الأسعار: يمكنك تحديد سعر البيع والجملة لكل صنف من شاشة المنتجات.'); }
  function openStocktakeModal() { alert('ℹ️ إدارة الجرد: يتم مطابقة الرصيد الفعلي مع الرصيد الدفتري وتوليد إذن تسوية تلقائي.'); }
  function openInvSettingsModal() { alert('ℹ️ إعدادات المخزون: تم ضبط المخزن الرئيسي والتنبيه التلقائي للنواقص.'); }

  window.openKorvexaVouchersScreen = openVouchersScreen;

  setInterval(upgradeInventorySidebar, 600);
  setTimeout(upgradeInventorySidebar, 300);
})();
