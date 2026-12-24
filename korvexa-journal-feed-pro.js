/* korvexa-journal-feed-pro.js v3.0 — دفتر القيود اليومية البصري + التعديل الكامل للقيد + العكس والطباعة المستقلة */
(function () {
  'use strict';

  function canEditJournal() {
    var app = window.Korvexa;
    if (!app || !app.session) return true;
    var role = app.session.role || 'admin';
    return role !== 'viewer' && role !== 'readonly';
  }

  function initVisualJournalFeed() {
    var app = window.Korvexa;
    if (!app || app._visualJournalV3Done) return;
    app._visualJournalV3Done = true;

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

      var singleAccOpts = (d.accounts || []).map(function (a) {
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
            '<div style="font-size:.82rem;color:#64748b;">عرض بصري لمسار القيود المحاسبية (من حساب ⬅️ إلى حساب) مع إمكانية التعديل والعكس والنسخ</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'new_journal\')">+ أضف قيد يدوي</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'general_ledger\')">📖 دفتر الأستاذ العام</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'trial_balance\')">⚖️ ميزان المراجعة</button>' +
          '</div>' +
        '</div>' +

        /* 2. لوحة البحث والفلترة المتقدمة */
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

        /* نافذة عرض وتعديل القيد الكامل */
        '<div id="jfDetailModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.85);z-index:99999;align-items:center;justify-content:center;padding:20px;">' +
          '<div style="background:#fff;max-width:780px;width:100%;border-radius:14px;overflow:hidden;box-shadow:0 25px 50px rgba(0,0,0,0.4);">' +
            '<div style="background:#0f172a;color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;">' +
              '<h3 id="jfModalTitle" style="margin:0;font-size:1rem;">تفاصيل القيد المحاسبي</h3>' +
              '<button type="button" id="jfModalCloseX" style="background:none;border:none;color:#fff;font-size:1.2rem;cursor:pointer;">✖</button>' +
            '</div>' +
            '<div id="jfModalBody" style="padding:20px;max-height:82vh;overflow-y:auto;"></div>' +
          '</div>' +
        '</div>';

      document.getElementById('jfModalCloseX').onclick = function () {
        document.getElementById('jfDetailModal').style.display = 'none';
      };

      function openJournalModal(entry, startInEditMode) {
        var modal = document.getElementById('jfDetailModal');
        var body = document.getElementById('jfModalBody');
        var editable = canEditJournal();

        document.getElementById('jfModalTitle').textContent = (startInEditMode ? '✏️ تعديل القيد المحاسبي #' : '📋 تفاصيل القيد المحاسبي #') + entry.no;

        if (!startInEditMode) {
          body.innerHTML =
            '<div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;background:#f8fafc;padding:12px;border-radius:8px;flex-wrap:wrap;gap:10px;">' +
              '<div><b>التاريخ:</b> ' + entry.date + ' | <b>المرجع:</b> ' + (entry.ref || '-') + '<br><b>البيان العام:</b> ' + (entry.memo || '-') + '</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                (editable ? '<button type="button" id="jfBtnSwitchEdit" class="btn btn-info">✏️ تعديل القيد</button>' : '') +
                '<button type="button" id="jfBtnReverse" class="btn btn-light">🔄 عكس القيد</button>' +
                '<button type="button" id="jfBtnPrintEntry" class="btn btn-primary">🖨️ طباعة</button>' +
              '</div>' +
            '</div>' +
            '<table class="kv-table"><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>مدين (+)</th><th>دائن (-)</th><th>ملاحظة السطر</th></tr></thead><tbody>' +
              (entry.lines || []).map(function (l) {
                return '<tr><td><code>' + l.code + '</code></td><td><b>' + (accMap[l.code] || l.code) + '</b></td><td style="color:#059669;"><b>' + (Number(l.debit) > 0 ? Number(l.debit).toFixed(2) : '-') + '</b></td><td style="color:#dc2626;"><b>' + (Number(l.credit) > 0 ? Number(l.credit).toFixed(2) : '-') + '</b></td><td>' + (l.memo || '-') + '</td></tr>';
              }).join('') +
            '</tbody></table>';

          if (document.getElementById('jfBtnSwitchEdit')) {
            document.getElementById('jfBtnSwitchEdit').onclick = function (e) {
              e.stopPropagation();
              openJournalModal(entry, true);
            };
          }
          document.getElementById('jfBtnPrintEntry').onclick = function (e) {
            e.stopPropagation();
            if (window.KorvexaExportHub && typeof window.KorvexaExportHub.printNow === 'function') {
              window.KorvexaExportHub.printNow(false, e);
            } else {
              window.print();
            }
          };
          document.getElementById('jfBtnReverse').onclick = function (e) {
            e.stopPropagation();
            var revLines = (entry.lines || []).map(function (l) {
              return { code: l.code, debit: Number(l.credit || 0), credit: Number(l.debit || 0), memo: 'عكس قيد #' + entry.no };
            });
            var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
            d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
            d.journal.unshift({
              id: 'jr_' + Date.now().toString(36),
              no: no,
              date: new Date().toISOString().slice(0, 10),
              ref: 'REV-' + entry.no,
              memo: 'قيد عكسي للقيد #' + entry.no,
              lines: revLines
            });
            appRef.saveDB();
            modal.style.display = 'none';
            appRef.toast('✅ تم إنشاء قيد عكسي متوازن #' + no);
            renderJournalFeed();
          };
        } else {
          var editLines = JSON.parse(JSON.stringify(entry.lines || []));
          body.innerHTML =
            '<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;margin-bottom:12px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">تاريخ القيد</label><input id="edJrDate" type="date" class="form-control" value="' + entry.date + '"></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">البيان العام</label><input id="edJrMemo" class="form-control" value="' + (entry.memo || '') + '"></div>' +
            '</div>' +
            '<table class="kv-table"><thead><tr><th>الحساب</th><th>مدين (+)</th><th>دائن (-)</th><th>ملاحظة السطر</th></tr></thead><tbody id="edJrTbody"></tbody></table>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;">' +
              '<div id="edJrBalMsg" style="font-weight:800;font-size:.86rem;"></div>' +
              '<div style="display:flex;gap:8px;">' +
                '<button type="button" id="edJrCancelBtn" class="btn btn-light">إلغاء</button>' +
                '<button type="button" id="edJrSaveBtn" class="btn btn-primary">💾 حفظ التعديلات واعتماد القيد</button>' +
              '</div>' +
            '</div>';

          function checkEdBalance() {
            var td = editLines.reduce(function (s, l) { return s + Number(l.debit || 0); }, 0);
            var tc = editLines.reduce(function (s, l) { return s + Number(l.credit || 0); }, 0);
            var ok = (td > 0 && Math.abs(td - tc) <= 0.01);
            document.getElementById('edJrBalMsg').innerHTML = ok
              ? '<span style="color:#059669;">✅ متوازن (' + td.toFixed(2) + ' ' + cur + ')</span>'
              : '<span style="color:#dc2626;">⚠️ غير متوازن — مدين: ' + td.toFixed(2) + ' | دائن: ' + tc.toFixed(2) + '</span>';
            return ok;
          }

          var tb = document.getElementById('edJrTbody');
          tb.innerHTML = editLines.map(function (ln, idx) {
            return '<tr>' +
              '<td><select class="form-control edl-acc" data-i="' + idx + '">' + singleAccOpts + '</select></td>' +
              '<td><input type="number" class="form-control edl-deb" data-i="' + idx + '" value="' + ln.debit + '" step="0.01"></td>' +
              '<td><input type="number" class="form-control edl-crd" data-i="' + idx + '" value="' + ln.credit + '" step="0.01"></td>' +
              '<td><input class="form-control edl-mem" data-i="' + idx + '" value="' + (ln.memo || '') + '"></td>' +
            '</tr>';
          }).join('');

          tb.querySelectorAll('.edl-acc').forEach(function (el) {
            var i = Number(el.getAttribute('data-i'));
            el.value = editLines[i].code;
            el.onchange = function () { editLines[i].code = el.value; };
          });
          tb.querySelectorAll('.edl-deb').forEach(function (el) {
            var i = Number(el.getAttribute('data-i'));
            el.oninput = function () { editLines[i].debit = Number(el.value || 0); checkEdBalance(); };
          });
          tb.querySelectorAll('.edl-crd').forEach(function (el) {
            var i = Number(el.getAttribute('data-i'));
            el.oninput = function () { editLines[i].credit = Number(el.value || 0); checkEdBalance(); };
          });
          tb.querySelectorAll('.edl-mem').forEach(function (el) {
            var i = Number(el.getAttribute('data-i'));
            el.oninput = function () { editLines[i].memo = el.value; };
          });
          checkEdBalance();

          document.getElementById('edJrCancelBtn').onclick = function (e) {
            e.stopPropagation();
            openJournalModal(entry, false);
          };
          document.getElementById('edJrSaveBtn').onclick = function (e) {
            e.stopPropagation();
            if (!checkEdBalance()) {
              alert('⛔ يجب أن يتساوى إجمالي المدين مع إجمالي الدائن قبل الحفظ.');
              return;
            }
            entry.date = document.getElementById('edJrDate').value;
            entry.memo = document.getElementById('edJrMemo').value.trim();
            entry.lines = editLines;
            appRef.saveDB();
            appRef.toast('✅ تم تعديل القيد المحاسبي #' + entry.no + ' بنجاح');
            modal.style.display = 'none';
            renderJournalFeed();
          };
        }

        modal.style.display = 'flex';
      }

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

        var editable = canEditJournal();
        box.innerHTML = list.map(function (item, idx) {
          var j = item.raw;
          var lines = j.lines || [];
          var debitLines = lines.filter(function (l) { return Number(l.debit || 0) > 0; });
          var creditLines = lines.filter(function (l) { return Number(l.credit || 0) > 0; });

          var fromLabel = creditLines.length ? (accMap[creditLines[0].code] || creditLines[0].code) : 'حساب دائن';
          var toLabel = debitLines.length ? (accMap[debitLines[0].code] || debitLines[0].code) : 'حساب مدين';

          return '<div class="card jf-entry-card" data-idx="' + idx + '" style="margin:0 0 10px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:14px;cursor:pointer;border-right:4px solid ' + (item.isManual ? '#7c3aed' : '#10b981') + ';">' +
            '<div style="min-width:250px;">' +
              '<div style="font-size:.76rem;color:#64748b;font-weight:700;margin-bottom:3px;">' + j.date + ' • <b style="color:#0284c7;">#' + j.no + '</b></div>' +
              '<div style="font-size:.94rem;font-weight:800;color:#0f172a;">' + (j.memo || 'قيد محاسبي') + '</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<span style="background:#f1f5f9;border:1px solid #cbd5e1;padding:5px 12px;border-radius:8px;font-size:.82rem;font-weight:800;color:#334155;">' + fromLabel + '</span>' +
              '<span style="color:#059669;font-weight:900;font-size:1.1rem;">⬅️</span>' +
              '<span style="background:#ecfdf5;border:1px solid #6ee7b7;padding:5px 12px;border-radius:8px;font-size:.82rem;font-weight:800;color:#065f46;">' + toLabel + '</span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<div style="text-align:left;">' +
                '<div style="font-size:1.05rem;font-weight:900;color:#0f172a;">' + item.totDeb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' <small>' + cur + '</small></div>' +
                '<span class="badge ' + (item.isManual ? 'badge-amber' : 'badge-blue') + '" style="font-size:.72rem;">' + (item.isManual ? 'يدوي' : 'آلي') + '</span>' +
              '</div>' +
              (editable ? '<button type="button" class="btn btn-info jf-quick-edit" data-idx="' + idx + '" style="padding:4px 10px;font-size:.76rem;">✏️ تعديل</button>' : '') +
            '</div>' +
          '</div>';
        }).join('');

        box.querySelectorAll('.jf-entry-card').forEach(function (card) {
          card.onclick = function (e) {
            if (e.target && e.target.closest('.jf-quick-edit')) return;
            openJournalModal(list[Number(card.getAttribute('data-idx'))].raw, false);
          };
        });
        box.querySelectorAll('.jf-quick-edit').forEach(function (btn) {
          btn.onclick = function (e) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            openJournalModal(list[Number(btn.getAttribute('data-idx'))].raw, true);
          };
        });
      }

      document.getElementById('jfFilterBtn').onclick = renderJournalFeed;
      document.getElementById('jfSortSel').onchange = renderJournalFeed;
      document.getElementById('jfSearchInp').oninput = renderJournalFeed;
      document.getElementById('jfResetBtn').onclick = function () {
        ['jfAccSel', 'jfSourceSel', 'jfCcSel'].forEach(function (id) { document.getElementById(id).value = 'ALL'; });
        ['jfFromDate', 'jfToDate', 'jfMinAmt', 'jfMaxAmt', 'jfSearchInp'].forEach(function (id) { document.getElementById(id).value = ''; });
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
