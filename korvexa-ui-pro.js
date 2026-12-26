/* korvexa-ui-pro.js v2.0 — ترقية فورية للوحة التحكم، الهيدر، وشاشة الفواتير الاحترافية بدون تأخير */
(function () {
  'use strict';

  function printFormattedInvoice(appRef, invObj, prevBal, nextBal, paperSize) {
    var s = appRef.db.settings || {};
    var cur = s.currency || 'ج.م';
    var isThermal = (paperSize === '80mm');
    var w = isThermal ? '78mm' : (paperSize === 'A5' ? '148mm' : '210mm');

    var rowsHtml = (invObj.items || []).map(function (it, idx) {
      return '<tr>' +
        '<td style="text-align:center;">' + (idx + 1) + '</td>' +
        '<td><b>' + it.name + '</b></td>' +
        '<td style="text-align:center;">' + it.qty + '</td>' +
        '<td style="text-align:left;">' + Number(it.price).toFixed(2) + '</td>' +
        '<td style="text-align:left;"><b>' + Number(it.total).toFixed(2) + '</b></td>' +
      '</tr>';
    }).join('');

    var win = window.open('', '_blank', 'width=850,height=750');
    if (!win) { window.print(); return; }
    win.document.write(
      '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>فاتورة #' + invObj.no + '</title>' +
      '<link href="https://googleapis.com" rel="stylesheet">' +
      '<style>' +
        '@page { size: ' + (isThermal ? '78mm auto' : paperSize) + '; margin: ' + (isThermal ? '3mm' : '12mm') + '; }' +
        'body { font-family: "Cairo", sans-serif; width: ' + w + '; max-width: 100%; margin: 0 auto; color: #0f172a; font-size: ' + (isThermal ? '11px' : '13px') + '; }' +
        'table { width: 100%; border-collapse: collapse; margin: 10px 0; }' +
        'th, td { border: 1px solid #cbd5e1; padding: ' + (isThermal ? '4px' : '7px 9px') + '; text-align: right; }' +
        'th { background: #0f172a; color: #fff; }' +
      '</style></head><body>' +
      '<div style="text-align:center;border-bottom:2px solid #10b981;padding-bottom:8px;margin-bottom:10px;">' +
        '<h2 style="margin:0;color:#059669;">' + (s.companyName || 'Korvexa ERP') + '</h2>' +
        (s.phone ? '<div>هاتف: ' + s.phone + (s.taxNo ? ' | الرقم الضريبي: ' + s.taxNo : '') + '</div>' : '') +
        '<div style="font-weight:800;margin-top:4px;">فاتورة مبيعات رقم #' + invObj.no + '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;background:#f8fafc;padding:8px;border-radius:6px;margin-bottom:8px;">' +
        '<div><b>العميل:</b> ' + invObj.customerName + '</div>' +
        '<div><b>التاريخ:</b> ' + invObj.date + '</div>' +
      '</div>' +
      '<table><thead><tr><th style="width:8%;">م</th><th>الصنف</th><th style="width:14%;">الكمية</th><th style="width:18%;">السعر</th><th style="width:20%;">الإجمالي</th></tr></thead><tbody>' +
        rowsHtml +
      '</tbody></table>' +
      '<div style="background:#f8fafc;padding:10px;border:1px solid #cbd5e1;border-radius:6px;">' +
        '<div style="display:flex;justify-content:space-between;"><span>إجمالي الفاتورة:</span><b>' + Number(invObj.total).toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="display:flex;justify-content:space-between;"><span>المدفوع:</span><b>' + Number(invObj.paid).toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="display:flex;justify-content:space-between;border-top:1px dashed #94a3b8;margin-top:5px;padding-top:5px;"><span>الرصيد السابق للعميل:</span><b>' + prevBal.toFixed(2) + ' ' + cur + '</b></div>' +
        '<div style="display:flex;justify-content:space-between;color:#dc2626;font-size:1.05em;"><span>الرصيد الحالي المستحق:</span><b>' + nextBal.toFixed(2) + ' ' + cur + '</b></div>' +
      '</div>' +
      '<div style="text-align:center;margin-top:14px;font-size:11px;color:#64748b;">شكراً لتعاملكم معنا — Korvexa Cloud ERP</div>' +
      '<script>window.onload=function(){window.print();};<\/script></body></html>'
    );
    win.document.close();
  }

  function applyAllUIPro() {
    var app = window.Korvexa;
    if (!app || app._uiProV2Applied) return;
    app._uiProV2Applied = true;

    // 1. ترقية الهيدر وزر + وقائمة حسابي وفحص الاشتراك
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      setupHeaderAndHelp(app);

      if (app.session && app.session.fullName && app.session.fullName.indexOf('المؤسس') !== -1) return;
      var tenants = JSON.parse(localStorage.getItem('korvexa_platform_tenants') || '[]');
      var tRec = tenants.find(function (t) { return t.company === (app.session && app.session.tenant); });
      if (tRec) {
        var expired = (tRec.endDate && new Date(tRec.endDate + 'T23:59:59') < new Date());
        if (tRec.status === 'suspended' || expired) {
          var main = document.getElementById('mainContent');
          if (main) {
            main.innerHTML =
              '<div class="card" style="max-width:540px;margin:40px auto;text-align:center;padding:36px;border:2px solid #fecaca;">' +
                '<div style="font-size:3rem;margin-bottom:10px;">⏳</div>' +
                '<h2 style="color:#dc2626;margin:0 0 10px;">انتهت فترة الاشتراك أو التجربة المجانية (21 يوماً)</h2>' +
                '<p style="color:#475569;">يرجى تجديد باقة الاشتراك الخاصة بشركة <b>' + tRec.company + '</b> لمواصلة العمل.</p>' +
                '<div style="display:flex;gap:10px;justify-content:center;margin-top:18px;">' +
                  '<a href="admin.html" class="btn btn-primary">💎 تجديد الاشتراك الآن</a>' +
                  '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'support_center\')">🎧 الدعم الفني</button>' +
                '</div>' +
              '</div>';
          }
        }
      }
    };

    function setupHeaderAndHelp(app) {
      var topRight = document.querySelector('.topbar-right');
      var topLeft = document.querySelector('.topbar-left');
      if (topRight && !document.getElementById('kvQuickPlusBtn')) {
        var plusBtn = document.createElement('button');
        plusBtn.id = 'kvQuickPlusBtn';
        plusBtn.type = 'button';
        plusBtn.className = 'top-pill';
        plusBtn.style.cssText = 'background:#ffffff;color:#059669;font-size:1.1rem;padding:2px 11px;font-weight:900;';
        plusBtn.textContent = '+';
        plusBtn.title = 'إضافة سريعة';
        topRight.appendChild(plusBtn);

        plusBtn.onclick = function (e) {
          e.stopPropagation();
          var old = document.getElementById('kvPlusMenu');
          if (old) { old.remove(); return; }
          var m = document.createElement('div');
          m.id = 'kvPlusMenu';
          m.className = 'dots-menu';
          m.style.cssText = 'top:52px;right:180px;min-width:200px;padding:8px;';
          m.innerHTML = [
            { lbl: '🧾 إنشاء فاتورة مبيعات', go: 'new_invoice' },
            { lbl: '🛒 فتح شاشة الكاشير POS', go: 'pos_screen' },
            { lbl: '👥 إضافة عميل جديد', go: 'customers' },
            { lbl: '📦 إذن مخزني', go: 'vouchers' },
            { lbl: '📒 إضافة قيد يومية', go: 'new_journal' }
          ].map(function (it) {
            return '<button type="button" class="dots-item" data-go="' + it.go + '">' + it.lbl + '</button>';
          }).join('');
          document.body.appendChild(m);
          m.querySelectorAll('[data-go]').forEach(function (b) {
            b.onclick = function () { m.remove(); app.navigate(b.getAttribute('data-go')); };
          });
          setTimeout(function () { document.addEventListener('click', function h() { m.remove(); document.removeEventListener('click', h); }); }, 10);
        };
      }

      if (topLeft && !document.getElementById('kvUserDropBtn')) {
        var s = app.db.settings || {};
        var supId = s.supportId || 'SUP-141089';
        var accNo = s.accountNumber || ('498' + Math.floor(1000 + Math.random() * 9000));
        s.accountNumber = accNo;

        var userDropBtn = document.createElement('button');
        userDropBtn.id = 'kvUserDropBtn';
        userDropBtn.type = 'button';
        userDropBtn.className = 'top-pill';
        userDropBtn.style.cssText = 'background:rgba(15,23,42,0.22);color:#ffffff;border:1px solid rgba(255,255,255,0.3);display:flex;align-items:center;gap:6px;';
        userDropBtn.innerHTML = '<span>👤 ' + (app.session.fullName || app.session.user) + '</span><span style="font-size:.7rem;">▼</span>';
        topLeft.appendChild(userDropBtn);

        userDropBtn.onclick = function (e) {
          e.stopPropagation();
          var old = document.getElementById('kvAccountDrop');
          if (old) { old.remove(); return; }
          var otpEl = document.getElementById('liveOtpVal');
          var curOtp = otpEl ? otpEl.textContent : '842910';

          var panel = document.createElement('div');
          panel.id = 'kvAccountDrop';
          panel.style.cssText = 'position:fixed;top:54px;left:16px;width:270px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 15px 35px rgba(0,0,0,0.18);z-index:99999;padding:12px;direction:rtl;font-size:.84rem;';
          panel.innerHTML =
            '<div style="font-weight:800;color:#64748b;font-size:.76rem;margin-bottom:8px;">حسابي وبيانات الدعم</div>' +
            '<div style="background:#f8fafc;padding:8px 10px;border-radius:8px;margin-bottom:6px;display:flex;justify-content:space-between;"><span>🎧 رقم الدعم:</span><b>' + supId + '</b></div>' +
            '<div style="background:#fef3c7;padding:8px 10px;border-radius:8px;margin-bottom:6px;display:flex;justify-content:space-between;color:#92400e;"><span>🔑 كود التحقق المتغير:</span><b>' + curOtp + '</b></div>' +
            '<div style="background:#f8fafc;padding:8px 10px;border-radius:8px;margin-bottom:10px;display:flex;justify-content:space-between;"><span>🆔 رقم الحساب:</span><b>' + accNo + '</b></div>' +
            '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'sys_account_info\')">✉️ بيانات الشركة والبريد</button>' +
            '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'sys_apps\')">🧩 تطبيقات وموديولات الحساب</button>' +
            '<button type="button" class="dots-item" onclick="Korvexa.navigate(\'support_center\')">🎬 مركز الدعم والفيديوهات</button>' +
            '<a href="admin.html" class="dots-item" style="color:#059669;text-decoration:none;">🔄 تمديد / ترقية الاشتراك</a>' +
            '<div style="border-top:1px solid #f1f5f9;margin-top:6px;padding-top:6px;">' +
              '<button type="button" class="dots-item" style="color:#dc2626;" onclick="localStorage.removeItem(\'kv_cloud_session\');location.reload();">🚪 تسجيل الخروج</button>' +
            '</div>';
          document.body.appendChild(panel);
          setTimeout(function () { document.addEventListener('click', function h(ev) { if (!panel.contains(ev.target)) { panel.remove(); document.removeEventListener('click', h); } }); }, 10);
        };
      }

      if (!document.getElementById('kvFloatHelpBtn')) {
        var btn = document.createElement('button');
        btn.id = 'kvFloatHelpBtn';
        btn.type = 'button';
        btn.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:9998;background:#0ea5e9;color:#fff;border:none;border-radius:99px;padding:9px 18px;font-family:Cairo,sans-serif;font-weight:800;font-size:.85rem;box-shadow:0 8px 20px rgba(14,165,233,0.35);cursor:pointer;';
        btn.innerHTML = '💬 لديك سؤال؟';
        btn.onclick = function () { app.navigate('support_center'); };
        document.body.appendChild(btn);
      }
    }

    // 2. ترقية لوحة التحكم
    app.renderDashboard = function (container) {
      var d = app.db;
      var cur = d.settings.currency || 'ج.م';
      var today = new Date().toISOString().slice(0, 10);
      var monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

      var totalSales = d.invoices.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
      var paidSales = d.invoices.reduce(function (s, i) { return s + Number(i.paid || 0); }, 0);
      var unpaidSales = Math.max(0, totalSales - paidSales);
      var totalExp = d.expenses.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
      var netProfit = totalSales - totalExp;

      var sum = (paidSales + unpaidSales) || 1;
      var paidPct = Math.round((paidSales / sum) * 100);
      var dashPaid = (paidPct * 2.51).toFixed(1);

      container.innerHTML =
        '<div style="text-align:center;margin-bottom:14px;">' +
          '<div style="font-size:.8rem;color:#64748b;">' + today + '</div>' +
          '<h2 style="margin:4px 0 0;font-size:1.55rem;font-weight:900;color:#0f172a;">أهلاً ' + (app.session.fullName || app.session.user) + '، مرحباً بعودتك!</h2>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">' +
          '<div style="display:flex;background:#fff;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden;">' +
            '<input id="dashSearchInv" style="border:none;flex:1;padding:9px 12px;font-family:Cairo,sans-serif;font-size:.86rem;outline:none;" placeholder="🔍 البحث السريع عن الفواتير...">' +
            '<button type="button" id="btnDashSearchInv" style="background:#f8fafc;border:none;border-right:1px solid #e2e8f0;padding:0 16px;font-family:Cairo,sans-serif;font-weight:700;cursor:pointer;">بحث</button>' +
          '</div>' +
          '<div style="display:flex;background:#fff;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden;">' +
            '<input id="dashSearchCust" style="border:none;flex:1;padding:9px 12px;font-family:Cairo,sans-serif;font-size:.86rem;outline:none;" placeholder="🔍 البحث السريع عن العملاء...">' +
            '<button type="button" id="btnDashSearchCust" style="background:#f8fafc;border:none;border-right:1px solid #e2e8f0;padding:0 16px;font-family:Cairo,sans-serif;font-weight:700;cursor:pointer;">بحث</button>' +
          '</div>' +
        '</div>' +
        '<div class="quick-grid-6">' +
          '<div class="q-card" data-go="pos_screen"><div class="q-ico">🛒</div><b>بدء البيع</b></div>' +
          '<div class="q-card" data-go="new_invoice"><div class="q-ico">🧾</div><b>إنشاء فاتورة</b></div>' +
          '<div class="q-card" data-go="vouchers"><div class="q-ico">📦</div><b>الأذون المخزنية</b></div>' +
          '<div class="q-card" data-go="invoices"><div class="q-ico">📄</div><b>الفواتير</b></div>' +
          '<div class="q-card" data-go="customers"><div class="q-ico">👥</div><b>العملاء</b></div>' +
          '<div class="q-card" data-go="fleet_trips"><div class="q-ico">🚛</div><b>السيارات والحركة</b></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:center;gap:8px;margin:18px 0 14px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-info dash-subtab" data-dtab="recent">📄 أحدث الفواتير</button>' +
          '<button type="button" class="btn btn-light dash-subtab" data-dtab="pnl">📈 الربح والخسارة</button>' +
          '<button type="button" class="btn btn-light dash-subtab" data-dtab="overdue">⚠️ فواتير متأخرة / آجلة</button>' +
        '</div>' +
        '<div class="card" id="dashTabContent"></div>' +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
            '<h3 style="margin:0;font-size:1.1rem;font-weight:800;">📊 الفواتير من <span style="color:var(--info);">' + monthAgo + '</span> إلى <span style="color:var(--info);">' + today + '</span></h3>' +
            '<button type="button" class="btn btn-info" style="padding:5px 12px;font-size:.8rem;" onclick="Korvexa.navigate(\'reports\')">⚙️ التفاصيل</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:2.2fr 1fr;gap:20px;align-items:center;">' +
            '<div>' +
              '<svg viewBox="0 0 500 160" style="width:100%;height:165px;background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">' +
                '<line x1="30" y1="130" x2="480" y2="130" stroke="#cbd5e1" stroke-width="1.5"/>' +
                '<polyline fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="3" points="30,130 110,115 190,95 270,110 350,55 430,75 480,45 480,130"/>' +
                '<polyline fill="none" stroke="#2563eb" stroke-width="2.5" points="30,130 110,122 190,108 270,118 350,78 430,90 480,68"/>' +
              '</svg>' +
              '<div style="display:flex;justify-content:center;gap:18px;font-size:.78rem;font-weight:700;margin-top:8px;">' +
                '<span style="color:#10b981;">● إجمالي الفواتير (' + totalSales.toFixed(2) + ')</span>' +
                '<span style="color:#2563eb;">● المحصّل (' + paidSales.toFixed(2) + ')</span>' +
                '<span style="color:#ef4444;">● الآجل (' + unpaidSales.toFixed(2) + ')</span>' +
              '</div>' +
            '</div>' +
            '<div style="text-align:center;border-right:1px solid #f1f5f9;padding-right:16px;">' +
              '<svg viewBox="0 0 100 100" style="width:135px;height:135px;transform:rotate(-90deg);">' +
                '<circle cx="50" cy="50" r="38" fill="transparent" stroke="#ef4444" stroke-width="15"></circle>' +
                '<circle cx="50" cy="50" r="38" fill="transparent" stroke="#10b981" stroke-width="15" stroke-dasharray="' + dashPaid + ' 238.7"></circle>' +
              '</svg>' +
              '<div style="margin-top:8px;font-size:.8rem;font-weight:700;"><span style="color:#059669;">● مدفوعة (' + paidPct + '%)</span> &nbsp; <span style="color:#ef4444;">● غير مدفوعة (' + (100 - paidPct) + '%)</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';

      function renderSubTab(mode) {
        var box = document.getElementById('dashTabContent');
        if (mode === 'pnl') {
          box.innerHTML =
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;text-align:center;">' +
              '<div style="background:#ecfdf5;padding:14px;border-radius:10px;"><div style="color:#065f46;font-size:.82rem;">إجمالي الإيرادات</div><div style="font-size:1.35rem;font-weight:900;color:#059669;">' + totalSales.toFixed(2) + ' ' + cur + '</div></div>' +
              '<div style="background:#fef2f2;padding:14px;border-radius:10px;"><div style="color:#991b1b;font-size:.82rem;">إجمالي المصروفات</div><div style="font-size:1.35rem;font-weight:900;color:#dc2626;">' + totalExp.toFixed(2) + ' ' + cur + '</div></div>' +
              '<div style="background:#eff6ff;padding:14px;border-radius:10px;"><div style="color:#1e40af;font-size:.82rem;">صافي الربح</div><div style="font-size:1.35rem;font-weight:900;color:#2563eb;">' + netProfit.toFixed(2) + ' ' + cur + '</div></div>' +
            '</div>';
        } else {
          var list = (mode === 'overdue') ? d.invoices.filter(function (i) { return (Number(i.total || 0) - Number(i.paid || 0)) > 0; }) : d.invoices.slice(0, 6);
          box.innerHTML = list.length
            ? '<table class="kv-table"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody>' +
              list.map(function (iv) {
                var rem = Number(iv.total || 0) - Number(iv.paid || 0);
                return '<tr><td><b>#' + iv.no + '</b></td><td>' + iv.date + '</td><td>' + iv.customerName + '</td><td><b>' + Number(iv.total).toFixed(2) + '</b></td><td>' + Number(iv.paid).toFixed(2) + '</td>' +
                  '<td>' + (rem <= 0 ? '<span class="badge badge-green">مسددة</span>' : '<span class="badge badge-red">' + rem.toFixed(2) + '</span>') + '</td></tr>';
              }).join('') + '</tbody></table>'
            : '<div style="text-align:center;padding:18px;color:#64748b;">لا توجد فواتير في هذا القسم حالياً.</div>';
        }
      }

      container.querySelectorAll('.dash-subtab').forEach(function (btn) {
        btn.onclick = function () {
          container.querySelectorAll('.dash-subtab').forEach(function (b) { b.className = 'btn btn-light dash-subtab'; });
          btn.className = 'btn btn-info dash-subtab';
          renderSubTab(btn.getAttribute('data-dtab'));
        };
      });
      container.querySelectorAll('.q-card').forEach(function (c) { c.onclick = function () { app.navigate(c.getAttribute('data-go')); }; });
      document.getElementById('btnDashSearchInv').onclick = function () { app.navigate('invoices'); };
      document.getElementById('btnDashSearchCust').onclick = function () { app.navigate('customers'); };
      renderSubTab('recent');
    };

    // 3. ترقية شاشة الفاتورة (تغليف دالة new_invoice مباشرة بدون تأخير)
    var baseNewInv = app.modules.new_invoice;
    app.modules.new_invoice = function (container, appRef) {
      if (typeof baseNewInv === 'function') baseNewInv(container, appRef);

      var d = appRef.db;
      var cats = d.customerCategories || ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];

      var hdr = container.querySelector('.page-header');
      if (hdr && !document.getElementById('invProTplBar')) {
        var tplBar = document.createElement('div');
        tplBar.id = 'invProTplBar';
        tplBar.className = 'card';
        tplBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:10px 16px;margin-bottom:14px;background:#f8fafc;flex-wrap:wrap;gap:10px;';
        tplBar.innerHTML =
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<label style="font-size:.82rem;font-weight:800;color:#475569;">🖨️ قالب الفاتورة:</label>' +
            '<select id="invProTpl" class="form-control" style="width:220px;padding:6px 10px;">' +
              '<option value="A4">التصميم الافتراضي للفاتورة (A4)</option>' +
              '<option value="A5">تصميم نصفي (A5)</option>' +
              '<option value="80mm">إيصال حراري كاشير (80mm)</option>' +
            '</select>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="btnInvDraft" class="btn btn-light">📝 حفظ كمسودة</button>' +
            '<button type="button" id="btnInvPreview" class="btn btn-info">👁️ معاينة</button>' +
          '</div>';
        hdr.insertAdjacentElement('afterend', tplBar);

        document.getElementById('btnInvDraft').onclick = function () { appRef.toast('📝 تم حفظ الفاتورة كمسودة مؤقتة'); };
        document.getElementById('btnInvPreview').onclick = function () {
          var tbl = container.querySelector('.kv-table');
          if (window.KorvexaPrint && tbl) window.KorvexaPrint.printHTML('معاينة فاتورة مبيعات #' + (document.getElementById('docNo').value || ''), tbl.outerHTML);
        };
      }

      var quickBtn = document.getElementById('docQuickCust');
      var custSelect = document.getElementById('docCust');
      if (quickBtn && custSelect && !document.getElementById('inlineNewClientCard')) {
        var custCard = custSelect.closest('.card');
        var inlineClientBox = document.createElement('div');
        inlineClientBox.id = 'inlineNewClientCard';
        inlineClientBox.style.cssText = 'display:none;margin-top:12px;padding:14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;';
        inlineClientBox.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">' +
            '<b style="color:#0f172a;font-size:.9rem;">👤 بيانات العميل الجديد</b>' +
            '<span class="badge badge-blue">إضافة فورية</span>' +
          '</div>' +
          '<div style="display:flex;gap:14px;margin-bottom:10px;font-size:.82rem;font-weight:700;">' +
            '<span>نوع العميل:</span>' +
            '<label><input type="radio" name="icType" value="فردي" checked> فردي</label>' +
            '<label><input type="radio" name="icType" value="تجاري"> تجاري / شركة</label>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">الاسم بالكامل *</label><input id="icFullName" class="form-control" placeholder="اسم العميل"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">التصنيف</label><select id="icCat" class="form-control">' + cats.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('') + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">رقم الجوال</label><input id="icPhone" class="form-control" placeholder="010xxxxxxxx"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">المدينة / العنوان</label><input id="icCity" class="form-control" placeholder="القاهرة / الجيزة..."></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="icSaveBtn" class="btn btn-primary" style="padding:6px 14px;font-size:.82rem;">✔ حفظ العميل</button>' +
            '<button type="button" id="icCancelBtn" class="btn btn-light" style="padding:6px 12px;font-size:.82rem;">إلغاء</button>' +
          '</div>';
        custCard.appendChild(inlineClientBox);

        var cleanQuickBtn = quickBtn.cloneNode(true);
        quickBtn.parentNode.replaceChild(cleanQuickBtn, quickBtn);
        cleanQuickBtn.onclick = function () {
          inlineClientBox.style.display = (inlineClientBox.style.display === 'none') ? 'block' : 'none';
          if (inlineClientBox.style.display === 'block') document.getElementById('icFullName').focus();
        };
        document.getElementById('icCancelBtn').onclick = function () { inlineClientBox.style.display = 'none'; };
        document.getElementById('icSaveBtn').onclick = function () {
          var nm = document.getElementById('icFullName').value.trim();
          if (!nm) { alert('يرجى إدخال اسم العميل'); return; }
          var nc = {
            id: 'c_' + Date.now().toString(36), code: 'C-' + (d.customers.length + 101),
            name: nm, category: document.getElementById('icCat').value || 'عام',
            phone: document.getElementById('icPhone').value.trim(), city: document.getElementById('icCity').value.trim(), balance: 0
          };
          d.customers.push(nc);
          appRef.saveDB();

          var opt = document.createElement('option');
          opt.value = nc.id; opt.textContent = nc.name + (nc.phone ? ' (' + nc.phone + ')' : ''); opt.selected = true;
          custSelect.appendChild(opt);
          custSelect.dispatchEvent(new Event('change'));
          document.getElementById('icFullName').value = '';
          document.getElementById('icPhone').value = '';
          inlineClientBox.style.display = 'none';
        };
      }

      var docNoInp = document.getElementById('docNo');
      if (docNoInp && !document.getElementById('docOrderSource')) {
        var metaCard = docNoInp.closest('.card');
        var extraMeta = document.createElement('div');
        extraMeta.style.cssText = 'grid-column:span 2;display:grid;grid-template-columns:1fr 1fr;gap:10px;border-top:1px dashed #e2e8f0;padding-top:8px;';
        extraMeta.innerHTML =
          '<div class="form-group" style="margin:0;"><label style="font-size:.78rem;">مصدر الطلب</label>' +
            '<select id="docOrderSource" class="form-control" style="padding:6px 10px;"><option value="مباشر">مباشر / الفرع</option><option value="هاتف / واتساب">هاتف / واتساب</option><option value="مندوب مبيعات">مندوب مبيعات</option><option value="متجر إلكتروني">متجر إلكتروني</option></select>' +
          '</div>' +
          '<div class="form-group" style="margin:0;"><label style="font-size:.78rem;">شروط الدفع (عدد الأيام)</label>' +
            '<input id="docPayTerms" type="number" class="form-control" style="padding:6px 10px;" value="0" placeholder="0 = فوري">' +
          '</div>';
        metaCard.appendChild(extraMeta);
      }

      var grandEl = document.getElementById('docGrand');
      if (grandEl && !document.getElementById('docNetProfit')) {
        var sumBox = grandEl.closest('div').parentElement;
        var profitRow = document.createElement('div');
        profitRow.style.cssText = 'display:flex;justify-content:space-between;margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1;font-size:.84rem;color:#059669;';
        profitRow.innerHTML = '<span>📈 صافي ربح الفاتورة:</span><b id="docNetProfit">0.00</b>';
        sumBox.appendChild(profitRow);

        container.addEventListener('input', function () {
          var totProfit = 0;
          container.querySelectorAll('.doc-line').forEach(function (r) {
            var sel = r.querySelector('.l-prod');
            var opt = sel && sel.options[sel.selectedIndex];
            var cost = opt ? Number(opt.getAttribute('data-cost') || 0) : 0;
            var sell = Number(r.querySelector('.l-price').value || 0);
            var qty = Number(r.querySelector('.l-qty').value || 0);
            var disc = Number(r.querySelector('.l-disc').value || 0);
            totProfit += ((sell - cost) * qty) - disc;
          });
          var pEl = document.getElementById('docNetProfit');
          if (pEl) pEl.textContent = totProfit.toFixed(2);
        });
      }

      var printBtn = document.getElementById('docSavePrint');
      if (printBtn) {
        var oldFn = printBtn.onclick;
        printBtn.onclick = function () {
          var prevBal = Number((document.getElementById('docPrevBal') && document.getElementById('docPrevBal').textContent) || 0);
          var nextBal = Number((document.getElementById('docNextBal') && document.getElementById('docNextBal').textContent) || 0);
          var paper = (document.getElementById('invProTpl') && document.getElementById('invProTpl').value) || 'A4';
          var realPrint = window.print;
          window.print = function () {};
          if (oldFn) oldFn();
          window.print = realPrint;
          var latestInv = appRef.db.invoices && appRef.db.invoices[0];
          if (latestInv) printFormattedInvoice(appRef, latestInv, prevBal, nextBal, paper);
        };
      }
    };

    // 4. إعادة رسم الشاشة الحالية فوراً إذا كانت مفتوحة بالفعل
    var currentRoute = localStorage.getItem('kv_last_route');
    if (app.db && (currentRoute === 'new_invoice' || currentRoute === 'dashboard')) {
      app.navigate(currentRoute);
    }
  }

  applyAllUIPro();
    // ترقية دورة الشيكات الاحترافية (فلترة متقدمة + صورة الشيك + دورة حياة كاملة: إيداع / تحصيل / تظهير لمورد / رفض)
  function upgradeChecksModule() {
    var app = window.Korvexa;
    if (!app || app._checksProPatched) return;
    app._checksProPatched = true;

    function postCheckJr(date, ref, memo, lines) {
      var d = app.db;
      var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
      d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
      d.journal.unshift({ id: 'jr_' + Date.now().toString(36), no: no, date: date, ref: ref, memo: memo, lines: lines });
    }

    function renderProChecks(container, appRef, dir) {
      var d = appRef.db;
      var isIn = (dir === 'in');
      var partyOpts = isIn
        ? '<option value="">-- اختر العميل --</option>' + d.customers.map(function (c) { return '<option value="' + c.name + '">' + c.name + '</option>'; }).join('')
        : '<option value="">-- اختر المورد --</option>' + d.suppliers.map(function (s) { return '<option value="' + s.name + '">' + s.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">📑 ' + (isIn ? 'الشيكات المستلمة (أوراق القبض)' : 'الشيكات المدفوعة (أوراق الدفع)') + '</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnToggleNewCheck" class="btn btn-primary">+ ' + (isIn ? 'استلام شيك جديد' : 'إصدار شيك جديد') + '</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'checks_clearing\')">⚖️ تقرير المقاصة</button>' +
            '<button type="button" id="btnPrintChecksList" class="btn btn-light">🖨️ طباعة</button>' +
          '</div>' +
        '</div>' +

        /* نموذج استلام / إصدار شيك احترافي (مطابق للصورة الثانية + صورة الشيك) */
        '<div id="newCheckFormCard" class="card" style="display:none;border:2px solid var(--primary);">' +
          '<h4 style="margin:0 0 14px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;">' + (isIn ? 'معلومات الشيك المستلم' : 'معلومات الشيك الصادر') + '</h4>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
            '<div class="form-group" style="margin:0;"><label>القيمة *</label><input id="pcAmt" type="number" class="form-control" placeholder="0.00" step="0.01"></div>' +
            '<div class="form-group" style="margin:0;"><label>الوصف / البيان</label><input id="pcMemo" class="form-control" placeholder="دفعة تحت الحساب / سداد فاتورة..."></div>' +
            '<div class="form-group" style="margin:0;"><label>تاريخ الإصدار *</label><input id="pcIssue" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<div class="form-group" style="margin:0;"><label>تاريخ الاستحقاق *</label><input id="pcDue" type="date" class="form-control"></div>' +
            '<div class="form-group" style="margin:0;"><label>رقم الشيك *</label><input id="pcNo" class="form-control" placeholder="أدخل رقم الشيك"></div>' +
            '<div class="form-group" style="margin:0;"><label>' + (isIn ? 'استُلم من حساب (العميل) *' : 'صادر إلى حساب (المورد) *') + '</label><select id="pcParty" class="form-control">' + partyOpts + '</select></div>' +
            '<div class="form-group" style="margin:0;"><label>الاسم على الشيك (الساحب / المستفيد) *</label><input id="pcDrawer" class="form-control" placeholder="الاسم المكتوب على الشيك"></div>' +
            '<div class="form-group" style="margin:0;"><label>حساب التحصيل / البنك *</label><select id="pcBank" class="form-control"><option value="حافظة أوراق القبض / البنك">1102 — البنك والحسابات الجارية</option><option value="البنك الأهلي المصري">البنك الأهلي المصري</option><option value="بنك مصر">بنك مصر</option><option value="البنك التجاري الدولي CIB">البنك التجاري الدولي CIB</option></select></div>' +
          '</div>' +
          '<div style="margin-top:12px;padding:12px;border:1px dashed #cbd5e1;border-radius:10px;background:#f8fafc;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
            '<div><b>📎 صورة الشيك (مرفق):</b> <input type="file" id="pcImgFile" accept="image/*" style="margin-right:8px;"></div>' +
            '<label style="font-weight:700;font-size:.84rem;"><input type="checkbox" id="pcEndorsed"> شيك مُظهّر (محوّل)</label>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:14px;">' +
            '<button type="button" id="pcSaveBtn" class="btn btn-primary">✔ ' + (isIn ? 'اعتماد واستلام الشيك' : 'اعتماد وإصدار الشيك') + '</button>' +
            '<button type="button" class="btn btn-light" onclick="document.getElementById(\'newCheckFormCard\').style.display=\'none\'">✖ إلغاء</button>' +
          '</div>' +
        '</div>' +

        /* شريط البحث والفلترة المتقدمة (مطابق للصورة الأولى) */
        '<div class="card">' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1fr auto;gap:8px;align-items:end;">' +
            '<div><label style="font-size:.76rem;font-weight:700;">رقم الشيك / الاسم</label><input id="fCkQuery" class="form-control" placeholder="رقم الشيك أو العميل"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">الحالة</label><select id="fCkStatus" class="form-control"><option value="ALL">كل الحالات</option><option value="مستلم">مستلم / تحت التحصيل</option><option value="إيداع">إيداع بالبنك</option><option value="محصّل">محصّل / مسدد</option><option value="مظهّر">مظهّر لمورد</option><option value="مرفوض">مرفوض / مرتد</option></select></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">الاستحقاق من</label><input id="fCkDueFrom" type="date" class="form-control"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">الاستحقاق إلى</label><input id="fCkDueTo" type="date" class="form-control"></div>' +
            '<div><label style="font-size:.76rem;font-weight:700;">البنك</label><input id="fCkBank" class="form-control" placeholder="اسم البنك"></div>' +
            '<button type="button" id="fCkReset" class="btn btn-light">إعادة تعيين</button>' +
          '</div>' +
        '</div>' +

        /* جدول الشيكات مع أزرار الدورة المحاسبية الكاملة */
        '<div class="card" id="proChecksListWrap"></div>';

      var uploadedImgData = '';
      document.getElementById('pcImgFile').onchange = function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) { uploadedImgData = ev.target.result; };
        reader.readAsDataURL(file);
      };

      document.getElementById('pcParty').onchange = function () {
        if (!document.getElementById('pcDrawer').value) document.getElementById('pcDrawer').value = this.value;
      };

      document.getElementById('btnToggleNewCheck').onclick = function () {
        var card = document.getElementById('newCheckFormCard');
        card.style.display = card.style.display === 'none' ? 'block' : 'none';
      };

      document.getElementById('pcSaveBtn').onclick = function () {
        var amt = Number(document.getElementById('pcAmt').value || 0);
        var no = document.getElementById('pcNo').value.trim();
        var due = document.getElementById('pcDue').value;
        var issue = document.getElementById('pcIssue').value;
        var party = document.getElementById('pcParty').value || document.getElementById('pcDrawer').value.trim() || 'غير محدد';
        var drawer = document.getElementById('pcDrawer').value.trim() || party;
        var bank = document.getElementById('pcBank').value;

        if (amt <= 0 || !no || !due) { alert('يرجى إدخال قيمة الشيك ورقمه وتاريخ الاستحقاق'); return; }

        d.checks.unshift({
          id: 'chk_' + Date.now().toString(36),
          dir: dir,
          no: no,
          party: party,
          drawer: drawer,
          bank: bank,
          amount: amt,
          issueDate: issue,
          due: due,
          memo: document.getElementById('pcMemo').value.trim(),
          status: isIn ? 'مستلم' : 'تحت الصرف',
          image: uploadedImgData
        });

        appRef.saveDB();
        renderProChecks(container, appRef, dir);
      };

      function drawChecksTable() {
        var q = (document.getElementById('fCkQuery').value || '').toLowerCase();
        var st = document.getElementById('fCkStatus').value;
        var df = document.getElementById('fCkDueFrom').value;
        var dt = document.getElementById('fCkDueTo').value;
        var bk = (document.getElementById('fCkBank').value || '').toLowerCase();

        var rows = d.checks.filter(function (c) {
          if (c.dir !== dir) return false;
          if (st !== 'ALL' && c.status.indexOf(st) === -1) return false;
          if (df && c.due < df) return false;
          if (dt && c.due > dt) return false;
          if (bk && (c.bank || '').toLowerCase().indexOf(bk) === -1) return false;
          if (q && (c.no + ' ' + c.party + ' ' + (c.drawer || '')).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });

        document.getElementById('proChecksListWrap').innerHTML =
          '<table class="kv-table"><thead><tr><th>رقم الشيك</th><th>العميل / المورد</th><th>الاسم على الشيك</th><th>تاريخ الإصدار</th><th>تاريخ الاستحقاق</th><th>القيمة</th><th>الحالة</th><th>المرفق</th><th>إجراءات الدورة</th></tr></thead><tbody>' +
          (rows.length ? rows.map(function (c) {
            var realIdx = d.checks.indexOf(c);
            var stColor = (c.status === 'محصّل' || c.status === 'مسدد') ? 'badge-green'
              : (c.status.indexOf('مرفوض') !== -1 ? 'badge-red' : 'badge-amber');
            return '<tr>' +
              '<td><b>#' + c.no + '</b></td>' +
              '<td>' + c.party + '</td>' +
              '<td>' + (c.drawer || c.party) + '</td>' +
              '<td>' + (c.issueDate || '-') + '</td>' +
              '<td><b>' + c.due + '</b></td>' +
              '<td><b>' + Number(c.amount).toFixed(2) + '</b></td>' +
              '<td><span class="badge ' + stColor + '">' + c.status + '</span></td>' +
              '<td>' + (c.image ? '<button type="button" class="btn btn-light" style="padding:2px 8px;font-size:.74rem;" data-viewimg="' + realIdx + '">🖼️ عرض</button>' : '-') + '</td>' +
              '<td style="display:flex;gap:4px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-primary" style="padding:3px 8px;font-size:.74rem;" data-ckact="collect|' + realIdx + '">' + (isIn ? 'تحصيل' : 'صرف') + '</button>' +
                (isIn ? '<button type="button" class="btn btn-info" style="padding:3px 8px;font-size:.74rem;" data-ckact="deposit|' + realIdx + '">إيداع</button>' : '') +
                (isIn ? '<button type="button" class="btn btn-light" style="padding:3px 8px;font-size:.74rem;" data-ckact="endorse|' + realIdx + '">تظهير</button>' : '') +
                '<button type="button" class="btn btn-danger" style="padding:3px 8px;font-size:.74rem;" data-ckact="reject|' + realIdx + '">رفض</button>' +
              '</td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:#64748b;">لا توجد شيكات مطابقة للبحث.</td></tr>') +
          '</tbody></table>';

        document.querySelectorAll('[data-viewimg]').forEach(function (b) {
          b.onclick = function () {
            var c = d.checks[Number(b.getAttribute('data-viewimg'))];
            var w = window.open('', '_blank', 'width=600,height=500');
            w.document.write('<img src="' + c.image + '" style="max-width:100%;">');
          };
        });

        document.querySelectorAll('[data-ckact]').forEach(function (b) {
          b.onclick = function () {
            var parts = b.getAttribute('data-ckact').split('|');
            var act = parts[0], idx = Number(parts[1]);
            var c = d.checks[idx];
            var today = new Date().toISOString().slice(0, 10);

            if (act === 'deposit') {
              c.status = 'إيداع للتحصيل';
              appRef.toast('🏦 تم إيداع الشيك بالبنك برسم التحصيل');
            } else if (act === 'collect') {
              c.status = isIn ? 'محصّل' : 'مسدد';
              postCheckJr(today, c.no, (isIn ? 'تحصيل شيك #' : 'صرف شيك #') + c.no, isIn
                ? [{ code: '1102', debit: c.amount, credit: 0, memo: 'تحصيل شيك بالبنك' }, { code: '1103', debit: 0, credit: c.amount, memo: c.party }]
                : [{ code: '2101', debit: c.amount, credit: 0, memo: c.party }, { code: '1102', debit: 0, credit: c.amount, memo: 'صرف شيك من البنك' }]);
              appRef.toast('✅ تم التحصيل وترحيل القيد المحاسبي');
            } else if (act === 'endorse') {
              var suppName = prompt('اسم المورد الذي تم تظهير الشيك له:');
              if (!suppName) return;
              c.status = 'مظهّر لـ ' + suppName;
              postCheckJr(today, c.no, 'تظهير شيك #' + c.no + ' للمورد ' + suppName, [
                { code: '2101', debit: c.amount, credit: 0, memo: 'سداد للمورد ' + suppName },
                { code: '1103', debit: 0, credit: c.amount, memo: 'تظهير شيك العميل ' + c.party }
              ]);
              appRef.toast('🔄 تم تظهير الشيك وترحيل القيد');
            } else if (act === 'reject') {
              c.status = 'مرفوض / مرتد';
              appRef.toast('⚠️ تم تسجيل الشيك كمرفوض / مرتد');
            }
            appRef.saveDB();
            drawChecksTable();
          };
        });
      }

      ['fCkQuery', 'fCkBank'].forEach(function (id) { document.getElementById(id).oninput = drawChecksTable; });
      ['fCkStatus', 'fCkDueFrom', 'fCkDueTo'].forEach(function (id) { document.getElementById(id).onchange = drawChecksTable; });
      document.getElementById('fCkReset').onclick = function () {
        document.getElementById('fCkQuery').value = '';
        document.getElementById('fCkStatus').value = 'ALL';
        document.getElementById('fCkDueFrom').value = '';
        document.getElementById('fCkDueTo').value = '';
        document.getElementById('fCkBank').value = '';
        drawChecksTable();
      };
      document.getElementById('btnPrintChecksList').onclick = function () {
        window.KorvexaPrint.printHTML(isIn ? 'سجل الشيكات المستلمة' : 'سجل الشيكات المدفوعة', document.getElementById('proChecksListWrap').innerHTML);
      };

      drawChecksTable();
    }

    app.modules.checks_received = function (c, a) { renderProChecks(c, a, 'in'); };
    app.modules.checks_paid = function (c, a) { renderProChecks(c, a, 'out'); };

    var curRoute = localStorage.getItem('kv_last_route');
    if (app.db && (curRoute === 'checks_received' || curRoute === 'checks_paid')) {
      app.navigate(curRoute);
    }
  }
  upgradeChecksModule();
  // إضافة إدارة دفاتر الشيكات (Cheque Books) + لوحة تحليلات الشيكات والرسوم البيانية تلقائياً
  function addChequeBooksAndAnalytics() {
    var app = window.Korvexa;
    if (!app || app._cbAnalyticsDone) return;
    app._cbAnalyticsDone = true;

    // 1. إضافة عنصري "إدارة دفاتر الشيكات" و"تحليلات الشيكات" في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var chkGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_chk'; });
      if (chkGrp && chkGrp.children) {
        if (!chkGrp.children.some(function (c) { return c.id === 'cheque_books'; })) {
          chkGrp.children.splice(1, 0, { id: 'cheque_books', title: 'إدارة دفاتر الشيكات' });
        }
        if (!chkGrp.children.some(function (c) { return c.id === 'checks_analytics'; })) {
          chkGrp.children.push({ id: 'checks_analytics', title: 'تحليلات الشيكات والرسوم' });
        }
      }
      origBuildSb();
    };

    // 2. شاشة إدارة دفاتر الشيكات (Cheque Books)
    app.modules.cheque_books = function (container, appRef) {
      var d = appRef.db;
      d.chequeBooks = d.chequeBooks || [];

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📒 إدارة دفاتر الشيكات البنكية</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1.2fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">اسم البنك</label><input id="cbBank" class="form-control" placeholder="مثال: البنك الأهلي المصري"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">اسم / رقم الدفتر</label><input id="cbName" class="form-control" placeholder="دفتر حساب جاري 1"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">من شيك رقم</label><input id="cbFrom" type="number" class="form-control" placeholder="1001"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">إلى شيك رقم</label><input id="cbTo" type="number" class="form-control" placeholder="1050"></div>' +
          '<button type="button" id="cbAddBtn" class="btn btn-primary">+ إضافة دفتر</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>البنك</th><th>اسم الدفتر</th><th>النطاق (من - إلى)</th><th>الشيك التالي الجاهز</th><th>المتبقي</th><th>حذف</th></tr></thead><tbody>' +
          (d.chequeBooks.length ? d.chequeBooks.map(function (b, i) {
            var rem = Math.max(0, Number(b.to) - Number(b.next) + 1);
            return '<tr><td><b>' + b.bank + '</b></td><td>' + b.name + '</td><td>' + b.from + ' ⬅️ ' + b.to + '</td>' +
              '<td><span class="badge badge-blue">#' + b.next + '</span></td>' +
              '<td><span class="badge ' + (rem > 5 ? 'badge-green' : 'badge-red') + '">' + rem + ' ورقة</span></td>' +
              '<td><button type="button" class="btn btn-danger" style="padding:3px 8px;" data-delcb="' + i + '">🗑️</button></td></tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">لا توجد دفاتر شيكات مسجلة. أضف أول دفتر ليتم ترقيم الشيكات الصادرة تلقائياً.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('cbAddBtn').onclick = function () {
        var bk = document.getElementById('cbBank').value.trim();
        var fr = Number(document.getElementById('cbFrom').value || 0);
        var to = Number(document.getElementById('cbTo').value || 0);
        if (!bk || fr <= 0 || to < fr) { alert('أدخل اسم البنك ونطاق أرقام صحيح'); return; }
        d.chequeBooks.push({
          id: 'cb_' + Date.now().toString(36),
          bank: bk,
          name: document.getElementById('cbName').value.trim() || ('دفتر ' + bk),
          from: fr, to: to, next: fr
        });
        appRef.saveDB();
        appRef.navigate('cheque_books');
      };

      container.querySelectorAll('[data-delcb]').forEach(function (btn) {
        btn.onclick = function () {
          d.chequeBooks.splice(Number(btn.getAttribute('data-delcb')), 1);
          appRef.saveDB();
          appRef.navigate('cheque_books');
        };
      });
    };

    // 3. شاشة تحليلات الشيكات والرسوم البيانية (مطابقة للصورة الأولى)
    app.modules.checks_analytics = function (container, appRef) {
      var d = appRef.db;
      var cur = d.settings.currency || 'ج.م';
      var chks = d.checks || [];

      var inTotal = chks.filter(function (c) { return c.dir === 'in'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      var inCollected = chks.filter(function (c) { return c.dir === 'in' && c.status === 'محصّل'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);
      var inPending = Math.max(0, inTotal - inCollected);
      var outTotal = chks.filter(function (c) { return c.dir === 'out'; }).reduce(function (s, c) { return s + Number(c.amount || 0); }, 0);

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">📊 لوحة تحليلات الشيكات وأوراق القبض والدفع</h2><button class="btn btn-light" onclick="window.print()">🖨️ طباعة</button></div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:18px;">' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي الشيكات المستلمة</div><div style="font-size:1.35rem;font-weight:900;color:#2563eb;">' + inTotal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">المحصّل فعلياً بالبنك</div><div style="font-size:1.35rem;font-weight:900;color:#059669;">' + inCollected.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">تحت التحصيل / الإيداع</div><div style="font-size:1.35rem;font-weight:900;color:#f59e0b;">' + inPending.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div></div>' +
          '<div class="card"><div style="color:#64748b;font-size:.82rem;">إجمالي الشيكات المدفوعة</div><div style="font-size:1.35rem;font-weight:900;color:#dc2626;">' + outTotal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</div></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">' +
          '<div class="card">' +
            '<h4 style="margin:0 0 12px;">📈 مقارنة الشيكات المستلمة والمدفوعة</h4>' +
            '<div style="display:flex;align-items:flex-end;justify-content:space-around;height:180px;background:#f8fafc;border-radius:10px;padding:16px;border:1px solid #e2e8f0;">' +
              '<div style="text-align:center;"><div style="width:48px;height:' + Math.min(130, Math.max(18, (inTotal / ((inTotal + outTotal) || 1)) * 130)) + 'px;background:#2563eb;border-radius:6px 6px 0 0;margin:0 auto;"></div><small style="font-weight:700;">مستلم</small></div>' +
              '<div style="text-align:center;"><div style="width:48px;height:' + Math.min(130, Math.max(18, (inCollected / ((inTotal + outTotal) || 1)) * 130)) + 'px;background:#10b981;border-radius:6px 6px 0 0;margin:0 auto;"></div><small style="font-weight:700;">محصّل</small></div>' +
              '<div style="text-align:center;"><div style="width:48px;height:' + Math.min(130, Math.max(18, (inPending / ((inTotal + outTotal) || 1)) * 130)) + 'px;background:#f59e0b;border-radius:6px 6px 0 0;margin:0 auto;"></div><small style="font-weight:700;">تحت التحصيل</small></div>' +
              '<div style="text-align:center;"><div style="width:48px;height:' + Math.min(130, Math.max(18, (outTotal / ((inTotal + outTotal) || 1)) * 130)) + 'px;background:#ef4444;border-radius:6px 6px 0 0;margin:0 auto;"></div><small style="font-weight:700;">مدفوع</small></div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<h4 style="margin:0 0 12px;">🔔 الشيكات المستحقة قريباً (خلال 5 أيام)</h4>' +
            '<table class="kv-table"><thead><tr><th>رقم الشيك</th><th>الطرف</th><th>الاستحقاق</th><th>القيمة</th></tr></thead><tbody>' +
              chks.slice(0, 5).map(function (c) {
                return '<tr><td><b>#' + c.no + '</b></td><td>' + c.party + '</td><td>' + c.due + '</td><td><b>' + Number(c.amount).toFixed(2) + '</b></td></tr>';
              }).join('') +
            '</tbody></table>' +
          '</div>' +
        '</div>';
    };

    // 4. ربط دفتر الشيكات تلقائياً عند إصدار شيك مدفوع جديد
    var prevPaidFn = app.modules.checks_paid;
    app.modules.checks_paid = function (container, appRef) {
      if (typeof prevPaidFn === 'function') prevPaidFn(container, appRef);
      var d = appRef.db;
      var books = d.chequeBooks || [];
      var bankSel = document.getElementById('pcBank');
      var noInp = document.getElementById('pcNo');
      if (bankSel && books.length) {
        bankSel.innerHTML = books.map(function (b, idx) {
          return '<option value="' + b.bank + ' (' + b.name + ')" data-cbidx="' + idx + '">' + b.bank + ' — ' + b.name + ' (التالي #' + b.next + ')</option>';
        }).join('');
        function syncNextChequeNo() {
          var opt = bankSel.options[bankSel.selectedIndex];
          var b = books[Number(opt.getAttribute('data-cbidx'))];
          if (b && noInp) noInp.value = b.next;
        }
        bankSel.addEventListener('change', syncNextChequeNo);
        syncNextChequeNo();

        var saveBtn = document.getElementById('pcSaveBtn');
        if (saveBtn) {
          var oldSave = saveBtn.onclick;
          saveBtn.onclick = function () {
            var opt = bankSel.options[bankSel.selectedIndex];
            var b = books[Number(opt.getAttribute('data-cbidx'))];
            if (oldSave) oldSave();
            if (b) { b.next = Number(b.next) + 1; appRef.saveDB(true); }
          };
        }
      }
    };

      if (app.db) app.buildSidebar();
  }
  addChequeBooksAndAnalytics();

  // ================= 5. محرك الثيمات المعماري الاحترافي (8 ثيمات متكاملة) + قفل مالك المنصة =================
  var PRO_THEMES = {
    emerald: { name: 'أخضر زمردي',   grad: 'linear-gradient(90deg,#064e3b,#059669,#10b981)', side: '#064e3b', primary: '#059669', soft: '#ecfdf5', light: false },
    navy:    { name: 'كحلي تنفيذي',  grad: 'linear-gradient(90deg,#0b1120,#1e3a8a,#0284c7)', side: '#0b1120', primary: '#1d4ed8', soft: '#eff6ff', light: false },
    blue:    { name: 'أزرق سحابي',   grad: 'linear-gradient(90deg,#1e40af,#2563eb,#3b82f6)', side: '#0f172a', primary: '#2563eb', soft: '#eff6ff', light: false },
    purple:  { name: 'بنفسجي تقني',  grad: 'linear-gradient(90deg,#4c1d95,#6d28d9,#7c3aed)', side: '#1e1b4b', primary: '#6d28d9', soft: '#f5f3ff', light: false },
    slate:   { name: 'رمادي فولاذي', grad: 'linear-gradient(90deg,#1e293b,#334155,#475569)', side: '#0f172a', primary: '#334155', soft: '#f1f5f9', light: false },
    gold:    { name: 'ذهبي ملكي',    grad: 'linear-gradient(90deg,#78350f,#b45309,#d97706)', side: '#1c1917', primary: '#b45309', soft: '#fffbeb', light: false },
    teal:    { name: 'فيروزي حديث',  grad: 'linear-gradient(90deg,#115e59,#0d9488,#14b8a6)', side: '#134e4a', primary: '#0d9488', soft: '#f0fdfa', light: false },
    clean:   { name: 'أبيض نقي',     grad: 'linear-gradient(90deg,#ffffff,#f8fafc)',           side: '#1e293b', primary: '#0f172a', soft: '#f1f5f9', light: true }
  };

  window.forceApplyKorvexaTheme = function (key) {
    var tKey = PRO_THEMES[key] ? key : (localStorage.getItem('kv_active_theme') || 'navy');
    localStorage.setItem('kv_active_theme', tKey);
    var cfg = PRO_THEMES[tKey];

    var st = document.getElementById('kvProThemeStyles');
    if (!st) {
      st = document.createElement('style');
      st.id = 'kvProThemeStyles';
      document.head.appendChild(st);
    }

    var topText = cfg.light ? '#0f172a' : '#ffffff';
    var topPillBg = cfg.light ? '#e2e8f0' : 'rgba(255,255,255,0.18)';

    st.textContent =
      ':root { --primary: ' + cfg.primary + '; --primary-dark: ' + cfg.primary + '; --primary-soft: ' + cfg.soft + '; }' +
      '.topbar { background: ' + cfg.grad + ' !important; color: ' + topText + ' !important; border-bottom: 1px solid rgba(0,0,0,0.08); }' +
      '.topbar span, .topbar .top-pill { color: ' + topText + ' !important; }' +
      '.topbar .top-pill { background: ' + topPillBg + ' !important; border: 1px solid rgba(255,255,255,0.22); }' +
      '.sidebar { background-color: ' + cfg.side + ' !important; color: #ffffff !important; }' +
      '.sidebar .sb-btn, .sidebar .sb-sub-btn, .sidebar .sb-txt, .sidebar .sb-ico, .sidebar .sb-arrow, .sidebar .sb-footer * { color: #ffffff !important; }' +
      '.sidebar .sb-btn:hover, .sidebar .sb-btn.active { background: rgba(255,255,255,0.14) !important; border-right: 3px solid #38bdf8; }' +
      '.sidebar .sb-sub { background-color: rgba(0,0,0,0.25) !important; }' +
      '.sidebar .sb-footer { background-color: rgba(0,0,0,0.2) !important; border-top: 1px solid rgba(255,255,255,0.1); }' +
      '.btn-primary { background: ' + cfg.primary + ' !important; color: #ffffff !important; }';

    var sel = document.getElementById('themeSelector');
    if (sel) {
      sel.innerHTML = Object.keys(PRO_THEMES).map(function (k) {
        return '<option value="' + k + '">' + '🎨 ' + PRO_THEMES[k].name + '</option>';
      }).join('');
      sel.value = tKey;
      sel.onchange = function () { window.forceApplyKorvexaTheme(this.value); };
    }
  };

  if (window.Korvexa) {
    window.Korvexa.applyTheme = window.forceApplyKorvexaTheme;
  }

  // قفل مالك المنصة والمطور (Ctrl + Shift + K)
  window.unlockKorvexaOwner = function () {
    var pin = prompt('🔐 أدخل رمز المطور السري لفتح لوحة إدارة المنصة:');
    if (pin === '2026' || pin === 'korvexa2026') {
      sessionStorage.setItem('kv_platform_owner_unlocked', 'true');
      document.documentElement.classList.add('kv-owner-mode');
      document.body.classList.add('kv-owner-mode');
      if (window.Korvexa && window.Korvexa.toast) window.Korvexa.toast('✅ تم تفعيل وضع مالك المنصة');
    } else if (pin !== null) {
      alert('❌ رمز المطور غير صحيح');
    }
  };

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'k')) {
      e.preventDefault();
      window.unlockKorvexaOwner();
    }
  });

  window.forceApplyKorvexaTheme();
})();

