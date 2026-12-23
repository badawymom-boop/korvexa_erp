window.dataLayer = window.dataLayer || [];

const KorvexaAnalytics = {
  // 1. تتبع التنقل بين الأقسام (المبيعات، المخزون، التصنيع...)
  trackModuleView: function(moduleName, subPage = '') {
    window.dataLayer.push({
      event: 'module_view',
      module_name: moduleName,
      sub_page: subPage,
      timestamp: new Date().toISOString()
    });
    console.log('📊 Module Tracked:', moduleName);
  },

  // 2. تتبع فتح التقارير (كما في شاشة تقارير المبيعات)
  trackReportView: function(reportTitle, viewType) {
    window.dataLayer.push({
      event: 'report_opened',
      report_name: reportTitle,
      view_mode: viewType // 'التفاصيل' أو 'الملخص'
    });
    console.log('📊 Report Tracked:', reportTitle, '-', viewType);
  },

  // 3. تتبع العمليات داخل الوحدات (حفظ فاتورة، إضافة عميل، إلخ)
  trackAction: function(moduleName, actionType, status = 'success') {
    window.dataLayer.push({
      event: 'erp_action',
      module: moduleName,
      action: actionType,
      status: status
    });
    console.log('📊 Action Tracked:', moduleName, '-', actionType);
  },

  // 4. المراقب الذكي للعمل تلقائياً بدون تعديل باقي الملفات
  initAutoTracking: function() {
    document.addEventListener('click', function(e) {
      const btn = e.target.closest('button, a, .nav-item, [onclick]');
      if (!btn) return;

      const text = (btn.innerText || '').trim();

      // مراقبة أزرار التقارير
      if (text === 'التفاصيل' || text === 'الملخص' || text === 'عرض') {
        const row = btn.closest('tr, .report-item, .card, div');
        const reportTitle = row ? row.innerText.split('\n')[0].trim() : 'تقرير غير محدد';
        KorvexaAnalytics.trackReportView(reportTitle, text);
      }
      // مراقبة أزرار الحفظ والإضافة
      else if (text.includes('حفظ') || text.includes('إضافة') || text.includes('تأكيد')) {
        KorvexaAnalytics.trackAction('general', text);
      }
      // مراقبة القائمة الجانبية
      else if (btn.closest('aside, .sidebar, nav') && text.length > 1 && text.length < 35) {
        KorvexaAnalytics.trackModuleView(text);
      }
    });
  }
};

// تشغيل المراقب تلقائياً عند فتح الصفحة
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => KorvexaAnalytics.initAutoTracking());
} else {
  KorvexaAnalytics.initAutoTracking();
}
