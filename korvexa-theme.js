/* korvexa-daftra-theme.js — تحويل واجهة Korvexa إلى تصميم Daftra ERP المشرق والمنظم */
(function () {
  'use strict';

  function applyDaftraTheme() {
    if (document.getElementById('kv-daftra-theme')) return;

    // 1. تحميل خط Cairo / Tajawal العربي العصري لتحسين وضوح الأرقام والنصوص
    if (!document.getElementById('kv-cairo-font')) {
      var fontLink = document.createElement('link');
      fontLink.id = 'kv-cairo-font';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://googleapis.com';
      document.head.appendChild(fontLink);
    }

    var style = document.createElement('style');
    style.id = 'kv-daftra-theme';
    style.textContent = `
      :root {
        --df-bg: #f4f6f9;
        --df-surface: #ffffff;
        --df-primary: #2563eb;
        --df-primary-hover: #1d4ed8;
        --df-green: #22c55e;
        --df-green-dark: #16a34a;
        --df-text: #1e293b;
        --df-muted: #64748b;
        --df-border: #e2e8f0;
        --df-sidebar-bg: #ffffff;
        --df-topbar-bg: #ffffff;
      }

      /* 1. الخط والخلفية العامة للبرنامج */
      body, html {
        font-family: 'Cairo', -apple-system, BlinkMacSystemFont, sans-serif !important;
        background-color: var(--df-bg) !important;
        color: var(--df-text) !important;
      }

      /* 2. القائمة الجانبية (Sidebar) — تحويلها للون الأبيض النظيف مثل دفترة */
      aside, nav, .sidebar, [class*="sidebar"], [id*="sidebar"] {
        background: var(--df-sidebar-bg) !important;
        color: var(--df-text) !important;
        border-left: 1px solid var(--df-border) !important;
        box-shadow: 2px 0 12px rgba(15, 23, 42, 0.04) !important;
      }

      aside a, aside button, .sidebar a, .sidebar button, [class*="sidebar"] a, [class*="sidebar"] button {
        color: #334155 !important;
        background: transparent !important;
        border-radius: 8px !important;
        margin: 2px 8px !important;
        padding: 9px 14px !important;
        font-weight: 600 !important;
        font-size: 0.9rem !important;
        transition: all 0.15s ease !important;
        border: none !important;
      }

      aside a:hover, aside button:hover, .sidebar a:hover, .sidebar button:hover {
        background: #f1f5f9 !important;
        color: var(--df-primary) !important;
      }

      /* العنصر النشط في القائمة الجانبية */
      aside a.active, aside button.active, .sidebar .active, [aria-current="page"] {
        background: #eff6ff !important;
        color: var(--df-primary) !important;
        font-weight: 700 !important;
        border-right: 3px solid var(--df-primary) !important;
      }

      /* 3. الشريط العلوي (Top Navbar) */
      header, .topbar, .navbar, [class*="topbar"], [class*="header"] {
        background: var(--df-topbar-bg) !important;
        color: var(--df-text) !important;
        border-bottom: 1px solid var(--df-border) !important;
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.03) !important;
      }

      /* 4. البطاقات والصناديق (Cards & Panels) */
      .card, .panel, .box, section, [class*="card"], [class*="stat"] {
        background: var(--df-surface) !important;
        border: 1px solid var(--df-border) !important;
        border-radius: 12px !important;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03) !important;
      }

      /* 5. حقول الإدخال والقوائم المنسدلة (Inputs & Selects) */
      input:not([type="checkbox"]):not([type="radio"]), select, textarea {
        background: #ffffff !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 8px !important;
        padding: 8px 12px !important;
        color: var(--df-text) !important;
        font-family: 'Cairo', sans-serif !important;
        font-size: 0.88rem !important;
        transition: border-color 0.15s, box-shadow 0.15s !important;
      }

      input:focus, select:focus, textarea:focus {
        outline: none !important;
        border-color: var(--df-primary) !important;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12) !important;
      }

      /* 6. الأزرار (Buttons) */
      button, .btn {
        font-family: 'Cairo', sans-serif !important;
        border-radius: 8px !important;
        font-weight: 700 !important;
        transition: all 0.15s ease !important;
      }

      /* زر الإضافة الرئيسي (أخضر مثل دفترة "+ أضف قيد / فاتورة") */
      button[class*="primary"], .btn-primary, button[onclick*="new"], button[onclick*="add"] {
        background: var(--df-green) !important;
        color: #ffffff !important;
        border: none !important;
        box-shadow: 0 2px 6px rgba(34, 197, 94, 0.25) !important;
      }
      button[class*="primary"]:hover, .btn-primary:hover {
        background: var(--df-green-dark) !important;
      }

      /* 7. الجداول (Tables) — رؤوس ناعمة وحدود خفيفة */
      table {
        background: #ffffff !important;
        border-radius: 10px !important;
        overflow: hidden !important;
        border-collapse: collapse !important;
        border: 1px solid var(--df-border) !important;
      }

      thead th {
        background: #f8fafc !important;
        color: #475569 !important;
        font-weight: 700 !important;
        font-size: 0.84rem !important;
        padding: 12px 14px !important;
        border-bottom: 1px solid var(--df-border) !important;
      }

      tbody td {
        padding: 11px 14px !important;
        border-bottom: 1px solid #f1f5f9 !important;
        color: #1e293b !important;
        font-size: 0.88rem !important;
      }

      tbody tr:hover {
        background: #f8fafc !important;
      }

      /* 8. شريط التمرير (Scrollbar) أنيق وخفيف */
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: #f1f5f9; }
      ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
      ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
    `;

    document.head.appendChild(style);
    console.log('[Theme] ✅ Daftra Clean ERP Theme Applied to Korvexa');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyDaftraTheme);
  } else {
    applyDaftraTheme();
  }
})();
