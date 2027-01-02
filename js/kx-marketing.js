/* ============================================================================
   Korvexa Cloud ERP v20.6 — Enterprise E-Marketing, Promo Codes & Loyalty + BI
   Full Replacement:
   - Interactive Analytics Button (📊) in Marketing Dashboard & Campaigns
   - Smart Row Action Dropdown Menu (•••) with WhatsApp Send, ROI Tracker, Toggle & Delete
   - Collapsible Standard Search/Filter/Sort Bar (UI.filterBar) & Numeric Pagination (UI.pagination)
   - WhatsApp deep links, Promo code engine & Customer Loyalty Points
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const Mkt = (KX.Mkt = {});
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* ---------- Segments ---------- */
  Mkt.SEGMENTS = [
    { id: 'all', name: 'كل العملاء', icon: '👥' },
    { id: 'vip', name: 'العملاء المميزون (أعلى شراء)', icon: '💎' },
    { id: 'overdue', name: 'عملاء عليهم مستحقات', icon: '⏳' },
    { id: 'inactive', name: 'عملاء بلا شراء 60 يوماً', icon: '😴' }
  ];

  Mkt.segmentCustomers = async function (segId) {
    const customers = await KX.DB.byIndex('partners', 'kind', 'customer');
    const docs = (await KX.DB.all('salesDocs')).filter(function (d) {
      return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد' && d.partnerId;
    });
    if (segId === 'all') return customers;
    if (segId === 'overdue') return customers.filter(function (c) { return (c.balance || 0) > 0.01; });
    const spend = {}, last = {};
    docs.forEach(function (d) {
      spend[d.partnerId] = (spend[d.partnerId] || 0) + d.totals.total;
      if (!last[d.partnerId] || d.date > last[d.partnerId]) last[d.partnerId] = d.date;
    });
    if (segId === 'vip') {
      const sorted = customers.slice().sort(function (a, b) { return (spend[b.id] || 0) - (spend[a.id] || 0); });
      return sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.2)));
    }
    if (segId === 'inactive') {
      const cut = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
      return customers.filter(function (c) { return !last[c.id] || last[c.id] < cut; });
    }
    return customers;
  };

  /* ---------- Loyalty hook (called after each sale) ---------- */
  Mkt.onSale = async function (doc) {
    try {
      const s = await KX.DB.getSettings();
      if (!s.loyalty.enabled || !doc.partnerId) return;
      if (!(doc.kind === 'invoice' || doc.kind === 'pos') || doc.status !== 'معتمد') return;
      const pts = Math.floor(doc.totals.total / 100 * (s.loyalty.earnPer100 || 1));
      if (pts <= 0) return;
      const partner = await KX.DB.get('partners', doc.partnerId);
      if (!partner) return;
      partner.loyaltyPts = (partner.loyaltyPts || 0) + pts;
      await KX.DB.put('partners', partner);
      await KX.DB.put('loyaltyLog', {
        id: KX.uid('ll'), partnerId: partner.id, partnerName: partner.name, date: doc.date,
        type: 'earn', points: pts, ref: doc.no, note: 'نقاط مكتسبة من الفاتورة', createdAt: KX.now()
      });
    } catch (e) { console.warn('[loyalty]', e); }
  };

  /* ---------- Promo codes ---------- */
  Mkt.checkPromo = async function (code, total) {
    const rows = await KX.DB.byIndex('promoCodes', 'code', String(code || '').trim().toUpperCase());
    const pc = rows[0];
    if (!pc) throw new Error('كود الخصم غير موجود');
    if (pc.active === false) throw new Error('كود الخصم موقوف');
    if (pc.validUntil && pc.validUntil < KX.today()) throw new Error('انتهت صلاحية كود الخصم');
    if (pc.usageLimit && (pc.used || 0) >= pc.usageLimit) throw new Error('تم استهلاك عدد مرات الكود');
    if (pc.minTotal && total < pc.minTotal) throw new Error('الحد الأدنى للفاتورة لاستخدام الكود: ' + KX.money(pc.minTotal));
    return pc;
  };

  Mkt.consumePromo = async function (pc) {
    pc.used = (pc.used || 0) + 1;
    await KX.DB.put('promoCodes', pc);
  };

  function openMktBiModal(campaigns, promos, customers, salesDocs) {
    UI.openAnalytics({
      title: 'التسويق الإلكتروني والولاء',
      getDataset: function (days) {
        const curStart = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
        const okSales = salesDocs.filter(function (d) { return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد' && d.date >= curStart; });
        const promoSales = okSales.filter(function (d) { return d.promoCode; });
        const promoRev = KX.sum(promoSales.map(function (d) { return d.totals.total; }));
        const sentMsgs = KX.sum(campaigns.map(function (c) { return Number(c.sent || 0); }));
        const totPts = KX.sum(customers.map(function (c) { return Number(c.loyaltyPts || 0); }));

        const byChannel = {};
        campaigns.forEach(function (c) {
          const ch = { whatsapp: 'واتساب', email: 'بريد إلكتروني', sms: 'رسائل SMS' }[c.channel] || c.channel;
          byChannel[ch] = (byChannel[ch] || 0) + Number(c.sent || 0);
        });
        const chItems = Object.keys(byChannel).map(function (k) { return { label: k, val: byChannel[k] }; });

        const topPromos = promos.slice()
          .map(function (p) { return { label: p.code, val: Number(p.used || 0) }; })
          .sort(function (a, b) { return b.val - a.val; }).slice(0, 7);

        return {
          kpis: [
            { label: 'مبيعات أكواد الخصم بالفترة', val: promoRev, prev: 0, color: 'c-green' },
            { label: 'إجمالي الرسائل التسويقية المرسلة', val: sentMsgs, prev: 0, color: 'c-cyan' },
            { label: 'رصيد نقاط ولاء العملاء', val: totPts, prev: 0, color: 'c-violet' }
          ],
          trendTitle: 'أداء القنوات التسويقية',
          trendLabels: chItems.length ? chItems.map(function (x) { return x.label; }) : ['واتساب', 'بريد', 'SMS'],
          trendSeries: [
            { label: 'الرسائل المرسلة', color: '#2563eb', data: chItems.length ? chItems.map(function (x) { return x.val; }) : [0, 0, 0] }
          ],
          breakdownTitle: 'أكثر أكواد الخصم استخداماً',
          breakdownItems: topPromos.length ? topPromos : [{ label: 'لا توجد أكواد', val: 0 }],
          sourceTitle: 'توزيع الرسائل حسب القناة',
          sourceItems: chItems.length ? chItems : [{ label: 'لا توجد حملات', val: 0 }],
          donutTitle: 'حالة أكواد الخصم',
          donutItems: [
            { label: 'نشط', value: promos.filter(function (p) { return p.active !== false; }).length, color: '#10b981' },
            { label: 'موقوف', value: promos.filter(function (p) { return p.active === false; }).length, color: '#ef4444' }
          ]
        };
      }
    });
  }

  /* ============================================================
     PAGE: marketing dashboard
     ============================================================ */
  PAGES.mkt_dash = async function (root) {
    const [campaigns, promos, s, salesDocs] = await Promise.all([
      KX.DB.all('campaigns'), KX.DB.all('promoCodes'), KX.DB.getSettings(), KX.DB.all('salesDocs')
    ]);
    const customers = await Mkt.segmentCustomers('all');
    const activePromos = promos.filter(function (p) { return p.active !== false; }).length;
    const sentMsgs = KX.sum(campaigns.map(function (c) { return c.sent || 0; }));

    root.appendChild(UI.pageHeader(
      'لوحة التسويق الإلكتروني',
      '📣',
      'حملات واتساب/بريد/SMS، أكواد خصم، وبرنامج نقاط ولاء — بديل برامج التسويق الخارجية',
      '<div class="page-actions" style="display:flex;gap:8px;">' +
        '<button class="btn btn-primary" data-go="mkt_campaigns">📨 حملة جديدة</button>' +
        '<button class="btn btn-cyan" data-go="mkt_promo">🎟️ كود خصم</button>' +
        UI.analyticsBtnHtml('mktBiBtn') +
      '</div>'
    ));

    document.getElementById('mktBiBtn').onclick = function () {
      openMktBiModal(campaigns, promos, customers, salesDocs);
    };

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('قاعدة العملاء', KX.num(customers.length), 'c-cyan', 'أهداف التسويق') +
      UI.stat('الحملات', KX.num(campaigns.length), 'c-amber', sentMsgs + ' رسالة مرسلة') +
      UI.stat('أكواد الخصم النشطة', KX.num(activePromos), 'c-green') +
      UI.stat('برنامج الولاء', s.loyalty.enabled ? 'مفعّل ✅' : 'غير مفعّل', s.loyalty.enabled ? 'c-green' : 'c-red', 'كسب ' + (s.loyalty.earnPer100 || 0) + ' نقطة/100') +
      '</div>'));

    const ch = campaigns.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); }).slice(0, 8);
    root.appendChild(UI.el('<div class="card"><div class="card-title">📨 آخر الحملات</div>' + UI.table({
      columns: [
        { label: 'الحملة', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
        { label: 'القناة', key: 'channel', fmt: function (v) { return UI.badge({ whatsapp: 'واتساب', email: 'بريد', sms: 'SMS' }[v] || v, 'violet'); } },
        { label: 'الشريحة', key: 'segName' },
        { label: 'المرسل', key: 'sent', fmt: function (v) { return KX.num(v || 0); }, cls: 'num' },
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } }
      ],
      rows: ch, emptyMsg: 'لا توجد حملات — أنشئ أول حملة تسويقية',
      onRow: function () { KX.App.navigate('mkt_campaigns'); }
    }) + '</div>'));

    root.querySelectorAll('[data-go]').forEach(function (el) { el.onclick = function () { KX.App.navigate(el.getAttribute('data-go')); }; });
  };

  /* ============================================================
     PAGE: campaigns (With 📊 + ••• Menu + FilterBar)
     ============================================================ */
  PAGES.mkt_campaigns = async function (root) {
    const [campaigns, promos, salesDocs] = await Promise.all([
      KX.DB.all('campaigns'), KX.DB.all('promoCodes'), KX.DB.all('salesDocs')
    ]);
    const customers = await Mkt.segmentCustomers('all');
    campaigns.sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });

    root.appendChild(UI.pageHeader(
      'الحملات التسويقية',
      '📨',
      'أنشئ حملة، اختر شريحة العملاء، وابعت عبر واتساب (روابط مباشرة جاهزة) أو بريد/SMS',
      '<div class="flex-row" style="gap:8px;">' +
        '<button class="btn btn-primary" id="cAdd">+ حملة جديدة</button>' +
        UI.analyticsBtnHtml('campBiBtn') +
      '</div>'
    ));

    document.getElementById('campBiBtn').onclick = function () {
      openMktBiModal(campaigns, promos, customers, salesDocs);
    };

    let fState = { q: '', channel: '' };
    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم الحملة أو محتوى الرسالة…',
      expanded: false,
      filters: [
        { name: 'channel', label: 'القناة', type: 'select', options: [{ value: '', label: 'جميع القنوات' }, { value: 'whatsapp', label: 'واتساب' }, { value: 'email', label: 'بريد إلكتروني' }, { value: 'sms', label: 'رسائل SMS' }] }
      ],
      onFilter: function (st) { fState = st; render(); },
      onReset: function (st) { fState = st; render(); }
    });
    root.appendChild(fb.el);

    const card = UI.el('<div class="card"><div id="campTbl"></div></div>');
    root.appendChild(card);

    async function openSendModal(c) {
      const targets = await Mkt.segmentCustomers(c.segId);
      const body = targets.map(function (t) {
        const msg = encodeURIComponent(String(c.template).replace(/\{name\}/g, t.name || 'عميلنا العزيز'));
        if (c.channel === 'whatsapp') {
          const phone = String(t.phone || '').replace(/[^0-9]/g, '');
          return '<tr><td><b>' + KX.esc(t.name) + '</b></td><td dir="ltr" class="mono">' + KX.esc(t.phone || '—') + '</td>' +
            '<td>' + (phone ? '<a class="btn btn-green btn-sm" href="https://wa.me' + phone + '?text=' + msg + '" target="_blank">💬 واتساب</a>' : '<span class="badge red">بلا هاتف</span>') + '</td></tr>';
        }
        return '<tr><td><b>' + KX.esc(t.name) + '</b></td><td>' + KX.esc(t.email || '—') + '</td>' +
          '<td><button class="btn btn-outline btn-sm" onclick="navigator.clipboard.writeText(document.getElementById(\'msgbody\').textContent)">📋 نسخ الرسالة</button></td></tr>';
      }).join('');
      const m = UI.modal({
        title: '📤 إرسال حملة: ' + c.name + ' (' + targets.length + ' عميل)',
        wide: true,
        body: '<div class="form-hint" style="margin-bottom:10px;">' + (c.channel === 'whatsapp' ? 'اضغط واتساب أمام كل عميل لفتح المحادثة برسالة جاهزة باسمه.' : 'انسخ الرسالة الموحدة أدناه لإرسالها عبر البريد أو SMS.') + '</div>' +
          '<div id="msgbody" style="background:var(--primary-50);padding:12px;border-radius:10px;font-weight:700;margin-bottom:12px;white-space:pre-wrap;">' + KX.esc(c.template.replace(/\{name\}/g, 'عميلنا العزيز')) + '</div>' +
          '<div class="table-wrap" style="max-height:300px;overflow:auto;"><table class="kx-table"><thead><tr><th>العميل</th><th>الجهة</th><th>إجراء</th></tr></thead><tbody>' + body + '</tbody></table></div>',
        footer: true
      });
      const done = UI.el('<button class="btn btn-primary">✅ تسجيل الحملة كمرسلة (' + targets.length + ')</button>');
      done.onclick = async function () {
        c.sent = targets.length; c.status = 'مرسلة'; c.sentAt = KX.now();
        await KX.DB.put('campaigns', c);
        await KX.DB.audit('campaign_sent', 'حملة ' + c.name + ' — ' + targets.length + ' مستهدف');
        m.close();
        UI.toast('تم تسجيل الحملة', 'success');
        KX.App.refresh();
      };
      m.foot.appendChild(done);
    }

    async function openRoiModal(c) {
      const targets = await Mkt.segmentCustomers(c.segId);
      const ids = targets.map(function (t) { return t.id; });
      const docs = salesDocs.filter(function (d) {
        return d.partnerId && ids.includes(d.partnerId) && d.date >= c.date && (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد';
      });
      const total = KX.sum(docs.map(function (d) { return d.totals.total; }));
      UI.modal({
        title: '📈 عائد حملة: ' + c.name,
        body: '<div class="kpi-row">' +
          UI.stat('مبيعات العملاء المستهدفين بعد الحملة', KX.money(total), 'c-green', docs.length + ' فاتورة منذ ' + KX.dateAr(c.date)) +
          '</div>' + (docs.length ? '<div class="form-hint">تتبع العائد يقارن فواتير الشريحة المستهدفة بعد تاريخ الحملة.</div>' : '<div class="alert-box ok" style="display:block;">لا توجد مبيعات مسجلة للشريحة بعد الحملة حتى الآن.</div>'),
        footer: true
      });
    }

    function render() {
      const list = campaigns.filter(function (c) {
        if (fState.channel && c.channel !== fState.channel) return false;
        if (fState.q && !(c.name + ' ' + (c.template || '')).toLowerCase().includes(fState.q)) return false;
        return true;
      });

      document.getElementById('campTbl').innerHTML = UI.table({
        columns: [
          { label: 'الحملة', key: 'name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.template || '') + '</div>'; } },
          { label: 'القناة', key: 'channel', fmt: function (v) { return UI.badge({ whatsapp: 'واتساب', email: 'بريد', sms: 'SMS' }[v] || v, 'violet'); } },
          { label: 'الشريحة', key: 'segName', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'المرسل', key: 'sent', fmt: function (v) { return KX.num(v || 0); }, cls: 'num' },
          { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              return [
                { icon: '📤', label: 'إرسال الحملة / فتح روابط واتساب', onClick: function () { openSendModal(r); } },
                { icon: '📈', label: 'قياس عائد الحملة (ROI)', onClick: function () { openRoiModal(r); } },
                { divider: true },
                {
                  icon: '🗑️',
                  label: 'حذف الحملة',
                  danger: true,
                  onClick: async function () {
                    if (!(await UI.confirm('حذف الحملة؟', { danger: true }))) return;
                    await KX.DB.del('campaigns', r.id);
                    KX.App.refresh();
                  }
                }
              ];
            }
          }
        ],
        rows: list, emptyMsg: 'لا توجد حملات مطابقة'
      });
    }
    render();

    document.getElementById('cAdd').onclick = async function () {
      await UI.formModal({
        title: 'حملة تسويقية جديدة',
        wide: true,
        fields: [
          { name: 'name', label: 'اسم الحملة', required: true, hint: 'مثال: عرض رمضان على الأجهزة' },
          { name: 'channel', label: 'القناة', type: 'select', required: true, options: [{ value: 'whatsapp', label: 'واتساب (روابط مباشرة)' }, { value: 'email', label: 'بريد إلكتروني' }, { value: 'sms', label: 'رسائل SMS' }] },
          { name: 'segId', label: 'شريحة العملاء المستهدفة', type: 'select', required: true, options: Mkt.SEGMENTS.map(function (sg) { return { value: sg.id, label: sg.icon + ' ' + sg.name }; }) },
          { name: 'template', label: 'نص الرسالة', type: 'textarea', required: true, value: 'مرحباً {name} 👋\nيسعدنا إبلاغك عن أحدث العروض لدينا! تفضل بزيارتنا أو اطلب أونلاين.', hint: 'استخدم {name} ليتم استبدالها باسم العميل تلقائياً' }
        ],
        submitLabel: 'إنشاء الحملة',
        onSubmit: async function (v) {
          const seg = Mkt.SEGMENTS.find(function (x) { return x.id === v.segId; });
          await KX.DB.put('campaigns', {
            id: KX.uid('cp'), name: v.name, channel: v.channel, segId: v.segId, segName: seg ? seg.name : '',
            template: v.template, date: KX.today(), sent: 0, status: 'جاهزة', createdAt: KX.now()
          });
          UI.toast('تم إنشاء الحملة — اختر إرسال من قائمة الإجراءات', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ============================================================
     PAGE: promo codes (With ••• Menu)
     ============================================================ */
  PAGES.mkt_promo = async function (root) {
    const promos = await KX.DB.all('promoCodes');
    root.appendChild(UI.pageHeader('أكواد الخصم الترويجية', '🎟️',
      'أكواد تُطبَّق مباشرة في نقاط البيع وفواتير المبيعات',
      '<button class="btn btn-primary" id="pAdd">+ كود جديد</button>'));

    root.appendChild(UI.el('<div class="card">' + UI.table({
      columns: [
        { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono" style="font-size:1.05rem;color:var(--primary);">' + KX.esc(v) + '</b>'; } },
        { label: 'القيمة', fmt: function (v, r) { return r.type === 'percent' ? r.value + '%' : KX.money(r.value); }, cls: 'num' },
        { label: 'الحد الأدنى', key: 'minTotal', fmt: function (v) { return v ? KX.money(v) : '—'; }, cls: 'num' },
        { label: 'صالح حتى', key: 'validUntil', fmt: function (v) { return v ? KX.dateAr(v) : 'دائم'; } },
        { label: 'الاستخدام', fmt: function (v, r) { return KX.num(r.used || 0) + (r.usageLimit ? ' / ' + r.usageLimit : ''); }, cls: 'num' },
        { label: 'الحالة', key: 'active', fmt: function (v) { return v === false ? UI.badge('موقوف', 'red') : UI.badge('نشط', 'green'); } },
        {
          label: 'الإجراءات',
          cls: 'num',
          actions: function (r) {
            return [
              {
                icon: r.active === false ? '▶️' : '⏸️',
                label: r.active === false ? 'تنشيط الكود' : 'إيقاف الكود مؤقتاً',
                onClick: async function () {
                  r.active = r.active === false;
                  await KX.DB.put('promoCodes', r);
                  KX.App.refresh();
                }
              },
              { divider: true },
              {
                icon: '🗑️',
                label: 'حذف الكود',
                danger: true,
                onClick: async function () {
                  if (!(await UI.confirm('حذف الكود؟', { danger: true }))) return;
                  await KX.DB.del('promoCodes', r.id);
                  KX.App.refresh();
                }
              }
            ];
          }
        }
      ],
      rows: promos, emptyMsg: 'لا توجد أكواد خصم'
    }) + '</div>'));

    document.getElementById('pAdd').onclick = async function () {
      await UI.formModal({
        title: 'كود خصم جديد',
        fields: [
          { name: 'code', label: 'الكود (إنجليزي)', required: true, hint: 'مثال: SALE20' },
          { name: 'type', label: 'نوع الخصم', type: 'select', options: [{ value: 'percent', label: 'نسبة مئوية %' }, { value: 'fixed', label: 'قيمة ثابتة من الإجمالي' }] },
          { name: 'value', label: 'القيمة', type: 'number', required: true, min: 0, step: 0.01 },
          { name: 'minTotal', label: 'الحد الأدنى للفاتورة', type: 'number', min: 0, step: 0.01, value: 0 },
          { name: 'validUntil', label: 'صالح حتى (تاريخ)', type: 'date' },
          { name: 'usageLimit', label: 'حد الاستخدام (عدد مرات)', type: 'number', min: 0, value: 0 }
        ],
        submitLabel: 'حفظ الكود',
        onSubmit: async function (v) {
          const code = String(v.code).trim().toUpperCase();
          const exists = await KX.DB.byIndex('promoCodes', 'code', code);
          if (exists.length) throw new Error('الكود موجود بالفعل');
          await KX.DB.put('promoCodes', {
            id: KX.uid('pc'), code: code, type: v.type, value: v.value,
            minTotal: v.minTotal || 0, validUntil: v.validUntil || '',
            usageLimit: v.usageLimit || 0, used: 0, active: true, createdAt: KX.now()
          });
          await KX.DB.audit('promo_create', 'كود خصم جديد: ' + code);
          UI.toast('تم حفظ الكود — يعمل الآن في نقاط البيع', 'success');
          KX.App.refresh();
        }
      });
    };
  };

  /* ============================================================
     PAGE: loyalty
     ============================================================ */
  PAGES.mkt_loyalty = async function (root) {
    const s = await KX.DB.getSettings();
    const log = (await KX.DB.all('loyaltyLog')).sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
    const customers = (await KX.DB.byIndex('partners', 'kind', 'customer')).filter(function (c) { return (c.loyaltyPts || 0) > 0; });

    root.appendChild(UI.pageHeader('برنامج الولاء والنقاط', '💎',
      'نقاط تُكتسب من كل فاتورة وتُستبدل بخصم في نقاط البيع',
      '<button class="btn btn-green" id="ldRedeem">🎁 استبدال نقاط لعميل</button>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">إعدادات البرنامج</div><div class="form-grid">' +
      '<div class="form-group"><label>تفعيل البرنامج</label><select class="form-control" id="ldOn"><option value="yes"' + (s.loyalty.enabled ? ' selected' : '') + '>مفعّل</option><option value="no"' + (!s.loyalty.enabled ? ' selected' : '') + '>موقوف</option></select></div>' +
      '<div class="form-group"><label>نقاط مكتسبة لكل 100 من قيمة الفاتورة</label><input type="number" class="form-control" id="ldEarn" value="' + (s.loyalty.earnPer100 || 1) + '" min="0" step="0.5"></div>' +
      '<div class="form-group"><label>عدد النقاط المطلوبة لخصم 1 ' + KX.currency() + '</label><input type="number" class="form-control" id="ldRed" value="' + (s.loyalty.redeemRate || 100) + '" min="1"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-primary" id="ldSave">💾 حفظ</button></div>' +
      '</div></div>'));

    document.getElementById('ldSave').onclick = async function () {
      await KX.DB.saveSettings({
        loyalty: {
          enabled: document.getElementById('ldOn').value === 'yes',
          earnPer100: Number(document.getElementById('ldEarn').value) || 1,
          redeemRate: Number(document.getElementById('ldRed').value) || 100
        }
      });
      UI.toast('تم حفظ إعدادات الولاء', 'success');
    };

    document.getElementById('ldRedeem').onclick = async function () {
      if (!customers.length) return UI.toast('لا يوجد عملاء بنقاط بعد', 'warn');
      await UI.formModal({
        title: 'استبدال نقاط بخصم',
        fields: [
          { name: 'partnerId', label: 'العميل', type: 'select', required: true, options: customers.map(function (c) { return { value: c.id, label: c.name + ' — ' + (c.loyaltyPts || 0) + ' نقطة' }; }) },
          { name: 'points', label: 'عدد النقاط المستبدلة', type: 'number', required: true, min: 1 }
        ],
        submitLabel: 'تنفيذ الاستبدال',
        onSubmit: async function (vv) {
          const c = customers.find(function (x) { return x.id === vv.partnerId; });
          if (vv.points > (c.loyaltyPts || 0)) throw new Error('النقاط المطلوبة أكبر من رصيد العميل');
          const amount = KX.round2(vv.points / (s.loyalty.redeemRate || 100));
          c.loyaltyPts = KX.round2((c.loyaltyPts || 0) - vv.points);
          await KX.DB.put('partners', c);
          await KX.DB.put('loyaltyLog', {
            id: KX.uid('ll'), partnerId: c.id, partnerName: c.name, date: KX.today(),
            type: 'redeem', points: vv.points, ref: '', note: 'استبدال بخصم قيمته ' + amount, createdAt: KX.now()
          });
          await KX.DB.audit('loyalty_redeem', 'استبدال ' + vv.points + ' نقطة — ' + c.name);
          UI.toast('تم الاستبدال — خصم بقيمة ' + KX.money(amount) + ' (طبّقه في الفاتورة)', 'success');
          KX.App.refresh();
        }
      });
    };

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('عملاء بنقاط', KX.num(customers.length), 'c-cyan') +
      UI.stat('إجمالي النقاط المكتسبة', KX.num(KX.sum(log.filter(function (l) { return l.type === 'earn'; }).map(function (l) { return l.points; }))), 'c-green') +
      UI.stat('نقاط مستبدلة', KX.num(KX.sum(log.filter(function (l) { return l.type === 'redeem'; }).map(function (l) { return l.points; }))), 'c-amber') +
      '</div>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">أعلى العملاء نقاطاً</div>' + UI.table({
      columns: [
        { label: 'العميل', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
        { label: 'الهاتف', key: 'phone', fmt: function (v) { return '<span dir="ltr">' + KX.esc(v || '—') + '</span>'; } },
        { label: 'النقاط', key: 'loyaltyPts', fmt: function (v) { return '<b>' + KX.num(v) + '</b>'; }, cls: 'num' }
      ],
      rows: customers.sort(function (a, b) { return (b.loyaltyPts || 0) - (a.loyaltyPts || 0); }), emptyMsg: 'لا يوجد عملاء بنقاط — فعّل البرنامج وابدأ البيع'
    }) + '</div>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">حركة النقاط (آخر 50)</div>' + UI.table({
      columns: [
        { label: 'التاريخ', key: 'date', fmt: function (v) { return KX.dateAr(v); } },
        { label: 'العميل', key: 'partnerName' },
        { label: 'النوع', key: 'type', fmt: function (v) { return UI.badge(v === 'earn' ? 'اكتساب' : 'استبدال', v === 'earn' ? 'green' : 'amber'); } },
        { label: 'النقاط', key: 'points', fmt: function (v) { return (v > 0 ? '+' : '') + KX.num(v); }, cls: 'num' },
        { label: 'المرجع', key: 'ref', fmt: function (v) { return '<span class="mono">' + KX.esc(v || '—') + '</span>'; } },
        { label: 'ملاحظة', key: 'note', fmt: function (v) { return KX.esc(v || '—'); } }
      ],
      rows: log.slice(0, 50), emptyMsg: 'لا توجد حركات نقاط بعد'
    }) + '</div>'));
  };
})();
