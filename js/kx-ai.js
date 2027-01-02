/* =========================================================
   Korvexa Cloud ERP v10 — kx-ai.js
   On-device AI layer (works fully offline):
   - sales forecasting (linear regression + trend)
   - smart insights (slow movers, overdue AR, cash runway,
     expense anomalies, stockout risks)
   - Arabic assistant chat answering questions over live data
   ========================================================= */
(function () {
  'use strict';

  const KX = window.KX;
  const AI = (KX.AI = {});
  const PAGES = KX.pages;
  const UI = KX.UI;

  /* ---------- data helpers ---------- */
  AI.salesDocs = async function () {
    return (await KX.DB.all('salesDocs')).filter(function (d) {
      return (d.kind === 'invoice' || d.kind === 'pos') && d.status === 'معتمد';
    });
  };

  AI.monthlySales = async function (n) {
    const docs = await AI.salesDocs();
    const by = {};
    docs.forEach(function (d) {
      const m = KX.monthOf(d.date);
      by[m] = KX.round2((by[m] || 0) + d.totals.total);
    });
    const months = Object.keys(by).sort().slice(-(n || 12));
    return { months: months, values: months.map(function (m) { return by[m]; }), map: by };
  };

  /** Linear regression forecast for next month. */
  AI.forecast = async function () {
    const ms = await AI.monthlySales(12);
    if (ms.months.length < 2) return null;
    const xs = ms.months.map(function (m, i) { return i; });
    const ys = ms.values;
    const n = xs.length;
    let sx = 0, sy = 0, sxy = 0, sxx = 0;
    for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxy += xs[i] * ys[i]; sxx += xs[i] * xs[i]; }
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1);
    const intercept = (sy - slope * sx) / n;
    const next = Math.max(0, KX.round2(intercept + slope * n));
    const trend = slope > 0 ? 'صاعد' : slope < 0 ? 'هابط' : 'مستقر';
    const pct = ms.values.length >= 2 && ms.values[ms.values.length - 2] > 0
      ? KX.round2((ms.values[ms.values.length - 1] - ms.values[ms.values.length - 2]) / ms.values[ms.values.length - 2] * 100)
      : 0;
    return { next: next, trend: trend, slope: KX.round2(slope), lastChangePct: pct, months: ms.months, values: ms.values };
  };

  /** All smart insights (max 8). */
  AI.insights = async function () {
    const out = [];
    const docs = await AI.salesDocs();
    const fc = await AI.forecast();
    if (fc) {
      out.push({
        icon: '🔮', tone: 'blue', title: 'توقع مبيعات الشهر القادم: ' + KX.money(fc.next),
        text: 'الاتجاه العام ' + fc.trend + (fc.lastChangePct ? ' (آخر تغير شهري ' + (fc.lastChangePct > 0 ? '+' : '') + fc.lastChangePct + '%)' : '') + ' — النموذج انحدار خطي على آخر ' + fc.months.length + ' أشهر.'
      });
    }
    // top customer
    const byCust = {};
    docs.forEach(function (d) { if (d.partnerId) byCust[d.partnerId] = (byCust[d.partnerId] || 0) + d.totals.total; });
    const custs = await KX.DB.all('partners');
    const topC = Object.keys(byCust).sort(function (a, b) { return byCust[b] - byCust[a]; })[0];
    if (topC) {
      const c = custs.find(function (x) { return x.id === topC; });
      if (c) out.push({ icon: '💎', tone: 'green', title: 'أفضل عميل: ' + c.name + ' بقيمة ' + KX.money(byCust[topC]), text: 'فكّر في عرض خصم ولاء له للحفاظ على العلاقة.' });
    }
    // slow movers
    const prods = await KX.DB.all('products');
    const sold = {};
    docs.forEach(function (d) { d.lines.forEach(function (l) { sold[l.productId] = true; }); });
    const slow = prods.filter(function (p) { return !sold[p.id] && (p.qtyAll || 0) > 0; });
    if (slow.length) {
      const val = KX.sum(slow.map(function (p) { return (p.qtyAll || 0) * (p.cost || 0); }));
      out.push({ icon: '🐌', tone: 'amber', title: slow.length + ' صنف راكد بدون أي مبيعات', text: 'قيمة مخزون متجمدة ' + KX.money(val) + ' — جهّز حملة خصم من وحدة التسويق.' });
    }
    // overdue AR
    const today = new Date();
    let over60 = 0;
    docs.forEach(function (d) {
      const rem = d.totals.total - d.paid;
      if (rem > 0.01) {
        const days = Math.floor((today - new Date(d.date)) / 86400000);
        if (days > 60) over60 += rem;
      }
    });
    if (over60 > 0) out.push({ icon: '⏰', tone: 'red', title: 'ذمم متأخرة أكثر من 60 يوماً: ' + KX.money(over60), text: 'ابدأ حملة تحصيل عبر واتساب من لوحة التسويق (شريحة العملاء المتأخرين).' });
    // cash runway
    const trs = await KX.DB.all('treasuries');
    const cash = KX.sum(trs.map(function (t) { return t.balance; }));
    const journal = (await KX.DB.all('journal')).filter(function (e) { return !e.reversed; });
    const expByMonth = {};
    journal.forEach(function (e) {
      e.lines.forEach(function (l) {
        if (l.code && l.code.startsWith('51')) {
          const m = KX.monthOf(e.date);
          expByMonth[m] = (expByMonth[m] || 0) + l.debit;
        }
      });
    });
    const expMonths = Object.keys(expByMonth);
    if (expMonths.length >= 2 && cash > 0) {
      const avgExp = KX.sum(expMonths.sort().slice(-3).map(function (m) { return expByMonth[m]; })) / Math.min(3, expMonths.length);
      if (avgExp > 0) {
        out.push({ icon: '💰', tone: 'cyan', title: 'مدى النقد الحالي: ' + KX.fmt(Math.floor(cash / avgExp * 30)) + ' يوم تقريباً', text: 'بناءً على متوسط مصروفات آخر 3 أشهر (' + KX.money(avgExp) + '/شهر) ورصيد النقد ' + KX.money(cash) + '.' });
      }
    }
    // low stock
    const low = prods.filter(function (p) { return p.minQty > 0 && (p.qtyAll || 0) <= p.minQty; });
    if (low.length) out.push({ icon: '📦', tone: 'amber', title: low.length + ' صنف وصل للحد الأدنى', text: 'أنشئ فواتير شراء قبل نفادها — أكثر الأصناف حرجاً: ' + (low[0] ? low[0].name : '') + '.' });
    // expense anomaly
    if (expMonths.length >= 3) {
      const sorted = expMonths.sort();
      const lastM = expByMonth[sorted[sorted.length - 1]];
      const prevAvg = KX.sum(sorted.slice(-4, -1).map(function (m) { return expByMonth[m]; })) / 3;
      if (prevAvg > 0 && lastM > prevAvg * 1.5) {
        out.push({ icon: '⚠️', tone: 'red', title: 'ارتفاع غير معتاد في المصروفات (' + KX.round2((lastM - prevAvg) / prevAvg * 100) + '% عن المتوسط)', text: 'راجع سجل المصروفات لآخر شهر للتأكد من الحركات.' });
      }
    }
    return out.slice(0, 8);
  };

  /* ============================================================
     PAGE: AI assistant chat
     ============================================================ */
  PAGES.ai_assistant = async function (root) {
    root.appendChild(UI.pageHeader('المساعد الذكي — Korvexa AI', '🤖',
      'يحلل بياناتك الحية ويجيب بالأرقام — يعمل بالكامل على جهازك بدون إنترنت'));

    const card = UI.el('<div class="card chat-card"><div id="chatLog" class="chat-log"></div>' +
      '<div class="chat-chips" id="chatChips"></div>' +
      '<div class="flex-row" style="margin-top:10px;">' +
      '<input class="form-control" id="chatInput" placeholder="اسأل عن مبيعاتك، مخزونك، عملاءك، التدفق النقدي..." style="flex:1;">' +
      '<button class="btn btn-primary" id="chatSend">إرسال ➤</button></div></div>');
    root.appendChild(card);

    const log = document.getElementById('chatLog');
    const CHIPS = ['توقع المبيعات القادمة', 'أفضل عملائي؟', 'المنتجات الراكدة', 'الوضع النقدي', 'الذمم المتأخرة', 'نصيحة اليوم', 'ملخص المحاسبة', 'تحليل المصروفات'];
    document.getElementById('chatChips').innerHTML = CHIPS.map(function (c) { return '<button class="chip" data-chip="' + c + '">' + c + '</button>'; }).join('');

    function bubble(html, mine) {
      const el = UI.el('<div class="chat-msg ' + (mine ? 'me' : 'ai') + '"><div class="cb">' + html + '</div></div>');
      log.appendChild(el);
      log.scrollTop = log.scrollHeight;
      return el;
    }
    bubble('أهلاً بك 👋 أنا <b>Korvexa AI</b> — أذاكر بيانات شركتك لحظياً وأجيبك بالأرقام. اسألني أو اضغط على أحد الاقتراحات أدناه.', false);

    async function answer(q) {
      const s = await KX.DB.getSettings();
      const text = String(q);
      const has = function () {
        for (let i = 0; i < arguments.length; i++) if (text.includes(arguments[i])) return true;
        return false;
      };

      if (has('توقع', 'الشهر القادم', 'قادم', 'تنبؤ')) {
        const fc = await AI.forecast();
        if (!fc) return bubble('لا توجد مبيعات كافية للتنبؤ بعد (أحتاج فاتورتين على الأقل في شهور مختلفة).', false);
        return bubble('<b>🔮 توقع مبيعات الشهر القادم: ' + KX.money(fc.next) + '</b><div class="form-hint" style="margin-top:6px;">الاتجاه ' + fc.trend + ' — متوسط ال ' + fc.months.length + ' أشهر الأخيرة: ' + KX.money(KX.sum(fc.values) / fc.values.length) + '</div>' +
          UI.chart.line(fc.months.concat(['التوقع']), [{ label: 'المبيعات', color: '#2563eb', data: fc.values.concat([fc.next]) }], { colors: ['#2563eb'] }), false);
      }
      if (has('أفضل', 'عميل', 'عملاء')) {
        const docs = await AI.salesDocs();
        const by = {};
        docs.forEach(function (d) { if (d.partnerId) by[d.partnerId] = (by[d.partnerId] || 0) + d.totals.total; });
        const custs = await KX.DB.all('partners');
        const rows = Object.keys(by).map(function (id) {
          const c = custs.find(function (x) { return x.id === id; });
          return { name: c ? c.name : '—', val: by[id] };
        }).sort(function (a, b) { return b.val - a.val; }).slice(0, 5);
        if (!rows.length) return bubble('لا توجد مبيعات مسجلة على عملاء بعد — أنشئ فواتير لأسماء العملاء ثم اسألني مرة أخرى.', false);
        return bubble('<b>💎 أفضل 5 عملاء حسب قيمة الشراء:</b>' + UI.table({
          columns: [{ label: '#', fmt: function (v, r, i) { return i + 1; } }, { label: 'العميل', key: 'name' }, { label: 'قيمة الشراء', key: 'val', fmt: function (v) { return KX.money(v); }, cls: 'num' }],
          rows: rows
        }), false);
      }
      if (has('راكدة', 'بطيء', 'متجمدة')) {
        const docs = await AI.salesDocs();
        const sold = {};
        docs.forEach(function (d) { d.lines.forEach(function (l) { sold[l.productId] = true; }); });
        const prods = await KX.DB.all('products');
        const slow = prods.filter(function (p) { return !sold[p.id] && (p.qtyAll || 0) > 0; });
        const val = KX.sum(slow.map(function (p) { return (p.qtyAll || 0) * (p.cost || 0); }));
        return bubble('<b>🐌 أصناف راكدة بدون مبيعات: ' + slow.length + ' صنف بقيمة ' + KX.money(val) + '</b>' +
          (slow.length ? '<div class="form-hint" style="margin:8px 0;">أمثلة: ' + slow.slice(0, 5).map(function (p) { return KX.esc(p.name); }).join('، ') + '</div><div class="form-hint">نصيحة: أنشئ كود خصم ترويجي لهذه الأصناف من وحدة التسويق.</div>' : ''), false);
      }
      if (has('نقدي', 'النقد', 'الخزينة', 'سيولة')) {
        const trs = await KX.DB.all('treasuries');
        const cash = KX.sum(trs.map(function (t) { return t.balance; }));
        return bubble('<b>💰 الوضع النقدي الحالي: ' + KX.money(cash) + '</b>' + UI.table({
          columns: [{ label: 'الخزينة / البنك', key: 'name' }, { label: 'الرصيد', key: 'balance', fmt: function (v) { return KX.money(v); }, cls: 'num' }],
          rows: trs.map(function (t) { return { name: t.name, balance: t.balance }; })
        }), false);
      }
      if (has('متأخر', 'ذمم', 'تحصيل')) {
        const docs = await AI.salesDocs();
        const today2 = new Date();
        const rows = [];
        docs.forEach(function (d) {
          const rem = d.totals.total - d.paid;
          if (rem > 0.01) {
            const days = Math.floor((today2 - new Date(d.date)) / 86400000);
            if (days > 30) rows.push({ no: d.no, name: d.partnerName, days: days, rem: KX.round2(rem) });
          }
        });
        rows.sort(function (a, b) { return b.days - a.days; });
        const tot = KX.sum(rows.map(function (r) { return r.rem; }));
        return bubble('<b>⏰ ذمم متأخرة أكثر من 30 يوماً: ' + KX.money(tot) + ' على ' + rows.length + ' فاتورة</b>' +
          (rows.length ? UI.table({
            columns: [{ label: 'الفاتورة', key: 'no', fmt: function (v) { return '<b class="mono">' + v + '</b>'; } }, { label: 'العميل', key: 'name' }, { label: 'الأيام', key: 'days', cls: 'num' }, { label: 'المتبقي', key: 'rem', fmt: function (v) { return KX.money(v); }, cls: 'num' }],
            rows: rows.slice(0, 8)
          }) + '<div class="form-hint" style="margin-top:8px;">ابعت حملة واتساب لشريحة "عملاء عليهم مستحقات" من وحدة التسويق.</div>' : 'كل الفواتير تحت 30 يوماً — أداء تحصيل ممتاز ✅'), false);
      }
      if (has('نصيحة', 'توصية', 'ماذا أفعل')) {
        const ins = (await AI.insights()).slice(0, 3);
        return bubble('<b>🧭 أقوى 3 رؤى الآن:</b><div style="margin-top:8px;">' + ins.map(function (i) { return '<div style="margin-bottom:8px;">' + i.icon + ' <b>' + i.title + '</b><div class="form-hint">' + i.text + '</div></div>'; }).join('') + '</div>', false);
      }
      if (has('محاسبة', 'قائمة الدخل', 'ربح', 'خسارة')) {
        const journal = (await KX.DB.all('journal')).filter(function (e) { return !e.reversed; });
        let rev = 0, exp = 0;
        journal.forEach(function (e) {
          e.lines.forEach(function (l) {
            if (l.code === '4101' || l.code === '4102') rev += l.credit;
            if (l.code && l.code.startsWith('51')) exp += l.debit;
          });
        });
        const profit = KX.round2(rev - exp);
        return bubble('<b>📊 ملخص الأداء المحاسبي:</b><div class="kpi-row" style="margin-top:10px;">' +
          UI.stat('الإيرادات', KX.money(rev), 'c-green') + UI.stat('المصروفات والتكاليف', KX.money(exp), 'c-red') +
          UI.stat('صافي الربح/الخسارة', KX.money(profit), profit >= 0 ? 'c-green' : 'c-red') + '</div>' +
          '<div class="form-hint">راجع قائمة الدخل الكاملة من شاشة المحاسبة.</div>', false);
      }
      if (has('مصروف', 'تكاليف', 'ارتفاع')) {
        const journal = (await KX.DB.all('journal')).filter(function (e) { return !e.reversed; });
        const byMonth = {};
        journal.forEach(function (e) {
          e.lines.forEach(function (l) {
            if (l.code && l.code.startsWith('51')) {
              const m = KX.monthOf(e.date);
              byMonth[m] = KX.round2((byMonth[m] || 0) + l.debit);
            }
          });
        });
        const months = Object.keys(byMonth).sort().slice(-6);
        return bubble('<b>⚠️ تحليل المصروفات الشهرية:</b>' + UI.chart.bar(months.length ? months : ['-'], [{ label: 'المصروفات', color: '#dc2626', data: months.map(function (m) { return byMonth[m]; }) }]), false);
      }
      if (has('مخزون', 'أصناف', 'منتجات')) {
        const prods = await KX.DB.all('products');
        const val = KX.sum(prods.map(function (p) { return (p.qtyAll || 0) * (p.cost || 0); }));
        const low = prods.filter(function (p) { return p.minQty > 0 && (p.qtyAll || 0) <= p.minQty; });
        return bubble('<b>📦 المخزون: ' + prods.length + ' صنف بقيمة ' + KX.money(val) + '</b><div class="form-hint" style="margin-top:6px;">' + (low.length ? 'تنبيه: ' + low.length + ' صنف تحت الحد الأدنى — أهمها: ' + KX.esc(low[0].name) : 'كل الأرصدة فوق الحد الأدنى ✅') + '</div>', false);
      }
      if (has('رواتب', 'موظف', 'مرتب')) {
        const runs = (await KX.DB.all('payrollRuns')).filter(function (r) { return r.status !== 'مسودة'; });
        const emps = (await KX.DB.all('employees')).filter(function (e) { return e.active !== false; });
        return bubble('<b>👔 الموارد البشرية:</b> ' + emps.length + ' موظف نشط — ' + runs.length + ' مسير رواتب معتمد بإجمالي صافي ' + KX.money(KX.sum(runs.map(function (r) { return r.net; }))) + '.<div class="form-hint" style="margin-top:6px;">البصمة المدمجة تحسب الغياب والتأخير والأوفر تايم وتضبط الاستقطاعات تلقائياً في كل مسير.</div>', false);
      }
      if (has('بيع', 'مبيعات', 'اليوم')) {
        const docs = await AI.salesDocs();
        const today3 = KX.today();
        const month = KX.monthOf(today3);
        const dt = KX.sum(docs.filter(function (d) { return d.date === today3; }).map(function (d) { return d.totals.total; }));
        const dm = KX.sum(docs.filter(function (d) { return KX.monthOf(d.date) === month; }).map(function (d) { return d.totals.total; }));
        return bubble('<b>🧾 المبيعات:</b> اليوم ' + KX.money(dt) + ' — الشهر الحالي ' + KX.money(dm) + ' على ' + docs.filter(function (d) { return KX.monthOf(d.date) === month; }).length + ' فاتورة.', false);
      }
      return bubble('لم أفهم السؤال تماماً 🤔 جرّب: "توقع المبيعات القادمة"، "أفضل عملائي"، "المنتجات الراكدة"، "الوضع النقدي"، "الذمم المتأخرة"، "ملخص المحاسبة"، أو "نصيحة اليوم".', false);
    }

    async function ask(q) {
      if (!q.trim()) return;
      bubble(KX.esc(q), true);
      const input = document.getElementById('chatInput');
      input.value = '';
      const th = bubble('<span class="typing">Korvexa AI يحلل بياناتك…</span>', false);
      try {
        await answer(q);
        th.remove();
      } catch (e) {
        th.remove();
        bubble('تعذر التحليل: ' + KX.esc(e.message), false);
      }
    }
    document.getElementById('chatSend').onclick = function () { ask(document.getElementById('chatInput').value); };
    document.getElementById('chatInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(this.value); });
    document.querySelectorAll('[data-chip]').forEach(function (b) {
      b.onclick = function () { ask(b.getAttribute('data-chip')); };
    });
  };
})();
