/* korvexa-customers-pro.js v2.0 — إدارة العملاء + شاشة إضافة عميل جديد المقسمة (بيانات العميل / بيانات الحساب) مطابقة لتصميم دفترة */
(function () {
  'use strict';

  var AVATAR_COLORS = ['#0284c7', '#10b981', '#7c3aed', '#e11d48', '#d97706', '#0d9488', '#4f46e5'];

  function postOpeningCustJr(app, date, custName, custCode, amount) {
    if (!amount || amount === 0) return;
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: custCode,
      memo: 'رصيد افتتاحي للعميل: ' + custName,
      lines: amount > 0
        ? [
            { code: '1103', debit: amount, credit: 0, memo: 'مديونية افتتاحية — ' + custName },
            { code: '3101', debit: 0, credit: amount, memo: 'مقابل أرصدة افتتاحية' }
          ]
        : [
            { code: '3101', debit: Math.abs(amount), credit: 0, memo: 'مقابل أرصدة افتتاحية' },
            { code: '1103', debit: 0, credit: Math.abs(amount), memo: 'رصيد دائن افتتاحي — ' + custName }
          ]
    });
  }

  // 1. شاشة إضافة عميل جديد المقسمة (مطابقة لصورة دفترة بالضبط)
  function renderAddCustomerFullScreen(container, appRef) {
    var d = appRef.db;
    d.customers = d.customers || [];
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);
    var nextCode = String(d.customers.length + 101).padStart(6, '0');

    var priceListOpts = '<option value="">اختر مجموعة التسعير (الافتراضي)</option>' +
      (d.priceLists || []).map(function (pl) {
        return '<option value="' + pl.id + '">' + pl.name + '</option>';
      }).join('');

    container.innerHTML =
      /* 1. شريط الإجراءات العلوي */
      '<div class="page-header" style="background:#fff;padding:12px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<button type="button" id="addCustSaveBtn" class="btn btn-primary" style="padding:8px 24px;">💾 حفظ</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'customers\')">✖ إلغاء</button>' +
        '</div>' +
        '<div><h2 class="page-title" style="margin:0;">العملاء ⬅️ أضف عميل</h2></div>' +
      '</div>' +

      /* 2. بطاقتا الإدخال المقسمتان (يمين: بيانات العميل / يسار: بيانات الحساب) */
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start;">' +

        /* العمود الأيمن: بيانات العميل */
        '<div class="card" style="margin:0;padding:22px;">' +
          '<h4 style="margin:0 0 16px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:10px;">👤 بيانات العميل</h4>' +

          '<div style="margin-bottom:14px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:6px;">نوع العميل</label>' +
            '<div style="display:flex;gap:18px;">' +
              '<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;"><input type="radio" name="custTypeRadio" value="فردي" checked> فردي</label>' +
              '<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;"><input type="radio" name="custTypeRadio" value="تجاري"> تجاري / شركة</label>' +
            '</div>' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الاسم بالكامل *</label>' +
            '<input id="acFullName" class="form-control" placeholder="أدخل اسم العميل أو الشركة بالكامل">' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الهاتف</label><input id="acPhone" class="form-control" placeholder="02..."></div>' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">جوال</label><input id="acMobile" class="form-control" placeholder="0100 123 4567"></div>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">المدينة</label><input id="acCity" class="form-control" placeholder="المدينة"></div>' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">البلد</label><select id="acCountry" class="form-control"><option value="مصر (EG)" selected>مصر (EG)</option><option value="السعودية (SA)">السعودية (SA)</option><option value="الإمارات (AE)">الإمارات (AE)</option><option value="الكويت (KW)">الكويت (KW)</option></select></div>' +
          '</div>' +

          '<div style="border-top:1px solid #f1f5f9;padding-top:12px;margin-bottom:12px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
              '<span style="font-size:.8rem;font-weight:800;">قائمة الاتصال (مسؤولون إضافيون)</span>' +
              '<button type="button" id="acAddContactBtn" class="btn btn-light" style="padding:3px 10px;font-size:.76rem;">+ إضافة</button>' +
            '</div>' +
            '<div id="acExtraContacts"></div>' +
          '</div>' +

          '<div style="border-top:1px solid #f1f5f9;padding-top:12px;">' +
            '<label style="font-size:.8rem;font-weight:800;display:block;margin-bottom:5px;">العنوان التفصيلي</label>' +
            '<input id="acAddress" class="form-control" placeholder="الشارع / المنطقة / رقم المبنى">' +
          '</div>' +
        '</div>' +

        /* العمود الأيسر: بيانات الحساب */
        '<div class="card" style="margin:0;padding:22px;">' +
          '<h4 style="margin:0 0 16px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:10px;">📒 بيانات الحساب</h4>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">رقم الكود *</label>' +
            '<input id="acCode" class="form-control" value="' + nextCode + '" style="font-weight:800;text-align:left;">' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الرصيد الافتتاحي</label><input id="acOpeningBal" type="number" class="form-control" value="0" step="0.01"></div>' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">تاريخ الرصيد الافتتاحي</label><input id="acOpeningDate" type="date" class="form-control" value="' + today + '"></div>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">العملة</label><input id="acCurrency" class="form-control" value="' + cur + '"></div>' +
            '<div><label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الحد الائتماني المسموح</label><input id="acCreditLimit" type="number" class="form-control" value="0"></div>' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">التصنيف</label>' +
            '<input id="acCategory" class="form-control" value="الوكلاء والموزعين" placeholder="الوكلاء والموزعين / تجزئة / جملة">' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">مجموعات الأسعار</label>' +
            '<select id="acPriceList" class="form-control">' + priceListOpts + '</select>' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">الملاحظات</label>' +
            '<textarea id="acNotes" class="form-control" rows="2" placeholder="ملاحظات مالية أو تعاقدية..."></textarea>' +
          '</div>' +

          '<div>' +
            '<label style="font-size:.78rem;font-weight:800;display:block;margin-bottom:5px;">المرفقات (بطاقة ضريبية / سجل تجاري / عقد)</label>' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:8px;border:1.5px dashed #cbd5e1;border-radius:10px;padding:12px;background:#f8fafc;cursor:pointer;font-size:.8rem;color:#475569;">' +
              '<input type="file" id="acFileInp" style="display:none;">' +
              '<span id="acFileLbl">📎 أفلت الملف هنا أو اختر من جهازك</span>' +
            '</label>' +
          '</div>' +
        '</div>' +

      '</div>';

    document.getElementById('acAddContactBtn').onclick = function () {
      var wrap = document.getElementById('acExtraContacts');
      var row = document.createElement('div');
      row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-bottom:6px;';
      row.innerHTML = '<input class="form-control" placeholder="اسم المسؤول"><input class="form-control" placeholder="رقم الجوال"><button type="button" class="btn btn-light" style="padding:3px 8px;" onclick="this.parentElement.remove()">✖</button>';
      wrap.appendChild(row);
    };

    var attachedFile = '';
    document.getElementById('acFileInp').onchange = function () {
      if (this.files && this.files[0]) {
        attachedFile = this.files[0].name;
        document.getElementById('acFileLbl').textContent = '✅ تم إرفاق: ' + attachedFile;
      }
    };

    document.getElementById('addCustSaveBtn').onclick = function () {
      var fullName = document.getElementById('acFullName').value.trim();
      if (!fullName) { alert('يرجى إدخال الاسم بالكامل للعميل'); return; }

      var cType = document.querySelector('input[name="custTypeRadio"]:checked').value;
      var code = document.getElementById('acCode').value.trim() || nextCode;
      var mobile = document.getElementById('acMobile').value.trim() || document.getElementById('acPhone').value.trim();
      var city = document.getElementById('acCity').value.trim();
      var addr = document.getElementById('acAddress').value.trim();
      var fullAddr = [city, addr].filter(Boolean).join(' - ');
      var openBal = Number(document.getElementById('acOpeningBal').value || 0);
      var openDate = document.getElementById('acOpeningDate').value || today;

      var newCust = {
        id: 'c_' + Date.now().toString(36),
        code: code,
        custType: cType,
        name: fullName,
        phone: mobile,
        address: fullAddr,
        country: document.getElementById('acCountry').value,
        category: document.getElementById('acCategory').value.trim() || 'عام',
        creditLimit: Number(document.getElementById('acCreditLimit').value || 0),
        priceListId: document.getElementById('acPriceList').value,
        notes: document.getElementById('acNotes').value.trim(),
        attachment: attachedFile,
        balance: openBal,
        createdAt: today
      };

      d.customers.unshift(newCust);
      if (openBal !== 0) {
        postOpeningCustJr(appRef, openDate, fullName, code, openBal);
      }

      appRef.saveDB();
      appRef.toast('✅ تم إضافة العميل (' + fullName + ') بنجاح');
      if (window.Korvexa360) {
        window.Korvexa360.openCustomer(newCust.id);
      } else {
        appRef.navigate('customers');
      }
    };
  }

  // 2. شاشة إدارة العملاء الرئيسية (القائمة البصرية)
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
      '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">👥 إدارة العملاء</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">قاعدة بيانات العملاء والتصنيفات والحدود الائتمانية والأرصدة الحية</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" id="btnCustOpenFullAdd" class="btn btn-primary">+ أضف العميل</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'customer_statement\')">📑 كشف حساب عميل</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'price_lists\')">🏷️ قوائم الأسعار</button>' +
        '</div>' +
      '</div>' +

      '<div class="card" style="margin-bottom:14px;">' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">الاسم أو الكود أو الهاتف</label><input id="custSearchInp" class="form-control" placeholder="🔍 ابحث بالاسم أو الكود أو رقم الهاتف..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><select id="custCatFilter" class="form-control">' + catOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">العنوان / المدينة</label><input id="custCityFilter" class="form-control" placeholder="المدينة..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الحالة المالية</label><select id="custBalFilter" class="form-control"><option value="ALL">جميع العملاء</option><option value="DEBT">عليه مديونية مستحقة</option><option value="CLEAR">رصيد صفري / منتظم</option></select></div>' +
          '<button type="button" id="custResetBtn" class="btn btn-light">إعادة تعيين</button>' +
        '</div>' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding:0 4px;">' +
        '<div id="custCountLabel" style="font-size:.84rem;font-weight:800;color:#475569;"></div>' +
        '<select id="custSortSel" class="form-control" style="width:200px;padding:5px 10px;font-size:.82rem;">' +
          '<option value="newest">الترتيب: الأحدث إضافة</option>' +
          '<option value="bal_desc">الترتيب: الأعلى مديونية</option>' +
          '<option value="name_asc">الترتيب: أبجدي (أ - ي)</option>' +
        '</select>' +
      '</div>' +

      '<div id="custCardsListContainer"></div>';

    document.getElementById('btnCustOpenFullAdd').onclick = function () {
      appRef.navigate('add_customer');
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
          '<div style="display:flex;align-items:center;gap:14px;min-width:260px;">' +
            '<div style="width:44px;height:44px;border-radius:50%;background:' + avatarBg + ';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.1rem;flex-shrink:0;">' + firstChar + '</div>' +
            '<div>' +
              '<div style="font-weight:900;font-size:.98rem;color:#0f172a;">' + c.name + ' <span style="font-size:.76rem;color:#0284c7;">↗</span></div>' +
              '<div style="font-size:.76rem;color:#64748b;font-weight:700;">#' + (c.code || 'C-101') + ' • 🏷️ ' + (c.category || 'عام') + '</div>' +
            '</div>' +
          '</div>' +

          '<div style="font-size:.82rem;color:#475569;min-width:170px;">' +
            '<div style="margin-bottom:3px;">📞 <b>' + (c.phone || 'غير مسجل') + '</b></div>' +
            '<div>🏢 ' + (c.address || 'غير محدد') + '</div>' +
          '</div>' +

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
    app.modules.add_customer = renderAddCustomerFullScreen;
    var curR = localStorage.getItem('kv_last_route');
    if (app.db && (curR === 'customers' || curR === 'add_customer')) {
      app.navigate(curR);
    }
  }

  bindCustomersPro();
})();
