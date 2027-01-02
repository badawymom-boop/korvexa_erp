/* =========================================================
   Korvexa Cloud ERP v10 — kx-attendance.js
   Biometric attendance (fingerprint / face / QR kiosk):
   - devices registry
   - punch kiosk (web-based fingerprint terminal)
   - monthly sheet: syncs attendance + feeds payroll variables
   Replaces external fingerprint programs.
   ========================================================= */
(function () {
  'use strict';

  const KX = window.KX;
  const BFP = (KX.BFP = {});
  const PAGES = KX.pages;
  const UI = KX.UI;

  function nowTime() { return new Date().toTimeString().slice(0, 5); }
  function minutes(hhmm) { const p = String(hhmm || '0:0').split(':'); return (Number(p[0]) * 60) + Number(p[1] || 0); }

  BFP.vars = async function (period) {
    const s = await KX.DB.getSettings();
    const shift = s.shift || { start: '09:00', end: '17:00', graceMin: 15 };
    const emps = (await KX.DB.all('employees')).filter(function (e) { return e.active !== false; });
    const punches = (await KX.DB.all('punches')).filter(function (p) { return KX.monthOf(p.date) === period; });
    const leaves = await KX.DB.all('leaves');
    const byEmp = {};
    punches.forEach(function (p) {
      (byEmp[p.employeeId] = byEmp[p.employeeId] || {});
      (byEmp[p.employeeId][p.date] = byEmp[p.employeeId][p.date] || []).push(p);
    });
    const out = {};
    const today = KX.today();
    const [y, m] = period.split('-');
    const daysInM = new Date(Number(y), Number(m), 0).getDate();
    emps.forEach(function (e) { out[e.id] = { absent: 0, lateMin: 0, lateDays: 0, otH: 0, present: 0 }; });

    for (let d = 1; d <= daysInM; d++) {
      const date = period + '-' + String(d).padStart(2, '0');
      if (date > today) break;
      const dow = new Date(date + 'T00:00:00').getDay(); // 5=Friday 6=Saturday
      const weekend = (dow === 5 || dow === 6);
      emps.forEach(function (e) {
        const recs = (byEmp[e.id] && byEmp[e.id][date]) || [];
        if (recs.length) {
          const times = recs.map(function (r) { return r.time; }).sort();
          const inT = times[0], outT = times[times.length - 1];
          out[e.id].present++;
          const lateM = minutes(inT) - minutes(shift.start) - (shift.graceMin || 0);
          if (lateM > 0) { out[e.id].lateMin += lateM; out[e.id].lateDays++; }
          const otM = minutes(outT) - minutes(shift.end);
          if (otM > 0) out[e.id].otH = KX.round2(out[e.id].otH + otM / 60);
        } else if (weekend) {
          /* weekend — ignored */
        } else {
          const onLeave = leaves.some(function (l) {
            return l.employeeId === e.id && l.from <= date && date <= l.to;
          });
          if (!onLeave) out[e.id].absent++;
        }
      });
    }
    return out;
  };

  /** Sync punch data into the HR attendance store for a period. */
  BFP.sync = async function (period) {
    const s = await KX.DB.getSettings();
    const shift = s.shift || { start: '09:00', end: '17:00', graceMin: 15 };
    const emps = (await KX.DB.all('employees')).filter(function (e) { return e.active !== false; });
    const punches = (await KX.DB.all('punches')).filter(function (p) { return KX.monthOf(p.date) === period; });
    const leaves = await KX.DB.all('leaves');
    const attendance = await KX.DB.all('attendance');
    const existing = {};
    attendance.forEach(function (a) { existing[a.employeeId + '|' + a.date] = a; });

    const byEmpDate = {};
    punches.forEach(function (p) {
      const k = p.employeeId + '|' + p.date;
      (byEmpDate[k] = byEmpDate[k] || []).push(p);
    });

    let written = 0;
    const today = KX.today();
    const [y, m] = period.split('-');
    const daysInM = new Date(Number(y), Number(m), 0).getDate();
    for (let d = 1; d <= daysInM; d++) {
      const date = period + '-' + String(d).padStart(2, '0');
      if (date > today) break;
      const dow = new Date(date + 'T00:00:00').getDay();
      const weekend = (dow === 5 || dow === 6);
      for (const e of emps) {
        const key = e.id + '|' + date;
        const recs = byEmpDate[key] || [];
        let status, checkIn = '', checkOut = '', note = 'مزامنة البصمة';
        if (recs.length) {
          const times = recs.map(function (r) { return r.time; }).sort();
          checkIn = times[0]; checkOut = times[times.length - 1];
          status = (minutes(checkIn) - minutes(shift.start) - (shift.graceMin || 0)) > 0 ? 'متأخر' : 'حاضر';
        } else {
          const onLeave = leaves.some(function (l) { return l.employeeId === e.id && l.from <= date && date <= l.to; });
          status = onLeave ? 'إجازة' : (weekend ? 'راحة' : 'غائب');
        }
        const row = existing[key] || { id: KX.uid('at'), employeeId: e.id, empName: e.name, date: date, createdAt: KX.now() };
        row.status = status; row.checkIn = checkIn; row.checkOut = checkOut; row.note = note;
        await KX.DB.put('attendance', row);
        written++;
      }
    }
    await KX.DB.audit('bfp_sync', 'مزامنة البصمة لشهر ' + period + ' — ' + written + ' سجل');
    return written;
  };

  /* ============================================================
     PAGE: devices
     ============================================================ */
  PAGES.bfp_devices = async function (root) {
    const devices = await KX.DB.all('devices');
    root.appendChild(UI.pageHeader('أجهزة البصمة', '📟', 'سجل أجهزة بصمة الوجه/الإصبع وأجهزة QR — تُربط بكشك البصمة المدمج',
      '<button class="btn btn-primary" id="dvAdd">+ جهاز جديد</button>'));
    root.appendChild(UI.el('<div class="card">' + UI.table({
      columns: [
        { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'الاسم', key: 'name' },
        { label: 'الموقع', key: 'location', fmt: function (v) { return KX.esc(v || '—'); } },
        { label: 'التقنية', key: 'kind', fmt: function (v) { return UI.badge(v || 'بصمة', 'violet'); } },
        { label: 'آخر مزامنة', key: 'lastSync', fmt: function (v) { return v ? KX.dateTimeAr(v) : '—'; } },
        { label: 'إجراء', fmt: function (v, r) { return '<button class="btn btn-danger-soft btn-sm" data-del="' + r.id + '">حذف</button>'; } }
      ],
      rows: devices, emptyMsg: 'لا توجد أجهزة — أضف جهاز البصمة الافتراضي'
    }) + '</div>'));

    document.getElementById('dvAdd').onclick = async function () {
      await UI.formModal({
        title: 'إضافة جهاز بصمة',
        fields: [
          { name: 'name', label: 'اسم الجهاز', required: true, hint: 'مثال: بصمة المدخل الرئيسي' },
          { name: 'location', label: 'الموقع / الفرع' },
          { name: 'kind', label: 'التقنية', type: 'select', options: ['بصمة إصبع', 'بصمة وجه', 'QR / موبايل'] }
        ],
        submitLabel: 'حفظ الجهاز',
        onSubmit: async function (v) {
          const seq = await KX.DB.nextNo('device');
          await KX.DB.put('devices', {
            id: KX.uid('dv'), code: 'DEV-' + String(100 + seq), name: v.name, location: v.location || '',
            kind: v.kind, lastSync: null, createdAt: KX.now()
          });
          UI.toast('تم إضافة الجهاز — استخدم "كشك البصمة" للتسجيل', 'success');
          KX.App.refresh();
        }
      });
    };
    root.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = async function () {
        if (!(await UI.confirm('حذف الجهاز؟ سجلات البصمة ستبقى محفوظة', { danger: true }))) return;
        await KX.DB.del('devices', b.getAttribute('data-del'));
        KX.App.refresh();
      };
    });
  };

  /* ============================================================
     PAGE: punch kiosk
     ============================================================ */
  PAGES.bfp_punch = async function (root) {
    const [devices, emps, punches] = await Promise.all([
      KX.DB.all('devices'), KX.DB.all('employees'), KX.DB.all('punches')
    ]);
    const activeEmps = emps.filter(function (e) { return e.active !== false && e.status !== 'موقوف'; });
    const today = KX.today();
    const todayPunches = punches.filter(function (p) { return p.date === today; });

    root.appendChild(UI.pageHeader('كشك البصمة', '🖐️', 'طرفية بصمة مدمجة: دخول وخروج فوري — بديل جهاز البصمة الخارجي'));

    if (!devices.length) {
      root.appendChild(UI.el('<div class="alert-box error" style="display:block;">أضف جهاز بصمة أولاً من شاشة "أجهزة البصمة"</div>'));
      return;
    }

    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('بصمات اليوم', KX.num(todayPunches.length), 'c-cyan', KX.dateAr(today)) +
      UI.stat('الموظفون النشطون', KX.num(activeEmps.length), '') +
      '</div>'));

    const kiosk = UI.el('<div class="card kiosk-card"><div class="kiosk-clock" id="kClock">--:--:--</div>' +
      '<div class="form-grid">' +
      '<div class="form-group"><label>الجهاز</label><select class="form-control" id="kDevice">' +
      devices.map(function (d) { return '<option value="' + d.id + '">' + KX.esc(d.name) + ' (' + d.code + ')</option>'; }).join('') + '</select></div>' +
      '<div class="form-group"><label>كود الموظف</label><input class="form-control mono" id="kCode" placeholder="EMP-101" style="font-size:1.3rem;text-align:center;"></div>' +
      '</div>' +
      '<div class="flex-row" style="justify-content:center;margin-top:16px;gap:14px;">' +
      '<button class="btn btn-green kiosk-btn" id="kIn">🖐️ بصمة دخول</button>' +
      '<button class="btn btn-red kiosk-btn" id="kOut">👋 بصمة خروج</button>' +
      '</div><div id="kResult" style="text-align:center;margin-top:14px;font-weight:800;"></div></div>');
    root.appendChild(kiosk);

    const last = UI.el('<div class="card"><div class="card-title">آخر البصمات اليوم</div><div id="kLast"></div></div>');
    root.appendChild(last);

    function renderLast() {
      document.getElementById('kLast').innerHTML = UI.table({
        columns: [
          { label: 'الوقت', key: 'time', fmt: function (v) { return '<b class="mono">' + v + '</b>'; } },
          { label: 'الموظف', key: 'empName' },
          { label: 'الاتجاه', key: 'direction', fmt: function (v) { return UI.badge(v === 'in' ? 'دخول' : 'خروج', v === 'in' ? 'green' : 'red'); } },
          { label: 'الجهاز', key: 'deviceName', fmt: function (v) { return KX.esc(v || '—'); } }
        ],
        rows: todayPunches.slice(-8).reverse(), emptyMsg: 'لا توجد بصمات اليوم بعد'
      });
    }
    renderLast();

    setInterval(function () {
      const el = document.getElementById('kClock');
      if (el) el.textContent = new Date().toLocaleTimeString('ar-EG');
    }, 1000);

    async function punch(direction) {
      const code = (document.getElementById('kCode').value || '').trim().toUpperCase();
      const dev = devices.find(function (d) { return d.id === document.getElementById('kDevice').value; });
      const box = document.getElementById('kResult');
      if (!code) { box.innerHTML = '<span style="color:var(--red);">أدخل كود الموظف</span>'; return; }
      const emp = activeEmps.find(function (e) { return e.code.toUpperCase() === code || String(code) === String(e.phone); });
      if (!emp) { box.innerHTML = '<span style="color:var(--red);">⛔ كود غير معروف: ' + KX.esc(code) + '</span>'; return; }
      const time = nowTime();
      await KX.DB.put('punches', {
        id: KX.uid('pn'), employeeId: emp.id, empName: emp.name, date: today, time: time,
        direction: direction, deviceId: dev.id, deviceName: dev.name, createdAt: KX.now()
      });
      dev.lastSync = KX.now();
      await KX.DB.put('devices', dev);
      await KX.DB.audit('punch', direction === 'in' ? 'بصمة دخول' : 'بصمة خروج' + ' — ' + emp.name);
      box.innerHTML = '<div style="color:var(--green);font-size:1.15rem;">✅ ' + (direction === 'in' ? 'تم تسجيل حضور' : 'تم تسجيل انصراف') + ' — ' + KX.esc(emp.name) + ' الساعة ' + time + '</div>';
      document.getElementById('kCode').value = '';
      document.getElementById('kCode').focus();
      KX.App.refresh();
    }
    document.getElementById('kIn').onclick = function () { punch('in'); };
    document.getElementById('kOut').onclick = function () { punch('out'); };
    document.getElementById('kCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') punch('in'); });
  };

  /* ============================================================
     PAGE: monthly sheet + payroll feed
     ============================================================ */
  PAGES.bfp_sheet = async function (root) {
    const s = await KX.DB.getSettings();
    const period = KX.monthOf(KX.today());
    const emps = (await KX.DB.all('employees')).filter(function (e) { return e.active !== false; });
    const shift = s.shift || { start: '09:00', end: '17:00', graceMin: 15 };

    root.appendChild(UI.pageHeader('كشف البصمة الشهري', '📋',
      'ملخص الانضباط لكل موظف: حضور، تأخير، غياب، وأوفر تايم — يتغذى تلقائياً على مسير الرواتب'));

    const shiftCard = UI.el('<div class="card"><div class="card-title">⏱️ إعدادات المناوبة</div><div class="form-grid">' +
      '<div class="form-group"><label>بداية العمل</label><input type="time" class="form-control" id="shStart" value="' + shift.start + '"></div>' +
      '<div class="form-group"><label>نهاية العمل</label><input type="time" class="form-control" id="shEnd" value="' + shift.end + '"></div>' +
      '<div class="form-group"><label>سماحية التأخير (دقيقة)</label><input type="number" class="form-control" id="shGrace" value="' + (shift.graceMin || 0) + '" min="0"></div>' +
      '<div class="form-group"><label>شهر الكشف</label><input type="text" class="form-control mono" id="shPeriod" value="' + period + '" placeholder="2026-01"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-outline" id="shSave">💾 حفظ المناوبة</button>' +
      '<button class="btn btn-green" id="shSync">🔄 مزامنة الحضور</button></div></div>' +
      '<div class="form-hint" style="margin-top:8px;">المزامنة تحوّل البصمات إلى سجلات حضور (حاضر/متأخر/غائب/إجازة) مع اعتبار الجمعة والسبت أسبوعاً راحة.</div></div>');
    root.appendChild(shiftCard);

    document.getElementById('shSave').onclick = async function () {
      await KX.DB.saveSettings({
        shift: {
          start: document.getElementById('shStart').value || '09:00',
          end: document.getElementById('shEnd').value || '17:00',
          graceMin: Number(document.getElementById('shGrace').value) || 0
        }
      });
      UI.toast('تم حفظ إعدادات المناوبة', 'success');
    };
    document.getElementById('shSync').onclick = async function () {
      const btn = this;
      btn.disabled = true; btn.textContent = '⏳ جارٍ المزامنة…';
      const n = await BFP.sync(document.getElementById('shPeriod').value.trim() || period);
      btn.disabled = false; btn.textContent = '🔄 مزامنة الحضور';
      UI.toast('تمت مزامنة ' + n + ' سجل حضور لشهر ' + (document.getElementById('shPeriod').value || period), 'success');
      KX.App.refresh();
    };

    // summary
    const vars = await BFP.vars(document.getElementById('shPeriod') ? (document.getElementById('shPeriod').value.trim() || period) : period);
    const rows = emps.map(function (e) {
      const v = vars[e.id] || { absent: 0, lateMin: 0, lateDays: 0, otH: 0, present: 0 };
      return Object.assign({ code: e.code, name: e.name, dept: e.dept || '—' }, v);
    });
    const totAbs = KX.sum(rows.map(function (r) { return r.absent; }));
    const totOt = KX.sum(rows.map(function (r) { return r.otH; }));
    root.appendChild(UI.el('<div class="kpi-row">' +
      UI.stat('أيام الغياب (كل الموظفين)', KX.num(totAbs), totAbs ? 'c-red' : 'c-green') +
      UI.stat('دقائق التأخير', KX.num(KX.sum(rows.map(function (r) { return r.lateMin; }))), 'c-amber') +
      UI.stat('ساعات الأوفر تايم', KX.fmt(totOt), 'c-cyan', 'تُضاف للمسير تلقائياً') +
      '</div>'));

    root.appendChild(UI.el('<div class="card"><div class="card-title">ملخص الانضباط لكل موظف</div>' + UI.table({
      columns: [
        { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
        { label: 'الموظف', key: 'name', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
        { label: 'القسم', key: 'dept' },
        { label: 'أيام حضور', key: 'present', fmt: function (v) { return UI.badge(v + ' يوم', 'green'); }, cls: 'num' },
        { label: 'متأخر', key: 'lateDays', fmt: function (v) { return v ? UI.badge(v + ' مرة (' + KX.num(rL(r)) + ' دقيقة)', 'amber') : '—'; }, cls: 'num' },
        { label: 'غياب', key: 'absent', fmt: function (v) { return v ? UI.badge(v + ' يوم', 'red') : '—'; }, cls: 'num' },
        { label: 'أوفر تايم', key: 'otH', fmt: function (v) { return v ? UI.badge(KX.fmt(v) + ' ساعة', 'blue') : '—'; }, cls: 'num' }
      ],
      rows: rows, emptyMsg: 'لا يوجد موظفون'
    }) + '<div id="bfpAct" style="margin-top:10px;"></div></div>'));

    function rL(r) { return r.lateMin; }
    document.getElementById('bfpAct').appendChild(UI.reportBar(function () {
      UI.csv('bfp_sheet_' + period, ['الكود', 'الموظف', 'القسم', 'حضور', 'تأخير دقائق', 'غياب', 'أوفر تايم'],
        rows.map(function (r) { return [r.code, r.name, r.dept, r.present, r.lateMin, r.absent, r.otH]; }));
    }, null));
  };
})();
