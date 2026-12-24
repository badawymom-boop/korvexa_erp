/* korvexa-customers-pro.js v1.0 — شاشة إدارة العملاء الاحترافية (بطاقات بصرية + أيقونة حرف العميل + بحث متقدم + قائمة إجراءات منسدلة) */
(function () {
  'use strict';

  var AVATAR_COLORS = ['#0284c7', '#10b981', '#7c3aed', '#e11d48', '#d97706', '#0d9488', '#4f46e5'];

  function renderCustomersProScreen(container, appRef) {
    var d = appRef.db;
    d.customers = d.customers || [];
    var cur = (d.settings && d.settings.currency) || 'ج.م';

    var uniqueCats = [];
    d.customers.forEach(function (c) {
      var cat = c.category || 'عام';
      if (uniqueCats.indexOf(cat) === -1) uniqueCats.push(cat);
    });
    var catOpts = '<option value="ALL">جميع التصنيفات</option>' +
      uniqueCats.map(function (ct) { return '<option value="' + ct + '">' + ct + '</option>'; }).join('');

    container.innerHTML =
      /* 1. شريط الترويسة */
      '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">👥 إدارة العملاء</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">قاعدة بيانات العملاء والتصنيفات والحدود الائتمانية والأرصدة الحية</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" id="btnCustToggleAdd" class="btn btn-primary">+ أضف العميل</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'customer_statement\')">📑 كشف حساب عميل</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'price_lists\')">🏷️ قوائم الأسعار</button>' +
        '</div>' +
      '</div>' +

      /* 2. نموذج إضافة عميل جديد (يفتح عند الضغط على + أضف العميل) */
      '<div id="custAddCardBox" class="card" style="display:none;border:2px solid var(--primary);background:#f8fafc;margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<h4 style="margin:0;color:var(--primary-dark);">➕ إضافة عميل جديد</h4>' +
          '<button type="button" class="btn btn-light" style="padding:2px 8px;" onclick="document.getElementById(\'custAddCardBox\').style.display=\'none\'">✖</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr 1.2fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">اسم العميل / الشركة *</label><input id="ncName" class="form-control" placeholder="الاسم التجاري للعميل"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">رقم الهاتف</label><input id="ncPhone" class="form-control" placeholder="010..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><input id="ncCat" class="form-control" value="الوكلاء والموزعين" placeholder="جملة / تجزئة / وكلاء"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الحد الائتماني</label><input id="ncLimit" type="number" class="form-control" value="0"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">المدينة / العنوان</label><input id="ncAddr" class="form-control" placeholder="القاهرة / الجيزة..."></div>' +
          '<button type="button" id="ncSaveBtn" class="btn btn-primary">💾 حفظ العميل</button>' +
        '</div>' +
      '</div>' +

      /* 3. لوحة البحث والتصفية المتقدمة (مطابقة لتصميم دفترة) */
      '<div class="card" style="margin-bottom:14px;">' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">الاسم أو الكود أو الهاتف</label><input id="custSearchInp" class="form-control" placeholder="🔍 ابحث بالاسم أو الكود أو رقم الهاتف..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><select id="custCatFilter" class="form-control">' + catOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">العنوان / المدينة</label><input id="custCityFilter" class="form-control" placeholder="المدينة..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الحالة المالية</label><select id="custBalFilter" class="form-control"><option value="ALL">جميع العملاء</option><option value="DEBT">عليه مديونية مستحقة</option><option value="CLEAR">رصيد صفري / منتظم</option></select></div>' +
          '<button type="button" id="custResetBtn" class="btn btn-light">إعادة تعيين</button>' +
        '</div>' +
      '</div>' +

      /* 4. شريط الإحصاء والترتيب */
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding:0 4px;">' +
        '<div id="custCountLabel" style="font-size:.84rem;font-weight:800;color:#475569;"></div>' +
        '<select id="custSortSel" class="form-control" style="width:200px;padding:5px 10px;font-size:.82rem;">' +
          '<option value="newest">الترتيب: الأحدث إضافة</option>' +
          '<option value="bal_desc">الترتيب: الأعلى مديونية</option>' +
          '<option value="name_asc">الترتيب: أبجدي (أ - ي)</option>' +
        '</select>' +
      '</div>' +

      /* 5. قائمة العملاء البصرية */
      '<div id="custCardsListContainer"></div>';

    document.getElementById('btnCustToggleAdd').onclick = function () {
      var b = document.getElementById('custAddCardBox');
      b.style.display = (b.style.display === 'none') ? 'block' : 'none';
    };

    document.getElementById('ncSaveBtn').onclick = function () {
      var nm = document.getElementById('ncName').value.trim();
      if (!nm) { alert('يرجى إدخال اسم العميل'); return; }
      var code = 'C-' + String(d.customers.length + 101).padStart(4, '0');
      d.customers.unshift({
        id: 'c_' + Date.now().toString(36),
        code: code,
        name: nm,
        phone: document.getElementById('ncPhone').value.trim(),
        category: document.getElementById('ncCat').value.trim() || 'عام',
        creditLimit: Number(document.getElementById('ncLimit').value || 0),
        address: document.getElementById('ncAddr').value.trim(),
        balance: 0,
        createdAt: new Date().toISOString().slice(0, 10)
      });
      appRef.saveDB();
      appRef.toast('✅ تم إضافة العميل (' + nm + ') بنجاح');
      appRef.navigate('customers');
    };

    function renderCustomerCards() {
      var q = (document.getElementById('custSearchInp').value || '').trim().toLowerCase();
      var fCat = document.getElementById('custCatFilter').value;
      var fCity = (document.getElementById('custCityFilter').value || '').trim().toLowerCase();
      var fBal = document.getElementById('custBalFilter').value;
      var sortBy = document.getElementById('custSortSel').value;

      var list = d.customers.filter(function (c) {
        var bal = Number(c.balance || 0);
        if (fCat !== 'ALL' && (c.category || 'عام') !== fCat) return false;
        if (fCity && (c.address || '').toLowerCase().indexOf(fCity) === -1) return false;
        if (fBal === 'DEBT' && bal <= 0) return false;
        if (fBal === 'CLEAR' && bal > 0) return false;
        if (q && (c.name + ' ' + (c.code || '') + ' ' + (c.phone || '')).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      if (sortBy === 'bal_desc') {
        list.sort(function (a, b) { return Number(b.balance || 0) - Number(a.balance || 0); });
      } else if (sortBy === 'name_asc') {
        list.sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); });
      }

      document.getElementById('custCountLabel').textContent = 'إجمالي العملاء المطابقين: ' + list.length + ' عميل';
      var box = document.getElementById('custCardsListContainer');

      if (!list.length) {
        box.innerHTML = '<div class="card" style="text-align:center;padding:30px;color:#64748b;">لا يوجد عملاء مطابقون لمعايير البحث الحالية.</div>';
        return;
      }

      box.innerHTML = list.map(function (c, idx) {
        var firstChar = (c.name || 'ع').trim().charAt(0);
        var avatarBg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
        var bal = Number(c.balance || 0);
        var invCount = (d.invoices || []).filter(function (iv) { return iv.customerId === c.id || iv.customerName === c.name; }).length;
        var stBadge = bal > 0
          ? '<span class="badge badge-red">عليه رصيد</span>'
          : (invCount === 0 ? '<span class="badge badge-blue">جديد</span>' : '<span class="badge badge-green">منتظم</span>');

        return '<div class="card cust-visual-row" data-id="' + c.id + '" style="margin:0 0 10px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:14px;cursor:pointer;transition:.16s;">' +
          /* الجانب الأيمن: الأيقونة الدائرية الملونة + الاسم + الكود + التصنيف */
          '<div style="display:flex;align-items:center;gap:14px;min-width:260px;">' +
            '<div style="width:44px;height:44px;border-radius:50%;background:' + avatarBg + ';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.1rem;flex-shrink:0;">' + firstChar + '</div>' +
            '<div>' +
              '<div style="font-weight:900;font-size:.98rem;color:#0f172a;">' + c.name + ' <span style="font-size:.76rem;color:#0284c7;">↗</span></div>' +
              '<div style="font-size:.76rem;color:#64748b;font-weight:700;">#' + (c.code || 'C-101') + ' • 🏷️ ' + (c.category || 'عام') + '</div>' +
            '</div>' +
          '</div>' +

          /* المنتصف: الهاتف والعنوان */
          '<div style="font-size:.82rem;color:#475569;min-width:170px;">' +
            '<div style="margin-bottom:3px;">📞 <b>' + (c.phone || 'غير مسجل') + '</b></div>' +
            '<div>🏢 ' + (c.address || 'غير محدد') + '</div>' +
          '</div>' +

          /* الجانب الأيسر: الرصيد + الشارة + قائمة الإجراءات المنسدلة */
          '<div style="display:flex;align-items:center;gap:16px;">' +
            '<div style="text-align:left;">' +
              '<div style="font-size:1.02rem;font-weight:900;color:' + (bal > 0 ? '#dc2626' : '#059669') + ';">' + bal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small>' + cur + '</small></div>' +
              stBadge +
            '</div>' +
            '<div style="position:relative;">' +
              '<button type="button" class="btn btn-light cust-act-btn" data-idx="' + idx + '" style="padding:4px 10px;font-weight:900;">•••</button>' +
              '<div class="cust-act-menu" id="custMenu_' + idx + '" style="display:none;position:absolute;left:0;top:110%;min-width:185px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,0.18);z-index:999;overflow:hidden;">' +
                '<div class="cm-item" data-act="view" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">👁️ عرض الملف الشامل 360°</div>' +
                '<div class="cm-item" data-act="inv" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">🧾 إنشاء فاتورة مبيعات</div>' +
                '<div class="cm-item" data-act="rcv" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">💰 إضافة سند قبض</div>' +
                '<div class="cm-item" data-act="stmt" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">📑 كشف حساب تفصيلي</div>' +
                '<div class="cm-item" data-act="del" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;color:#dc2626;">🗑️ حذف العميل</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      box.querySelectorAll('.cust-visual-row').forEach(function (row) {
        row.onmouseover = function () { row.style.background = '#f8fafc'; };
        row.onmouseout = function () { row.style.background = '#fff'; };
        row.onclick = function (e) {
          if (e.target && (e.target.closest('.cust-act-btn') || e.target.closest('.cust-act-menu'))) return;
          if (window.Korvexa360) window.Korvexa360.openCustomer(row.getAttribute('data-id'));
        };
      });

      box.querySelectorAll('.cust-act-btn').forEach(function (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          var m = document.getElementById('custMenu_' + btn.getAttribute('data-idx'));
          var wasOpen = (m.style.display === 'block');
          box.querySelectorAll('.cust-act-menu').forEach(function (x) { x.style.display = 'none'; });
          m.style.display = wasOpen ? 'none' : 'block';
        };
      });

      box.querySelectorAll('.cm-item').forEach(function (it) {
        it.onmouseover = function () { it.style.background = '#f8fafc'; };
        it.onmouseout = function () { it.style.background = '#fff'; };
        it.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          var act = it.getAttribute('data-act');
          var cid = it.getAttribute('data-id');
          if (act === 'view' && window.Korvexa360) window.Korvexa360.openCustomer(cid);
          else if (act === 'inv') appRef.navigate('new_invoice');
          else if (act === 'rcv') appRef.navigate('receipts');
          else if (act === 'stmt') appRef.navigate('customer_statement');
          else if (act === 'del') {
            var cObj = d.customers.find(function (x) { return x.id === cid; });
            var hasInv = (d.invoices || []).some(function (iv) { return iv.customerId === cid || (cObj && iv.customerName === cObj.name); });
            if (hasInv) { alert('⛔ لا يمكن حذف عميل له فواتير سابقة مسجلة!'); return; }
            d.customers = d.customers.filter(function (x) { return x.id !== cid; });
            appRef.saveDB(); renderCustomerCards();
          }
        };
      });
    }

    document.addEventListener('click', function () {
      document.querySelectorAll('.cust-act-menu').forEach(function (x) { x.style.display = 'none'; });
    });

    document.getElementById('custSearchInp').oninput = renderCustomerCards;
    document.getElementById('custCatFilter').onchange = renderCustomerCards;
    document.getElementById('custCityFilter').oninput = renderCustomerCards;
    document.getElementById('custBalFilter').onchange = renderCustomerCards;
    document.getElementById('custSortSel').onchange = renderCustomerCards;
    document.getElementById('custResetBtn').onclick = function () {
      document.getElementById('custSearchInp').value = '';
      document.getElementById('custCatFilter').value = 'ALL';
      document.getElementById('custCityFilter').value = '';
      document.getElementById('custBalFilter').value = 'ALL';
      document.getElementById('custSortSel').value = 'newest';
      renderCustomerCards();
    };

    renderCustomerCards();
  }

  function bindCustomersPro() {
    var app = window.Korvexa;
    if (!app) { setTimeout(bindCustomersPro, 200); return; }
    app.modules.customers = renderCustomersProScreen;
    if (app.db && localStorage.getItem('kv_last_route') === 'customers') {
      app.navigate('customers');
    }
  }

  bindCustomersPro();
})();
