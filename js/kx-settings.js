/* ============================================================================
   Korvexa Cloud ERP v28.0 — Modular Settings (Sidebar-Driven like Daftra)
   & Multi-Branch Per-User Role Permissions
   ============================================================================ */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;

  PAGES.settings = async function (root, subTab) {
    const activeTab = subTab || 'company';
    const titles = {
      company: ['إعدادات الشركة والعملة', '🏢', 'بيانات المنشأة، الشعار، والعملة الأساسية للتقارير'],
      tax: ['الضرائب والترقيم المتسلسل', '🧾', 'نسب الضرائب، السلوك المخزني، وتسلسل ترقيم المستندات'],
      branches: ['الفروع والمواقع', '🏬', 'إدارة فروع المنشأة، نطاق الحضور الجغرافي، وتبديل فرع العمل'],
      users: ['فريق العمل وتخصيص الفروع', '👥', 'دعوة الموظفين وتخصيص فرع أو عدة فروع بصلاحيات محددة لكل مستخدم'],
      security: ['أمان الحساب وكلمة المرور', '🔐', 'تحديث البريد الإلكتروني، الاسم، وكلمة المرور'],
      backup: ['النسخ الاحتياطي وسجل التدقيق', '💾', 'تنزيل واستعادة النسخ الاحتياطية ومراجعة سجل العمليات']
    };
    const meta = titles[activeTab] || titles.company;
    root.appendChild(UI.pageHeader(meta[0], meta[1], meta[2]));

    const pane = UI.el('<div id="setPane"></div>');
    root.appendChild(pane);

    if (activeTab === 'company') return tabCompany(pane);
    if (activeTab === 'tax') return tabTax(pane);
    if (activeTab === 'branches') return tabBranches(pane);
    if (activeTab === 'users') return tabUsers(pane);
    if (activeTab === 'security') return tabSecurity(pane);
    if (activeTab === 'backup') {
      await tabBackup(pane);
      const auditBox = UI.el('<div style="margin-top:16px;"></div>');
      pane.appendChild(auditBox);
      return tabAudit(auditBox);
    }
  };

  PAGES.settings_company  = function (root) { return PAGES.settings(root, 'company'); };
  PAGES.settings_tax      = function (root) { return PAGES.settings(root, 'tax'); };
  PAGES.settings_branches = function (root) { return PAGES.settings(root, 'branches'); };
  PAGES.settings_users    = function (root) { return PAGES.settings(root, 'users'); };
  PAGES.settings_security = function (root) { return PAGES.settings(root, 'security'); };
  PAGES.settings_backup   = function (root) { return PAGES.settings(root, 'backup'); };

  /* ---------- Branches Tab ---------- */
  async function tabBranches(pane) {
    const rows = await KX.DB.all('branches');
    const card = UI.el('<div class="card"><div class="card-title">الفروع والمنافذ — تعدد الفروع ونطاق الحضور الجغرافي' +
      '<button class="btn btn-primary btn-sm" id="brAdd">+ فرع جديد</button></div>' +
      UI.table({
        columns: [
          { label: 'الكود', key: 'code', fmt: function (v) { return '<b class="mono">' + KX.esc(v) + '</b>'; } },
          { label: 'الاسم', key: 'name', fmt: function (v, r) {
            const isCurrent = KX.currentBranch === r.id;
            return '<b>' + KX.esc(v) + '</b>' +
              (r.id === 'br_main' ? ' <span class="badge blue">الرئيسي</span>' : '') +
              (isCurrent ? ' <span class="badge green">✓ فرع العمل النشط</span>' : '');
          } },
          { label: 'الهاتف', key: 'phone', fmt: function (v) { return KX.esc(v || '—'); } },
          { label: 'العنوان / الإحداثيات', fmt: function (r) {
            const gps = (r.lat && r.lng) ? ' • 📍 GPS (' + r.radiusMeters + 'm)' : '';
            return KX.esc(r.address || '—') + gps;
          } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              const items = [];
              if (KX.currentBranch !== r.id && (!KX.allowedBranches || KX.allowedBranches.includes(r.id))) {
                items.push({
                  icon: '✅',
                  label: 'تفعيل كفرع عمل نشط الآن',
                  onClick: function () {
                    KX.currentBranch = r.id;
                    localStorage.setItem('kx_branch', r.id);
                    UI.toast('✅ تم التحويل إلى فرع: ' + r.name, 'success');
                    KX.App.refresh();
                  }
                });
              }
              items.push({
                icon: '✏️',
                label: 'تعديل بيانات الفرع ونطاق GPS',
                onClick: async function () {
                  await UI.formModal({
                    title: 'تعديل فرع: ' + r.name,
                    fields: [
                      { name: 'name', label: 'اسم الفرع', value: r.name, required: true },
                      { name: 'phone', label: 'هاتف الفرع', value: r.phone || '' },
                      { name: 'address', label: 'العنوان', value: r.address || '' },
                      { name: 'lat', label: 'خط العرض (Latitude)', type: 'number', step: 0.000001, value: r.lat || '' },
                      { name: 'lng', label: 'خط الطول (Longitude)', type: 'number', step: 0.000001, value: r.lng || '' },
                      { name: 'radiusMeters', label: 'نطاق الحضور الجغرافي المسموح (متر)', type: 'number', value: r.radiusMeters || 150, min: 10 }
                    ],
                    submitLabel: 'حفظ التعديلات',
                    onSubmit: async function (v) {
                      r.name = v.name.trim();
                      r.phone = v.phone || '';
                      r.address = v.address || '';
                      r.lat = v.lat ? Number(v.lat) : null;
                      r.lng = v.lng ? Number(v.lng) : null;
                      r.radiusMeters = Number(v.radiusMeters) || 150;
                      await KX.DB.put('branches', r);
                      UI.toast('✅ تم تحديث بيانات الفرع', 'success');
                      KX.App.refresh();
                    }
                  });
                }
              });
              if (r.id !== 'br_main') {
                items.push({ divider: true });
                items.push({
                  icon: '🗑️',
                  label: 'حذف الفرع',
                  danger: true,
                  onClick: async function () {
                    if (!(await UI.confirm('حذف الفرع؟ الفواتير المسجلة عليه ستبقى محفوظة باسمه', { danger: true }))) return;
                    await KX.DB.del('branches', r.id);
                    UI.toast('تم الحذف', 'success');
                    KX.App.refresh();
                  }
                });
              }
              return items;
            }
          }
        ],
        rows: rows, emptyMsg: 'لا توجد فروع'
      }) +
      '<div class="form-hint" style="margin-top:10px;">كل فاتورة مبيعات/شراء تُسجل تلقائياً على فرع العمل النشط حالياً.</div></div>');
    pane.appendChild(card);

    document.getElementById('brAdd').onclick = async function () {
      if (KX.Plans && KX.Plans.checkQuota) {
        const chk = await KX.Plans.checkQuota('branch');
        if (!chk.allowed) return UI.toast(chk.reason, 'warn');
      }
      await UI.formModal({
        title: 'إضافة فرع جديد',
        fields: [
          { name: 'name', label: 'اسم الفرع', required: true, hint: 'مثال: فرع مدينة نصر' },
          { name: 'phone', label: 'هاتف الفرع' },
          { name: 'address', label: 'العنوان' },
          { name: 'radiusMeters', label: 'نطاق الحضور الجغرافي (متر)', type: 'number', value: 150, min: 10 }
        ],
        submitLabel: 'حفظ الفرع',
        onSubmit: async function (v) {
          const seq = await KX.DB.nextNo('branch');
          await KX.DB.put('branches', {
            id: KX.uid('br'),
            code: 'BR-' + String(100 + seq),
            name: v.name,
            phone: v.phone || '',
            address: v.address || '',
            radiusMeters: Number(v.radiusMeters) || 150,
            active: true,
            createdAt: KX.now()
          });
          await KX.DB.audit('branch_create', 'فرع جديد: ' + v.name);
          UI.toast('تم إضافة الفرع', 'success');
          KX.App.refresh();
        }
      });
    };
  }

  /* ---------- Company Tab ---------- */
  async function tabCompany(pane) {
    const s = await KX.DB.getSettings();
    const logoSrc = s.logoData || 'assets/logo-full.png';
    const curList = KX.CURRENCIES || [
      { code: 'EGP', symbol: 'ج.م', nameAr: 'الجنيه المصري' },
      { code: 'SAR', symbol: 'ر.س', nameAr: 'الريال السعودي' },
      { code: 'USD', symbol: '$', nameAr: 'الدولار الأمريكي' }
    ];
    const curOpts = curList.map(function (c) {
      return '<option value="' + c.code + '"' + (c.code === (s.currency || 'EGP') ? ' selected' : '') + '>' +
        c.code + ' — ' + c.nameAr + ' (' + c.symbol + ')</option>';
    }).join('');

    const card = UI.el('<div class="card"><div class="card-title">بيانات المنشأة والعملة الأساسية</div><div class="form-grid">' +
      '<div class="form-group"><label>اسم الشركة</label><input class="form-control" id="cName" value="' + KX.esc(s.companyName) + '"></div>' +
      '<div class="form-group"><label>الهاتف</label><input class="form-control" id="cPhone" value="' + KX.esc(s.phone) + '"></div>' +
      '<div class="form-group"><label>البريد الإلكتروني</label><input class="form-control" id="cEmail" value="' + KX.esc(s.email) + '"></div>' +
      '<div class="form-group"><label>الرقم الضريبي</label><input class="form-control" id="cTaxNo" value="' + KX.esc(s.taxNo) + '"></div>' +
      '<div class="form-group" style="grid-column:1/-1;"><label>العنوان</label><input class="form-control" id="cAddr" value="' + KX.esc(s.address) + '"></div>' +
      '<div class="form-group"><label>العملة الأساسية للتقارير والدفاتر (22 دولة عربية + دولية)</label><select class="form-control" id="cCur">' + curOpts + '</select></div>' +
      '<div class="form-group"><label>ملاحظة أسفل المستندات المطبوعة</label><input class="form-control" id="cFoot" value="' + KX.esc((s.printCfg && s.printCfg.footerNote) || '') + '"></div>' +
      '</div>' +
      '<div class="card-title" style="margin-top:18px;">شعار الشركة (يظهر في الواجهة والمستندات المطبوعة)</div>' +
      '<div class="flex-row"><img src="' + logoSrc + '" alt="logo" style="height:64px;background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:6px;">' +
      '<input type="file" id="cLogo" accept="image/*" style="display:none;"><button class="btn btn-outline" id="cLogoBtn">📁 تغيير الشعار</button>' +
      (s.logoData ? '<button class="btn btn-danger-soft" id="cLogoDel">إرجاع الشعار الأصلي</button>' : '') + '</div>' +
      '<div class="flex-row" style="margin-top:16px;"><button class="btn btn-primary" id="cSave">💾 حفظ بيانات الشركة</button></div></div>');
    pane.appendChild(card);

    document.getElementById('cLogoBtn').onclick = function () { document.getElementById('cLogo').click(); };
    document.getElementById('cLogo').onchange = function () {
      const f = this.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = async function () {
          const scale = Math.min(1, 180 / img.height);
          const cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          const data = cv.toDataURL('image/png');
          await KX.DB.saveSettings({ logoData: data });
          UI.toast('تم تحديث الشعار', 'success');
          KX.App.refresh();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
    };
    const delBtn = document.getElementById('cLogoDel');
    if (delBtn) delBtn.onclick = async function () {
      await KX.DB.saveSettings({ logoData: '' });
      UI.toast('تم إرجاع الشعار الافتراضي', 'success');
      KX.App.refresh();
    };

    document.getElementById('cSave').onclick = async function () {
      const newName = document.getElementById('cName').value.trim() || 'شركتي';
      const newTax = document.getElementById('cTaxNo').value.trim();
      const newCurr = document.getElementById('cCur').value.trim() || 'EGP';
      await KX.DB.saveSettings({
        companyName: newName,
        phone: document.getElementById('cPhone').value.trim(),
        email: document.getElementById('cEmail').value.trim(),
        taxNo: newTax,
        address: document.getElementById('cAddr').value.trim(),
        currency: newCurr,
        printCfg: Object.assign({}, s.printCfg || {}, { footerNote: document.getElementById('cFoot').value })
      });
      KX.setCurrency(newCurr);
      if (KX.Cloud && KX.Cloud.getSession() && KX.Cloud.getSession().tenant) {
        KX.Cloud.table('tenants').update('?id=eq.' + KX.Cloud.getSession().tenant.id, {
          name_ar: newName, tax_number: newTax, base_currency: newCurr
        }).catch(function () {});
      }
      UI.toast('✅ تم حفظ بيانات الشركة والعملة الأساسية (' + newCurr + ')', 'success');
      KX.App.refresh();
    };
  }

  /* ---------- Taxes & Numbering Tab ---------- */
  async function tabTax(pane) {
    const s = await KX.DB.getSettings();
    const prefRows = [
      ['invoice', 'فواتير المبيعات'], ['order', 'أوامر البيع'], ['quote', 'عروض الأسعار'],
      ['sret', 'مرتجعات المبيعات'], ['purchase', 'فواتير الشراء'], ['pret', 'مرتجعات الشراء'],
      ['voucher', 'سندات القبض/الصرف'], ['journal', 'قيود اليومية'], ['emp', 'ملفات الموظفين'], ['asset', 'الأصول الثابتة']
    ];
    const card = UI.el('<div class="card"><div class="card-title">الضرائب والسلوك التشغيلي</div><div class="form-grid">' +
      '<div class="form-group"><label>نسبة ض.ق.م الافتراضية %</label><input type="number" class="form-control" id="tRate" value="' + s.taxRate + '" min="0" max="100" step="0.5"></div>' +
      '<div class="form-group"><label>السماح بالبيع برصيد سالب</label><select class="form-control" id="tNeg"><option value="no"' + (s.allowNegativeStock ? '' : ' selected') + '>لا (ممنوع)</option><option value="yes"' + (s.allowNegativeStock ? ' selected' : '') + '>نعم (مسموح مع تحذير)</option></select></div>' +
      '<div class="form-group"><label>نسبة التأمينات الافتراضية %</label><input type="number" class="form-control" id="tIns" value="' + (s.insuranceRate || 0) + '" min="0" step="0.5"></div>' +
      '</div>' +
      '<div class="card-title" style="margin-top:18px;">الترقيم المتسلسل للمستندات</div>' +
      '<div class="form-grid">' + prefRows.map(function (r) {
        return '<div class="form-group"><label>' + r[1] + ' — البادئة</label><input class="form-control" data-pre="' + r[0] + '" value="' + KX.esc(s.prefixes[r[0]] || '') + '"></div>' +
          '<div class="form-group"><label>' + r[1] + ' — الرقم القادم</label><input type="number" class="form-control" data-seq="' + r[0] + '" value="' + (s.nextSeq[r[0]] || 1) + '" min="1"></div>';
      }).join('') + '</div>' +
      '<div class="flex-row" style="margin-top:16px;"><button class="btn btn-primary" id="tSave">💾 حفظ الإعدادات</button></div></div>');
    pane.appendChild(card);

    document.getElementById('tSave').onclick = async function () {
      const prefixes = {}, nextSeq = {};
      pane.querySelectorAll('[data-pre]').forEach(function (inp) { prefixes[inp.getAttribute('data-pre')] = inp.value.trim(); });
      pane.querySelectorAll('[data-seq]').forEach(function (inp) { nextSeq[inp.getAttribute('data-seq')] = Number(inp.value) || 1; });
      await KX.DB.saveSettings({
        taxRate: Number(document.getElementById('tRate').value) || 0,
        allowNegativeStock: document.getElementById('tNeg').value === 'yes',
        insuranceRate: Number(document.getElementById('tIns').value) || 0,
        prefixes: prefixes, nextSeq: nextSeq
      });
      UI.toast('تم حفظ إعدادات الضرائب والترقيم', 'success');
    };
  }

  /* ---------- Users & Per-Branch Permissions Tab ---------- */
  async function tabUsers(pane) {
    const isAdmin = !!(KX.session && (KX.session.role === 'admin' || KX.session.role === 'owner'));
    const sbSess = KX.Cloud && KX.Cloud.getSession();
    const allBranches = await KX.DB.all('branches');
    const branchMap = {};
    allBranches.forEach(function (b) { branchMap[b.id] = b.name; });

    let cloudMembers = [];
    if (sbSess && sbSess.tenant) {
      try {
        cloudMembers = await KX.Cloud.table('tenant_users').select('?select=*&order=created_at.asc');
      } catch (e) { console.warn('Failed to fetch cloud members:', e); }
    }

    const settings = await KX.DB.getSettings();
    const userBranchAccess = settings.userBranchAccess || {};

    const roleLabels = {
      owner: 'مالك المنشأة (كامل الصلاحيات)',
      admin: 'مدير عام (كامل الصلاحيات)',
      manager: 'مدير فرع',
      accountant: 'محاسب فرع',
      cashier: 'كاشير / مبيعات',
      storekeeper: 'أمين مخزن'
    };

    function formatUserBranchesBadge(key, defaultRole) {
      if (defaultRole === 'owner' || defaultRole === 'admin') {
        return '<span class="badge violet">🌐 جميع الفروع (صلاحية كاملة)</span>';
      }
      const cfg = userBranchAccess[key];
      if (!cfg || !cfg.branches || cfg.branches.length === 0) {
        return '<span class="badge gray">الفرع الرئيسي فقط</span>';
      }
      if (cfg.allBranches) {
        return '<span class="badge violet">🌐 جميع الفروع (' + (roleLabels[defaultRole] || defaultRole) + ')</span>';
      }
      return cfg.branches.map(function (brId) {
        const bName = branchMap[brId] || brId;
        const bRole = (cfg.branchRoles && cfg.branchRoles[brId]) || defaultRole;
        return '<span class="badge blue" style="margin:2px;">📍 ' + KX.esc(bName) + ' (' + (roleLabels[bRole] || bRole) + ')</span>';
      }).join(' ');
    }

    async function openBranchPermissionModal(userKey, userName, currentRole) {
      const existing = userBranchAccess[userKey] || { allBranches: false, branches: [allBranches[0]?.id || 'br_main'], branchRoles: {} };

      const rowsHtml = allBranches.map(function (b) {
        const checked = existing.branches && existing.branches.includes(b.id) ? 'checked' : '';
        const selRole = (existing.branchRoles && existing.branchRoles[b.id]) || currentRole || 'cashier';
        return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;background:#fff;border:1px solid var(--border);border-radius:9px;">' +
          '<label class="check-line"><input type="checkbox" class="ub-chk" value="' + b.id + '" ' + checked + '><span>📍 ' + KX.esc(b.name) + '</span></label>' +
          '<select class="form-control ub-role" data-br="' + b.id + '" style="width:175px;padding:5px 8px;font-size:.8rem;">' +
            '<option value="manager"' + (selRole === 'manager' ? ' selected' : '') + '>مدير فرع</option>' +
            '<option value="accountant"' + (selRole === 'accountant' ? ' selected' : '') + '>محاسب فرع</option>' +
            '<option value="cashier"' + (selRole === 'cashier' ? ' selected' : '') + '>كاشير / مبيعات</option>' +
            '<option value="storekeeper"' + (selRole === 'storekeeper' ? ' selected' : '') + '>أمين مخزن</option>' +
          '</select>' +
        '</div>';
      }).join('');

      const pm = UI.modal({
        title: '🏢 تخصيص الفروع والصلاحيات: ' + userName,
        body:
          '<label class="check-line" style="margin-bottom:12px;padding:10px;background:var(--primary-50);border-radius:10px;">' +
            '<input type="checkbox" id="ubAllBranches" ' + (existing.allBranches ? 'checked' : '') + '>' +
            '<span>🌐 منح صلاحية الدخول على جميع الفروع الحالية والمستقبلية</span>' +
          '</label>' +
          '<div id="ubBranchesList" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;' + (existing.allBranches ? 'opacity:.5;pointer-events:none;' : '') + '">' +
            rowsHtml +
          '</div>' +
          '<button type="button" class="btn btn-primary" id="ubSaveBtn" style="width:100%;">💾 حفظ تخصيص الفروع والصلاحيات</button>',
        footer: false
      });

      const allChk = pm.body.querySelector('#ubAllBranches');
      const listBox = pm.body.querySelector('#ubBranchesList');
      allChk.onchange = function () {
        listBox.style.opacity = allChk.checked ? '.5' : '1';
        listBox.style.pointerEvents = allChk.checked ? 'none' : 'auto';
      };

      pm.body.querySelector('#ubSaveBtn').onclick = async function () {
        const selectedBranches = [];
        const branchRoles = {};
        pm.body.querySelectorAll('.ub-chk:checked').forEach(function (chk) {
          const bId = chk.value;
          selectedBranches.push(bId);
          const rSel = pm.body.querySelector('.ub-role[data-br="' + bId + '"]');
          branchRoles[bId] = rSel ? rSel.value : currentRole;
        });

        if (!allChk.checked && selectedBranches.length === 0) {
          return UI.toast('يرجى اختيار فرع واحد على الأقل أو تفعيل خيار جميع الفروع', 'error');
        }

        userBranchAccess[userKey] = {
          allBranches: allChk.checked,
          branches: selectedBranches,
          branchRoles: branchRoles
        };
        await KX.DB.saveSettings({ userBranchAccess: userBranchAccess });
        await KX.DB.audit('user_branch_perm', 'تحديث صلاحيات الفروع للمستخدم: ' + userName);
        pm.close();
        UI.toast('✅ تم حفظ تخصيص الفروع والصلاحيات بنجاح', 'success');
        KX.App.refresh();
      };
    }

    const card = UI.el('<div class="card"><div class="card-title">👥 فريق العمل وتخصيص الفروع والصلاحيات' +
      (isAdmin ? '<button class="btn btn-primary btn-sm" id="uCloudInvite">+ دعوة موظف / مستخدم جديد</button>' : '') + '</div>' +
      '<p class="form-hint" style="margin-bottom:14px;">تحكم كامل لأدمن الحساب: خصص لكل موظف فرعاً واحداً أو عدة فروع وحدد دوره الوظيفي داخل كل فرع.</p>' +
      '<div id="uTable"></div></div>');
    pane.appendChild(card);

    if (cloudMembers && cloudMembers.length > 0) {
      document.getElementById('uTable').innerHTML = UI.table({
        columns: [
          { label: 'الاسم الكامل', key: 'full_name', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.email) + '</div>'; } },
          { label: 'الدور الأساسي', key: 'role', fmt: function (v) { return UI.badge(roleLabels[v] || v, (v === 'owner' || v === 'admin') ? 'violet' : 'blue'); } },
          { label: 'الفروع المخصصة وصلاحية كل فرع', fmt: function (r) { return formatUserBranchesBadge(r.email || r.id, r.role); } },
          { label: 'الحالة', key: 'is_active', fmt: function (v) { return v === false ? UI.badge('موقوف', 'red') : UI.badge('نشط', 'green'); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              if (!isAdmin || r.role === 'owner') return [];
              return [
                {
                  icon: '🏢',
                  label: 'تخصيص الفروع والصلاحيات',
                  onClick: function () { openBranchPermissionModal(r.email || r.id, r.full_name, r.role); }
                },
                { divider: true },
                {
                  icon: r.is_active ? '⏸️' : '▶️',
                  label: r.is_active ? 'إيقاف الحساب مؤقتاً' : 'تنشيط الحساب',
                  danger: !!r.is_active,
                  onClick: async function () {
                    await KX.Cloud.table('tenant_users').update('?id=eq.' + r.id, { is_active: !r.is_active });
                    UI.toast('تم تحديث حالة المستخدم', 'success');
                    KX.App.refresh();
                  }
                }
              ];
            }
          }
        ],
        rows: cloudMembers, emptyMsg: 'لا يوجد أعضاء'
      });
    } else {
      const localUsers = await KX.DB.all('users');
      document.getElementById('uTable').innerHTML = UI.table({
        columns: [
          { label: 'المستخدم', key: 'username', fmt: function (v, r) { return '<b>' + KX.esc(v) + '</b><div class="form-hint">' + KX.esc(r.fullName || '') + '</div>'; } },
          { label: 'الدور', key: 'role', fmt: function (v) { return UI.badge(roleLabels[v] || v, 'blue'); } },
          { label: 'الفروع المخصصة', fmt: function (r) { return formatUserBranchesBadge(r.username || r.id, r.role); } },
          {
            label: 'الإجراءات',
            cls: 'num',
            actions: function (r) {
              if (!isAdmin || r.role === 'owner') return [];
              return [
                {
                  icon: '🏢',
                  label: 'تخصيص الفروع والصلاحيات',
                  onClick: function () { openBranchPermissionModal(r.username || r.id, r.fullName || r.username, r.role); }
                }
              ];
            }
          }
        ],
        rows: localUsers, emptyMsg: 'لا يوجد مستخدمون'
      });
    }

    if (isAdmin) {
      document.getElementById('uCloudInvite').onclick = async function () {
        if (KX.Plans && KX.Plans.checkQuota) {
          const chk = await KX.Plans.checkQuota('user');
          if (!chk.allowed) return UI.toast(chk.reason, 'warn');
        }
        const branchCheckboxes = allBranches.map(function (b, idx) {
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#fff;border:1px solid var(--border);border-radius:8px;">' +
            '<label class="check-line"><input type="checkbox" class="inv-br-chk" value="' + b.id + '" ' + (idx === 0 ? 'checked' : '') + '><span>📍 ' + KX.esc(b.name) + '</span></label>' +
            '<select class="form-control inv-br-role" data-br="' + b.id + '" style="width:155px;padding:4px 8px;font-size:.78rem;">' +
              '<option value="manager">مدير فرع</option>' +
              '<option value="accountant">محاسب فرع</option>' +
              '<option value="cashier" selected>كاشير / مبيعات</option>' +
              '<option value="storekeeper">أمين مخزن</option>' +
            '</select>' +
          '</div>';
        }).join('');

        const m = UI.modal({
          title: '✉️ دعوة مستخدم جديد وتخصيص فروعه وصلاحياته',
          body:
            '<div class="form-group" style="margin-bottom:10px;">' +
              '<label>الاسم الكامل للموظف</label>' +
              '<input class="form-control" id="invName" placeholder="مثال: سارة محمود">' +
            '</div>' +
            '<div class="form-group" style="margin-bottom:10px;">' +
              '<label>البريد الإلكتروني</label>' +
              '<input class="form-control" id="invEmail" type="email" placeholder="sara@company.com">' +
            '</div>' +
            '<div class="form-group" style="margin-bottom:10px;">' +
              '<label>الدور العام</label>' +
              '<select class="form-control" id="invRole">' +
                '<option value="accountant">محاسب (Accountant)</option>' +
                '<option value="cashier">كاشير / مبيعات (Cashier & Sales)</option>' +
                '<option value="manager">مدير فرع / مخازن (Manager)</option>' +
                '<option value="admin">مدير نظام كامل الصلاحيات (Admin)</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin-bottom:14px;">' +
              '<label>🏢 الفروع المصرح له بالدخول إليها وصلاحيته في كل فرع</label>' +
              '<div style="display:flex;flex-direction:column;gap:6px;padding:8px;background:#f8fafc;border:1px solid var(--border);border-radius:10px;">' +
                branchCheckboxes +
              '</div>' +
            '</div>' +
            '<button class="btn btn-green" id="btnSendInvite" style="width:100%;padding:11px;">🚀 إنشاء الحساب وحفظ صلاحيات الفروع</button>',
          footer: false
        });

        document.getElementById('btnSendInvite').onclick = async function () {
          const fullName = document.getElementById('invName').value.trim();
          const email = document.getElementById('invEmail').value.trim().toLowerCase();
          const role = document.getElementById('invRole').value;
          if (!fullName) return UI.toast('أدخل اسم الموظف', 'error');
          if (!email || !email.includes('@')) return UI.toast('أدخل بريداً إلكترونياً صحيحاً', 'error');

          const selectedBranches = [];
          const branchRoles = {};
          m.body.querySelectorAll('.inv-br-chk:checked').forEach(function (chk) {
            const bId = chk.value;
            selectedBranches.push(bId);
            const rSel = m.body.querySelector('.inv-br-role[data-br="' + bId + '"]');
            branchRoles[bId] = rSel ? rSel.value : role;
          });

          if (role !== 'admin' && selectedBranches.length === 0) {
            return UI.toast('يرجى تحديد فرع واحد على الأقل للموظف', 'error');
          }

          const btn = document.getElementById('btnSendInvite');
          btn.disabled = true; btn.textContent = '⏳ جارٍ إنشاء الحساب وحفظ الصلاحيات…';
          try {
            if (!KX.Cloud || !KX.Cloud.getSession()) {
              throw new Error('يجب تسجيل الدخول بالحساب السحابي للمنشأة أولاً');
            }
            const inviteRes = await KX.Cloud.inviteMember({ fullName: fullName, email: email, role: role });

            userBranchAccess[email] = {
              allBranches: role === 'admin',
              branches: selectedBranches,
              branchRoles: branchRoles
            };
            await KX.DB.saveSettings({ userBranchAccess: userBranchAccess });

            m.close();
            KX.App.refresh();

            const shareText = 'مرحباً ' + fullName + '،\nتمت إضافتك إلى نظام Korvexa Cloud ERP.\nرابط الدخول: ' + inviteRes.loginUrl + '\nالبريد الإلكتروني: ' + inviteRes.email + '\nكلمة المرور الافتراضية: ' + inviteRes.tempPassword;
            UI.modal({
              title: '✅ تم إنشاء حساب الموظف وتخصيص فروعه بنجاح',
              body:
                '<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:14px;font-size:.9rem;margin-bottom:14px;">' +
                  '<div><b>البريد الإلكتروني:</b> <span class="mono">' + KX.esc(inviteRes.email) + '</span></div>' +
                  '<div style="margin-top:6px;"><b>كلمة المرور الافتراضية:</b> <span class="mono" style="background:#fef3c7;padding:2px 8px;border-radius:6px;font-weight:900;">' + KX.esc(inviteRes.tempPassword) + '</span></div>' +
                '</div>' +
                '<div style="display:flex;gap:10px;">' +
                  '<button class="btn btn-primary" id="btnCopyInv" style="flex:1;">📋 نسخ بيانات الدخول</button>' +
                  '<a class="btn btn-green" target="_blank" href="https://wa.me' + encodeURIComponent(shareText) + '" style="flex:1;justify-content:center;">💬 إرسال عبر واتساب</a>' +
                '</div>',
              footer: false
            });
            setTimeout(function () {
              const cp = document.getElementById('btnCopyInv');
              if (cp) cp.onclick = function () {
                navigator.clipboard.writeText(shareText);
                UI.toast('تم نسخ بيانات الدخول بنجاح', 'success');
              };
            }, 50);
          } catch (err) {
            UI.toast(err.message || 'تعذر إضافة المستخدم', 'error');
            btn.disabled = false; btn.textContent = '🚀 إنشاء الحساب وحفظ صلاحيات الفروع';
          }
        };
      };
    }
  }

  /* ---------- Security Tab ---------- */
  async function tabSecurity(pane) {
    const sbSess = KX.Cloud && KX.Cloud.getSession();
    const currentEmail = (sbSess && sbSess.user && sbSess.user.email) || '';
    const currentName = (KX.session && KX.session.fullName) || '';

    const card = UI.el('<div class="card"><div class="card-title">🔐 تحديث كلمة المرور وبيانات الاتصال</div>' +
      '<div class="form-grid">' +
      '<div class="form-group"><label>الاسم الكامل</label><input type="text" class="form-control" id="secName" value="' + KX.esc(currentName) + '"></div>' +
      '<div class="form-group"><label>البريد الإلكتروني للدخول</label><input type="email" class="form-control" id="secEmail" value="' + KX.esc(currentEmail) + '"></div>' +
      '<div class="form-group"><label>رقم الهاتف / واتساب</label><input type="tel" class="form-control" id="secPhone" placeholder="+201001234567"></div>' +
      '<div class="form-group"><label>كلمة المرور الجديدة (اتركها فارغة لعدم التغيير)</label><input type="password" class="form-control" id="secNew" placeholder="••••••••"></div>' +
      '<div class="form-group"><label>تأكيد كلمة المرور الجديدة</label><input type="password" class="form-control" id="secNew2" placeholder="••••••••"></div>' +
      '</div><div class="flex-row" style="margin-top:14px;"><button class="btn btn-primary" id="secSave">💾 حفظ التحديثات وتأمين الحساب</button></div></div>');
    pane.appendChild(card);

    document.getElementById('secSave').onclick = async function () {
      const fullName = document.getElementById('secName').value.trim();
      const newEmail = document.getElementById('secEmail').value.trim().toLowerCase();
      const phone = document.getElementById('secPhone').value.trim();
      const n = document.getElementById('secNew').value;
      const n2 = document.getElementById('secNew2').value;

      if (n && n.length < 6) return UI.toast('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل', 'error');
      if (n && n !== n2) return UI.toast('كلمتا المرور غير متطابقتين', 'error');

      const btn = document.getElementById('secSave');
      btn.disabled = true; btn.textContent = '⏳ جارٍ الحفظ…';
      try {
        if (sbSess && KX.Cloud) {
          await KX.Cloud.updateMyCredentials({
            newPassword: n || undefined,
            newEmail: newEmail || undefined,
            fullName: fullName || undefined,
            phone: phone
          });
        }
        if (fullName) {
          const topU = document.getElementById('userName');
          if (topU) topU.textContent = fullName;
        }
        UI.toast('✅ تم تحديث بيانات حسابك وكلمة المرور بنجاح', 'success');
        document.getElementById('secNew').value = '';
        document.getElementById('secNew2').value = '';
      } catch (e) {
        UI.toast(e.message || 'تعذر حفظ التحديثات', 'error');
      }
      btn.disabled = false; btn.textContent = '💾 حفظ التحديثات وتأمين الحساب';
    };
  }

  /* ---------- Backup & Audit Tab ---------- */
  async function tabBackup(pane) {
    const isAdmin = !!(KX.session && (KX.session.role === 'admin' || KX.session.role === 'owner'));
    const card = UI.el('<div class="card"><div class="card-title">النسخ الاحتياطي واستعادة البيانات</div>' +
      '<p style="font-weight:600;color:var(--muted);font-size:.84rem;margin-bottom:14px;">نزّل نسخة كاملة من قاعدة البيانات كملف JSON واحتفظ بها — أو استعدها على أي جهاز آخر.</p>' +
      '<div class="flex-row">' +
      '<button class="btn btn-primary" id="bkExport">⬇️ تنزيل نسخة احتياطية كاملة</button>' +
      (isAdmin ? '<input type="file" id="bkImport" accept=".json" style="display:none;"><button class="btn btn-outline" id="bkImportBtn">⬆️ استعادة من ملف</button>' : '') +
      '</div>' +
      (isAdmin ? '<div class="card-title" style="margin-top:22px;">أدوات البيانات (لمدير النظام فقط)</div><div class="flex-row">' +
        '<button class="btn btn-outline" id="bkDemo">🧪 توليد بيانات تجريبية واقعية</button>' +
        '<button class="btn btn-danger-soft" id="bkWipe">🧹 تفريغ البيانات الحركية (الاحتفاظ بالأساسيات)</button>' +
        '<button class="btn btn-red" id="bkReset">💣 إعادة تعيين كاملة للنظام</button></div>' : '') +
      '</div>');
    pane.appendChild(card);

    document.getElementById('bkExport').onclick = async function () {
      const data = await KX.DB.backup();
      UI.download('korvexa-backup-' + KX.today() + '.json', JSON.stringify(data, null, 2), 'application/json');
      UI.toast('تم تنزيل النسخة الاحتياطية', 'success');
    };

    if (isAdmin) {
      document.getElementById('bkImportBtn').onclick = function () { document.getElementById('bkImport').click(); };
      document.getElementById('bkImport').onchange = function () {
        const f = this.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = async function () {
          try {
            const data = JSON.parse(reader.result);
            const ok = await UI.confirm('استعادة النسخة ستحل محل كل البيانات الحالية. هل أنت متأكد؟', { danger: true });
            if (!ok) return;
            await KX.DB.restore(data);
            UI.toast('تمت الاستعادة بنجاح', 'success');
            setTimeout(function () { window.location.reload(); }, 800);
          } catch (e) { UI.toast('فشل الاستعادة: ' + e.message, 'error'); }
        };
        reader.readAsText(f);
      };

      document.getElementById('bkDemo').onclick = async function () {
        const ok = await UI.confirm('سيتم توليد بيانات تجريبية واقعية. متابعة؟');
        if (!ok) return;
        await KX.DB.seedDemo();
        UI.toast('تم توليد البيانات التجريبية', 'success');
        KX.App.refresh();
      };

      document.getElementById('bkWipe').onclick = async function () {
        const ok = await UI.confirm('تفريغ كل الحركات مع الاحتفاظ بالحسابات والأصناف والعملاء؟', { danger: true });
        if (!ok) return;
        await KX.DB.wipeTransactions();
        UI.toast('تم تفريغ البيانات الحركية', 'success');
        KX.App.refresh();
      };

      document.getElementById('bkReset').onclick = async function () {
        const ok = await UI.confirm('إعادة تعيين كاملة: ستُحذف كل البيانات ويبدأ النظام من الصفر. متابعة؟', { danger: true });
        if (!ok) return;
        const stores = ['accounts', 'journal', 'vouchers', 'partners', 'categories', 'warehouses', 'treasuries', 'products', 'stockMoves', 'stockLevels', 'salesDocs', 'purchases', 'expenses', 'assets', 'employees', 'attendance', 'leaves', 'payrollRuns', 'settings', 'counters'];
        for (const st of stores) await KX.DB.clear(st);
        await KX.DB.seed();
        UI.toast('تمت إعادة التعيين', 'success');
        setTimeout(function () { window.location.reload(); }, 800);
      };
    }
  }

  async function tabAudit(pane) {
    const rows = (await KX.DB.all('audit')).sort(function (a, b) { return b.ts.localeCompare(a.ts); });
    let curPage = 1;
    const pageSize = 25;
    let fState = { q: '' };

    const fb = UI.filterBar({
      searchPlaceholder: 'بحث باسم المستخدم أو الإجراء أو التفاصيل…',
      expanded: false,
      onFilter: function (st) { fState = st; curPage = 1; render(); },
      onReset: function (st) { fState = st; curPage = 1; render(); }
    });
    pane.appendChild(fb.el);

    const card = UI.el('<div class="card"><div class="card-title">سجل التدقيق الأمني</div><div id="auTable"></div><div id="auPager"></div></div>');
    pane.appendChild(card);

    function render() {
      const list = rows.filter(function (r) {
        if (fState.q && !(r.username + ' ' + r.action + ' ' + (r.detail || '')).toLowerCase().includes(fState.q)) return false;
        return true;
      });
      const slice = list.slice((curPage - 1) * pageSize, curPage * pageSize);

      document.getElementById('auTable').innerHTML = UI.table({
        columns: [
          { label: 'الوقت', key: 'ts', fmt: function (v) { return KX.dateTimeAr(v); } },
          { label: 'المستخدم', key: 'username', fmt: function (v) { return '<b>' + KX.esc(v) + '</b>'; } },
          { label: 'الإجراء', key: 'action', fmt: function (v) { return UI.badge(v, 'blue'); } },
          { label: 'التفاصيل', key: 'detail', fmt: function (v) { return KX.esc(v || '—'); } }
        ],
        rows: slice, emptyMsg: 'السجل فارغ'
      });

      const ph = document.getElementById('auPager');
      ph.innerHTML = '';
      ph.appendChild(UI.pagination({ total: list.length, pageSize: pageSize, page: curPage, onPage: function (p) { curPage = p; render(); } }));
    }
    render();
  }
})();
