/* entry-editor.js v12 — الحفظ والمزامنة الفعلية مع محرك Korvexa بدون حذف وهمي */
(function () {
  'use strict';

  function G(i) { return document.getElementById(i); }

  // 1. الوصول المباشر لقاعدة البيانات الحية في Korvexa
  function findLiveTarget(targetId) {
    var res = { dbObj: null, lsKey: null, arr: null, entry: null, isLive: false };

    // فحص المتغيرات الحية في النطاق العام
    var candidates = [];
    if (typeof db !== 'undefined' && db) candidates.push(db);
    if (window.db && candidates.indexOf(window.db) === -1) candidates.push(window.db);

    for (var c = 0; c < candidates.length; c++) {
      var found = scanObject(candidates[c], targetId);
      if (found.entry) {
        res.dbObj = candidates[c];
        res.arr = found.arr;
        res.entry = found.entry;
        res.isLive = true;
        return res;
      }
    }

    // فحص جميع مفاتيح localStorage
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var raw = localStorage.getItem(k);
        if (!raw || raw.indexOf(targetId) === -1) continue;
        var parsed = JSON.parse(raw);
        var foundLS = scanObject(parsed, targetId);
        if (foundLS.entry) {
          res.dbObj = parsed;
          res.lsKey = k;
          res.arr = foundLS.arr;
          res.entry = foundLS.entry;
          return res;
        }
      }
    } catch (e) { console.error('[EE] Read error:', e); }

    return res;
  }

  function scanObject(obj, targetId) {
    if (!obj || typeof obj !== 'object') return { arr: null, entry: null };
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var val = obj[keys[i]];
      if (Array.isArray(val)) {
        var m = val.find(function (x) {
          return x && typeof x === 'object' &&
            (String(x.id) === targetId || String(x.ref) === targetId || String(x.no) === targetId);
        });
        if (m) return { arr: val, entry: m };
      }
    }
    return { arr: null, entry: null };
  }

  function getDocId() {
    var h = decodeURIComponent(location.hash || '');
    if (h.indexOf('#doc=') === -1) return null;
    var raw = h.replace('#doc=', '').split('&')[0];
    var parts = raw.split(':');
    return parts[parts.length - 1];
  }

  // 2. حقن الزر بجانب زر طباعة
  function injectBtn() {
    var docId = getDocId();
    var oldBtn = G('eeBtn');
    if (!docId) { if (oldBtn) oldBtn.remove(); return; }

    var btns = document.querySelectorAll('button');
    var anchor = null;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].offsetParent === null) continue;
      var t = (btns[i].textContent || '').trim();
      if (t.indexOf('طباعة') !== -1 || t.indexOf('PDF') !== -1) { anchor = btns[i]; break; }
    }
    if (!anchor || oldBtn) return;

    var btn = document.createElement('button');
    btn.id = 'eeBtn';
    btn.type = 'button';
    btn.className = anchor.className || 'btn sm';
    btn.innerHTML = '✏️ تعديل / حذف القيد';
    btn.style.cssText = 'background:#f59e0b;color:#fff;border:none;padding:6px 14px;border-radius:8px;cursor:pointer;font-weight:bold;margin-inline-end:8px;display:inline-flex;align-items:center;gap:5px;';
    anchor.parentElement.insertBefore(btn, anchor);

    btn.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var id = getDocId();
      var target = findLiveTarget(id);
      if (!target.entry) { alert('⚠️ لم يتم العثور على بيانات القيد.'); return; }
      openMenu(target);
    };
  }

  // 3. قائمة الإجراءات
  function openMenu(target) {
    var en = target.entry;
    var old = G('eeMenu'); if (old) old.remove();

    var ov = document.createElement('div');
    ov.id = 'eeMenu';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99998;display:flex;align-items:center;justify-content:center;';

    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#1e293b;border-radius:14px;box-shadow:0 15px 40px rgba(0,0,0,.3);padding:14px;min-width:260px;direction:rtl;';
    box.innerHTML =
      '<div style="padding:6px 10px;font-size:.85rem;color:#64748b;border-bottom:1px solid #e2e8f0;margin-bottom:8px;">إدارة القيد: <b>' + (en.ref || en.id) + '</b></div>' +
      '<button type="button" id="mEd" style="width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:8px;display:block;">✏️ تعديل القيد والأسطر</button>' +
      '<button type="button" id="mAdd" style="width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:8px;display:block;">➕ إضافة سطر جديد</button>' +
      '<hr style="margin:8px 0;border:none;border-top:1px solid #e2e8f0;">' +
      '<button type="button" id="mDel" style="width:100%;padding:10px 12px;border:none;background:#fef2f2;cursor:pointer;text-align:right;font-size:.95rem;color:#dc2626;font-weight:bold;border-radius:8px;display:block;">🗑️ حذف القيد نهائياً</button>' +
      '<button type="button" id="mCl" style="width:100%;padding:9px;border:none;background:#f1f5f9;cursor:pointer;border-radius:8px;margin-top:8px;font-weight:bold;color:#475569;">إغلاق</button>';

    ov.appendChild(box);
    document.body.appendChild(ov);

    ov.onclick = function (ev) { if (ev.target === ov) ov.remove(); };
    G('mEd').onclick = function () { ov.remove(); openEditor(target, false); };
    G('mAdd').onclick = function () { ov.remove(); openEditor(target, true); };
    G('mDel').onclick = function () { ov.remove(); deleteEntry(target); };
    G('mCl').onclick = function () { ov.remove(); };
  }

  // 4. نافذة التعديل
  function openEditor(target, addRow) {
    var en = target.entry;
    var dbObj = target.dbObj || {};
    var old = G('eeModal'); if (old) old.remove();

    var accounts = (dbObj.accounts || []).filter(function (x) { return !x.isGroup && !x.group; });

    function buildOptions(selCode) {
      var opts = '<option value="">-- اختر الحساب --</option>';
      var found = false;
      opts += accounts.map(function (x) {
        var s = String(x.code) === String(selCode) ? ' selected' : '';
        if (s) found = true;
        return '<option value="' + x.code + '"' + s + '>' + x.code + ' — ' + x.name + '</option>';
      }).join('');
      if (selCode && !found) opts += '<option value="' + selCode + '" selected>' + selCode + '</option>';
      return opts;
    }

    function buildRow(line) {
      line = line || {};
      var s = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:6px;font-size:.85rem;box-sizing:border-box;';
      var accField = accounts.length
        ? '<select class="ec" style="' + s + '">' + buildOptions(line.code) + '</select>'
        : '<input type="text" class="ec" value="' + (line.code || '') + '" style="' + s + '">';
      return '<tr class="eel">' +
        '<td style="padding:4px;">' + accField + '</td>' +
        '<td style="padding:4px;width:110px;"><input type="number" class="edv" value="' + (line.debit || '') + '" step="0.01" style="' + s + '"></td>' +
        '<td style="padding:4px;width:110px;"><input type="number" class="ecr" value="' + (line.credit || '') + '" step="0.01" style="' + s + '"></td>' +
        '<td style="padding:4px;"><input type="text" class="em" value="' + (line.memo || '') + '" style="' + s + '"></td>' +
        '<td style="padding:4px;text-align:center;"><button type="button" class="erm" style="color:#ef4444;background:none;border:none;font-size:1.1rem;font-weight:bold;cursor:pointer;">✖</button></td>' +
        '</tr>';
    }

    var modal = document.createElement('div');
    modal.id = 'eeModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;color:#111;width:100%;max-width:760px;border-radius:16px;padding:24px;margin:auto;box-shadow:0 20px 50px rgba(0,0,0,.35);">' +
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

    function calc() {
      var d = 0, c = 0;
      modal.querySelectorAll('.edv').forEach(function (i) { d += Number(i.value || 0); });
      modal.querySelectorAll('.ecr').forEach(function (i) { c += Number(i.value || 0); });
      var ok = Math.abs(d - c) < 0.005 && d > 0;
      var el = G('eBl');
      el.style.background = ok ? '#f0fdf4' : '#fef2f2';
      el.style.color = ok ? '#15803d' : '#dc2626';
      el.innerHTML = ok ? ('✅ متوازن: ' + d.toFixed(2) + ' = ' + c.toFixed(2)) : ('⚠️ غير متوازن — الفرق: ' + (d - c).toFixed(2));
      G('eSv').disabled = !ok;
      G('eSv').style.opacity = ok ? '1' : '0.5';
    }

    modal.addEventListener('input', calc);
    modal.addEventListener('change', calc);

    G('eBd').addEventListener('click', function (ev) {
      if (ev.target.classList.contains('erm')) {
        if (modal.querySelectorAll('.eel').length <= 2) { alert('القيد يحتاج سطرين على الأقل.'); return; }
        ev.target.closest('tr').remove();
        calc();
      }
    });

    G('eAd').onclick = function () { G('eBd').insertAdjacentHTML('beforeend', buildRow()); calc(); };
    G('eCl').onclick = function () { modal.remove(); };
    G('eTopCl').onclick = function () { modal.remove(); };

    calc();
    if (addRow) G('eAd').click();

    G('eSv').onclick = function () {
      var lines = [];
      modal.querySelectorAll('.eel').forEach(function (r) {
        var cd = r.querySelector('.ec').value.trim();
        var dv = Number(r.querySelector('.edv').value || 0);
        var cr = Number(r.querySelector('.ecr').value || 0);
        var mm = r.querySelector('.em').value.trim();
        if (cd && (dv > 0 || cr > 0)) lines.push({ code: cd, debit: dv, credit: cr, memo: mm });
      });

      if (lines.length < 2) { alert('يرجى إدخال سطرين صحيحين.'); return; }
      var td = 0, tc = 0;
      lines.forEach(function (l) { td += l.debit; tc += l.credit; });
      if (Math.abs(td - tc) > 0.005) { alert('القيد غير متوازن!'); return; }

      en.date = G('eDt').value || en.date;
      en.ref = G('eRf').value.trim() || en.ref;
      en.memo = G('eMm').value.trim();
      en.desc = en.memo;
      en.lines = lines;
      en.updatedAt = new Date().toISOString();

      commitToKorvexa(target, 'تم حفظ تعديلات القيد نهائياً');
      modal.remove();
    };
  }

  // 5. الحذف النهائي
  function deleteEntry(target) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد؟\n\nلا يمكن التراجع عن هذه الخطوة.')) return;
    if (!confirm('⚠️ تأكيد نهائي: سيتم الحذف نهائياً!')) return;

    var idx = target.arr.indexOf(target.entry);
    if (idx !== -1) {
      target.arr.splice(idx, 1);
      commitToKorvexa(target, 'تم حذف القيد نهائياً');
      if (typeof go === 'function') go('journal');
      else location.hash = '#journal';
    }
  }

  // 6. المزامنة والحفظ الفعلي في Korvexa (محلياً + سحابياً)
  function commitToKorvexa(target, msg) {
    // 1. إذا كان المتغير db الحي متاحاً في النطاق العام
    if (typeof db !== 'undefined' && db) {
      if (!target.isLive && target.lsKey) {
        // نسخ التعديل لكائن db الحي في الذاكرة قبل استدعاء save()
        Object.assign(db, target.dbObj);
      }
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
    }

    // 2. تحديث localStorage مباشرة وإرسال حدث storage لإجبار التطبيق على قراءته
    if (target.lsKey && target.dbObj) {
      target.dbObj.updatedAt = new Date().toISOString();
      var jsonStr = JSON.stringify(target.dbObj);
      localStorage.setItem(target.lsKey, jsonStr);
      try {
        window.dispatchEvent(new StorageEvent('storage', { key: target.lsKey, newValue: jsonStr }));
      } catch (e) {}
    }

    // 3. تحديث عرض المستند أو دفتر اليومية بدون عمل Reload يسحب النسخة السحابية القديمة
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    if (typeof toast === 'function') toast('✅ ' + msg);
  }

  setInterval(injectBtn, 500);
  window.addEventListener('hashchange', function () { setTimeout(injectBtn, 100); });
  setTimeout(injectBtn, 200);

  console.log('[EE] ✅ Korvexa entry-editor v12 loaded');
})();
