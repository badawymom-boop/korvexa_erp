(function () {
  if (!window.Korvexa) return;

  // 1. قاموس الترجمة الأساسي (عربي <-> إنجليزي)
  var dict = {
    'لوحة التحكم': 'Dashboard',
    'المبيعات': 'Sales',
    'نقاط البيع': 'Point of Sale (POS)',
    'المخزون': 'Inventory',
    'التصنيع': 'Manufacturing',
    'السيارات والحركة': 'Fleet & Transport',
    'المدارس والتعليم': 'Education & Schools',
    'المستشفيات والعيادات': 'Hospitals & Clinics',
    'المقاولات والإنشاءات': 'Contracting & Construction',
    'المبيعات المستهدفة والعمولات': 'Targets & Commissions',
    'العملاء': 'Customers',
    'الموردين': 'Suppliers',
    'المشتريات': 'Purchases',
    'المالية': 'Finance',
    'الحسابات العامة': 'General Ledger',
    'دورة الشيكات': 'Checks Cycle',
    'الموظفين': 'Employees (HR)',
    'الهيكل التنظيمي': 'Org Structure',
    'المرتبات': 'Payroll',
    'التقارير': 'Reports',
    'الإعدادات': 'Settings',
    'مركز الذكاء الاصطناعي': 'AI Analytics Center',
    'بدء البيع': 'Start Sale',
    'إنشاء فاتورة': 'New Invoice',
    'الأذون المخزنية': 'Stock Vouchers',
    'القيود اليومية': 'Journal Entries',
    'إجمالي المبيعات': 'Total Sales',
    'المحصّل فعلياً': 'Collected',
    'ذمم العملاء (الآجل)': 'Receivables',
    'القيود المحاسبية': 'Accounting Entries',
    'أحدث الفواتير': 'Recent Invoices',
    'حالة التحصيل': 'Collection Status',
    '☰ القائمة': '☰ Menu',
    '☁️ مزامنة': '☁️ Sync',
    '🚪 خروج': '🚪 Logout'
  };

  // 2. تهيئة العملات الافتراضية وأسعار الصرف
  function ensureCurrencies(db) {
    if (!db || !db.settings) return;
    if (!Array.isArray(db.settings.currencies) || !db.settings.currencies.length) {
      var base = db.settings.currency || 'ج.م';
      db.settings.currencies = [
        { code: 'EGP', symbol: 'ج.م', name: 'جنيه مصري', rate: 1, isBase: base === 'ج.م' },
        { code: 'SAR', symbol: 'ر.س', name: 'ريال سعودي', rate: 13.20, isBase: base === 'ر.س' },
        { code: 'USD', symbol: '$', name: 'دولار أمريكي', rate: 49.50, isBase: base === '$' },
        { code: 'AED', symbol: 'د.إ', name: 'درهم إماراتي', rate: 13.48, isBase: base === 'د.إ' },
        { code: 'EUR', symbol: '€', name: 'يورو أوروبي', rate: 53.80, isBase: base === '€' }
      ];
    }
  }

  // دوال مساعدة للتحويل بين العملات في أي مكان بالنظام
  Korvexa.convertAmount = function (amount, fromSymbol, toSymbol) {
    ensureCurrencies(Korvexa.db);
    var list = Korvexa.db.settings.currencies;
    var fromObj = list.find(function (c) { return c.symbol === fromSymbol || c.code === fromSymbol; }) || { rate: 1 };
    var toObj = list.find(function (c) { return c.symbol === toSymbol || c.code === toSymbol; }) || { rate: 1 };
    var inBase = Number(amount || 0) * Number(fromObj.rate || 1);
    return inBase / Number(toObj.rate || 1);
  };

  // 3. تطبيق اللغة والاتجاه (RTL / LTR)
  Korvexa.setLanguage = function (lang) {
    localStorage.setItem('kv_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'en') ? 'ltr' : 'rtl';
    translateDOM(lang);
  };

  function translateDOM(lang) {
    if (lang !== 'en') return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var txt = node.nodeValue.trim();
      if (txt && dict[txt]) {
        node.nodeValue = node.nodeValue.replace(txt, dict[txt]);
      }
      // ترجمة عناصر القوائم الفرعية التي تبدأ بـ "• "
      if (txt.indexOf('• ') === 0) {
        var clean = txt.slice(2).trim();
        if (dict[clean]) node.nodeValue = '• ' + dict[clean];
      }
    }
  }

  // 4. إضافة أزرار تبديل اللغة والعملة في الشريط العلوي
  function injectTopControls() {
    var topLeft = document.querySelector('.topbar-left');
    if (!topLeft || document.getElementById('kvLangSelect')) return;

    // محول اللغة
    var langSel = document.createElement('select');
    langSel.id = 'kvLangSelect';
    langSel.className = 'top-pill';
    langSel.innerHTML = '<option value="ar">🌐 عربي</option><option value="en">🌐 English</option>';
    langSel.value = localStorage.getItem('kv_lang') || 'ar';
    langSel.onchange = function () {
      Korvexa.setLanguage(this.value);
      if (this.value === 'ar') location.reload();
    };
    topLeft.insertBefore(langSel, topLeft.firstChild);

    // محول العملة النشطة للعرض
    var curSel = document.createElement('select');
    curSel.id = 'kvCurSelect';
    curSel.className = 'top-pill';
    curSel.title = 'العملة النشطة';
    curSel.onchange = function () {
      if (!Korvexa.db) return;
      Korvexa.db.settings.currency = this.value;
      Korvexa.saveDB(true);
      Korvexa.navigate(localStorage.getItem('kv_last_route') || 'dashboard');
      Korvexa.toast('💱 تم تغيير العملة النشطة إلى ' + this.value);
    };
    topLeft.insertBefore(curSel, langSel);
  }

  function refreshCurrencyDropdown() {
    var curSel = document.getElementById('kvCurSelect');
    if (!curSel || !Korvexa.db) return;
    ensureCurrencies(Korvexa.db);
    var activeCur = Korvexa.db.settings.currency || 'ج.م';
    curSel.innerHTML = Korvexa.db.settings.currencies.map(function (c) {
      return '<option value="' + c.symbol + '" ' + (c.symbol === activeCur ? 'selected' : '') + '>💱 ' + c.code + ' (' + c.symbol + ')</option>';
    }).join('');
  }

  // 5. إضافة صفحة "إدارة العملات وأسعار الصرف" داخل الإعدادات
  var settingsNode = Korvexa.navTree.find(function (n) { return n.id === 'grp_sys_settings'; });
  if (settingsNode && Array.isArray(settingsNode.children)) {
    if (!settingsNode.children.some(function (c) { return c.id === 'sys_currencies'; })) {
      settingsNode.children.splice(2, 0, { id: 'sys_currencies', title: 'العملات وأسعار الصرف' });
    }
  }

  Korvexa.modules.sys_currencies = function (container, app) {
    ensureCurrencies(app.db);
    var list = app.db.settings.currencies;

    function renderCurrencies() {
      container.innerHTML =
        '<div class="page-header">' +
          '<h2 class="page-title">💱 إدارة العملات وأسعار الصرف</h2>' +
        '</div>' +
        '<div class="card">' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 2fr 1fr auto;gap:10px;align-items:end;margin-bottom:16px;">' +
            '<div class="form-group" style="margin:0;"><label>الرمز (Code)</label><input id="ncCode" class="form-control" placeholder="USD"></div>' +
            '<div class="form-group" style="margin:0;"><label>العلامة</label><input id="ncSym" class="form-control" placeholder="$"></div>' +
            '<div class="form-group" style="margin:0;"><label>اسم العملة</label><input id="ncName" class="form-control" placeholder="دولار أمريكي"></div>' +
            '<div class="form-group" style="margin:0;"><label>سعر الصرف (مقابل الأساسية)</label><input id="ncRate" type="number" step="0.0001" class="form-control" value="1"></div>' +
            '<button type="button" id="btnAddCur" class="btn btn-primary" style="height:40px;">+ إضافة</button>' +
          '</div>' +
          '<table class="kv-table">' +
            '<thead><tr><th>الكود</th><th>الرمز</th><th>العملة</th><th>سعر الصرف</th><th>الحالة</th><th>إجراء</th></tr></thead>' +
            '<tbody>' +
              list.map(function (c, idx) {
                return '<tr>' +
                  '<td><b>' + c.code + '</b></td>' +
                  '<td><span class="badge badge-blue">' + c.symbol + '</span></td>' +
                  '<td>' + c.name + '</td>' +
                  '<td><input type="number" step="0.0001" class="form-control" style="width:110px;padding:4px 8px;" data-rate="' + idx + '" value="' + c.rate + '" ' + (c.isBase ? 'disabled' : '') + '></td>' +
                  '<td>' + (c.isBase ? '<span class="badge badge-green">العملة الأساسية</span>' : '<span class="badge badge-amber">عملة فرعية</span>') + '</td>' +
                  '<td>' + (!c.isBase ? '<button type="button" class="btn btn-danger" style="padding:4px 9px;font-size:.78rem;" data-delc="' + idx + '">حذف</button>' : '-') + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
          '<button type="button" id="btnSaveCurs" class="btn btn-primary" style="margin-top:14px;">💾 حفظ أسعار الصرف</button>' +
        '</div>';

      document.getElementById('btnAddCur').onclick = function () {
        var code = document.getElementById('ncCode').value.trim().toUpperCase();
        var sym = document.getElementById('ncSym').value.trim();
        var name = document.getElementById('ncName').value.trim();
        var rate = Number(document.getElementById('ncRate').value) || 1;
        if (!code || !sym || !name) return app.toast('⚠️ أكمل بيانات العملة أولاً');
        list.push({ code: code, symbol: sym, name: name, rate: rate, isBase: false });
        app.saveDB();
        refreshCurrencyDropdown();
        renderCurrencies();
      };

      document.getElementById('btnSaveCurs').onclick = function () {
        container.querySelectorAll('[data-rate]').forEach(function (inp) {
          var i = Number(inp.getAttribute('data-rate'));
          list[i].rate = Number(inp.value) || 1;
        });
        app.saveDB();
        refreshCurrencyDropdown();
      };

      container.querySelectorAll('[data-delc]').forEach(function (btn) {
        btn.onclick = function () {
          list.splice(Number(this.getAttribute('data-delc')), 1);
          app.saveDB();
          refreshCurrencyDropdown();
          renderCurrencies();
        };
      });
    }

    renderCurrencies();
  };

  // 6. مراقبة التنقل لتطبيق اللغة وتحديث القائمة العلوية تلقائياً
  var origNavigate = Korvexa.navigate.bind(Korvexa);
  Korvexa.navigate = function (routeId) {
    origNavigate(routeId);
    injectTopControls();
    refreshCurrencyDropdown();
    if (localStorage.getItem('kv_lang') === 'en') {
      setTimeout(function () { translateDOM('en'); }, 50);
    }
  };

  setInterval(function () {
    injectTopControls();
    refreshCurrencyDropdown();
  }, 1500);
})();
