/* =========================================================
   Korvexa Cloud ERP v10 — kx-sitebuilder.js
   Website builder: every subscriber can generate a public
   storefront site (products + services + contact) exported
   as a standalone HTML file ready for free hosting
   (GitHub Pages / Netlify) — a paid platform add-on.
   ========================================================= */
(function () {
  'use strict';

  const KX = window.KX;
  const PAGES = KX.pages;
  const UI = KX.UI;
  const Site = (KX.Site = {});

  const DEFAULT_CFG = {
    id: 'site',
    title: 'متجري الإلكتروني',
    tagline: 'منتجات وخدمات بأفضل الأسعار',
    heroText: 'اكتشف أحدث العروض والمنتجات',
    about: 'نقدم لعملائنا الكرام أفضل المنتجات والخدمات بجودة عالية وأسعار منافسة.',
    phone: '', whatsapp: '', address: '', email: '',
    facebook: '', instagram: '',
    theme: '#2563eb', accent: '#06b6d4',
    published: false, publishedAt: null
  };

  function esc(s) { return KX.esc(s); }

  /** Load (or lazily create) the tenant site config. */
  Site.get = async function () {
    let cfg = await KX.DB.get('siteCfg', 'site');
    if (!cfg) {
      cfg = Object.assign({}, DEFAULT_CFG);
      const s = await KX.DB.getSettings();
      cfg.title = s.companyName || cfg.title;
      cfg.phone = s.phone || ''; cfg.whatsapp = s.phone || '';
      cfg.address = s.address || ''; cfg.email = s.email || '';
      await KX.DB.put('siteCfg', cfg);
    }
    return cfg;
  };

  /** Build the standalone storefront HTML (RTL, self-contained). */
  Site.build = function (cfg, products, services, settings) {
    const prods = products.filter(function (p) { return p.showSite && p.active !== false; });
    const phoneL = String(cfg.whatsapp || '').replace(/[^0-9]/g, '');
    return '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="UTF-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(cfg.title) + '</title>\n' +
      '<meta name="description" content="' + esc(cfg.tagline) + '">\n' +
      '<style>\n' +
      ':root{--t:' + cfg.theme + ';--a:' + cfg.accent + ';}\n' +
      '*{box-sizing:border-box;margin:0;padding:0}\n' +
      'body{font-family:"Cairo","Segoe UI",Tahoma,sans-serif;background:#f6f8fb;color:#0f172a;line-height:1.7}\n' +
      'header{background:linear-gradient(135deg,var(--t),var(--a));color:#fff;padding:70px 20px;text-align:center}\n' +
      'header h1{font-size:2.1rem;font-weight:900}\n' +
      'header p{margin-top:10px;font-size:1.05rem;opacity:.92}\n' +
      'nav{background:rgba(255,255,255,.14);display:flex;gap:18px;justify-content:center;padding:12px;flex-wrap:wrap;font-weight:800}\n' +
      'nav a{color:#fff;text-decoration:none}\n' +
      'section{max-width:1100px;margin:0 auto;padding:44px 20px}\n' +
      'h2{font-size:1.4rem;font-weight:900;color:var(--t);margin-bottom:20px;text-align:center}\n' +
      '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}\n' +
      '.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:18px;text-align:center;box-shadow:0 6px 18px -10px rgba(2,8,23,.15);transition:transform .2s}\n' +
      '.card:hover{transform:translateY(-4px)}\n' +
      '.card .p-ic{font-size:2rem}\n' +
      '.card h3{font-size:.95rem;font-weight:800;margin:8px 0 4px}\n' +
      '.card .price{color:var(--t);font-weight:900;font-size:1.05rem}\n' +
      '.about{background:#fff;border-radius:18px;padding:26px;border:1px solid #e2e8f0;font-size:.95rem}\n' +
      '.services{padding:0}\n' +
      '.services li{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 16px;margin-bottom:8px;list-style:none;font-weight:700}\n' +
      '.contact{text-align:center;background:linear-gradient(135deg,var(--t),var(--a));color:#fff;border-radius:20px;padding:36px 20px}\n' +
      '.contact a.btn{display:inline-block;background:#fff;color:var(--t);font-weight:800;padding:11px 26px;border-radius:12px;text-decoration:none;margin:6px}\n' +
      'footer{text-align:center;padding:20px;color:#64748b;font-size:.8rem;border-top:1px solid #e2e8f0}\n' +
      '.wa-float{position:fixed;bottom:18px;inset-inline-start:18px;background:#25d366;color:#fff;width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.5rem;text-decoration:none;box-shadow:0 8px 24px rgba(37,211,102,.5)}\n' +
      '@media(max-width:600px){header h1{font-size:1.5rem}}\n' +
      '</style>\n</head>\n<body>\n' +
      '<header><h1>' + esc(cfg.title) + '</h1><p>' + esc(cfg.tagline) + '</p>' +
      '<nav><a href="#products">المنتجات</a><a href="#services">الخدمات</a><a href="#about">من نحن</a><a href="#contact">تواصل معنا</a></nav></header>\n' +
      '<section id="products"><h2>🛍️ منتجاتنا</h2><div class="grid">' +
      (prods.length ? prods.map(function (p) {
        return '<div class="card"><div class="p-ic">📦</div><h3>' + esc(p.name) + '</h3><div class="price">' + KX.fmt(p.price) + ' ' + esc(settings.currency) + '</div></div>';
      }).join('') : '<p style="text-align:center;color:#64748b;font-weight:700;">قريباً — منتجاتنا قيد التحديث</p>') +
      '</div></section>\n' +
      '<section id="services"><h2>🧰 خدماتنا</h2><ul class="services">' +
      (services.length ? services.map(function (sv) { return '<li>✔ ' + esc(sv) + '</li>'; }).join('') : '<li>خدماتنا قيد التحديث</li>') +
      '</ul></section>\n' +
      '<section id="about"><h2>🏢 من نحن</h2><div class="about">' + esc(cfg.about) + '</div></section>\n' +
      '<section id="contact"><div class="contact"><h2>📞 تواصل معنا</h2>' +
      '<p>' + esc([cfg.phone, cfg.address, cfg.email].filter(Boolean).join(' — ')) + '</p>' +
      (phoneL ? '<a class="btn" href="https://wa.me/' + phoneL + '">💬 واتساب مباشر</a>' : '') +
      (cfg.facebook ? '<a class="btn" href="' + esc(cfg.facebook) + '" target="_blank">فيسبوك</a>' : '') +
      (cfg.instagram ? '<a class="btn" href="' + esc(cfg.instagram) + '" target="_blank">إنستجرام</a>' : '') +
      '</div></section>\n' +
      '<footer>© ' + new Date().getFullYear() + ' ' + esc(cfg.title) + ' — جميع الحقوق محفوظة • مدعوم من Korvexa Cloud ERP</footer>\n' +
      (phoneL ? '<a class="wa-float" href="https://wa.me/' + phoneL + '">💬</a>' : '') +
      '\n</body>\n</html>';
  };

  /* ============================================================
     PAGE: site builder
     ============================================================ */
  PAGES.site_builder = async function (root) {
    const cfg = await Site.get();
    const s = await KX.DB.getSettings();
    const products = await KX.DB.all('products');
    const services = (s.siteServices || []).slice();

    root.appendChild(UI.pageHeader('منشئ الموقع الإلكتروني', '🌐',
      'موقع تعريفي ومتجر عرض لمنتجاتك وخدماتك — يُصدَّر كملف HTML جاهز للنشر المجاني (GitHub Pages / Netlify) في دقائق'));

    const addon = KX.tenant && KX.tenant.subscription && KX.tenant.subscription.siteAddon;
    if (!addon) {
      root.appendChild(UI.el('<div class="alert-box warn-box" style="display:block;">⚠️ إضافة الموقع الإلكتروني غير مفعلة في اشتراكك (+$5 شهرياً) — يمكنك التصميم والمعاينة بحرية، واطلب تفعيل الإضافة من مالك المنصة للنشر الرسمي.</div>'));
    }

    const layout = UI.el('<div class="grid-2">' +
      '<div><div class="card"><div class="card-title">إعدادات الموقع</div><div class="form-grid">' +
      '<div class="form-group"><label>اسم الموقع</label><input class="form-control" data-cfg="title" value="' + esc(cfg.title) + '"></div>' +
      '<div class="form-group"><label>الشعار الفرعي</label><input class="form-control" data-cfg="tagline" value="' + esc(cfg.tagline) + '"></div>' +
      '<div class="form-group" style="grid-column:1/-1;"><label>نص الواجهة الرئيسية</label><input class="form-control" data-cfg="heroText" value="' + esc(cfg.heroText) + '"></div>' +
      '<div class="form-group" style="grid-column:1/-1;"><label>نبذة من نحن</label><textarea class="form-control" data-cfg="about">' + esc(cfg.about) + '</textarea></div>' +
      '<div class="form-group"><label>الهاتف</label><input class="form-control" data-cfg="phone" value="' + esc(cfg.phone) + '"></div>' +
      '<div class="form-group"><label>واتساب (بكود الدولة)</label><input class="form-control" data-cfg="whatsapp" value="' + esc(cfg.whatsapp) + '" placeholder="201000000000"></div>' +
      '<div class="form-group"><label>العنوان</label><input class="form-control" data-cfg="address" value="' + esc(cfg.address) + '"></div>' +
      '<div class="form-group"><label>البريد</label><input class="form-control" data-cfg="email" value="' + esc(cfg.email) + '"></div>' +
      '<div class="form-group"><label>فيسبوك</label><input class="form-control" data-cfg="facebook" value="' + esc(cfg.facebook) + '"></div>' +
      '<div class="form-group"><label>إنستجرام</label><input class="form-control" data-cfg="instagram" value="' + esc(cfg.instagram) + '"></div>' +
      '<div class="form-group"><label>اللون الرئيسي</label><input type="color" class="form-control" style="height:44px;padding:4px;" data-cfg="theme" value="' + cfg.theme + '"></div>' +
      '<div class="form-group"><label>اللون الثانوي</label><input type="color" class="form-control" style="height:44px;padding:4px;" data-cfg="accent" value="' + cfg.accent + '"></div>' +
      '</div><div class="flex-row" style="margin-top:14px;">' +
      '<button class="btn btn-primary" id="sbSave">💾 حفظ الإعدادات</button>' +
      '<button class="btn btn-cyan" id="sbPreview">👁️ تحديث المعاينة</button>' +
      '<button class="btn btn-green" id="sbExport">⬇️ تنزيل ملف الموقع (HTML)</button>' +
      '<button class="btn btn-outline" id="sbPub">🚀 تسجيل النشر</button></div>' +
      '<div class="form-hint" style="margin-top:10px;">النشر: نزّل الملف ثم ارفعه على GitHub Pages أو Netlify Drop — الموقع سيكون له رابط خاص بمنشأتك خلال دقائق.</div></div>' +

      '<div><div class="card"><div class="card-title">الخدمات المعلنة</div>' +
      '<div class="flex-row"><input class="form-control" id="sbSvc" placeholder="مثال: توصيل لجميع المحافظات"><button class="btn btn-primary btn-sm" id="sbSvcAdd">+ إضافة خدمة</button></div>' +
      '<div id="sbSvcList" style="margin-top:10px;">' +
      (services.length ? services.map(function (sv, i) {
        return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px dashed var(--border);font-weight:700;"><span>✔ ' + esc(sv) + '</span><button class="btn btn-danger-soft btn-sm" data-sv="' + i + '">حذف</button></div>';
      }).join('') : '<div class="table-empty">لا توجد خدمات معلنة</div>') + '</div></div>' +

      '<div class="card"><div class="card-title">منتجات تظهر في الموقع (' + products.filter(function (p) { return p.showSite; }).length + ' من ' + products.length + ')</div>' +
      '<div style="max-height:330px;overflow:auto;">' + UI.table({
        columns: [
          { label: 'الصنف', key: 'name', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } },
          { label: 'السعر', key: 'price', fmt: function (v) { return KX.money(v); }, cls: 'num' },
          { label: 'عرض', key: 'showSite', fmt: function (v, r) { return '<input type="checkbox" data-ps="' + r.id + '"' + (v ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--primary);">'; } }
        ],
        rows: products, emptyMsg: 'لا توجد أصناف — أضف أصنافاً من المخازن أولاً'
      }) + '</div></div></div></div>');
    root.appendChild(layout);

    const prev = UI.el('<div class="card"><div class="card-title">👁️ معاينة حية للموقع</div>' +
      '<iframe id="sbFrame" style="width:100%;height:480px;border:1px solid var(--border);border-radius:12px;background:#fff;" title="preview"></iframe></div>');
    root.appendChild(prev);

    function currentCfg() {
      const c = Object.assign({}, cfg);
      layout.querySelectorAll('[data-cfg]').forEach(function (inp) {
        c[inp.getAttribute('data-cfg')] = inp.value;
      });
      return c;
    }
    function refreshPreview() {
      const c = currentCfg();
      const html = Site.build(c, products, services, s);
      document.getElementById('sbFrame').srcdoc = html;
    }
    refreshPreview();

    layout.querySelectorAll('[data-ps]').forEach(function (cb) {
      cb.onchange = async function () {
        const p = products.find(function (x) { return x.id === cb.getAttribute('data-ps'); });
        p.showSite = cb.checked;
        await KX.DB.put('products', p);
        UI.toast(cb.checked ? 'سيظهر الصنف في الموقع' : 'تم إخفاء الصنف من الموقع', 'success');
        refreshPreview();
      };
    });
    document.getElementById('sbSvcAdd').onclick = async function () {
      const v = document.getElementById('sbSvc').value.trim();
      if (!v) return;
      services.push(v);
      await KX.DB.saveSettings({ siteServices: services });
      document.getElementById('sbSvc').value = '';
      UI.toast('تم إضافة الخدمة', 'success');
      KX.App.refresh();
    };
    document.querySelectorAll('[data-sv]').forEach(function (b) {
      b.onclick = async function () {
        services.splice(Number(b.getAttribute('data-sv')), 1);
        await KX.DB.saveSettings({ siteServices: services });
        KX.App.refresh();
      };
    });
    document.getElementById('sbSave').onclick = async function () {
      const c = currentCfg();
      Object.assign(cfg, c);
      await KX.DB.put('siteCfg', cfg);
      UI.toast('تم حفظ إعدادات الموقع', 'success');
    };
    document.getElementById('sbPreview').onclick = refreshPreview;
    document.getElementById('sbExport').onclick = function () {
      const c = currentCfg();
      const html = Site.build(c, products, services, s);
      UI.download('site-' + ((KX.tenant && KX.tenant.code) || 'korvexa') + '.html', html, 'text/html;charset=utf-8');
      UI.toast('تم تنزيل ملف الموقع — ارفعه على GitHub Pages لينشر مباشرة', 'success');
    };
    document.getElementById('sbPub').onclick = async function () {
      cfg.published = true; cfg.publishedAt = KX.now();
      await KX.DB.put('siteCfg', cfg);
      await KX.DB.audit('site_publish', 'تسجيل نشر الموقع الإلكتروني');
      UI.toast('تم تسجيل النشر — الموقع جاهز للعموم', 'success');
    };
  };
})();
