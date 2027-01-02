/* =========================================================
   Korvexa Cloud ERP v19.0 — kx-db.js (Full Clean Replacement)
   Real database engine on IndexedDB:
   versioned schema (v4+), checks store, indexes, transactions,
   generic CRUD, atomic sequences, settings, backup / restore.
   ========================================================= */
(function () {
  'use strict';

  const KX = window.KX;

  /* ---------- Schema (object stores + indexes) ---------- */
  const STORES = {
    users:        { keyPath: 'id',    indexes: { username: { unique: true } } },
    sessions:     { keyPath: 'token', indexes: { userId: {} } },
    audit:        { keyPath: 'id',    indexes: { ts: {}, userId: {} } },
    settings:     { keyPath: 'key' },
    counters:     { keyPath: 'key' },
    accounts:     { keyPath: 'code',  indexes: { parent: {}, type: {} } },
    journal:      { keyPath: 'id',    indexes: { no: {}, date: {}, source: {} } },
    vouchers:     { keyPath: 'id',    indexes: { kind: {}, date: {}, partnerId: {} } },
    checks:       { keyPath: 'id',    indexes: { kind: {}, status: {}, dueDate: {} } },
    partners:     { keyPath: 'id',    indexes: { kind: {}, code: {} } },
    categories:   { keyPath: 'id' },
    warehouses:   { keyPath: 'id' },
    treasuries:   { keyPath: 'id' },
    products:     { keyPath: 'id',    indexes: { code: {}, categoryId: {} } },
    stockMoves:   { keyPath: 'id',    indexes: { productId: {}, date: {}, refId: {} } },
    stockLevels:  { keyPath: ['productId', 'warehouseId'] },
    salesDocs:    { keyPath: 'id',    indexes: { kind: {}, date: {}, partnerId: {}, no: {} } },
    purchases:    { keyPath: 'id',    indexes: { kind: {}, date: {}, partnerId: {}, no: {} } },
    expenses:     { keyPath: 'id',    indexes: { date: {} } },
    assets:       { keyPath: 'id',    indexes: { date: {} } },
    employees:    { keyPath: 'id',    indexes: { code: {} } },
    attendance:   { keyPath: 'id',    indexes: { employeeId: {}, date: {} } },
    leaves:       { keyPath: 'id',    indexes: { employeeId: {} } },
    payrollRuns:  { keyPath: 'id',    indexes: { period: {} } },
    branches:     { keyPath: 'id',    indexes: { code: {} } },
    vehicles:     { keyPath: 'id' },
    drivers:      { keyPath: 'id' },
    trips:        { keyPath: 'id',    indexes: { date: {}, vehicleId: {} } },
    fuel:         { keyPath: 'id',    indexes: { date: {}, vehicleId: {} } },
    maint:        { keyPath: 'id',    indexes: { date: {}, vehicleId: {} } },
    devices:      { keyPath: 'id' },
    punches:      { keyPath: 'id',    indexes: { date: {}, employeeId: {} } },
    campaigns:    { keyPath: 'id' },
    promoCodes:   { keyPath: 'id',    indexes: { code: {} } },
    loyaltyLog:   { keyPath: 'id',    indexes: { partnerId: {}, date: {} } },
    siteCfg:      { keyPath: 'id' },
    taxDocs:      { keyPath: 'id',    indexes: { date: {}, docId: {} } }
  };

  const BACKUP_STORES = [
    'users', 'accounts', 'journal', 'vouchers', 'checks', 'partners', 'categories', 'warehouses',
    'treasuries', 'products', 'stockMoves', 'stockLevels', 'salesDocs', 'purchases',
    'expenses', 'assets', 'employees', 'attendance', 'leaves', 'payrollRuns',
    'settings', 'counters',
    'branches', 'vehicles', 'drivers', 'trips', 'fuel', 'maint', 'devices', 'punches',
    'campaigns', 'promoCodes', 'loyaltyLog', 'siteCfg', 'taxDocs'
  ];

  const DB = (KX.DB = {});
  let _db = null;
  let _settings = null;
  let _dbName = KX.DB_NAME;
  DB.currentName = function () { return _dbName; };

  DB.use = async function (name) {
    if (_dbName === name && _db) return _db;
    if (_db) { try { _db.close(); } catch (e) { /* noop */ } _db = null; }
    _settings = null;
    _dbName = name;
    return DB.open();
  };

  /* ---------- Open / upgrade (Guaranteed v4+) ---------- */
  DB.open = function () {
    if (_db) return Promise.resolve(_db);
    return new Promise(function (resolve, reject) {
      const targetVer = Math.max(Number(KX.DB_VERSION || 4), 4);
      const req = indexedDB.open(_dbName, targetVer);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        Object.keys(STORES).forEach(function (name) {
          const def = STORES[name];
          let os;
          if (db.objectStoreNames.contains(name)) {
            os = e.target.transaction.objectStore(name);
          } else {
            os = db.createObjectStore(name, { keyPath: def.keyPath });
          }
          Object.keys(def.indexes || {}).forEach(function (ix) {
            if (!os.indexNames.contains(ix)) os.createIndex(ix, ix, { unique: !!def.indexes[ix].unique });
          });
        });
      };
      req.onsuccess = function () {
        _db = req.result;
        _db.onversionchange = function () { _db.close(); _db = null; };
        resolve(_db);
      };
      req.onerror = function () { reject(req.error); };
    });
  };

  function tx(stores, mode) {
    return _db.transaction(stores, mode);
  }
  function p(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  /* ---------- Generic CRUD ---------- */
  DB.get = async function (store, key) {
    await DB.open();
    return p(tx(store, 'readonly').objectStore(store).get(key));
  };
  DB.all = async function (store) {
    await DB.open();
    const rows = await p(tx(store, 'readonly').objectStore(store).getAll());
    return rows || [];
  };
  DB.put = async function (store, value) {
    await DB.open();
    return p(tx(store, 'readwrite').objectStore(store).put(value));
  };
  DB.del = async function (store, key) {
    await DB.open();
    return p(tx(store, 'readwrite').objectStore(store).delete(key));
  };
  DB.clear = async function (store) {
    await DB.open();
    return p(tx(store, 'readwrite').objectStore(store).clear());
  };
  DB.byIndex = async function (store, index, val) {
    await DB.open();
    const rows = await p(tx(store, 'readonly').objectStore(store).index(index).getAll(val));
    return rows || [];
  };
  DB.bulk = async function (store, rows) {
    await DB.open();
    return new Promise(function (resolve, reject) {
      const t = tx(store, 'readwrite');
      const os = t.objectStore(store);
      rows.forEach(function (r) { os.put(r); });
      t.oncomplete = function () { resolve(true); };
      t.onerror = function () { reject(t.error); };
    });
  };

  DB.atomic = async function (stores, fn) {
    await DB.open();
    return new Promise(function (resolve, reject) {
      const t = tx(stores, 'readwrite');
      const helpers = {
        get: function (store, key) { return p(t.objectStore(store).get(key)); },
        put: function (store, val) { return p(t.objectStore(store).put(val)); },
        del: function (store, key) { return p(t.objectStore(store).delete(key)); },
        all: function (store) { return p(t.objectStore(store).getAll()); }
      };
      let out;
      Promise.resolve(fn(helpers)).then(function (r) { out = r; })
        .catch(function (err) { try { t.abort(); } catch (e2) { /* noop */ } reject(err); });
      t.oncomplete = function () { resolve(out); };
      t.onerror = function () { reject(t.error || new Error('Transaction failed')); };
      t.onabort = function () { reject(t.error || new Error('Transaction aborted')); };
    });
  };

  /* ---------- Atomic document sequences ---------- */
  DB.nextNo = async function (key) {
    return DB.atomic(['counters'], async function (h) {
      const row = (await h.get('counters', key)) || { key: key, seq: 0 };
      row.seq = (row.seq || 0) + 1;
      await h.put('counters', row);
      return row.seq;
    });
  };

  /* ---------- Settings ---------- */
  const DEFAULT_SETTINGS = {
    companyName: 'Korvexa Enterprise',
    phone: '', email: '', address: '', taxNo: '',
    currency: 'ج.م',
    taxRate: 14,
    country: 'EG',
    eInvEnabled: false,
    shift: { start: '09:00', end: '17:00', graceMin: 15, otAfterMin: 0 },
    loyalty: { earnPer100: 1, redeemRate: 100, enabled: false },
    siteServices: [],
    allowNegativeStock: false,
    logoData: '',
    prefixes: { invoice: 'INV-', order: 'SO-', quote: 'QT-', sret: 'SRV-', purchase: 'PUR-', pret: 'PRV-', voucher: 'VCH-', journal: 'JR-', emp: 'EMP-', asset: 'AST-' },
    nextSeq: { invoice: 1001, order: 1, quote: 1, sret: 1, purchase: 1001, pret: 1, voucher: 101, journal: 1, emp: 1, asset: 1 },
    paymentMethods: ['نقدي (Cash)', 'تحويل بنكي', 'فيزا / ماستركارد', 'شيك بنكي', 'آجل على الحساب'],
    units: ['قطعة', 'كجم', 'جرام', 'متر', 'كرتونة', 'لتر', 'ساعة'],
    departments: ['الإدارة العامة', 'المبيعات', 'المخازن والتشغيل', 'الحسابات', 'الموارد البشرية'],
    insuranceRate: 0,
    printCfg: { paper: 'A4', showSign: true, footerNote: 'شكراً لتعاملكم معنا' }
  };

  DB.getSettings = async function () {
    if (_settings) return _settings;
    await DB.open();
    const row = await p(tx('settings', 'readonly').objectStore('settings').get('app'));
    _settings = Object.assign({}, DEFAULT_SETTINGS, (row && row.value) || {});
    if (_settings.prefixes) _settings.prefixes = Object.assign({}, DEFAULT_SETTINGS.prefixes, _settings.prefixes);
    if (_settings.nextSeq) _settings.nextSeq = Object.assign({}, DEFAULT_SETTINGS.nextSeq, _settings.nextSeq);
    KX.setCurrency(_settings.currency);
    return _settings;
  };

  DB.saveSettings = async function (obj) {
    await DB.open();
    _settings = Object.assign({}, _settings, obj);
    await p(tx('settings', 'readwrite').objectStore('settings').put({ key: 'app', value: _settings }));
    KX.setCurrency(_settings.currency);
    return _settings;
  };
  DB.invalidateSettings = function () { _settings = null; };

  /* ---------- Backup / restore ---------- */
  DB.backup = async function () {
    const out = { app: 'Korvexa Cloud ERP', version: KX.VERSION, exportedAt: KX.now(), tables: {} };
    for (const s of BACKUP_STORES) out.tables[s] = await DB.all(s);
    return out;
  };

  DB.restore = async function (data) {
    if (!data || !data.tables) throw new Error('ملف النسخة الاحتياطية غير صالح');
    for (const s of BACKUP_STORES) {
      if (Array.isArray(data.tables[s])) {
        await DB.clear(s);
        await DB.bulk(s, data.tables[s]);
      }
    }
    DB.invalidateSettings();
  };

  DB.wipeTransactions = async function () {
    const txStores = ['journal', 'vouchers', 'checks', 'stockMoves', 'salesDocs', 'purchases', 'expenses', 'attendance', 'leaves', 'payrollRuns', 'trips', 'fuel', 'maint', 'punches', 'taxDocs', 'loyaltyLog'];
    for (const s of txStores) await DB.clear(s);
    const levels = await DB.all('stockLevels');
    for (const l of levels) await DB.del('stockLevels', l.productId && l.warehouseId ? [l.productId, l.warehouseId] : l.productId);
    for (const pRow of await DB.all('partners')) { pRow.balance = 0; await DB.put('partners', pRow); }
    for (const pr of await DB.all('products')) { pr.qty = {}; pr.cost = 0; await DB.put('products', pr); }
  };

  /* ---------- Audit trail ---------- */
  DB.audit = async function (action, detail) {
    try {
      await DB.put('audit', {
        id: KX.uid('aud'),
        ts: KX.now(),
        userId: (KX.session && KX.session.userId) || null,
        username: (KX.session && KX.session.username) || 'نظام',
        action: action,
        detail: detail || ''
      });
    } catch (e) { console.warn('audit failed', e); }
  };

  /* ---------- Seeding ---------- */
  const CHART = [
    ['1101', 'النقدية بالخزينة', 'أصول', null],
    ['1102', 'البنوك والحسابات الجارية', 'أصول', null],
    ['1103', 'العملاء والذمم المدينة', 'أصول', null],
    ['1104', 'المخزون والبضاعة', 'أصول', null],
    ['1201', 'الأصول الثابتة', 'أصول', null],
    ['1202', 'مجمع إهلاك الأصول الثابتة', 'أصول', null],
    ['2101', 'الموردون والذمم الدائنة', 'خصوم', null],
    ['2102', 'مصروفات مستحقة الدفع', 'خصوم', null],
    ['2104', 'ضريبة القيمة المضافة', 'خصوم', null],
    ['2105', 'رواتب وأجور مستحقة الدفع', 'خصوم', null],
    ['3101', 'رأس المال', 'حقوق ملكية', null],
    ['3102', 'الأرباح المحتفظ بها', 'حقوق ملكية', null],
    ['4101', 'إيرادات المبيعات', 'إيرادات', null],
    ['4102', 'إيرادات أخرى', 'إيرادات', null],
    ['5101', 'تكلفة البضاعة المباعة', 'مصروفات', null],
    ['5102', 'مصروفات عمومية وإدارية', 'مصروفات', null],
    ['5103', 'الرواتب والأجور', 'مصروفات', null],
    ['5104', 'مصروفات تشغيل وصيانة', 'مصروفات', null],
    ['5105', 'مصروف الإهلاك', 'مصروفات', null]
  ];

  DB.seed = async function () {
    await DB.open();
    const users = await DB.all('users');
    if (users.length) {
      if (!(await DB.get('branches', 'br_main'))) {
        await DB.bulk('branches', [{ id: 'br_main', code: 'BR-01', name: 'الفرع الرئيسي', phone: '', address: '', active: true }]);
      }
      return false;
    }

    const tmpPass = 'tmp-' + KX.uid('r') + '-' + Math.floor(Math.random() * 1e9);
    const { salt, hash, algo } = await KX.Auth.hashPassword(tmpPass);
    await DB.put('users', {
      id: KX.uid('usr'), username: 'admin', fullName: 'مدير النظام', role: 'admin',
      salt: salt, hash: hash, algo: algo, active: true, mustChange: true,
      createdAt: KX.now(), lastLogin: null
    });

    const s = await DB.getSettings();
    await DB.saveSettings(s);

    await DB.bulk('accounts', CHART.map(function (r) {
      return { code: r[0], name: r[1], type: r[2], parent: r[3], active: true, system: true };
    }));

    await DB.bulk('branches', [{ id: 'br_main', code: 'BR-01', name: 'الفرع الرئيسي', phone: '', address: '', active: true }]);
    await DB.bulk('warehouses', [{ id: 'wh_main', code: 'WH-01', name: 'المخزن الرئيسي', location: 'المقر الرئيسي', branchId: 'br_main', active: true }]);
    await DB.bulk('treasuries', [
      { id: 'tr_main', code: 'TR-01', name: 'الخزينة الرئيسية (نقدية)', kind: 'cash', accountCode: '1101', balance: 0, active: true, isDefault: true },
      { id: 'tr_bank', code: 'TR-02', name: 'الحساب البنكي الرئيسي', kind: 'bank', accountCode: '1102', bank: '', balance: 0, active: true }
    ]);
    const catIds = ['cat_1', 'cat_2', 'cat_3'];
    await DB.bulk('categories', [
      { id: 'cat_1', name: 'عام' }, { id: 'cat_2', name: 'خامات' }, { id: 'cat_3', name: 'منتج تام' }
    ]);
    return catIds;
  };

  DB.seedDemo = async function () {
    const whs = await DB.all('warehouses');
    const wh = whs[0] && whs[0].id;
    const trs = await DB.all('treasuries');
    const cashTr = trs.find(function (t) { return t.id === 'tr_main'; }) || trs.find(function (t) { return t.kind === 'cash'; });
    const bankTr = trs.find(function (t) { return t.id === 'tr_bank'; }) || trs.find(function (t) { return t.kind === 'bank'; });
    const Inv = KX.Inventory, Acc = KX.Acc;

    await Acc.post({
      date: KX.today(), ref: 'OPEN-01', memo: 'قيد افتتاحي - رأس المال والتوازن النقدي', source: 'opening',
      lines: [
        { code: '1101', debit: 150000, credit: 0 },
        { code: '1102', debit: 350000, credit: 0 },
        { code: '3101', debit: 0, credit: 500000 }
      ]
    });
    await DB.put('treasuries', Object.assign(cashTr, { balance: 150000 }));
    await DB.put('treasuries', Object.assign(bankTr, { balance: 350000 }));

    const customers = [
      { name: 'شركة النور للتجارة', phone: '01001234567', address: 'القاهرة - مدينة نصر' },
      { name: 'مؤسسة الأفق الحديثة', phone: '01105557788', address: 'الجيزة - المهندسين' },
      { name: 'متجر السلام', phone: '01223334455', address: 'الإسكندرية - سموحة' }
    ];
    const suppliers = [
      { name: 'الشركة العالمية للتوريدات', phone: '0223456789', address: 'المنطقة الصناعية - العبور' },
      { name: 'مصنع الرياض للخامات', phone: '0227778899', address: 'العاشر من رمضان' }
    ];
    for (let i = 0; i < customers.length; i++) {
      await DB.put('partners', {
        id: KX.uid('pt'), kind: 'customer', code: 'C-' + String(100 + i), name: customers[i].name,
        phone: customers[i].phone, address: customers[i].address, taxNo: '', creditLimit: 250000, balance: 0, active: true, createdAt: KX.now()
      });
    }
    for (let i = 0; i < suppliers.length; i++) {
      await DB.put('partners', {
        id: KX.uid('pt'), kind: 'supplier', code: 'S-' + String(100 + i), name: suppliers[i].name,
        phone: suppliers[i].phone, address: suppliers[i].address, taxNo: '', balance: 0, active: true, createdAt: KX.now()
      });
    }

    const prods = [
      { name: 'لابتوب أعمال برو 15', cat: 'cat_3', unit: 'قطعة', cost: 18500, price: 23500, qty: 10 },
      { name: 'شاشة مكتبية 24 بوصة', cat: 'cat_3', unit: 'قطعة', cost: 3200, price: 4300, qty: 25 },
      { name: 'طابعة ليزر شبكية', cat: 'cat_3', unit: 'قطعة', cost: 5600, price: 7900, qty: 8 },
      { name: 'كابل شبكة CAT6 - لفة', cat: 'cat_2', unit: 'متر', cost: 4.5, price: 7, qty: 600 },
      { name: 'راوتر شبكات احترافي', cat: 'cat_3', unit: 'قطعة', cost: 2100, price: 3100, qty: 15 },
      { name: 'حبر طابعة أصلي', cat: 'cat_2', unit: 'قطعة', cost: 480, price: 750, qty: 40 }
    ];
    const custRows = await DB.byIndex('partners', 'kind', 'customer');
    const suppRows = await DB.byIndex('partners', 'kind', 'supplier');

    for (let i = 0; i < prods.length; i++) {
      const p = prods[i];
      const pid = await Inv.addProduct({
        code: 'P-' + String(1001 + i), name: p.name, categoryId: p.cat, unit: p.unit,
        cost: 0, price: p.price, minQty: 5, active: true
      });
      await Inv.moveIn({
        productId: pid, warehouseId: wh, qty: p.qty, unitCost: p.cost,
        date: KX.today(), ref: 'OPEN-STOCK', note: 'رصيد افتتاحي', kind: 'open'
      });
    }

    const emps = [
      { name: 'أحمد محمود عبد الله', dept: 'المبيعات', job: 'مندوب مبيعات أول', basic: 9000, hire: '2023-03-01' },
      { name: 'سارة إبراهيم حسن', dept: 'الحسابات', job: 'محاسب أول', basic: 11000, hire: '2022-09-15' },
      { name: 'محمد علي فؤاد', dept: 'المخازن والتشغيل', job: 'أمين مخزن', basic: 7500, hire: '2024-01-10' }
    ];
    for (let i = 0; i < emps.length; i++) {
      await DB.put('employees', {
        id: KX.uid('emp'), code: 'EMP-' + String(101 + i), name: emps[i].name, dept: emps[i].dept,
        jobTitle: emps[i].job, hireDate: emps[i].hire, basic: emps[i].basic, housing: emps[i].basic * 0.25, transport: 600,
        insuranceNo: '', phone: '01' + String(100000000 + i * 7777777), status: 'نشط', active: true, createdAt: KX.now()
      });
    }

    const prodsAll = await DB.all('products');
    const p1 = prodsAll[0], p2 = prodsAll[1];
    await KX.Purchases.create({
      kind: 'purchase', partnerId: suppRows[0].id, date: KX.today(), payType: 'credit',
      treasuryId: bankTr.id, applyTax: true, note: 'توريد أجهزة',
      lines: [
        { productId: p1.id, qty: 5, price: 18500, disc: 0 },
        { productId: p2.id, qty: 10, price: 3200, disc: 0 }
      ]
    });
    await KX.Sales.create({
      kind: 'invoice', partnerId: custRows[0].id, date: KX.today(), payType: 'partial',
      paid: 15000, treasuryId: bankTr.id, applyTax: true, note: '',
      lines: [
        { productId: p1.id, qty: 2, price: 23500, disc: 5 },
        { productId: p2.id, qty: 3, price: 4300, disc: 0 }
      ]
    });
    return true;
  };
})();
