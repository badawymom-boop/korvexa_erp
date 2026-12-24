/* korvexa-topbar-clean.js v1.0 — ضبط وتنسيق الشريط العلوي (Topbar) ليطابق تصميم دفترة الزمردي النظيف */
(function () {
  'use strict';

  function optimizeTopNavbar() {
    var topbar = document.querySelector('.topbar') || document.querySelector('header');
    if (!topbar) return;

    // 1. ضبط ارتفاع وتنسيق الشريط العلوي ليكون انسيابياً ونظيفاً بدون تكدس
    topbar.style.cssText =
      'background:linear-gradient(90deg,#059669,#10b981);' +
      'height:52px;' +
      'padding:0 16px;' +
      'display:flex;' +
      'align-items:center;' +
      'justify-content:space-between;' +
      'gap:10px;' +
      'box-shadow:0 2px 8px rgba(15,23,42,0.08);' +
      'position:sticky;top:0;z-index:999;';

    // 2. تصغير شارة المزامنة السحابية لتكون أيقونة أنيقة مدمجة في الشريط دون أخذ مساحة كبيرة
    var syncBadge = document.getElementById('kvCloudSyncBadge');
    if (syncBadge) {
      var isOnline = (syncBadge.textContent || '').indexOf('متزامن') !== -1;
      syncBadge.style.cssText =
        'display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;' +
        'font-size:.73rem;font-weight:800;cursor:pointer;white-space:nowrap;' +
        'background:rgba(255,255,255,0.18);color:#fff;border:1px solid rgba(255,255,255,0.35);';
      syncBadge.innerHTML = isOnline ? '☁️ سحابي متصل' : '☁️ مزامنة';
    }

    // 3. تنسيق أزرار الشريط العلوي لتكون متناسقة وشفافة بأسلوب دفترة
    topbar.querySelectorAll('button, .btn').forEach(function (btn) {
      if (btn.id === 'kvQuickPlusBtn') return;
      btn.style.background = 'rgba(255,255,255,0.15)';
      btn.style.color = '#fff';
      btn.style.border = '1px solid rgba(255,255,255,0.28)';
      btn.style.borderRadius = '8px';
      btn.style.padding = '5px 12px';
      btn.style.fontSize = '.8rem';
      btn.style.fontWeight = '700';
      btn.style.whiteSpace = 'nowrap';
    });

    // 4. إضافة زر (+) الإضافة السريعة مثل دفترة تماماً إذا لم يكن موجوداً
    var actionsBox = topbar.querySelector('.topbar-actions') || topbar.lastElementChild;
    if (actionsBox && !document.getElementById('kvQuickPlusBtn')) {
      var qWrap = document.createElement('div');
      qWrap.style.cssText = 'position:relative;display:inline-block;';
      qWrap.innerHTML =
        '<button type="button" id="kvQuickPlusBtn" style="width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,0.22);border:1px solid rgba(255,255,255,0.4);color:#fff;font-size:1.15rem;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;" title="إضافة سريعة">+</button>' +
        '<div id="kvQuickPlusMenu" style="display:none;position:absolute;left:0;top:115%;min-width:190px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,0.2);z-index:9999;overflow:hidden;">' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'new_invoice\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">🧾 فاتورة مبيعات جديدة</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'pos\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">🛒 نقطة البيع POS</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'receipts\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">💰 سند قبض جديد</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'expenses\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;border-bottom:1px solid #f1f5f9;">💸 سند صرف / مصروف</div>' +
          '<div class="kv-qp-item" onclick="Korvexa.navigate(\'new_journal\')" style="padding:9px 14px;font-size:.82rem;font-weight:700;color:#0f172a;cursor:pointer;">📒 قيد يومية يدوي</div>' +
        '</div>';

      actionsBox.appendChild(qWrap);

      var qpBtn = document.getElementById('kvQuickPlusBtn');
      var qpMenu = document.getElementById('kvQuickPlusMenu');
      qpBtn.onclick = function (e) {
        e.stopPropagation();
        qpMenu.style.display = (qpMenu.style.display === 'none') ? 'block' : 'none';
      };
      document.addEventListener('click', function () {
        if (qpMenu) qpMenu.style.display = 'none';
      });
      qWrap.querySelectorAll('.kv-qp-item').forEach(function (it) {
        it.onmouseover = function () { it.style.background = '#f8fafc'; };
        it.onmouseout = function () { it.style.background = '#fff'; };
      });
    }
  }

  setTimeout(optimizeTopNavbar, 650);
  setInterval(optimizeTopNavbar, 3000);
})();
