/* korvexa-treasury-360-view.js v1.0 — شاشة العرض الشامل 360° للخزينة والحساب البنكي (مطابقة لتصميم دفترة + تبويبات كاملة + إجراءات فورية) */
(function () {
  'use strict';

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

  window.KorvexaTreasury360 = {
    open: function (trIdOrCode) {
      var app = window.Korvexa;
      if (!app || !app.db) return;
      var d = app.db;
      var defCur = (d.settings && d.settings.currency) || 'ج.م';

      var tr = (d.treasuries || []).find(function (t) {
        return t.id === trIdOrCode || t.code === trIdOrCode || t.name === trIdOrCode;
      });
      if (!tr) return;

      var mainEl = document.getElementById('mainContent');
      var bal = calcLiveTreasuryBalance(d, tr.code);
      var isAct = (tr.active !== false);
      var isBank = (tr.type === 'bank');
      var cur = tr.currency || defCur;

      // استخراج كافة حركات الخزينة من القيود
      var moves = [];
      var runningBal = 0;
      (d.journal || []).slice().reverse().forEach(function (j) {
        (j.lines || []).forEach(function (l) {
          if (l.code === tr.code) {
            var deb = Number(l.debit || 0);
            var crd = Number(l.credit || 0);
            runningBal += (deb - crd);
            moves.push({
              date: j.date,
              no: j.no,
              ref: j.ref || '-',
              memo: l.memo || j.memo || 'حركة مالية',
              deb: deb,
              crd: crd,
              balance: runningBal
            });
          }
        });
      });
      moves.reverse();

      // التحويلات الخاصة بهذه الخزينة
      var transfers = (d.treasuryTransfers || []).filter(function (tf) {
        return (tf.fromName || '').indexOf(tr.code) !== -1 || (tf.toName || '').indexOf(tr.code) !== -1 ||
               (tf.fromName || '').indexOf(tr.name) !== -1 || (tf.toName || '').indexOf(tr.name) !== -1;
      });

      var totIn = moves.reduce(function (s, m) { return s + m.deb; }, 0);
      var totOut = moves.reduce(function (s, m) { return s + m.crd; }, 0);

      mainEl.innerHTML =
        /* 1. ترويسة الخزينة الشاملة (مطابقة لتصميم دفترة بالصورة) */
        '<div class="page-header" style="background:#fff;padding:16px 22px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
            '<div style="width:48px;height:48px;border-radius:12px;background:' + (isBank ? '#eff6ff' : '#ecfdf5') + ';color:' + (isBank ? '#0284c7' : '#059669') + ';display:flex;align-items:center;justify-content:center;font-size:1.5rem;">' + (isBank ? '🏛️' : '💵') + '</div>' +
            '<div>' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<h2 class="page-title" style="margin:0;">' + tr.name + '</h2>' +
                '<span class="badge ' + (isAct ? 'badge-green' : 'badge-red') + '">' + (isAct ? '● نشط' : '● معطّل') + '</span>' +
                (tr.isMain ? '<span class="badge badge-blue">🚩 الخزينة الرئيسية</span>' : '') +
              '</div>' +
              '<div style="font-size:.8rem;color:#64748b;margin-top:3px;">حساب الأستاذ: <code>' + tr.name + ' #' + tr.code + '</code></div>' +
            '</div>' +
          '</div>' +

          /* الرصيد الكبير على اليسار + زر العودة */
          '<div style="display:flex;align-items:center;gap:18px;">' +
            '<div style="text-align:left;background:#f8fafc;padding:8px 16px;border-radius:10px;border:1px solid #cbd5e1;">' +
              '<div style="font-size:1.45rem;font-weight:900;color:' + (bal < 0 ? '#dc2626' : '#0f172a') + ';">' + bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</div>' +
              '<div style="font-size:.75rem;font-weight:800;color:#64748b;">' + cur + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasuries_mgr\')">➡️ عودة للخزائن</button>' +
          '</div>' +
        '</div>' +

        /* 2. شريط الإجراءات السريعة (تعديل، تعطيل، التحويل، اجعله الرئيسي، إنشاء سند قبض، إنشاء سند صرف، حذف) */
        '<div class="card" style="padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#f8fafc;margin-bottom:14px;">' +
          '<button type="button" id="t360EditBtn" class="btn btn-light">✏️ تعديل</button>' +
          '<button type="button" id="t360ToggleBtn" class="btn btn-light">' + (isAct ? '⏸️ تعطيل' : '▶️ تفعيل') + '</button>' +
          '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'treasury_transfers\')">🔄 التحويل</button>' +
          '<button type="button" id="t360MainBtn" class="btn btn-light">🚩 اجعله الرئيسي</button>' +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'receipts\')">💰 إنشاء سند قبض</button>' +
          '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'expenses\')">💸 إنشاء سند صرف</button>' +
          '<button type="button" id="t360DelBtn" class="btn btn-light" style="color:#dc2626;">🗑️ حذف</button>' +
        '</div>' +

        /* نموذج التعديل السريع للخزينة */
        '<div id="t360EditBox" class="card" style="display:none;border:2px solid #0284c7;background:#f0f9ff;margin-bottom:14px;">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1.5fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">اسم الخزينة / البنك *</label><input id="t360NameInp" class="form-control" value="' + tr.name + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">العملة</label><input id="t360CurInp" class="form-control" value="' + cur + '"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">الوصف / رقم الحساب</label><input id="t360DescInp" class="form-control" value="' + (tr.desc || '') + '"></div>' +
            '<button type="button" id="t360SaveEditBtn" class="btn btn-primary">💾 حفظ التعديلات</button>' +
          '</div>' +
        '</div>' +

        /* 3. شريط التبويبات الخمسة (التفاصيل، معاملات النظام، التحويلات، سجل النشاطات، الأداء) */
        '<div style="display:flex;gap:8px;margin-bottom:16px;border-bottom:2px solid #e2e8f0;padding-bottom:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary t360-tab" data-tab="details">📋 التفاصيل</button>' +
          '<button type="button" class="btn btn-light t360-tab" data-tab="txs">🧾 معاملات النظام (' + moves.length + ')</button>' +
          '<button type="button" class="btn btn-light t360-tab" data-tab="transfers">🔄 التحويلات (' + transfers.length + ')</button>' +
          '<button type="button" class="btn btn-light t360-tab" data-tab="logs">🕵️ سجل النشاطات</button>' +
          '<button type="button" class="btn btn-light t360-tab" data-tab="perf">📊 الأداء</button>' +
        '</div>' +

        /* التبويب 1: التفاصيل ومعلومات الحساب */
        '<div id="t360Pane_details" class="t360-pane">' +
          '<div class="card" style="margin-bottom:16px;">' +
            '<h4 style="margin:0 0 14px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">معلومات الحساب</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">' +
              '<table class="kv-table"><tbody>' +
                '<tr><td style="color:#64748b;width:38%;">الاسم</td><td><b>' + tr.name + '</b></td></tr>' +
                '<tr><td style="color:#64748b;">الوصف / رقم الحساب</td><td>' + (tr.desc || 'غير محدد') + '</td></tr>' +
                '<tr><td style="color:#64748b;">النوع</td><td><span class="badge badge-blue">' + (isBank ? '🏛️ حساب بنكي' : '💵 خزينة') + '</span></td></tr>' +
                '<tr><td style="color:#64748b;">الرصيد بالسالب</td><td>مسموح</td></tr>' +
              '</tbody></table>' +
              '<table class="kv-table"><tbody>' +
                '<tr><td style="color:#64748b;width:45%;">المبلغ / الرصيد الحالي</td><td><b style="font-size:1.15rem;color:#059669;">' + bal.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + cur + '</b></td></tr>' +
                '<tr><td style="color:#64748b;">إجمالي الإيداعات والمقبوضات (+)</td><td style="color:#059669;"><b>' + totIn.toFixed(2) + ' ' + cur + '</b></td></tr>' +
                '<tr><td style="color:#64748b;">إجمالي المسحوبات والمدفوعات (-)</td><td style="color:#dc2626;"><b>' + totOut.toFixed(2) + ' ' + cur + '</b></td></tr>' +
                '<tr><td style="color:#64748b;">الحالة</td><td><span class="badge ' + (isAct ? 'badge-green' : 'badge-red') + '">' + (isAct ? 'نشط' : 'معطّل') + '</span></td></tr>' +
              '</tbody></table>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h4 style="margin:0 0 12px;border-bottom:1px solid #f1f5f9;padding-bottom:8px;">الصلاحيات</h4>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:.88rem;">' +
              '<div><span style="color:#64748b;">صلاحية الإيداع / التحصيل:</span> <b>الكل (مفعّل)</b></div>' +
              '<div><span style="color:#64748b;">صلاحية السحب / الصرف:</span> <b>المدير والمحاسب المعتمد</b></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* التبويب 2: معاملات النظام */
        '<div id="t360Pane_txs" class="t360-pane" style="display:none;">' +
          '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>رقم القيد</th><th>المرجع</th><th>البيان</th><th>إيداع (+)</th><th>سحب (-)</th><th>الرصيد التراكمي</th></tr></thead><tbody>' +
            (moves.length ? moves.map(function (m) {
              return '<tr><td>' + m.date + '</td><td><b>#' + m.no + '</b></td><td>' + m.ref + '</td><td>' + m.memo + '</td><td style="color:#059669;"><b>' + (m.deb > 0 ? m.deb.toFixed(2) : '-') + '</b></td><td style="color:#dc2626;"><b>' + (m.crd > 0 ? m.crd.toFixed(2) : '-') + '</b></td><td><b>' + m.balance.toFixed(2) + '</b></td></tr>';
            }).join('') : '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">لا توجد معاملات مسجلة على هذه الخزينة بعد.</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +

        /* التبويب 3: التحويلات */
        '<div id="t360Pane_transfers" class="t360-pane" style="display:none;">' +
          '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>من</th><th>إلى</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
            (transfers.length ? transfers.map(function (tf) {
              return '<tr><td>' + tf.date + '</td><td>' + tf.fromName + '</td><td><b>' + tf.toName + '</b></td><td style="color:#059669;"><b>' + Number(tf.amount).toFixed(2) + ' ' + cur + '</b></td><td>' + (tf.note || '-') + '</td></tr>';
            }).join('') : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">لا توجد تحويلات مرتبطة بهذه الخزينة.</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +

        /* التبويب 4: سجل النشاطات */
        '<div id="t360Pane_logs" class="t360-pane" style="display:none;">' +
          '<div class="card"><p style="color:#475569;margin:0;">سجل الرقابة والتدقيق نشط: عدد العمليات المسجلة على حساب <b>#' + tr.code + '</b> هو <b>' + moves.length + '</b> حركة محاسبية متوازنة.</p></div>' +
        '</div>' +

        /* التبويب 5: الأداء */
        '<div id="t360Pane_perf" class="t360-pane" style="display:none;">' +
          '<div class="card" style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;text-align:center;">' +
            '<div style="padding:14px;background:#ecfdf5;border-radius:10px;"><div style="font-size:.78rem;color:#065f46;">إجمالي التدفقات الداخلة</div><div style="font-size:1.3rem;font-weight:900;color:#059669;">+' + totIn.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div style="padding:14px;background:#fef2f2;border-radius:10px;"><div style="font-size:.78rem;color:#991b1b;">إجمالي التدفقات الخارجة</div><div style="font-size:1.3rem;font-weight:900;color:#dc2626;">-' + totOut.toFixed(2) + ' ' + cur + '</div></div>' +
            '<div style="padding:14px;background:#eff6ff;border-radius:10px;"><div style="font-size:.78rem;color:#1e40af;">صافي التغير في السيولة</div><div style="font-size:1.3rem;font-weight:900;color:#0284c7;">' + (totIn - totOut).toFixed(2) + ' ' + cur + '</div></div>' +
          '</div>' +
        '</div>';

      // تفعيل التبويبات
      mainEl.querySelectorAll('.t360-tab').forEach(function (tBtn) {
        tBtn.onclick = function () {
          mainEl.querySelectorAll('.t360-tab').forEach(function (b) { b.className = 'btn btn-light t360-tab'; });
          tBtn.className = 'btn btn-primary t360-tab';
          mainEl.querySelectorAll('.t360-pane').forEach(function (p) { p.style.display = 'none'; });
          var target = document.getElementById('t360Pane_' + tBtn.getAttribute('data-tab'));
          if (target) target.style.display = 'block';
        };
      });

      // تفعيل أزرار الإجراءات السريعة
      document.getElementById('t360EditBtn').onclick = function () {
        var b = document.getElementById('t360EditBox');
        b.style.display = (b.style.display === 'none') ? 'block' : 'none';
      };
      document.getElementById('t360SaveEditBtn').onclick = function () {
        tr.name = document.getElementById('t360NameInp').value.trim() || tr.name;
        tr.currency = document.getElementById('t360CurInp').value.trim() || cur;
        tr.desc = document.getElementById('t360DescInp').value.trim();
        app.saveDB();
        app.toast('✅ تم تحديث بيانات الخزينة بنجاح');
        window.KorvexaTreasury360.open(tr.id);
      };
      document.getElementById('t360ToggleBtn').onclick = function () {
        tr.active = (tr.active === false);
        app.saveDB();
        window.KorvexaTreasury360.open(tr.id);
      };
      document.getElementById('t360MainBtn').onclick = function () {
        d.treasuries.forEach(function (x) { x.isMain = (x.id === tr.id); });
        app.saveDB();
        app.toast('🚩 تم تعيين "' + tr.name + '" كخزينة رئيسية');
        window.KorvexaTreasury360.open(tr.id);
      };
      document.getElementById('t360DelBtn').onclick = function () {
        if (moves.length > 0) {
          alert('⛔ لا يمكن حذف خزينة أو حساب بنكي له معاملات مالية مسجلة! يمكنك تعطيله بدلاً من الحذف.');
          return;
        }
        d.treasuries = d.treasuries.filter(function (x) { return x.id !== tr.id; });
        app.saveDB();
        app.navigate('treasuries_mgr');
      };
    }
  };

  // تحويل اسم كل خزينة وحساب بنكي في جدول الخزائن إلى رابط تفاعلي يفتح شاشة العرض الشامل 360°
  function bindTreasury360Links() {
    var route = localStorage.getItem('kv_last_route') || '';
    if (route !== 'treasuries_mgr' && route !== 'treasury') return;

    var tbody = document.getElementById('trListBody');
    if (!tbody) return;

    tbody.querySelectorAll('tr').forEach(function (trRow) {
      if (trRow.getAttribute('data-t360-bound')) return;
      var firstCell = trRow.querySelector('td');
      if (!firstCell) return;
      var codeMatch = firstCell.textContent.match(/#([A-Za-z0-9_-]+)/);
      if (!codeMatch) return;

      trRow.setAttribute('data-t360-bound', '1');
      var tCode = codeMatch[1];
      firstCell.style.cursor = 'pointer';
      firstCell.title = 'اضغط لعرض الملف الشامل 360° للخزينة / الحساب البنكي';
      firstCell.onclick = function () {
        window.KorvexaTreasury360.open(tCode);
      };
    });
  }

  function initTreasury360Observer() {
    var mainEl = document.getElementById('mainContent');
    if (!mainEl) { setTimeout(initTreasury360Observer, 300); return; }

    var obs = new MutationObserver(function () {
      bindTreasury360Links();
    });
    obs.observe(mainEl, { childList: true, subtree: true });
    bindTreasury360Links();
  }

  initTreasury360Observer();
})();
