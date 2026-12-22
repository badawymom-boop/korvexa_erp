/* entry-editor.js v7 — إصلاح الظهور وتفعيل الوظائف بالكامل */
(function () {
  'use strict';

  function G(i) { return document.getElementById(i); }
  function arr() { return (typeof db !== 'undefined' && (db.journal || db.entries)) || []; }

  // 1. البحث المرن عن القيد أو المستند الحالي
  function findEntry() {
    var h = decodeURIComponent(location.hash || '');
    if (!h || h.indexOf('doc=') === -1) return null;

    var raw = h.split('doc=')[1].split('&')[0];
    var p = raw.split(':');
    var id = p[p.length - 1];
    var kind = (p.length >= 2) ? p[p.length - 2] : '';
    var a = arr();

    // البحث المباشر في القيود
    var e = a.find(function (x) {
      return String(x.id) === id || String(x.ref || '') === id || String(x.no || '') === id;
    });
    if (e) return e;

    // البحث في الأصول الثابتة
    if ((kind === 'ast' || raw.indexOf('ast') !== -1) && typeof db !== 'undefined' && db.assets) {
      var ast = (db.assets || []).find(function (x) { return String(x.id) === id || String(x.code) === id; });
      if (ast) {
        e = a.find(function (x) { return x.src === 'ast' && (String(x.ref) === String(ast.code) || String(x.ref) === String(ast.id)); })
          || a.find(function (x) { return String(x.ref) === String(ast.code); })
          || a.find(function (x) { return (x.memo || '').indexOf(ast.name) !== -1; });
        if (e) return e;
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

    // البحث في السندات المخزنية أو النقدية
    if (typeof db !== 'undefined' && (db.vouchers || db.stockVouchers)) {
      var vList = (db.vouchers || []).concat(db.stockVouchers || []);
      var v = vList.find(function (x) { return String(x.id) === id || String(x.no || '') === id; });
      if (v) {
        var r = String(v.code || v.no || v.id);
        e = a.find(function (x) { return String(x.ref) === r || (x.memo || '').indexOf(r) !== -1; });
        if (e) return e;
      }
    }

    // البحث في الفواتير
    if (typeof db !== 'undefined' && db.invoices) {
      var iv = (db.invoices || []).find(function (x) { return String(x.id) === id || String(x.no || '') === id; });
      if (iv) {
        var r2 = String(iv.no || iv.id);
        e = a.find(function (x) { return String(x.ref) === r2 || (x.memo || '').indexOf(r2) !== -1; });
        if (e) return e;
      }
    }

    // بحث تقريبي أخير
    return a.find(function (x) {
      return String(x.id || '').indexOf(id) !== -1 || String(x.ref || '').indexOf(id) !== -1;
    }) || null;
  }

  // 2. حقن الزر في المكان المناسب مع بدائل ذكية لضمان الظهور
  function injectButton() {
    var e = findEntry();
    var existingBtn = G('eeBtn');

    if (!e) {
      if (existingBtn) existingBtn.remove();
      return;
    }

    // التحقق من الصلاحيات (مع السماح إذا لم يكن متغير session معرفاً)
    if (typeof session !== 'undefined' && session && session.role && session.role !== 'admin') return;

    // تحديث البيانات المرتبطة بالزر إذا كان موجوداً بالفعل
    if (existingBtn) {
      existingBtn.onclick = function (ev) { ev.stopPropagation(); openMenu(e); };
      return;
    }

    // البحث عن زر الطباعة أو أي زر إجراءات مجاور
    var buttons = document.querySelectorAll('button, a.btn');
    var anchor = null;
    for (var i = 0; i < buttons.length; i++) {
      var txt = (buttons[i].textContent || '').trim();
      if (txt.indexOf('طباعة') !== -1 || txt.indexOf('PDF') !== -1 || txt.indexOf('رجوع') !== -1 || txt.indexOf('عودة') !== -1) {
        anchor = buttons[i];
        break;
      }
    }

    var btn = document.createElement('button');
    btn.id = 'eeBtn';
    btn.type = 'button';
    btn.className = 'btn sm';
    btn.innerHTML = '✏️ تعديل / حذف القيد';

    if (anchor && anchor.parentElement) {
      btn.style.cssText = 'background:#2563eb;color:#fff;border:none;padding:6px 14px;border-radius:8px;cursor:pointer;font-weight:bold;margin-inline-start:8px;display:inline-flex;align-items:center;gap:5px;z-index:100;';
      anchor.parentElement.insertBefore(btn, anchor.nextSibling);
    } else {
      // حل بديل: زر عائم في أعلى الصفحة إذا لم يُعثر على شريط الأزرار
      btn.style.cssText = 'position:fixed;top:75px;left:20px;background:#2563eb;color:#fff;border:none;padding:10px 16px;border-radius:10px;box-shadow:0 4px 15px rgba(37,99,235,.4);cursor:pointer;font-weight:bold;z-index:9999;';
      document.body.appendChild(btn);
    }

    btn.onclick = function (ev) {
      ev.stopPropagation();
      openMenu(e);
    };
  }

  // 3. القائمة المنبثقة للخيارات
  function openMenu(en) {
    var old = G('eeMenu'); if (old) old.remove();

    var overlay = document.createElement('div');
    overlay.id = 'eeMenu';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.3);z-index:99998;display:flex;align-items:flex-start;justify-content:center;padding-top:120px;';

    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#1e293b;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:10px;min-width:240px;direction:rtl;';
    box.innerHTML =
      '<div style="padding:6px 10px;font-size:.8rem;color:#64748b;border-bottom:1px solid #f1f5f9;margin-bottom:6px;">إجراءات القيد: <b>' + (en.ref || en.id) + '</b></div>' +
      '<button type="button" id="mEd" style="width:100%;padding:10px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:6px;">✏️ تعديل بيانات القيد</button>' +
      '<button type="button" id="mAdd" style="width:100%;padding:10px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;border-radius:6px;">➕ إضافة سطر جديد</button>' +
      '<hr style="margin:6px 0;border:none;border-top:1px solid #e2e8f0;">' +
      '<button type="button" id="mDel" style="width:100%;padding:10px;border:none;background:none;cursor:pointer;text-align:right;font-size:.95rem;color:#ef4444;font-weight:bold;border-radius:6px;">🗑️ حذف القيد نهائياً</button>' +
      '<button type="button" id="mCl" style="width:100%;padding:8px;border:none;background:#f1f5f9;cursor:pointer;border-radius:8px;margin-top:6px;font-weight:bold;">إغلاق</button>';

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.onclick = function (ev) { if (ev.target === overlay) overlay.remove(); };
    G('mEd').onclick = function () { overlay.remove(); openEditor(en.id, false, en); };
    G('mAdd').onclick = function () { overlay.remove(); openEditor(en.id, true, en); };
    G('mDel').onclick = function () { overlay.remove(); deleteEntry(en); };
    G('mCl').onclick = function () { overlay.remove(); };
  }

  // 4. نافذة التعديل والحفظ
  function openEditor(id, addRow, entryObj) {
    var en = entryObj || arr().find(function (x) { return String(x.id) === String(id); });
    if (!en) { alert('لم يتم العثور على بيانات القيد!'); return; }

    var old = G('eeModal'); if (old) old.remove();
    var ac = (typeof db !== 'undefined' && db.accounts || []).filter(function (x) { return !x.isGroup && !x.group; });

    function buildOptions(selectedCode) {
      var opts = '<option value="">-- اختر الحساب --</option>';
      opts += ac.map(function (x) {
        var sel = String(x.code) === String(selectedCode) ? ' selected' : '';
        return '<option value="' + x.code + '"' + sel + '>' + x.code + ' — ' + x.name + '</option>';
      }).join('');
      return opts;
    }

    function buildRow(line) {
      line = line || {};
      var inpStyle = 'width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:6px;font-size:.85rem;box-sizing:border-box;';
      return '<tr class="eel">' +
        '<td style="padding:4px;"><select class="ec" style="' + inpStyle + '">' + buildOptions(line.code) + '</select></td>' +
        '<td style="padding:4px;width:110px;"><input type="number" class="edv" value="' + (line.debit || '') + '" step="0.01" placeholder="0.00" style="' + inpStyle + '"></td>' +
        '<td style="padding:4px;width:110px;"><input type="number" class="ecr" value="' + (line.credit || '') + '" step="0.01" placeholder="0.00" style="' + inpStyle + '"></td>' +
        '<td style="padding:4px;"><input type="text" class="em" value="' + (line.memo || '') + '" placeholder="بيان السطر" style="' + inpStyle + '"></td>' +
        '<td style="padding:4px;text-align:center;"><button type="button" class="erm" title="حذف السطر" style="color:#ef4444;background:none;border:none;font-size:1.1rem;font-weight:bold;cursor:pointer;">✖</button></td>' +
        '</tr>';
    }

    var modal = document.createElement('div');
    modal.id = 'eeModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;direction:rtl;';

    modal.innerHTML =
      '<div style="background:#fff;color:#111;width:100%;max-width:740px;border-radius:16px;padding:24px;margin:auto;box-shadow:0 20px 50px rgba(0,0,0,.3);">' +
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
      '<button type="button" id="eCl" style="flex:1;padding:12px;background:#f1f5f9;color:#334155;border:none;border-radius:10px;cursor:pointer;font-weight:bold;">إلغاء</button>' +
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
          alert('القيد المحاسبي يجب أن يحتوي على سطرين على الأقل.');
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

    // تنفيذ الحفظ وتحديث الواجهة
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
        syncAndRefresh('تم تعديل بيانات الأصل بنجاح');
        modal.remove();
        return;
      }

      en.date = G('eDt').value || en.date;
      en.ref = G('eRf').value.trim() || en.ref;
      en.memo = G('eMm').value.trim();
      en.desc = en.memo;
      en.lines = lines;

      syncAndRefresh('تم حفظ تعديلات القيد بنجاح');
      modal.remove();
    };
  }

  // 5. الحذف مع التأكيد المزدوج
  function deleteEntry(en) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا القيد/الأصل؟\n\nلا يمكن التراجع عن هذه الخطوة.')) return;
    if (!confirm('⚠️ تأكيد نهائي: سيتم حذف السجل من النظام بالكامل!')) return;

    if (en._fallback && en._asset) {
      var idx = (db.assets || []).findIndex(function (x) { return String(x.id) === String(en._asset.id); });
      if (idx !== -1) db.assets.splice(idx, 1);
      syncAndRefresh('تم حذف الأصل بنجاح');
      if (typeof go === 'function') go('journal');
      return;
    }

    var a = arr();
    var idx2 = a.findIndex(function (x) { return String(x.id) === String(en.id); });
    if (idx2 !== -1) {
      a.splice(idx2, 1);
      syncAndRefresh('تم حذف القيد بنجاح');
      if (typeof go === 'function') go('journal');
    } else {
      alert('تعذر العثور على القيد لحذفه.');
    }
  }

  // 6. دالة موحدة للحفظ وإعادة رسم الصفحة الحالية فوراً
  function syncAndRefresh(msg) {
    if (typeof save === 'function') save();
    if (typeof renderAll === 'function') renderAll();
    // إجبار الصفحة على إعادة قراءة الـ hash لتحديث عرض المستند المفتوح حالياً
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    if (typeof toast === 'function') toast('✅ ' + msg);
  }

  // تشغيل المراقبة الفورية للـ DOM والروابط
  var observer = new MutationObserver(function () { injectButton(); });
  observer.observe(document.body || document.documentElement, { childList: true, subtree: true });

  window.addEventListener('hashchange', function () { setTimeout(injectButton, 150); });
  setInterval(injectButton, 1000);
  setTimeout(injectButton, 300);

  console.log('[EE] ✅ entry-editor v7 loaded and active');
})();
