/* korvexa-customer-categories.js v1.0 — شاشة تصنيفات العملاء (رئيسية وفرعية) مطابقة لتصميم دفترة + ربطها بشاشات العملاء */
(function () {
  'use strict';

  var DEFAULT_CUSTOMER_CATEGORIES = [
    { id: 'ccat_1', name: 'سلاسل تجارية', parent: '', desc: 'سلاسل تجارية' },
    { id: 'ccat_2', name: 'الوكلاء والموزعين', parent: '', desc: 'الوكلاء والموزعين' },
    { id: 'ccat_3', name: 'أون لاين', parent: '', desc: 'أون لاين' },
    { id: 'ccat_4', name: 'عملاء التصدير', parent: '', desc: 'عملاء التصدير' },
    { id: 'ccat_5', name: 'نقدي', parent: '', desc: 'نقدي' },
    { id: 'ccat_6', name: 'موظفين', parent: '', desc: 'موظفين' },
    { id: 'ccat_7', name: 'شركات شقيقة', parent: '', desc: 'شركات شقيقة' }
  ];

  function ensureCustomerCategories(d) {
    if (!Array.isArray(d.customerCategories) || !d.customerCategories.length) {
      d.customerCategories = JSON.parse(JSON.stringify(DEFAULT_CUSTOMER_CATEGORIES));
    }
  }

  function renderCustomerCategoriesScreen(container, appRef) {
    var d = appRef.db;
    ensureCustomerCategories(d);

    var parentOpts = '<option value="">-- تصنيف رئيسي (بدون أب) --</option>' +
      d.customerCategories.map(function (c) {
        return '<option value="' + c.name + '">' + c.name + '</option>';
      }).join('');

    var filterNameOpts = '<option value="ALL">الكل</option>' +
      d.customerCategories.map(function (c) {
        return '<option value="' + c.name + '">' + c.name + '</option>';
      }).join('');

    container.innerHTML =
      /* 1. شريط الترويسة */
      '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">🏷️ تصنيفات العملاء</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">إدارة تصنيفات العملاء الرئيسية والفرعية لتنظيم قوائم الأسعار والتقارير</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="btnOpenAddCustCat" class="btn btn-primary">+ تصنيف جديد</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'customers\')">👥 إدارة العملاء</button>' +
        '</div>' +
      '</div>' +

      /* 2. نموذج إضافة / تعديل تصنيف */
      '<div id="ccatFormBox" class="card" style="display:none;border:2px solid var(--primary);background:#f8fafc;margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<h4 id="ccatFormTitle" style="margin:0;color:var(--primary-dark);">➕ إضافة تصنيف عملاء جديد</h4>' +
          '<button type="button" class="btn btn-light" style="padding:2px 8px;" onclick="document.getElementById(\'ccatFormBox\').style.display=\'none\'">✖</button>' +
        '</div>' +
        '<input type="hidden" id="ccatEditId" value="">' +
        '<div style="display:grid;grid-template-columns:1.4fr 1.2fr 1.5fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">اسم التصنيف *</label><input id="ccatNameInp" class="form-control" placeholder="مثال: تجار الجملة / VIP"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التصنيف الرئيسي</label><select id="ccatParentSel" class="form-control">' + parentOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الوصف</label><input id="ccatDescInp" class="form-control" placeholder="وصف مختصر للتصنيف"></div>' +
          '<button type="button" id="ccatSaveBtn" class="btn btn-primary">💾 حفظ</button>' +
        '</div>' +
      '</div>' +

      /* 3. لوحة البحث والفلترة (مطابقة للصورة) */
      '<div class="card" style="margin-bottom:14px;">' +
        '<div style="display:grid;grid-template-columns:1.2fr 1.2fr auto;gap:12px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">الاسم</label><select id="ccatFilterName" class="form-control">' + filterNameOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التصنيف الرئيسي</label><select id="ccatFilterParent" class="form-control"><option value="ALL">الكل</option>' + parentOpts.replace('-- تصنيف رئيسي (بدون أب) --', 'تصنيفات رئيسية فقط') + '</select></div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="ccatFilterBtn" class="btn btn-primary">🔍 بحث</button>' +
            '<button type="button" id="ccatResetBtn" class="btn btn-light">إلغاء الفلتر</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 4. جدول التصنيفات */
      '<div class="card" style="padding:0;overflow:visible;">' +
        '<table class="kv-table" style="margin:0;">' +
          '<thead><tr><th style="width:55%;">النتائج (اسم التصنيف والوصف)</th><th style="width:20%;">التصنيف الرئيسي</th><th style="width:15%;">عدد العملاء</th><th style="width:10%;">إجراءات</th></tr></thead>' +
          '<tbody id="ccatListBody"></tbody>' +
        '</table>' +
      '</div>';

    document.getElementById('btnOpenAddCustCat').onclick = function () {
      var box = document.getElementById('ccatFormBox');
      box.style.display = 'block';
      document.getElementById('ccatEditId').value = '';
      document.getElementById('ccatFormTitle').textContent = '➕ إضافة تصنيف عملاء جديد';
      document.getElementById('ccatNameInp').value = '';
      document.getElementById('ccatParentSel').value = '';
      document.getElementById('ccatDescInp').value = '';
    };

    document.getElementById('ccatSaveBtn').onclick = function () {
      var nm = document.getElementById('ccatNameInp').value.trim();
      if (!nm) { alert('يرجى إدخال اسم التصنيف'); return; }
      var editId = document.getElementById('ccatEditId').value;
      var parentVal = document.getElementById('ccatParentSel').value;
      var descVal = document.getElementById('ccatDescInp').value.trim() || nm;

      if (editId) {
        var existing = d.customerCategories.find(function (x) { return x.id === editId; });
        if (existing) {
          existing.name = nm;
          existing.parent = parentVal;
          existing.desc = descVal;
        }
      } else {
        d.customerCategories.push({
          id: 'ccat_' + Date.now().toString(36),
          name: nm,
          parent: parentVal,
          desc: descVal
        });
      }

      appRef.saveDB();
      appRef.toast('✅ تم حفظ تصنيف العملاء بنجاح');
      appRef.navigate('customer_categories');
    };

    function renderRows() {
      var fName = document.getElementById('ccatFilterName').value;
      var fParent = document.getElementById('ccatFilterParent').value;

      var list = d.customerCategories.filter(function (c) {
        if (fName !== 'ALL' && c.name !== fName) return false;
        if (fParent !== 'ALL') {
          if (fParent === '' && c.parent) return false;
          if (fParent !== '' && c.parent !== fParent) return false;
        }
        return true;
      });

      var tbody = document.getElementById('ccatListBody');
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:24px;color:#64748b;">لا توجد تصنيفات مطابقة للبحث.</td></tr>';
        return;
      }

      tbody.innerHTML = list.map(function (c, idx) {
        var custCount = (d.customers || []).filter(function (cu) { return (cu.category || 'عام') === c.name; }).length;
        return '<tr>' +
          '<td>' +
            '<div style="font-weight:900;font-size:.95rem;color:#0f172a;">' + c.name + '</div>' +
            '<div style="font-size:.76rem;color:#64748b;">' + (c.desc || c.name) + '</div>' +
          '</td>' +
          '<td>' + (c.parent ? '<span class="badge badge-blue">' + c.parent + '</span>' : '<span style="color:#94a3b8;font-size:.8rem;">تصنيف رئيسي</span>') + '</td>' +
          '<td><span class="badge badge-green">' + custCount + ' عميل</span></td>' +
          '<td style="position:relative;">' +
            '<button type="button" class="btn btn-light ccat-act-btn" data-idx="' + idx + '" style="padding:4px 10px;font-weight:900;">•••</button>' +
            '<div class="ccat-act-menu" id="ccatMenu_' + idx + '" style="display:none;position:absolute;left:10px;top:100%;min-width:150px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,0.18);z-index:999;overflow:hidden;">' +
              '<div class="ccat-m-item" data-act="edit" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">✏️ تعديل</div>' +
              '<div class="ccat-m-item" data-act="del" data-id="' + c.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;color:#dc2626;">🗑️ حذف</div>' +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('');

      tbody.querySelectorAll('.ccat-act-btn').forEach(function (btn) {
        btn.onclick = function (e) {
          e.stopPropagation();
          var m = document.getElementById('ccatMenu_' + btn.getAttribute('data-idx'));
          var wasOpen = (m.style.display === 'block');
          tbody.querySelectorAll('.ccat-act-menu').forEach(function (x) { x.style.display = 'none'; });
          m.style.display = wasOpen ? 'none' : 'block';
        };
      });

      tbody.querySelectorAll('.ccat-m-item').forEach(function (it) {
        it.onmouseover = function () { it.style.background = '#f8fafc'; };
        it.onmouseout = function () { it.style.background = '#fff'; };
        it.onclick = function (e) {
          e.stopPropagation();
          var act = it.getAttribute('data-act');
          var id = it.getAttribute('data-id');
          var target = d.customerCategories.find(function (x) { return x.id === id; });
          if (!target) return;

          if (act === 'edit') {
            var box = document.getElementById('ccatFormBox');
            box.style.display = 'block';
            document.getElementById('ccatEditId').value = target.id;
            document.getElementById('ccatFormTitle').textContent = '✏️ تعديل التصنيف: ' + target.name;
            document.getElementById('ccatNameInp').value = target.name;
            document.getElementById('ccatParentSel').value = target.parent || '';
            document.getElementById('ccatDescInp').value = target.desc || '';
          } else if (act === 'del') {
            d.customerCategories = d.customerCategories.filter(function (x) { return x.id !== id; });
            appRef.saveDB();
            renderRows();
          }
        };
      });
    }

    document.addEventListener('click', function () {
      document.querySelectorAll('.ccat-act-menu').forEach(function (x) { x.style.display = 'none'; });
    });

    document.getElementById('ccatFilterBtn').onclick = renderRows;
    document.getElementById('ccatResetBtn').onclick = function () {
      document.getElementById('ccatFilterName').value = 'ALL';
      document.getElementById('ccatFilterParent').value = 'ALL';
      renderRows();
    };

    renderRows();
  }

  function initCustomerCategoriesModule() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initCustomerCategoriesModule, 200); return; }

    app.modules.customer_categories = renderCustomerCategoriesScreen;

    // إضافة "تصنيفات العملاء" تحت قائمة العملاء في السايدبار تلقائياً
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var custGrp = app.navTree.find(function (n) { return n.id === 'grp_cust' || (n.title || '').indexOf('العملاء') !== -1; });
        if (custGrp && Array.isArray(custGrp.children)) {
          if (!custGrp.children.some(function (c) { return c.id === 'customer_categories'; })) {
            custGrp.children.push({ id: 'customer_categories', title: 'تصنيفات العملاء' });
          }
        }
      }
      origBuildSb();
    };

    if (app.db) {
      ensureCustomerCategories(app.db);
      app.buildSidebar();
      if (localStorage.getItem('kv_last_route') === 'customer_categories') {
        app.navigate('customer_categories');
      }
    }
  }

  initCustomerCategoriesModule();
})();
