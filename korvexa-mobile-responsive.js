/* korvexa-mobile-responsive.js — تحكم نظيف في القائمة الجانبية للموبايل والكمبيوتر */
(function () {
  'use strict';

  function initMobileAndMenus() {
    var backdrop = document.getElementById('kvMobBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'kvMobBackdrop';
      backdrop.style.cssText = 'display:none;position:fixed;inset:0;top:54px;background:rgba(15,23,42,0.5);z-index:99990;';
      document.body.appendChild(backdrop);
    }

    var sidebar = document.getElementById('mainSidebar') || document.querySelector('aside.sidebar');
    var toggleBtn = document.getElementById('btnToggleSb');

    function closeMobileSidebar() {
      if (sidebar) sidebar.classList.remove('kv-mob-open');
      backdrop.style.display = 'none';
    }

    backdrop.onclick = closeMobileSidebar;

    if (toggleBtn) {
      toggleBtn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!sidebar) return;
        if (window.innerWidth <= 900) {
          var isOpen = !sidebar.classList.contains('kv-mob-open');
          sidebar.classList.toggle('kv-mob-open', isOpen);
          backdrop.style.display = isOpen ? 'block' : 'none';
        } else {
          document.body.classList.toggle('sb-collapsed');
        }
      };
    }

    document.addEventListener('click', function (e) {
      if (window.innerWidth <= 900 && sidebar && sidebar.contains(e.target)) {
        if (e.target.closest('.sb-sub-btn') || (e.target.closest('.sb-btn') && !e.target.closest('.sb-btn').nextElementSibling?.classList.contains('sb-sub'))) {
          setTimeout(closeMobileSidebar, 150);
        }
      }
      // إغلاق أي قائمة منسدلة مفتوحة عند النقر خارجها
      if (!e.target.closest('.kv-user-menu-wrap') && !e.target.closest('#kvUserDropMenu')) {
        var userDrop = document.getElementById('kvUserDropMenu');
        if (userDrop) userDrop.style.display = 'none';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileAndMenus);
  } else {
    initMobileAndMenus();
  }
})();
