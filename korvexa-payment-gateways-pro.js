/* korvexa-payment-gateways-pro.js v1.0 — شاشة طرق الدفع وبوابات التحصيل المقسمة (يدوية / مخصصة / أونلاين) مطابقة لتصميم دفترة */
(function () {
  'use strict';

  var DEFAULT_GATEWAYS_CATALOG = [
    // 1. وسائل الدفع اليدوية
    { id: 'pm_cash', name: 'نقدي (كاش)', group: 'manual', icon: '💵', color: '#059669', treasuryCode: '1101', feePct: 0, active: true, isDefault: true },
    { id: 'pm_bank_trf', name: 'تحويل بنكي', group: 'manual', icon: '🏛️', color: '#0284c7', treasuryCode: '1102', feePct: 0, active: true, isDefault: false },
    { id: 'pm_pos_card', name: 'بطاقة ائتمان / فيزا (POS)', group: 'manual', icon: '💳', color: '#4f46e5', treasuryCode: '1102', feePct: 1.5, active: true, isDefault: false },
    { id: 'pm_check', name: 'شيك بنكي', group: 'manual', icon: '🧾', color: '#0d9488', treasuryCode: '1102', feePct: 0, active: true, isDefault: false },
    { id: 'pm_cod', name: 'الدفع عند الاستلام', group: 'manual', icon: '🚚', color: '#d97706', treasuryCode: '1101', feePct: 0, active: true, isDefault: false },

    // 2. وسائل الدفع المخصصة والمحافظ
    { id: 'pm_instapay', name: 'إنستا باي (InstaPay)', group: 'custom', icon: '⚡', color: '#7c3aed', treasuryCode: '1102', feePct: 0, active: true, isDefault: false },
    { id: 'pm_vf_cash', name: 'فودافون كاش', group: 'custom', icon: '📱', color: '#dc2626', treasuryCode: '1101', feePct: 1, active: true, isDefault: false },
    { id: 'pm_et_cash', name: 'اتصالات كاش / أورنج كاش', group: 'custom', icon: '📲', color: '#ea580c', treasuryCode: '1101', feePct: 1, active: false, isDefault: false },

    // 3. وسائل الدفع الأونلاين وبوابات الدفع
    { id: 'pm_paymob', name: 'Paymob — باي موب', group: 'online', icon: '🌐', color: '#0284c7', treasuryCode: '1102', feePct: 2.5, active: false, isDefault: false },
    { id: 'pm_fawry', name: 'Fawry — فوري', group: 'online', icon: '🟡', color: '#ca8a04', treasuryCode: '1102', feePct: 2.0, active: false, isDefault: false },
    { id: 'pm_stripe', name: 'Stripe — سترايب', group: 'online', icon: '💠', color: '#6366f1', treasuryCode: '1102', feePct: 2.9, active: false, isDefault: false },
    { id: 'pm_paypal', name: 'PayPal — باي بال', group: 'online', icon: '🅿️', color: '#1d4ed8', treasuryCode: '1102', feePct: 3.4, active: false, isDefault: false },
    { id: 'pm_myfatoorah', name: 'MyFatoorah — ماي فاتورة', group: 'online', icon: '💎', color: '#0891b2', treasuryCode: '1102', feePct: 2.5, active: false, isDefault: false },
    { id: 'pm_moyasar', name: 'Moyasar — ميسر', group: 'online', icon: '🔷', color: '#2563eb', treasuryCode: '1102', feePct: 2.5, active: false, isDefault: false }
  ];

  function ensurePaymentGateways(d) {
    if (!Array.isArray(d.paymentMethods) || d.paymentMethods.length < 5) {
      d.paymentMethods = JSON.parse(JSON.stringify(DEFAULT_GATEWAYS_CATALOG));
    } else {
      d.paymentMethods.forEach(function (pm) {
        if (!pm.group) pm.group = 'custom';
        if (!pm.icon) pm.icon = '💳';
        if (!pm.color) pm.color = '#059669';
        if (!pm.treasuryCode) pm.treasuryCode = '1101';
      });
    }
  }

  function renderPaymentGatewaysScreen(container, appRef) {
    var d = appRef.db;
    ensurePaymentGateways(d);

    var trOpts = (d.treasuries || [
      { code: '1101', name: 'الخزينة الرئيسية' },
      { code: '1102', name: 'الحساب البنكي الجاري' }
    ]).map(function (t) {
      return '<option value="' + t.code + '">' + t.name + ' (' + t.code + ')</option>';
    }).join('');

    var trNameMap = {};
    (d.treasuries || []).forEach(function (t) { trNameMap[t.code] = t.name; });

    var groupsMeta = [
      { key: 'manual', title: 'وسائل الدفع اليدوية', desc: 'طرق التحصيل المباشرة في نقاط البيع والفواتير' },
      { key: 'custom', title: 'وسائل الدفع المخصصة والمحافظ الإلكترونية', desc: 'إنستا باي، المحافظ الذكية، وأي وسيلة مخصصة لشركتك' },
      { key: 'online', title: 'وسائل الدفع الأونلاين وبوابات الدفع الإلكتروني', desc: 'الربط مع بوابات الدفع الإلكتروني لتحصيل الفواتير أونلاين' }
    ];

    container.innerHTML =
      /* 1. شريط الترويسة */
      '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
        '<div>' +
          '<h2 class="page-title" style="margin:0;">💳 طرق الدفع وبوابات التحصيل</h2>' +
          '<div style="font-size:.82rem;color:#64748b;">تفعيل وإدارة وسائل الدفع اليدوية والمخصصة وبوابات الدفع الأونلاين وربطها بالخزائن والبنوك</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="btnOpenNewCustomPm" class="btn btn-primary">+ إضافة وسيلة دفع مخصصة</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">🏦 الخزائن والحسابات البنكية</button>' +
        '</div>' +
      '</div>' +

      /* 2. نموذج إضافة / تعديل وسيلة دفع */
      '<div id="pmFormBox" class="card" style="display:none;border:2px solid var(--primary);background:#f8fafc;margin-bottom:18px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<h4 id="pmFormHeader" style="margin:0;color:var(--primary-dark);">➕ إضافة وسيلة دفع مخصصة</h4>' +
          '<button type="button" class="btn btn-light" style="padding:2px 8px;" onclick="document.getElementById(\'pmFormBox\').style.display=\'none\'">✖</button>' +
        '</div>' +
        '<input type="hidden" id="pmEditId" value="">' +
        '<div style="display:grid;grid-template-columns:1.5fr 1fr 1.4fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">اسم وسيلة الدفع *</label><input id="pmNameInp" class="form-control" placeholder="مثال: محفظة المبيعات / فودافون كاش"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><select id="pmGroupSel" class="form-control"><option value="custom">وسائل مخصصة / محافظ</option><option value="manual">وسائل يدوية</option><option value="online">بوابات أونلاين</option></select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الخزينة / البنك المستلم *</label><select id="pmTrCodeSel" class="form-control">' + trOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">عمولة التحصيل %</label><input id="pmFeeInp" type="number" class="form-control" value="0" step="0.1"></div>' +
          '<button type="button" id="pmSaveBtn" class="btn btn-primary">💾 حفظ</button>' +
        '</div>' +
      '</div>' +

      /* 3. الشبكة المقسمة لبطاقات وسائل الدفع (مطابقة لتصميم دفترة) */
      '<div id="pmGroupsContainer">' +
        groupsMeta.map(function (grp) {
          var items = d.paymentMethods.filter(function (m) { return m.group === grp.key; });
          return '<div class="card" style="margin-bottom:18px;padding:18px 20px;">' +
            '<div style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #f1f5f9;">' +
              '<h3 style="margin:0;font-size:1rem;font-weight:900;color:#0f172a;">' + grp.title + '</h3>' +
              '<div style="font-size:.78rem;color:#64748b;">' + grp.desc + '</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px;">' +
              items.map(function (pm) {
                var trName = trNameMap[pm.treasuryCode] || ('حساب #' + pm.treasuryCode);
                var isAct = !!pm.active;
                return '<div style="border:1.5px solid ' + (isAct ? '#cbd5e1' : '#e2e8f0') + ';border-radius:12px;padding:14px;background:' + (isAct ? '#fff' : '#f8fafc') + ';display:flex;flex-direction:column;justify-content:space-between;gap:12px;transition:.18s;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
                    '<div style="display:flex;align-items:center;gap:10px;">' +
                      '<div style="width:42px;height:42px;border-radius:10px;background:#f1f5f9;color:' + pm.color + ';display:flex;align-items:center;justify-content:center;font-size:1.3rem;">' + pm.icon + '</div>' +
                      '<div>' +
                        '<div style="font-weight:800;font-size:.92rem;color:#0f172a;">' + pm.name + '</div>' +
                        '<div style="font-size:.74rem;color:#64748b;">' + trName + (Number(pm.feePct) > 0 ? (' • عمولة ' + pm.feePct + '%') : '') + '</div>' +
                      '</div>' +
                    '</div>' +
                    '<span class="badge ' + (isAct ? 'badge-green' : 'badge-red') + '" style="font-size:.7rem;">' + (isAct ? 'مفعّل' : 'موقوف') + '</span>' +
                  '</div>' +

                  /* شريط التحكم السفلي لكل بطاقة: تفعيل/إيقاف + إعدادات/تعديل + نجمة افتراضي */
                  '<div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px dashed #e2e8f0;">' +
                    '<label style="display:inline-flex;align-items:center;gap:6px;font-size:.78rem;font-weight:700;cursor:pointer;color:#334155;">' +
                      '<input type="checkbox" class="pm-toggle-chk" data-id="' + pm.id + '" ' + (isAct ? 'checked' : '') + ' style="width:16px;height:16px;accent-color:#10b981;"> تفعيل' +
                    '</label>' +
                    '<div style="display:flex;gap:8px;align-items:center;">' +
                      '<button type="button" class="btn btn-light pm-star-btn" data-id="' + pm.id + '" style="padding:3px 8px;font-size:.82rem;color:' + (pm.isDefault ? '#f59e0b' : '#94a3b8') + ';" title="تعيين كوسيلة الدفع الافتراضية">' + (pm.isDefault ? '⭐' : '☆') + '</button>' +
                      '<button type="button" class="btn btn-light pm-edit-btn" data-id="' + pm.id + '" style="padding:3px 9px;font-size:.78rem;" title="تعديل الخزينة المرتبطة والعمولة">⚙️ إعدادات</button>' +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    // فتح نموذج إضافة وسيلة مخصصة
    document.getElementById('btnOpenNewCustomPm').onclick = function () {
      var box = document.getElementById('pmFormBox');
      box.style.display = 'block';
      document.getElementById('pmEditId').value = '';
      document.getElementById('pmFormHeader').textContent = '➕ إضافة وسيلة دفع مخصصة جديدة';
      document.getElementById('pmNameInp').value = '';
      document.getElementById('pmGroupSel').value = 'custom';
      document.getElementById('pmFeeInp').value = '0';
    };

    // حفظ الإضافة أو التعديل
    document.getElementById('pmSaveBtn').onclick = function () {
      var name = document.getElementById('pmNameInp').value.trim();
      if (!name) { alert('يرجى إدخال اسم وسيلة الدفع'); return; }
      var editId = document.getElementById('pmEditId').value;
      var group = document.getElementById('pmGroupSel').value;
      var trCode = document.getElementById('pmTrCodeSel').value;
      var feePct = Number(document.getElementById('pmFeeInp').value || 0);

      if (editId) {
        var existing = d.paymentMethods.find(function (m) { return m.id === editId; });
        if (existing) {
          existing.name = name;
          existing.group = group;
          existing.treasuryCode = trCode;
          existing.feePct = feePct;
        }
      } else {
        d.paymentMethods.push({
          id: 'pm_' + Date.now().toString(36),
          name: name,
          group: group,
          icon: '💳',
          color: '#059669',
          treasuryCode: trCode,
          feePct: feePct,
          active: true,
          isDefault: false
        });
      }

      appRef.saveDB();
      appRef.toast('✅ تم حفظ إعدادات وسيلة الدفع بنجاح');
      appRef.navigate('payment_methods');
    };

    // تفعيل / إيقاف البطاقة
    container.querySelectorAll('.pm-toggle-chk').forEach(function (chk) {
      chk.onchange = function () {
        var pm = d.paymentMethods.find(function (m) { return m.id === chk.getAttribute('data-id'); });
        if (pm) {
          pm.active = chk.checked;
          appRef.saveDB();
          appRef.navigate('payment_methods');
        }
      };
    });

    // تعيين الافتراضي (النجمة)
    container.querySelectorAll('.pm-star-btn').forEach(function (btn) {
      btn.onclick = function () {
        var targetId = btn.getAttribute('data-id');
        d.paymentMethods.forEach(function (m) {
          m.isDefault = (m.id === targetId);
          if (m.isDefault) m.active = true;
        });
        appRef.saveDB();
        appRef.toast('⭐ تم تعيين وسيلة الدفع الافتراضية بنجاح');
        appRef.navigate('payment_methods');
      };
    });

    // فتح إعدادات البطاقة للتعديل
    container.querySelectorAll('.pm-edit-btn').forEach(function (btn) {
      btn.onclick = function () {
        var pm = d.paymentMethods.find(function (m) { return m.id === btn.getAttribute('data-id'); });
        if (!pm) return;
        var box = document.getElementById('pmFormBox');
        box.style.display = 'block';
        document.getElementById('pmEditId').value = pm.id;
        document.getElementById('pmFormHeader').textContent = '⚙️ تعديل إعدادات: ' + pm.name;
        document.getElementById('pmNameInp').value = pm.name;
        document.getElementById('pmGroupSel').value = pm.group || 'custom';
        document.getElementById('pmTrCodeSel').value = pm.treasuryCode || '1101';
        document.getElementById('pmFeeInp').value = pm.feePct || 0;
        box.scrollIntoView({ behavior: 'smooth' });
      };
    });
  }

  function bindPaymentGatewaysPro() {
    var app = window.Korvexa;
    if (!app) { setTimeout(bindPaymentGatewaysPro, 200); return; }
    app.modules.payment_methods = renderPaymentGatewaysScreen;
    if (app.db && localStorage.getItem('kv_last_route') === 'payment_methods') {
      app.navigate('payment_methods');
    }
  }

  bindPaymentGatewaysPro();
})();
