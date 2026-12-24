/* korvexa-social-videos.js — روابط منصات التواصل الاجتماعي والفيديوهات الترويجية الرسمية لـ Korvexa */
window.KORVEXA_MEDIA_CONFIG = {
  // ضع روابط صفحاتك وقنواتك الرسمية هنا (أو اتركها لتُخفى/تُوجَّه لصفحة التجربة)
  social: {
    youtube: 'https://youtube.com',
    facebook: 'https://facebook.com',
    linkedin: 'https://linkedin.com',
    tiktok: 'https://tiktok.com',
    instagram: 'https://instagram.com',
    whatsapp: 'https://wa.me' // استبدل الرقم برقم واتساب المبيعات الخاص بك
  },
  // ضع كود فيديو يوتيوب (YouTube Video ID) أو رابط MP4 مباشر لكل فيديو، أو اتركه فارغاً لتشغيل العرض التفاعلي الحي للبرنامج
  videos: [
    {
      id: 'vid1',
      title: '1. جولة تعريفية شاملة في Korvexa Cloud ERP',
      duration: '03:45 دقيقة',
      desc: 'نظرة كاملة على الواجهة السحابية ولوحات المؤشرات وشجرة الحسابات الحية.',
      youtubeEmbedId: '', // مثال: 'dQw4w9WgXcQ' عند رفع الفيديو على يوتيوب
      demoRoute: 'dashboard'
    },
    {
      id: 'vid2',
      title: '2. المبيعات ونقاط البيع POS والمخزون (IAS 2)',
      duration: '04:20 دقيقة',
      desc: 'إصدار الفواتير، الوحدات المتعددة (قطعة/كرتونة/طن)، والمتوسط المرجح WAC.',
      youtubeEmbedId: '',
      demoRoute: 'new_invoice'
    },
    {
      id: 'vid3',
      title: '3. قطاعات التصنيع والمقاولات وإدارة الأسطول',
      duration: '05:10 دقيقة',
      desc: 'قوائم الإنتاج BOM، مستخلصات المقاولات، ومصروفات السيارات ومراكز التكلفة.',
      youtubeEmbedId: '',
      demoRoute: 'boms'
    },
    {
      id: 'vid4',
      title: '4. الذكاء الاصطناعي و132 تقرير تفاعلي',
      duration: '02:55 دقيقة',
      desc: 'تحليل التدفقات النقدية، الميزانيات التقديرية، وعمولات المناديب بضغطة زر.',
      youtubeEmbedId: '',
      demoRoute: 'reports'
    }
  ]
};
