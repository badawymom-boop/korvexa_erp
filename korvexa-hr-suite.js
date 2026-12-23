/* korvexa-hr-suite.js v1.0 — منظومة الموارد البشرية المتكاملة (ملف الموظف الشامل + العقود + الصلاحيات + الحضور + الإجازات + السلف والمكافآت + مسير الرواتب الآلي) */
(function () {
  'use strict';

  function postHrJournal(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      lines: lines || []
    });
  }

  function ensureHrArrays(app) {
    var d = app.db;
    ['employees', 'attendance', 'leaves', 'loans', 'bonusesDeductions', 'payrollRuns', 'departments', 'jobTitles', 'shifts'].forEach(function (k) {
      if (!Array.isArray(d[k])) d[k] = [];
    });
  }

  function initHRSuite() {
    var app = window.Korvexa;
    if (!app || app._hrSuiteInstalled) return;
    app._hrSuiteInstalled = true;

    // 1. تحديث قائمة الموظفين والمرتبات في السايدبار
    var origBuildSb = app.buildSidebar.bind(app);
    app.buildSidebar = function () {
      var hrGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_hr'; });
      if (hrGrp) {
        hrGrp.children = [
          { id: 'employees', title: 'ملفات الموظفين والعقود' },
          { id: 'attendance', title: 'الحضور والانصراف والغياب' },
          { id: 'leaves', title: 'إدارة الإجازات والأذون' },
          { id: 'roles', title: 'إدارة أدوار وصلاحيات الدخول' },
          { id: 'shifts', title: 'إدارة الورديات' }
        ];
      }
      var payGrp = (app.navTree || []).find(function (n) { return n.id === 'grp_pay'; });
      if (payGrp) {
        payGrp.children = [
          { id: 'payroll', title: 'مسير الرواتب الشهري الآلي' },
          { id: 'loans', title: 'السلف والمكافآت والخصومات' }
        ];
      }
      origBuildSb();
    };

    // 2. شاشة ملفات الموظفين الشاملة (البيانات الشخصية + العقد + التأمينات والضرائب + ربط حساب المستخدم + المرفقات)
    app.modules.employees = function (container, appRef) {
      ensureHrArrays(appRef);
      var d = appRef.db;
      var rolesObj = d.rbacRoles || { admin: { name: 'مدير عام' }, cashier: { name: 'كاشير' }, storekeeper: { name: 'أمين مخزن' }, accountant: { name: 'محاسب' } };
      var roleOpts = Object.keys(rolesObj).map(function (k) { return '<option value="' + k + '">' + rolesObj[k].name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">👔 منظومة شؤون الموظفين والعقود</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="btnShowNewEmpForm" class="btn btn-primary">+ إضافة موظف جديد (ملف كامل)</button>' +
            '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'attendance\')">🕒 الحضور والغياب</button>' +
            '<button type="button" class="btn btn-light" onclick="Korvexa.navigate(\'payroll\')">💵 مسير الرواتب</button>' +
          '</div>' +
        '</div>' +

        /* نموذج إضافة / تعديل ملف موظف شامل */
        '<div id="empFullFormCard" class="card" style="display:none;border:2px solid var(--primary);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;">' +
            '<h3 style="margin:0;color:var(--primary-dark);">📋 بطاقة بيانات الموظف والعقد والرواتب</h3>' +
            '<button type="button" class="btn btn-light" onclick="document.getElementById(\'empFullFormCard\').style.display=\'none\'">✖ إغلاق</button>' +
          '</div>' +

          '<div style="font-weight:800;color:#0f172a;margin-bottom:8px;">1️⃣ البيانات الشخصية والتواصل:</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">الاسم بالكامل *</label><input id="efName" class="form-control" placeholder="الاسم الرباعي"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">رقم الهاتف / واتساب *</label><input id="efPhone" class="form-control" placeholder="010xxxxxxxx"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الرقم القومي / الإقامة</label><input id="efNatId" class="form-control" placeholder="14 رقم"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الجنسية</label><input id="efNationality" class="form-control" value="مصري"></div>' +
            '<div style="grid-column:span 2;"><label style="font-size:.78rem;font-weight:700;">العنوان بالتفصيل</label><input id="efAddress" class="form-control" placeholder="المحافظة - المدينة - الشارع"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">صورة الموظف</label><input id="efPhoto" type="file" accept="image/*" class="form-control" style="padding:6px;"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">مرفقات (عقد / بطاقة)</label><input id="efDoc" type="file" class="form-control" style="padding:6px;"></div>' +
          '</div>' +

          '<div style="font-weight:800;color:#0f172a;margin-bottom:8px;">2️⃣ بيانات الوظيفة والعقد والإجازات:</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">القسم / الإدارة</label><input id="efDept" class="form-control" placeholder="المبيعات / المخازن / الحسابات"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">المسمى الوظيفي</label><input id="efRole" class="form-control" placeholder="محاسب / أمين مخزن / كاشير"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">نوع العقد</label><select id="efContractType" class="form-control"><option value="عقد دائم">عقد دائم</option><option value="عقد محدد المدة">عقد محدد المدة (سنوي)</option><option value="عمالة يومية / مؤقتة">عمالة يومية / مؤقتة</option></select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">رصيد الإجازات السنوي (يوم)</label><input id="efLeaveQuota" type="number" class="form-control" value="21"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">تاريخ التعيين / بداية العقد</label><input id="efStart" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">تاريخ انتهاء العقد</label><input id="efEnd" type="date" class="form-control"></div>' +
          '</div>' +

          '<div style="font-weight:800;color:#0f172a;margin-bottom:8px;">3️⃣ الراتب والتأمينات الاجتماعية ومنظومة الضرائب:</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">الراتب الأساسي *</label><input id="efBasic" type="number" class="form-control" value="0" step="0.01"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">البدلات الثابتة (انتقال/سكن)</label><input id="efAllow" type="number" class="form-control" value="0" step="0.01"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">استقطاع التأمينات الاجتماعية</label><input id="efInsurance" type="number" class="form-control" value="0" step="0.01"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">استقطاع ضريبة كسب العمل</label><input id="efTax" type="number" class="form-control" value="0" step="0.01"></div>' +
          '</div>' +

          '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;margin-bottom:14px;">' +
            '<label style="font-weight:800;color:#1e40af;font-size:.88rem;display:flex;align-items:center;gap:8px;cursor:pointer;">' +
              '<input type="checkbox" id="efIsSysUser" style="width:17px;height:17px;">' +
              '<span>🔐 تفعيل حساب دخول للموظف على البرنامج (مستخدم للنظام بصلاحيات محددة)</span>' +
            '</label>' +
            '<div id="efSysUserFields" style="display:none;grid-template-columns:1fr 1fr 1.2fr;gap:10px;margin-top:10px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم الدخول (Username)</label><input id="efUsername" class="form-control" placeholder="مثال: ahmed"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">كلمة المرور</label><input id="efPassword" class="form-control" value="123"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الدور الوظيفي والصلاحيات</label><select id="efRbacRole" class="form-control">' + roleOpts + '</select></div>' +
            '</div>' +
          '</div>' +

          '<button type="button" id="btnSaveFullEmp" class="btn btn-primary" style="padding:10px 24px;">💾 حفظ ملف الموظف بالكامل</button>' +
        '</div>' +

        /* جدول الموظفين الشامل */
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>الموظف</th><th>الهاتف والجنسية</th><th>القسم والوظيفة</th><th>نوع العقد</th><th>صافي الراتب</th><th>حساب النظام</th><th>إجراءات</th></tr></thead><tbody>' +
          (d.employees.length ? d.employees.map(function (e, idx) {
            var basic = Number(e.basic || e.salary || 0);
            var net = basic + Number(e.allow || 0) - Number(e.insurance || 0) - Number(e.tax || 0);
            return '<tr>' +
              '<td><div style="display:flex;align-items:center;gap:8px;">' +
                (e.photo ? '<img src="' + e.photo + '" style="width:36px;height:36px;border-radius:50%;object-fit:cover;">' : '<span style="width:36px;height:36px;border-radius:50%;background:#e2e8f0;display:inline-flex;align-items:center;justify-content:center;">👤</span>') +
                '<div><b>' + e.name + '</b><br><small style="color:#64748b;">EMP-' + (idx + 101) + '</small></div>' +
              '</div></td>' +
              '<td>' + (e.phone || '-') + '<br><small style="color:#64748b;">' + (e.nationality || 'مصري') + '</small></td>' +
              '<td><b>' + (e.dept || '-') + '</b><br><small>' + (e.role || '-') + '</small></td>' +
              '<td><span class="badge badge-blue">' + (e.contractType || 'عقد دائم') + '</span></td>' +
              '<td><b style="color:#059669;">' + net.toFixed(2) + '</b><br><small style="color:#64748b;">تأمين: ' + (e.insurance || 0) + ' | ضريبة: ' + (e.tax || 0) + '</small></td>' +
              '<td>' + (e.isSysUser ? '<span class="badge badge-green">مستخدم (' + e.username + ')</span>' : '<span class="badge badge-amber">موظف فقط</span>') + '</td>' +
              '<td><button type="button" class="btn btn-danger" style="padding:4px 9px;" data-delem="' + idx + '">🗑️</button></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">لا يوجد موظفون مسجلون. اضغط "+ إضافة موظف جديد (ملف كامل)" للبدء.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      var photoData = '';
      document.getElementById('efPhoto').onchange = function (ev) {
        var f = ev.target.files && ev.target.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function (x) { photoData = x.target.result; };
        r.readAsDataURL(f);
      };

      document.getElementById('btnShowNewEmpForm').onclick = function () {
        var c = document.getElementById('empFullFormCard');
        c.style.display = c.style.display === 'none' ? 'block' : 'none';
      };

      document.getElementById('efIsSysUser').onchange = function () {
        document.getElementById('efSysUserFields').style.display = this.checked ? 'grid' : 'none';
      };

      document.getElementById('btnSaveFullEmp').onclick = function () {
        var nm = document.getElementById('efName').value.trim();
        if (!nm) { alert('يرجى إدخال اسم الموظف'); return; }

        var isUser = document.getElementById('efIsSysUser').checked;
        var uname = document.getElementById('efUsername').value.trim();
        var upass = document.getElementById('efPassword').value.trim();
        var urole = document.getElementById('efRbacRole').value;

        var empObj = {
          id: 'emp_' + Date.now().toString(36),
          name: nm,
          phone: document.getElementById('efPhone').value.trim(),
          natId: document.getElementById('efNatId').value.trim(),
          nationality: document.getElementById('efNationality').value.trim(),
          address: document.getElementById('efAddress').value.trim(),
          photo: photoData,
          dept: document.getElementById('efDept').value.trim() || 'الإدارة',
          role: document.getElementById('efRole').value.trim() || 'موظف',
          contractType: document.getElementById('efContractType').value,
          leaveQuota: Number(document.getElementById('efLeaveQuota').value || 21),
          startDate: document.getElementById('efStart').value,
          endDate: document.getElementById('efEnd').value,
          basic: Number(document.getElementById('efBasic').value || 0),
          salary: Number(document.getElementById('efBasic').value || 0),
          allow: Number(document.getElementById('efAllow').value || 0),
          insurance: Number(document.getElementById('efInsurance').value || 0),
          tax: Number(document.getElementById('efTax').value || 0),
          isSysUser: isUser,
          username: uname
        };

        d.employees.push(empObj);

        // إنشاء حساب دخول تلقائي للموظف في منظومة الصلاحيات (RBAC) إذا تم تفعيل الخيار
        if (isUser && uname) {
          d.rbacUsers = d.rbacUsers || [];
          if (!d.rbacUsers.some(function (u) { return u.username.toLowerCase() === uname.toLowerCase(); })) {
            d.rbacUsers.push({ id: 'u_' + Date.now().toString(36), fullName: nm, username: uname, password: upass || '123', roleKey: urole });
          }
        }

        appRef.saveDB();
        appRef.navigate('employees');
      };

      container.querySelectorAll('[data-delem]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('حذف ملف الموظف؟')) return;
          d.employees.splice(Number(b.getAttribute('data-delem')), 1);
          appRef.saveDB();
          appRef.navigate('employees');
        };
      });
    };

    // 3. شاشة الحضور والانصراف والغياب (Attendance)
    app.modules.attendance = function (container, appRef) {
      ensureHrArrays(appRef);
      var d = appRef.db;
      var today = new Date().toISOString().slice(0, 10);
      var empOpts = d.employees.map(function (e) { return '<option value="' + e.id + '">' + e.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">🕒 متابعة الحضور والانصراف والغياب</h2>' +
          '<button type="button" id="btnAttendAllToday" class="btn btn-info">✅ تحضير جميع الموظفين لليوم</button>' +
        '</div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">الموظف</label><select id="atEmp" class="form-control">' + empOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">التاريخ</label><input id="atDate" type="date" class="form-control" value="' + today + '"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">الحالة</label><select id="atStatus" class="form-control"><option value="حضور">حضور في الموعد</option><option value="تأخير">حضور بتأخير</option><option value="غياب">غياب بدون إذن (يُخصم من الراتب)</option></select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">وقت الحضور</label><input id="atTime" type="time" class="form-control" value="09:00"></div>' +
          '<button type="button" id="atSaveBtn" class="btn btn-primary">+ تسجيل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الموظف</th><th>الحالة</th><th>الوقت</th></tr></thead><tbody>' +
        (d.attendance.length ? d.attendance.slice(0, 30).map(function (a) {
          var badge = a.status === 'حضور' ? 'badge-green' : (a.status === 'تأخير' ? 'badge-amber' : 'badge-red');
          return '<tr><td>' + a.date + '</td><td><b>' + a.empName + '</b></td><td><span class="badge ' + badge + '">' + a.status + '</span></td><td>' + (a.time || '-') + '</td></tr>';
        }).join('') : '<tr><td colspan="4" style="text-align:center;padding:20px;color:#64748b;">لا توجد حركات حضور مسجلة.</td></tr>') +
        '</tbody></table></div>';

      document.getElementById('atSaveBtn').onclick = function () {
        var sel = document.getElementById('atEmp');
        if (!sel || !sel.value) return;
        d.attendance.unshift({ empId: sel.value, empName: sel.options[sel.selectedIndex].textContent, date: document.getElementById('atDate').value, status: document.getElementById('atStatus').value, time: document.getElementById('atTime').value });
        appRef.saveDB(); appRef.navigate('attendance');
      };

      document.getElementById('btnAttendAllToday').onclick = function () {
        if (!d.employees.length) return;
        d.employees.forEach(function (e) {
          d.attendance.unshift({ empId: e.id, empName: e.name, date: today, status: 'حضور', time: '09:00' });
        });
        appRef.saveDB(); appRef.navigate('attendance');
      };
    };

    // 4. شاشة إدارة الإجازات والأذون (Leaves)
    app.modules.leaves = function (container, appRef) {
      ensureHrArrays(appRef);
      var d = appRef.db;
      var empOpts = d.employees.map(function (e) { return '<option value="' + e.id + '">' + e.name + ' (الرصيد: ' + (e.leaveQuota || 21) + ' يوم)</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🌴 منظومة الإجازات والأذون</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">الموظف</label><select id="lvEmp" class="form-control">' + empOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">نوع الإجازة</label><select id="lvType" class="form-control"><option value="إجازة سنوية">إجازة سنوية (مدفوعة)</option><option value="إجازة مرضية">إجازة مرضية</option><option value="إجازة بدون أجر">إجازة بدون أجر (تُخصم)</option></select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">عدد الأيام</label><input id="lvDays" type="number" class="form-control" value="1" min="1"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">التاريخ</label><input id="lvDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<button type="button" id="lvAddBtn" class="btn btn-primary">+ اعتماد إجازة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الموظف</th><th>نوع الإجازة</th><th>المدة</th><th>الحالة</th></tr></thead><tbody>' +
        d.leaves.map(function (l) {
          return '<tr><td>' + l.date + '</td><td><b>' + l.empName + '</b></td><td>' + l.type + '</td><td>' + l.days + ' يوم</td><td><span class="badge badge-green">معتمدة</span></td></tr>';
        }).join('') +
        '</tbody></table></div>';

      document.getElementById('lvAddBtn').onclick = function () {
        var sel = document.getElementById('lvEmp');
        if (!sel || !sel.value) return;
        var days = Number(document.getElementById('lvDays').value || 1);
        var emp = d.employees.find(function (e) { return e.id === sel.value; });
        if (emp && document.getElementById('lvType').value === 'إجازة سنوية') {
          emp.leaveQuota = Math.max(0, Number(emp.leaveQuota || 21) - days);
        }
        d.leaves.unshift({ empId: sel.value, empName: emp ? emp.name : '', type: document.getElementById('lvType').value, days: days, date: document.getElementById('lvDate').value });
        appRef.saveDB(); appRef.navigate('leaves');
      };
    };

    // 5. شاشة السلف والمكافآت والخصومات (Loans, Bonuses & Deductions)
    app.modules.loans = function (container, appRef) {
      ensureHrArrays(appRef);
      var d = appRef.db;
      var empOpts = d.employees.map(function (e) { return '<option value="' + e.id + '">' + e.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">💸 السلف والمكافآت والخصومات والجزاءات</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.4fr 1.2fr 1fr 1.5fr auto;gap:10px;align-items:end;">' +
          '<div><label style="font-size:.78rem;font-weight:700;">الموظف</label><select id="bdEmp" class="form-control">' + empOpts + '</select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">نوع الحركة</label><select id="bdType" class="form-control"><option value="سلفة">سلفة نقدية (تُصرف من الخزينة وتُخصم من الراتب)</option><option value="مكافأة">مكافأة / حافز (+)</option><option value="خصم">خصم / جزاء (-)</option></select></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">المبلغ</label><input id="bdAmt" type="number" class="form-control" placeholder="0.00"></div>' +
          '<div><label style="font-size:.78rem;font-weight:700;">السبب / الملاحظات</label><input id="bdNote" class="form-control" placeholder="بيان الحركة..."></div>' +
          '<button type="button" id="bdAddBtn" class="btn btn-primary">+ تسجيل وترحيل</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
        d.bonusesDeductions.map(function (x) {
          var bg = x.type === 'مكافأة' ? 'badge-green' : (x.type === 'سلفة' ? 'badge-amber' : 'badge-red');
          return '<tr><td>' + x.date + '</td><td><b>' + x.empName + '</b></td><td><span class="badge ' + bg + '">' + x.type + '</span></td><td><b>' + Number(x.amount).toFixed(2) + '</b></td><td>' + x.note + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';

      document.getElementById('bdAddBtn').onclick = function () {
        var sel = document.getElementById('bdEmp');
        var amt = Number(document.getElementById('bdAmt').value || 0);
        if (!sel || !sel.value || amt <= 0) return;
        var empName = sel.options[sel.selectedIndex].textContent;
        var tp = document.getElementById('bdType').value;
        var dt = new Date().toISOString().slice(0, 10);

        d.bonusesDeductions.unshift({ empId: sel.value, empName: empName, type: tp, amount: amt, date: dt, note: document.getElementById('bdNote').value });
        if (tp === 'سلفة') {
          postHrJournal(appRef, dt, 'LOAN', 'صرف سلفة للموظف ' + empName, [
            { code: '1103', debit: amt, credit: 0, memo: 'سلف عاملين: ' + empName },
            { code: '1101', debit: 0, credit: amt, memo: 'صرف نقدي من الخزينة' }
          ]);
        }
        appRef.saveDB(); appRef.navigate('loans');
      };
    };

    // 6. مسير الرواتب الشهري الآلي (يحسب الأساسي + البدلات + المكافآت - التأمينات - الضرائب - السلف - الغياب)
    app.modules.payroll = function (container, appRef) {
      ensureHrArrays(appRef);
      var d = appRef.db;
      var curMonth = new Date().toISOString().slice(0, 7);

      var rows = d.employees.map(function (e) {
        var basic = Number(e.basic || e.salary || 0);
        var allow = Number(e.allow || 0);
        var ins = Number(e.insurance || 0);
        var tax = Number(e.tax || 0);

        var bonus = d.bonusesDeductions.filter(function (x) { return x.empId === e.id && x.type === 'مكافأة'; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
        var loans = d.bonusesDeductions.filter(function (x) { return x.empId === e.id && x.type === 'سلفة'; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
        var ded = d.bonusesDeductions.filter(function (x) { return x.empId === e.id && x.type === 'خصم'; }).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);

        var absentDays = d.attendance.filter(function (a) { return a.empId === e.id && a.status === 'غياب' && (a.date || '').indexOf(curMonth) === 0; }).length;
        var unpaidLeaveDays = d.leaves.filter(function (l) { return l.empId === e.id && l.type === 'إجازة بدون أجر' && (l.date || '').indexOf(curMonth) === 0; }).reduce(function (s, l) { return s + Number(l.days || 0); }, 0);
        var dayRate = basic / 30;
        var absDed = (absentDays + unpaidLeaveDays) * dayRate;

        var netPay = Math.max(0, (basic + allow + bonus) - (ins + tax + loans + ded + absDed));
        return { emp: e, basic: basic, allow: allow, bonus: bonus, ins: ins, tax: tax, loans: loans, ded: ded + absDed, netPay: netPay };
      });

      var grandNet = rows.reduce(function (s, r) { return s + r.netPay; }, 0);

      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">💵 مسير الرواتب الشهري المتكامل (' + curMonth + ')</h2>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" id="btnPostPayrollJr" class="btn btn-primary">✅ اعتماد وترحيل القيد (' + grandNet.toFixed(2) + ')</button>' +
            '<button type="button" class="btn btn-light" onclick="KorvexaPrint.printHTML(\'كشف مسير الرواتب الشهري ' + curMonth + '\', document.getElementById(\'payrollTableWrap\').innerHTML)">🖨️ طباعة الكشف</button>' +
          '</div>' +
        '</div>' +
        '<div class="card" id="payrollTableWrap">' +
          '<table class="kv-table" style="table-layout:fixed;font-size:.82rem;">' +
            '<thead><tr><th>الموظف</th><th>الأساسي</th><th>بدلات ومكافآت</th><th>تأمينات وضرائب</th><th>سلف وغياب</th><th>صافي المستحق</th></tr></thead><tbody>' +
            (rows.length ? rows.map(function (r) {
              return '<tr>' +
                '<td><b>' + r.emp.name + '</b><br><small style="color:#64748b;">' + (r.emp.role || '') + '</small></td>' +
                '<td>' + r.basic.toFixed(2) + '</td>' +
                '<td style="color:#059669;">+' + (r.allow + r.bonus).toFixed(2) + '</td>' +
                '<td style="color:#dc2626;">-' + (r.ins + r.tax).toFixed(2) + '</td>' +
                '<td style="color:#dc2626;">-' + (r.loans + r.ded).toFixed(2) + '</td>' +
                '<td><b style="color:#2563eb;font-size:.95rem;">' + r.netPay.toFixed(2) + '</b></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;">لا يوجد موظفون.</td></tr>') +
            '<tr style="background:#0f172a;color:#fff;font-weight:800;"><td colspan="5">إجمالي صافي الرواتب المستحقة للصرف:</td><td>' + grandNet.toFixed(2) + '</td></tr>' +
            '</tbody></table>' +
        '</div>';

      document.getElementById('btnPostPayrollJr').onclick = function () {
        if (grandNet <= 0) return;
        postHrJournal(appRef, new Date().toISOString().slice(0, 10), 'PAY-' + curMonth, 'استحقاق وصرف مسير رواتب شهر ' + curMonth, [
          { code: '5103', debit: Number(grandNet.toFixed(2)), credit: 0, memo: 'مصروف الرواتب والأجور' },
          { code: '1101', debit: 0, credit: Number(grandNet.toFixed(2)), memo: 'صرف الرواتب من الخزينة' }
        ]);
        appRef.saveDB();
        appRef.navigate('journal');
      };
    };

    if (app.db) {
      app.buildSidebar();
      var cur = localStorage.getItem('kv_last_route');
      if (cur && ['employees', 'attendance', 'leaves', 'loans', 'payroll'].indexOf(cur) !== -1) {
        app.navigate(cur);
      }
    }
  }

  initHRSuite();
})();
