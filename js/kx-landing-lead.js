/* Korvexa Landing Page Lead & Subscription Request Modal + Make.com Webhook Connector */
(function () {
  'use strict';

  const PIPELINE_KEY = 'kx_platform_sub_pipeline_v11';
  const WEBHOOK_CFG_KEY = 'kx_platform_webhook_cfg_v11';
  const DEFAULT_MAKE_HOOK = 'https://make.com';

  function getWebhookUrl() {
    try {
      const cfg = JSON.parse(localStorage.getItem(WEBHOOK_CFG_KEY) || 'null');
      if (cfg && cfg.enabled && cfg.url && cfg.url.startsWith('http')) return cfg.url;
    } catch (e) {}
    return DEFAULT_MAKE_HOOK;
  }

  async function submitLead(payload) {
    const item = Object.assign({
      id: 'lead_' + Date.now(),
      stage: 'جديد',
      source: 'الموقع الرئيسي (index.html)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, payload);

    try {
      const list = JSON.parse(localStorage.getItem(PIPELINE_KEY) || '[]');
      list.unshift(item);
      localStorage.setItem(PIPELINE_KEY, JSON.stringify(list));
    } catch (e) {}

    const hookUrl = getWebhookUrl();
    if (hookUrl) {
      await fetch(hookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'landing_page.subscription_request',
          timestamp: item.createdAt,
          data: item
        })
      }).catch(function () {});
    }
    return item;
  }

  function openLeadModal(defaultPlan) {
    const old = document.getElementById('kxLeadModalOverlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'kxLeadModalOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.65);backdrop-filter:blur(4px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:Cairo,Tajawal,sans-serif;direction:rtl;';

    overlay.innerHTML =
      '<div style="background:#ffffff;color:#0f172a;width:480px;max-width:100%;border-radius:18px;box-shadow:0 25px 60px rgba(0,0,0,.3);padding:24px;position:relative;">' +
        '<button type="button" id="kxLdClose" style="position:absolute;top:14px;left:14px;border:none;background:#f1f5f9;width:32px;height:32px;border-radius:8px;cursor:pointer;font-weight:900;">✕</button>' +
        '<h3 style="margin:0 0 6px 0;font-size:1.2rem;font-weight:900;color:#1e3a8a;">🚀 طلب تفعيل باقة / عرض سعر مخصص</h3>' +
        '<p style="margin:0 0 16px 0;font-size:.85rem;color:#475569;">سجّل بيانات منشأتك وسيقوم فريق المبيعات بالتواصل معك فوراً وتفعيل اشتراكك.</p>' +
        '<form id="kxLdForm" style="display:flex;flex-direction:column;gap:11px;">' +
          '<div><label style="display:block;font-weight:800;font-size:.83rem;margin-bottom:4px;">اسم المنشأة / الشركة *</label>' +
          '<input id="ldCompany" required placeholder="مثال: شركة النور للتجارة" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-family:inherit;"></div>' +
          '<div><label style="display:block;font-weight:800;font-size:.83rem;margin-bottom:4px;">الاسم الكامل للمسؤول *</label>' +
          '<input id="ldName" required placeholder="مثال: أ. محمد أحمد" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-family:inherit;"></div>' +
          '<div><label style="display:block;font-weight:800;font-size:.83rem;margin-bottom:4px;">رقم الهاتف / واتساب *</label>' +
          '<input id="ldPhone" required type="tel" placeholder="+201001234567" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-family:inherit;"></div>' +
          '<div><label style="display:block;font-weight:800;font-size:.83rem;margin-bottom:4px;">الباقة أو الخدمة المطلوبة</label>' +
          '<select id="ldPlan" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-family:inherit;">' +
            '<option value="Basic — الباقة الأساسية"' + (/basic|أساس/i.test(defaultPlan) ? ' selected' : '') + '>الباقة الأساسية (Basic)</option>' +
            '<option value="Pro — الباقة الاحترافية"' + (/pro|احتراف/i.test(defaultPlan) ? ' selected' : '') + '>الباقة الاحترافية (Pro)</option>' +
            '<option value="Enterprise — باقة المؤسسات"' + (/enter|مؤسس/i.test(defaultPlan) ? ' selected' : '') + '>باقة المؤسسات (Enterprise)</option>' +
            '<option value="Custom ERP / Dedicated Cloud"' + (/custom|api|cloud|خدم/i.test(defaultPlan) ? ' selected' : '') + '>تخصيص ERP / ربط برمجي / استضافة خاصة</option>' +
          '</select></div>' +
          '<div><label style="display:block;font-weight:800;font-size:.83rem;margin-bottom:4px;">قطاع العمل</label>' +
          '<input id="ldSector" value="تجارة وتوزيع" placeholder="تجارة / مقاولات / مدارس / عيادات / مصانع" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-family:inherit;"></div>' +
          '<button type="submit" id="ldSubmitBtn" style="margin-top:6px;padding:12px;border:none;border-radius:12px;background:linear-gradient(135deg,#2563eb,#10b981);color:#fff;font-family:inherit;font-weight:900;font-size:.95rem;cursor:pointer;">✅ إرسال الطلب الآن</button>' +
        '</form>' +
      '</div>';

    document.body.appendChild(overlay);
    document.getElementById('kxLdClose').onclick = function () { overlay.remove(); };
    overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };

    document.getElementById('kxLdForm').onsubmit = async function (e) {
      e.preventDefault();
      const btn = document.getElementById('ldSubmitBtn');
      btn.disabled = true;
      btn.textContent = '⏳ جارٍ إرسال طلبك…';

      await submitLead({
        company: document.getElementById('ldCompany').value.trim(),
        contactName: document.getElementById('ldName').value.trim(),
        phone: document.getElementById('ldPhone').value.trim(),
        plan: document.getElementById('ldPlan').value,
        sector: document.getElementById('ldSector').value.trim() || 'عام'
      });

      overlay.innerHTML =
        '<div style="background:#ffffff;color:#0f172a;width:420px;max-width:100%;border-radius:18px;padding:28px;text-align:center;font-family:Cairo,sans-serif;">' +
          '<div style="font-size:3rem;margin-bottom:10px;">🎉</div>' +
          '<h3 style="margin:0 0 8px 0;font-weight:900;color:#059669;">تم استلام طلبك بنجاح!</h3>' +
          '<p style="font-size:.9rem;color:#475569;margin-bottom:18px;">وصل إشعار فوري لفريق المبيعات وسنتواصل معك خلال دقائق لتفعيل باقتك.</p>' +
          '<button type="button" onclick="document.getElementById(\'kxLeadModalOverlay\').remove()" style="padding:10px 24px;border:none;border-radius:10px;background:#2563eb;color:#fff;font-family:inherit;font-weight:800;cursor:pointer;">إغلاق</button>' +
        '</div>';
    };
  }

  window.KX_OpenLeadModal = openLeadModal;

  /* Auto-attach floating quick subscription request button & bind pricing buttons */
  document.addEventListener('DOMContentLoaded', function () {
    const floatBtn = document.createElement('button');
    floatBtn.type = 'button';
    floatBtn.innerHTML = '💬 اطلب اشتراك أو عرض سعر';
    floatBtn.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:9990;padding:11px 18px;border:none;border-radius:999px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-family:Cairo,sans-serif;font-weight:900;font-size:.86rem;box-shadow:0 10px 25px rgba(16,185,129,.35);cursor:pointer;';
    floatBtn.onclick = function () { openLeadModal('Pro'); };
    document.body.appendChild(floatBtn);
  });
})();
