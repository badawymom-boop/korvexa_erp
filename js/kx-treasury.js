/* ============================================================================
   Korvexa Cloud ERP v27.0 — Multi-Currency Treasuries & Banks,
   Separated Receipt & Payment Vouchers, Separated Incoming & Outgoing Checks,
   Advanced Check Clearing Report, Expenses, Transfers & Fixed Assets
   Full Replacement (Part 1 of 2):
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* ============================================================
     1. TREASURIES & BANK ACCOUNTS (Multi-Currency, Same-Tab Detail)
     ============================================================ */
  PAGES.treasuries = async function (root) {
    let trs = await KX.DB.all('treasuries');
    const baseCur = KX.currency();

    const actionsHtml =
      '<div class="flex-row" style="gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-green" id="trAddBank">➕ أضف حساب بنكي</button>' +
        '<button type="button" class="btn btn-primary" id="trAddCash">➕ أضف خزينة / محفظة</button>' +
        UI.analyticsBtnHtml('trAnalyticsBtn') +
      '</div>';

    root.appendChild(UI.pageHeader('خزائن وحسابات بنكية', '🏦', 'إدارة الصناديق النقدية والحسابات البنكية والمحافظ متعددة العملات بلا حدود', actionsHtml));

    const cashList = trs.filter(function (t) { return t.kind !== 'bank'; });
    const bankList = trs.filter(function (t) { return t.kind === 'bank'; });
    const totAllBase = KX.sum(trs.map(function (t) { return Number(t.balance || 0) * (Number(t.rate) || 1); }));
    const totCashBase = KX.sum(cashList.map(function (t) { return Number(t.balance || 0) * (Number(t.rate) || 1); }));
    const totBankBase = KX.sum(bankList.map(function (t) { return Number(t.balance || 0) * (Number(t.rate) || 1); }));

    root.appendChild(UI.el(
      '<div class="kpi-row">' +
        UI.stat('إجمالي السيولة (مُقيّمة بـ ' + baseCur + ')', KX.money(totAllBase), 'c-cyan', trs.length + ' حساب وخزينة') +
        UI.stat('أرصدة الخزائن النقدية والمحافظ', KX.money(totCashBase), 'c-green', cashList.length + ' خزينة') +
        UI.stat('أرصدة الحسابات البنكية', KX.money(totBankBase), 'c-blue', bankList.length + ' حساب بنكي') +
      '</div>'
    ));

    document.getElementById('trAnalyticsBtn').onclick = async function () {
      const journals = await KX.DB.all('journal');
      const accToTr = {};
      trs.forEach(function (t) { accToTr[t.accountCode] = t; });

      UI.openAnalytics({
        title: 'الخزائن والحسابات البنكية',
        getDataset: function (days) {
          const now = Date.now();
          const curStart = new Date(now - days * 86400000).toISOString().slice(0, 10);
          const prevStart = new Date(now - days * 2 * 86400000).toISOString().slice(0, 10);

          let curIn = 0, curOut = 0, prevIn = 0, prevOut = 0, openBal = 0;
          const byDay = {}, bySource = {};

          journals.forEach(function (j) {
            (j.lines || []).forEach(function (ln) {
              const tr = accToTr[ln.code];
              if (!tr) return;
              const d = Number(ln.debit || 0), c = Number(ln.credit || 0);
              if (j.source === 'opening' || j.date < curStart) openBal += (d - c);
              if (j.date >= curStart) {
                curIn += d; curOut += c;
                const dayKey = j.date.slice(5);
                if (!byDay[dayKey]) byDay[dayKey] = { inVal: 0, outVal: 0 };
                byDay[dayKey].inVal += d; byDay[dayKey].outVal += c;
                bySource[j.source || 'أخرى'] = (bySource[j.source || 'أخرى'] || 0) + (d + c);
              } else if (j.date >= prevStart) {
                prevIn += d; prevOut += c;
              }
            });
          });

          const dayKeys = Object.keys(byDay).sort().slice(-12);
          return {
            kpis: [
              { label: 'إجمالي السيولة الحالية', val: totAllBase, prev: openBal, color: 'c-cyan' },
              { label: 'المقبوضات (الوارد)', val: curIn, prev: prevIn, color: 'c-green' },
              { label: 'المدفوعات (الصادر)', val: curOut, prev: prevOut, color: 'c-red' }
            ],
            trendTitle: 'المقبوضات مقابل المدفوعات (يومي)',
            trendLabels: dayKeys.length ? dayKeys : [KX.today().slice(5)],
            trendSeries: [
              { label: 'المقبوضات (+)', color: '#10b981', data: dayKeys.length ? dayKeys.map(function (k) { return byDay[k].inVal; }) : [curIn] },
              { label: 'المدفوعات (-)', color: '#ef4444', data: dayKeys.length ? dayKeys.map(function (k) { return byDay[k].outVal; }) : [curOut] }
            ],
            breakdownTitle: 'الرصيد حسب الخزينة والحساب البنكي',
            breakdownItems: trs.slice(0, 8).map(function (t) { return { label: t.name + ' (' + (t.currency || baseCur) + ')', val: Number(t.balance || 0) * (Number(t.rate) || 1) }; }),
            sourceTitle: 'المقبوضات والمدفوعات حسب المصدر',
            sourceItems: Object.keys(bySource).map(function (k) { return { label: k, val: bySource[k] }; }),
            donutTitle: 'توزيع السيولة (خزائن نقدية مقابل بنوك)',
            donutItems: [
              { label: 'الخزائن النقدية والمحافظ', value: Math.max(0, totCashBase), color: '#10b981' },
              { label: 'الحسابات البنكية', value: Math.max(0, totBankBase), color: '#2563eb' }
            ]
          };
        }
      });
    };

    let curPage = 1;
    const pageSize = 20;
    let filterState = { q: '', kind: '', currency: '', sort: 'code_asc' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم الخزينة أو البنك أو العملة أو الكود…',
      expanded: false,
      sortOptions: [
        { value: 'code_asc', label: 'الترتيب بالكود' },
        { value: 'bal_desc', label: 'الأعلى رصيداً' },
        { value: 'name_asc', label: 'الاسم (أ - ي)' }
      ],
      filters: [
        {
          name: 'kind', label: 'النوع', type: 'select',
          options: [
            { value: '', label: 'الكل (خزائن وبنوك)' },
            { value: 'cash', label: '💵 خزينة نقدية / محفظة' },
            { value: 'bank', label: '🏦 حساب بنكي' }
          ]
        },
        {
          name: 'currency', label: 'العملة', type: 'select',
          options: [{ value: '', label: 'جميع العملات' }].concat((KX.CURRENCIES || []).map(function (c) { return { value: c.code, label: c.code + ' — ' + c.nameAr }; }))
        }
      ],
      onFilter: function (st) { filterState = st; curPage = 1; render(); },
      onReset: function (st) { filterState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="trTable"></div><div id="trPager"></div></div>');
    root.appendChild(card);

    async function openCreateModal(defaultKind) {
      const isBank = defaultKind === 'bank';
      const curList = (KX.CURRENCIES || []).map(function (c) { return { value: c.code, label: c.code + ' — ' + c.nameAr + ' (' + c.symbol + ')' }; });

      await UI.formModal({
        title: isBank ? '🏦 إضافة حساب بنكي جديد (متعدد العملات)' : '💵 إضافة خزينة / محفظة (متعددة العملات)',
        wide: true,
        fields: [
          { name: 'name', label: isBank ? 'اسم الحساب البنكي' : 'اسم الخزينة / المحفظة', type: 'text', required: true },
          { name: 'kind', label: 'النوع', type: 'select', value: defaultKind, options: [{ value: 'cash', label: 'خزينة نقدية / محفظة إلكترونية' }, { value: 'bank', label: 'حساب بنكي' }] },
          { name: 'currency', label: 'عملة الخزينة / الحساب', type: 'select', value: baseCur, options: curList },
          { name: 'rate', label: 'سعر الصرف مقابل العملة الأساسية (' + baseCur + ')', type: 'number', value: 1, min: 0.0001, step: 0.0001 },
          { name: 'bank', label: isBank ? 'اسم البنك وفرعه' : 'الفرع / الموظف المسؤول', type: 'text' },
          { name: 'iban', label: isBank ? 'رقم الحساب البنكي / IBAN' : 'رقم المحفظة / المرجع', type: 'text' },
          { name: 'openBal', label: 'الرصيد الافتتاحي (بعملة الحساب)', type: 'number', value: 0, min: 0, step: 0.01 },
          { name: 'isDefault', label: 'تعيين كخزينة افتراضية للمبيعات النقدية', type: 'checkbox', value: false }
        ],
        submitLabel: 'حفظ الحساب',
        onSubmit: async function (v) {
          const parentCode = v.kind === 'bank' ? '1102' : '1101';
          const cur = v.currency || baseCur;
          const rate = cur === baseCur ? 1 : (Number(v.rate) || 1);
          const accCode = await KX.Acc.ensureSubAccount(parentCode, v.name + ' (' + cur + ')');
          const seq = await KX.DB.nextNo('treasury');
          if (v.isDefault) {
            for (const item of trs) {
              if (item.isDefault) { item.isDefault = false; await KX.DB.put('treasuries', item); }
            }
          }
          const rec = {
            id: KX.uid('tr'),
            code: (v.kind === 'bank' ? 'BNK-' : 'CSH-') + String(seq).padStart(2, '0'),
            name: v.name, kind: v.kind, currency: cur, rate: rate,
            bank: v.bank || '', iban: v.iban || '', accountCode: accCode,
            balance: 0, active: true, isDefault: !!v.isDefault, createdAt: KX.now()
          };
          await KX.DB.put('treasuries', rec);
          if (v.openBal > 0) {
            const baseVal = KX.round2(v.openBal * rate);
            await KX.Acc.post({
              date: KX.today(), ref: 'OPEN-' + rec.code, memo: 'رصيد افتتاحي — ' + v.name + ' (' + v.openBal + ' ' + cur + ')', source: 'opening',
              lines: [{ code: accCode, debit: baseVal, credit: 0 }, { code: '3101', debit: 0, credit: baseVal }]
            });
            rec.balance = v.openBal;
            await KX.DB.put('treasuries', rec);
          }
          UI.toast('تم إنشاء ' + (v.kind === 'bank' ? 'الحساب البنكي' : 'الخزينة') + ' بعملة ' + cur, 'success');
          KX.App.navigate('treasuries');
        }
      });
    }

    async function openEditModal(r) {
      const curList = (KX.CURRENCIES || []).map(function (c) { return { value: c.code, label: c.code + ' — ' + c.nameAr }; });
      await UI.formModal({
        title: '✏️ تعديل بيانات: ' + r.name,
        fields: [
          { name: 'name', label: 'الاسم', type: 'text', value: r.name, required: true },
          { name: 'currency', label: 'العملة', type: 'select', value: r.currency || baseCur, options: curList },
          { name: 'rate', label: 'سعر الصرف مقابل ' + baseCur, type: 'number', value: r.rate || 1, min: 0.0001, step: 0.0001 },
          { name: 'bank', label: 'اسم البنك / الفرع', type: 'text', value: r.bank || '' },
          { name: 'iban', label: 'رقم الحساب / IBAN / المحفظة', type: 'text', value: r.iban || '' },
          { name: 'active', label: 'الحساب نشط ومتاح للعمليات', type: 'checkbox', value: r.active !== false }
        ],
        submitLabel: 'حفظ التعديلات',
        onSubmit: async function (v) {
          r.name = v.name; r.currency = v.currency || baseCur;
          r.rate = r.currency === baseCur ? 1 : (Number(v.rate) || 1);
          r.bank = v.bank || ''; r.iban = v.iban || ''; r.active = !!v.active;
          await KX.DB.put('treasuries', r);
          UI.toast('تم تحديث البيانات بنجاح', 'success');
          trs = await KX.DB.all('treasuries');
          render();
        }
      });
    }

    function render() {
      let filtered = trs.filter(function (r) {
        if (filterState.kind && r.kind !== filterState.kind) return false;
        if (filterState.currency && (r.currency || baseCur) !== filterState.currency) return false;
        if (filterState.q) {
          const hay = [r.code, r.name, r.bank, r.iban, r.accountCode, r.currency].join(' ').toLowerCase();
          if (hay.indexOf(filterState.q) === -1) return false;
        }
        return true;
      });

      if (filterState.sort === 'bal_desc') filtered.sort(function (a, b) { return (b.balance * (b.rate || 1)) - (a.balance * (a.rate || 1)); });
      else if (filterState.sort === 'name_asc') filtered.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      else filtered.sort(function (a, b) { return String(a.code || '').localeCompare(String(b.code || '')); });

      const slice = filtered.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('trTable').innerHTML = UI.table({
        columns: [
          { label: 'الكود', fmt: function (r) { return '<b class="mono">' + KX.esc(r.code || '') + '</b>'; } },
          {
            label: 'الاسم / التفاصيل',
            fmt: function (r) {
              const star = r.isDefault ? ' <span class="badge amber" style="font-size:.7rem;">⭐ رئيسية</span>' : '';
              const sub = [r.bank, r.iban].filter(Boolean).join(' • ');
              return '<div><b>' + KX.esc(r.name) + '</b>' + star + '</div>' + (sub ? '<div class="form-hint">' + KX.esc(sub) + '</div>' : '');
            }
          },
          {
            label: 'النوع',
            fmt: function (r) {
              return r.kind === 'bank' ? UI.badge('🏦 حساب بنكي', 'blue') : UI.badge('💵 خزينة / محفظة', 'green');
            }
          },
          {
            label: 'العملة',
            fmt: function (r) {
              const cur = r.currency || baseCur;
              return UI.badge(cur, cur === baseCur ? 'gray' : 'violet');
            }
          },
          { label: 'الحساب المحاسبي', key: 'accountCode', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          {
            label: 'الرصيد الفعلي',
            fmt: function (r) {
              const cur = r.currency || baseCur;
              const rate = Number(r.rate) || 1;
              const color = r.balance < 0 ? 'var(--red)' : 'var(--text)';
              const subEq = cur !== baseCur ? '<div class="form-hint">≈ ' + KX.money(KX.round2(r.balance * rate)) + '</div>' : '';
              return '<b style="color:' + color + ';font-size:.95rem;">' + KX.fmt(r.balance) + ' ' + KX.esc(cur) + '</b>' + subEq;
            },
            cls: 'num'
          },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '👁️', label: 'فتح صفحة وكشف حركة الحساب', onClick: function () { KX.App.navigate('treasury_detail', r.id); } },
                { icon: '✏️', label: 'تعديل البيانات والعملة', onClick: function () { openEditModal(r); } },
                {
                  icon: '⭐',
                  label: r.isDefault ? 'خزينة رئيسية حالياً' : 'تعيين كخزينة رئيسية',
                  onClick: async function () {
                    for (const item of trs) { item.isDefault = (item.id === r.id); await KX.DB.put('treasuries', item); }
                    UI.toast('تم تعيين (' + r.name + ') كخزينة رئيسية', 'success');
                    trs = await KX.DB.all('treasuries');
                    render();
                  }
                },
                { icon: '💱', label: 'تحويل سيولة من هنا', onClick: function () { KX.App.navigate('treasury_transfers'); } },
                { divider: true },
                {
                  icon: '🗑️',
                  label: 'حذف الحساب',
                  danger: true,
                  onClick: async function () {
                    if (Math.abs(Number(r.balance || 0)) > 0.001) return UI.toast('لا يمكن حذف حساب رصيده لا يساوي صفر', 'error');
                    if (!(await UI.confirm('حذف "' + r.name + '" نهائياً؟', { danger: true }))) return;
                    await KX.DB.del('treasuries', r.id);
                    UI.toast('تم الحذف بنجاح', 'success');
                    KX.App.navigate('treasuries');
                  }
                }
              ];
            }
          }
        ],
        rows: slice,
        emptyMsg: 'لا توجد خزائن أو حسابات بنكية مطابقة',
        onRow: function (r) { KX.App.navigate('treasury_detail', r.id); }
      });

      const pagerHost = document.getElementById('trPager');
      pagerHost.innerHTML = '';
      pagerHost.appendChild(UI.pagination({ total: filtered.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }

    render();
    document.getElementById('trAddBank').onclick = function () { openCreateModal('bank'); };
    document.getElementById('trAddCash').onclick = function () { openCreateModal('cash'); };
  };

  /* ============================================================
     2. SEPARATED RECEIPT VOUCHERS & PAYMENT VOUCHERS
     ============================================================ */
  async function renderSeparatedVouchersPage(root, kind) {
    const isRec = kind === 'receipt';
    const s = await KX.DB.getSettings();
    const baseCur = KX.currency();
    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });
    const accounts = await KX.DB.all('accounts');
    const allVouchers = await KX.DB.all('vouchers').catch(function () { return []; });
    const vouchers = allVouchers.filter(function (v) { return v.kind === kind; }).sort(function (a, b) {
      return (b.date + (b.createdAt || '')).localeCompare(a.date + (a.createdAt || ''));
    });

    const pageTitle = isRec ? 'سندات القبض' : 'سندات الصرف';
    const pageIcon = isRec ? '📥' : '📤';
    const pageDesc = isRec
      ? 'إدارة مستقلة لسندات القبض وتحصيل النقدية والشيكات بأي عملة مع الترحيل المحاسبي الآلي'
      : 'إدارة مستقلة لسندات الصرف وسداد الموردين والالتزامات بأي عملة مع الترحيل المحاسبي الآلي';

    const totAmount = KX.sum(vouchers.map(function (v) { return Number(v.amount || 0); }));
    const todaySum = KX.sum(vouchers.filter(function (v) { return v.date === KX.today(); }).map(function (v) { return Number(v.amount || 0); }));

    root.appendChild(UI.pageHeader(
      pageTitle,
      pageIcon,
      pageDesc,
      '<div class="flex-row" style="gap:8px;flex-wrap:wrap;" id="vcTopActions">' +
        '<button type="button" class="btn ' + (isRec ? 'btn-green' : 'btn-primary') + '" id="vNew">➕ سند ' + (isRec ? 'قبض' : 'صرف') + ' جديد</button>' +
        UI.analyticsBtnHtml('vcSepAnalyticsBtn') +
      '</div>'
    ));

    root.appendChild(UI.el(
      '<div class="kpi-row">' +
        UI.stat(isRec ? 'إجمالي المقبوضات' : 'إجمالي المدفوعات', KX.money(totAmount), isRec ? 'c-green' : 'c-red', vouchers.length + ' سند') +
        UI.stat(isRec ? 'مقبوضات اليوم' : 'مدفوعات اليوم', KX.money(todaySum), 'c-cyan', KX.dateAr(KX.today())) +
        UI.stat('متوسط قيمة السند', KX.money(vouchers.length ? KX.round2(totAmount / vouchers.length) : 0), 'c-violet') +
      '</div>'
    ));

    document.getElementById('vcSepAnalyticsBtn').onclick = function () {
      UI.openAnalytics({
        title: pageTitle,
        getDataset: function (days) {
          const curStart = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
          let curSum = 0;
          const byTr = {}, byPartner = {};
          vouchers.forEach(function (v) {
            if (v.date >= curStart) {
              const amt = Number(v.amount || 0);
              curSum += amt;
              byTr[v.treasuryName || 'خزينة'] = (byTr[v.treasuryName || 'خزينة'] || 0) + amt;
              byPartner[v.partnerName || 'طرف عام'] = (byPartner[v.partnerName || 'طرف عام'] || 0) + amt;
            }
          });
          return {
            kpis: [
              { label: isRec ? 'مقبوضات الفترة' : 'مدفوعات الفترة', val: curSum, prev: 0, color: isRec ? 'c-green' : 'c-red' },
              { label: 'عدد السندات', val: vouchers.length, prev: 0, color: 'c-cyan' }
            ],
            trendTitle: 'التوزيع حسب الخزينة والبنك',
            trendLabels: Object.keys(byTr).length ? Object.keys(byTr) : ['لا توجد بيانات'],
            trendSeries: [{ label: 'المبلغ', color: isRec ? '#10b981' : '#2563eb', data: Object.keys(byTr).length ? Object.values(byTr) : [0] }],
            breakdownTitle: 'الأعلى حسب الخزينة / البنك',
            breakdownItems: Object.keys(byTr).map(function (k) { return { label: k, val: byTr[k] }; }),
            sourceTitle: isRec ? 'أعلى العملاء سداداً' : 'أعلى الجهات صرفاً',
            sourceItems: Object.keys(byPartner).map(function (k) { return { label: k, val: byPartner[k] }; }).slice(0, 7),
            donutTitle: 'توزيع السندات حسب الخزائن',
            donutItems: Object.keys(byTr).map(function (k, idx) {
              return { label: k, value: byTr[k], color: UI.chart.PALETTE[idx % UI.chart.PALETTE.length] };
            })
          };
        }
      });
    };

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '', treasuryId: '', fromDate: '', toDate: '' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث برقم السند أو اسم الطرف أو البيان…',
      expanded: false,
      filters: [
        {
          name: 'treasuryId', label: 'الخزينة / البنك', type: 'select',
          options: [{ value: '', label: 'جميع الخزائن والبنوك' }].concat(trs.map(function (t) { return { value: t.id, label: t.name }; }))
        },
        { name: 'fromDate', label: 'من تاريخ', type: 'date' },
        { name: 'toDate', label: 'إلى تاريخ', type: 'date' }
      ],
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el(
      '<div class="card">' +
        '<div class="card-title">' +
          '<span>' + pageIcon + ' سجل ' + pageTitle + '</span>' +
          '<div id="vcExportHost" style="display:flex;gap:8px;"></div>' +
        '</div>' +
        '<div id="vTable"></div>' +
        '<div id="vPager"></div>' +
      '</div>'
    );
    root.appendChild(card);

    function getFilteredVouchers() {
      return vouchers.filter(function (v) {
        if (fState.treasuryId && v.treasuryId !== fState.treasuryId) return false;
        if (fState.fromDate && v.date < fState.fromDate) return false;
        if (fState.toDate && v.date > fState.toDate) return false;
        if (fState.q && ![v.no, v.partnerName, v.treasuryName, v.note].join(' ').toLowerCase().includes(fState.q)) return false;
        return true;
      });
    }

    function render() {
      const list = getFilteredVouchers();
      const slice = list.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('vTable').innerHTML = UI.table({
        columns: [
          { label: 'رقم السند', key: 'no', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'الطرف', key: 'partnerName', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'الخزينة / البنك', key: 'treasuryName', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'المبلغ', fmt: function (v, r) { return '<b>' + KX.money(r.amount) + '</b>'; }, cls: 'num' },
          { label: 'البيان', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'الحالة', key: 'status', fmt: function (v) { return UI.badge(v, v === 'معتمد' ? 'green' : 'red'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [{ icon: '👁️', label: 'عرض وطباعة السند', onClick: function () { KX.App.navigate('voucher_detail', r.id); } }];
            }
          }
        ],
        rows: slice,
        emptyMsg: isRec ? 'لا توجد سندات قبض مسجلة' : 'لا توجد سندات صرف مسجلة',
        onRow: function (r) { KX.App.navigate('voucher_detail', r.id); }
      });

      const ph = document.getElementById('vPager');
      ph.innerHTML = '';
      ph.appendChild(UI.pagination({ total: list.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }

    function buildVoucherExportData() {
      const list = getFilteredVouchers();
      const sumVal = KX.sum(list.map(function (v) { return Number(v.amount || 0); }));
      return {
        kpis: [
          { label: isRec ? 'إجمالي المقبوضات' : 'إجمالي المدفوعات', value: KX.money(sumVal) },
          { label: 'عدد السندات', value: String(list.length) }
        ],
        headers: ['رقم السند', 'التاريخ', 'الطرف', 'الخزينة / البنك', 'المبلغ', 'البيان', 'الحالة'],
        rows: list.map(function (v) {
          return [v.no, v.date, v.partnerName || '—', v.treasuryName || '—', KX.fmt(v.amount), v.note || '', v.status];
        })
      };
    }

    function printVouchersList() {
      const d = buildVoucherExportData();
      const rowsHtml = d.rows.map(function (r, i) {
        return '<tr><td>' + (i + 1) + '</td>' + r.map(function (c) { return '<td>' + KX.esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('');
      UI.printDoc(pageTitle,
        '<table><thead><tr><th>#</th>' + d.headers.map(function (h) { return '<th>' + KX.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rowsHtml + '</tbody></table>',
        { settings: s });
    }

    const expHost = document.getElementById('vcExportHost');
    const prBtn = UI.el('<button type="button" class="btn btn-outline btn-sm">🖨️ طباعة</button>');
    prBtn.onclick = printVouchersList;
    expHost.appendChild(prBtn);
    if (UI.createExportDropdown) {
      expHost.appendChild(UI.createExportDropdown({
        title: pageTitle,
        filename: (isRec ? 'receipt_vouchers_' : 'payment_vouchers_') + KX.today(),
        settings: s,
        getData: buildVoucherExportData
      }));
    }

    render();

    document.getElementById('vNew').onclick = async function () {
      const partnerOpts = '<option value="">— بدون (طرف عام) —</option>' + (await KX.DB.all('partners')).map(function (p) {
        return '<option value="' + p.id + '">' + KX.esc(p.name) + ' (' + (p.kind === 'customer' ? 'عميل' : 'مورد') + ')</option>';
      }).join('');
      const accOpts = accounts.filter(function (a) { return isRec ? true : a.type === 'مصروفات' || a.code === '2101'; })
        .map(function (a) { return '<option value="' + a.code + '">' + a.code + ' — ' + KX.esc(a.name) + '</option>'; }).join('');
      const curOpts = (KX.CURRENCIES || []).map(function (c) {
        return '<option value="' + c.code + '"' + (c.code === baseCur ? ' selected' : '') + '>' + c.code + ' — ' + c.nameAr + '</option>';
      }).join('');

      const body = UI.el('<div><div class="form-grid">' +
        '<div class="form-group"><label>الخزينة / البنك *</label><select class="form-control" id="vcTr">' + trs.map(function (t) {
          const cur = t.currency || baseCur;
          return '<option value="' + t.id + '" data-cur="' + cur + '" data-rate="' + (t.rate || 1) + '">' + KX.esc(t.name) + ' (' + KX.fmt(t.balance) + ' ' + cur + ')</option>';
        }).join('') + '</select></div>' +
        '<div class="form-group"><label>التاريخ</label><input type="date" class="form-control" id="vcDate" value="' + KX.today() + '"></div>' +
        '<div class="form-group"><label>عملة السند</label><select class="form-control" id="vcCur">' + curOpts + '</select></div>' +
        '<div class="form-group"><label>سعر الصرف مقابل ' + baseCur + '</label><input type="number" class="form-control num" id="vcRate" value="1" min="0.0001" step="0.0001"></div>' +
        '<div class="form-group"><label>الطرف</label><select class="form-control" id="vcP">' + partnerOpts + '</select></div>' +
        '<div class="form-group"><label>' + (isRec ? 'الحساب الدائن' : 'الحساب المدين') + '</label><select class="form-control" id="vcAcc">' + accOpts + '</select></div>' +
        '<div class="form-group"><label>المبلغ (بعملة السند) *</label><input type="number" class="form-control num" id="vcAmt" min="0.01" step="0.01"></div>' +
        '<div class="form-group"><label>البيان</label><input class="form-control" id="vcNote"></div>' +
        '</div></div>');

      const selTr = body.querySelector('#vcTr'), selCur = body.querySelector('#vcCur'), inpRate = body.querySelector('#vcRate'), inpAmt = body.querySelector('#vcAmt');
      selTr.onchange = function () {
        const opt = selTr.options[selTr.selectedIndex];
        if (opt) { selCur.value = opt.getAttribute('data-cur') || baseCur; inpRate.value = opt.getAttribute('data-rate') || '1'; }
      };

      const m = UI.modal({ title: isRec ? '📥 سند قبض جديد' : '📤 سند صرف جديد', wide: true, body: body, footer: true });
      const save = UI.el('<button class="btn btn-primary">💾 حفظ وترحيل</button>');
      m.foot.appendChild(save);
      save.onclick = async function () {
        const origAmount = Number(inpAmt.value || 0);
        if (!(origAmount > 0)) return UI.toast('أدخل مبلغاً صحيحاً', 'warn');
        const tr = await KX.DB.get('treasuries', selTr.value);
        const cur = selCur.value || baseCur;
        const rate = cur === baseCur ? 1 : (Number(inpRate.value) || 1);
        const baseAmount = KX.round2(origAmount * rate);
        const partnerId = body.querySelector('#vcP').value || null;
        const partner = partnerId ? await KX.DB.get('partners', partnerId) : null;
        const accCode = partner ? (partner.kind === 'customer' ? '1103' : '2101') : body.querySelector('#vcAcc').value;

        const seq = await KX.DB.nextNo('voucher');
        const s2 = await KX.DB.getSettings();
        const no = (s2.prefixes.voucher || 'VCH-') + String((s2.nextSeq.voucher || 101) + seq - 1);
        const date = body.querySelector('#vcDate').value || KX.today();
        const note = body.querySelector('#vcNote').value || (isRec ? 'سند قبض' : 'سند صرف');

        const jrLines = isRec
          ? [{ code: tr.accountCode, debit: baseAmount, credit: 0 }, { code: accCode, debit: 0, credit: baseAmount }]
          : [{ code: accCode, debit: baseAmount, credit: 0 }, { code: tr.accountCode, debit: 0, credit: baseAmount }];

        const entry = await KX.Acc.post({ date: date, ref: no, memo: note + ' — ' + (partner ? partner.name : ''), source: kind, lines: jrLines });
        await KX.DB.put('vouchers', {
          id: KX.uid('vc'), kind: kind, no: no, date: date, partnerId: partnerId, partnerName: partner ? partner.name : '',
          treasuryId: tr.id, treasuryName: tr.name, accCode: accCode, amount: baseAmount, origAmount: origAmount, origCurrency: cur,
          note: note, journalId: entry.id, status: 'معتمد', createdAt: KX.now()
        });
        const trDelta = (tr.currency || baseCur) === cur ? origAmount : KX.round2(baseAmount / (Number(tr.rate) || 1));
        await KX.Acc.adjustTreasury(tr.id, isRec ? trDelta : -trDelta);
        if (partner) await KX.Acc.adjustPartner(partner.id, isRec ? -baseAmount : baseAmount);
        UI.toast('تم ترحيل السند ' + no, 'success');
        m.close();
        KX.App.refresh();
      };
    };
  }

  PAGES.receipt_vouchers = function (root) { return renderSeparatedVouchersPage(root, 'receipt'); };
  PAGES.payment_vouchers = function (root) { return renderSeparatedVouchersPage(root, 'payment'); };
  PAGES.vouchers = function (root) { return renderSeparatedVouchersPage(root, 'receipt'); };
  /* ============================================================
     Part 2 of 2: Separated Incoming Checks (checks_in), Outgoing Checks (checks_out),
     Advanced Check Clearing Report (checks_clearing), Expenses, Transfers & Assets
     ============================================================ */

  async function renderSeparatedChecksPage(root, kind) {
    const isIncoming = kind === 'in';
    const s = await KX.DB.getSettings();
    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });
    const partners = (await KX.DB.all('partners')).filter(function (p) {
      return isIncoming ? p.kind === 'customer' : p.kind === 'supplier';
    });

    const allChecks = await KX.DB.all('checks').catch(function () { return []; });
    const list = allChecks.filter(function (c) { return c.kind === kind; }).sort(function (a, b) {
      return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
    });

    const pendingSum = KX.sum(list.filter(function (c) { return c.status === 'pending'; }).map(function (c) { return c.amount; }));
    const clearedSum = KX.sum(list.filter(function (c) { return c.status === 'cleared'; }).map(function (c) { return c.amount; }));
    const bouncedSum = KX.sum(list.filter(function (c) { return c.status === 'bounced'; }).map(function (c) { return c.amount; }));

    const pageTitle = isIncoming ? 'الشيكات الواردة' : 'الشيكات الصادرة';
    const pageIcon = isIncoming ? '📥' : '📤';
    const pageDesc = isIncoming
      ? 'إدارة مستقلة للشيكات المستلمة من العملاء — متابعة الاستحقاق، التحصيل للبنك، أو الارتداد'
      : 'إدارة مستقلة للشيكات الصادرة للموردين والجهات — متابعة مواعيد الصرف والخصم من الحساب البنكي';

    root.appendChild(UI.pageHeader(
      pageTitle,
      pageIcon,
      pageDesc,
      '<div class="flex-row" style="gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn ' + (isIncoming ? 'btn-green' : 'btn-primary') + '" id="chkAddBtn">➕ ' + (isIncoming ? 'استلام شيك وارد' : 'إصدار شيك صادر') + '</button>' +
        '<button type="button" class="btn btn-outline btn-sm" id="chkGoClearing">⚖️ تقرير المقاصة</button>' +
        UI.analyticsBtnHtml('chkSepAnalyticsBtn') +
      '</div>'
    ));

    document.getElementById('chkGoClearing').onclick = function () { KX.App.navigate('checks_clearing'); };

    document.getElementById('chkSepAnalyticsBtn').onclick = function () {
      UI.openAnalytics({
        title: pageTitle,
        getDataset: function () {
          const byBank = {}, byPartner = {};
          list.forEach(function (c) {
            byBank[c.bankName || 'أخرى'] = (byBank[c.bankName || 'أخرى'] || 0) + Number(c.amount || 0);
            byPartner[c.partnerName || 'طرف عام'] = (byPartner[c.partnerName || 'طرف عام'] || 0) + Number(c.amount || 0);
          });
          return {
            kpis: [
              { label: isIncoming ? 'تحت التحصيل' : 'مستحقة الصرف', val: pendingSum, prev: 0, color: 'c-amber' },
              { label: isIncoming ? 'محصّلة للبنك' : 'مسددة من البنك', val: clearedSum, prev: 0, color: 'c-green' },
              { label: 'مرتدة / مرفوضة', val: bouncedSum, prev: 0, color: 'c-red' }
            ],
            trendTitle: 'التوزيع حسب الحالة',
            trendLabels: [isIncoming ? 'تحت التحصيل' : 'مستحقة', isIncoming ? 'محصّلة' : 'مسددة', 'مرتدة'],
            trendSeries: [{ label: 'المبلغ', color: isIncoming ? '#10b981' : '#2563eb', data: [pendingSum, clearedSum, bouncedSum] }],
            breakdownTitle: 'التوزيع حسب البنك المسحوب عليه',
            breakdownItems: Object.keys(byBank).map(function (k) { return { label: k, val: byBank[k] }; }),
            sourceTitle: isIncoming ? 'أعلى العملاء (شيكات واردة)' : 'أعلى الموردين (شيكات صادرة)',
            sourceItems: Object.keys(byPartner).map(function (k) { return { label: k, val: byPartner[k] }; }).slice(0, 7),
            donutTitle: 'نسب حالات الشيكات',
            donutItems: [
              { label: isIncoming ? 'تحت التحصيل' : 'مستحقة الصرف', value: pendingSum, color: '#f59e0b' },
              { label: isIncoming ? 'محصّلة' : 'مسددة', value: clearedSum, color: '#10b981' },
              { label: 'مرتدة', value: bouncedSum, color: '#ef4444' }
            ]
          };
        }
      });
    };

    root.appendChild(UI.el(
      '<div class="kpi-row">' +
        UI.stat(isIncoming ? 'شيكات واردة تحت التحصيل' : 'شيكات صادرة مستحقة الدفع', KX.money(pendingSum), 'c-amber', list.filter(function (c) { return c.status === 'pending'; }).length + ' شيك') +
        UI.stat(isIncoming ? 'شيكات محصّلة ومودعة' : 'شيكات مسددة ومخصومة', KX.money(clearedSum), 'c-green', list.filter(function (c) { return c.status === 'cleared'; }).length + ' شيك') +
        UI.stat('شيكات مرتدة / مرفوضة', KX.money(bouncedSum), bouncedSum > 0 ? 'c-red' : 'c-cyan', list.filter(function (c) { return c.status === 'bounced'; }).length + ' شيك') +
        UI.stat('إجمالي المحفظة', KX.money(KX.round2(pendingSum + clearedSum + bouncedSum)), 'c-violet', list.length + ' شيك') +
      '</div>'
    ));

    let curPage = 1;
    const pageSize = 20;
    let fState = { q: '', status: '', fromDue: '', toDue: '', sort: 'due_asc' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث برقم الشيك أو اسم ' + (isIncoming ? 'العميل' : 'المورد') + ' أو البنك…',
      expanded: false,
      sortOptions: [
        { value: 'due_asc', label: 'تاريخ الاستحقاق (الأقرب أولاً)' },
        { value: 'due_desc', label: 'تاريخ الاستحقاق (الأبعد أولاً)' },
        { value: 'amt_desc', label: 'الأكبر مبلغاً' }
      ],
      filters: [
        {
          name: 'status', label: 'الحالة', type: 'select',
          options: [
            { value: '', label: 'الكل' },
            { value: 'pending', label: isIncoming ? 'تحت التحصيل' : 'مستحق الصرف' },
            { value: 'cleared', label: isIncoming ? 'محصّل' : 'مسدد' },
            { value: 'bounced', label: 'مرتد / مرفوض' }
          ]
        },
        { name: 'fromDue', label: 'استحقاق من', type: 'date' },
        { name: 'toDue', label: 'استحقاق إلى', type: 'date' }
      ],
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el(
      '<div class="card">' +
        '<div class="card-title">' +
          '<span>' + pageIcon + ' سجل ' + pageTitle + '</span>' +
          '<div id="chkExportHost" style="display:flex;gap:8px;"></div>' +
        '</div>' +
        '<div id="chkSepTable"></div>' +
        '<div id="chkSepPager"></div>' +
      '</div>'
    );
    root.appendChild(card);

    function getFiltered() {
      const out = list.filter(function (c) {
        if (fState.status && c.status !== fState.status) return false;
        if (fState.fromDue && (c.dueDate || '') < fState.fromDue) return false;
        if (fState.toDue && (c.dueDate || '') > fState.toDue) return false;
        if (fState.q) {
          const hay = [c.checkNo, c.partnerName, c.bankName].join(' ').toLowerCase();
          if (hay.indexOf(fState.q) === -1) return false;
        }
        return true;
      });
      if (fState.sort === 'due_desc') out.sort(function (a, b) { return String(b.dueDate || '').localeCompare(String(a.dueDate || '')); });
      else if (fState.sort === 'amt_desc') out.sort(function (a, b) { return Number(b.amount || 0) - Number(a.amount || 0); });
      return out;
    }

    function render() {
      const filtered = getFiltered();
      const slice = filtered.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('chkSepTable').innerHTML = UI.table({
        columns: [
          { label: 'رقم الشيك', key: 'checkNo', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: isIncoming ? 'العميل (الساحب)' : 'المورد (المستفيد)', key: 'partnerName', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'البنك المسحوب عليه', key: 'bankName', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'تاريخ الاستحقاق', key: 'dueDate', fmt: function (v) { return KX.dateAr(v); } },
          { label: 'المبلغ', key: 'amount', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
          {
            label: 'الحالة',
            fmt: function (r) {
              if (r.status === 'cleared') return UI.badge(isIncoming ? 'محصّل بالبنك' : 'مسدد من البنك', 'green');
              if (r.status === 'bounced') return UI.badge('مرتد / مرفوض', 'red');
              return UI.badge(isIncoming ? 'تحت التحصيل' : 'مستحق الدفع', 'amber');
            }
          },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              const acts = [
                { icon: '👁️', label: 'عرض بطاقة الشيك', onClick: function () { KX.App.navigate('check_detail', r.id); } }
              ];
              if (r.status === 'pending') {
                acts.push({
                  icon: '✅',
                  label: isIncoming ? 'تحصيل الشيك وإيداعه بالبنك' : 'صرف الشيك وخصمه من البنك',
                  onClick: async function () {
                    const tr = trs.find(function (t) { return t.id === r.treasuryId; }) || trs[0];
                    if (!tr) return UI.toast('أضف حساباً بنكياً أولاً', 'warn');
                    const lines = isIncoming
                      ? [{ code: tr.accountCode, debit: r.amount, credit: 0 }, { code: '1103', debit: 0, credit: r.amount }]
                      : [{ code: '2101', debit: r.amount, credit: 0 }, { code: tr.accountCode, debit: 0, credit: r.amount }];
                    await KX.Acc.post({
                      date: KX.today(), ref: 'CHK-' + r.checkNo,
                      memo: (isIncoming ? 'تحصيل شيك وارد رقم ' : 'صرف شيك صادر رقم ') + r.checkNo,
                      source: 'check', lines: lines
                    });
                    await KX.Acc.adjustTreasury(tr.id, isIncoming ? r.amount : -r.amount);
                    if (r.partnerId) await KX.Acc.adjustPartner(r.partnerId, isIncoming ? -r.amount : r.amount);
                    r.status = 'cleared';
                    r.clearedDate = KX.today();
                    await KX.DB.put('checks', r);
                    UI.toast('✅ تم ترحيل الشيك وتحديث البنك والطرف بنجاح', 'success');
                    KX.App.refresh();
                  }
                });
                acts.push({
                  icon: '⛔',
                  label: 'تسجيل كمرتد / مرفوض',
                  danger: true,
                  onClick: async function () {
                    r.status = 'bounced';
                    await KX.DB.put('checks', r);
                    UI.toast('تم تحديث حالة الشيك إلى مرتد', 'warn');
                    KX.App.refresh();
                  }
                });
              }
              return acts;
            }
          }
        ],
        rows: slice,
        emptyMsg: isIncoming ? 'لا توجد شيكات واردة مسجلة' : 'لا توجد شيكات صادرة مسجلة',
        onRow: function (r) { KX.App.navigate('check_detail', r.id); }
      });

      const ph = document.getElementById('chkSepPager');
      ph.innerHTML = '';
      ph.appendChild(UI.pagination({ total: filtered.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }

    function buildSepChecksExportData() {
      const rowsList = getFiltered();
      const pend = KX.sum(rowsList.filter(function (c) { return c.status === 'pending'; }).map(function (c) { return Number(c.amount || 0); }));
      const clr = KX.sum(rowsList.filter(function (c) { return c.status === 'cleared'; }).map(function (c) { return Number(c.amount || 0); }));
      const bnc = KX.sum(rowsList.filter(function (c) { return c.status === 'bounced'; }).map(function (c) { return Number(c.amount || 0); }));

      return {
        kpis: [
          { label: isIncoming ? 'تحت التحصيل' : 'مستحقة الصرف', value: KX.money(pend) },
          { label: isIncoming ? 'محصّلة للبنك' : 'مسددة من البنك', value: KX.money(clr) },
          { label: 'مرتدة / مرفوضة', value: KX.money(bnc) },
          { label: 'عدد الشيكات', value: String(rowsList.length) }
        ],
        chart: {
          title: 'توزيع ' + pageTitle + ' حسب الحالة',
          items: [
            { label: isIncoming ? 'تحت التحصيل' : 'مستحقة الصرف', value: pend, color: '#f59e0b' },
            { label: isIncoming ? 'محصّلة للبنك' : 'مسددة من البنك', value: clr, color: '#10b981' },
            { label: 'مرتدة / مرفوضة', value: bnc, color: '#ef4444' }
          ]
        },
        headers: ['رقم الشيك', isIncoming ? 'العميل (الساحب)' : 'المورد (المستفيد)', 'البنك', 'تاريخ الاستحقاق', 'المبلغ', 'الحالة'],
        rows: rowsList.map(function (c) {
          const stLabel = c.status === 'cleared' ? (isIncoming ? 'محصّل' : 'مسدد') : (c.status === 'bounced' ? 'مرتد' : (isIncoming ? 'تحت التحصيل' : 'مستحق'));
          return [c.checkNo, c.partnerName || '—', c.bankName || '—', c.dueDate, KX.fmt(c.amount), stLabel];
        })
      };
    }

    function directPrintSepChecks() {
      const d = buildSepChecksExportData();
      const kpiBar = '<div class="meta">' + d.kpis.map(function (k) { return '<span>' + k.label + ': <b>' + k.value + '</b></span>'; }).join('') + '</div>';
      const rowsHtml = d.rows.map(function (r, i) {
        return '<tr><td>' + (i + 1) + '</td>' + r.map(function (cell) { return '<td>' + KX.esc(cell) + '</td>'; }).join('') + '</tr>';
      }).join('');
      UI.printDoc(pageTitle,
        kpiBar + '<table><thead><tr><th>#</th>' + d.headers.map(function (h) { return '<th>' + KX.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rowsHtml + '</tbody></table>',
        { settings: s });
    }

    const expHost = document.getElementById('chkExportHost');
    const printSepBtn = UI.el('<button type="button" class="btn btn-outline btn-sm">🖨️ طباعة</button>');
    printSepBtn.onclick = directPrintSepChecks;
    expHost.appendChild(printSepBtn);
    if (UI.createExportDropdown) {
      expHost.appendChild(UI.createExportDropdown({
        title: pageTitle,
        filename: (isIncoming ? 'incoming_checks_' : 'outgoing_checks_') + KX.today(),
        settings: s,
        getData: buildSepChecksExportData
      }));
    }

    render();

    document.getElementById('chkAddBtn').onclick = async function () {
      await UI.formModal({
        title: isIncoming ? '📥تسجيل شيك وارد' : '📤 تسجيل شيك صادر',
        fields: [
          { name: 'checkNo', label: 'رقم الشيك *', type: 'text', required: true },
          { name: 'partnerId', label: isIncoming ? 'العميل (الساحب)' : 'المورد (المستفيد)', type: 'select', options: [{ value: '', label: '— اختر الطرف —' }].concat(partners.map(function (p) { return { value: p.id, label: p.name }; })) },
          { name: 'bankName', label: 'البنك المسحوب عليه *', type: 'text', required: true },
          { name: 'treasuryId', label: isIncoming ? 'حساب البنك للإيداع والتحصيل' : 'حساب البنك المسحوب منه', type: 'select', options: trs.map(function (t) { return { value: t.id, label: t.name }; }) },
          { name: 'dueDate', label: 'تاريخ الاستحقاق *', type: 'date', value: KX.today(), required: true },
          { name: 'amount', label: 'مبلغ الشيك *', type: 'number', required: true, min: 0.01, step: 0.01 },
          { name: 'note', label: 'ملاحظات', type: 'text' }
        ],
        submitLabel: '💾 حفظ الشيك',
        onSubmit: async function (v) {
          const partner = v.partnerId ? partners.find(function (p) { return p.id === v.partnerId; }) : null;
          await KX.DB.put('checks', {
            id: KX.uid('chk'),
            kind: kind,
            checkNo: v.checkNo.trim(),
            partnerId: v.partnerId || null,
            partnerName: partner ? partner.name : '',
            bankName: v.bankName.trim(),
            treasuryId: v.treasuryId,
            dueDate: v.dueDate,
            amount: Number(v.amount),
            note: v.note || '',
            status: 'pending',
            createdAt: KX.now()
          });
          await KX.DB.audit('check_create', (isIncoming ? 'شيك وارد رقم ' : 'شيك صادر رقم ') + v.checkNo);
          UI.toast('✅ تم تسجيل الشيك بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };
  }

  PAGES.checks_in = function (root) { return renderSeparatedChecksPage(root, 'in'); };
  PAGES.checks_out = function (root) { return renderSeparatedChecksPage(root, 'out'); };
  PAGES.checks = function (root) { return renderSeparatedChecksPage(root, 'in'); };

  /* ============================================================
     3. ADVANCED CHECK CLEARING & BANK RECONCILIATION REPORT
     ============================================================ */
  PAGES.checks_clearing = async function (root) {
    const s = await KX.DB.getSettings();
    const trs = await KX.DB.all('treasuries');
    const trMap = {};
    trs.forEach(function (t) { trMap[t.id] = t.name; });
    const allChecks = await KX.DB.all('checks').catch(function () { return []; });

    root.appendChild(UI.pageHeader(
      'تقرير مقاصة الشيكات والتسوية البنكية',
      '⚖️',
      'مطابقة ومقاصة الشيكات الواردة (أوراق القبض) مقابل الشيكات الصادرة (أوراق الدفع) حسب الفلتر المتقدم',
      '<div class="flex-row" style="gap:8px;flex-wrap:wrap;" id="clTopActions"></div>'
    ));

    const filterCard = UI.el(
      '<div class="card" style="margin-bottom:14px;">' +
        '<div class="card-title">🔍 الفلتر المتقدم للمقاصة البنكية</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>الحساب البنكي / الخزينة</label><select class="form-control" id="clTr"><option value="">جميع الحسابات البنكية</option>' +
            trs.map(function (t) { return '<option value="' + t.id + '">' + KX.esc(t.name) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="form-group"><label>حركة الشيك</label><select class="form-control" id="clKind"><option value="">الكل (الوارد + الصادر)</option><option value="in">📥 الشيكات الواردة فقط</option><option value="out">📤 الشيكات الصادرة فقط</option></select></div>' +
          '<div class="form-group"><label>حالة المقاصة</label><select class="form-control" id="clStatus"><option value="">جميع الحالات</option><option value="pending">⏳ تحت التحصيل / الصرف</option><option value="cleared">✅ تم التحصيل / السداد</option><option value="bounced">⛔ مرتد / مرفوض</option></select></div>' +
          '<div class="form-group"><label>من تاريخ استحقاق</label><input type="date" class="form-control" id="clFrom"></div>' +
          '<div class="form-group"><label>إلى تاريخ استحقاق</label><input type="date" class="form-control" id="clTo"></div>' +
          '<div class="form-group"><label>بحث بالرقم أو البنك أو الطرف</label><input class="form-control" id="clQ" placeholder="رقم شيك / بنك / عميل / مورد"></div>' +
        '</div>' +
        '<div id="clFilterBarActions" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">' +
          '<button type="button" class="btn btn-primary" id="clRunBtn">🔍 عرض التقرير وتحديث النتائج</button>' +
          '<button type="button" class="btn btn-outline" id="clPrintNowBtn">🖨️ طباعة</button>' +
          '<button type="button" class="btn btn-outline" id="clResetBtn">🔄 إعادة ضبط الفلتر</button>' +
        '</div>' +
      '</div>'
    );
    root.appendChild(filterCard);

    const kpiHost = UI.el('<div id="clKpis"></div>');
    const chartHost = UI.el('<div id="clChart" style="margin-bottom:14px;"></div>');
    const tableCard = UI.el(
      '<div class="card" id="clResultCard">' +
        '<div class="card-title"><span>📋 كشف المقاصة التفصيلي</span><div id="clActions" style="display:flex;gap:8px;"></div></div>' +
        '<div id="clTable"></div>' +
      '</div>'
    );
    root.appendChild(kpiHost);
    root.appendChild(chartHost);
    root.appendChild(tableCard);

    function getFilteredChecks() {
      const trId = document.getElementById('clTr').value;
      const kind = document.getElementById('clKind').value;
      const st = document.getElementById('clStatus').value;
      const from = document.getElementById('clFrom').value;
      const to = document.getElementById('clTo').value;
      const q = (document.getElementById('clQ').value || '').trim().toLowerCase();

      return allChecks.filter(function (c) {
        if (trId && c.treasuryId !== trId) return false;
        if (kind && c.kind !== kind) return false;
        if (st && c.status !== st) return false;
        if (from && (c.dueDate || '') < from) return false;
        if (to && (c.dueDate || '') > to) return false;
        if (q && ![c.checkNo, c.partnerName, c.bankName].join(' ').toLowerCase().includes(q)) return false;
        return true;
      }).sort(function (a, b) { return String(a.dueDate || '').localeCompare(String(b.dueDate || '')); });
    }

    function renderClearing() {
      const list = getFilteredChecks();
      const inTot = KX.sum(list.filter(function (c) { return c.kind === 'in'; }).map(function (c) { return Number(c.amount || 0); }));
      const outTot = KX.sum(list.filter(function (c) { return c.kind === 'out'; }).map(function (c) { return Number(c.amount || 0); }));
      const netClearing = KX.round2(inTot - outTot);

      kpiHost.innerHTML = '<div class="kpi-row">' +
        UI.stat('إجمالي الشيكات الواردة (+)', KX.money(inTot), 'c-green', list.filter(function (c) { return c.kind === 'in'; }).length + ' شيك وارد') +
        UI.stat('إجمالي الشيكات الصادرة (-)', KX.money(outTot), 'c-red', list.filter(function (c) { return c.kind === 'out'; }).length + ' شيك صادر') +
        UI.stat('صافي موقف المقاصة (الوارد − الصادر)', KX.money(netClearing), netClearing >= 0 ? 'c-cyan' : 'c-amber', netClearing >= 0 ? 'فائض سيولة لصالح المنشأة' : 'عجز يتطلب تغطية بنكية') +
        UI.stat('عدد الشيكات المطابقة للفلتر', KX.num(list.length), 'c-violet') +
      '</div>';

      chartHost.innerHTML = '<div class="card"><div class="card-title">📊 ميزان المقاصة (الوارد مقابل الصادر)</div>' +
        UI.chart.bar(
          ['الشيكات الواردة (+)', 'الشيكات الصادرة (-)', 'صافي المقاصة'],
          [{ label: 'القيمة', color: '#2563eb', data: [inTot, outTot, Math.max(0, netClearing)] }]
        ) +
      '</div>';

      document.getElementById('clTable').innerHTML = UI.table({
        columns: [
          { label: 'رقم الشيك', key: 'checkNo', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'الحركة', fmt: function (r) { return r.kind === 'in' ? UI.badge('📥 وارد (+)', 'green') : UI.badge('📤 صادر (-)', 'red'); } },
          { label: 'الطرف', key: 'partnerName', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'حساب البنك', fmt: function (r) { return KX.esc(trMap[r.treasuryId] || r.bankName || '—'); } },
          { label: 'تاريخ الاستحقاق', key: 'dueDate', fmt: function (v) { return KX.dateAr(v); } },
          {
            label: 'الأثر المالي',
            cls: 'num',
            fmt: function (r) {
              return r.kind === 'in'
                ? '<b style="color:var(--green);">+' + KX.money(r.amount) + '</b>'
                : '<b style="color:var(--red);">-' + KX.money(r.amount) + '</b>';
            }
          },
          {
            label: 'الحالة',
            fmt: function (r) {
              if (r.status === 'cleared') return UI.badge('تمت التسوية', 'green');
              if (r.status === 'bounced') return UI.badge('مرتد', 'red');
              return UI.badge('معلّق / تحت التحصيل', 'amber');
            }
          }
        ],
        rows: list,
        emptyMsg: 'لا توجد شيكات مطابقة لمعايير الفلتر المتقدم — سجّل شيكات واردة أو صادرة أولاً',
        onRow: function (r) { KX.App.navigate('check_detail', r.id); }
      });
    }

    function buildClearingExportData() {
      const list = getFilteredChecks();
      const inTot = KX.sum(list.filter(function (c) { return c.kind === 'in'; }).map(function (c) { return Number(c.amount || 0); }));
      const outTot = KX.sum(list.filter(function (c) { return c.kind === 'out'; }).map(function (c) { return Number(c.amount || 0); }));
      const netClearing = KX.round2(inTot - outTot);

      return {
        kpis: [
          { label: 'إجمالي الشيكات الواردة (+)', value: KX.money(inTot) },
          { label: 'إجمالي الشيكات الصادرة (-)', value: KX.money(outTot) },
          { label: 'صافي موقف المقاصة', value: KX.money(netClearing) },
          { label: 'عدد الشيكات', value: String(list.length) }
        ],
        chart: {
          title: 'ميزان المقاصة البنكية (الشيكات الواردة مقابل الصادرة)',
          items: [
            { label: 'الشيكات الواردة (+)', value: inTot, color: '#10b981' },
            { label: 'الشيكات الصادرة (-)', value: outTot, color: '#ef4444' },
            { label: 'صافي المقاصة (الوارد − الصادر)', value: Math.max(0, netClearing), color: '#2563eb' }
          ]
        },
        headers: ['رقم الشيك', 'الحركة', 'الطرف', 'الحساب البنكي', 'تاريخ الاستحقاق', 'المبلغ', 'الحالة'],
        rows: list.map(function (c) {
          const stLabel = c.status === 'cleared' ? 'تمت التسوية' : (c.status === 'bounced' ? 'مرتد / مرفوض' : 'تحت التحصيل');
          return [c.checkNo, c.kind === 'in' ? 'وارد (+)' : 'صادر (-)', c.partnerName || '—', trMap[c.treasuryId] || c.bankName || '—', c.dueDate, KX.fmt(c.amount), stLabel];
        })
      };
    }

    function directPrintReport() {
      const d = buildClearingExportData();
      const kpiBar = '<div class="meta">' + d.kpis.map(function (k) { return '<span>' + k.label + ': <b>' + k.value + '</b></span>'; }).join('') + '</div>';
      const rowsHtml = d.rows.map(function (r, i) {
        return '<tr><td>' + (i + 1) + '</td>' + r.map(function (cell) { return '<td>' + KX.esc(cell) + '</td>'; }).join('') + '</tr>';
      }).join('');
      UI.printDoc('تقرير مقاصة الشيكات والتسوية البنكية',
        kpiBar + '<table><thead><tr><th>#</th>' + d.headers.map(function (h) { return '<th>' + KX.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rowsHtml + '</tbody></table>',
        { settings: s });
    }

    const topActs = document.getElementById('clTopActions');
    const printBtn = UI.el('<button type="button" class="btn btn-outline btn-sm">🖨️ طباعة</button>');
    printBtn.onclick = directPrintReport;
    topActs.appendChild(printBtn);

    if (UI.createExportDropdown) {
      topActs.appendChild(UI.createExportDropdown({
        title: 'تقرير مقاصة الشيكات والتسوية البنكية',
        filename: 'checks_clearing_' + KX.today(),
        settings: s,
        getData: buildClearingExportData
      }));
      const filterBarActs = document.getElementById('clFilterBarActions');
      filterBarActs.insertBefore(UI.createExportDropdown({
        title: 'تقرير مقاصة الشيكات والتسوية البنكية',
        filename: 'checks_clearing_' + KX.today(),
        settings: s,
        getData: buildClearingExportData
      }), document.getElementById('clResetBtn'));
    }

    document.getElementById('clRunBtn').onclick = function () {
      renderClearing();
      document.getElementById('clResultCard').scrollIntoView({ behavior: 'smooth' });
      UI.toast('✅ تم عرض نتائج تقرير المقاصة', 'success');
    };
    document.getElementById('clPrintNowBtn').onclick = directPrintReport;
    document.getElementById('clResetBtn').onclick = function () {
      ['clTr', 'clKind', 'clStatus', 'clFrom', 'clTo', 'clQ'].forEach(function (id) { document.getElementById(id).value = ''; });
      renderClearing();
    };

    ['clTr', 'clKind', 'clStatus', 'clFrom', 'clTo', 'clQ'].forEach(function (id) {
      const el = document.getElementById(id);
      el.onchange = renderClearing;
      el.oninput = renderClearing;
    });

    renderClearing();
  };

  /* ============================================================
     4. EXPENSES, CROSS-CURRENCY TRANSFERS & FIXED ASSETS
     ============================================================ */
  PAGES.expenses = async function (root) {
    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });
    const accounts = (await KX.DB.all('accounts')).filter(function (a) { return a.type === 'مصروفات'; });
    const rows = (await KX.DB.all('expenses')).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });

    root.appendChild(UI.pageHeader('المصروفات', '💸', 'تسجيل المصروفات التشغيلية مع قيد صرف تلقائي',
      '<button class="btn btn-primary" id="exNew">➕ مصروف جديد</button>'));

    root.appendChild(UI.el('<div class="kpi-row">' + UI.stat('إجمالي المصروفات', KX.money(KX.sum(rows.map(function (r) { return r.amount; }))), 'c-red', rows.length + ' عملية') + '</div>'));
    root.appendChild(UI.el('<div class="card"><div id="exTable"></div></div>'));

    document.getElementById('exTable').innerHTML = UI.table({
      columns: [
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'الحساب', key: 'accCode', fmt: function (v, r) { return '<b class="mono">' + KX.esc(v) + '</b> ' + KX.esc(r.accName || ''); } },
        { label: 'المستفيد', key: 'beneficiary', fmt: function (v) { return KX.esc(v || '—'); } },
        { label: 'الخزينة / البنك', key: 'treasuryName' },
        { label: 'المبلغ', key: 'amount', fmt: function (v) { return '<b>' + KX.money(v) + '</b>'; }, cls: 'num' },
        { label: 'البيان', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } }
      ],
      rows: rows, emptyMsg: 'لا توجد مصروفات مسجلة',
      onRow: function (r) { KX.App.navigate('expense_detail', r.id); }
    });

    document.getElementById('exNew').onclick = async function () {
      await UI.formModal({
        title: 'تسجيل مصروف جديد',
        fields: [
          { name: 'date', label: 'التاريخ', type: 'date', value: KX.today(), required: true },
          { name: 'accCode', label: 'حساب المصروف', type: 'select', required: true, options: accounts.map(function (a) { return { value: a.code, label: a.code + ' — ' + a.name }; }) },
          { name: 'amount', label: 'المبلغ', type: 'number', required: true, min: 0.01, step: 0.01 },
          { name: 'treasuryId', label: 'ادفع من', type: 'select', required: true, options: trs.map(function (t) { return { value: t.id, label: t.name + ' (' + KX.fmt(t.balance) + ')' }; }) },
          { name: 'beneficiary', label: 'المستفيد', type: 'text' },
          { name: 'note', label: 'البيان', type: 'text' }
        ],
        submitLabel: 'حفظ وصرف',
        onSubmit: async function (v) {
          const tr = await KX.DB.get('treasuries', v.treasuryId);
          const acc = await KX.DB.get('accounts', v.accCode);
          const seq = await KX.DB.nextNo('expense');
          const ref = 'EXP-' + String(100 + seq);
          const entry = await KX.Acc.post({
            date: v.date, ref: ref, memo: 'مصروف: ' + (v.note || acc.name), source: 'expense',
            lines: [{ code: v.accCode, debit: v.amount, credit: 0 }, { code: tr.accountCode, debit: 0, credit: v.amount }]
          });
          await KX.DB.put('expenses', {
            id: KX.uid('ex'), no: ref, date: v.date, accCode: v.accCode, accName: acc.name,
            amount: v.amount, treasuryId: tr.id, treasuryName: tr.name,
            beneficiary: v.beneficiary || '', note: v.note || '', journalId: entry.id, createdAt: KX.now()
          });
          await KX.Acc.adjustTreasury(tr.id, -v.amount);
          UI.toast('تم تسجيل المصروف وصرف القيمة', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  PAGES.treasury_transfers = async function (root) {
    const baseCur = KX.currency();
    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });
    root.appendChild(UI.pageHeader('تحويلات بين الخزائن والبنوك', '💱', 'نقل سيولة بين الخزائن والبنوك (نفس العملة أو بين عملات مختلفة)'));

    const card = UI.el('<div class="card"><div class="form-grid">' +
      '<div class="form-group"><label>من خزينة / حساب *</label><select class="form-control" id="ttFrom">' + trs.map(function (t) {
        const cur = t.currency || baseCur;
        return '<option value="' + t.id + '" data-rate="' + (t.rate || 1) + '">' + KX.esc(t.name) + ' (' + KX.fmt(t.balance) + ' ' + cur + ')</option>';
      }).join('') + '</select></div>' +
      '<div class="form-group"><label>إلى خزينة / حساب *</label><select class="form-control" id="ttTo">' + trs.map(function (t) {
        const cur = t.currency || baseCur;
        return '<option value="' + t.id + '" data-rate="' + (t.rate || 1) + '">' + KX.esc(t.name) + ' (' + KX.fmt(t.balance) + ' ' + cur + ')</option>';
      }).join('') + '</select></div>' +
      '<div class="form-group"><label>المبلغ المُحوَّل *</label><input type="number" class="form-control num" id="ttAmt" min="0.01" step="0.01"></div>' +
      '<div class="form-group"><label>سعر الصرف</label><input type="number" class="form-control num" id="ttRate" value="1" min="0.0001" step="0.0001"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-primary" id="ttGo">💱 تنفيذ التحويل</button></div></div></div>');
    root.appendChild(card);

    document.getElementById('ttGo').onclick = async function () {
      const fromId = document.getElementById('ttFrom').value, toId = document.getElementById('ttTo').value;
      const srcAmt = Number(document.getElementById('ttAmt').value || 0);
      const srcRate = Number(document.getElementById('ttRate').value || 1);
      if (fromId === toId) return UI.toast('اختر خزينتين مختلفتين', 'warn');
      if (!(srcAmt > 0)) return UI.toast('أدخل مبلغاً صحيحاً', 'warn');
      const from = await KX.DB.get('treasuries', fromId), to = await KX.DB.get('treasuries', toId);
      const baseVal = KX.round2(srcAmt * srcRate);
      const dstAmt = (from.currency || baseCur) === (to.currency || baseCur) ? srcAmt : KX.round2(baseVal / (Number(to.rate) || 1));

      await KX.Acc.post({
        date: KX.today(), ref: 'TRF-' + String(Date.now()).slice(-6),
        memo: 'تحويل سيولة: ' + from.name + ' → ' + to.name, source: 'transfer',
        lines: [{ code: to.accountCode, debit: baseVal, credit: 0 }, { code: from.accountCode, debit: 0, credit: baseVal }]
      });
      await KX.Acc.adjustTreasury(from.id, -srcAmt);
      await KX.Acc.adjustTreasury(to.id, dstAmt);
      UI.toast('تم تنفيذ التحويل بنجاح', 'success');
      KX.App.refresh();
    };
  };

  PAGES.assets = async function (root) {
    const s = await KX.DB.getSettings();
    const rows = (await KX.DB.all('assets')).sort(function (a, b) { return (b.date + b.createdAt).localeCompare(a.date + a.createdAt); });
    const trs = (await KX.DB.all('treasuries')).filter(function (t) { return t.active !== false; });

    root.appendChild(UI.pageHeader('الأصول الثابتة والإهلاك', '🏗️', 'سجل الأصول مع الإهلاك الشهري بالقسط الثابت',
      '<div class="flex-row" style="gap:8px;"><button class="btn btn-primary" id="asNew">➕ إضافة أصل</button><button class="btn btn-outline" id="asDep">⚙️ ترحيل إهلاك الشهر</button></div>'));

    root.appendChild(UI.el('<div class="card"><div id="asTable"></div></div>'));
    document.getElementById('asTable').innerHTML = UI.table({
      columns: [
        { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'الأصل', key: 'name' },
        { label: 'التكلفة', key: 'cost', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'مجمع الإهلاك', key: 'accDep', fmt: function (v) { return KX.money(v); }, cls: 'num' },
        { label: 'القيمة الدفترية', fmt: function (v, r) { return '<b>' + KX.money(KX.round2(r.cost - r.accDep)) + '</b>'; }, cls: 'num' }
      ],
      rows: rows, emptyMsg: 'لا توجد أصول مسجلة',
      onRow: function (r) { KX.App.navigate('asset_detail', r.id); }
    });

    document.getElementById('asNew').onclick = async function () {
      await UI.formModal({
        title: 'إضافة أصل ثابت',
        fields: [
          { name: 'name', label: 'اسم الأصل', type: 'text', required: true },
          { name: 'cost', label: 'تكلفة الشراء', type: 'number', required: true, min: 0.01, step: 0.01 },
          { name: 'lifeMonths', label: 'العمر الإنتاجي (بالأشهر)', type: 'number', required: true, min: 1 },
          { name: 'date', label: 'تاريخ الشراء', type: 'date', value: KX.today(), required: true },
          { name: 'treasuryId', label: 'الخزينة / البنك', type: 'select', options: trs.map(function (t) { return { value: t.id, label: t.name }; }) }
        ],
        submitLabel: 'حفظ الأصل',
        onSubmit: async function (v) {
          const seq = await KX.DB.nextNo('asset');
          const code = (s.prefixes.asset || 'AST-') + String((s.nextSeq.asset || 1) + seq - 1);
          const tr = await KX.DB.get('treasuries', v.treasuryId);
          const entry = await KX.Acc.post({ date: v.date, ref: code, memo: 'شراء أصل ثابت: ' + v.name, source: 'asset', lines: [{ code: '1201', debit: v.cost, credit: 0 }, { code: tr.accountCode, debit: 0, credit: v.cost }] });
          await KX.Acc.adjustTreasury(tr.id, -v.cost);
          await KX.DB.put('assets', { id: KX.uid('as'), code: code, name: v.name, cost: v.cost, lifeMonths: v.lifeMonths, monthlyDep: KX.round2(v.cost / v.lifeMonths), accDep: 0, date: v.date, journalId: entry.id, createdAt: KX.now() });
          UI.toast('تم تسجيل الأصل بنجاح', 'success');
          KX.App.refresh();
        }
      });
    };

    document.getElementById('asDep').onclick = async function () {
      const month = KX.monthOf(KX.today());
      const active = rows.filter(function (r) { return r.accDep < r.cost - 0.01 && (!r.lastDepMonth || r.lastDepMonth < month); });
      if (!active.length) return UI.toast('لا توجد أصول مستحقة للإهلاك هذا الشهر', 'info');
      const total = KX.sum(active.map(function (r) { return Math.min(r.monthlyDep, r.cost - r.accDep); }));
      await KX.Acc.post({ date: KX.today(), ref: 'DEP-' + month, memo: 'إهلاك شهري — ' + month, source: 'depreciation', lines: [{ code: '5105', debit: total, credit: 0 }, { code: '1202', debit: 0, credit: total }] });
      for (const r of active) { r.accDep = KX.round2(r.accDep + Math.min(r.monthlyDep, r.cost - r.accDep)); r.lastDepMonth = month; await KX.DB.put('assets', r); }
      UI.toast('تم ترحيل الإهلاك الشهري', 'success');
      KX.App.refresh();
    };
  };
})();
