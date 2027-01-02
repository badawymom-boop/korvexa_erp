/* ============================================================================
   Korvexa Cloud ERP v19.3 — Unified Enterprise UI, BI Analytics & Print/PDF Engine
   Full Replacement (Part 1 of 2):
   - Smart Row Action Dropdown Menu (UI.openRowMenu)
   - Full-Viewport Responsive BI Analytics Dashboard (UI.openAnalytics)
   - Print + PDF Split Dropdown ("🖨️ طباعة ▾")
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const UI = (KX.UI = {});

  UI.el = function (html) {
    const t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  };

  /* ---------- Toast ---------- */
  let toastHost = null;
  function ensureToastHost() {
    if (!toastHost || !document.body.contains(toastHost)) {
      toastHost = UI.el('<div class="toast-host"></div>');
      document.body.appendChild(toastHost);
    }
    return toastHost;
  }
  UI.toast = function (msg, type) {
    const icons = { success: '✅', error: '⛔', warn: '⚠️', info: 'ℹ️' };
    const t = UI.el('<div class="toast ' + (type || 'info') + '"><span>' + (icons[type] || icons.info) + '</span><span>' + KX.esc(msg) + '</span></div>');
    ensureToastHost().appendChild(t);
    setTimeout(function () {
      t.style.transition = 'opacity .3s'; t.style.opacity = '0';
      setTimeout(function () { t.remove(); }, 320);
    }, 3400);
  };

  /* ---------- Modal ---------- */
  UI.modal = function (opts) {
    const wide = opts.wide ? ' wide' : '';
    const ov = UI.el(
      '<div class="modal-overlay">' +
        '<div class="modal-box' + wide + '">' +
          '<div class="modal-head"><h3>' + KX.esc(opts.title || '') + '</h3>' +
          '<button type="button" class="icon-btn" data-close>✕</button></div>' +
          '<div class="modal-body"></div>' +
          (opts.footer === false ? '' : '<div class="modal-foot"></div>') +
        '</div>' +
      '</div>');
    const body = ov.querySelector('.modal-body');
    const foot = ov.querySelector('.modal-foot');
    if (typeof opts.body === 'string') body.innerHTML = opts.body;
    else if (opts.body) body.appendChild(opts.body);

    function close() { ov.remove(); }
    ov.querySelector('[data-close]').onclick = close;
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    return { el: ov, body: body, foot: foot, close: close };
  };

  UI.confirm = function (msg, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      const m = UI.modal({
        title: opts.title || 'تأكيد الإجراء',
        body: '<p style="font-weight:700;font-size:.92rem;">' + KX.esc(msg) + '</p>',
        footer: true
      });
      const yes = UI.el('<button class="btn ' + (opts.danger ? 'btn-red' : 'btn-primary') + '">' + KX.esc(opts.okLabel || 'تأكيد') + '</button>');
      const no = UI.el('<button class="btn btn-outline">إلغاء</button>');
      yes.onclick = function () { m.close(); resolve(true); };
      no.onclick = function () { m.close(); resolve(false); };
      m.foot.appendChild(yes); m.foot.appendChild(no);
    });
  };

  /* ---------- Form modal (schema-driven) ---------- */
  function fieldEl(f) {
    const wrap = UI.el('<div class="form-group"><label>' + KX.esc(f.label) + (f.required ? ' *' : '') + '</label></div>');
    let input;
    if (f.type === 'select') {
      input = UI.el('<select class="form-control"></select>');
      (f.options || []).forEach(function (o) {
        const val = typeof o === 'object' ? o.value : o;
        const lbl = typeof o === 'object' ? o.label : o;
        const op = document.createElement('option');
        op.value = val; op.textContent = lbl;
        input.appendChild(op);
      });
      input.value = f.value != null ? f.value : '';
    } else if (f.type === 'textarea') {
      input = UI.el('<textarea class="form-control"></textarea>');
      input.value = f.value != null ? f.value : '';
    } else if (f.type === 'checkbox') {
      wrap.innerHTML = '<label class="check-line" style="margin-top:20px;"><input type="checkbox"> ' + KX.esc(f.label) + '</label>';
      input = wrap.querySelector('input');
      input.checked = !!f.value;
    } else {
      input = UI.el('<input class="form-control" type="' + (f.type || 'text') + '">');
      input.value = f.value != null ? f.value : '';
      if (f.min != null) input.min = f.min;
      if (f.step != null) input.step = f.step;
      if (f.placeholder) input.placeholder = f.placeholder;
      if (f.readonly) input.readOnly = true;
    }
    input.name = f.name;
    input.id = 'ff_' + f.name;
    wrap.appendChild(input);
    if (f.hint) wrap.appendChild(UI.el('<div class="form-hint">' + KX.esc(f.hint) + '</div>'));
    return { wrap: wrap, input: input, def: f };
  }

  UI.formModal = function (opts) {
    return new Promise(function (resolve) {
      const m = UI.modal({ title: opts.title, wide: opts.wide, body: '<div class="form-grid"></div>', footer: true });
      const grid = m.body.querySelector('.form-grid');
      const defs = [];
      (opts.fields || []).forEach(function (f) {
        const fe = fieldEl(f);
        grid.appendChild(fe.wrap);
        defs.push(fe);
      });
      const submit = UI.el('<button class="btn btn-primary">💾 ' + KX.esc(opts.submitLabel || 'حفظ') + '</button>');
      const cancel = UI.el('<button class="btn btn-outline">إلغاء</button>');
      m.foot.appendChild(submit); m.foot.appendChild(cancel);

      async function doSubmit() {
        const values = {};
        let missing = null;
        defs.forEach(function (fe) {
          const f = fe.def;
          let v;
          if (f.type === 'checkbox') v = fe.input.checked;
          else if (f.type === 'number') v = fe.input.value === '' ? null : Number(fe.input.value);
          else v = fe.input.value;
          if (f.required && (v === null || v === '' || v === undefined)) { if (!missing) missing = f.label; fe.input.style.borderColor = 'var(--red)'; }
          else fe.input.style.borderColor = '';
          values[f.name] = v;
        });
        if (missing) { UI.toast('أكمل الحقل المطلوب: ' + missing, 'warn'); return; }
        try {
          if (opts.onSubmit) await opts.onSubmit(values);
        } catch (err) {
          UI.toast(err.message || 'تعذر الحفظ', 'error');
          return;
        }
        m.close();
        resolve(values);
      }
      submit.onclick = doSubmit;
      cancel.onclick = function () { m.close(); resolve(null); };
      m.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); doSubmit(); } });
      setTimeout(function () { if (defs[0]) defs[0].input.focus(); }, 60);
    });
  };

  /* ---------- Page scaffolding ---------- */
  UI.pageHeader = function (title, icon, desc, actionsHTML) {
    return UI.el(
      '<div class="page-header">' +
        '<div><h2 class="page-title"><span class="t-ico">' + icon + '</span>' + KX.esc(title) + '</h2>' +
        (desc ? '<div class="page-desc">' + KX.esc(desc) + '</div>' : '') + '</div>' +
        '<div class="page-actions">' + (actionsHTML || '') + '</div>' +
      '</div>');
  };

  UI.stat = function (label, value, cls, hint) {
    return '<div class="stat-card ' + (cls || '') + '"><div class="s-label">' + KX.esc(label) + '</div>' +
      '<div class="s-value">' + value + '</div>' + (hint ? '<div class="s-hint">' + KX.esc(hint) + '</div>' : '') + '</div>';
  };

  UI.badge = function (text, color) { return '<span class="badge ' + (color || 'gray') + '">' + KX.esc(text) + '</span>'; };

  UI.empty = function (icon, msg, actionHTML) {
    return '<div class="table-empty"><div style="font-size:2rem;margin-bottom:8px;">' + icon + '</div>' + KX.esc(msg) +
      (actionHTML ? '<div style="margin-top:12px;">' + actionHTML + '</div>' : '') + '</div>';
  };

  /* ==========================================================================
     Print + PDF Split Dropdown Button ("🖨️ طباعة ▾" -> Print & PDF File)
     ========================================================================== */
  UI.createPrintMenuBtn = function (onPrint, onPdf) {
    const wrap = UI.el(
      '<div style="position:relative;display:inline-block;">' +
        '<button type="button" class="btn btn-outline" data-pm-btn style="font-weight:800;">🖨️ طباعة ▾</button>' +
        '<div data-pm-menu style="display:none;position:absolute;top:112%;inset-inline-start:0;min-width:165px;' +
          'background:var(--card,#ffffff);border:1px solid var(--border,#cbd5e1);border-radius:10px;' +
          'box-shadow:0 12px 30px rgba(0,0,0,0.2);padding:5px;z-index:7000;">' +
          '<button type="button" class="btn btn-outline btn-sm" data-act-print style="width:100%;justify-content:flex-start;border:none;margin-bottom:2px;font-weight:700;">🖨️ طباعة</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-act-pdf style="width:100%;justify-content:flex-start;border:none;font-weight:700;color:var(--red);">📄 ملف PDF</button>' +
        '</div>' +
      '</div>'
    );

    const btn = wrap.querySelector('[data-pm-btn]');
    const menu = wrap.querySelector('[data-pm-menu]');

    btn.onclick = function (e) {
      e.stopPropagation();
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    };

    wrap.querySelector('[data-act-print]').onclick = function (e) {
      e.stopPropagation();
      menu.style.display = 'none';
      if (onPrint) onPrint();
    };

    wrap.querySelector('[data-act-pdf]').onclick = function (e) {
      e.stopPropagation();
      menu.style.display = 'none';
      if (onPdf) onPdf();
    };

    document.addEventListener('click', function () {
      menu.style.display = 'none';
    });

    return wrap;
  };

  /* ==========================================================================
     Full-Viewport Responsive BI Analytics Dashboard (Desktop & Mobile)
     ========================================================================== */
  UI.analyticsBtnHtml = function (id) {
    return '<button type="button" class="btn btn-outline" id="' + (id || 'btnModuleAnalytics') + '" title="التحليلات والرسوم البيانية" style="padding:7px 11px;font-size:1.05rem;">📊</button>';
  };

  UI.openAnalytics = function (opts) {
    let days = 28;

    const ov = UI.el(
      '<div style="position:fixed;inset:0;width:100vw;height:100dvh;background:var(--bg,#f8fafc);z-index:6500;display:flex;flex-direction:column;overflow:hidden;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 20px;background:var(--card,#ffffff);border-bottom:1px solid var(--border,#e2e8f0);box-shadow:0 2px 10px rgba(0,0,0,0.04);flex-shrink:0;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<span style="font-size:1.35rem;">📊</span>' +
            '<div><h3 style="margin:0;font-size:1.05rem;font-weight:900;">تحليلات ' + KX.esc(opts.title || 'القسم') + '</h3>' +
            '<div style="font-size:.76rem;color:var(--muted);">لوحة مؤشرات الأداء والرسوم البيانية التفاعلية</div></div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;" id="biHeaderActions"></div>' +
        '</div>' +
        '<div id="biDashHost" style="flex:1;overflow-y:auto;padding:18px 20px 36px;max-width:1440px;width:100%;margin:0 auto;box-sizing:border-box;"></div>' +
      '</div>'
    );

    document.body.appendChild(ov);
    function closeAnalytics() { ov.remove(); }

    async function exportAnalyticsDoc(isPdfMode) {
      const s = await KX.DB.getSettings();
      const host = document.getElementById('biDashHost');
      if (!host) return;
      const clone = host.cloneNode(true);
      const filterRow = clone.querySelector('[data-bi-toolbar]');
      if (filterRow) filterRow.remove();

      const pdfHint = isPdfMode
        ? '<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:8px 12px;border-radius:8px;margin-bottom:12px;font-size:12px;">' +
            '💡 لحفظ التقرير كملف PDF: اختر <b>"Save as PDF / حفظ بتنسيق PDF"</b> من خانة الطابعة (Destination) ثم اضغط Save.' +
          '</div>'
        : '';

      UI.printDoc(
        'تقرير تحليلات ' + (opts.title || 'القسم') + ' (آخر ' + days + ' يوماً)',
        pdfHint + clone.innerHTML,
        { settings: s }
      );
    }

    const actionsHost = ov.querySelector('#biHeaderActions');
    const printDropdown = UI.createPrintMenuBtn(
      function () { exportAnalyticsDoc(false); },
      function () { exportAnalyticsDoc(true); }
    );
    const backBtn = UI.el('<button type="button" class="btn btn-primary" style="font-weight:800;">← رجوع للقائمة</button>');
    backBtn.onclick = closeAnalytics;
    actionsHost.appendChild(printDropdown);
    actionsHost.appendChild(backBtn);

    function pctBadge(cur, prev) {
      if (!prev || prev === 0) return '<span style="color:var(--green);font-weight:800;font-size:.78rem;">▲ 100%</span>';
      const diff = ((cur - prev) / Math.abs(prev)) * 100;
      const up = diff >= 0;
      return '<span style="color:' + (up ? 'var(--green)' : 'var(--red)') + ';font-weight:800;font-size:.78rem;">' +
        (up ? '▲ +' : '▼ ') + diff.toFixed(1) + '%</span>';
    }

    function renderDash() {
      const host = document.getElementById('biDashHost');
      if (!host) return;
      const ds = opts.getDataset(days);

      const endD = new Date();
      const startD = new Date(Date.now() - days * 86400000);
      const fmtD = function (d) { return d.toISOString().slice(0, 10); };

      const kpiHtml = (ds.kpis || []).map(function (k) {
        return '<div class="stat-card ' + (k.color || 'c-cyan') + '" style="text-align:center;">' +
          '<div class="s-label">' + KX.esc(k.label) + '</div>' +
          '<div class="s-value" style="font-size:1.4rem;">' + KX.money(k.val) + '</div>' +
          '<div class="s-hint">' + pctBadge(k.val, k.prev) + ' <span style="opacity:.75;">مقارنة بـ ' + KX.money(k.prev) + '</span></div>' +
        '</div>';
      }).join('');

      host.innerHTML =
        '<div data-bi-toolbar style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:var(--card,#ffffff);border:1px solid var(--border,#e2e8f0);padding:12px 16px;border-radius:12px;margin-bottom:16px;">' +
          '<div style="font-size:.85rem;font-weight:700;">📅 الفترة الزمنية: <b>آخر ' + days + ' يوماً</b> (' + fmtD(startD) + ' → ' + fmtD(endD) + ') مقارنةً بالـ ' + days + ' يوماً السابقة</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-sm ' + (days === 7 ? 'btn-primary' : 'btn-outline') + '" data-bi-days="7">7 أيام</button>' +
            '<button type="button" class="btn btn-sm ' + (days === 28 ? 'btn-primary' : 'btn-outline') + '" data-bi-days="28">28 يوماً</button>' +
            '<button type="button" class="btn btn-sm ' + (days === 90 ? 'btn-primary' : 'btn-outline') + '" data-bi-days="90">90 يوماً</button>' +
            '<button type="button" class="btn btn-sm ' + (days === 365 ? 'btn-primary' : 'btn-outline') + '" data-bi-days="365">سنة كاملة</button>' +
          '</div>' +
        '</div>' +
        '<div class="kpi-row" style="margin-bottom:18px;">' + kpiHtml + '</div>' +
        '<div class="grid-2" style="margin-bottom:18px;">' +
          '<div class="card"><div class="card-title">' + KX.esc(ds.trendTitle || 'المقبوضات مقابل المدفوعات') + '</div>' +
            UI.chart.bar(ds.trendLabels || [], ds.trendSeries || []) +
          '</div>' +
          '<div class="card"><div class="card-title">' + KX.esc(ds.breakdownTitle || 'التوزيع التفصيلي') + '</div>' +
            UI.chart.bar((ds.breakdownItems || []).map(function (x) { return x.label; }), [
              { label: 'الفترة الحالية', color: '#2563eb', data: (ds.breakdownItems || []).map(function (x) { return x.val; }) },
              { label: 'الفترة السابقة', color: '#06b6d4', data: (ds.breakdownItems || []).map(function (x) { return x.prev || 0; }) }
            ]) +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="card"><div class="card-title">' + KX.esc(ds.sourceTitle || 'التحليل حسب التصنيف / المصدر') + '</div>' +
            UI.chart.bar((ds.sourceItems || []).map(function (x) { return x.label; }), [
              { label: 'القيمة', color: '#10b981', data: (ds.sourceItems || []).map(function (x) { return x.val; }) }
            ]) +
          '</div>' +
          '<div class="card"><div class="card-title">' + KX.esc(ds.donutTitle || 'التوزيع النسبي') + '</div>' +
            UI.chart.donut(ds.donutItems || []) +
          '</div>' +
        '</div>';

      host.querySelectorAll('[data-bi-days]').forEach(function (b) {
        b.onclick = function () {
          days = Number(b.getAttribute('data-bi-days'));
          renderDash();
        };
      });
    }

    renderDash();
  };

  /* ==========================================================================
     Smart Row Action Dropdown Menu (•••)
     ========================================================================== */
  let activeRowMenu = null;
  function closeActiveRowMenu() {
    if (activeRowMenu) {
      activeRowMenu.remove();
      activeRowMenu = null;
    }
  }
  document.addEventListener('click', function (e) {
    if (activeRowMenu && !activeRowMenu.contains(e.target) && !e.target.closest('.kx-dots-btn')) {
      closeActiveRowMenu();
    }
  });
  window.addEventListener('scroll', closeActiveRowMenu, true);

  UI.openRowMenu = function (triggerBtn, items) {
    closeActiveRowMenu();
    const visibleItems = (items || []).filter(Boolean);
    if (!visibleItems.length) return;

    const menu = document.createElement('div');
    menu.className = 'kx-row-dropdown';
    menu.style.cssText =
      'position:fixed;min-width:195px;background:var(--card,#ffffff);' +
      'border:1px solid var(--border,#cbd5e1);border-radius:12px;' +
      'box-shadow:0 16px 40px rgba(0,0,0,0.22);padding:6px;z-index:8000;';

    visibleItems.forEach(function (it) {
      if (it.divider) {
        menu.appendChild(UI.el('<hr style="border:none;border-top:1px solid var(--border,#e2e8f0);margin:4px 0;">'));
        return;
      }
      const btn = UI.el(
        '<button type="button" class="btn btn-sm ' + (it.danger ? 'btn-danger-soft' : 'btn-outline') + '" ' +
        'style="width:100%;justify-content:flex-start;border:none;margin-bottom:2px;font-weight:700;font-size:.82rem;">' +
        (it.icon ? '<span style="margin-inline-end:6px;">' + it.icon + '</span>' : '') +
        KX.esc(it.label) +
        '</button>'
      );
      btn.onclick = function (ev) {
        ev.stopPropagation();
        closeActiveRowMenu();
        if (it.onClick) it.onClick();
      };
      menu.appendChild(btn);
    });

    document.body.appendChild(menu);
    const rect = triggerBtn.getBoundingClientRect();
    const mRect = menu.getBoundingClientRect();
    let top = rect.bottom + 5;
    let left = rect.left;
    if (top + mRect.height > window.innerHeight - 10) {
      top = Math.max(10, rect.top - mRect.height - 5);
    }
    if (left + mRect.width > window.innerWidth - 10) {
      left = window.innerWidth - mRect.width - 10;
    }
    if (left < 10) left = 10;
    menu.style.top = top + 'px';
    menu.style.left = left + 'px';
    activeRowMenu = menu;
  };
  /* ==========================================================================
     Collapsible Standard Search, Filter & Sort Bar (UI.filterBar)
     ========================================================================== */
  UI.filterBar = function (opts) {
    opts = opts || {};
    const filters = opts.filters || [];
    const sortOptions = opts.sortOptions || [];
    let isExpanded = opts.expanded !== false;

    const wrap = UI.el(
      '<div class="card" style="margin-bottom:14px;padding:14px 16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex:1;min-width:240px;">' +
            '<input type="search" class="form-control" data-fb-q placeholder="' + KX.esc(opts.searchPlaceholder || 'بحث بالاسم أو الكود أو المرجع…') + '" style="max-width:340px;">' +
            '<button type="button" class="btn btn-primary btn-sm" data-fb-apply>🔍 بحث</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-fb-reset>↺ إعادة تعيين</button>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            (sortOptions.length
              ? '<select class="form-control" data-fb-sort style="width:auto;padding:5px 10px;font-size:.82rem;font-weight:700;">' +
                  sortOptions.map(function (s) { return '<option value="' + KX.esc(s.value) + '">⇅ ' + KX.esc(s.label) + '</option>'; }).join('') +
                '</select>'
              : '') +
            (filters.length
              ? '<button type="button" class="btn btn-outline btn-sm" data-fb-toggle>' + (isExpanded ? '▲ إخفاء الفلاتر' : '▼ فلاتر متقدمة') + '</button>'
              : '') +
          '</div>' +
        '</div>' +
        (filters.length
          ? '<div data-fb-grid style="display:' + (isExpanded ? 'grid' : 'none') + ';grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:12px;padding-top:12px;border-top:1px dashed var(--border);"></div>'
          : '') +
      '</div>'
    );

    const grid = wrap.querySelector('[data-fb-grid]');
    const fieldEls = {};

    if (grid) {
      filters.forEach(function (f) {
        const fg = UI.el('<div class="form-group" style="margin:0;"><label style="font-size:.78rem;">' + KX.esc(f.label) + '</label></div>');
        let inp;
        if (f.type === 'select') {
          inp = UI.el('<select class="form-control" style="padding:6px 10px;font-size:.84rem;"></select>');
          (f.options || []).forEach(function (o) {
            const val = typeof o === 'object' ? o.value : o;
            const lbl = typeof o === 'object' ? o.label : o;
            const op = document.createElement('option');
            op.value = val; op.textContent = lbl;
            inp.appendChild(op);
          });
          if (f.value != null) inp.value = f.value;
        } else {
          inp = UI.el('<input class="form-control" type="' + (f.type || 'text') + '" style="padding:6px 10px;font-size:.84rem;">');
          if (f.value != null) inp.value = f.value;
          if (f.placeholder) inp.placeholder = f.placeholder;
        }
        fg.appendChild(inp);
        grid.appendChild(fg);
        fieldEls[f.name] = inp;
      });
    }

    const qInput = wrap.querySelector('[data-fb-q]');
    const sortSel = wrap.querySelector('[data-fb-sort]');
    const toggleBtn = wrap.querySelector('[data-fb-toggle]');

    if (toggleBtn && grid) {
      toggleBtn.onclick = function () {
        isExpanded = !isExpanded;
        grid.style.display = isExpanded ? 'grid' : 'none';
        toggleBtn.textContent = isExpanded ? '▲ إخفاء الفلاتر' : '▼ فلاتر متقدمة';
      };
    }

    function getState() {
      const state = {
        q: (qInput.value || '').trim().toLowerCase(),
        sort: sortSel ? sortSel.value : ''
      };
      Object.keys(fieldEls).forEach(function (k) {
        state[k] = fieldEls[k].value;
      });
      return state;
    }

    function trigger() {
      if (opts.onFilter) opts.onFilter(getState());
    }

    wrap.querySelector('[data-fb-apply]').onclick = trigger;
    qInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') trigger(); });
    if (sortSel) sortSel.onchange = trigger;
    Object.keys(fieldEls).forEach(function (k) {
      fieldEls[k].onchange = trigger;
    });

    wrap.querySelector('[data-fb-reset]').onclick = function () {
      qInput.value = '';
      if (sortSel && sortSel.options.length) sortSel.selectedIndex = 0;
      Object.keys(fieldEls).forEach(function (k) {
        const el = fieldEls[k];
        if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else el.value = '';
      });
      if (opts.onReset) opts.onReset(getState());
      else trigger();
    };

    return { el: wrap, getState: getState };
  };

  /* ==========================================================================
     Numeric-Only Pagination & Counter Bar (UI.pagination)
     ========================================================================== */
  UI.pagination = function (opts) {
    const total = Number(opts.total || 0);
    const pageSize = Math.max(1, Number(opts.pageSize || 20));
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(1, Number(opts.page || 1)), totalPages);
    const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const endIdx = Math.min(total, page * pageSize);

    const bar = UI.el(
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);flex-wrap:wrap;gap:10px;direction:ltr;">' +
        '<div class="mono" style="font-size:.84rem;font-weight:800;color:var(--muted);">' +
          startIdx + '–' + endIdx + ' / ' + total +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:4px;" data-pg-btns></div>' +
      '</div>'
    );

    const host = bar.querySelector('[data-pg-btns]');
    function addBtn(label, targetPage, disabled, active) {
      const b = UI.el(
        '<button type="button" class="btn btn-sm ' + (active ? 'btn-primary' : 'btn-outline') + ' mono" ' +
        'style="min-width:32px;padding:4px 8px;font-weight:800;"' + (disabled ? ' disabled' : '') + '>' +
        label + '</button>'
      );
      if (!disabled && !active && opts.onPage) {
        b.onclick = function () { opts.onPage(targetPage); };
      }
      host.appendChild(b);
    }

    addBtn('«', 1, page <= 1, false);
    addBtn('‹', page - 1, page <= 1, false);

    const winStart = Math.max(1, page - 2);
    const winEnd = Math.min(totalPages, winStart + 4);
    for (let p = winStart; p <= winEnd; p++) {
      addBtn(String(p), p, false, p === page);
    }

    addBtn('›', page + 1, page >= totalPages, false);
    addBtn('»', totalPages, page >= totalPages, false);

    return bar;
  };

  /* ---------- Table renderer ---------- */
  let TBL_SEQ = 0;
  const TBL_HANDLERS = {};
  document.addEventListener('click', function (e) {
    const dotsBtn = e.target.closest('button.kx-dots-btn');
    if (dotsBtn) {
      e.stopPropagation();
      const table = dotsBtn.closest('table[data-tblrow]');
      const h = table && TBL_HANDLERS[table.getAttribute('data-tblrow')];
      const idx = Number(dotsBtn.getAttribute('data-ridx'));
      const cidx = Number(dotsBtn.getAttribute('data-cidx'));
      if (h && h.rows[idx] && h.cols[cidx] && h.cols[cidx].actions) {
        const items = h.cols[cidx].actions(h.rows[idx], idx);
        UI.openRowMenu(dotsBtn, items);
      }
      return;
    }

    const tr = e.target.closest('tr.link-row');
    if (!tr || e.target.closest('button, a, input, select, textarea, label')) return;
    const table = tr.closest('table[data-tblrow]');
    if (!table) return;
    const h = TBL_HANDLERS[table.getAttribute('data-tblrow')];
    if (!h || !h.onRow) return;
    const idx = Array.prototype.indexOf.call(tr.parentElement.children, tr);
    if (h.rows[idx]) h.onRow(h.rows[idx], idx);
  });

  UI.table = function (opts) {
    const cols = opts.columns || [];
    const rows = opts.rows || [];
    const hasActions = cols.some(function (c) { return typeof c.actions === 'function'; });
    let tid = null;
    if (opts.onRow || hasActions) {
      tid = 't' + (++TBL_SEQ);
      TBL_HANDLERS[tid] = { rows: rows, cols: cols, onRow: opts.onRow };
    }
    let html = '<div class="table-wrap"><table class="kx-table"' + (tid ? ' data-tblrow="' + tid + '"' : '') + '><thead><tr>';
    cols.forEach(function (c) { html += '<th' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + KX.esc(c.label) + '</th>'; });
    html += '</tr></thead><tbody>';
    if (!rows.length) {
      html += '<tr><td colspan="' + cols.length + '">' + UI.empty(opts.emptyIcon || '📭', opts.emptyMsg || 'لا توجد بيانات') + '</td></tr>';
    } else {
      rows.forEach(function (r, i) {
        html += '<tr' + (opts.onRow ? ' class="link-row" title="اضغط لعرض التفاصيل الكاملة"' : '') + '>';
        cols.forEach(function (c, ci) {
          const raw = c.key ? r[c.key] : r;
          let cell;
          if (typeof c.actions === 'function') {
            cell = '<button type="button" class="btn btn-outline btn-sm kx-dots-btn" data-ridx="' + i + '" data-cidx="' + ci + '" style="padding:3px 10px;font-weight:900;letter-spacing:1px;">•••</button>';
          } else if (c.fmt) cell = c.fmt(raw, r, i);
          else if (c.html) cell = c.html(r, i);
          else cell = raw == null ? '-' : KX.esc(String(raw));
          html += '<td' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + cell + '</td>';
        });
        html += '</tr>';
      });
    }
    html += '</tbody>';
    if (opts.foot) html += '<tfoot><tr>' + opts.foot.map(function (f) { return '<td>' + f + '</td>'; }).join('') + '</tr></tfoot>';
    html += '</table></div>';
    return html;
  };

  /* ---------- SVG Charts ---------- */
  UI.chart = {};

  UI.chart.bar = function (labels, series, opts) {
    opts = opts || {};
    const W = 720, H = 280, padL = 52, padB = 42, padT = 18;
    const allVals = [];
    series.forEach(function (s) { s.data.forEach(function (v) { allVals.push(Number(v) || 0); }); });
    const maxV = Math.max.apply(null, allVals.concat([1])) * 1.15;
    const n = labels.length || 1;
    const groupW = (W - padL - 14) / n;
    const barW = Math.min(26, (groupW - 10) / Math.max(1, series.length));
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;direction:ltr;">';
    const steps = 4;
    for (let g = 0; g <= steps; g++) {
      const y = padT + (H - padT - padB) * g / steps;
      const v = maxV * (1 - g / steps);
      svg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - 10) + '" y2="' + y + '" stroke="#e2e8f0"/>' +
        '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" font-size="10" fill="#64748b" text-anchor="end">' + UI.chart.shortNum(v) + '</text>';
    }
    labels.forEach(function (lb, i) {
      series.forEach(function (s, si) {
        const v = Number(s.data[i]) || 0;
        const h = (H - padT - padB) * v / maxV;
        const x = padL + groupW * i + (groupW - barW * series.length - 6 * (series.length - 1)) / 2 + si * (barW + 6);
        const y = H - padB - h;
        svg += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + Math.max(h, 1) + '" rx="4" fill="' + s.color + '">' +
          '<title>' + KX.esc(lb) + ' — ' + KX.esc(s.label) + ': ' + KX.fmt(v) + '</title></rect>';
      });
      svg += '<text x="' + (padL + groupW * i + groupW / 2) + '" y="' + (H - padB + 16) + '" font-size="10.5" fill="#475569" text-anchor="middle">' + KX.esc(String(lb).slice(0, 12)) + '</text>';
    });
    svg += '</svg>';
    const legend = '<div class="legend-line">' + series.map(function (s) {
      return '<span><span class="dot" style="background:' + s.color + '"></span>' + KX.esc(s.label) + '</span>';
    }).join('') + '</div>';
    return '<div class="chart-box">' + svg + '</div>' + legend;
  };

  UI.chart.line = function (labels, series, opts) {
    opts = opts || {};
    const W = 720, H = 280, padL = 56, padB = 42, padT = 16;
    const allVals = [];
    series.forEach(function (s) { s.data.forEach(function (v) { allVals.push(Number(v) || 0); }); });
    const maxV = Math.max.apply(null, allVals.concat([1])) * 1.15;
    const n = labels.length;
    const step = n > 1 ? (W - padL - 16) / (n - 1) : 0;
    const colors = opts.colors || ['#2563eb', '#06b6d4', '#10b981', '#d97706'];
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;direction:ltr;">';
    for (let g = 0; g <= 4; g++) {
      const y = padT + (H - padT - padB) * g / 4;
      svg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - 12) + '" y2="' + y + '" stroke="#e2e8f0"/>' +
        '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" font-size="10" fill="#64748b" text-anchor="end">' + UI.chart.shortNum(maxV * (1 - g / 4)) + '</text>';
    }
    series.forEach(function (s) {
      let pts = '';
      s.data.forEach(function (v, i) {
        const x = padL + step * i;
        const y = H - padB - (H - padT - padB) * (Number(v) || 0) / maxV;
        pts += x + ',' + y + ' ';
        svg += '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + s.color + '"><title>' + KX.esc(labels[i]) + ': ' + KX.fmt(v) + '</title></circle>';
      });
      svg += '<polyline points="' + pts + '" fill="none" stroke="' + s.color + '" stroke-width="2.6" stroke-linejoin="round"/>';
    });
    labels.forEach(function (lb, i) {
      if (labels.length > 14 && i % 2 === 1) return;
      svg += '<text x="' + (padL + step * i) + '" y="' + (H - padB + 16) + '" font-size="10.5" fill="#475569" text-anchor="middle">' + KX.esc(lb) + '</text>';
    });
    svg += '</svg>';
    const legend = '<div class="legend-line">' + series.map(function (s, i) {
      return '<span><span class="dot" style="background:' + (s.color || colors[i % colors.length]) + '"></span>' + KX.esc(s.label) + '</span>';
    }).join('') + '</div>';
    return '<div class="chart-box">' + svg + '</div>' + legend;
  };

  UI.chart.donut = function (items) {
    const total = KX.sum(items.map(function (x) { return x.value; }));
    const R = 78, C = 2 * Math.PI * R;
    let off = 0;
    let svg = '<svg viewBox="0 0 220 220" style="width:230px;height:auto;max-width:100%;direction:ltr;">';
    if (total <= 0) {
      svg += '<circle cx="110" cy="110" r="' + R + '" fill="none" stroke="#e2e8f0" stroke-width="24"/>';
    } else {
      items.forEach(function (it) {
        const frac = it.value / total;
        const seg = frac * C;
        svg += '<circle cx="110" cy="110" r="' + R + '" fill="none" stroke="' + it.color + '" stroke-width="24" ' +
          'stroke-dasharray="' + seg + ' ' + (C - seg) + '" stroke-dashoffset="' + -off + '" transform="rotate(-90 110 110)">' +
          '<title>' + KX.esc(it.label) + ': ' + KX.fmt(it.value) + ' (' + Math.round(frac * 100) + '%)</title></circle>';
        off += seg;
      });
    }
    svg += '<text x="110" y="104" text-anchor="middle" font-size="13" fill="#64748b" font-weight="700">الإجمالي</text>' +
      '<text x="110" y="128" text-anchor="middle" font-size="17" fill="#0f172a" font-weight="800">' + UI.chart.shortNum(total) + '</text></svg>';
    const legend = '<div class="legend-line" style="flex-direction:column;align-items:flex-start;">' + items.map(function (it) {
      const pct = total > 0 ? Math.round(it.value / total * 100) : 0;
      return '<span><span class="dot" style="background:' + it.color + '"></span>' + KX.esc(it.label) + ' — <b>' + KX.fmt(it.value) + '</b> (' + pct + '%)</span>';
    }).join('') + '</div>';
    return '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;">' + svg + legend + '</div>';
  };

  UI.chart.shortNum = function (v) {
    v = Number(v) || 0;
    if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(Math.round(v));
  };
  UI.chart.PALETTE = ['#2563eb', '#06b6d4', '#10b981', '#d97706', '#7c3aed', '#dc2626', '#0ea5e9', '#f59e0b'];

  /* ---------- Export / print ---------- */
  UI.download = function (filename, content, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime || 'text/plain;charset=utf-8' }));
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  };

  UI.csv = function (filename, headers, rows) {
    const esc = function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; };
    const csv = '\uFEFF' + headers.map(esc).join(',') + '\n' + rows.map(function (r) { return r.map(esc).join(','); }).join('\n');
    UI.download(filename + '.csv', csv, 'text/csv;charset=utf-8;');
  };

  UI.printDoc = function (title, bodyHTML, opts) {
    opts = opts || {};
    const s = opts.settings || {};
    const cfg = s.printCfg || {};
    const paper = opts.thermal ? '80mm' : (cfg.paper || 'A4');
    const width = paper === 'A4' ? '210mm' : paper === 'A5' ? '148mm' : '80mm';
    const logoSrc = opts.logoSrc || (s.logoData ? s.logoData : 'assets/logo-full.png');
    const win = window.open('', '_blank', 'width=940,height=720');
    if (!win) { UI.toast('متصفحك منع النافذة المنبثقة — اسمح بها للطباعة', 'warn'); return; }
    win.document.write(
      '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + KX.esc(title) + '</title>' +
      '<style>' +
      '@page{size:' + (opts.thermal ? '80mm auto' : paper) + ';margin:' + (opts.thermal ? '3mm' : '12mm') + ';}' +
      'body{font-family:"Cairo","Segoe UI",Tahoma,sans-serif;width:' + width + ';max-width:100%;margin:0 auto;color:#0f172a;font-size:' + (opts.thermal ? '11px' : '13px') + ';line-height:1.6;}' +
      'h1,h2,h3{margin:0;}' +
      '.p-head{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #2563eb;padding-bottom:10px;margin-bottom:14px;gap:10px;}' +
      '.p-head img{height:56px;object-fit:contain;}' +
      '.p-head .co{font-size:16px;font-weight:800;}' +
      '.p-head .co-sub{font-size:10.5px;color:#475569;}' +
      '.p-title{text-align:center;margin:8px 0 14px;}' +
      '.p-title b{background:#eff6ff;color:#1d4ed8;padding:5px 18px;border-radius:8px;font-size:14px;}' +
      'table{width:100%;border-collapse:collapse;margin:10px 0;}' +
      'th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:right;}' +
      'th{background:#f1f5f9;font-size:11.5px;}' +
      '.totals td{border:0;padding:3px 6px;}' +
      '.totals .lbl{text-align:left;font-weight:700;color:#475569;}' +
      '.grand{font-size:15px;font-weight:800;color:#1d4ed8;}' +
      '.meta{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;margin-bottom:10px;}' +
      '.meta b{margin-inline-start:4px;}' +
      '.sign{display:flex;justify-content:space-between;margin-top:34px;font-size:12px;color:#475569;}' +
      '.foot{margin-top:18px;text-align:center;font-size:11px;color:#64748b;border-top:1px dashed #cbd5e1;padding-top:8px;}' +
      '@media print{.no-print{display:none;}}' +
      '</style></head><body>' +
      '<div class="p-head"><div><div class="co">' + KX.esc(s.companyName || 'Korvexa Cloud ERP') + '</div>' +
      '<div class="co-sub">' + KX.esc([s.phone, s.address].filter(Boolean).join(' — ')) + (s.taxNo ? ' — الرقم الضريبي: ' + KX.esc(s.taxNo) : '') + '</div></div>' +
      '<img src="' + logoSrc + '" alt="logo" onerror="this.style.display=\'none\'"></div>' +
      '<div class="p-title"><b>' + KX.esc(title) + '</b></div>' +
      bodyHTML +
      (cfg.footerNote !== '' ? '<div class="foot">' + KX.esc(cfg.footerNote || 'شكراً لتعاملكم معنا') + '</div>' : '') +
      '<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script></body></html>'
    );
    win.document.close();
  };

  UI.reportBar = function (onCsv, onPrint) {
    const html = '<div class="flex-row" style="margin-top:12px;">' +
      (onCsv ? '<button type="button" class="btn btn-outline btn-sm" data-act="csv">⬇️ تصدير CSV</button>' : '') +
      (onPrint ? '<button type="button" class="btn btn-outline btn-sm" data-act="print">🖨️ طباعة</button>' : '') +
      '</div>';
    const root = UI.el(html);
    if (onCsv) root.querySelector('[data-act="csv"]').onclick = onCsv;
    if (onPrint) root.querySelector('[data-act="print"]').onclick = onPrint;
    return root;
  };
})();
