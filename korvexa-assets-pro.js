/* korvexa-assets-pro.js v2.0 — منظومة الأصول الثابتة والإهلاك الكاملة (سجل الأصول + شاشة إضافة أصل تفصيلية مقسمة + ملف الأصل 360°) */
(function () {
  'use strict';

  function postAssetJr(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      lines: lines || []
    });
  }

  function ensureAssetsAccounts(d) {
    d.fixedAssets = d.fixedAssets || [];
    var reqAccs = [
      { code: '1201', name: 'الأصول الثابتة (آلات ومعدات وسيارات)', type: 'أصول' },
      { code: '1209', name: 'مجمع إهلاك الأصول الثابتة', type: 'أصول' },
      { code: '5107', name: 'مصروف إهلاك الأصول الثابتة', type: 'مصروفات' },
      { code: '4109', name: 'أرباح / خسائر بيع واستبعاد أصول', type: 'إيرادات' }
    ];
    reqAccs.forEach(function (ra) {
      if (!(d.accounts || []).some(function (a) { return a.code === ra.code; })) {
        d.accounts.push(ra);
      }
    });
  }

  // 1. شاشة إضافة أصل ثابت جديد التفصيلية المقسمة (مطابقة للصورة تماماً)
  function renderAddAssetFullScreen(container, appRef) {
    var d = appRef.db;
    ensureAssetsAccounts(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);
    var nextCode = String(d.fixedAssets.length + 50).padStart(6, '0');

    var cashBankOpts = '<option value="3101">رأس المال / رصيد تأسيسي (3101)</option>' +
      (d.treasuries || [{ code: '1101', name: 'الخزينة الرئيسية' }]).map(function (t) {
        return '<option value="' + t.code + '">' + t.name + ' (' + t.code + ')</option>';
      }).join('') +
      '<option value="2101">الموردون — شراء آجل (2101)</option>';

    var accDepOpts = '<option value="1209" selected>1209 — مجمع إهلاك الأصول الثابتة</option>' +
      (d.accounts || []).filter(function (a) { return String(a.code).indexOf('12') === 0; }).map(function (a) {
        return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>';
      }).join('');

    var expDepOpts = '<option value="5107" selected>5107 — مصروف إهلاك الأصول الثابتة</option>' +
      (d.accounts || []).filter(function (a) { return String(a.code).indexOf('51') === 0; }).map(function (a) {
        return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>';
      }).join('');

    container.innerHTML =
      /* 1. شريط الإجراءات العلوي */
      '<div class="page-header" style="background:#fff;padding:12px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<button type="button" id="naFullSaveBtn" class="btn btn-primary" style="padding:8px 24px;">💾 حفظ</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'fixed_assets\')">✖ إلغاء</button>' +
        '</div>' +
        '<div><h2 class="page-title" style="margin:0;">الأصول ⬅️ إضافة أصل ثابت</h2></div>' +
      '</div>' +

      /* 2. البطاقة العلوية: البيانات الأساسية للأصل والعمر الإنتاجي والباركود */
      '<div class="card" style="padding:20px;margin-bottom:16px;">' +
        '<h4 style="margin:0 0 14px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">⚙️ بيانات الأصل الأساسية والهوية الفنية</h4>' +
        '<div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:12px;margin-bottom:12px;">' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">اسم الأصل / الماكينة *</label><input id="naFullName" class="form-control" placeholder="مثال: ماكينة حقن 220 طن"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">كود الأصل *</label><input id="naFullCode" class="form-control" value="' + nextCode + '" style="font-weight:800;"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">الرقم التسلسلي (Serial No)</label><input id="naSerial" class="form-control" placeholder="أدخل الرقم التسلسلي"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">باركود الأصل</label><input id="naBarcode" class="form-control" placeholder="أدخل الباركود"></div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr 1fr;gap:12px;">' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">التصنيف</label><input id="naFullCat" class="form-control" value="ماكينات ومعدات" placeholder="ماكينات / أجهزة / سيارات"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">تاريخ بداية الخدمة *</label><input id="naServiceDate" type="date" class="form-control" value="' + today + '"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">العمر الإنتاجي (سنوات)</label><input id="naLifeYears" type="number" class="form-control" value="10" min="1" max="50"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">الكمية</label><input id="naQty" type="number" class="form-control" value="1" min="1"></div>' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">مستخدم بواسطة (المسؤول)</label><input id="naAssignedTo" class="form-control" placeholder="القسم أو الموظف"></div>' +
        '</div>' +
      '</div>' +

      /* 3. البطاقتان المقسمتان في المنتصف: يمين (تفاصيل الشراء) | يسار (إهلاك الأصل) */
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;align-items:start;">' +

        /* يمين: تفاصيل الشراء */
        '<div class="card" style="margin:0;padding:20px;">' +
          '<h4 style="margin:0 0 14px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">🧾 تفاصيل الشراء</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">' +
            '<div>' +
              '<label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">سعر الشراء للوحدة *</label>' +
              '<div style="display:flex;gap:4px;"><input id="naUnitCost" type="number" class="form-control" placeholder="0.00" step="0.01" style="font-weight:900;"><span style="background:#f1f5f9;border:1px solid #cbd5e1;padding:6px 10px;border-radius:8px;font-weight:800;">' + cur + '</span></div>' +
            '</div>' +
            '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">تاريخ الشراء *</label><input id="naPurchaseDate" type="date" class="form-control" value="' + today + '"></div>' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">حساب النقدية / جهة السداد *</label>' +
            '<select id="naPayAccount" class="form-control">' + cashBankOpts + '</select>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
            '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">الضريبة 1 (%)</label><input id="naTax1" type="number" class="form-control" value="0" step="0.5"></div>' +
            '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">إجمالي التكلفة الرأسمالية</label><input id="naTotalCostDisplay" class="form-control" value="0.00" readonly style="background:#f8fafc;font-weight:900;color:#059669;"></div>' +
          '</div>' +
        '</div>' +

        /* يسار: إهلاك الأصل */
        '<div class="card" style="margin:0;padding:20px;">' +
          '<h4 style="margin:0 0 14px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">📉 إهلاك الأصل</h4>' +
          '<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:12px;margin-bottom:12px;">' +
            '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">طريقة الإهلاك *</label><select id="naDepMethod" class="form-control"><option value="straight">القسط الثابت (Straight-Line)</option><option value="declining">القسط المتناقص (Declining Balance)</option><option value="none">بدون إهلاك (أراضي)</option></select></div>' +
            '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">قيمة الخردة (Salvage Value)</label><input id="naSalvageVal" type="number" class="form-control" value="0" step="0.01"></div>' +
          '</div>' +

          '<div style="margin-bottom:12px;">' +
            '<label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">حساب مجمع الإهلاك</label>' +
            '<select id="naAccDepCode" class="form-control">' + accDepOpts + '</select>' +
          '</div>' +

          '<div>' +
            '<label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">حساب مصروف الإهلاك</label>' +
            '<select id="naExpDepCode" class="form-control">' + expDepOpts + '</select>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 4. البطاقة السفلية: الملاحظات والمرفقات */
      '<div class="card" style="padding:20px;">' +
        '<h4 style="margin:0 0 12px;color:#0f172a;">📎 الملاحظات والمرفقات</h4>' +
        '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:16px;">' +
          '<div><label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">وصف ومواصفات الأصل الفنية</label><textarea id="naNotes" class="form-control" rows="3" placeholder="أدخل وصفاً تفصيلياً للأصل، حالته، أو أي ملاحظة ذات صلة..."></textarea></div>' +
          '<div>' +
            '<label style="font-size:.76rem;font-weight:800;display:block;margin-bottom:4px;">المرفقات (فاتورة الشراء / كتالوج / شهادة الضمان)</label>' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:8px;border:1.5px dashed #cbd5e1;border-radius:10px;padding:18px;background:#f8fafc;cursor:pointer;font-size:.82rem;color:#475569;">' +
              '<input type="file" id="naFileInp" style="display:none;">' +
              '<span id="naFileLbl">📎 أفلت الملف هنا أو اختر من جهازك</span>' +
            '</label>' +
          '</div>' +
        '</div>' +
      '</div>';

    function recalcAssetTotalCost() {
      var uCost = Number(document.getElementById('naUnitCost').value || 0);
      var qty = Math.max(1, Number(document.getElementById('naQty').value || 1));
      var taxPct = Number(document.getElementById('naTax1').value || 0);
      var sub = uCost * qty;
      var tot = sub + (sub * (taxPct / 100));
      document.getElementById('naTotalCostDisplay').value = tot.toFixed(2) + ' ' + cur;
      return Number(tot.toFixed(2));
    }

    document.getElementById('naUnitCost').oninput = recalcAssetTotalCost;
    document.getElementById('naQty').oninput = recalcAssetTotalCost;
    document.getElementById('naTax1').oninput = recalcAssetTotalCost;

    var attachedFile = '';
    document.getElementById('naFileInp').onchange = function () {
      if (this.files && this.files[0]) {
        attachedFile = this.files[0].name;
        document.getElementById('naFileLbl').textContent = '✅ تم إرفاق: ' + attachedFile;
      }
    };

    document.getElementById('naFullSaveBtn').onclick = function () {
      var nm = document.getElementById('naFullName').value.trim();
      var totCost = recalcAssetTotalCost();
      if (!nm || totCost <= 0) { alert('يرجى إدخال اسم الأصل وسعر الشراء'); return; }

      var code = document.getElementById('naFullCode').value.trim() || nextCode;
      var lifeYears = Math.max(1, Number(document.getElementById('naLifeYears').value || 10));
      var depMethod = document.getElementById('naDepMethod').value;
      var depPct = depMethod === 'none' ? 0 : Number((100 / lifeYears).toFixed(2));
      var pDate = document.getElementById('naPurchaseDate').value || today;
      var payAcc = document.getElementById('naPayAccount').value || '3101';

      var newAsset = {
        id: 'ast_' + Date.now().toString(36),
        code: code,
        serialNo: document.getElementById('naSerial').value.trim(),
        barcode: document.getElementById('naBarcode').value.trim(),
        name: nm,
        category: document.getElementById('naFullCat').value.trim() || 'ماكينات ومعدات',
        serviceDate: document.getElementById('naServiceDate').value || pDate,
        purchaseDate: pDate,
        lifeYears: lifeYears,
        qty: Math.max(1, Number(document.getElementById('naQty').value || 1)),
        assignedTo: document.getElementById('naAssignedTo').value.trim(),
        cost: totCost,
        salvageVal: Number(document.getElementById('naSalvageVal').value || 0),
        accDep: 0,
        depMethod: depMethod,
        depPct: depPct,
        accDepCode: document.getElementById('naAccDepCode').value || '1209',
        expDepCode: document.getElementById('naExpDepCode').value || '5107',
        notes: document.getElementById('naNotes').value.trim(),
        attachment: attachedFile,
        status: 'في الخدمة',
        history: [{ date: pDate, action: 'إثبات شراء / تسجيل الأصل', amount: totCost, note: 'طريقة الإهلاك: ' + depMethod + ' (' + lifeYears + ' سنوات)' }]
      };

      d.fixedAssets.unshift(newAsset);
      postAssetJr(appRef, pDate, 'AST-' + code, 'إثبات أصل ثابت: ' + nm, [
        { code: '1201', debit: totCost, credit: 0, memo: nm + ' (#' + code + ')' },
        { code: payAcc, debit: 0, credit: totCost, memo: 'سداد / إثبات أصل ثابت' }
      ]);

      appRef.saveDB();
      appRef.toast('✅ تم حفظ الأصل الثابت (' + nm + ') وترحيل قيده المحاسبي');
      openAsset360Detail(newAsset.id, appRef);
    };
  }

  // 2. شاشة سجل الأصول الثابتة
  function renderAssetsListScreen(container, appRef) {
    var d = appRef.db;
    ensureAssetsAccounts(d);
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);

    container.innerHTML =
      '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">🏢 سجل الأصول الثابتة والإهلاك</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">إدارة الآلات والمعدات والأجهزة والسيارات وحساب الإهلاك والقيمة الدفترية آلياً</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="btnOpenFullAddAsset" class="btn btn-primary">+ أضف الأصل</button>' +
          '<button type="button" id="btnRunMonthlyDepAll" class="btn btn-info">⚡ احتساب إهلاك الشهر لجميع الأصول</button>' +
        '</div>' +
      '</div>' +

      '<div class="card" style="margin-bottom:14px;">' +
        '<div style="display:grid;grid-template-columns:1.6fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">البحث باسم الأصل أو الكود أو الرقم التسلسلي</label><input id="astSearchInp" class="form-control" placeholder="🔍 اسم الماكينة / الكود / الباركود..."></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الحالة</label><select id="astStatusFilter" class="form-control"><option value="ALL">الكل</option><option value="في الخدمة">في الخدمة</option><option value="مباع">مباع</option><option value="مكهن">مكهن / مشطوب</option></select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الترتيب</label><select id="astSortSel" class="form-control"><option value="newest">الأحدث</option><option value="val_desc">القيمة الدفترية (الأعلى)</option><option value="val_asc">القيمة الدفترية (الأقل)</option></select></div>' +
          '<button type="button" id="astResetBtn" class="btn btn-light">إعادة تعيين</button>' +
        '</div>' +
      '</div>' +

      '<div id="assetsCardsListContainer"></div>';

    document.getElementById('btnOpenFullAddAsset').onclick = function () {
      appRef.navigate('add_asset');
    };

    document.getElementById('btnRunMonthlyDepAll').onclick = function () {
      var activeAssets = d.fixedAssets.filter(function (a) { return a.status === 'في الخدمة' && a.depMethod !== 'none' && (a.cost - a.accDep) > (a.salvageVal || 0); });
      if (!activeAssets.length) { alert('لا توجد أصول نشطة قابلة للإهلاك حالياً.'); return; }

      var totDep = 0;
      activeAssets.forEach(function (a) {
        var depreciableBase = Math.max(0, a.cost - (a.salvageVal || 0));
        var monthlyDep = Number(((depreciableBase * ((a.depPct || 10) / 100)) / 12).toFixed(2));
        var rem = Math.max(0, depreciableBase - a.accDep);
        var actualDep = Math.min(monthlyDep, rem);
        if (actualDep > 0) {
          a.accDep = Number((a.accDep + actualDep).toFixed(2));
          totDep += actualDep;
          a.history = a.history || [];
          a.history.unshift({ date: today, action: 'إهلاك شهري آلي', amount: actualDep, note: 'قسط شهري (' + (a.depPct || 10) + '% سنوياً)' });
        }
      });

      if (totDep > 0) {
        postAssetJr(appRef, today, 'DEP-' + today.slice(0, 7), 'قيد إهلاك الأصول الثابتة لشهر ' + today.slice(0, 7), [
          { code: '5107', debit: Number(totDep.toFixed(2)), credit: 0, memo: 'مصروف إهلاك الأصول الثابتة' },
          { code: '1209', debit: 0, credit: Number(totDep.toFixed(2)), memo: 'مجمع إهلاك الأصول الثابتة' }
        ]);
        appRef.saveDB();
        appRef.toast('✅ تم احتساب وترحيل إهلاك الشهر بإجمالي ' + totDep.toFixed(2) + ' ' + cur);
        renderAssetsCards();
      }
    };

    function renderAssetsCards() {
      var q = (document.getElementById('astSearchInp').value || '').trim().toLowerCase();
      var fSt = document.getElementById('astStatusFilter').value;
      var sortBy = document.getElementById('astSortSel').value;

      var list = d.fixedAssets.filter(function (a) {
        if (fSt !== 'ALL' && a.status !== fSt) return false;
        if (q && (a.name + ' ' + a.code + ' ' + (a.serialNo || '') + ' ' + (a.barcode || '')).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      if (sortBy === 'val_desc') {
        list.sort(function (a, b) { return (b.cost - b.accDep) - (a.cost - a.accDep); });
      } else if (sortBy === 'val_asc') {
        list.sort(function (a, b) { return (a.cost - a.accDep) - (b.cost - b.accDep); });
      }

      var box = document.getElementById('assetsCardsListContainer');
      if (!list.length) {
        box.innerHTML = '<div class="card" style="text-align:center;padding:30px;color:#64748b;">لا توجد أصول ثابتة مسجلة. اضغط على "+ أضف الأصل" لإضافة أول أصل ثابت.</div>';
        return;
      }

      box.innerHTML = list.map(function (a) {
        var netVal = (a.status === 'مباع' || a.status === 'مكهن') ? 0 : Math.max(0, Number(a.cost || 0) - Number(a.accDep || 0));
        var stBadge = a.status === 'في الخدمة'
          ? '<span class="badge badge-green">في الخدمة</span>'
          : '<span class="badge badge-red">' + a.status + '</span>';

        return '<div class="card asset-visual-row" data-id="' + a.id + '" style="margin:0 0 10px;padding:15px 22px;display:flex;justify-content:space-between;align-items:center;gap:14px;cursor:pointer;">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
            '<div style="width:42px;height:42px;border-radius:10px;background:#ecfdf5;color:#059669;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">⚙️</div>' +
            '<div>' +
              '<div style="font-weight:900;font-size:.98rem;color:#0f172a;">' + a.name + ' <span style="color:#0284c7;font-size:.82rem;">#' + a.code + '</span></div>' +
              '<div style="font-size:.76rem;color:#64748b;font-weight:700;">🗂️ ' + (a.category || 'أصول ثابتة') + (a.serialNo ? (' • SN: ' + a.serialNo) : '') + ' • التكلفة: ' + Number(a.cost).toLocaleString() + ' ' + cur + '</div>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;align-items:center;gap:22px;">' +
            stBadge +
            '<div style="text-align:left;min-width:130px;">' +
              '<div style="font-size:1.1rem;font-weight:900;color:#0f172a;">' + netVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' <small>' + cur + '</small></div>' +
              '<div style="font-size:.72rem;color:#64748b;">القيمة الدفترية الصافية</div>' +
            '</div>' +
            '<button type="button" class="btn btn-light" style="padding:4px 10px;">•••</button>' +
          '</div>' +
        '</div>';
      }).join('');

      box.querySelectorAll('.asset-visual-row').forEach(function (row) {
        row.onmouseover = function () { row.style.background = '#f8fafc'; };
        row.onmouseout = function () { row.style.background = '#fff'; };
        row.onclick = function () {
          openAsset360Detail(row.getAttribute('data-id'), appRef);
        };
      });
    }

    document.getElementById('astSearchInp').oninput = renderAssetsCards;
    document.getElementById('astStatusFilter').onchange = renderAssetsCards;
    document.getElementById('astSortSel').onchange = renderAssetsCards;
    document.getElementById('astResetBtn').onclick = function () {
      document.getElementById('astSearchInp').value = '';
      document.getElementById('astStatusFilter').value = 'ALL';
      document.getElementById('astSortSel').value = 'newest';
      renderAssetsCards();
    };

    renderAssetsCards();
  }

  // 3. شاشة ملف الأصل الثابت الشامل 360°
  function openAsset360Detail(assetId, appRef) {
    var d = appRef.db;
    var cur = (d.settings && d.settings.currency) || 'ج.م';
    var today = new Date().toISOString().slice(0, 10);
    var asset = (d.fixedAssets || []).find(function (a) { return a.id === assetId; });
    if (!asset) return;

    var cost = Number(asset.cost || 0);
    var accDep = Number(asset.accDep || 0);
    var netBookVal = (asset.status === 'مباع' || asset.status === 'مكهن') ? 0 : Math.max(0, cost - accDep);
    var consumedPct = cost > 0 ? Math.min(100, Math.round((accDep / cost) * 100)) : 0;
    var mainEl = document.getElementById('mainContent');

    mainEl.innerHTML =
      '<div class="page-header" style="background:#fff;padding:16px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<h2 class="page-title" style="margin:0;">⚙️ ' + asset.name + ' <span style="color:#0284c7;">#' + asset.code + '</span></h2>' +
            '<span class="badge ' + (asset.status === 'في الخدمة' ? 'badge-green' : 'badge-red') + '">' + asset.status + '</span>' +
          '</div>' +
          '<div style="font-size:.78rem;color:#64748b;margin-top:4px;">تاريخ بداية الخدمة: <b>' + (asset.serviceDate || asset.purchaseDate) + '</b> | العمر الإنتاجي: <b>' + (asset.lifeYears || 10) + ' سنوات</b>' + (asset.serialNo ? (' | SN: <code>' + asset.serialNo + '</code>') : '') + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'fixed_assets\')">➡️ عودة لسجل الأصول</button>' +
      '</div>' +

      '<div class="card" style="padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#f8fafc;margin-bottom:16px;">' +
        '<button type="button" id="btnAstManualDep" class="btn btn-primary">📉 إضافة إهلاك يدوي</button>' +
        '<button type="button" id="btnAstRevalue" class="btn btn-info">🔄 إعادة تقييم الأصل</button>' +
        '<button type="button" id="btnAstSell" class="btn btn-light" style="color:#059669;">💰 بيع الأصل</button>' +
        '<button type="button" id="btnAstScrap" class="btn btn-light" style="color:#dc2626;">🗑️ تكهين / شطب</button>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px;">' +
        '<div class="card" style="margin:0;text-align:center;padding:18px;border-top:4px solid #0284c7;">' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">تكلفة الأصل</div>' +
          '<div style="font-size:1.55rem;font-weight:900;color:#0f172a;margin-top:6px;">' + cost.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
        '</div>' +
        '<div class="card" style="margin:0;text-align:center;padding:18px;border-top:4px solid #f59e0b;">' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">مجمع الإهلاك</div>' +
          '<div style="font-size:1.55rem;font-weight:900;color:#d97706;margin-top:6px;">' + accDep.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
        '</div>' +
        '<div class="card" style="margin:0;text-align:center;padding:18px;border-top:4px solid #10b981;">' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">القيمة الدفترية الصافية</div>' +
          '<div style="font-size:1.55rem;font-weight:900;color:#059669;margin-top:6px;">' + netBookVal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' <small style="font-size:.85rem;">' + cur + '</small></div>' +
        '</div>' +
        '<div class="card" style="margin:0;text-align:center;padding:16px;">' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">نسبة الإهلاك السنوي</div>' +
          '<div style="font-size:1.35rem;font-weight:900;color:#0f172a;margin-top:4px;">' + (asset.depPct || 10) + '%</div>' +
        '</div>' +
        '<div class="card" style="margin:0;text-align:center;padding:16px;">' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">العمر المستهلك %</div>' +
          '<div style="font-size:1.35rem;font-weight:900;color:#6366f1;margin-top:4px;">' + consumedPct + '%</div>' +
        '</div>' +
        '<div class="card" style="margin:0;text-align:center;padding:16px;">' +
          '<div style="font-size:.8rem;color:#64748b;font-weight:700;">قيمة الخردة المقدرة</div>' +
          '<div style="font-size:1.35rem;font-weight:900;color:#475569;margin-top:4px;">' + Number(asset.salvageVal || 0).toFixed(2) + ' <small>' + cur + '</small></div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h4 style="margin:0 0 12px;">📋 سجل حركات الإهلاك وإعادة التقييم والاستبعاد</h4>' +
        '<table class="kv-table"><thead><tr><th>التاريخ</th><th>نوع الحركة</th><th>المبلغ</th><th>ملاحظات</th></tr></thead><tbody>' +
          (asset.history || []).map(function (h) {
            return '<tr><td>' + h.date + '</td><td><b>' + h.action + '</b></td><td><b>' + Number(h.amount || 0).toFixed(2) + ' ' + cur + '</b></td><td>' + (h.note || '-') + '</td></tr>';
          }).join('') +
        '</tbody></table>' +
      '</div>';

    document.getElementById('btnAstManualDep').onclick = function () {
      var val = Number(prompt('أدخل قيمة قسط الإهلاك اليدوي المراد إثباته:', '0') || 0);
      if (val <= 0) return;
      asset.accDep = Number((asset.accDep + val).toFixed(2));
      asset.history.unshift({ date: today, action: 'إهلاك يدوي', amount: val, note: 'قيد إهلاك يدوي' });
      postAssetJr(appRef, today, 'AST-' + asset.code, 'إهلاك يدوي للأصل: ' + asset.name, [
        { code: asset.expDepCode || '5107', debit: val, credit: 0, memo: 'مصروف إهلاك ' + asset.name },
        { code: asset.accDepCode || '1209', debit: 0, credit: val, memo: 'مجمع إهلاك ' + asset.name }
      ]);
      appRef.saveDB(); appRef.toast('✅ تم تسجيل الإهلاك اليدوي وترحيل القيد');
      openAsset360Detail(asset.id, appRef);
    };

    document.getElementById('btnAstRevalue').onclick = function () {
      var newCost = Number(prompt('أدخل القيمة الجديدة للأصل بعد إعادة التقييم:', String(asset.cost)) || 0);
      if (newCost <= 0 || newCost === asset.cost) return;
      var diff = newCost - asset.cost;
      asset.cost = newCost;
      asset.history.unshift({ date: today, action: 'إعادة تقييم الأصل', amount: newCost, note: 'فارق تقييم: ' + diff.toFixed(2) });
      postAssetJr(appRef, today, 'AST-' + asset.code, 'إعادة تقييم الأصل: ' + asset.name, diff > 0
        ? [{ code: '1201', debit: diff, credit: 0, memo: 'زيادة قيمة الأصل' }, { code: '3101', debit: 0, credit: diff, memo: 'فائض إعادة تقييم' }]
        : [{ code: '5107', debit: Math.abs(diff), credit: 0, memo: 'انخفاض قيمة الأصل' }, { code: '1201', debit: 0, credit: Math.abs(diff), memo: 'تخفيض قيمة الأصل' }]
      );
      appRef.saveDB(); appRef.toast('✅ تم تحديث قيمة الأصل بعد إعادة التقييم');
      openAsset360Detail(asset.id, appRef);
    };

    document.getElementById('btnAstSell').onclick = function () {
      if (asset.status !== 'في الخدمة') { alert('هذا الأصل مستبعد بالفعل.'); return; }
      var salePrice = Number(prompt('أدخل سعر بيع الأصل المحصّل بالخزينة:', String(netBookVal)) || 0);
      if (salePrice <= 0) return;
      var gainLoss = Number((salePrice - netBookVal).toFixed(2));
      asset.status = 'مباع';
      asset.history.unshift({ date: today, action: 'بيع الأصل واستبعاده', amount: salePrice, note: 'ربح/خسارة رأسمالية: ' + gainLoss });

      var lines = [
        { code: '1101', debit: salePrice, credit: 0, memo: 'متحصلات بيع أصل ' + asset.name },
        { code: asset.accDepCode || '1209', debit: accDep, credit: 0, memo: 'إقفال مجمع إهلاك ' + asset.name },
        { code: '1201', debit: 0, credit: cost, memo: 'استبعاد تكلفة الأصل ' + asset.name }
      ];
      if (gainLoss > 0) lines.push({ code: '4109', debit: 0, credit: gainLoss, memo: 'أرباح بيع أصول' });
      if (gainLoss < 0) lines.push({ code: '4109', debit: Math.abs(gainLoss), credit: 0, memo: 'خسائر بيع أصول' });

      postAssetJr(appRef, today, 'AST-' + asset.code, 'بيع واستبعاد الأصل الثابت: ' + asset.name, lines.filter(function (l) { return l.debit > 0 || l.credit > 0; }));
      appRef.saveDB(); appRef.toast('✅ تم إثبات بيع الأصل وإقفال حسابه ومجمع إهلاكه');
      openAsset360Detail(asset.id, appRef);
    };

    document.getElementById('btnAstScrap').onclick = function () {
      if (asset.status !== 'في الخدمة') { alert('هذا الأصل مستبعد بالفعل.'); return; }
      if (!confirm('هل تريد تكهين وشطب الأصل نهائياً وإقفال قيمته الدفترية المتبقية؟')) return;
      asset.status = 'مكهن';
      asset.history.unshift({ date: today, action: 'تكهين وشطب الأصل', amount: netBookVal, note: 'إقفال القيمة الدفترية' });

      var lines = [
        { code: asset.accDepCode || '1209', debit: accDep, credit: 0, memo: 'إقفال مجمع إهلاك ' + asset.name },
        { code: '4109', debit: netBookVal, credit: 0, memo: 'خسارة تكهين أصل ' + asset.name },
        { code: '1201', debit: 0, credit: cost, memo: 'استبعاد أصل مكهن ' + asset.name }
      ].filter(function (l) { return l.debit > 0 || l.credit > 0; });

      postAssetJr(appRef, today, 'AST-' + asset.code, 'تكهين وشطب الأصل: ' + asset.name, lines);
      appRef.saveDB(); appRef.toast('✅ تم تكهين الأصل وإقفال قيده المحاسبي');
      openAsset360Detail(asset.id, appRef);
    };
  }

  function initAssetsProModule() {
    var app = window.Korvexa;
    if (!app) { setTimeout(initAssetsProModule, 200); return; }

    app.modules.fixed_assets = renderAssetsListScreen;
    app.modules.assets = renderAssetsListScreen;
    app.modules.add_asset = renderAddAssetFullScreen;

    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var accGrp = app.navTree.find(function (n) { return n.id === 'grp_acc' || (n.title || '').indexOf('الحسابات') !== -1; });
        if (accGrp && Array.isArray(accGrp.children)) {
          if (!accGrp.children.some(function (c) { return c.id === 'fixed_assets'; })) {
            accGrp.children.push({ id: 'fixed_assets', title: 'الأصول الثابتة والإهلاك' });
          }
        }
      }
      origBuildSb();
    };

    if (app.db) {
      ensureAssetsAccounts(app.db);
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (curR === 'fixed_assets' || curR === 'assets' || curR === 'add_asset') {
        app.navigate(curR);
      }
    }
  }

  initAssetsProModule();
})();
