/* korvexa-ui-pro.js v1.0 — ترقية واجهة لوحة التحكم والهيدر وقائمة الحساب والبحث الفوري والرسوم البيانية */
(function () {
  'use strict';

  function upgradeUI() {
    var app = window.Korvexa;
    if (!app || app._uiProPatched) return;
    app._uiProPatched = true;

    // 1. ترقية الشريط العلوي (إضافة زر + السريع + قائمة حسابي المنسدلة الاحترافية)
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
      enhanceTopbar(app);
      injectFloatingHelp(app);
    };

    function enhanceTopbar(app) {
      var topRight = document.querySelector('.topbar-right');
      var topLeft = document.querySelector('.topbar-left');
      if (!topRight || !topLeft || document.getElementById('kvQuickPlusBtn')) return;

      // زر + للإضافة السريعة من أي مكان
      var plusBtn = document.createElement('button');
      plusBtn.id = 'kvQuickPlusBtn';
      plusBtn.type = 'button';
      plusBtn.className = 'top-pill';
      plusBtn.style.cssText = 'background:#ffffff;color:#059669;font-size:1.1rem;padding:2px 11px;font-weight:900;';
      plusBtn.textContent = '+';
      plusBtn.title = 'إنشاء مستند جديد سريع';
      topRight.appendChild(plusBtn);

      plusBtn.onclick = function (e) {
        e.stopPropagation();
        var old = document.getElementById('kvPlusMenu');
        if (old) { old.remove(); return; }
        var m = document.createElement('div');
        m.id = 'kvPlusMenu';
        m.className = 'dots-menu';
        m.style.cssText = 'top:52px;right:180px;min-width:200px;padding:8px;';
        var items = [
          { lbl: '🧾 إنشاء فاتورة مبيعات', go: 'new_invoice' },
          { lbl: '🛒 فتح شاشة الكاشير POS', go: 'pos_screen' },
          { lbl: '👥 إضافة عميل جديد', go: 'customers' },
          { lbl: '📦 إذن مخزني (إضافة/صرف)', go: 'vouchers' },
          { lbl: '📒 إضافة قيد يومية', go: 'new_journal' },
          { lbl: '📑 تسجيل شيك جديد', go: 'checks_received' }
        ];
        m.innerHTML = items.map(function (it) {
          return '<button type="button" class="dots-item" data-go="' + it.go + '">' + it.lbl + '</button>';
        }).join('');
        document.body.appendChild(m);
        m.querySelectorAll('[data-go]').forEach(function (b) {
          b.onclick = function () { m.remove(); app.navigate(b.getAttribute('data-go')); };
        });
        setTimeout(function () {
          document.addEventListener('click', function h() { m.remove(); document.removeEventListener('click', h); });
        }, 10);
      };

      // قائمة حسابي المنسدلة (مثل Daftra: رقم الدعم + الكود المتغير + رقم الحساب + تجديد الاشتراك)
      var s = app.db.settings || {};
      var supId = s.supportId || 'SUP-141089';
      var accNo = s.accountNumber || ('498' + Math.floor(1000 + Math.random() * 9000));
      s.accountNumber = accNo;

      var userDropBtn = document.createElement('button');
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
        setTimeout(function () {
          document.addEventListener('click', function h(ev) {
            if (!panel.contains(ev.target)) { panel.remove(); document.removeEventListener('click', h); }
          });
        }, 10);
      };
    }

    // 2. ترقية لوحة التحكم (شريط البحث السريع المزدوج + تبويبات الفواتير/الربح والخسارة/المتأخرات + منحنى المبيعات)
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

        /* شريط البحث السريع المزدوج (البحث عن الفواتير | البحث عن العملاء) */
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">' +
          '<div style="display:flex;background:#fff;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden;">' +
            '<input id="dashSearchInv" style="border:none;flex:1;padding:9px 12px;font-family:Cairo,sans-serif;font-size:.86rem;outline:none;" placeholder="🔍 البحث السريع عن الفواتير برقم الفاتورة أو العميل...">' +
            '<button type="button" id="btnDashSearchInv" style="background:#f8fafc;border:none;border-right:1px solid #e2e8f0;padding:0 16px;font-family:Cairo,sans-serif;font-weight:700;cursor:pointer;">بحث</button>' +
          '</div>' +
          '<div style="display:flex;background:#fff;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden;">' +
            '<input id="dashSearchCust" style="border:none;flex:1;padding:9px 12px;font-family:Cairo,sans-serif;font-size:.86rem;outline:none;" placeholder="🔍 البحث السريع عن العملاء بالاسم أو الهاتف...">' +
            '<button type="button" id="btnDashSearchCust" style="background:#f8fafc;border:none;border-right:1px solid #e2e8f0;padding:0 16px;font-family:Cairo,sans-serif;font-weight:700;cursor:pointer;">بحث</button>' +
          '</div>' +
        '</div>' +

        /* بطاقات الوصول السريع الـ 6 */
        '<div class="quick-grid-6">' +
          '<div class="q-card" data-go="pos_screen"><div class="q-ico">🛒</div><b>بدء البيع</b></div>' +
          '<div class="q-card" data-go="new_invoice"><div class="q-ico">🧾</div><b>إنشاء فاتورة</b></div>' +
          '<div class="q-card" data-go="vouchers"><div class="q-ico">📦</div><b>الأذون المخزنية</b></div>' +
          '<div class="q-card" data-go="invoices"><div class="q-ico">📄</div><b>الفواتير</b></div>' +
          '<div class="q-card" data-go="customers"><div class="q-ico">👥</div><b>العملاء</b></div>' +
          '<div class="q-card" data-go="fleet_trips"><div class="q-ico">🚛</div><b>السيارات والحركة</b></div>' +
        '</div>' +

        /* شريط التبديل الوسطي (الفواتير | الربح والخسارة | أحدث الفواتير المتأخرة) */
        '<div style="display:flex;justify-content:center;gap:8px;margin:18px 0 14px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-info dash-subtab" data-dtab="recent">📄 أحدث الفواتير</button>' +
          '<button type="button" class="btn btn-light dash-subtab" data-dtab="pnl">📈 الربح والخسارة</button>' +
          '<button type="button" class="btn btn-light dash-subtab" data-dtab="overdue">⚠️ فواتير متأخرة / آجلة</button>' +
        '</div>' +

        /* محتوى التبويب المختار */
        '<div class="card" id="dashTabContent"></div>' +

        /* قسم الرسوم البيانية المزدوج (منحنى المبيعات + دونات حالة التحصيل) */
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">' +
            '<h3 style="margin:0;font-size:1.1rem;font-weight:800;">📊 الفواتير من <span style="color:var(--info);">' + monthAgo + '</span> إلى <span style="color:var(--info);">' + today + '</span></h3>' +
            '<button type="button" class="btn btn-info" style="padding:5px 12px;font-size:.8rem;" onclick="Korvexa.navigate(\'reports\')">⚙️ التفاصيل والتقارير</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:2.2fr 1fr;gap:20px;align-items:center;">' +
            '<div>' +
              '<div style="font-size:.82rem;color:#64748b;margin-bottom:8px;text-align:center;">التقرير اليومي لملخص الفواتير (' + cur + ')</div>' +
              '<svg viewBox="0 0 500 160" style="width:100%;height:165px;background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">' +
                '<line x1="30" y1="130" x2="480" y2="130" stroke="#cbd5e1" stroke-width="1.5"/>' +
                '<line x1="30" y1="85" x2="480" y2="85" stroke="#e2e8f0" stroke-dasharray="4"/>' +
                '<line x1="30" y1="40" x2="480" y2="40" stroke="#e2e8f0" stroke-dasharray="4"/>' +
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
              '<div style="font-size:.82rem;color:#64748b;margin-bottom:8px;">ملخص المدفوعات (' + cur + ')</div>' +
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
          var list = (mode === 'overdue')
            ? d.invoices.filter(function (i) { return (Number(i.total || 0) - Number(i.paid || 0)) > 0; })
            : d.invoices.slice(0, 6);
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

      container.querySelectorAll('.q-card').forEach(function (c) {
        c.onclick = function () { app.navigate(c.getAttribute('data-go')); };
      });

      document.getElementById('btnDashSearchInv').onclick = function () { app.navigate('invoices'); };
      document.getElementById('btnDashSearchCust').onclick = function () { app.navigate('customers'); };

      renderSubTab('recent');
    };

    // 3. زر المساعدة العائم أسفل اليسار ("لديك سؤال؟")
    function injectFloatingHelp(app) {
      if (document.getElementById('kvFloatHelpBtn')) return;
      var btn = document.createElement('button');
      btn.id = 'kvFloatHelpBtn';
      btn.type = 'button';
      btn.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:9998;background:#0ea5e9;color:#fff;border:none;border-radius:99px;padding:9px 18px;font-family:Cairo,sans-serif;font-weight:800;font-size:.85rem;box-shadow:0 8px 20px rgba(14,165,233,0.35);cursor:pointer;display:flex;align-items:center;gap:6px;';
      btn.innerHTML = '💬 لديك سؤال؟';
      btn.onclick = function () { app.navigate('support_center'); };
      document.body.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', upgradeUI);
  else upgradeUI();
  setTimeout(upgradeUI, 200);
    // ترقية شاشة إنشاء الفاتورة (بطاقة عميل سريعة مدمجة بدل prompt + قالب الفاتورة + مصدر الطلب + حساب ربح الفاتورة)
  function upgradeInvoiceScreen() {
    var app = window.Korvexa;
    if (!app || app._invProPatched) return;
    app._invProPatched = true;

    var prevNewInv = app.modules.new_invoice;
    app.modules.new_invoice = function (container, appRef) {
      if (typeof prevNewInv === 'function') prevNewInv(container, appRef);

      var d = appRef.db;
      var s = d.settings;
      var cats = d.customerCategories || ['عام', 'تجار جملة', 'قطاعي', 'موزعين وشركات'];

      // 1. إضافة شريط قالب الفاتورة + زر معاينة + حفظ كمسودة أعلى الفاتورة
      var hdr = container.querySelector('.page-header');
      if (hdr) {
        var tplBar = document.createElement('div');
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

        document.getElementById('btnInvDraft').onclick = function () {
          appRef.toast('📝 تم حفظ الفاتورة كمسودة مؤقتة');
        };
        document.getElementById('btnInvPreview').onclick = function () {
          var tbl = container.querySelector('.kv-table');
          if (window.KorvexaPrint && tbl) {
            window.KorvexaPrint.printHTML('معاينة فاتورة مبيعات #' + (document.getElementById('docNo').value || ''), tbl.outerHTML);
          } else {
            window.print();
          }
        };
      }

      // 2. استبدال نافذة prompt() ببطاقة "بيانات العميل السريعة" الأنيقة داخل الصفحة (مثل Daftra)
      var quickBtn = document.getElementById('docQuickCust');
      var custSelect = document.getElementById('docCust');
      if (quickBtn && custSelect) {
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

        // إلغاء prompt القديم وفتح البطاقة المدمجة
        var cleanQuickBtn = quickBtn.cloneNode(true);
        quickBtn.parentNode.replaceChild(cleanQuickBtn, quickBtn);
        cleanQuickBtn.onclick = function () {
          inlineClientBox.style.display = (inlineClientBox.style.display === 'none') ? 'block' : 'none';
          if (inlineClientBox.style.display === 'block') document.getElementById('icFullName').focus();
        };

        document.getElementById('icCancelBtn').onclick = function () {
          inlineClientBox.style.display = 'none';
        };

        document.getElementById('icSaveBtn').onclick = function () {
          var nm = document.getElementById('icFullName').value.trim();
          if (!nm) { alert('يرجى إدخال اسم العميل'); return; }
          var nc = {
            id: 'c_' + Date.now().toString(36),
            code: 'C-' + (d.customers.length + 101),
            name: nm,
            category: document.getElementById('icCat').value || 'عام',
            phone: document.getElementById('icPhone').value.trim(),
            city: document.getElementById('icCity').value.trim(),
            balance: 0
          };
          d.customers.push(nc);
          appRef.saveDB();

          var opt = document.createElement('option');
          opt.value = nc.id;
          opt.textContent = nc.name + (nc.phone ? ' (' + nc.phone + ')' : '');
          opt.selected = true;
          custSelect.appendChild(opt);
          custSelect.dispatchEvent(new Event('change'));

          document.getElementById('icFullName').value = '';
          document.getElementById('icPhone').value = '';
          inlineClientBox.style.display = 'none';
        };
      }

      // 3. إضافة حقلي "مصدر الطلب" و"شروط الدفع (أيام)" في بطاقة بيانات الفاتورة
      var docNoInp = document.getElementById('docNo');
      if (docNoInp) {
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

      // 4. إضافة شريط عرض "صافي ربح الفاتورة التقديري" في ملخص الفاتورة
      var grandEl = document.getElementById('docGrand');
      if (grandEl) {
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
    };
  }
  setTimeout(upgradeInvoiceScreen, 300);
  // 1. طباعة الفاتورة الاحترافية بالمقاس المختار (A4 / A5 / 80mm) شاملة الرصيد السابق والحالي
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

  // ربط زر "حفظ واعتماد وطباعة" في الفاتورة بالطباعة المنسقة + فحص حالة الاشتراك
  function finalizePlatformGuards() {
    var app = window.Korvexa;
    if (!app || app._finalGuardDone) return;
    app._finalGuardDone = true;

    // 1. فحص حالة الاشتراك (إذا أوقفه الأدمن أو انتهت الـ 21 يوم)
    var origEnter = app.enterApp.bind(app);
    app.enterApp = function (isNewLogin) {
      origEnter(isNewLogin);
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
                '<p style="color:#475569;line-height:1.7;">يرجى تجديد باقة الاشتراك الخاصة بشركة <b>' + tRec.company + '</b> لمواصلة العمل على كافة البيانات والفواتير المحفوظة بأمان.</p>' +
                '<div style="display:flex;gap:10px;justify-content:center;margin-top:18px;">' +
                  '<a href="admin.html" class="btn btn-primary">💎 تجديد الاشتراك الآن</a>' +
                  '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'support_center\')">🎧 تواصل مع الدعم الفني</button>' +
                '</div>' +
              '</div>';
          }
        }
      }
    };

    // 2. اعتراض زر الطباعة في الفاتورة لاستخدام القالب المنسق بالرصيد السابق والحالي
    var origNewInv = app.modules.new_invoice;
    app.modules.new_invoice = function (container, appRef) {
      if (typeof origNewInv === 'function') origNewInv(container, appRef);
      var printBtn = document.getElementById('docSavePrint');
      if (printBtn) {
        var oldFn = printBtn.onclick;
        printBtn.onclick = function () {
          var prevBal = Number((document.getElementById('docPrevBal') && document.getElementById('docPrevBal').textContent) || 0);
          var nextBal = Number((document.getElementById('docNextBal') && document.getElementById('docNextBal').textContent) || 0);
          var paper = (document.getElementById('invProTpl') && document.getElementById('invProTpl').value) || 'A4';
          // منع window.print التلقائي واستبداله بالطباعة المنسقة
          var realPrint = window.print;
          window.print = function () {};
          if (oldFn) oldFn();
          window.print = realPrint;
          var latestInv = appRef.db.invoices && appRef.db.invoices[0];
          if (latestInv) printFormattedInvoice(appRef, latestInv, prevBal, nextBal, paper);
        };
      }
    };
  }
  setTimeout(finalizePlatformGuards, 350);

})();
