  window.forceApplyKorvexaTheme = function (key) {
    var tKey = THEMES[key] ? key : (localStorage.getItem('kv_active_theme') || 'navy');
    localStorage.setItem('kv_active_theme', tKey);
    var cfg = THEMES[tKey];

    var st = document.getElementById('kvMasterThemeOverrideCss');
    if (!st) {
      st = document.createElement('style');
      st.id = 'kvMasterThemeOverrideCss';
      document.head.appendChild(st);
    }

    var topText = cfg.light ? '#0f172a' : '#ffffff';
    var topBtnBg = cfg.light ? '#e2e8f0' : 'rgba(255,255,255,0.18)';

    st.textContent =
      ':root { --primary: ' + cfg.primary + ' !important; --primary-dark: ' + cfg.primary + ' !important; }' +
      'html body .topbar, html body header { background: ' + cfg.grad + ' !important; color: ' + topText + ' !important; border-bottom: 1px solid rgba(0,0,0,0.1) !important; }' +
      'html body .topbar *, html body header * { color: ' + topText + ' !important; }' +
      'html body .topbar button, html body .topbar .btn { background: ' + topBtnBg + ' !important; border-color: rgba(255,255,255,0.3) !important; }' +
      '#kvQuickPlusMenu, #kvQuickPlusMenu * { color: #0F172A !important; background-color: #FFFFFF !important; }' +
      '#kvOdooAppGridModal, #kvOdooAppGridModal * { color: #FFFFFF !important; }' +
      '#kvOdooAppGridModal .kv-app-tile { background: #1E293B !important; border: 1px solid rgba(56,189,248,0.35) !important; }' +
      /* 1. ضمان ظهور القائمة الجانبية ونصوصها بوضوح 100% فوق أي ثيم */
      'html body aside.sidebar, html body .sidebar, html body #sidebar { background-color: ' + cfg.side + ' !important; color: #FFFFFF !important; }' +
      'html body .sidebar .sb-btn, html body .sidebar .sb-sub-btn, html body .sidebar .sb-txt, html body .sidebar .sb-ico, html body .sidebar .sb-arrow, html body .sidebar .sb-footer * { color: #FFFFFF !important; opacity: 1 !important; visibility: visible !important; }' +
      'html body .sidebar .sb-sub { background-color: rgba(0,0,0,0.28) !important; }' +
      /* 2. إصلاح تباين الأرقام والنصوص الباهتة في مركز الدعم الفني */
      '#mainContent [style*="color:#fde68a"], #mainContent [style*="color: #fde68a"], #mainContent [style*="color:#fef08a"] { color: #B45309 !important; font-weight: 900 !important; }' +
      'html body .btn-primary { background: ' + cfg.primary + ' !important; color: #fff !important; }' +
      'html body .page-header { border-right: 5px solid ' + cfg.primary + ' !important; }';
  };
