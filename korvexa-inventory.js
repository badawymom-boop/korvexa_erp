/* korvexa-inventory.js v2.0 — موديول المخزون والأذون المخزنية الكامل (نفس تصميم دفترة) */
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

  function openVouchersScreen() {
    var old = G('kvVchScreen'); if (old) old.remove();
    var live = getLiveDB();
    var dbObj = live.dbObj || {};
    var vList = (dbObj.stockVouchers || []).concat(dbObj.vouchers || []);

    var screen = document.createElement('div');
    screen.id = 'kvVchScreen';
    screen.style.cssText = 'position:fixed;inset:0;background:#f3f5f8;z-index:99990;overflow-y:auto;direction:rtl;font-family:"Cairo",sans-serif;';

    function renderVouchers(filterType, filterStatus, searchQ, dateFrom, dateTo) {
      var q = (searchQ || '').trim().toLowerCase();
      var filtered = vList.filter(function (v) {
        if (filterType && filterType !== 'all') {
          var isOut = v.type === 'out' || v.type === 'صرف' || v.type === 'damage';
          var isTr = v.type === 'transfer' || v.type === 'تحويل';
          if (filterType === 'out' && !isOut) return false;
          if (filterType === 'in' && (isOut || isTr)) return false;
          if (filterType === 'transfer' && !isTr) return false;
        }
        if (filterStatus && filterStatus !== 'all') {
          var st = v.status || 'approved';
          if (filterStatus !== st) return false;
        }
        if (dateFrom && v.date && v.date < dateFrom) return false;
        if (dateTo && v.date && v.date > dateTo) return false;
        if (q) {
          var hay = ((v.no || '') + ' ' + (v.note || '') + ' ' + (v.warehouse || '') + ' ' + (v.source || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var rowsHtml = filtered.length ? filtered.map(function (v, idx) {
        var isOut = v.type === 'out' || v.type === 'صرف' || v.type === 'damage';
        var isTr = v.type === 'transfer' || v.type === 'تحويل';
        var typeBadge = isTr
          ? '<span style="background:#dbeafe;color:#1d4ed8;padding:2px 8px;border-radius:6px;font-size:.75rem;font-weight:bold;">تحويل</span>'
          : (isOut
            ? '<span style="background:#fee2e2;color:#dc2626;padding:2px 8px;border-radius:6px;font-size:.75rem;font-weight:bold;">صرف</span>'
            : '<span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:6px;font-size:.75rem;font-weight:bold;">إضافة</span>');

        var st = v.status || 'approved';
        var statusBadge = st === 'pending'
          ? '<span style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;padding:3px 10px;border-radius:99px;font-size:.78rem;font-weight:bold;">● تحت التسليم</span>'
          : '<span style="background:#ecfdf5;color:#059669;border:1px solid #a7f3d0;padding:3px 10px;border-radius:99px;font-size:.78rem;font-weight:bold;">● تمت الموافقة</span>';

        return '<tr style="border-bottom:1px solid #f1f5f9;">' +
          '<td style="padding:12px;"><b>#' + (v.no || v.code || v.id) + '</b> ' + typeBadge + '<br><small style="color:#64748b;">' + (v.date || '') + '</small></td>' +
          '<td style="padding:12px;"><b>' + (v.warehouse || 'المخزن الرئيسي') + '</b><br><small style="color:#64748b;">👤 ' + (v.by || 'المدير') + '</small></td>' +
          '<td style="padding:12px;"><b>' + (v.source || 'إذن يدوي') + '</b><br><small style="color:#64748b;">' + (v.note || v.memo || '') + '</small></td>' +
          '<td style="padding:12px;">' + statusBadge + '</td>' +
          '<td style="padding:12px;text-align:center;">' +
            '<button type="button" class="vch-dots-btn" data-idx="' + idx + '" style="background:#e2e8f0;color:#1e293b;border:none;border-radius:6px;padding:4px 11px;cursor:pointer;font-weight:bold;font-size:1.05rem;">•••</button>' +
          '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5" style="text-align:center;padding:30px;color:#64748b;">لا توجد أذون مخزنية مطابقة للبحث.</td></tr>';

      screen.innerHTML =
        '<div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="vchAddIn" style="background:#10b981;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">+ إذن إضافة</button>' +
            '<button type="button" id="vchAddOut" style="background:#2563eb;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">- إذن صرف</button>' +
            '<button type="button" id="vchAddTr" style="background:#0ea5e9;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">⇄ تحويل مخزني</button>' +
            '<button type="button" id="vchClose" style="background:#fee2e2;color:#dc2626;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;cursor:pointer;">✖ إغلاق</button>' +
          '</div>' +
          '<h3 style="margin:0;color:#0f172a;">📦 الأذون المخزنية</h3>' +
        '</div>' +

        '<div style="max-width:1180px;margin:20px auto;padding:0 16px 40px;">' +
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:16px;">' +
            '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:10px;">' +
              '<input id="vchSearchInp" value="' + (searchQ || '') + '" placeholder="رقم الإذن / البيان..." style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;">' +
              '<select id="vchFilterType" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="all">النوع: الكل</option><option value="in">إضافة</option><option value="out">صرف</option><option value="transfer">تحويل</option>' +
              '</select>' +
              '<select id="vchFilterStatus" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="all">الحالة: الكل</option><option value="approved">تمت الموافقة</option><option value="pending">تحت التسليم</option>' +
              '</select>' +
              '<input id="vchDateFrom" type="date" value="' + (dateFrom || '') + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
              '<input id="vchDateTo" type="date" value="' + (dateTo || '') + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">' +
            '</div>' +
            '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
              '<button type="button" id="vchResetFilter" style="background:#f1f5f9;border:1px solid #cbd5e1;padding:7px 16px;border-radius:8px;font-weight:bold;cursor:pointer;">إلغاء الفلتر</button>' +
              '<button type="button" id="vchDoFilter" style="background:#2563eb;color:#fff;border:none;padding:7px 20px;border-radius:8px;font-weight:bold;cursor:pointer;">بحث</button>' +
            '</div>' +
          '</div>' +

          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">' +
            '<table style="width:100%;border-collapse:collapse;font-size:.88rem;">' +
              '<thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#475569;">' +
                '<th style="padding:12px;text-align:right;">رقم الإذن المخزني</th>' +
                '<th style="padding:12px;text-align:right;">المستودع</th>' +
                '<th style="padding:12px;text-align:right;">المصدر</th>' +
                '<th style="padding:12px;text-align:right;">الحالة</th>' +
                '<th style="padding:12px;text-align:center;">خيارات</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      G('vchFilterType').value = filterType || 'all';
      G('vchFilterStatus').value = filterStatus || 'all';

      G('vchClose').onclick = function () { screen.remove(); };
      G('vchAddIn').onclick = function () { openNewVoucherModal('in'); };
      G('vchAddOut').onclick = function () { openNewVoucherModal('out'); };
      G('vchAddTr').onclick = function () { openNewVoucherModal('transfer'); };
      G('vchDoFilter').onclick = function () {
        renderVouchers(G('vchFilterType').value, G('vchFilterStatus').value, G('vchSearchInp').value, G('vchDateFrom').value, G('vchDateTo').value);
      };
      G('vchResetFilter').onclick = function () { renderVouchers('all', 'all', '', '', ''); };

      screen.querySelectorAll('.vch-dots-btn').forEach(function (btn) {
        btn.onclick = function (ev) {
          ev.stopPropagation();
          var vObj = filtered[Number(btn.getAttribute('data-idx'))];
          openVoucherActionMenu(btn, vObj);
        };
      });
    }

    document.body.appendChild(screen);
    renderVouchers('all', 'all', '', '', '');
  }

  function openVoucherActionMenu(btn, vObj) {
    var old = G('kvVchMenu'); if (old) old.remove();
    var rect = btn.getBoundingClientRect();
    var menu = document.createElement('div');
    menu.id = 'kvVchMenu';
    menu.style.cssText = 'position:fixed;top:' + Math.min(rect.bottom + 4, window.innerHeight - 230) + 'px;left:' + Math.max(rect.left, 16) + 'px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;box-shadow:0 10px 25px rgba(0,0,0,.18);padding:6px;min-width:175px;z-index:99999;direction:rtl;font-family:"Cairo",sans-serif;';

    var itemCss = 'width:100%;padding:8px 12px;border:none;background:none;text-align:right;font-size:.86rem;font-weight:600;cursor:pointer;border-radius:6px;display:block;';
    menu.innerHTML =
      '<button type="button" id="vmView" style="' + itemCss + 'color:#059669;">👁️ عرض</button>' +
      '<button type="button" id="vmEdit" style="' + itemCss + 'color:#2563eb;">✏️ تعديل</button>' +
      '<button type="button" id="vmApprove" style="' + itemCss + 'color:#10b981;">✅ اعتماد الموافقة</button>' +
      '<button type="button" id="vmCopy" style="' + itemCss + 'color:#334155;">📋 نسخ</button>' +
      '<hr style="margin:4px 0;border:none;border-top:1px solid #f1f5f9;">' +
      '<button type="button" id="vmDel" style="' + itemCss + 'color:#dc2626;">🗑️ حذف</button>';

    document.body.appendChild(menu);
    setTimeout(function () {
      document.addEventListener('click', function h(e) {
        if (!menu.contains(e.target) && e.target !== btn) { menu.remove(); document.removeEventListener('click', h); }
      });
    }, 10);

    G('vmView').onclick = function () {
      menu.remove();
      alert('📄 إذن مخزني #' + (vObj.no || vObj.id) + '\nالتاريخ: ' + (vObj.date || '') + '\nالمستودع: ' + (vObj.warehouse || 'المخزن الرئيسي') + '\nالبيان: ' + (vObj.note || ''));
    };

    G('vmEdit').onclick = function () {
      menu.remove();
      var newNote = prompt('تعديل بيان الإذن المخزني:', vObj.note || '');
      if (newNote === null) return;
      var freshLive = getLiveDB();
      ['stockVouchers', 'vouchers'].forEach(function (k) {
        if (Array.isArray(freshLive.dbObj[k])) {
          var item = freshLive.dbObj[k].find(function (x) { return String(x.id) === String(vObj.id); });
          if (item) item.note = newNote;
        }
      });
      saveAll(freshLive, 'تم تعديل الإذن المخزني');
      openVouchersScreen();
    };

    G('vmApprove').onclick = function () {
      menu.remove();
      var freshLive = getLiveDB();
      ['stockVouchers', 'vouchers'].forEach(function (k) {
        if (Array.isArray(freshLive.dbObj[k])) {
          var item = freshLive.dbObj[k].find(function (x) { return String(x.id) === String(vObj.id); });
          if (item) item.status = 'approved';
        }
      });
      saveAll(freshLive, 'تم اعتماد الإذن المخزني');
      openVouchersScreen();
    };

    G('vmCopy').onclick = function () {
      menu.remove();
      var freshLive = getLiveDB();
      freshLive.dbObj.stockVouchers = freshLive.dbObj.stockVouchers || [];
      var copy = JSON.parse(JSON.stringify(vObj));
      copy.id = 'vch_' + Date.now().toString(36);
      copy.no = '30' + (freshLive.dbObj.stockVouchers.length + 101);
      copy.date = new Date().toISOString().slice(0, 10);
      freshLive.dbObj.stockVouchers.unshift(copy);
      saveAll(freshLive, 'تم نسخ الإذن المخزني #' + copy.no);
      openVouchersScreen();
    };

    G('vmDel').onclick = function () {
      menu.remove();
      if (!confirm('⚠️ هل تريد حذف هذا الإذن المخزني نهائياً؟')) return;
      var freshLive = getLiveDB();
      ['stockVouchers', 'vouchers'].forEach(function (k) {
        if (Array.isArray(freshLive.dbObj[k])) {
          var i = freshLive.dbObj[k].findIndex(function (x) { return String(x.id) === String(vObj.id); });
          if (i !== -1) freshLive.dbObj[k].splice(i, 1);
        }
      });
      saveAll(freshLive, 'تم حذف الإذن المخزني');
      openVouchersScreen();
    };
  }

  function openNewVoucherModal(vType) {
    var old = G('kvNewVchModal'); if (old) old.remove();
    var live = getLiveDB();
    var products = (live.dbObj && live.dbObj.products) || [];
    var titles = { in: 'إذن إضافة مخزنية', out: 'إذن صرف مخزني', transfer: 'إذن تحويل بين المخازن', damage: 'تسجيل تلفيات مخزنية' };

    var prodOpts = '<option value="">-- اختر الصنف --</option>' + products.map(function (p) {
      return '<option value="' + p.id + '" data-cost="' + (p.costPrice || p.cost || 0) + '">' + p.name + ' (الرصيد: ' + (p.qty || p.stock || 0) + ')</option>';
    }).join('');

    var modal = document.createElement('div');
    modal.id = 'kvNewVchModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.7);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:580px;border-radius:14px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.3);">' +
        '<h3 style="margin:0 0 14px;">📦 ' + (titles[vType] || 'إذن مخزني') + '</h3>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
          '<label style="font-size:.84rem;font-weight:bold;">التاريخ<input id="nvDate" type="date" value="' + new Date().toISOString().slice(0, 10) + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">حالة الإذن<select id="nvStatus" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;"><option value="approved">تمت الموافقة (تنفيذ فوري)</option><option value="pending">تحت التسليم (معلق)</option></select></label>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;margin-bottom:12px;">' +
          '<label style="font-size:.84rem;font-weight:bold;">الصنف<select id="nvProd" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;">' + prodOpts + '</select></label>' +
          '<label style="font-size:.84rem;font-weight:bold;">الكمية<input id="nvQty" type="number" value="1" min="0.01" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '</div>' +
        '<label style="display:block;margin-bottom:14px;font-size:.84rem;font-weight:bold;">البيان / السبب<input id="nvNote" placeholder="سبب الحركة المخزنية..." style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="nvSave" style="flex:2;padding:10px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ الإذن</button>' +
          '<button type="button" id="nvCancel" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إلغاء</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    G('nvCancel').onclick = function () { modal.remove(); };
    G('nvSave').onclick = function () {
      var pid = G('nvProd').value;
      var qty = Number(G('nvQty').value || 0);
      var st = G('nvStatus').value;
      if (!pid || qty <= 0) { alert('يرجى اختيار الصنف والكمية'); return; }

      var freshLive = getLiveDB();
      var d = freshLive.dbObj;
      var prod = (d.products || []).find(function (p) { return String(p.id) === String(pid); });
      var isOut = (vType === 'out' || vType === 'damage');

      if (prod && st === 'approved' && vType !== 'transfer') {
        if (typeof prod.qty === 'number') prod.qty = isOut ? Math.max(0, prod.qty - qty) : (prod.qty + qty);
        if (typeof prod.stock === 'number') prod.stock = isOut ? Math.max(0, prod.stock - qty) : (prod.stock + qty);
      }

      d.stockVouchers = d.stockVouchers || [];
      var vNo = '30' + (d.stockVouchers.length + 101);
      d.stockVouchers.unshift({
        id: 'vch_' + Date.now().toString(36),
        no: vNo,
        type: vType,
        status: st,
        date: G('nvDate').value,
        warehouse: 'المخزن الرئيسي',
        source: titles[vType],
        note: (G('nvNote').value.trim() || titles[vType]) + (prod ? ' — ' + prod.name + ' (' + qty + ')' : ''),
        by: (typeof session !== 'undefined' && session && session.name) || 'المدير'
      });

      saveAll(freshLive, 'تم حفظ الإذن المخزني #' + vNo);
      modal.remove();
      if (G('kvVchScreen')) openVouchersScreen();
    };
  }

  function openPriceListsModal() {
    var old = G('kvPriceModal'); if (old) old.remove();
    var live = getLiveDB();
    var products = (live.dbObj && live.dbObj.products) || [];
    var modal = document.createElement('div');
    modal.id = 'kvPriceModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:650px;border-radius:14px;padding:22px;max-height:85vh;overflow-y:auto;">' +
        '<h3 style="margin:0 0 14px;">🏷️ قوائم الأسعار والتسعير السريع</h3>' +
        '<table style="width:100%;border-collapse:collapse;font-size:.86rem;margin-bottom:14px;">' +
          '<thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:right;">المنتج</th><th style="padding:8px;text-align:right;">التكلفة</th><th style="padding:8px;text-align:right;">سعر البيع</th></tr></thead>' +
          '<tbody>' + products.map(function (p) {
            return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-weight:bold;">' + p.name + '</td><td style="padding:8px;">' + (p.costPrice || p.cost || 0) + '</td>' +
              '<td style="padding:8px;"><input type="number" data-pid="' + p.id + '" value="' + (p.sellPrice || p.price || 0) + '" style="width:100px;padding:5px;border:1px solid #cbd5e1;border-radius:6px;"></td></tr>';
          }).join('') + '</tbody>' +
        '</table>' +
        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="plSaveBtn" style="flex:2;padding:10px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ الأسعار</button>' +
          '<button type="button" id="plCloseBtn" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    G('plCloseBtn').onclick = function () { modal.remove(); };
    G('plSaveBtn').onclick = function () {
      var freshLive = getLiveDB();
      modal.querySelectorAll('[data-pid]').forEach(function (inp) {
        var prod = (freshLive.dbObj.products || []).find(function (x) { return String(x.id) === String(inp.getAttribute('data-pid')); });
        if (prod) { prod.sellPrice = Number(inp.value || 0); prod.price = prod.sellPrice; }
      });
      saveAll(freshLive, 'تم تحديث قائمة الأسعار');
      modal.remove();
    };
  }

  function openStocktakeModal() {
    if (typeof go === 'function') go('warehouses');
    else location.hash = '#warehouses';
  }

  function openInvSettingsModal() {
    var old = G('kvInvCfg'); if (old) old.remove();
    var cfg = JSON.parse(localStorage.getItem('kv_mod_cfg_inventory') || '{"vchPrefix":"30","lowAlert":"5"}');
    var modal = document.createElement('div');
    modal.id = 'kvInvCfg';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:"Cairo",sans-serif;';
    modal.innerHTML =
      '<div style="background:#fff;width:100%;max-width:440px;border-radius:14px;padding:22px;">' +
        '<h3 style="margin:0 0 14px;">⚙️ إعدادات المخزون والمستودعات</h3>' +
        '<label style="display:block;margin-bottom:10px;font-size:.85rem;font-weight:bold;">بادئة ترقيم الأذون<input id="icPref" value="' + cfg.vchPrefix + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '<label style="display:block;margin-bottom:14px;font-size:.85rem;font-weight:bold;">حد التنبيه الافتراضي للنواقص<input id="icLow" type="number" value="' + cfg.lowAlert + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
        '<div style="display:flex;gap:10px;">' +
          '<button type="button" id="icSave" style="flex:2;padding:10px;background:#10b981;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ</button>' +
          '<button type="button" id="icClose" style="flex:1;padding:10px;background:#f1f5f9;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">إغلاق</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    G('icClose').onclick = function () { modal.remove(); };
    G('icSave').onclick = function () {
      localStorage.setItem('kv_mod_cfg_inventory', JSON.stringify({ vchPrefix: G('icPref').value, lowAlert: G('icLow').value }));
      if (typeof toast === 'function') toast('✅ تم حفظ إعدادات المخزون');
      modal.remove();
    };
  }

  window.openKorvexaVouchersScreen = openVouchersScreen;

  setInterval(upgradeInventorySidebar, 600);
  setTimeout(upgradeInventorySidebar, 300);
})();
