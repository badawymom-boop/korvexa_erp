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
  },

  // 2. تتبع فتح التقارير (كما في شاشة تقارير المبيعات)
  trackReportView: function(reportTitle, viewType) {
    window.dataLayer.push({
      event: 'report_opened',
      report_name: reportTitle,
      view_mode: viewType // 'التفاصيل' أو 'الملخص'
    });
  },

  // 3. تتبع العمليات داخل الوحدات (حفظ فاتورة، إضافة عميل، إلخ)
  trackAction: function(moduleName, actionType, status = 'success') {
    window.dataLayer.push({
      event: 'erp_action',
      module: moduleName,
      action: actionType,
      status: status
    });
  }
};
