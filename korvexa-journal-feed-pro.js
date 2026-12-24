/* korvexa-journal-feed-pro.js v1.0 — دفتر القيود اليومية البصري (بطاقات مسار القيد من/إلى + بحث متقدم بالحساب والمصدر والتاريخ والمبلغ) */
(function () {
  'use strict';

  function initVisualJournalFeed() {
    var app = window.Korvexa;
    if (!app || app._visualJournalV1Done) return;
    app._visualJournalV1Done = true;

    app.modules.journal = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      var accMap = {};
      (d.accounts || []).forEach(function (a) {
        accMap[a.code] = a.name;
      });

      var accOpts = '<option value="ALL">أي حساب بالشجرة</option>' +
        (d.accounts || []).map(function (a) {
          return '<option value="' + a.code + '">' + a.code + ' — ' + a.name + '</option>';
        }).join('');

      var ccOpts = '<option value="ALL">جميع مراكز التكلفة</option>' +
        (d.costCenters || []).map(function (c) {
          return '<option value="' + c.code + '">' + c.code + ' — ' + c.name + '</option>';
        }).join('');

      container.innerHTML =
        /* 1. شريط الترويسة والإجراءات */
        '<div class="page-header" style="background:#fff;padding:14px 20px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<div>' +
            '<h2 class="page-title" style="margin:0;">📒 دفتر القيود اليومية (Journal Entries)</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">عرض بصري لمسار القيود المحاسبية (من حساب ⬅️ إلى حساب) مع بحث متقدم وتدقيق آلي</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_journal\')">+ أضف قيد يدوي</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'general_ledger\')">📖 دفتر الأستاذ العام</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'trial_balance\')">⚖️ ميزان المراجعة</button>' +
          '</div>' +
        '</div>' +

        /* 2. لوحة البحث والفلترة المتقدمة (مطابقة لتصميم الصورة) */
        '<div class="card" style="background:#fff;margin-bottom:16px;">' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">الحساب</label><select id="jfAccSel" class="form-control">' + accOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">المصدر (نوع القيد)</label><select id="jfSourceSel" class="form-control"><option value="ALL">الكل (آلي + يدوي)</option><option value="AUTO">قيود آلية من العمليات</option><option value="MANUAL">قيود يدوية</option></select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">من تاريخ</label><input id="jfFromDate" type="date" class="form-control"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">إلى تاريخ</label><input id="jfToDate" type="date" class="form-control"></div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1.2fr auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.75rem;font-weight:700;">مركز التكلفة</label><select id="jfCcSel" class="form-control">' + ccOpts + '</select></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">المبلغ أكبر من</label><input id="jfMinAmt" type="number" class="form-control" placeholder="0.00"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">المبلغ أقل من</label><input id="jfMaxAmt" type="number" class="form-control" placeholder="∞"></div>' +
            '<div><label style="font-size:.75rem;font-weight:700;">بحث بالرقم أو الوصف</label><input id="jfSearchInp" class="form-control" placeholder="رقم القيد / البيان..."></div>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" id="jfFilterBtn" class="btn btn-primary">🔍 بحث</button>' +
              '<button type="button" id="jfResetBtn" class="btn btn-light">إلغاء الفلتر</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 3. شريط النتائج والترتيب */
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding:0 4px;">' +
          '<div id="jfCountLabel" style="font-size:.84rem;font-weight:800;color:#475569;"></div>' +
          '<select id="jfSortSel" class="form-control" style="width:210px;padding:5px 10px;font-size:.82rem;">' +
            '<option value="date_desc">الترتيب: الأحدث تاريخاً</option>' +
            '<option value="date_asc">الترتيب: الأقدم تاريخاً</option>' +
            '<option value="amt_desc">الترتيب: الأعلى مبلغاً</option>' +
            '<option value="amt_asc">الترتيب: الأقل مبلغاً</option>' +
          '</select>' +
        '</div>' +

        /* 4. قائمة بطاقات القيود اليومية */
        '<div id="jfCardsContainer"></div>' +

        /* نافذة تفاصيل القيد الكامل عند النقر على أي قيد */
        '<div id="jfDetailModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.85);z-index:99999;align-items:center;justify-content:center;padding:20px;">' +
          '<div style="background:#fff;max-width:720px;width:100%;border-radius:14px;overflow:hidden;box-shadow:0 25px 50px rgba(0,0,0,0.4);">' +
            '<div style="background:#0f172a;color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;">' +
              '<h3 id="jfModalTitle" style="margin:0;font-size:1rem;">تفاصيل القيد المحاسبي</h3>' +
              '<button type="button" onclick="document.getElementById(\'jfDetailModal\').style.display=\'none\'" style="background:none;border:none;color:#fff;font-size:1.2rem;cursor:pointer;">✖</button>' +
            '</div>' +
            '<div id="jfModalBody" style="padding:20px;"></div>' +
          '</div>' +
        '</div>';

      function renderJournalFeed() {
        var fAcc = document.getElementById('jfAccSel').value;
        var fSrc = document.getElementById('jfSourceSel').value;
        var fFrom = document.getElementById('jfFromDate').value;
        var fTo = document.getElementById('jfToDate').value;
        var fCc = document.getElementById('jfCcSel').value;
        var fMin = document.getElementById('jfMinAmt').value !== '' ? Number(document.getElementById('jfMinAmt').value) : null;
        var fMax = document.getElementById('jfMaxAmt').value !== '' ? Number(document.getElementById('jfMaxAmt').value) : null;
        var fQ = (document.getElementById('jfSearchInp').value || '').trim().toLowerCase();
        var sortBy = document.getElementById('jfSortSel').value;

        var list = (d.journal || []).map(function (j) {
          var totDeb = (j.lines || []).reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
          var isManual = (j.ref === 'MANUAL' || String(j.memo || '').indexOf('يدوي') !== -1);
          return { raw: j, totDeb: totDeb, isManual: isManual };
        }).filter(function (item) {
          var j = item.raw;
          if (fFrom && j.date < fFrom) return false;
          if (fTo && j.date > fTo) return false;
          if (fSrc === 'AUTO' && item.isManual) return false;
          if (fSrc === 'MANUAL' && !item.isManual) return false;
          if (fMin !== null && item.totDeb < fMin) return false;
          if (fMax !== null && item.totDeb > fMax) return false;
          if (fAcc !== 'ALL' && !(j.lines || []).some(function (l) { return l.code === fAcc; })) return false;
          if (fCc !== 'ALL' && j.costCenter !== fCc && !(j.lines || []).some(function (l) { return l.costCenter === fCc; })) return false;
          if (fQ && ((j.no || '') + ' ' + (j.memo || '') + ' ' + (j.ref || '')).toLowerCase().indexOf(fQ) === -1) return false;
          return true;
        });

        list.sort(function (a, b) {
          if (sortBy === 'date_asc') return String(a.raw.date || '').localeCompare(String(b.raw.date || ''));
          if (sortBy === 'amt_desc') return b.totDeb - a.totDeb;
          if (sortBy === 'amt_asc') return a.totDeb - b.totDeb;
          return String(b.raw.date || '').localeCompare(String(a.raw.date || ''));
        });

        document.getElementById('jfCountLabel').textContent = 'النتائج المعروضة: ' + list.length + ' قيد محاسبي';

        var box = document.getElementById('jfCardsContainer');
        if (!list.length) {
          box.innerHTML = '<div class="card" style="text-align:center;padding:30px;color:#64748b;">لا توجد قيود يومية مطابقة لمعايير البحث الحالية.</div>';
          return;
        }

        box.innerHTML = list.map(function (item, idx) {
          var j = item.raw;
          var lines = j.lines || [];
          var debitLines = lines.filter(function (l) { return Number(l.debit || 0) > 0; });
          var creditLines = lines.filter(function (l) { return Number(l.credit || 0) > 0; });

          var fromLabel = creditLines.length
            ? (accMap[creditLines[0].code] || creditLines[0].code) + (creditLines.length > 1 ? (' (+' + (creditLines.length - 1) + ')') : '')
            : 'حساب دائن';
          var toLabel = debitLines.length
            ? (accMap[debitLines[0].code] || debitLines[0].code) + (debitLines.length > 1 ? (' (+' + (debitLines.length - 1) + ')') : '')
            : 'حساب مدين';

          return '<div class="card jf-entry-card" data-idx="' + idx + '" style="margin:0 0 10px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:14px;cursor:pointer;transition:.16s;border-right:4px solid ' + (item.isManual ? '#7c3aed' : '#10b981') + ';">' +
            /* الجانب الأيمن: التاريخ، رقم القيد، والوصف */
            '<div style="min-width:260px;">' +
              '<div style="font-size:.76rem;color:#64748b;font-weight:700;margin-bottom:3px;">' + j.date + ' • <b style="color:#0284c7;">#' + j.no + '</b></div>' +
              '<div style="font-size:.94rem;font-weight:800;color:#0f172a;">' + (j.memo || 'قيد محاسبي') + '</div>' +
              '<div style="font-size:.74rem;color:#94a3b8;margin-top:2px;">المرجع: ' + (j.ref || '-') + '</div>' +
            '</div>' +

            /* المنتصف: مسار الحركة البصري (من حساب دائن ⬅️ إلى حساب مدين) */
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;">' +
              '<span style="background:#f1f5f9;border:1px solid #cbd5e1;padding:5px 12px;border-radius:8px;font-size:.82rem;font-weight:800;color:#334155;">' + fromLabel + '</span>' +
              '<span style="color:#059669;font-weight:900;font-size:1.1rem;">⬅️</span>' +
              '<span style="background:#ecfdf5;border:1px solid #6ee7b7;padding:5px 12px;border-radius:8px;font-size:.82rem;font-weight:800;color:#065f46;">' + toLabel + '</span>' +
            '</div>' +

            /* الجانب الأيسر: إجمالي المبلغ + شارة آلي/يدوي */
            '<div style="display:flex;align-items:center;gap:14px;">' +
              '<div style="text-align:left;">' +
                '<div style="font-size:1.05rem;font-weight:900;color:#0f172a;">' + item.totDeb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' <small>' + cur + '</small></div>' +
                '<span class="badge ' + (item.isManual ? 'badge-amber' : 'badge-blue') + '" style="font-size:.72rem;">' + (item.isManual ? 'يدوي' : 'آلي') + '</span>' +
              '</div>' +
              '<button type="button" class="btn btn-light" style="padding:4px 10px;font-size:.85rem;" title="عرض تفاصيل أسطر القيد">•••</button>' +
            '</div>' +
          '</div>';
        }).join('');

        // فتح نافذة تفاصيل القيد الكاملة عند النقر على البطاقة
        box.querySelectorAll('.jf-entry-card').forEach(function (card) {
          card.onmouseover = function () { card.style.background = '#f8fafc'; };
          card.onmouseout = function () { card.style.background = '#fff'; };
          card.onclick = function () {
            var entry = list[Number(card.getAttribute('data-idx'))].raw;
            document.getElementById('jfModalTitle').textContent = 'تفاصيل القيد المحاسبي #' + entry.no + ' (' + entry.date + ')';
            document.getElementById('jfModalBody').innerHTML =
              '<div style="margin-bottom:12px;font-size:.88rem;"><b>البيان العام:</b> ' + (entry.memo || '-') + ' | <b>المرجع:</b> ' + (entry.ref || '-') + '</div>' +
              '<table class="kv-table"><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>مدين (+)</th><th>دائن (-)</th><th>ملاحظة السطر</th></tr></thead><tbody>' +
                (entry.lines || []).map(function (l) {
                  return '<tr><td><code>' + l.code + '</code></td><td><b>' + (accMap[l.code] || l.code) + '</b></td><td style="color:#059669;"><b>' + (Number(l.debit) > 0 ? Number(l.debit).toFixed(2) : '-') + '</b></td><td style="color:#dc2626;"><b>' + (Number(l.credit) > 0 ? Number(l.credit).toFixed(2) : '-') + '</b></td><td>' + (l.memo || '-') + '</td></tr>';
                }).join('') +
              '</tbody></table>' +
              '<div style="margin-top:14px;text-align:left;"><button type="button" class="btn btn-primary" onclick="KorvexaPrint.printHTML(\'قيد يومية #' + entry.no + '\', document.getElementById(\'jfModalBody\').innerHTML)">🖨️ طباعة القيد</button></div>';
            document.getElementById('jfDetailModal').style.display = 'flex';
          };
        });
      }

      document.getElementById('jfFilterBtn').onclick = renderJournalFeed;
      document.getElementById('jfSortSel').onchange = renderJournalFeed;
      document.getElementById('jfSearchInp').oninput = renderJournalFeed;
      document.getElementById('jfResetBtn').onclick = function () {
        document.getElementById('jfAccSel').value = 'ALL';
        document.getElementById('jfSourceSel').value = 'ALL';
        document.getElementById('jfFromDate').value = '';
        document.getElementById('jfToDate').value = '';
        document.getElementById('jfCcSel').value = 'ALL';
        document.getElementById('jfMinAmt').value = '';
        document.getElementById('jfMaxAmt').value = '';
        document.getElementById('jfSearchInp').value = '';
        renderJournalFeed();
      };

      renderJournalFeed();
    };

    if (app.db && localStorage.getItem('kv_last_route') === 'journal') {
      app.navigate('journal');
    }
  }

  initVisualJournalFeed();
})();
