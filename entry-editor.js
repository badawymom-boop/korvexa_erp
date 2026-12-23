/* entry-editor.js v14 — تصميم بطاقات القيود الاحترافي (Daftra Style) + حفظ وحذف فعلي في Korvexa */
(function () {
  'use strict';

  function G(i) { return document.getElementById(i); }

  // 1. حقن التنسيقات (CSS) لتطابق التصميم المطلوب بدقة
  function injectStyles() {
    if (G('eeDaftraStyles')) return;
    var st = document.createElement('style');
    st.id = 'eeDaftraStyles';
    st.textContent = `
      .ee-cards-wrap { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; direction: rtl; }
      .ee-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 14px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        transition: all 0.18s ease;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03);
      }
      .ee-card:hover {
        border-color: #cbd5e1;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.07);
      }
      .ee-card-right { flex: 1.4; min-width: 220px; text-align: right; }
      .ee-card-meta { font-size: 0.78rem; color: #0284c7; font-weight: 600; margin-bottom: 4px; }
      .ee-card-title { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin-bottom: 4px; line-height: 1.4; }
      .ee-card-user { font-size: 0.76rem; color: #64748b; display: flex; align-items: center; gap: 5px; }

      .ee-card-center {
        flex: 1.5;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ee-acc-pill {
        background: #f1f5f9;
        color: #334155;
        padding: 5px 12px;
        border-radius: 6px;
        font-size: 0.84rem;
        font-weight: 600;
        border: 1px solid #e2e8f0;
      }
      .ee-arrow { color: #64748b; font-size: 1rem; font-weight: bold; }

      .ee-card-left {
        display: flex;
        align-items: center;
        gap: 14px;
        justify-content: flex-end;
        min-width: 150px;
      }
      .ee-amount-box { text-align: left; }
      .ee-amount { font-size: 0.96rem; font-weight: 800; color: #0f172a; }
      .ee-type { font-size: 0.78rem; color: #64748b; margin-top: 2px; }

      .ee-dots-btn {
        width: 34px;
        height: 30px;
        background: #e2e8f0;
        color: #334155;
        border: none;
        border-radius: 6px;
        font-size: 1.15rem;
        font-weight: bold;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        letter-spacing: 1px;
        transition: background 0.15s;
      }
      .ee-dots-btn:hover { background: #cbd5e1; color: #0f172a; }

      .ee-dropdown {
        position: fixed;
        z-index: 99999;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.18);
        padding: 6px;
        min-width: 195px;
        direction: rtl;
      }
      .ee-drop-item {
        width: 100%;
        padding: 9px 12px;
        border: none;
        background: none;
        cursor: pointer;
        text-align: right;
        font-size: 0.88rem;
        font-weight: 600;
        border-radius: 7px;
        display: flex;
        align-items: center;
        gap: 9px;
        transition: background 0.12s;
      }
      .ee-drop-item:hover { background: #f8fafc; }
      .ee-drop-sep { margin: 5px 0; border: none; border-top: 1px solid #f1f5f9; }
      @media (max-width: 768px) {
        .ee-card { flex-direction: column; align-items: stretch; }
        .ee-card-center { justify-content: flex-start; }
        .ee-card-left { justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 8px; }
      }
    `;
    document.head.appendChild(st);
  }

  // 2. جلب البيانات الحية والمحلية
  function getLiveDB() {
    var result = { dbObj: null, lsKey: null, isLive: false };
    if (typeof db !== 'undefined' && db && typeof db === 'object') {
      result.dbObj = db;
      result.isLive = true;
    } else if (window.db && typeof window.db === 'object') {
      result.dbObj = window.db;
      result.isLive = true;
    }

    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var raw = localStorage.getItem(k);
        if (raw && raw.indexOf('"journal"') !== -1 && raw.indexOf('"accounts"') !== -1) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.journal)) {
            result.lsKey = k;
            if (!result.dbObj) result.dbObj = parsed;
            break;
          }
        }
      }
    } catch (e) {}

    return result;
  }

  function getAccName(dbObj, code) {
    if (!dbObj || !dbObj.accounts) return code;
    var acc = dbObj.accounts.find(function (a) { return String(a.code) === String(code); });
    return acc ? acc.name : code;
  }

  // 3. تحويل جدول دفتر اليومية إلى بطاقات احترافية
  function renderJournalCards() {
    injectStyles();
    var live = getLiveDB();
    var dbObj = live.dbObj;
    if (!dbObj) return;

    var tables = document.querySelectorAll('table');
    tables.forEach(function (tbl) {
      // البحث عن جدول دفتر اليومية
      var thead = tbl.querySelector('thead');
      var hTxt = thead ? thead.textContent : '';
      if (hTxt.indexOf('مدين') === -1 || hTxt.indexOf('دائن') === -1 || hTxt.indexOf('المرجع') === -1) return;

      var container = tbl.parentElement;
      if (!container) return;

      // التأكد أن الجدول مرئي أو حاويته مرئية
      if (container.offsetParent === null) return;

      var journal = dbObj.journal || dbObj.entries || [];
      var wrap = container.querySelector('.ee-cards-wrap');

      // إذا كان الجدول فارغاً (لا توجد قيود مطابقة للفلتر) نخفي البطاقات ونظهر رسالة الجدول
      var tbodyRows = tbl.querySelectorAll('tbody tr');
      var hasNoDataMsg = tbodyRows.length === 1 && (tbodyRows[0].textContent || '').indexOf('لا قيود') !== -1;

      if (!journal.length || hasNoDataMsg) {
        tbl.style.display = '';
        if (wrap) wrap.remove();
        return;
      }

      // إخفاء الجدول التقليدي وإظهار تصميم البطاقات
      tbl.style.display = 'none';

      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'ee-cards-wrap';
        container.insertBefore(wrap, tbl);
      }

      // منع إعادة البناء المتكررة إذا لم تتغير البيانات
      var sig = journal.length + '_' + (journal[0] ? (journal[0].id + '_' + (journal[0].updatedAt || '')) : '');
      if (wrap.dataset.sig === sig && wrap.children.length > 0) return;
      wrap.dataset.sig = sig;
      wrap.innerHTML = '';

      // قراءة الفلاتر الحالية من الشاشة إن وجدت لتطبيقها على البطاقات
      var searchInput = container.parentElement ? container.parentElement.querySelector('input[placeholder*="مرجع"], input[type="search"], input[type="text"]') : null;
      var q = searchInput ? (searchInput.value || '').trim().toLowerCase() : '';

      journal.forEach(function (en) {
        var lines = en.lines || [];
        var debits = [];
        var credits = [];
        var total = 0;

        lines.forEach(function (l) {
          var name = getAccName(dbObj, l.code);
          if (Number(l.debit || 0) > 0) {
            if (debits.indexOf(name) === -1) debits.push(name);
            total += Number(l.debit || 0);
          }
          if (Number(l.credit || 0) > 0) {
            if (credits.indexOf(name) === -1) credits.push(name);
          }
        });

        var leftAcc = debits.length ? debits.join(' ، ') : '—';
        var rightAcc = credits.length ? credits.join(' ، ') : '—';
        var title = en.memo || en.desc || 'قيد يومية';
        var refStr = en.ref || en.id || '';
        var dateStr = en.date || '';
        var userStr = en.user || en.by || (typeof session !== 'undefined' && session && session.name) || 'النظام';
        var isAuto = en.src && en.src !== 'manual';

        if (q) {
          var hay = (title + ' ' + refStr + ' ' + leftAcc + ' ' + rightAcc + ' ' + dateStr).toLowerCase();
          if (hay.indexOf(q) === -1) return;
        }

        var card = document.createElement('div');
        card.className = 'ee-card';

        card.innerHTML =
          '<div class="ee-card-right">' +
            '<div class="ee-card-meta">' + dateStr + (refStr ? ' - #' + refStr : '') + '</div>' +
            '<div class="ee-card-title">' + title + '</div>' +
            '<div class="ee-card-user">👤 بواسطة: ' + userStr + '</div>' +
          '</div>' +
          '<div class="ee-card-center">' +
            '<span class="ee-acc-pill">' + leftAcc + '</span>' +
            '<span class="ee-arrow">⬅</span>' +
            '<span class="ee-acc-pill">' + rightAcc + '</span>' +
          '</div>' +
          '<div class="ee-card-left">' +
            '<div class="ee-amount-box">' +
              '<div class="ee-amount">' + total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ج.م</div>' +
              '<div class="ee-type">' + (isAuto ? 'آلي' : 'يدوي') + '</div>' +
            '</div>' +
            '<button type="button" class="ee-dots-btn" title="خيارات القيد">•••</button>' +
          '</div>';

        // فتح التفاصيل عند الضغط على البطاقة نفسها
        card.onclick = function (ev) {
          if (ev.target.closest('.ee-dots-btn')) return;
          openViewModal(dbObj, en, false);
        };

        // زر الثلاث نقاط الأفقية (•••)
        var dotsBtn = card.querySelector('.ee-dots-btn');
        dotsBtn.onclick = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          openCardMenu(dotsBtn, getLiveDB(), en);
        };

        wrap.appendChild(card);
      });
    });
  }

  // 4. القائمة المنسدلة لزر الثلاث نقاط بنفس الترتيب والألوان المطلوبة
  function openCardMenu(btn, live, en) {
    var old = G('eeDotsMenu'); if (old) old.remove();

    var rect = btn.getBoundingClientRect();
    var menu = document.createElement('div');
    menu.id = 'eeDotsMenu';
    menu.className = 'ee-dropdown';

    var topPos = Math.min(rect.bottom + 6, window.innerHeight - 360);
    var leftPos = Math.max(rect.left, 14);
    menu.style.top = topPos + 'px';
    menu.style.left = leftPos + 'px';

    menu.innerHTML =
      '<button type="button" id="mView" class="ee-drop-item" style="color:#059669;">👁️ عرض</button>' +
      '<button type="button" id="mAdd" class="ee-drop-item" style="color:#0284c7;">➕ إضافة سطر</button>' +
      '<button type="button" id="mEdit" class="ee-drop-item" style="color:#2563eb;">✏️ تعديل</button>' +
      '<button type="button" id="mDel" class="ee-drop-item" style="color:#dc2626;">🗑️ حذف</button>' +
      '<hr class="ee-drop-sep">' +
      '<button type="button" id="mSrc" class="ee-drop-item" style="color:#334155;">📄 عرض المصدر / الإذن</button>' +
      '<button type="button" id="mDup" class="ee-drop-item" style="color:#334155;">📋 نسخ القيد</button>' +
      '<button type="button" id="mRev" class="ee-drop-item" style="color:#334155;">🔄 قيد عكسي</button>' +
      '<button type="button" id="mPrt" class="ee-drop-item" style="color:#334155;">🖨️ طباعة / PDF</button>';

    document.body.appendChild(menu);

    setTimeout(function () {
      document.addEventListener('click', function closeHandler(ev) {
        if (!menu.contains(ev.target) && ev.target !== btn) {
          menu.remove();
          document.removeEventListener('click', closeHandler);
        }
      });
    }, 10);

    // 1. عرض
    G('mView').onclick = function () { menu.remove(); openViewModal(live.dbObj, en, false); };
    // 2. إضافة سطر
    G('mAdd').onclick = function () { menu.remove(); openEditorModal(live, en, true); };
    // 3. تعديل
    G('mEdit').onclick = function () { menu.remove(); openEditorModal(live, en, false); };
    // 4. حذف
    G('mDel').onclick = function () {
      menu.remove();
      if (!confirm('⚠️ هل أنت متأكد من حذف القيد (' + (en.ref || en.id) + ')؟')) return;
      if (!confirm('⚠️ تأكيد نهائي: سيتم الحذف نهائياً من الدفاتر والسحابة!')) return;

      var jArr = live.dbObj.journal || [];
      var idx = jArr.findIndex(function (x) { return String(x.id) === String(en.id); });
      if (idx !== -1) {
        jArr.splice(idx, 1);
        persistToKorvexa(live, 'تم حذف القيد نهائياً');
      }
    };
    // 5. عرض المصدر / الإذن المخزني
    G('mSrc').onclick = function () { menu.remove(); openSourceVoucherModal(live, en); };
    // 6. نسخ القيد
    G('mDup').onclick = function () {
      menu.remove();
      var copy = JSON.parse(JSON.stringify(en));
      copy.id = 'jr_' + Date.now().toString(36);
      copy.date = new Date().toISOString().slice(0, 10);
      copy.ref = (en.ref || '') + '-نسخة';
      copy.memo = (en.memo || '') + ' (نسخة)';
      copy.updatedAt = new Date().toISOString();
      (live.dbObj.journal || []).unshift(copy);
      persistToKorvexa(live, 'تم نسخ القيد بنجاح');
    };
    // 7. قيد عكسي
    G('mRev').onclick = function () {
      menu.remove();
      if (!confirm('هل تريد إنشاء قيد عكسي لإلغاء أثر هذا القيد محاسبياً؟')) return;
      var rev = JSON.parse(JSON.stringify(en));
      rev.id = 'rev_' + Date.now().toString(36);
      rev.date = new Date().toISOString().slice(0, 10);
      rev.ref = 'REV-' + (en.ref || en.id);
      rev.memo = 'عكس قيد: ' + (en.memo || en.ref || '');
      rev.updatedAt = new Date().toISOString();
      rev.lines = (en.lines || []).map(function (l) {
        return { code: l.code, debit: Number(l.credit || 0), credit: Number(l.debit || 0), memo: 'عكس: ' + (l.memo || '') };
      });
      (live.dbObj.journal || []).unshift(rev);
      persistToKorvexa(live, 'تم إنشاء القيد العكسي بنجاح');
    };
    // 8. طباعة
    G('mPrt').onclick = function () { menu.remove(); openViewModal(live.dbObj, en, true); };
  }

  // 5. نافذة عرض القيد
  function openViewModal(dbObj, en, autoPrint) {
    var old = G('eeModal'); if (old) old.remove();
    var rowsHtml = (en.lines || []).map(function (l) {
      return '<tr style="border-bottom:1px solid #e2e8f0;">' +
        '<td style="padding:9px;">' + l.code + ' — ' + getAccName(dbObj, l.code) + '</td>' +
        '<td style="padding:9px;color:#15803d;font-weight:bold;">' + (Number(l.debit || 0) ? Number(l.debit).toFixed(2) : '—') + '</td>' +
        '<td style="padding:9px;color:#b91c1c;font-weight:bold;">' + (Number(l.credit || 0) ? Number(l.credit).toFixed(2) : '—') + '</td>' +
        '<td style="padding:9px;">' + (l.memo || '') + '</td></tr>';
    }).join('');

    var modal = document.createElement('div');
    modal.id = 'eeModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;color:#111;width:100%;max-width:680px;border-radius:16px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.35);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #e2e8f0;padding-bottom:12px;margin-bottom:14px;">' +
      '<h3 style="margin:0;color:#0f172a;">📄 قيد يومية #' + (en.ref || en.id) + '</h3>' +
      '<button type="button" id="vCl" style="background:none;border:none;font-size:1.3rem;cursor:pointer;">✖</button></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;background:#f8fafc;padding:12px;border-radius:10px;margin-bottom:14px;font-size:.88rem;">' +
      '<div><b>التاريخ:</b> ' + (en.date || '—') + '</div>' +
      '<div><b>المرجع:</b> ' + (en.ref || '—') + '</div>' +
      '<div><b>المصدر:</b> ' + (en.src || 'يدوي') + '</div>' +
      '<div style="grid-column:1/-1;"><b>البيان:</b> ' + (en.memo || en.desc || '—') + '</div></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.88rem;margin-bottom:16px;">' +
      '<thead><tr style="background:#f1f5f9;"><th style="padding:8px;text-align:right;">الحساب</th><th style="padding:8px;text-align:right;">مدين</th><th style="padding:8px;text-align:right;">دائن</th><th style="padding:8px;text-align:right;">البيان</th></tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody></table>' +
      '<div style="display:flex;gap:10px;">' +
      '<button type="button" id="vPrt" style="flex:1;padding:10px;background:#2563eb;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">🖨️ طباعة / PDF</button>' +
      '<button type="button" id="vEd" style="flex:1;padding:10px;background:#0284c7;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">✏️ تعديل القيد</button>' +
      '<button type="button" id="vCl2" style="padding:10px 18px;background:#f1f5f9;border:none;border-radius:8px;cursor:pointer;font-weight:bold;">إغلاق</button>' +
      '</div></div>';

    document.body.appendChild(modal);
    G('vCl').onclick = function () { modal.remove(); };
    G('vCl2').onclick = function () { modal.remove(); };
    G('vEd').onclick = function () { modal.remove(); openEditorModal(getLiveDB(), en, false); };
    G('vPrt').onclick = function () { window.print(); };
    if (autoPrint) setTimeout(function () { window.print(); }, 250);
  }

  // 6. نافذة عرض/تعديل/حذف المصدر (الإذن المخزني أو الفاتورة)
  function openSourceVoucherModal(live, en) {
    var dbObj = live.dbObj;
    var ref = String(en.ref || '');
    var vouchers = (dbObj.stockVouchers || []).concat(dbObj.vouchers || []);
    var vch = vouchers.find(function (v) {
      return String(v.no || '') === ref || String(v.code || '') === ref || String(v.id || '') === ref || (v.no && ref.indexOf(String(v.no)) !== -1);
    });

    if (!vch) {
      // إذا لم يكن إذناً مخزنياً، افتح شاشة المستند الأصلية في Korvexa إن وجدت
      if (en.id) {
        location.hash = '#doc=jr:' + (en.src || 'sto') + ':' + en.id;
        return;
      }
      alert('ℹ️ هذا القيد غير مرتبط بإذن مخزني مستقل.');
      return;
    }

    var old = G('eeModal'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'eeModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;';
    modal.innerHTML =
      '<div style="background:#fff;color:#111;width:100%;max-width:560px;border-radius:16px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.35);">' +
      '<h3 style="margin:0 0 14px;color:#0f172a;">🧾 الإذن المخزني المرتبط #' + (vch.no || vch.code || vch.id) + '</h3>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">' +
      '<label style="font-size:.85rem;">التاريخ<input type="date" id="vDt" value="' + (vch.date || '') + '" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<label style="font-size:.85rem;">النوع<input type="text" value="' + (vch.type || 'إذن مخزني') + '" disabled style="width:100%;padding:8px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '</div>' +
      '<label style="display:block;margin-bottom:14px;font-size:.85rem;">بيان الإذن<input type="text" id="vMm" value="' + (vch.note || vch.memo || '') + '" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></label>' +
      '<div style="display:flex;gap:8px;">' +
      '<button type="button" id="vSv" style="flex:2;padding:10px;background:#2563eb;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">💾 حفظ التعديل</button>' +
      '<button type="button" id="vDl" style="flex:1;padding:10px;background:#dc2626;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">🗑️ حذف الإذن</button>' +
      '<button type="button" id="vEx" style="padding:10px 14px;background:#f1f5f9;border:none;border-radius:8px;cursor:pointer;">إغلاق</button>' +
      '</div></div>';

    document.body.appendChild(modal);
    G('vEx').onclick = function () { modal.remove(); };
    G('vSv').onclick = function () {
      vch.date = G('vDt').value || vch.date;
      vch.note = G('vMm').value.trim();
      vch.memo = vch.note;
      persistToKorvexa(live, 'تم تعديل الإذن المخزني');
      modal.remove();
    };
    G('vDl').onclick = function () {
      if (!confirm('⚠️ هل تريد حذف هذا الإذن المخزني نهائياً؟')) return;
      ['stockVouchers', 'vouchers'].forEach(function (k) {
        if (Array.isArray(dbObj[k])) {
          var i = dbObj[k].findIndex(function (x) { return String(x.id) === String(vch.id); });
          if (i !== -1) dbObj[k].splice(i, 1);
        }
      });
      persistToKorvexa(live, 'تم حذف الإذن المخزني');
      modal.remove();
    };
  }

  // 7. نافذة التعديل وإضافة الأسطر
  function openEditorModal(live, en, addRow) {
    var dbObj = live.dbObj || {};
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

      var targetEntry = (live.dbObj.journal || []).find(function (x) { return String(x.id) === String(en.id); }) || en;
      targetEntry.date = G('eDt').value || targetEntry.date;
      targetEntry.ref = G('eRf').value.trim() || targetEntry.ref;
      targetEntry.memo = G('eMm').value.trim();
      targetEntry.desc = targetEntry.memo;
      targetEntry.lines = lines;
      targetEntry.updatedAt = new Date().toISOString();

      persistToKorvexa(live, 'تم حفظ تعديلات القيد نهائياً');
      modal.remove();
    };
  }

  // 8. الحفظ الفعلي وإجبار Korvexa على التحديث
  function persistToKorvexa(live, msg) {
    if (live.lsKey && live.dbObj) {
      live.dbObj.updatedAt = new Date().toISOString();
      localStorage.setItem(live.lsKey, JSON.stringify(live.dbObj));
    }
    if (typeof db !== 'undefined' && db) {
      if (!live.isLive && live.dbObj) Object.assign(db, live.dbObj);
      if (typeof save === 'function') save();
      if (typeof renderAll === 'function') renderAll();
    } else if (typeof window.save === 'function') {
      window.save();
    }

    document.querySelectorAll('.ee-cards-wrap').forEach(function (w) { delete w.dataset.sig; });
    renderJournalCards();

    if (typeof toast === 'function') toast('✅ ' + msg);
  }

  setInterval(renderJournalCards, 600);
  window.addEventListener('hashchange', function () { setTimeout(renderJournalCards, 150); });
  setTimeout(renderJournalCards, 300);

  console.log('[EE] ✅ Korvexa Daftra-Style Cards v14 loaded');
})();
