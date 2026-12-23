/* entry-editor.js v9 — Korvexa ERP (زر في تفاصيل المستند + أزرار مباشرة في دفتر اليومية) */
(function () {
  'use strict';

  function G(i) { return document.getElementById(i); }

  function getJournal() {
    if (typeof db === 'undefined' || !db) return [];
    return db.journal || db.entries || [];
  }

  function isAdmin() {
    if (typeof session !== 'undefined' && session && session.role && session.role !== 'admin') return false;
    return true;
  }

  // 1. استخراج القيد من رابط التفاصيل (#doc=jr:sto:...)
  function findEntry() {
    var h = decodeURIComponent(location.hash || '');
    if (h.indexOf('#doc=') === -1) return null;

    var raw = h.replace('#doc=', '').split('&')[0];
    var parts = raw.split(':');
    var id = parts[parts.length - 1];
    var kind = parts.length >= 2 ? parts[1] : parts[0];
    var journal = getJournal();

    var entry = journal.find(function (x) {
      return String(x.id) === id || String(x.ref || '') === id || String(x.no || '') === id;
    });
    if (entry) return entry;

    if ((kind === 'ast' || raw.indexOf('ast') !== -1) && typeof db !== 'undefined' && db.assets) {
      var ast = (db.assets || []).find(function (x) { return String(x.id) === id || String(x.code) === id; });
      if (ast) {
        entry = journal.find(function (x) { return x.src === 'ast' && (String(x.ref) === String(ast.code) || String(x.ref) === String(ast.id)); })
          || journal.find(function (x) { return String(x.ref) === String(ast.code); })
          || journal.find(function (x) { return (x.memo || '').indexOf(ast.name) !== -1; });
        if (entry) return entry;

        return {
          id: ast.id, ref: ast.code, src: 'ast', date: ast.date, memo: ast.name, desc: ast.name,
          lines: [
            { code: ast.assetAccount || '1201', debit: Number(ast.cost || 0), credit: 0, memo: 'شراء أصل ثابت' },
            { code: ast.creditAccount || '1101', debit: 0, credit: Number(ast.cost || 0), memo: 'دفع نقدي' }
          ],
          _fallback: true, _asset: ast
        };
      }
    }

    if (typeof db !== 'undefined' && (db.vouchers || db.stockVouchers)) {
      var allVouchers = (db.vouchers || []).concat(db.stockVouchers || []);
      var vch = allVouchers.find(function (x) { return String(x.id) === id || String(x.no || '') === id; });
      if (vch) {
        var vRef = String(vch.code || vch.no || vch.id);
        entry = journal.find(function (x) { return String(x.ref) === vRef || (x.memo || '').indexOf(vRef) !== -1; });
        if (entry) return entry;
      }
    }

    if (typeof db !== 'undefined' && db.invoices) {
      var inv = (db.invoices || []).find(function (x) { return String(x.id) === id || String(x.no || '') === id; });
      if (inv) {
        var iRef = String(inv.no || inv.id);
        entry = journal.find(function (x) { return String(x.ref) === iRef || (x.memo || '').indexOf(iRef) !== -1; });
        if (entry) return entry;
      }
    }

    return journal.find(function (x) {
      return String(x.id || '').indexOf(id) !== -1 || String(x.ref || '').indexOf(id) !== -1;
    }) || null;
  }

  // 2. حقن الزر في صفحة تفاصيل المستند (#doc=...)
  function injectDocButton() {
    var h = location.hash || '';
    var existingBtn = G('eeBtn');

    if (h.indexOf('#doc=') === -1 || !isAdmin()) {
      if (existingBtn) existingBtn.remove();
      return;
    }

    var entry = findEntry();
    if (!entry) {
      if (existingBtn) existingBtn.remove();
      return;
    }

    if (existingBtn) {
      existingBtn.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); openMenu(entry); };
      return;
    }

    var candidates = document.querySelectorAll('button');
    var anchor = null;
    for (var i = 0; i < candidates.length; i++) {
      var b = candidates[i];
      if (b.offsetParent === null) continue;
      var txt = (b.textContent || '').trim();
      if (txt.indexOf('طباعة') !== -1 || txt.indexOf('PDF') !== -1 || txt.indexOf('Excel') !== -1) {
        anchor = b;
        break;
      }
    }

    var btn = document.createElement('button');
    btn.id = 'eeBtn';
    btn.type = 'button';
    btn.className = 'btn sm';
    btn.innerHTML = '✏️ تعديل / حذف القيد';

    if (anchor && anchor.parentElement) {
      btn.style.cssText = 'background:#2563eb;color:#fff;border:none;padding:6px 14px;border-radius:8px;cursor:pointer;font-weight:bold;margin-inline-start:6px;display:inline-flex;align-items:center;gap:4px;';
      anchor.parentElement.insertBefore(btn, anchor.nextSibling);
    } else {
      btn.style.cssText = 'position:fixed;bottom:20px;left:20px;background:#2563eb;color:#fff;border:none;padding:10px 18px;border-radius:10px;box-shadow:0 4px 16px rgba(37,99,235,.4);cursor:pointer;font-weight:bold;z-index:9999;';
      document.body.appendChild(btn);
    }

    btn.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      openMenu(entry);
    };
  }

  // 3. حقن أزرار (تعديل ✏️ / حذف 🗑️) داخل جدول دفتر اليومية مباشرة
  function injectJournalTableButtons() {
    if (!isAdmin()) return;
    var journal = getJournal();
    if (!journal.length) return;

    var tables = document.querySelectorAll('table');
    tables.forEach(function (tbl) {
      if (tbl.offsetParent === null) return; // تجاهل الجداول المخفية

      // التأكد أنه جدول دفتر اليومية (يحتوي على أعمدة التاريخ، المرجع، البيان، مدين، دائن)
      var headerText = (tbl.querySelector('thead') ? tbl.querySelector('thead').textContent : '') || '';
      if (headerText.indexOf('مدين') === -1 || headerText.indexOf('دائن') === -1 || headerText.indexOf('المرجع') === -1) return;

      // إضافة عمود "إجراءات" لرأس الجدول إذا لم يكن موجوداً
      var headRow = tbl.querySelector('thead tr');
      if (headRow && !headRow.querySelector('.ee-th')) {
        var th = document.createElement('th');
        th.className = 'ee-th';
        th.textContent = 'إجراءات';
        th.style.cssText = 'text-align:center;white-space:nowrap;';
        headRow.appendChild(th);
      }

      var rows = tbl.querySelectorAll('tbody tr');
      var seenEntryIds = {};

      rows.forEach(function (tr) {
        if (tr.querySelector('.ee-td')) return;

        // البحث عن القيد المطابق لهذا الصف (عبر الرابط أو المرجع داخل الصف)
        var matchedEntry = null;
        var docLink = tr.querySelector('a[href*="#doc="], [onclick*="doc="]');
        if (docLink) {
          var href = docLink.getAttribute('href') || docLink.getAttribute('onclick') || '';
          var m = href.match(/doc=([^'"\s&]+)/);
          if (m && m[1]) {
            var p = decodeURIComponent(m[1]).split(':');
            var eid = p[p.length - 1];
            matchedEntry = journal.find(function (x) { return String(x.id) === eid || String(x.ref || '') === eid; });
          }
        }

        // محاولة المطابقة عبر نص عمود المرجع إذا لم يوجد رابط مباشر
        if (!matchedEntry) {
          var cells = tr.querySelectorAll('td');
          for (var c = 0; c < Math.min(cells.length, 4); c++) {
            var cellTxt = (cells[c].textContent || '').trim();
            if (cellTxt && cellTxt.length >= 2) {
              matchedEntry = journal.find(function (x) {
                return (x.ref && String(x.ref) === cellTxt) || (x.id && String(x.id) === cellTxt);
              });
              if (matchedEntry) break;
            }
          }
        }

        var td = document.createElement('td');
        td.className = 'ee-td';
        td.style.cssText = 'text-align:center;white-space:nowrap;vertical-align:middle;';

        // إظهار الأزرار مرة واحدة عند أول سطر من أسطر القيد لتجنب التكرار المزعج
        if (matchedEntry && !seenEntryIds[matchedEntry.id]) {
          seenEntryIds[matchedEntry.id] = true;

          var wrap = document.createElement('div');
          wrap.style.cssText = 'display:inline-flex;gap:4px;align-items:center;justify-content:center;';

          var bEdit = document.createElement('button');
          bEdit.type = 'button';
          bEdit.title = 'تعديل القيد';
          bEdit.innerHTML = '✏️';
          bEdit.style.cssText = 'background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;border-radius:6px;padding:3px 7px;cursor:pointer;font-size:.82rem;';
          bEdit.onclick = function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            openEditor(matchedEntry.id, false, matchedEntry);
          };

          var bDel = document.createElement('button');
          bDel.type = 'button';
          bDel.title = 'حذف القيد';
          bDel.innerHTML = '🗑️';
          bDel.style.cssText = 'background:#fef2f2;color:#dc2626;border:1px solid #fecaca;border-radius:6px;padding:3px 7px;cursor:pointer;font-size:.82rem;';
          bDel.onclick = function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            deleteEntry(matchedEntry);
          };

          wrap.appendChild(bEdit);
          wrap.appendChild(bDel);
          td.appendChild(wrap);
        }

        tr.appendChild(td);
      });
    });
  }

  // 4. قائمة الإجراءات السريعة (لزر التفاصيل)
  function openMenu(en) {
    var old = G('eeMenu'); if (old) old.remove();

    var overlay = document.createElement('div');
    overlay.id = 'eeMenu';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:99998;display:flex;align-items:center;justify-content:center;';

    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#1e293b;border-radius:14px;box-shadow:0 15px 40px rgba(0,0,0,.25);padding:12px;min-width:250px;direction:rtl;font-family:inherit;';
    box.innerHTML =
      '<div style="padding:6px 10px;font-size:.82rem;color:#64748b;border-bottom:1px solid #e2e8f0;margin-bottom:8px;">خيارات القيد: <b>' + (en.ref || en.id) + '</b></div>' +
      '<button type="button" id="mEd" style="width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:8px;display:block;">✏️ تعديل القيد</button>' +
      '<button type="button" id="mAdd" style="width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:8px;display:block;">➕ إضافة سطر للقيد</button>' +
      '<hr style="margin:8px 0;border:none;border-top:1px solid #e2e8f0;">' +
      '<button type="button" id="mDel" style="width:100%;padding:10px 12px;border:none;background:#fef2f2;cursor:pointer;text-align:right;font-size:.95rem;color:#dc2626;font-weight:bold;border-radius:8px;display:block;">🗑️ حذف القيد نهائياً</button>' +
      '<button type="button" id="mCl" style="width:100%;padding:9px;border:none;background:#f1f5f9;cursor:pointer;border-radius:8px;margin-top:8px;font-weight:bold;color:#475569;">إغلاق</button>';

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.onclick = function (ev) { if (ev.target === overlay) overlay.remove(); };
    G('mEd').onclick = function () { overlay.remove(); openEditor(en.id, false, en); };
    G('mAdd').onclick = function () { overlay.remove(); openEditor(en.id, true, en); };
    G('mDel').onclick = function () { overlay.remove(); deleteEntry(en); };
    G('mCl').onclick = function () { overlay.remove(); };
  }

  // 5. نافذة التعديل الكاملة
  function openEditor(id, addRow, entryObj) {
    var en = entryObj || getJournal().find(function (x) { return String(x.id) === String(id); });
    if (!en) { alert('تعذر العثور على القيد!'); return; }

    var old = G('eeModal'); if (old) old.remove();
    var accounts = (typeof db !== 'undefined' && db.accounts || []).filter(function (x) { return !x.isGroup && !x.group; });

    function buildOptions(selectedCode) {
      var opts = '<option value="">-- اختر الحساب --</option>';
      opts += accounts.map(function (x) {
        var sel = String(x.code) === String(selectedCode) ? ' selected' : '';
        return '<option value="' + x.code + '"' + sel + '>' + x.code + ' — ' + x.name + '</option>';
      }).join('');
      return opts;
    }

    function buildRow(line) {
      line = line || {};
      var s = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:6px;font-size:.85rem;box-sizing:border-box;';
      return '<tr class="eel">' +
        '<td style="padding:4px;"><select class="ec" style="' + s + '">' + buildOptions(line.code) + '</select></td>' +
        '<td style="padding:4px;width:110px;"><input type="number" class="edv" value="' + (line.debit || '') + '" step="0.01" placeholder="0.00" style="' + s + '"></td>' +
        '<td style="padding:4px;width:110px;"><input type="number" class="ecr" value="' + (line.credit || '') + '" step="0.01" placeholder="0.00" style="' + s + '"></td>' +
        '<td style="padding:4px;"><input type="text" class="em" value="' + (line.memo || '') + '" placeholder="بيان السطر" style="' + s + '"></td>' +
        '<td style="padding:4px;text-align:center;"><button type="button" class="erm" style="color:#ef4444;background:none;border:none;font-size:1.1rem;font-weight:bold;cursor:pointer;">✖</button></td>' +
        '</tr>';
    }

    var modal = document.createElement('div');
    modal.id = 'eeModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;direction:rtl;';

    modal.innerHTML =
      '<div style="background:#fff;color:#111;width:100%;max-width:750px;border-radius:16px;padding:24px;margin:auto;box-shadow:0 20px 50px rgba(0,0,0,.35);">' +
      '<h3 style="margin:0 0 16px;color:#2563eb;display:flex;justify-content:space-between;align-items:center;">' +
      '<span>✏️ ' + (en._fallback ? 'تعديل الأصل (قيد آلي)' : 'تعديل القيد المحاسبي') + '</span>' +
      '<button type="button" id="eTopCl" style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#64748b;">✖</button></h3>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">' +
      '<label style="font-size:.85rem;font-weight:bold;">التاريخ<input type="date" id="eDt" value="' + (en.date || '') + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<label style="font-size:.85rem;font-weight:bold;">المرجع<input type="text" id="eRf" value="' + (en.ref || '') + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '</div>' +
      '<label style="display:block;margin-bottom:14px;font-size:.85rem;font-weight:bold;">البيان العام<input type="text" id="eMm" value="' + (en.memo || en.desc || '') + '" style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:.85rem;">' +
      '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;"><th style="padding:8px;text-align:right;">الحساب</th><th style="padding:8px;text-align:right;">مدين</th><th style="padding:8px;text-align:right;">دائن</th><th style="padding:8px;text-align:right;">البيان</th><th></th></tr></thead>' +
      '<tbody id="eBd">' + (en.lines || []).map(buildRow).join('') + '</tbody></table></div>' +
      '<button type="button" id="eAd" style="margin-top:10px;padding:8px 14px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;font-weight:bold;">➕ إضافة سطر</button>' +
      '<div id="eBl" style="margin-top:14px;padding:10px;border-radius:8px;text-align:center;font-weight:bold;"></div>' +
      '<div style="display:flex;gap:10px;margin-top:14px;">' +
      '<button type="button" id="eSv" style="flex:2;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;font-size:1rem;">💾 حفظ التعديلات</button>' +
      '<button type="button" id="eCl" style="flex:1;padding:12px;background:#f1f5f9;color:#334155;border:none;border-radius:10px;cursor:pointer;font-weight:bold;">إغلاق</button>' +
      '</div></div>';

    document.body.appendChild(modal);

    function calcBalance() {
      var d = 0, c = 0;
      modal.querySelectorAll('.edv').forEach(function (i) { d += Number(i.value || 0); });
      modal.querySelectorAll('.ecr').forEach(function (i) { c += Number(i.value || 0); });
      var ok = Math.abs(d - c) < 0.005 && d > 0;
      var el = G('eBl');
      el.style.background = ok ? '#f0fdf4' : '#fef2f2';
      el.style.color = ok ? '#15803d' : '#dc2626';
      el.innerHTML = ok ? ('✅ متوازن: ' + d.toFixed(2) + ' = ' + c.toFixed(2)) : ('⚠️ غير متوازن — المدين: ' + d.toFixed(2) + ' | الدائن: ' + c.toFixed(2) + ' | الفرق: ' + (d - c).toFixed(2));
      var saveBtn = G('eSv');
      saveBtn.disabled = !ok;
      saveBtn.style.opacity = ok ? '1' : '0.5';
    }

    modal.addEventListener('input', calcBalance);
    modal.addEventListener('change', calcBalance);

    G('eBd').addEventListener('click', function (ev) {
      if (ev.target.classList.contains('erm')) {
        if (modal.querySelectorAll('.eel').length <= 2) {
          alert('القيد يحتاج سطرين على الأقل.');
          return;
        }
        ev.target.closest('tr').remove();
        calcBalance();
      }
    });

    G('eAd').onclick = function () { G('eBd').insertAdjacentHTML('beforeend', buildRow()); calcBalance(); };
    G('eCl').onclick = function () { modal.remove(); };
    G('eTopCl').onclick = function () { modal.remove(); };

    calcBalance();
    if (addRow) G('eAd').click();

    G('eSv').onclick = function () {
      var lines = [];
      modal.querySelectorAll('.eel').forEach(function (r) {
        var cd = r.querySelector('.ec').value;
        var dv = Number(r.querySelector('.edv').value || 0);
        var cr = Number(r.querySelector('.ecr').value || 0);
        var mm = r.querySelector('.em').value.trim();
        if (cd && (dv > 0 || cr > 0)) {
          lines.push({ code: cd, debit: dv, credit: cr, memo: mm });
        }
      });

      if (lines.length < 2) { alert('يرجى إدخال سطرين صحيحين بحسابات ومبالغ.'); return; }
      var td = 0, tc = 0;
      lines.forEach(function (l) { td += l.debit; tc += l.credit; });
      if (Math.abs(td - tc) > 0.005) { alert('القيد غير متوازن!'); return; }

      if (en._fallback && en._asset) {
        var ast = en._asset;
        ast.name = G('eMm').value.trim() || ast.name;
        ast.date = G('eDt').value || ast.date;
        ast.cost = td;
        ast.assetAccount = lines[0].code;
        ast.creditAccount = (lines[1] && lines[1].code) || '1101';
        commitChanges('تم تعديل بيانات الأصل');
        modal.remove();
        return;
      }

      en.date = G('eDt').value || en.date;
      en.ref = G('eRf').value.trim() || en.ref;
      en.memo = G('eMm').value.trim();
      en.desc = en.memo;
      en.lines = lines;

      commitChanges('تم حفظ تعديلات القيد');
      modal.remove();
    };
  }

  // 6. الحذف مع التأكيد المزدوج
  function deleteEntry(en) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد/الأصل؟\n\nهذا الإجراء لا يمكن التراجع عنه.')) return;
    if (!confirm('⚠️ تأكيد أخير: سيتم الحذف نهائياً من قاعدة البيانات!')) return;

    if (en._fallback && en._asset) {
      var idx = (db.assets || []).findIndex(function (x) { return String(x.id) === String(en._asset.id); });
      if (idx !== -1) db.assets.splice(idx, 1);
      commitChanges('تم حذف الأصل');
      if (location.hash.indexOf('#doc=') !== -1 && typeof go === 'function') go('journal');
      return;
    }

    var journal = getJournal();
    var idx2 = journal.findIndex(function (x) { return String(x.id) === String(en.id); });
    if (idx2 !== -1) {
      journal.splice(idx2, 1);
      commitChanges('تم حذف القيد');
      if (location.hash.indexOf('#doc=') !== -1 && typeof go === 'function') go('journal');
    } else {
      alert('لم يتم العثور على القيد لحذفه.');
    }
  }

  // 7. الحفظ وإعادة الرسم الفوري
  function commitChanges(msg) {
    if (typeof save === 'function') {
      save();
    } else if (typeof db !== 'undefined') {
      try { localStorage.setItem('korvexa_db', JSON.stringify(db)); } catch (e) {}
    }

    if (typeof renderAll === 'function') renderAll();

    // إزالة خلايا الإجراءات القديمة لإعادة بنائها بالبيانات المحدثة
    document.querySelectorAll('.ee-th, .ee-td').forEach(function (el) { el.remove(); });
    injectAll();

    if (location.hash.indexOf('#doc=') !== -1) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }

    if (typeof toast === 'function') toast('✅ ' + msg);
  }

  function injectAll() {
    injectDocButton();
    injectJournalTableButtons();
  }

  var observer = new MutationObserver(function () { injectAll(); });
  observer.observe(document.body || document.documentElement, { childList: true, subtree: true });

  window.addEventListener('hashchange', function () { setTimeout(injectAll, 100); });
  setInterval(injectAll, 700);
  setTimeout(injectAll, 200);

  console.log('[EE] ✅ Korvexa entry-editor v9 loaded');
})();
