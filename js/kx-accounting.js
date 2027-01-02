/* ============================================================================
   Korvexa Cloud ERP v29.1 — Exact Daftra-Style Chart of Accounts & Journal
   - Unified (+ أضف حساب) Action Across All Levels
   - Smart Auto-Code Generation Based on Selected Parent Account
   - Interactive Collapsible Tree, Breadcrumbs & Instant Account Ledger
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;
  const Acc = (KX.Acc = {});

  Acc.TYPES = ['أصول', 'التزامات', 'حقوق ملكية', 'إيرادات', 'مصروفات'];
  Acc.SOURCES = {
    opening: 'رصيد افتتاحي', manual: 'قيد يدوي', sale: 'فاتورة مبيعات', pos: 'نقاط بيع',
    sret: 'مرتجع مبيعات', purchase: 'فاتورة شراء', pret: 'مرتجع شراء', receipt: 'سند قبض',
    payment: 'سند صرف', expense: 'مصروف', transfer: 'تحويل خزينة', check: 'شيك',
    payroll: 'مسير رواتب', asset: 'أصل ثابت', depreciation: 'إهلاك شهري', adjust: 'تسوية مخزون', reversal: 'قيد عكسي'
  };

  Acc.isDebitNormal = function (type) {
    return type === 'أصول' || type === 'مصروفات' || type === 'asset' || type === 'expense';
  };

  Acc.post = async function ({ date, ref, memo, source, lines, branchId, currency, exchangeRate }) {
    if (!lines || lines.length < 2) throw new Error('القيد يجب أن يحتوي على سطرين على الأقل');
    let totD = 0, totC = 0;
    const clean = [];
    for (const l of lines) {
      const d = KX.round2(l.debit || 0), c = KX.round2(l.credit || 0);
      if (d === 0 && c === 0) continue;
      if (d < 0 || c < 0) throw new Error('لا يمكن إدخال قيم سالبة في القيد');
      const acc = await KX.DB.get('accounts', l.code);
      if (!acc) throw new Error('الحساب غير موجود: ' + l.code);
      if (acc.active === false) throw new Error('الحساب موقوف حالياً: ' + acc.name);
      totD = KX.round2(totD + d);
      totC = KX.round2(totC + c);
      clean.push({ code: acc.code, name: acc.name, debit: d, credit: c, memo: l.memo || '' });
    }
    if (clean.length < 2) throw new Error('القيد يجب أن يحتوي على طرفين على الأقل');
    if (Math.abs(totD - totC) > 0.009) throw new Error('القيد غير متوازن');

    const seq = await KX.DB.nextNo('journal');
    const s = await KX.DB.getSettings();
    const no = (s.prefixes && s.prefixes.journal ? s.prefixes.journal : 'JE-') + String(((s.nextSeq && s.nextSeq.journal) || 1001) + seq - 1);
    const entry = {
      id: KX.uid('je'), no: no, date: date || KX.today(), ref: ref || '', memo: memo || '',
      source: source || 'manual', branchId: branchId || KX.currentBranch || 'br_main',
      currency: currency || KX.currency(), exchangeRate: Number(exchangeRate) || 1,
      lines: clean, reversed: false, createdAt: KX.now(),
      createdBy: (KX.session && KX.session.username) || 'نظام'
    };
    await KX.DB.put('journal', entry);
    return entry;
  };

  Acc.reverse = async function (entryId) {
    const e = await KX.DB.get('journal', entryId);
    if (!e) throw new Error('القيد غير موجود');
    if (e.reversed) throw new Error('هذا القيد معكوس بالفعل');
    const revLines = e.lines.map(function (l) { return { code: l.code, debit: l.credit, credit: l.debit, memo: 'عكس: ' + (l.memo || '') }; });
    const rev = await Acc.post({ date: KX.today(), ref: e.no, memo: 'قيد عكسي للقيد ' + e.no, source: 'reversal', lines: revLines, branchId: e.branchId });
    e.reversed = true; e.reversedBy = rev.no;
    await KX.DB.put('journal', e);
    return rev;
  };

  Acc.ensureSubAccount = async function (parentCode, name) {
    const all = await KX.DB.all('accounts');
    const parent = all.find(function (a) { return a.code === parentCode; });
    const type = parent ? parent.type : 'أصول';
    const siblings = all.filter(function (a) { return a.parent === parentCode; });
    const code = parentCode + String(siblings.length + 1).padStart(2, '0');
    const exists = all.find(function (a) { return a.code === code; });
    if (exists) return exists.code;
    await KX.DB.put('accounts', { code: code, name: name, type: type, parent: parentCode, isGroup: false, active: true, system: false, createdAt: KX.now() });
    return code;
  };

  Acc.adjustPartner = async function (partnerId, delta) {
    if (!partnerId || !delta) return;
    const p = await KX.DB.get('partners', partnerId);
    if (!p) return;
    p.balance = KX.round2((p.balance || 0) + Number(delta));
    await KX.DB.put('partners', p);
  };

  Acc.adjustTreasury = async function (treasuryId, delta) {
    if (!treasuryId || !delta) return;
    const t = await KX.DB.get('treasuries', treasuryId);
    if (!t) return;
    t.balance = KX.round2((t.balance || 0) + Number(delta));
    await KX.DB.put('treasuries', t);
  };

  Acc.computeBalances = async function (upToDate) {
    const accounts = await KX.DB.all('accounts');
    const journal = await KX.DB.all('journal');
    const bal = {};
    accounts.forEach(function (a) { bal[a.code] = { debit: 0, credit: 0, net: 0, acc: a }; });
    journal.forEach(function (e) {
      if (upToDate && e.date > upToDate) return;
      e.lines.forEach(function (l) {
        const b = bal[l.code];
        if (!b) return;
        b.debit = KX.round2(b.debit + (l.debit || 0));
        b.credit = KX.round2(b.credit + (l.credit || 0));
      });
    });
    Object.keys(bal).forEach(function (c) {
      const b = bal[c];
      b.net = Acc.isDebitNormal(b.acc.type) ? KX.round2(b.debit - b.credit) : KX.round2(b.credit - b.debit);
    });
    return bal;
  };

  /* ==========================================================================
     دليل الحسابات — مطابق لصور دفترة (تدرج هرمي + تكويد تلقائي + كشف حساب)
     ========================================================================== */
  PAGES.coa = async function (root) {
    let accounts = (await KX.DB.all('accounts')).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
    const journal = await KX.DB.all('journal');
    const bal = await Acc.computeBalances();

    const usedCodes = {};
    journal.forEach(function (j) { (j.lines || []).forEach(function (l) { usedCodes[l.code] = (usedCodes[l.code] || 0) + 1; }); });

    if (!document.getElementById('kxDaftraCoaCss')) {
      const st = document.createElement('style');
      st.id = 'kxDaftraCoaCss';
      st.textContent =
        '.df-coa-grid{display:grid;grid-template-columns:285px 1fr;gap:14px;align-items:start}' +
        '@media(max-width:960px){.df-coa-grid{grid-template-columns:1fr}}' +
        '.df-crumb{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 14px;background:#0f172a;color:#e2e8f0;border-radius:8px;font-size:.8rem;font-weight:700;margin-bottom:12px}' +
        '.df-crumb span[data-c]{cursor:pointer;color:#7dd3fc}' +
        '.df-crumb span[data-c]:hover{text-decoration:underline}' +
        '.df-tree-box{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px;max-height:80vh;overflow-y:auto}' +
        '.df-tnode{display:flex;align-items:center;justify-content:space-between;padding:5px 8px;border-radius:6px;cursor:pointer;font-size:.81rem;margin-bottom:1px;border:1px solid transparent}' +
        '.df-tnode:hover{background:var(--primary-50)}' +
        '.df-tnode.active{background:#eff6ff;border-color:#93c5fd;font-weight:800;color:var(--primary-600)}' +
        '.df-tkids{margin-inline-start:15px;padding-inline-start:7px;border-inline-start:1px dashed #cbd5e1}' +
        '.df-ttog{width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:.7rem;color:var(--muted);flex-shrink:0}' +
        '.df-stage-head{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px 16px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}' +
        '.df-bal-pill{background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:4px 12px;text-align:center}' +
        '.df-acc-list{background:var(--surface);border:1px solid var(--border);border-radius:10px;overflow:visible}' +
        '.df-acc-row{display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--border);cursor:pointer;transition:background .13s}' +
        '.df-acc-row:last-child{border-bottom:0}' +
        '.df-acc-row:hover{background:#f8fafc}' +
        '.df-ico-sq{width:32px;height:32px;border-radius:7px;background:#1e40af;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.95rem;flex-shrink:0}';
      document.head.appendChild(st);
    }

    const expandedSet = {};
    accounts.forEach(function (a) { if (!a.parent) expandedSet[a.code] = true; });
    let selectedCode = null;

    const crumbHost = UI.el('<div id="dfCrumbHost"></div>');
    root.appendChild(crumbHost);

    const grid = UI.el(
      '<div class="df-coa-grid">' +
        '<div class="df-tree-box">' +
          '<input class="form-control" id="dfCoaSearch" placeholder="بحث..." style="padding:6px 10px;font-size:.8rem;margin-bottom:8px;">' +
          '<div id="dfTreeHost"></div>' +
        '</div>' +
        '<div id="dfStageHost"></div>' +
      '</div>'
    );
    root.appendChild(grid);

    function getAncestors(code) {
      const chain = [];
      let cur = accounts.find(function (a) { return a.code === code; });
      while (cur) {
        chain.unshift(cur);
        cur = cur.parent ? accounts.find(function (a) { return a.code === cur.parent; }) : null;
      }
      return chain;
    }

    function computeSubtreeBalance(accCode) {
      const direct = (bal[accCode] && bal[accCode].net) || 0;
      const children = accounts.filter(function (a) { return a.parent === accCode; });
      if (!children.length) return direct;
      return KX.round2(direct + KX.sum(children.map(function (c) { return computeSubtreeBalance(c.code); })));
    }

    // توليد كود فرعي تلقائي غير مكرر بناءً على كود الحساب الأب
    function suggestChildCode(parentCode) {
      if (!parentCode) {
        let n = 1;
        while (accounts.some(function (a) { return String(a.code) === String(n); })) n++;
        return String(n);
      }
      const pStr = String(parentCode).trim();
      const padLen = pStr.length === 1 ? 1 : 2;
      let seq = 1;
      while (true) {
        const candidate = pStr + String(seq).padStart(padLen, '0');
        if (!accounts.some(function (a) { return String(a.code) === candidate; })) {
          return candidate;
        }
        seq++;
      }
    }

    async function openAccountModal(mode, targetAcc) {
      const isEdit = mode === 'edit';
      const isMain = mode === 'main' || (isEdit && !targetAcc.parent);
      const parents = accounts.filter(function (a) { return !targetAcc || a.code !== targetAcc.code; });
      const defaultParent = isEdit ? (targetAcc.parent || '') : (targetAcc ? targetAcc.code : (selectedCode || (parents[0] ? parents[0].code : '')));
      const defaultCode = isEdit ? targetAcc.code : suggestChildCode(isMain ? '' : defaultParent);

      setTimeout(function () {
        const parentSel = document.querySelector('.modal-box select[name="parent"]');
        const codeInp = document.querySelector('.modal-box input[name="code"]');
        if (parentSel && codeInp && !isEdit && !isMain) {
          parentSel.onchange = function () {
            codeInp.value = suggestChildCode(parentSel.value);
          };
        }
      }, 40);

      await UI.formModal({
        title: isEdit ? ('✏️ تعديل: ' + targetAcc.name) : (isMain ? '📁 إضافة حساب رئيسي' : '📄 أضف حساب'),
        fields: [
          isMain
            ? { name: 'type', label: 'التصنيف *', type: 'select', required: true, value: isEdit ? targetAcc.type : 'أصول', options: Acc.TYPES.map(function (t) { return { value: t, label: t }; }) }
            : { name: 'parent', label: 'الحساب الأب (الرئيسي) *', type: 'select', required: true, value: defaultParent, options: parents.map(function (p) { return { value: p.code, label: p.code + ' — ' + p.name }; }) },
          { name: 'code', label: 'رقم الحساب (مُولّد تلقائياً) *', type: 'text', required: true, value: defaultCode },
          { name: 'name', label: 'اسم الحساب *', type: 'text', required: true, value: isEdit ? targetAcc.name : '' },
          { name: 'isGroup', label: 'حساب رئيسي (مجلد يتفرع منه حسابات)', type: 'checkbox', value: isEdit ? !!targetAcc.isGroup : isMain }
        ],
        submitLabel: '💾 حفظ',
        onSubmit: async function (v) {
          const code = String(v.code || '').trim();
          const name = String(v.name || '').trim();
          if (!code || !name) throw new Error('أدخل كود واسم الحساب');
          if (!isEdit && accounts.some(function (a) { return a.code === code; })) throw new Error('الكود مستخدم بالفعل');

          let type = v.type, parent = '';
          if (!isMain && v.parent) {
            parent = v.parent;
            const pObj = accounts.find(function (a) { return a.code === parent; });
            if (pObj) { type = pObj.type; pObj.isGroup = true; await KX.DB.put('accounts', pObj); expandedSet[parent] = true; }
          }
          if (isEdit && targetAcc.code !== code) {
            if (usedCodes[targetAcc.code]) throw new Error('لا يمكن تغيير كود حساب عليه قيود');
            await KX.DB.del('accounts', targetAcc.code);
          }
          await KX.DB.put('accounts', Object.assign({}, targetAcc || {}, {
            code: code, name: name, type: type || 'أصول', parent: parent,
            isGroup: !!v.isGroup, active: targetAcc ? (targetAcc.active !== false) : true,
            system: false, createdAt: (targetAcc && targetAcc.createdAt) || KX.now()
          }));
          UI.toast('✅ تم الحفظ بنجاح', 'success');
          accounts = (await KX.DB.all('accounts')).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
          renderAll();
        }
      });
    }
    function renderBreadcrumbs() {
      const chain = selectedCode ? getAncestors(selectedCode) : [];
      let html = '<div class="df-crumb"><span data-c="">دليل الحسابات</span>';
      chain.forEach(function (item) {
        html += ' <span>›</span> <span data-c="' + item.code + '">' + KX.esc(item.name) + ' #' + KX.esc(item.code) + '</span>';
      });
      html += '</div>';
      crumbHost.innerHTML = html;
      crumbHost.querySelectorAll('[data-c]').forEach(function (el) {
        el.onclick = function () {
          selectedCode = el.getAttribute('data-c') || null;
          if (selectedCode) expandedSet[selectedCode] = true;
          renderAll();
        };
      });
    }

    function renderTree() {
      const q = document.getElementById('dfCoaSearch').value.trim().toLowerCase();
      const host = document.getElementById('dfTreeHost');

      if (q) {
        const filtered = accounts.filter(function (a) { return (a.code + ' ' + a.name).toLowerCase().includes(q); });
        host.innerHTML = filtered.map(function (a) {
          return '<div class="df-tnode' + (a.code === selectedCode ? ' active' : '') + '" data-sel="' + a.code + '" title="#' + KX.esc(a.code + ' ' + a.name) + '">' +
            '<span>' + (a.isGroup ? '📁' : '📄') + ' ' + KX.esc(a.name) + '</span><small class="mono text-muted">' + KX.esc(a.code) + '</small>' +
          '</div>';
        }).join('') || '<div class="table-empty">لا توجد نتائج</div>';
        bindTreeEvents();
        return;
      }

      function buildBranch(parentCode) {
        const nodes = accounts.filter(function (a) {
          return parentCode ? a.parent === parentCode : (!a.parent || !accounts.some(function (p) { return p.code === a.parent; }));
        });
        return nodes.map(function (a) {
          const kids = accounts.filter(function (c) { return c.parent === a.code; });
          const hasKids = kids.length > 0;
          const isExp = !!expandedSet[a.code];
          return '<div>' +
            '<div class="df-tnode' + (a.code === selectedCode ? ' active' : '') + '" data-sel="' + a.code + '" title="#' + KX.esc(a.code + ' ' + a.name) + '">' +
              '<div style="display:flex;align-items:center;gap:4px;min-width:0;">' +
                (hasKids ? '<span class="df-ttog" data-tog="' + a.code + '">' + (isExp ? '▾' : '▸') + '</span>' : '<span style="width:18px;"></span>') +
                '<span>' + (hasKids || a.isGroup ? '📁' : '📄') + '</span>' +
                '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + KX.esc(a.name) + '</span>' +
              '</div>' +
              '<small class="mono text-muted">' + KX.esc(a.code) + '</small>' +
            '</div>' +
            (hasKids && isExp ? '<div class="df-tkids">' + buildBranch(a.code) + '</div>' : '') +
          '</div>';
        }).join('');
      }

      host.innerHTML = buildBranch('');
      bindTreeEvents();
    }

    function bindTreeEvents() {
      const host = document.getElementById('dfTreeHost');
      host.querySelectorAll('[data-tog]').forEach(function (t) {
        t.onclick = function (e) {
          e.stopPropagation();
          const c = t.getAttribute('data-tog');
          expandedSet[c] = !expandedSet[c];
          renderTree();
        };
      });
      host.querySelectorAll('[data-sel]').forEach(function (row) {
        row.onclick = function () {
          selectedCode = row.getAttribute('data-sel');
          expandedSet[selectedCode] = true;
          renderAll();
        };
      });
    }

    function renderStage() {
      const stage = document.getElementById('dfStageHost');
      const curAcc = selectedCode ? accounts.find(function (a) { return a.code === selectedCode; }) : null;
      const children = selectedCode
        ? accounts.filter(function (a) { return a.parent === selectedCode; })
        : accounts.filter(function (a) { return !a.parent || !accounts.some(function (p) { return p.code === a.parent; }); });

      const isLeaf = curAcc && children.length === 0 && !curAcc.isGroup;
      const totalBal = curAcc ? computeSubtreeBalance(curAcc.code) : KX.sum(children.map(function (c) { return computeSubtreeBalance(c.code); }));
      const natLabel = curAcc ? (Acc.isDebitNormal(curAcc.type) ? 'مدين' : 'دائن') : 'إجمالي الدليل';

      // زر (+ أضف حساب) موحّد في جميع مستويات الدليل تماماً مثل دفترة
      const headHtml =
        '<div class="df-stage-head">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            '<button type="button" class="btn btn-green btn-sm" id="dfAddAccBtn">+ أضف حساب</button>' +
            (curAcc
              ? '<div class="df-bal-pill"><div class="num" style="font-weight:900;font-size:.98rem;">' + KX.money(totalBal) + '</div><div class="form-hint">' + natLabel + '</div></div>'
              : '') +
          '</div>' +
          '<div style="text-align:end;">' +
            '<div style="font-weight:900;font-size:1.05rem;">' + KX.esc(curAcc ? curAcc.name : 'دليل الحسابات') + (curAcc ? ' <small class="mono text-muted">#' + KX.esc(curAcc.code) + '</small>' : '') + '</div>' +
            (curAcc ? '<div class="form-hint">' + KX.esc(curAcc.type) + '</div>' : '') +
          '</div>' +
        '</div>';

      // عرض كشف حركة الحساب (Ledger) عند اختيار حساب فرعي
      if (isLeaf) {
        const moves = [];
        let running = 0;
        const isDrNorm = Acc.isDebitNormal(curAcc.type);
        const sortedJe = journal.slice().sort(function (a, b) { return (a.date + a.createdAt).localeCompare(b.date + b.createdAt); });

        sortedJe.forEach(function (j) {
          (j.lines || []).forEach(function (ln) {
            if (ln.code === curAcc.code) {
              const before = running;
              const dr = Number(ln.debit || 0);
              const cr = Number(ln.credit || 0);
              running = KX.round2(running + (isDrNorm ? (dr - cr) : (cr - dr)));
              moves.push({ id: j.id, date: j.date, no: j.no, memo: ln.memo || j.memo, debit: dr, credit: cr, before: before, after: running });
            }
          });
        });

        stage.innerHTML = headHtml +
          '<div class="card" style="padding:0;overflow:hidden;">' +
            UI.table({
              columns: [
                { label: 'المستند', fmt: function (r) { return '<b>(' + KX.esc(r.no) + ') ' + KX.esc(r.date) + '</b><div class="form-hint">' + KX.esc(r.memo || '—') + '</div>'; } },
                { label: 'مدين', cls: 'num', fmt: function (r) { return r.debit ? ('<b>' + KX.fmt(r.debit) + '</b>') : '—'; } },
                { label: 'دائن', cls: 'num', fmt: function (r) { return r.credit ? ('<b>' + KX.fmt(r.credit) + '</b>') : '—'; } },
                { label: 'الرصيد بعد', cls: 'num', fmt: function (r) { return '<b>' + KX.fmt(r.after) + '</b>'; } },
                { label: 'الرصيد قبل', cls: 'num', fmt: function (r) { return '<span class="text-muted">' + KX.fmt(r.before) + '</span>'; } }
              ],
              rows: moves.slice().reverse(),
              emptyMsg: 'لا توجد قيود مسجلة على هذا الحساب بعد',
              onRow: function (r) { KX.App.navigate('journal_detail', r.id); }
            }) +
          '</div>';

        document.getElementById('dfAddAccBtn').onclick = function () { openAccountModal('sub', curAcc); };
        return;
      }

      // عرض قائمة الأبناء المتدرجة عند اختيار حساب رئيسي
      const listHtml = children.map(function (c, idx) {
        const cBal = computeSubtreeBalance(c.code);
        const cNat = Acc.isDebitNormal(c.type) ? 'مدين' : 'دائن';
        const hasKids = accounts.some(function (x) { return x.parent === c.code; });
        return '<div class="df-acc-row" data-drill="' + c.code + '">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
            '<div style="position:relative;" onclick="event.stopPropagation();">' +
              '<button type="button" class="btn btn-outline btn-sm" data-m="' + idx + '" style="padding:2px 8px;">•••</button>' +
              '<div class="kx-user-menu" id="dfDD_' + idx + '" style="width:170px;inset-inline-start:0;top:calc(100% + 4px);">' +
                '<button type="button" data-act="open" data-code="' + c.code + '">👁️ عرض</button>' +
                '<button type="button" data-act="edit" data-code="' + c.code + '">✏️ تعديل</button>' +
                '<button type="button" data-act="sub" data-code="' + c.code + '">➕ إضافة</button>' +
                '<hr class="kx-dd-sep">' +
                '<button type="button" class="danger" data-act="del" data-code="' + c.code + '">🗑️ حذف</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="num" style="font-weight:900;font-size:.94rem;">' + KX.fmt(cBal) + '</div>' +
              '<div class="form-hint">' + cNat + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:12px;text-align:end;">' +
            '<div>' +
              '<div style="font-weight:800;font-size:.94rem;">' + KX.esc(c.name) + '</div>' +
              '<div class="form-hint mono">#' + KX.esc(c.code) + '</div>' +
            '</div>' +
            '<span class="df-ico-sq">' + (hasKids || c.isGroup ? '📁' : '📄') + '</span>' +
          '</div>' +
        '</div>';
      }).join('') || '<div class="table-empty">لا توجد حسابات فرعية — اضغط «+ أضف حساب»</div>';

      stage.innerHTML = headHtml + '<div class="df-acc-list">' + listHtml + '</div>';

      document.getElementById('dfAddAccBtn').onclick = function () { openAccountModal(curAcc ? 'sub' : 'main', curAcc); };

      stage.querySelectorAll('[data-drill]').forEach(function (row) {
        row.onclick = function () {
          selectedCode = row.getAttribute('data-drill');
          expandedSet[selectedCode] = true;
          renderAll();
        };
      });

      stage.querySelectorAll('[data-m]').forEach(function (btn) {
        btn.onclick = function (e) {
          e.stopPropagation();
          const id = 'dfDD_' + btn.getAttribute('data-m');
          stage.querySelectorAll('.kx-user-menu').forEach(function (m) { if (m.id !== id) m.classList.remove('open'); });
          document.getElementById(id).classList.toggle('open');
        };
      });

      stage.querySelectorAll('[data-act]').forEach(function (btn) {
        btn.onclick = async function (e) {
          e.stopPropagation();
          const act = btn.getAttribute('data-act');
          const code = btn.getAttribute('data-code');
          const target = accounts.find(function (a) { return a.code === code; });
          if (!target) return;
          if (act === 'open') { selectedCode = code; expandedSet[code] = true; renderAll(); }
          if (act === 'edit') { openAccountModal('edit', target); }
          if (act === 'sub') { openAccountModal('sub', target); }
          if (act === 'del') {
            if (accounts.some(function (x) { return x.parent === code; })) return UI.toast('احذف الحسابات الفرعية أولاً', 'error');
            if (usedCodes[code]) return UI.toast('الحساب عليه قيود محاسبية', 'error');
            if (!(await UI.confirm('حذف الحساب نهائياً؟', { danger: true }))) return;
            await KX.DB.del('accounts', code);
            accounts = (await KX.DB.all('accounts')).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
            renderAll();
          }
        };
      });
    }

    function renderAll() { renderBreadcrumbs(); renderTree(); renderStage(); }
    document.getElementById('dfCoaSearch').oninput = renderTree;
    renderAll();
  };

  /* ==========================================================================
     دفتر اليومية العامة وإنشاء/تعديل القيود
     ========================================================================== */
  PAGES.journal = async function (root) {
    const rows = (await KX.DB.all('journal')).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    root.appendChild(UI.pageHeader('دفتر اليومية العامة', '📒', 'جميع القيود الآلية واليدوية المتوازنة', '<button class="btn btn-primary" id="jrNew">➕ قيد يومية جديد</button>'));
    document.getElementById('jrNew').onclick = function () { KX.App.navigate('new_journal'); };

    const card = UI.el('<div class="card"><div id="jrTable"></div></div>');
    root.appendChild(card);

    document.getElementById('jrTable').innerHTML = UI.table({
      columns: [
        { label: 'رقم القيد', key: 'no', fmt: function (v, r) { return '<b class="mono">' + KX.esc(v) + '</b>' + (r.reversed ? ' <span class="badge red">معكوس</span>' : ''); } },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'المصدر', key: 'source', fmt: function (v) { return UI.badge(Acc.SOURCES[v] || v || 'يدوي', 'blue'); } },
        { label: 'البيان', key: 'memo', fmt: function (v) { return KX.esc(v || '—'); } },
        { label: 'الإجمالي', cls: 'num', fmt: function (v, r) { return '<b>' + KX.money(KX.sum((r.lines || []).map(function (l) { return l.debit; }))) + '</b>'; } }
      ],
      rows: rows.slice(0, 100),
      emptyMsg: 'لا توجد قيود مسجلة',
      onRow: function (r) { KX.App.navigate('journal_detail', r.id); }
    });
  };

  PAGES.new_journal = async function (root, editId) {
    const accounts = (await KX.DB.all('accounts')).filter(function (a) { return a.active !== false; }).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); });
    const existing = editId ? await KX.DB.get('journal', editId) : null;

    root.appendChild(UI.pageHeader(existing ? ('تعديل قيد: ' + existing.no) : 'إنشاء قيد يومية يدوي', '✍️', 'أدخل سطور المدين والدائن المتوازنة', '<button type="button" class="btn btn-outline btn-sm" id="njBack">↩ رجوع</button>'));
    document.getElementById('njBack').onclick = function () { KX.App.navigate('journal'); };

    const lines = existing && existing.lines ? existing.lines.map(function (l) { return Object.assign({}, l); }) : [{ code: '1101', debit: 0, credit: 0, memo: '' }, { code: '4101', debit: 0, credit: 0, memo: '' }];
    const card = UI.el('<div class="card"><div class="form-grid" style="margin-bottom:14px;"><div class="form-group"><label>التاريخ</label><input type="date" class="form-control" id="njDate" value="' + (existing ? existing.date : KX.today()) + '"></div><div class="form-group"><label>البيان *</label><input class="form-control" id="njMemo" value="' + KX.esc(existing ? existing.memo : '') + '"></div></div><div id="njLinesHost"></div><div style="display:flex;justify-content:space-between;margin-top:12px;"><button type="button" class="btn btn-outline btn-sm" id="njAddLine">➕ سطر</button><button type="button" class="btn btn-green" id="njSave">💾 حفظ القيد</button></div></div>');
    root.appendChild(card);

    function accOpts(sel) { return accounts.map(function (a) { return '<option value="' + a.code + '"' + (a.code === sel ? ' selected' : '') + '>' + KX.esc(a.code + ' — ' + a.name) + '</option>'; }).join(''); }
    function renderLines() {
      const host = document.getElementById('njLinesHost');
      host.innerHTML = '<div class="table-wrap"><table class="kx-table"><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th><th></th></tr></thead><tbody>' +
        lines.map(function (l, i) { return '<tr><td><select class="form-control" data-acc="' + i + '">' + accOpts(l.code) + '</select></td><td><input type="number" class="form-control num" data-dr="' + i + '" value="' + (l.debit || '') + '"></td><td><input type="number" class="form-control num" data-cr="' + i + '" value="' + (l.credit || '') + '"></td><td>' + (lines.length > 2 ? '<button type="button" class="btn btn-danger-soft btn-sm" data-del="' + i + '">✕</button>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
      host.querySelectorAll('[data-acc]').forEach(function (s) { s.onchange = function () { lines[Number(s.getAttribute('data-acc'))].code = s.value; }; });
      host.querySelectorAll('[data-dr]').forEach(function (inp) { inp.oninput = function () { lines[Number(inp.getAttribute('data-dr'))].debit = Number(inp.value || 0); }; });
      host.querySelectorAll('[data-cr]').forEach(function (inp) { inp.oninput = function () { lines[Number(inp.getAttribute('data-cr'))].credit = Number(inp.value || 0); }; });
      host.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { lines.splice(Number(b.getAttribute('data-del')), 1); renderLines(); }; });
    }
    renderLines();
    document.getElementById('njAddLine').onclick = function () { lines.push({ code: accounts[0] ? accounts[0].code : '1101', debit: 0, credit: 0, memo: '' }); renderLines(); };
    document.getElementById('njSave').onclick = async function () {
      const memo = document.getElementById('njMemo').value.trim();
      if (!memo) return UI.toast('أدخل بيان القيد', 'warn');
      try {
        const entry = await Acc.post({ date: document.getElementById('njDate').value, memo: memo, source: 'manual', lines: lines });
        UI.toast('✅ تم ترحيل القيد ' + entry.no, 'success');
        KX.App.navigate('journal');
      } catch (e) { UI.toast(e.message, 'error'); }
    };
  };
})();
