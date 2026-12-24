/* korvexa-coa-tree-pro.js v1.0 — دليل الحسابات الشجري التفاعلي (Split-View Chart of Accounts) بأرصدة حية من دفتر القيود */
(function () {
  'use strict';

  var COA_ROOT_GROUPS = [
    { prefix: '1', code: '#1', name: 'الأصول', nature: 'مدين', icon: '📁', color: '#0284c7' },
    { prefix: '2', code: '#2', name: 'الخصوم والالتزامات', nature: 'دائن', icon: '📁', color: '#4f46e5' },
    { prefix: '3', code: '#3', name: 'رأس المال وحقوق الملكية', nature: 'دائن', icon: '📁', color: '#7c3aed' },
    { prefix: '4', code: '#4', name: 'الإيرادات والدخل', nature: 'دائن', icon: '📁', color: '#059669' },
    { prefix: '5', code: '#5', name: 'المصروفات والتكاليف', nature: 'مدين', icon: '📁', color: '#d97706' }
  ];

  function computeAllAccountBalances(d) {
    var map = {};
    (d.accounts || []).forEach(function (a) {
      map[a.code] = { debit: 0, credit: 0 };
    });

    (d.journal || []).forEach(function (j) {
      (j.lines || []).forEach(function (l) {
        if (!map[l.code]) map[l.code] = { debit: 0, credit: 0 };
        map[l.code].debit += Number(l.debit || 0);
        map[l.code].credit += Number(l.credit || 0);
      });
    });
    return map;
  }

  function getNetAccountBalance(code, deb, crd) {
    var first = String(code || '').charAt(0);
    // الأصول (1) والمصروفات (5) طبيعتها مدينة
    if (first === '1' || first === '5') {
      var val = deb - crd;
      return { amount: Math.abs(val), nature: val >= 0 ? 'مدين' : 'دائن', raw: val };
    }
    // الخصوم (2) وحقوق الملكية (3) والإيرادات (4) طبيعتها دائنة
    var valC = crd - deb;
    return { amount: Math.abs(valC), nature: valC >= 0 ? 'دائن' : 'مدين', raw: valC };
  }

  function initInteractiveCoaTree() {
    var app = window.Korvexa;
    if (!app || app._coaTreeProV1Done) return;
    app._coaTreeProV1Done = true;

    var selectedPrefix = 'ALL';
    var showZeroAccounts = true;

    app.modules.accounts = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var balMap = computeAllAccountBalances(d);

      // حساب إجمالي كل مجموعة رئيسية (1 إلى 5)
      var groupTotals = {};
      COA_ROOT_GROUPS.forEach(function (g) {
        var gDeb = 0, gCrd = 0;
        (d.accounts || []).forEach(function (a) {
          if (String(a.code || '').indexOf(g.prefix) === 0 && balMap[a.code]) {
            gDeb += balMap[a.code].debit;
            gCrd += balMap[a.code].credit;
          }
        });
        groupTotals[g.prefix] = getNetAccountBalance(g.prefix, gDeb, gCrd);
      });

      container.innerHTML =
        '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">' +
          '<div>' +
            '<h2 class="page-title" style="margin:0;">🌳 دليل الحسابات الشجري التفاعلي (Chart of Accounts)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">عرض هرمي للأصول والخصوم وحقوق الملكية والإيرادات والمصروفات بأرصدتها الحية من دفتر القيود</div>' +
          '</div>' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
            '<label style="display:inline-flex;align-items:center;gap:6px;font-size:.82rem;font-weight:700;color:#475569;cursor:pointer;">' +
              '<input type="checkbox" id="coaShowZeroChk" ' + (showZeroAccounts ? 'checked' : '') + '> إظهار الحسابات الصفرية' +
            '</label>' +
            '<button type="button" id="coaOpenAddModalBtn" class="btn btn-primary">+ أضف حساب</button>' +
          '</div>' +
        '</div>' +

        /* نموذج إضافة حساب جديد (مخفي حتى النقر على + أضف حساب) */
        '<div id="coaAddBox" class="card" style="display:none;border:2px solid var(--primary);background:#f8fafc;margin-bottom:16px;">' +
          '<h4 style="margin:0 0 10px;color:var(--primary-dark);">➕ إضافة حساب جديد في شجرة الحسابات</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 2fr 1.2fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">كود الحساب *</label><input id="coaNewCode" class="form-control" placeholder="مثال: 1105"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم الحساب *</label><input id="coaNewName" class="form-control" placeholder="مثال: عهدة المشتريات / بنك مصر"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">التصنيف الرئيسي *</label><select id="coaNewType" class="form-control"><option value="أصول">أصول (1)</option><option value="خصوم">خصوم (2)</option><option value="حقوق ملكية">حقوق ملكية (3)</option><option value="إيرادات">إيرادات (4)</option><option value="مصروفات">مصروفات (5)</option></select></div>' +
            '<button type="button" id="coaSaveAccBtn" class="btn btn-primary">💾 حفظ الحساب</button>' +
          '</div>' +
        '</div>' +

        /* الهيكل المقسّم الأنيق (Split View: الشجرة يمين + الأرصدة التفصيلية يسار) */
        '<div style="display:grid;grid-template-columns:320px 1fr;gap:18px;align-items:start;">' +

          /* العمود الأيمن: شجرة الحسابات والبحث */
          '<div class="card" style="margin:0;padding:14px;">' +
            '<input id="coaTreeSearchInp" class="form-control" placeholder="🔍 ابحث بالكود أو اسم الحساب..." style="margin-bottom:12px;">' +
            '<div id="coaTreeSidebarList"></div>' +
          '</div>' +

          /* العمود الأيسر: قائمة الحسابات وأرصدتها الحية */
          '<div id="coaMainBalancesPane"></div>' +

        '</div>';

      function renderCoaPanes() {
        var q = (document.getElementById('coaTreeSearchInp').value || '').trim().toLowerCase();

        // 1. بناء الشجرة الجانبية اليمنى
        var treeHtml =
          '<div class="coa-tree-node" data-pref="ALL" style="padding:9px 12px;border-radius:8px;cursor:pointer;font-weight:800;font-size:.88rem;margin-bottom:6px;background:' + (selectedPrefix === 'ALL' ? '#ecfdf5' : '#f8fafc') + ';color:' + (selectedPrefix === 'ALL' ? '#059669' : '#1e293b') + ';border:1px solid ' + (selectedPrefix === 'ALL' ? '#6ee7b7' : '#e2e8f0') + ';">' +
            '🏛️ جميع المجموعات الرئيسية (5)' +
          '</div>';

        COA_ROOT_GROUPS.forEach(function (g) {
          var isSel = (selectedPrefix === g.prefix);
          var subAccs = (d.accounts || []).filter(function (a) {
            return String(a.code || '').indexOf(g.prefix) === 0 &&
              (!q || a.name.toLowerCase().indexOf(q) !== -1 || String(a.code).indexOf(q) !== -1);
          });

          treeHtml +=
            '<div style="margin-bottom:6px;">' +
              '<div class="coa-tree-node" data-pref="' + g.prefix + '" style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:8px;cursor:pointer;font-weight:800;font-size:.86rem;background:' + (isSel ? '#eff6ff' : 'transparent') + ';color:' + (isSel ? '#0284c7' : '#0f172a') + ';">' +
                '<span>' + g.icon + ' ' + g.name + '</span>' +
                '<span style="font-size:.75rem;color:#64748b;">' + g.code + '</span>' +
              '</div>' +
              '<div style="padding-right:18px;border-right:1.5px solid #e2e8f0;margin-right:10px;">' +
                subAccs.map(function (sa) {
                  return '<div class="coa-sub-link" data-code="' + sa.code + '" style="padding:4px 8px;font-size:.79rem;color:#475569;cursor:pointer;border-radius:6px;display:flex;justify-content:space-between;">' +
                    '<span>📄 ' + sa.name + '</span>' +
                    '<code style="font-size:.72rem;color:#94a3b8;">#' + sa.code + '</code>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>';
        });

        document.getElementById('coaTreeSidebarList').innerHTML = treeHtml;

        // 2. بناء بطاقات الأرصدة الحية في العمود الأيسر
        var mainHtml = '';
        if (selectedPrefix === 'ALL' && !q) {
          // عرض المجموعات الرئيسية الخمس بإجمالياتها الكبيرة تماماً مثل الصورة
          mainHtml = COA_ROOT_GROUPS.map(function (g) {
            var info = groupTotals[g.prefix] || { amount: 0, nature: g.nature };
            return '<div class="card coa-root-card" data-pref="' + g.prefix + '" style="margin:0 0 12px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;transition:.18s;border-right:5px solid ' + g.color + ';">' +
              '<div style="display:flex;align-items:center;gap:14px;">' +
                '<div style="width:44px;height:44px;border-radius:10px;background:#f1f5f9;color:' + g.color + ';display:flex;align-items:center;justify-content:center;font-size:1.3rem;">📁</div>' +
                '<div>' +
                  '<div style="font-size:1.05rem;font-weight:900;color:#0f172a;">' + g.name + '</div>' +
                  '<div style="font-size:.78rem;color:#64748b;font-weight:700;">' + g.code + ' • اضغط لعرض الحسابات الفرعية</div>' +
                '</div>' +
              '</div>' +
              '<div style="text-align:left;">' +
                '<div style="font-size:1.25rem;font-weight:900;color:#0f172a;">' + info.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' <small style="font-size:.8rem;">' + cur + '</small></div>' +
                '<div style="font-size:.76rem;font-weight:800;color:' + (info.nature === 'مدين' ? '#059669' : '#4f46e5') + ';">' + info.nature + '</div>' +
              '</div>' +
            '</div>';
          }).join('');
        } else {
          // عرض الحسابات التفصيلية للمجموعة المختارة أو نتائج البحث
          var filteredAccs = (d.accounts || []).filter(function (a) {
            if (selectedPrefix !== 'ALL' && String(a.code || '').indexOf(selectedPrefix) !== 0) return false;
            if (q && a.name.toLowerCase().indexOf(q) === -1 && String(a.code).indexOf(q) === -1) return false;
            var rawMap = balMap[a.code] || { debit: 0, credit: 0 };
            var net = getNetAccountBalance(a.code, rawMap.debit, rawMap.credit);
            if (!showZeroAccounts && net.amount === 0) return false;
            return true;
          }).sort(function (a, b) {
            return String(a.code).localeCompare(String(b.code));
          });

          mainHtml = filteredAccs.length ? filteredAccs.map(function (a) {
            var rawMap = balMap[a.code] || { debit: 0, credit: 0 };
            var net = getNetAccountBalance(a.code, rawMap.debit, rawMap.credit);
            return '<div class="card" style="margin:0 0 10px;padding:15px 20px;display:flex;justify-content:space-between;align-items:center;">' +
              '<div style="display:flex;align-items:center;gap:12px;">' +
                '<div style="width:38px;height:38px;border-radius:9px;background:#ecfdf5;color:#059669;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:.85rem;">#' + a.code + '</div>' +
                '<div>' +
                  '<div style="font-size:.96rem;font-weight:800;color:#0f172a;">' + a.name + '</div>' +
                  '<div style="font-size:.76rem;color:#64748b;">التصنيف: ' + (a.type || 'حساب تحليلي') + ' | مدين: ' + rawMap.debit.toFixed(2) + ' | دائن: ' + rawMap.credit.toFixed(2) + '</div>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:14px;">' +
                '<div style="text-align:left;">' +
                  '<div style="font-size:1.12rem;font-weight:900;color:#0f172a;">' + net.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' <small>' + cur + '</small></div>' +
                  '<div style="font-size:.75rem;font-weight:800;color:' + (net.nature === 'مدين' ? '#059669' : '#4f46e5') + ';">' + net.nature + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-light" style="padding:5px 10px;font-size:.76rem;" onclick="Korvexa.navigate(\'general_ledger\')" title="فتح دفتر الأستاذ">📖 الأستاذ</button>' +
              '</div>' +
            '</div>';
          }).join('') : '<div class="card" style="text-align:center;padding:28px;color:#64748b;">لا توجد حسابات مطابقة للفلتر الحالي.</div>';
        }

        document.getElementById('coaMainBalancesPane').innerHTML = mainHtml;

        // تفعيل النقر على المجموعات في الشجرة وفي البطاقات
        container.querySelectorAll('.coa-tree-node, .coa-root-card').forEach(function (el) {
          el.onclick = function () {
            selectedPrefix = el.getAttribute('data-pref');
            renderCoaPanes();
          };
        });
        container.querySelectorAll('.coa-sub-link').forEach(function (el) {
          el.onmouseover = function () { el.style.background = '#f1f5f9'; };
          el.onmouseout = function () { el.style.background = 'transparent'; };
          el.onclick = function () {
            document.getElementById('coaTreeSearchInp').value = el.getAttribute('data-code');
            selectedPrefix = 'ALL';
            renderCoaPanes();
          };
        });
      }

      document.getElementById('coaTreeSearchInp').oninput = renderCoaPanes;
      document.getElementById('coaShowZeroChk').onchange = function () {
        showZeroAccounts = this.checked;
        renderCoaPanes();
      };
      document.getElementById('coaOpenAddModalBtn').onclick = function () {
        var b = document.getElementById('coaAddBox');
        b.style.display = (b.style.display === 'none') ? 'block' : 'none';
      };
      document.getElementById('coaSaveAccBtn').onclick = function () {
        var code = document.getElementById('coaNewCode').value.trim();
        var name = document.getElementById('coaNewName').value.trim();
        var type = document.getElementById('coaNewType').value;
        if (!code || !name) { alert('يرجى إدخال كود واسم الحساب'); return; }
        if ((d.accounts || []).some(function (a) { return a.code === code; })) {
          alert('كود الحساب موجود مسبقاً!');
          return;
        }
        d.accounts.push({ code: code, name: name, type: type });
        appRef.saveDB();
        appRef.toast('✅ تم إضافة الحساب (' + code + ' — ' + name + ') لشجرة الحسابات');
        appRef.navigate('accounts');
      };

      renderCoaPanes();
    };

    if (app.db && localStorage.getItem('kv_last_route') === 'accounts') {
      app.navigate('accounts');
    }
  }

  initInteractiveCoaTree();
})();
