/* entry-editor.js v10 — تجاوز قيود النطاق (Scope) وربط مباشر مع Korvexa */
(function () {
  'use strict';

  function G(i) { return document.getElementById(i); }

  // 1. جلب قاعدة البيانات بذكاء (سواء من window.db أو localStorage مباشرة)
  function getDB() {
    if (typeof db !== 'undefined' && db) return db;
    if (typeof window !== 'undefined' && window.db) return window.db;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var val = localStorage.getItem(k);
        if (val && val.indexOf('"journal"') !== -1 && val.indexOf('"accounts"') !== -1) {
          var parsed = JSON.parse(val);
          if (parsed && Array.isArray(parsed.journal)) {
            parsed._lsKey = k; // حفظ اسم المفتاح للحفظ فيه لاحقاً
            return parsed;
          }
        }
      }
    } catch (e) { console.error('[EE] LS read error:', e); }
    return null;
  }

  function getJournal() {
    var d = getDB();
    if (!d) return [];
    return d.journal || d.entries || [];
  }

  // 2. البحث عن القيد المفتوح حالياً (mxyq2478o7m0y)
  function findEntry() {
    var h = decodeURIComponent(location.hash || '');
    if (h.indexOf('#doc=') === -1) return null;

    var raw = h.replace('#doc=', '').split('&')[0];
    var parts = raw.split(':');
    var id = parts[parts.length - 1];
    var journal = getJournal();

    var entry = journal.find(function (x) {
      return String(x.id) === id || String(x.ref || '') === id || String(x.no || '') === id;
    });
    if (entry) return entry;

    return journal.find(function (x) {
      return String(x.id || '').indexOf(id) !== -1 || String(x.ref || '').indexOf(id) !== -1;
    }) || null;
  }

  // 3. حقن الزر بجانب زر "طباعة" الظاهر في الصورة
  function injectDocButton() {
    var h = location.hash || '';
    var existingBtn = G('eeBtn');

    if (h.indexOf('#doc=') === -1) {
      if (existingBtn) existingBtn.remove();
      return;
    }

    var entry = findEntry();

    // البحث عن زر "طباعة" الأزرق الظاهر في أعلى اليسار بالصورة
    var candidates = document.querySelectorAll('button');
    var anchor = null;
    for (var i = 0; i < candidates.length; i++) {
      var b = candidates[i];
      if (b.offsetParent === null) continue;
      var txt = (b.textContent || '').trim();
      if (txt.indexOf('طباعة') !== -1 || txt.indexOf('PDF') !== -1) {
        anchor = b;
        break;
      }
    }

    if (!anchor) return;

    if (existingBtn) {
      existingBtn.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (!entry) { alert('⚠️ لم يتم العثور على بيانات هذا القيد في الذاكرة.'); return; }
        openMenu(entry);
      };
      return;
    }

    var btn = document.createElement('button');
    btn.id = 'eeBtn';
    btn.type = 'button';
    btn.className = anchor.className || 'btn sm';
    btn.innerHTML = '✏️ تعديل / حذف القيد';
    btn.style.cssText = 'background:#f59e0b;color:#fff;border:none;padding:6px 14px;border-radius:8px;cursor:pointer;font-weight:bold;margin-inline-end:8px;display:inline-flex;align-items:center;gap:5px;';

    // وضعه بجانب زر الطباعة مباشرة
    anchor.parentElement.insertBefore(btn, anchor);

    btn.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var currentEntry = findEntry();
      if (!currentEntry) {
        alert('⚠️ تعذر قراءة القيد من قاعدة البيانات. تأكد من تحديث الصفحة.');
        return;
      }
      openMenu(currentEntry);
    };
  }

  // 4. قائمة الخيارات
  function openMenu(en) {
    var old = G('eeMenu'); if (old) old.remove();

    var overlay = document.createElement('div');
    overlay.id = 'eeMenu';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99998;display:flex;align-items:center;justify-content:center;';

    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#1e293b;border-radius:14px;box-shadow:0 15px 40px rgba(0,0,0,.3);padding:14px;min-width:260px;direction:rtl;font-family:inherit;';
    box.innerHTML =
      '<div style="padding:6px 10px;font-size:.85rem;color:#64748b;border-bottom:1px solid #e2e8f0;margin-bottom:8px;">إدارة القيد: <b>' + (en.ref || en.id) + '</b></div>' +
      '<button type="button" id="mEd" style="width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:8px;display:block;">✏️ تعديل القيد والأسطر</button>' +
      '<button type="button" id="mAdd" style="width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:8px;display:block;">➕ إضافة سطر جديد</button>' +
      '<hr style="margin:8px 0;border:none;border-top:1px solid #e2e8f0;">' +
      '<button type="button" id="mDel" style="width:100%;padding:10px 12px;border:none;background:#fef2f2;cursor:pointer;text-align:right;font-size:.95rem;color:#dc2626;font-weight:bold;border-radius:8px;display:block;">🗑️ حذف القيد نهائياً</button>' +
      '<button type="button" id="mCl" style="width:100%;padding:9px;border:none;background:#f1f5f9;cursor:pointer;border-radius:8px;margin-top:8px;font-weight:bold;color:#475569;">إغلاق</button>';

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.onclick = function (ev) { if (ev.target === overlay) overlay.remove(); };
    G('mEd').onclick = function () { overlay.remove(); openEditor(en, false); };
    G('mAdd').onclick = function () { overlay.remove(); openEditor(en, true); };
    G('mDel').onclick = function () { overlay.remove(); deleteEntry(en); };
    G('mCl').onclick = function () { overlay.remove(); };
  }

  // 5. نافذة تعديل القيد
  function openEditor(en, addRow) {
    var old = G('eeModal'); if (old) old.remove();
    var database = getDB();
    var accounts = (database && database.accounts || []).filter(function (x) { return !x.isGroup && !x.group; });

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
      '<span>✏️ تعديل القيد المحاسبي</span>' +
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
        if (modal.querySelectorAll('.eel').length <= 2) { alert('القيد يحتاج سطرين على الأقل.'); return; }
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
        if (cd && (dv > 0 || cr > 0)) lines.push({ code: cd, debit: dv, credit: cr, memo: mm });
      });

      if (lines.length < 2) { alert('يرجى إدخال سطرين صحيحين.'); return; }
      var td = 0, tc = 0;
      lines.forEach(function (l) { td += l.debit; tc += l.credit; });
      if (Math.abs(td - tc) > 0.005) { alert('القيد غير متوازن!'); return; }

      var liveDB = getDB();
      var target = (liveDB.journal || []).find(function (x) { return String(x.id) === String(en.id); }) || en;
      target.date = G('eDt').value || target.date;
      target.ref = G('eRf').value.trim() || target.ref;
      target.memo = G('eMm').value.trim();
      target.desc = target.memo;
      target.lines = lines;

      saveDatabase(liveDB, 'تم حفظ تعديلات القيد بنجاح');
      modal.remove();
    };
  }

  // 6. حذف القيد
  function deleteEntry(en) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد؟\n\nلا يمكن التراجع عن هذه الخطوة.')) return;
    if (!confirm('⚠️ تأكيد نهائي: سيتم حذف القيد نهائياً!')) return;

    var liveDB = getDB();
    var journal = liveDB.journal || [];
    var idx = journal.findIndex(function (x) { return String(x.id) === String(en.id); });
    if (idx !== -1) {
      journal.splice(idx, 1);
      saveDatabase(liveDB, 'تم حذف القيد بنجاح');
      if (typeof go === 'function') go('journal');
      else location.hash = '#journal';
    }
  }

  // 7. الحفظ المباشر في النظام وإعادة تحميل الواجهة
  function saveDatabase(liveDB, msg) {
    if (typeof save === 'function') {
      save();
    } else if (liveDB && liveDB._lsKey) {
      var k = liveDB._lsKey;
      delete liveDB._lsKey;
      localStorage.setItem(k, JSON.stringify(liveDB));
    }
    if (typeof toast === 'function') toast('✅ ' + msg);
    // تحديث الشاشة فوراً لعرض الأرقام الجديدة
    setTimeout(function () { location.reload(); }, 350);
  }

  setInterval(injectDocButton, 500);
  window.addEventListener('hashchange', function () { setTimeout(injectDocButton, 100); });
  setTimeout(injectDocButton, 200);

  console.log('[EE] ✅ Korvexa entry-editor v10 loaded');
})();
