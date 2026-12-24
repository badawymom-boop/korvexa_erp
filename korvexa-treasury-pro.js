/* korvexa-treasury-pro.js v3.0 — منظومة الخزائن والحسابات البنكية وطرق الدفع والتحويلات (إزالة التكرار في السايدبار + تصميم دفترة) */
(function () {
  'use strict';

  function postTreasuryJr(app, date, ref, memo, lines) {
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

  function ensureTreasuryData(d) {
    if (!Array.isArray(d.treasuries) || !d.treasuries.length) {
      d.treasuries = [
        { id: 'tr_cash_main', code: '1101', name: 'الخزينة الرئيسية', type: 'cash', currency: (d.settings && d.settings.currency) || 'ج.م', desc: 'خزينة النقدية الرئيسية بالفرع', active: true, isMain: true },
        { id: 'tr_bank_main', code: '1102', name: 'الحساب البنكي الجاري', type: 'bank', currency: (d.settings && d.settings.currency) || 'ج.م', desc: 'حساب البنك التجاري', active: true, isMain: false }
      ];
    }
    if (!Array.isArray(d.paymentMethods) || !d.paymentMethods.length) {
      d.paymentMethods = [
        { id: 'pm_cash', name: 'نقدي (كاش)', treasuryId: 'tr_cash_main', feePct: 0, active: true },
        { id: 'pm_instapay', name: 'إنستا باي (InstaPay)', treasuryId: 'tr_bank_main', feePct: 0, active: true },
        { id: 'pm_visa', name: 'بطاقة فيزا / ماستركارد (POS)', treasuryId: 'tr_bank_main', feePct: 1.5, active: true },
        { id: 'pm_wallet', name: 'محفظة إلكترونية (فودافون كاش)', treasuryId: 'tr_cash_main', feePct: 1, active: true }
      ];
    }
    if (!Array.isArray(d.treasuryTransfers)) d.treasuryTransfers = [];
  }

  function calcLiveTreasuryBalance(d, accCode) {
    var deb = 0, crd = 0;
    (d.journal || []).forEach(function (j) {
      (j.lines || []).forEach(function (l) {
        if (l.code === accCode) {
          deb += Number(l.debit || 0);
          crd += Number(l.credit || 0);
        }
      });
    });
    return deb - crd;
  }

  function initTreasuryPro() {
    var app = window.Korvexa;
    if (!app || app._treasuryProV3Done) return;
    app._treasuryProV3Done = true;

    // 1. تنظيف القائمة الجانبية وإزالة التكرار وتوحيد "خزائن وحسابات بنكية"
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      if (Array.isArray(app.navTree)) {
        var finGrp = app.navTree.find(function (n) { return n.id === 'grp_fin'; });
        if (finGrp && Array.isArray(finGrp.children)) {
          // حذف أي تكرار قديم لـ "خزائن وحسابات بنكية" أو "الخزائن" والإبقاء على النسخة الموحدة فقط
          finGrp.children = finGrp.children.filter(function (c) {
            return c.id !== 'treasuries_mgr' && c.id !== 'treasury' && c.id !== 'banks' && (c.title || '').indexOf('خزائن وحسابات') === -1;
          });
          finGrp.children.unshift({ id: 'treasuries_mgr', title: 'خزائن وحسابات بنكية' });

          if (!finGrp.children.some(function (c) { return c.id === 'payment_methods'; })) {
            finGrp.children.push({ id: 'payment_methods', title: 'طرق الدفع وبوابات التحصيل' });
          }
          if (!finGrp.children.some(function (c) { return c.id === 'treasury_transfers'; })) {
            finGrp.children.push({ id: 'treasury_transfers', title: 'التحويلات بين الخزائن والبنوك' });
          }
        }
      }
      origBuildSb();
    };

    // 2. شاشة خزائن وحسابات بنكية
    function renderTreasuriesScreen(container, appRef) {
      var d = appRef.db;
      ensureTreasuryData(d);
      var defCur = (d.settings && d.settings.currency) || 'ج.م';

      container.innerHTML =
        '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<div>' +
            '<h2 class="page-title" style="margin:0;">🏦 خزائن وحسابات بنكية</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">إدارة الخزائن النقدية والمحافظ الإلكترونية والحسابات البنكية بأرصدتها الحية من دفتر القيود</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnOpenAddCashBox" class="btn btn-primary">+ أضف خزينة</button>' +
            '<button type="button" id="btnOpenAddBankBox" class="btn btn-info">+ أضف حساب بنكي</button>' +
            '<button type="button" id="btnOpenTrAnalyticsDirect" class="btn btn-light" style="border:1.5px solid #0284c7;color:#0284c7;font-weight:800;">📊 تحليلات الخزائن</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasury_transfers\')">🔄 تحويل مالي</button>' +
          '</div>' +
        '</div>' +

        '<div id="trFormModalBox" class="card" style="display:none;border:2px solid var(--primary);background:#f8fafc;margin-bottom:16px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
            '<h4 id="trFormTitle" style="margin:0;color:var(--primary-dark);">➕ إضافة خزينة جديدة</h4>' +
            '<button type="button" class="btn btn-light" style="padding:2px 8px;" onclick="document.getElementById(\'trFormModalBox\').style.display=\'none\'">✖</button>' +
          '</div>' +
          '<input type="hidden" id="trEditId" value="">' +
          '<input type="hidden" id="trFormType" value="cash">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1.5fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم الخزينة / البنك *</label><input id="trNameInp" class="form-control" placeholder="مثال: خزينة الفرع / البنك الأهلي"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">كود الحساب بالشجرة *</label><input id="trCodeInp" class="form-control" placeholder="مثال: 11011"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">العملة</label><input id="trCurInp" class="form-control" value="' + defCur + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الوصف / رقم الحساب البنكي</label><input id="trDescInp" class="form-control" placeholder="رقم الحساب أو الملاحظات"></div>' +
            '<button type="button" id="trSaveBtn" class="btn btn-primary">💾 حفظ</button>' +
          '</div>' +
        '</div>' +

        '<div class="card" style="margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">الاسم أو الوصف</label><input id="trSearchInp" class="form-control" placeholder="🔍 ابحث باسم الخزينة أو البنك..."></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">النوع</label><select id="trFilterType" class="form-control"><option value="ALL">الكل (خزائن + بنوك)</option><option value="cash">خزينة نقدية / محفظة</option><option value="bank">حساب بنكي</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الحالة</label><select id="trFilterStatus" class="form-control"><option value="ALL">الكل</option><option value="ACTIVE">نشط</option><option value="INACTIVE">معطّل</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الترتيب</label><select id="trSortSel" class="form-control"><option value="default">الافتراضي (الرئيسي أولاً)</option><option value="bal_desc">الرصيد (الأعلى للأقل)</option><option value="bal_asc">الرصيد (الأقل للأعلى)</option></select></div>' +
            '<button type="button" id="trResetFilterBtn" class="btn btn-light">إعادة تعيين</button>' +
          '</div>' +
        '</div>' +

        '<div class="card" style="padding:0;overflow:visible;">' +
          '<table class="kv-table" style="margin:0;">' +
            '<thead><tr><th style="width:32%;">الاسم</th><th style="width:28%;">الوصف / رقم الحساب</th><th style="width:18%;">القيمة (الرصيد الحي)</th><th style="width:12%;">الحالة</th><th style="width:10%;">إجراءات</th></tr></thead>' +
            '<tbody id="trListBody"></tbody>' +
          '</table>' +
        '</div>' +

        '<div id="trMovesModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.85);z-index:99999;align-items:center;justify-content:center;padding:20px;">' +
          '<div style="background:#fff;max-width:780px;width:100%;border-radius:14px;overflow:hidden;">' +
            '<div style="background:#0f172a;color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;">' +
              '<h3 id="trMovesTitle" style="margin:0;font-size:1rem;">كشف حركة الخزينة</h3>' +
              '<button type="button" onclick="document.getElementById(\'trMovesModal\').style.display=\'none\'" style="background:none;border:none;color:#fff;font-size:1.2rem;cursor:pointer;">✖</button>' +
            '</div>' +
            '<div id="trMovesBody" style="padding:20px;max-height:80vh;overflow-y:auto;"></div>' +
          '</div>' +
        '</div>';

      document.getElementById('btnOpenTrAnalyticsDirect').onclick = function () {
        if (window.KorvexaEntityAnalytics && typeof window.KorvexaEntityAnalytics.openTreasuryDashboard === 'function') {
          window.KorvexaEntityAnalytics.openTreasuryDashboard();
        }
      };

      function openAddOrEditForm(type, editObj) {
        var box = document.getElementById('trFormModalBox');
        box.style.display = 'block';
        document.getElementById('trFormType').value = editObj ? editObj.type : type;
        document.getElementById('trEditId').value = editObj ? editObj.id : '';
        document.getElementById('trFormTitle').textContent = editObj
          ? ('✏️ تعديل: ' + editObj.name)
          : (type === 'bank' ? '🏛️ إضافة حساب بنكي جديد' : '💵 إضافة خزينة / محفظة جديدة');
        document.getElementById('trNameInp').value = editObj ? editObj.name : '';
        document.getElementById('trCodeInp').value = editObj ? editObj.code : ((type === 'bank' ? '1102' : '1101') + (d.treasuries.length + 1));
        document.getElementById('trCurInp').value = editObj ? (editObj.currency || defCur) : defCur;
        document.getElementById('trDescInp').value = editObj ? (editObj.desc || '') : '';
      }

      document.getElementById('btnOpenAddCashBox').onclick = function () { openAddOrEditForm('cash', null); };
      document.getElementById('btnOpenAddBankBox').onclick = function () { openAddOrEditForm('bank', null); };

      document.getElementById('trSaveBtn').onclick = function () {
        var name = document.getElementById('trNameInp').value.trim();
        var code = document.getElementById('trCodeInp').value.trim();
        var type = document.getElementById('trFormType').value;
        var curVal = document.getElementById('trCurInp').value.trim() || defCur;
        var descVal = document.getElementById('trDescInp').value.trim();
        var editId = document.getElementById('trEditId').value;

        if (!name || !code) { alert('يرجى إدخال الاسم وكود الحساب'); return; }

        if (editId) {
          var existing = d.treasuries.find(function (x) { return x.id === editId; });
          if (existing) {
            existing.name = name;
            existing.code = code;
            existing.currency = curVal;
            existing.desc = descVal;
          }
        } else {
          d.treasuries.push({
            id: 'tr_' + Date.now().toString(36),
            code: code,
            name: name,
            type: type,
            currency: curVal,
            desc: descVal,
            active: true,
            isMain: false
          });
        }

        if (!(d.accounts || []).some(function (a) { return a.code === code; })) {
          d.accounts.push({ code: code, name: name, type: 'أصول' });
        }

        appRef.saveDB();
        appRef.toast('✅ تم حفظ بيانات الخزينة / الحساب البنكي');
        appRef.navigate('treasuries_mgr');
      };

      function renderTreasuryRows() {
        var q = (document.getElementById('trSearchInp').value || '').trim().toLowerCase();
        var fType = document.getElementById('trFilterType').value;
        var fStatus = document.getElementById('trFilterStatus').value;
        var sortBy = document.getElementById('trSortSel').value;

        var list = d.treasuries.map(function (t) {
          return { raw: t, bal: calcLiveTreasuryBalance(d, t.code) };
        }).filter(function (item) {
          var t = item.raw;
          var isAct = (t.active !== false);
          if (fType !== 'ALL' && t.type !== fType) return false;
          if (fStatus === 'ACTIVE' && !isAct) return false;
          if (fStatus === 'INACTIVE' && isAct) return false;
          if (q && (t.name + ' ' + (t.desc || '') + ' ' + t.code).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });

        list.sort(function (a, b) {
          if (sortBy === 'bal_desc') return b.bal - a.bal;
          if (sortBy === 'bal_asc') return a.bal - b.bal;
          return (b.raw.isMain ? 1 : 0) - (a.raw.isMain ? 1 : 0);
        });

        var tbody = document.getElementById('trListBody');
        if (!list.length) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;color:#64748b;">لا توجد خزائن أو حسابات بنكية مطابقة للفلتر.</td></tr>';
          return;
        }

        tbody.innerHTML = list.map(function (item, idx) {
          var t = item.raw;
          var isAct = (t.active !== false);
          var isBank = (t.type === 'bank');
          var iconBg = isBank ? '#eff6ff' : '#ecfdf5';
          var iconClr = isBank ? '#0284c7' : '#059669';
          var iconSym = isBank ? '🏛️' : '💵';

          return '<tr>' +
            '<td>' +
              '<div style="display:flex;align-items:center;gap:12px;">' +
                '<div style="width:38px;height:38px;border-radius:9px;background:' + iconBg + ';color:' + iconClr + ';display:flex;align-items:center;justify-content:center;font-size:1.15rem;">' + iconSym + '</div>' +
                '<div>' +
                  '<div style="font-weight:800;color:#0f172a;font-size:.94rem;">' + t.name + (t.isMain ? ' <span class="badge badge-blue" style="font-size:.7rem;">رئيسي</span>' : '') + '</div>' +
                  '<div style="font-size:.75rem;color:#64748b;">' + (isBank ? 'حساب بنكي' : 'خزينة نقدية') + ' • كود: #' + t.code + '</div>' +
                '</div>' +
              '</div>' +
            '</td>' +
            '<td style="color:#475569;font-size:.84rem;">' + (t.desc || '-') + '</td>' +
            '<td><b style="font-size:1.02rem;color:' + (item.bal < 0 ? '#dc2626' : '#0f172a') + ';">' + item.bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (t.currency || defCur) + '</b></td>' +
            '<td><span class="badge ' + (isAct ? 'badge-green' : 'badge-red') + '">' + (isAct ? 'نشط' : 'معطّل') + '</span></td>' +
            '<td style="position:relative;">' +
              '<button type="button" class="btn btn-light tr-act-toggle" data-idx="' + idx + '" style="padding:4px 10px;font-weight:900;">•••</button>' +
              '<div class="tr-act-menu" id="trMenu_' + idx + '" style="display:none;position:absolute;left:10px;top:100%;min-width:175px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,0.18);z-index:999;overflow:hidden;">' +
                '<div class="tr-m-item" data-act="view" data-id="' + t.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">👁️ عرض كشف الحركة</div>' +
                '<div class="tr-m-item" data-act="edit" data-id="' + t.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">✏️ تعديل</div>' +
                '<div class="tr-m-item" data-act="toggle" data-id="' + t.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">' + (isAct ? '⏸️ تعطيل' : '▶️ تفعيل') + '</div>' +
                '<div class="tr-m-item" data-act="transfer" data-id="' + t.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">🔄 تحويل مالي</div>' +
                '<div class="tr-m-item" data-act="main" data-id="' + t.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;border-bottom:1px solid #f1f5f9;">🚩 اجعله الرئيسي</div>' +
                '<div class="tr-m-item" data-act="del" data-id="' + t.id + '" style="padding:8px 12px;font-size:.82rem;font-weight:700;cursor:pointer;color:#dc2626;">🗑️ حذف</div>' +
              '</div>' +
            '</td>' +
          '</tr>';
        }).join('');

        tbody.querySelectorAll('.tr-act-toggle').forEach(function (btn) {
          btn.onclick = function (e) {
            e.stopPropagation();
            var m = document.getElementById('trMenu_' + btn.getAttribute('data-idx'));
            var wasOpen = (m.style.display === 'block');
            tbody.querySelectorAll('.tr-act-menu').forEach(function (x) { x.style.display = 'none'; });
            m.style.display = wasOpen ? 'none' : 'block';
          };
        });

        tbody.querySelectorAll('.tr-m-item').forEach(function (it) {
          it.onmouseover = function () { it.style.background = '#f8fafc'; };
          it.onmouseout = function () { it.style.background = '#fff'; };
          it.onclick = function (e) {
            e.stopPropagation();
            var act = it.getAttribute('data-act');
            var id = it.getAttribute('data-id');
            var tObj = d.treasuries.find(function (x) { return x.id === id; });
            if (!tObj) return;

            if (act === 'view') {
              var moves = [];
              (d.journal || []).forEach(function (j) {
                (j.lines || []).forEach(function (l) {
                  if (l.code === tObj.code) {
                    moves.push({ date: j.date, no: j.no, memo: l.memo || j.memo, deb: Number(l.debit || 0), crd: Number(l.credit || 0) });
                  }
                });
              });
              document.getElementById('trMovesTitle').textContent = '📖 كشف حركة: ' + tObj.name + ' (#' + tObj.code + ')';
              document.getElementById('trMovesBody').innerHTML =
                '<table class="kv-table"><thead><tr><th>التاريخ</th><th>القيد</th><th>البيان</th><th>وارد (+)</th><th>منصرف (-)</th></tr></thead><tbody>' +
                (moves.length ? moves.map(function (m) {
                  return '<tr><td>' + m.date + '</td><td>#' + m.no + '</td><td>' + m.memo + '</td><td style="color:#059669;"><b>' + (m.deb > 0 ? m.deb.toFixed(2) : '-') + '</b></td><td style="color:#dc2626;"><b>' + (m.crd > 0 ? m.crd.toFixed(2) : '-') + '</b></td></tr>';
                }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;">لا توجد حركات مالية مسجلة على هذه الخزينة بعد.</td></tr>') +
                '</tbody></table>';
              document.getElementById('trMovesModal').style.display = 'flex';
            } else if (act === 'edit') {
              openAddOrEditForm(tObj.type, tObj);
            } else if (act === 'toggle') {
              tObj.active = (tObj.active === false);
              appRef.saveDB(); renderTreasuryRows();
            } else if (act === 'transfer') {
              appRef.navigate('treasury_transfers');
            } else if (act === 'main') {
              d.treasuries.forEach(function (x) { x.isMain = (x.id === id); });
              appRef.saveDB(); appRef.toast('🚩 تم تعيين "' + tObj.name + '" كخزينة رئيسية'); renderTreasuryRows();
            } else if (act === 'del') {
              var hasMoves = (d.journal || []).some(function (j) { return (j.lines || []).some(function (l) { return l.code === tObj.code; }); });
              if (hasMoves) { alert('⛔ لا يمكن حذف خزينة أو حساب بنكي له حركات مالية مسجلة! يمكنك تعطيله بدلاً من الحذف.'); return; }
              d.treasuries = d.treasuries.filter(function (x) { return x.id !== id; });
              appRef.saveDB(); renderTreasuryRows();
            }
          };
        });
      }

      document.addEventListener('click', function () {
        document.querySelectorAll('.tr-act-menu').forEach(function (x) { x.style.display = 'none'; });
      });

      document.getElementById('trSearchInp').oninput = renderTreasuryRows;
      document.getElementById('trFilterType').onchange = renderTreasuryRows;
      document.getElementById('trFilterStatus').onchange = renderTreasuryRows;
      document.getElementById('trSortSel').onchange = renderTreasuryRows;
      document.getElementById('trResetFilterBtn').onclick = function () {
        document.getElementById('trSearchInp').value = '';
        document.getElementById('trFilterType').value = 'ALL';
        document.getElementById('trFilterStatus').value = 'ALL';
        document.getElementById('trSortSel').value = 'default';
        renderTreasuryRows();
      };

      renderTreasuryRows();
    }

    // ربط كل من المسار الجديد والمسار القديم بنفس الشاشة المتطورة
    app.modules.treasuries_mgr = renderTreasuriesScreen;
    app.modules.treasury = renderTreasuriesScreen;

    // 3. شاشة التحويلات المالية بين الخزائن والبنوك
    app.modules.treasury_transfers = function (container, appRef) {
      var d = appRef.db;
      ensureTreasuryData(d);
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var trOpts = d.treasuries.map(function (t) { return '<option value="' + t.code + '">' + t.name + ' (' + t.code + ')</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🔄 التحويلات المالية بين الخزائن والبنوك</h2>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">➡️ عودة للخزائن والبنوك</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.2fr 1.2fr 1fr 1fr 1.5fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">من خزينة / بنك</label><select id="tfFrom" class="form-control">' + trOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">إلى خزينة / بنك</label><select id="tfTo" class="form-control">' + trOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">المبلغ المحوّل</label><input id="tfAmt" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">التاريخ</label><input id="tfDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">البيان</label><input id="tfNote" class="form-control" placeholder="إيداع بنكي / تغذية خزينة"></div>' +
          '<button type="button" id="tfSaveBtn" class="btn btn-primary">✔ تنفيذ التحويل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>من</th><th>إلى</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
          (d.treasuryTransfers.length ? d.treasuryTransfers.map(function (x) {
            return '<tr><td>' + x.date + '</td><td>' + x.fromName + '</td><td><b>' + x.toName + '</b></td><td style="color:#059669;"><b>' + Number(x.amount).toFixed(2) + ' ' + cur + '</b></td><td>' + (x.note || '-') + '</td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;color:#64748b;">لا توجد تحويلات مالية مسجلة.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('tfSaveBtn').onclick = function () {
        var fSel = document.getElementById('tfFrom');
        var tSel = document.getElementById('tfTo');
        var amt = Number(document.getElementById('tfAmt').value || 0);
        if (fSel.value === tSel.value) { alert('لا يمكن التحويل إلى نفس الحساب!'); return; }
        if (amt <= 0) { alert('يرجى إدخال مبلغ صحيح'); return; }

        var dt = document.getElementById('tfDate').value;
        var note = document.getElementById('tfNote').value.trim() || 'تحويل مالي بين الخزائن';
        var fName = fSel.options[fSel.selectedIndex].textContent;
        var tName = tSel.options[tSel.selectedIndex].textContent;

        d.treasuryTransfers.unshift({ date: dt, fromName: fName, toName: tName, amount: amt, note: note });
        postTreasuryJr(appRef, dt, 'TRF', note + ' (' + fName + ' -> ' + tName + ')', [
          { code: tSel.value, debit: amt, credit: 0, memo: 'استلام تحويل في ' + tName },
          { code: fSel.value, debit: 0, credit: amt, memo: 'تحويل صادر من ' + fName }
        ]);
        appRef.saveDB();
        appRef.toast('✅ تم تنفيذ التحويل المالي وترحيل القيد بنجاح');
        appRef.navigate('treasury_transfers');
      };
    };

    // 4. شاشة طرق الدفع وبوابات التحصيل
    app.modules.payment_methods = function (container, appRef) {
      var d = appRef.db;
      ensureTreasuryData(d);
      var trOpts = d.treasuries.map(function (t) { return '<option value="' + t.id + '">' + t.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">💳 طرق الدفع وبوابات التحصيل (كاش / إنستا باي / فيزا / محافظ)</h2>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">➡️ الخزائن والبنوك</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.5fr 1fr auto;gap:10px;align-items:end;background:#f8fafc;">' +
          '<div><label style="font-size:.75rem;font-weight:700;">اسم طريقة الدفع *</label><input id="pmNameInp" class="form-control" placeholder="مثال: فودافون كاش / فيزا"></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">الخزينة / البنك المستلم</label><select id="pmTrSel" class="form-control">' + trOpts + '</select></div>' +
          '<div><label style="font-size:.75rem;font-weight:700;">نسبة عمولة التحصيل %</label><input id="pmFeeInp" type="number" class="form-control" value="0" step="0.1"></div>' +
          '<button type="button" id="pmAddBtn" class="btn btn-primary">+ إضافة طريقة دفع</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>طريقة الدفع</th><th>الخزينة / البنك المرتبط</th><th>عمولة التحصيل %</th><th>الحالة</th></tr></thead><tbody>' +
          d.paymentMethods.map(function (pm) {
            var tr = d.treasuries.find(function (t) { return t.id === pm.treasuryId; });
            return '<tr><td><b>' + pm.name + '</b></td><td>' + (tr ? tr.name : '-') + '</td><td>' + Number(pm.feePct || 0) + '%</td><td><span class="badge badge-green">نشط</span></td></tr>';
          }).join('') +
        '</tbody></table></div>';

      document.getElementById('pmAddBtn').onclick = function () {
        var nm = document.getElementById('pmNameInp').value.trim();
        if (!nm) return;
        d.paymentMethods.push({
          id: 'pm_' + Date.now().toString(36),
          name: nm,
          treasuryId: document.getElementById('pmTrSel').value,
          feePct: Number(document.getElementById('pmFeeInp').value || 0),
          active: true
        });
        appRef.saveDB();
        appRef.navigate('payment_methods');
      };
    };

    if (app.db) {
      app.buildSidebar();
      var curR = localStorage.getItem('kv_last_route');
      if (curR === 'treasury' || curR === 'treasuries_mgr') {
        app.navigate('treasuries_mgr');
      }
    }
  }

  initTreasuryPro();
})();
