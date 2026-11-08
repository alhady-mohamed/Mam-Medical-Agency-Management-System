export type SupportedLandingLanguage = 'en' | 'ar' | 'so';

export interface LandingTranslation {
  // Navigation & Wordmark
  centerOfExcellence: string;
  navFeatures: string;
  navAcademics: string;
  navGovernance: string;
  navAccreditation: string;
  navIdLookup: string;
  navPortalLogin: string;
  navSignInPortal: string;
  navStudentRegistry: string;
  navFeaturesInfrastructure: string;
  navAcademicCatalog: string;
  navGovernanceAdmin: string;
  navAccreditationStandards: string;
  navAppearance: string;
  navLanguage: string;
  backToHome: string;

  // Hero Section
  heroKicker: string;
  heroMultiCampus: string;
  heroTitle1: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  heroBtnSignIn: string;
  heroRegistryLabel: string;
  heroRegistryDossier: string;
  heroBtnVerify: string;
  heroBtnDegrees: string;

  // Live Metrics
  metricActiveStudents: string;
  metricVerifiedEnrolled: string;
  metricFaculties: string;
  metricDegreeDepts: string;
  metricExams: string;
  metricProctoredBoards: string;
  metricSecurity: string;
  metricCloudUptime: string;

  // Floating Mockup Badges
  mockupGpaMatrix: string;
  mockupSemesterClearance: string;
  mockupExamSecurity: string;
  mockupTamperProof: string;
  mockupLiveRunning: string;

  // Enterprise Features
  featuresTitle: string;
  featuresSubtitle: string;
  feat1Title: string;
  feat1Desc: string;
  feat2Title: string;
  feat2Desc: string;
  feat3Title: string;
  feat3Desc: string;
  feat4Title: string;
  feat4Desc: string;
  feat5Title: string;
  feat5Desc: string;
  feat6Title: string;
  feat6Desc: string;

  // Academics Preview
  acadBadge: string;
  acadCertified: string;
  acadTitle: string;
  acadTitleHighlight: string;
  acadSubtitle: string;
  acadFacultiesCount: string;
  acadDegreesCount: string;
  acadDegreeCatalog: string;
  acadAccreditedUnit: string;
  acadDeanLabel: string;
  acadDeanFallback: string;
  acadDegreePrograms: string;
  acadOfferingsCount: string;
  acadYearsSuffix: string;
  acadAdmissionsOpen: string;
  acadViewCatalog: string;
  acadNationalCurriculumTitle: string;
  acadNationalCurriculumDesc: string;
  acadAccessCatalogBtn: string;

  // Governance Section
  govBadge: string;
  govCharterCompliant: string;
  govTitle: string;
  govTitleHighlight: string;
  govSubtitle: string;
  govPillar1Title: string;
  govPillar1Badge: string;
  govPillar1Desc: string;
  govPillar2Title: string;
  govPillar2Badge: string;
  govPillar2Desc: string;
  govPillar3Title: string;
  govPillar3Badge: string;
  govPillar3Desc: string;
  govPillar4Title: string;
  govPillar4Badge: string;
  govPillar4Desc: string;
  govActiveProtocol: string;
  govLedgerBadge: string;
  govLedgerTitle: string;
  govLedgerDesc: string;
  govStatAudit: string;
  govStatAuditSub: string;
  govStatCrypto: string;
  govStatCryptoSub: string;
  govStatApproval: string;
  govStatApprovalSub: string;
  govBtnLogin: string;
  govBtnPublicVerify: string;

  // Testimonials & Accreditation
  testTitle: string;
  testSubtitle: string;
  testBullet1: string;
  testBullet2: string;
  testBullet3: string;
  testBullet4: string;
  testReview1Quote: string;
  testReview1Author: string;
  testReview1Role: string;
  testReview2Quote: string;
  testReview2Author: string;
  testReview2Role: string;

  // Call to Action
  ctaBadge: string;
  ctaTitle: string;
  ctaSubtitle: string;
  ctaCard1Tag: string;
  ctaCard1Title: string;
  ctaCard1Desc: string;
  ctaCard1Btn: string;
  ctaCard2Tag: string;
  ctaCard2Title: string;
  ctaCard2Desc: string;
  ctaCard2Btn: string;

  // Footer
  footerDesc: string;
  footerRights: string;
  footerProduct: string;
  footerFeatures: string;
  footerSecurity: string;
  footerPricing: string;
  footerUpdates: string;
  footerCompany: string;
  footerAbout: string;
  footerCareers: string;
  footerContact: string;
  footerLegal: string;

  // Dossier Modal
  dossierTitle: string;
  dossierPrompt: string;
  dossierPlaceholder: string;
  dossierBtnRetrieve: string;
  dossierNotFound: string;
  dossierGpaIndex: string;
  dossierActiveLevel: string;
  dossierFinancialStatus: string;
  dossierCleared: string;
  dossierAdmittedYear: string;
  dossierAssessmentHistory: string;
  dossierConductLedger: string;
  dossierNoAssessments: string;
  dossierNoConduct: string;
  dossierGoodStanding: string;
  dossierExport: string;

  // Public Academics Specific
  publicAcadBadge: string;
  publicAcadTitle: string;
  publicAcadSubtitle: string;
  publicAcadStatFaculties: string;
  publicAcadStatPrograms: string;
  publicAcadStatUnits: string;
  publicAcadStatMatrices: string;
  publicAcadSearchPlaceholder: string;
  publicAcadAllFaculties: string;
  publicAcadProgramsOffered: string;
  publicAcadDurationLabel: string;
  publicAcadDurationYears: string;
  publicAcadTrackLabel: string;
  publicAcadCurriculumDetails: string;
  publicAcadViewProgramDetails: string;
  publicAcadNoProgramsFound: string;
  publicAcadModalTitle: string;
  publicAcadModalOverview: string;
  publicAcadModalFaculty: string;
  publicAcadModalDuration: string;
  publicAcadModalDegree: string;
  publicAcadModalDegreeFallback: string;
  publicAcadModalCurriculum: string;
  publicAcadModalYear: string;
  publicAcadModalSemester: string;
  publicAcadModalCode: string;
  publicAcadModalCourseTitle: string;
  publicAcadModalCredits: string;
  publicAcadModalType: string;
  publicAcadModalPrereq: string;
  publicAcadModalCore: string;
  publicAcadModalElective: string;
  publicAcadModalDirectEntry: string;
  publicAcadModalNoticeTitle: string;
  publicAcadModalNoticeDesc: string;
  publicAcadModalClose: string;
}

export const LANDING_TRANSLATIONS: Record<SupportedLandingLanguage, LandingTranslation> = {
  ar: {
    // Navigation & Wordmark
    centerOfExcellence: 'مركز التميز الأكاديمي',
    navFeatures: 'المميزات',
    navAcademics: 'الشؤون الأكاديمية',
    navGovernance: 'الحوكمة والإدارة',
    navAccreditation: 'الاعتماد المؤسسي',
    navIdLookup: 'فحص السجل',
    navPortalLogin: 'دخول البوابة',
    navSignInPortal: 'تسجيل الدخول إلى البوابة الأكاديمية',
    navStudentRegistry: 'سجل الاعتمادات والوثائق الطلابية',
    navFeaturesInfrastructure: 'البنية التحتية والأنظمة',
    navAcademicCatalog: 'دليل البرامج والدرجات العلمية',
    navGovernanceAdmin: 'مجلس الحوكمة والإدارة',
    navAccreditationStandards: 'معايير الجودة والاعتماد',
    navAppearance: 'المظهر',
    navLanguage: 'اللغة',
    backToHome: 'العودة للرئيسية',

    // Hero Section
    heroKicker: 'نظام الجيل القادم لإدارة التعليم العالي • إصدار 2026',
    heroMultiCampus: 'جاهز للحرم متعدد الفروع',
    heroTitle1: 'النظام التشغيلي الذكي الموحد لإدارة ',
    heroTitleHighlight: 'التعليم العالي الحديث.',
    heroSubtitle: 'إدارة متكاملة ومحكمة لسجلات الطلاب، وأعباء أعضاء هيئة التدريس، ومصفوفات الفصول الدراسية، والسجلات السلوكية والمالية بدقة وانضباط مؤسسي قائم على الصلاحيات.',
    heroBtnSignIn: 'تسجيل الدخول لبوابة الجامعة',
    heroRegistryLabel: 'السجل الجامعي:',
    heroRegistryDossier: 'الملف / الرقم الجامعي',
    heroBtnVerify: 'التحقق من القيد',
    heroBtnDegrees: 'البرامج والدرجات العلمية',

    // Live Metrics
    metricActiveStudents: 'الطلاب المقيدون',
    metricVerifiedEnrolled: 'قيد نشط ومعتمد',
    metricFaculties: 'الكليات الأكاديمية',
    metricDegreeDepts: 'أقسام وتخصصات علمية',
    metricExams: 'جداول الاختبارات',
    metricProctoredBoards: 'لجان امتحانات مراقبة',
    metricSecurity: 'سجل الأمان والبيانات',
    metricCloudUptime: 'جاهزية سحابية موثقة',

    // Floating Mockup Badges
    mockupGpaMatrix: 'مصفوفة المعدل التراكمي الآلية',
    mockupSemesterClearance: 'اعتماد أكاديمي 99.4%',
    mockupExamSecurity: 'أمان الاختبارات المراقبة',
    mockupTamperProof: 'سجل رسمي محمي من التلاعب',
    mockupLiveRunning: 'النظام يعمل مباشرة',

    // Enterprise Features
    featuresTitle: 'بنية تحتية متطورة بمستوى المؤسسات الكبرى.',
    featuresSubtitle: 'كل ما تحتاجه لإدارة مؤسسة تعليمية حديثة، مصمم للسرعة الفائقة والجاهزية للتوسع اللامحدود.',
    feat1Title: 'دورة حياة الطالب المتكاملة',
    feat1Desc: 'متابعة شاملة من التسجيل والقبول حتى التخرج؛ رصد المعدلات، والدرجات، والأنشطة الأكاديمية لحظياً.',
    feat2Title: 'إدارة أعضاء هيئة التدريس',
    feat2Desc: 'أتمتة الجداول الدراسية، والرواتب، والتقييمات، وتوزيع الأعباء التدريسية بسلاسة تامة.',
    feat3Title: 'محرك المناهج والخطط الدراسية',
    feat3Desc: 'بناء هياكل المقررات وإدارة المتطلبات السابقة والساعات المعتمدة بأدوات مرئية ذكية.',
    feat4Title: 'حوكمة وصلاحيات دقيقة',
    feat4Desc: 'تحكم محكم بصلاحيات الإداريين، والعمداء، والأساتذة، والطلاب، والمشرفين الماليين.',
    feat5Title: 'تحليلات ومؤشرات أداء متقدمة',
    feat5Desc: 'اتخاذ قرارات استراتيجية مبنية على البيانات اللحظية من خلال لوحات معلومات فورية ورسوم بيانية تفاعلية.',
    feat6Title: 'سحابي وآمن بالكامل',
    feat6Desc: 'إدارة شؤون الحرم الجامعي من أي مكان وفي أي وقت بأعلى معايير التشفير والأمان دون أي توقف.',

    // Academics Preview
    acadBadge: 'برامج أكاديمية معتمدة',
    acadCertified: 'معتمد رسمياً',
    acadTitle: 'التخصصات الأكاديمية و',
    acadTitleHighlight: 'المسارات العلمية',
    acadSubtitle: 'استكشف المناهج المعتمدة، وقيادات الكليات، وخطط البكالوريوس والدراسات الممتدة عبر جميع الكليات والأقسام.',
    acadFacultiesCount: 'كليات أكاديمية',
    acadDegreesCount: 'درجات وتخصصات',
    acadDegreeCatalog: 'دليل البرامج والدرجات',
    acadAccreditedUnit: 'وحدة معتمدة',
    acadDeanLabel: 'العميد:',
    acadDeanFallback: 'عميد الكلية',
    acadDegreePrograms: 'البرامج المتاحة',
    acadOfferingsCount: 'تخصصات معتمدة',
    acadYearsSuffix: 'سنوات',
    acadAdmissionsOpen: 'القبول متاح',
    acadViewCatalog: 'استعراض الدليل',
    acadNationalCurriculumTitle: 'المنهج الوطني المعتمد وهيكل المتطلبات الأكاديمية',
    acadNationalCurriculumDesc: 'يتضمن كل برنامج توزيعاً دقيقاً للساعات المعتمدة، واختبارات مراقبة، وسجلات درجات رسمية موثقة.',
    acadAccessCatalogBtn: 'فتح الدليل الأكاديمي الكامل',

    // Governance Section
    govBadge: 'الحوكمة والإدارة المؤسسية',
    govCharterCompliant: 'متوافق مع اللوائح والأنظمة',
    govTitle: 'المجلس الأكاديمي، واللجان، و',
    govTitleHighlight: 'الرقابة المؤسسية',
    govSubtitle: 'هيئات حوكمة شفافة، ولجان أكاديمية متخصصة، وبروتوكولات إدارية متعددة المستويات لضمان الرصانة العلمية وأخلاقيات التعليم.',
    govPillar1Title: 'المجلس الأكاديمي',
    govPillar1Badge: 'مجلس المناهج',
    govPillar1Desc: 'مراجعة متطلبات التخرج، ومطابقة الخطط الدراسية، ومعايير الامتحانات، والتعيينات الأكاديمية.',
    govPillar2Title: 'مجلس الأمناء',
    govPillar2Badge: 'المجلس التنفيذي',
    govPillar2Desc: 'ضمان الاستقرار المالي للمؤسسة، والخطط الاستراتيجية للتوسع، وإقرار السياسات واللوائح العامة.',
    govPillar3Title: 'عمادة القبول والتسجيل',
    govPillar3Badge: 'السجلات والوثائق',
    govPillar3Desc: 'إصدار كشوف الدرجات الرسمية، وإدارة السجلات الطلابية، وإجراءات التخرج واحتساب المعدلات.',
    govPillar4Title: 'الجودة والامتثال',
    govPillar4Badge: 'ضمان الجودة',
    govPillar4Desc: 'التأكد من مطابقة معايير وزارة التعليم العالي، والاعتماد الأكاديمي، والتدقيق المؤسسي الدوري.',
    govActiveProtocol: 'بروتوكول حوكمة نشط ومفعّل',
    govLedgerBadge: 'سجل أكاديمي مشفر وموثق',
    govLedgerTitle: 'النزاهة الأكاديمية وحوكمة الصلاحيات المؤسسية',
    govLedgerDesc: 'تخضع جميع تعديلات الدرجات وتوثيق السجلات لاعتماد إداري متعدد ومحمي بسجل تدقيق رقمي غير قابل للتعديل.',
    govStatAudit: '100%',
    govStatAuditSub: 'إمكانية التتبع والتدقيق',
    govStatCrypto: '256-bit',
    govStatCryptoSub: 'تشفير وحماية رقمية',
    govStatApproval: 'متعدد الأدوار',
    govStatApprovalSub: 'اعتماد المجلس والعميد',
    govBtnLogin: 'دخول المجلس وهيئة التدريس',
    govBtnPublicVerify: 'التحقق العام من وثائق التخرج',

    // Testimonials & Accreditation
    testTitle: 'موثوق به لدى كبرى المؤسسات الأكاديمية.',
    testSubtitle: 'انضم إلى مئات الجامعات والكليات الرائدة التي طورت كفاءتها التشغيلية والأكاديمية مع إيدوبحسان.',
    testBullet1: 'خفض الأعباء الإدارية والورقية بنسبة 98%',
    testBullet2: 'بنية تحتية تضمن عدم فقدان البيانات نهائياً',
    testBullet3: 'نقل وترقية البيانات من الأنظمة القديمة بكل سلاسة',
    testBullet4: 'دعم فني استشاري متخصص على مدار الساعة',
    testReview1Quote: '"أحدث نظام إيدوبحسان نقلة نوعية حقيقية في طريقة إدارتنا لسجلات الطلاب وجداول الكلية. النظام في غاية السهولة والدقة."',
    testReview1Author: 'د. زهرة علمي عمر',
    testReview1Role: 'عميدة الشؤون الأكاديمية والعمليات',
    testReview2Quote: '"القدرات التحليلية ولوحات المتابعة متميزة للغاية؛ أصبح لدينا لأول مرة رؤية شفافة للأداء الأكاديمي عبر جميع الأقسام والكليات."',
    testReview2Author: 'د. أحمد علي ورسمة',
    testReview2Role: 'وكيل الجامعة للشؤون الأكاديمية',

    // Call to Action
    ctaBadge: 'جاهزية النشر المؤسسي والجامعي الشامل',
    ctaTitle: 'هل أنت مستعد لتحديث إدارة مؤسستك الأكاديمية؟',
    ctaSubtitle: 'انضم إلى الكليات وعمادات التسجيل التي تقدم تجربة تسجيل واختبارات وشهادات رقمية موثقة ومعتمدة عالمياً.',
    ctaCard1Tag: 'بوابة الدخول الموحد',
    ctaCard1Title: 'بوابة الأساتذة والطلاب',
    ctaCard1Desc: 'رصد الدرجات، واستعراض التقويم الأكاديمي، ومتابعة كشوف الرسوم، ومساحات العمل المخصصة.',
    ctaCard1Btn: 'الدخول إلى النظام الأكاديمي',
    ctaCard2Tag: 'السجل العام للمؤهلات',
    ctaCard2Title: 'التحقق من صحة الشهادات',
    ctaCard2Desc: 'التحقق الفوري من صحة الدبلومات، وشهادات القيد، والوثائق الأكاديمية لجهات العمل والابتعاث.',
    ctaCard2Btn: 'فحص سجل الطالب المعتمد',

    // Footer
    footerDesc: 'النظام التشغيلي والإداري المتقدم للمؤسسات التعليمية والجامعات الحديثة.',
    footerRights: '© 2026 جميع الحقوق محفوظة لنظام إيدوبحسان للتعليم العالي.',
    footerProduct: 'النظام',
    footerFeatures: 'المميزات',
    footerSecurity: 'الأمان والخصوصية',
    footerPricing: 'الخطط والأسعار',
    footerUpdates: 'التحديثات',
    footerCompany: 'المؤسسة',
    footerAbout: 'عن النظام',
    footerCareers: 'الوظائف',
    footerContact: 'التواصل والدعم',
    footerLegal: 'الشروط والخصوصية',

    // Dossier Modal
    dossierTitle: 'استعلام السجل الأكاديمي للطلاب',
    dossierPrompt: 'أدخل الرقم الجامعي للاطلاع على الملف الأكاديمي الرسمي المعتمد.',
    dossierPlaceholder: 'مثال: STU-2023-001',
    dossierBtnRetrieve: 'استرجاع الملف الأكاديمي',
    dossierNotFound: 'الرقم الجامعي المدخل غير موجود في سجل الجامعة.',
    dossierGpaIndex: 'المعدل التراكمي (GPA)',
    dossierActiveLevel: 'المستوى الدراسي',
    dossierFinancialStatus: 'الوضع المالي',
    dossierCleared: 'مسدد بالكامل',
    dossierAdmittedYear: 'سنة القبول',
    dossierAssessmentHistory: 'سجل الاختبارات والتقييمات',
    dossierConductLedger: 'سجل الانضباط والسلوك الأكاديمي',
    dossierNoAssessments: 'لا توجد نتائج اختبارات حديثة مسجلة.',
    dossierNoConduct: 'سجل الطالب خالٍ من أي ملاحظات سلوكية.',
    dossierGoodStanding: 'الطالب في وضع أكاديمي وسلوكي ممتاز.',
    dossierExport: 'تصدير الملف',

    // Public Academics Specific
    publicAcadBadge: 'درجات علمية وتخصصات جامعية معتمدة',
    publicAcadTitle: 'دليل البرامج والدرجات العلمية الأكاديمية',
    publicAcadSubtitle: 'استكشف الخطط الدراسية المعتمدة، وهياكل الكليات، والمتطلبات السابقة، ومصفوفات الفصول الدراسية في جميع الكليات الأكاديمية.',
    publicAcadStatFaculties: 'إجمالي الكليات',
    publicAcadStatPrograms: 'البرامج الأكاديمية',
    publicAcadStatUnits: 'وحدات معتمدة',
    publicAcadStatMatrices: 'خطط دراسية رباعية',
    publicAcadSearchPlaceholder: 'البحث في البرامج، والمقررات، والرموز...',
    publicAcadAllFaculties: 'جميع الكليات',
    publicAcadProgramsOffered: 'البرامج المتاحة بالكلية',
    publicAcadDurationLabel: 'المدة الدراسية:',
    publicAcadDurationYears: 'سنوات (8 فصول دراسية)',
    publicAcadTrackLabel: 'مسار أكاديمي معتمد',
    publicAcadCurriculumDetails: 'تفاصيل الخطة الدراسية',
    publicAcadViewProgramDetails: 'استعراض تفاصيل البرنامج',
    publicAcadNoProgramsFound: 'لم يتم العثور على برامج تطابق معايير البحث المدخلة.',
    publicAcadModalTitle: 'الخطة الدراسية وتوصيف البرنامج الأكاديمي',
    publicAcadModalOverview: 'نظرة عامة على البرنامج',
    publicAcadModalFaculty: 'الكلية والتبعية:',
    publicAcadModalDuration: 'المدة النظامية:',
    publicAcadModalDegree: 'الدرجة العلمية الممنوحة:',
    publicAcadModalDegreeFallback: 'بكالوريوس علوم (B.Sc.)',
    publicAcadModalCurriculum: 'توزيع المقررات حسب السنوات والفصول',
    publicAcadModalYear: 'السنة',
    publicAcadModalSemester: 'الفصل الدراسي',
    publicAcadModalCode: 'رمز المقرر',
    publicAcadModalCourseTitle: 'اسم المقرر الأكاديمي',
    publicAcadModalCredits: 'الساعات',
    publicAcadModalType: 'التصنيف',
    publicAcadModalPrereq: 'المتطلب السابق',
    publicAcadModalCore: 'متطلب إجباري',
    publicAcadModalElective: 'اختياري عام',
    publicAcadModalDirectEntry: 'مباشر (بدون متطلب)',
    publicAcadModalNoticeTitle: 'إشعار شروط القبول والتسجيل',
    publicAcadModalNoticeDesc: 'يجب على المتقدمين تقديم الشهادة الثانوية العامة المعتمدة واجتياز اختبارات القبول والمفاضلة بالجامعة قبل اعتماد القيد النهائي.',
    publicAcadModalClose: 'إغلاق النافذة'
  },

  en: {
    // Navigation & Wordmark
    centerOfExcellence: 'Center of Academic Excellence',
    navFeatures: 'Features',
    navAcademics: 'Academics',
    navGovernance: 'Governance',
    navAccreditation: 'Accreditation',
    navIdLookup: 'ID Lookup',
    navPortalLogin: 'Portal Login',
    navSignInPortal: 'Sign In to Institutional Portal',
    navStudentRegistry: 'Student Credential Registry',
    navFeaturesInfrastructure: 'Features & Infrastructure',
    navAcademicCatalog: 'Academic Catalog & Degrees',
    navGovernanceAdmin: 'Governance & Administration',
    navAccreditationStandards: 'Accreditation & Standards',
    navAppearance: 'Appearance',
    navLanguage: 'Language',
    backToHome: 'Back to Home',

    // Hero Section
    heroKicker: 'Next-Gen Higher Education OS • 2026 Release',
    heroMultiCampus: 'Multi-Campus Ready',
    heroTitle1: 'The central operating intelligence for ',
    heroTitleHighlight: 'modern higher education.',
    heroSubtitle: 'Coordinate student records, faculty workloads, automated semester matrices, behavioral registries, and institutional bursary ledgers with unified, role-governed precision.',
    heroBtnSignIn: 'University Portal Sign In',
    heroRegistryLabel: 'Registry:',
    heroRegistryDossier: 'Dossier / ID',
    heroBtnVerify: 'Verify Record',
    heroBtnDegrees: 'Degree Programs',

    // Live Metrics
    metricActiveStudents: 'Active Students',
    metricVerifiedEnrolled: 'Verified & Enrolled',
    metricFaculties: 'Academic Faculties',
    metricDegreeDepts: 'Degree Departments',
    metricExams: 'Exam Schedules',
    metricProctoredBoards: 'Proctored Boards',
    metricSecurity: 'Security Ledger',
    metricCloudUptime: 'Cloud Uptime Verified',

    // Floating Mockup Badges
    mockupGpaMatrix: 'Automated GPA Matrix',
    mockupSemesterClearance: '99.4% Semester Clearance',
    mockupExamSecurity: 'Proctored Exam Security',
    mockupTamperProof: 'Tamper-Proof Dossier',
    mockupLiveRunning: 'LIVE SYSTEM RUNNING',

    // Enterprise Features
    featuresTitle: 'Enterprise-grade architecture.',
    featuresSubtitle: 'Everything you need to run a modern educational institution, engineered for scale and speed.',
    feat1Title: 'Student Life Cycle',
    feat1Desc: 'From enrollment to graduation, track every metric, grade, and interaction in real-time.',
    feat2Title: 'Faculty Management',
    feat2Desc: 'Automate scheduling, payroll, and academic workload distribution effortlessly.',
    feat3Title: 'Curriculum Engine',
    feat3Desc: 'Design complex course structures and manage prerequisites with visual tools.',
    feat4Title: 'Role-Based Access',
    feat4Desc: 'Granular permissions for Admins, Faculty, Students, and Bursars.',
    feat5Title: 'Advanced Analytics',
    feat5Desc: 'Make data-driven decisions with real-time performance dashboards and reporting.',
    feat6Title: 'Cloud Native',
    feat6Desc: 'Access your campus from anywhere, with military-grade security and zero downtime.',

    // Academics Preview
    acadBadge: 'Accredited Academic Programs',
    acadCertified: 'Certified',
    acadTitle: 'Academic Disciplines & ',
    acadTitleHighlight: 'Degree Pathways',
    acadSubtitle: 'Explore certified university curricula, department leadership, and comprehensive 4-year degree tracks across all accredited faculties.',
    acadFacultiesCount: 'Faculties',
    acadDegreesCount: 'Degrees',
    acadDegreeCatalog: 'Degree Catalog',
    acadAccreditedUnit: 'Accredited Unit',
    acadDeanLabel: 'Dean:',
    acadDeanFallback: 'Dean of Faculty',
    acadDegreePrograms: 'Degree Programs',
    acadOfferingsCount: 'Offerings',
    acadYearsSuffix: 'Yrs',
    acadAdmissionsOpen: 'Admissions Open',
    acadViewCatalog: 'View Catalog',
    acadNationalCurriculumTitle: 'Official National Curriculum & Prerequisite Structure',
    acadNationalCurriculumDesc: 'Every program includes structured credit distributions, proctored examinations, and tamper-evident student transcripts.',
    acadAccessCatalogBtn: 'Access Academic Catalog',

    // Governance Section
    govBadge: 'Institutional Governance & Administration',
    govCharterCompliant: 'Charter Compliant',
    govTitle: 'Academic Senate, Councils & ',
    govTitleHighlight: 'Institutional Oversight',
    govSubtitle: 'Transparent governance bodies, faculty senate committees, and multi-tier administrative protocols safeguarding academic rigor, institutional ethics, and accredited excellence.',
    govPillar1Title: 'Academic Senate',
    govPillar1Badge: 'Curricular Council',
    govPillar1Desc: 'Reviews degree prerequisites, syllabi conformity, exam standards, and faculty academic appointments.',
    govPillar2Title: 'Board of Trustees',
    govPillar2Badge: 'Executive Board',
    govPillar2Desc: 'Guarantees institutional fiscal health, multi-campus expansion charters, and university policy bylaws.',
    govPillar3Title: 'Registrar Office',
    govPillar3Badge: 'Records & Dossiers',
    govPillar3Desc: 'Administers tamper-evident transcripts, student dossiers, graduation clearances, and GPA calculations.',
    govPillar4Title: 'Compliance & Audit',
    govPillar4Badge: 'Quality Assurance',
    govPillar4Desc: 'Ensures national Ministry of Education accreditation, privacy mandates, and periodic institutional audits.',
    govActiveProtocol: 'Active Governance Protocol',
    govLedgerBadge: 'Zero-Trust Academic Ledger',
    govLedgerTitle: 'Decentralized Institutional Integrity & Role Governance',
    govLedgerDesc: 'All grade modifications, course certifications, and enrollment credentials require multi-factor administrative signatures logged with unalterable audit trails.',
    govStatAudit: '100%',
    govStatAuditSub: 'Audit Traceability',
    govStatCrypto: '256-bit',
    govStatCryptoSub: 'Cryptographic Sealing',
    govStatApproval: 'Multi-Role',
    govStatApprovalSub: 'Senate & Dean Approval',
    govBtnLogin: 'Faculty & Council Login',
    govBtnPublicVerify: 'Public Credential Verification',

    // Testimonials & Accreditation
    testTitle: 'Trusted by leading institutions globally.',
    testSubtitle: 'Join hundreds of progressive schools and universities that have transformed their operational efficiency with EduBahsane.',
    testBullet1: '98% reduction in administrative overhead',
    testBullet2: 'Zero data loss architecture',
    testBullet3: 'Seamless legacy system migration',
    testBullet4: '24/7 priority enterprise support',
    testReview1Quote: '"EduBahsane completely revolutionized how we handle student records and faculty scheduling. It\'s incredibly intuitive."',
    testReview1Author: 'Dr. Sahra Elmi Omer',
    testReview1Role: 'Dean of Operations',
    testReview2Quote: '"The analytics capabilities are outstanding. We finally have a clear view of academic performance across all departments."',
    testReview2Author: 'Dr. Ahmed Ali Warsame',
    testReview2Role: 'University Provost',

    // Call to Action
    ctaBadge: 'Collegiate & Multi-Campus Deployment',
    ctaTitle: 'Ready to modernize your academic administration?',
    ctaSubtitle: 'Join leading academic faculties and registrars delivering seamless admissions, proctored examinations, and tamper-evident student records.',
    ctaCard1Tag: 'Institutional SSO',
    ctaCard1Title: 'Faculty & Student Portal',
    ctaCard1Desc: 'Access grade submission, academic calendars, fee statements, and secure role-based workspaces.',
    ctaCard1Btn: 'Sign In to System',
    ctaCard2Tag: 'Public Registry',
    ctaCard2Title: 'Credential Verification',
    ctaCard2Desc: 'Verify certified diplomas, enrollment records, and active GPA dossiers for sponsors and employers.',
    ctaCard2Btn: 'Verify Student Record',

    // Footer
    footerDesc: 'Next-generation operating system for modern educational institutions.',
    footerRights: '© 2026 EduBahsane Systems Inc. All rights reserved.',
    footerProduct: 'Product',
    footerFeatures: 'Features',
    footerSecurity: 'Security',
    footerPricing: 'Pricing',
    footerUpdates: 'Updates',
    footerCompany: 'Company',
    footerAbout: 'About',
    footerCareers: 'Careers',
    footerContact: 'Contact',
    footerLegal: 'Legal',

    // Dossier Modal
    dossierTitle: 'Student Registry Lookup',
    dossierPrompt: 'Enter a valid Student ID to access the certified educational dossier.',
    dossierPlaceholder: 'e.g. STU-2023-001',
    dossierBtnRetrieve: 'Retrieve Dossier',
    dossierNotFound: 'Student ID not found in the registry.',
    dossierGpaIndex: 'GPA Index',
    dossierActiveLevel: 'Active Level',
    dossierFinancialStatus: 'Financial Status',
    dossierCleared: 'Cleared',
    dossierAdmittedYear: 'Admitted Year',
    dossierAssessmentHistory: 'Assessment History',
    dossierConductLedger: 'Behavioral Conduct Ledger',
    dossierNoAssessments: 'No recent assessment records found.',
    dossierNoConduct: 'No behavioral incidents logged.',
    dossierGoodStanding: 'Student maintains good standing.',
    dossierExport: 'Export',

    // Public Academics Specific
    publicAcadBadge: 'Accredited Higher Education Degrees',
    publicAcadTitle: 'Academic Programs & Degrees Catalog',
    publicAcadSubtitle: 'Explore undergraduate degree curricula, faculty structures, prerequisites, and semester matrices offered across all accredited faculties.',
    publicAcadStatFaculties: 'Total Faculties',
    publicAcadStatPrograms: 'Degree Programs',
    publicAcadStatUnits: 'Accredited Units',
    publicAcadStatMatrices: '4-Year Matrices',
    publicAcadSearchPlaceholder: 'Search degrees, subjects, or codes...',
    publicAcadAllFaculties: 'All Faculties',
    publicAcadProgramsOffered: 'Degree Programs Offered',
    publicAcadDurationLabel: 'Duration:',
    publicAcadDurationYears: 'Years (8 Semesters)',
    publicAcadTrackLabel: 'Accredited Degree Track',
    publicAcadCurriculumDetails: 'Curriculum Details',
    publicAcadViewProgramDetails: 'View Full Program Details',
    publicAcadNoProgramsFound: 'No programs found matching your search criteria.',
    publicAcadModalTitle: 'Degree Program Syllabus & Curriculum',
    publicAcadModalOverview: 'Program Overview',
    publicAcadModalFaculty: 'Department & Faculty:',
    publicAcadModalDuration: 'Standard Duration:',
    publicAcadModalDegree: 'Degree Conferred:',
    publicAcadModalDegreeFallback: 'Bachelor of Science (B.Sc.)',
    publicAcadModalCurriculum: 'Curriculum Breakdown by Year & Semester',
    publicAcadModalYear: 'Year',
    publicAcadModalSemester: 'Semester',
    publicAcadModalCode: 'Code',
    publicAcadModalCourseTitle: 'Course Title',
    publicAcadModalCredits: 'Credits',
    publicAcadModalType: 'Type',
    publicAcadModalPrereq: 'Prerequisites',
    publicAcadModalCore: 'Core Required',
    publicAcadModalElective: 'General Elective',
    publicAcadModalDirectEntry: 'Direct Entry (None)',
    publicAcadModalNoticeTitle: 'Admission & Enrollment Notice',
    publicAcadModalNoticeDesc: 'Prospective students must submit official secondary school certificates and pass institutional entrance examinations before final registration.',
    publicAcadModalClose: 'Close Window'
  },

  so: {
    // Navigation & Wordmark
    centerOfExcellence: 'Hoyga Heerarka Sare ee Tacliinta',
    navFeatures: 'Muuqaalada',
    navAcademics: 'Tacliinta',
    navGovernance: 'Maamulka & Golayaasha',
    navAccreditation: 'Aqoonsiga Rasmiga ah',
    navIdLookup: 'Hubi Aqoonsiga',
    navPortalLogin: 'Galida Nidaamka',
    navSignInPortal: 'Gal Bogga Rasmiga ah ee Jaamacadda',
    navStudentRegistry: 'Diiwaanka Rasmiga ah ee Ardayda',
    navFeaturesInfrastructure: 'Awoodaha & Kaabayaasha',
    navAcademicCatalog: 'Buugga Maaddooyinka & Shahaadooyinka',
    navGovernanceAdmin: 'Maamulka & Golaha Kormeerka',
    navAccreditationStandards: 'Heerarka Tayada & Aqoonsiga',
    navAppearance: 'Muuqaalka',
    navLanguage: 'Luuqadda',
    backToHome: 'Ku Noqo Bogga Hore',

    // Hero Section
    heroKicker: 'Nidaamka Maamulka Tacliinta Sare ee Casriga ah • 2026',
    heroMultiCampus: 'Diyaar u ah Xarumaha Badan',
    heroTitle1: 'Xarunta maamulka iyo nidaamka caqliga leh ee ',
    heroTitleHighlight: 'tacliinta sare ee casriga ah.',
    heroSubtitle: 'Maamul diiwaanka ardayda, culayska macallimiinta, shaxda simistarka ee tooska ah, akhlaaqda iyo xisaabaadka maaliyadeed si sugan oo ku salaysan awoodaha shaqada.',
    heroBtnSignIn: 'Gal Xarunta Jaamacadda',
    heroRegistryLabel: 'Diiwaanka:',
    heroRegistryDossier: 'Faylka / Aqoonsiga',
    heroBtnVerify: 'Xaqiiji Xogta',
    heroBtnDegrees: 'Barnaamijyada Shahaadada',

    // Live Metrics
    metricActiveStudents: 'Ardayda Firfircoon',
    metricVerifiedEnrolled: 'Diiwaangashan & La Hubiyay',
    metricFaculties: 'Kulliyadaha Jaamacadda',
    metricDegreeDepts: 'Qaybaha Shahaadooyinka',
    metricExams: 'Jadwalka Imtixaannada',
    metricProctoredBoards: 'Guddiyada Kormeerka',
    metricSecurity: 'Diiwaanka Amniga',
    metricCloudUptime: 'Shaqada Tooska ah ee Cloud',

    // Floating Mockup Badges
    mockupGpaMatrix: 'Xisaabiyaha GPA-ga ee Tooska ah',
    mockupSemesterClearance: '99.4% Nadiifinta Simistarka',
    mockupExamSecurity: 'Amniga Imtixaanka La Kormeero',
    mockupTamperProof: 'Diiwaan Aan Waxba Laga Beddeli Karin',
    mockupLiveRunning: 'NIDAAMKU TOOS AYUU U SHAQEYNAYAA',

    // Enterprise Features
    featuresTitle: 'Qaab-dhismeed heer caalami ah oo la isku halayn karo.',
    featuresSubtitle: 'Wax kasta oo aad ugu baahan tahay maamulka jaamacad casri ah, loona dhisay xawaare iyo korriin ballaaran.',
    feat1Title: 'Muddada Ardayga ee Jaamacadda',
    feat1Desc: 'Laga bilaabo diiwaangelinta ilaa qalin-jabinta, la soco darajooyinka, imtixaannada iyo hab-dhaqanka xilliga dhabta ah.',
    feat2Title: 'Maamulka Macallimiinta',
    feat2Desc: 'Toos u habeey jadwalka casharrada, mushaaraadka, iyo qaybinta culeyska tacliinta si dhib yar.',
    feat3Title: 'Mishiinka Manhajka & Maaddooyinka',
    feat3Desc: 'Dhis qaab-dhismeedka maaddooyinka adag iyo shuruudaha hore adoo adeegsanaya aalado muuqaal ah.',
    feat4Title: 'Awoodaha ku Salaysan Doorka',
    feat4Desc: 'Xuduudaha shaqo ee cad oo u gooni ah Maamulka, Macallimiinta, Ardayda, iyo Xisaabiyeyaasha.',
    feat5Title: 'Falanqayn & Xog Qoto Dheer',
    feat5Desc: 'Go\'aanno ku dheehan xog sax ah adoo adeegsanaya dashboards-ka iyo warbixinnada wax-qabadka tooska ah.',
    feat6Title: 'Nidaamka Cloud-ka ee Casriga ah',
    feat6Desc: 'Ka gal jaamacaddaada meel kasta, adigoo haysta ammaan heer sare ah oo aan kala go\' lahayn.',

    // Academics Preview
    acadBadge: 'Barnaamijyo Tacliimeed oo La Aqoonsan Yahay',
    acadCertified: 'La Xaqiijiyay',
    acadTitle: 'Kulliyadaha Tacliinta & ',
    acadTitleHighlight: 'Waddooyinka Shahaadada',
    acadSubtitle: 'Sahami manhajka jaamacadda ee la xaqiijiyay, hoggaanka qaybaha, iyo barnaamijyada shahaadada 4-sano ee kulliyadaha oo dhan.',
    acadFacultiesCount: 'Kulliyadood',
    acadDegreesCount: 'Shahaadooyin',
    acadDegreeCatalog: 'Buugga Shahaadooyinka',
    acadAccreditedUnit: 'Qayb La Aqoonsan Yahay',
    acadDeanLabel: 'Decanka:',
    acadDeanFallback: 'Decanka Kulliyadda',
    acadDegreePrograms: 'Barnaamijyada Shahaadada',
    acadOfferingsCount: 'Koorsooyin',
    acadYearsSuffix: 'Sano',
    acadAdmissionsOpen: 'Qaadashada Cusub Waa Furan Tahay',
    acadViewCatalog: 'Eeg Buugga Koorsooyinka',
    acadNationalCurriculumTitle: 'Manhajka Qaranka ee La Aqoonsan Yahay & Nidaamka Shuruudaha',
    acadNationalCurriculumDesc: 'Barnaamijkasta wuxuu leeyahay dhibco la xisaabiyay, imtixaanno kormeersan, iyo shahaadooyin rasmi ah.',
    acadAccessCatalogBtn: 'Fur Buugga Tacliinta ee Buuxa',

    // Governance Section
    govBadge: 'Maamulka & Golayaasha Hay\'adda',
    govCharterCompliant: 'Waafaqsan Xeerarka',
    govTitle: 'Golaha Tacliinta, Guddiyada & ',
    govTitleHighlight: 'Kormeerka Hay\'adda',
    govSubtitle: 'Golayaal maamul oo hufan, guddiyada macallimiinta, iyo hab-maamuusyo maamul oo dhawraya tayada iyo anshaxa tacliinta.',
    govPillar1Title: 'Golaha Tacliinta',
    govPillar1Badge: 'Golaha Manhajka',
    govPillar1Desc: 'Waxay dib u eegaan shuruudaha qalin-jabinta, buugga manhajka, heerarka imtixaanka, iyo magacaabista macallimiinta.',
    govPillar2Title: 'Golaha Ammaannada',
    govPillar2Badge: 'Guddiga Fulinta',
    govPillar2Desc: 'Waxay dammaanad-qaadaan maaliyadda jaamacadda, qorshayaasha ballaarinta, iyo xeer-hoosaadka guud.',
    govPillar3Title: 'Xafiiska Diiwaangelinta',
    govPillar3Badge: 'Diiwaanka & Faylalka',
    govPillar3Desc: 'Waxay maamulaan shahaadooyinka rasmiga ah, faylalka ardayda, ansixinta qalin-jabinta, iyo xisaabinta GPA-ga.',
    govPillar4Title: 'Tayada & U-hoggaansanaanta',
    govPillar4Badge: 'Xaqiijinta Tayada',
    govPillar4Desc: 'Waxay xaqiijiyaan aqoonsiga Wasaaradda Waxbarashada Sare, ilaalinta xogta, iyo baaritaannada joogtada ah.',
    govActiveProtocol: 'Hab-maamuuska Maamulka Wuu Shaqaynayaa',
    govLedgerBadge: 'Diiwaanka Tacliinta ee Amniga Sare',
    govLedgerTitle: 'Hufnaanta Hay\'adda & Maamulka Awoodaha',
    govLedgerDesc: 'Dhammaan beddelka darajooyinka iyo diiwaanka ardayda waxay u baahan yihiin saxiixyo maamul oo dhowr heer ah laguna xafido diiwaan amni ah.',
    govStatAudit: '100%',
    govStatAuditSub: 'Raad-raaca Baaritaanka',
    govStatCrypto: '256-bit',
    govStatCryptoSub: 'Xaqiijinta Qarsoodiga ah',
    govStatApproval: 'Heerar Badan',
    govStatApprovalSub: 'Ansixinta Golaha & Decanka',
    govBtnLogin: 'Galida Macallimiinta & Golaha',
    govBtnPublicVerify: 'Xaqiijinta Shahaadooyinka Dadweynaha',

    // Testimonials & Accreditation
    testTitle: 'Waxaa aaminsan jaamacado iyo machadyo caalami ah.',
    testSubtitle: 'Ku biir boqolaal machad oo casriyeeyay hufnaantooda maamul iyo shaqo iyagoo adeegsanaya EduBahsane.',
    testBullet1: '98% dhimis ku timid culeyskii waraaqaha iyo maamulka',
    testBullet2: 'Dhisid xogeed oo dammaanad-qaadaysa inaan xog lumin',
    testBullet3: 'Si sahlan uga soo guurid nidaamyadii hore',
    testBullet4: 'Taageero farsamo oo shaqaynaysa 24/7',
    testReview1Quote: '"EduBahsane wuxuu gabi ahaanba beddelay qaabkii aan u maamuli jirnay xogta ardayda iyo jadwalka macallimiinta. Waa nidaam aad u fudud."',
    testReview1Author: 'Dr. Sahra Elmi Omer',
    testReview1Role: 'Decanka Howlaha & Tacliinta',
    testReview2Quote: '"Awoodda xog-baarista iyo dashboards-ku waa kuwo cajiib ah. Hadda waxaan haynaa aragti cad oo ku saabsan wax-qabadka kulliyadaha dhan."',
    testReview2Author: 'Dr. Axmed Cali Warsame',
    testReview2Role: 'Ku-xigeenka Jaamacadda',

    // Call to Action
    ctaBadge: 'U Diyaarsanaanta Heer Xarun iyo Jaamacad Dhan',
    ctaTitle: 'Diyaar ma u tahay inaad casriyeyso maamulkaaga tacliinta?',
    ctaSubtitle: 'Ku biir kulliyadaha iyo diiwaangeliyeyaasha bixiya adeegyada casriga ah, imtixaannada la kormeero, iyo shahaadooyinka la xaqiijiyay.',
    ctaCard1Tag: 'Galida Midaysan',
    ctaCard1Title: 'Barta Macallimiinta & Ardayda',
    ctaCard1Desc: 'Geli darajooyinka, eeg jadwalka simistarka, bixinta khidmadaha, iyo bartaada shaqo ee khaaska ah.',
    ctaCard1Btn: 'Gal Nidaamka Jaamacadda',
    ctaCard2Tag: 'Diiwaanka Guud',
    ctaCard2Title: 'Xaqiijinta Shahaadada & Aqoonsiga',
    ctaCard2Desc: 'Xaqiiji shahaadooyinka rasmiga ah, diiwaanka ardayda, iyo GPA-ga shirkadaha iyo kafaala-qaadayaasha.',
    ctaCard2Btn: 'Xaqiiji Xogta Ardayga',

    // Footer
    footerDesc: 'Nidaamka casriga ah ee maamulka jaamacadaha iyo xarumaha tacliinta sare.',
    footerRights: '© 2026 EduBahsane Systems Inc. Dhammaan xuquuqda way dhowran yihiin.',
    footerProduct: 'Adeegga',
    footerFeatures: 'Muuqaalada',
    footerSecurity: 'Amniga',
    footerPricing: 'Qiimaha',
    footerUpdates: 'Cusboonaysiinta',
    footerCompany: 'Shirkadda',
    footerAbout: 'Nagu Saabsan',
    footerCareers: 'Shaqooyinka',
    footerContact: 'La Xiriir',
    footerLegal: 'Sharciga',

    // Dossier Modal
    dossierTitle: 'Raadinta Diiwaanka Ardayga',
    dossierPrompt: 'Geli Aqoonsiga Ardayga (Student ID) si aad u hesho faylka rasmiga ah ee ardayga.',
    dossierPlaceholder: 'tusaale: STU-2023-001',
    dossierBtnRetrieve: 'Soo Saari Faylka',
    dossierNotFound: 'Aqoonsiga ardayga lagama helin diiwaanka jaamacadda.',
    dossierGpaIndex: 'Heerka GPA-ga',
    dossierActiveLevel: 'Heerka Hadda',
    dossierFinancialStatus: 'Xaaladda Maaliyadda',
    dossierCleared: 'Wuu Bixiyay',
    dossierAdmittedYear: 'Sannadkii La Qabtay',
    dossierAssessmentHistory: 'Taariikhda Imtixaannada',
    dossierConductLedger: 'Diiwaanka Anshaxa & Dhaqanka',
    dossierNoAssessments: 'Lama helin xog imtixaan oo dhowaan la qaatay.',
    dossierNoConduct: 'Ma jiro wax anshax xumo ah oo loo diiwaangeliyay.',
    dossierGoodStanding: 'Ardaygu wuxuu ku jiraa xaalad wanaagsan oo rasmi ah.',
    dossierExport: 'Dhoofi Faylka',

    // Public Academics Specific
    publicAcadBadge: 'Shahaadooyinka Tacliinta Sare ee La Aqoonsan Yahay',
    publicAcadTitle: 'Buugga Barnaamijyada & Shahaadooyinka Tacliinta',
    publicAcadSubtitle: 'Sahami manhajka shahaadada koowaad, qaab-dhismeedka kulliyadaha, shuruudaha hore, iyo shaxda simistarrada ee kulliyadaha oo dhan.',
    publicAcadStatFaculties: 'Wadarta Kulliyadaha',
    publicAcadStatPrograms: 'Barnaamijyada Shahaadada',
    publicAcadStatUnits: 'Qaybaha La Aqoonsan Yahay',
    publicAcadStatMatrices: 'Shaxda 4-ta Sano',
    publicAcadSearchPlaceholder: 'Raadi shahaadooyinka, maaddooyinka ama koodhka...',
    publicAcadAllFaculties: 'Dhammaan Kulliyadaha',
    publicAcadProgramsOffered: 'Barnaamijyada ay Bixiso Kulliyaddu',
    publicAcadDurationLabel: 'Muddada:',
    publicAcadDurationYears: 'Sano (8 Simistar)',
    publicAcadTrackLabel: 'Shahaado Rasmi ah oo La Aqoonsan Yahay',
    publicAcadCurriculumDetails: 'Faahfaahinta Manhajka',
    publicAcadViewProgramDetails: 'Eeg Faahfaahinta Buuxda',
    publicAcadNoProgramsFound: 'Lama helin barnaamijyo waafaqsan waxaad raadinayso.',
    publicAcadModalTitle: 'Manhajka & Faahfaahinta Barnaamijka Shahaadada',
    publicAcadModalOverview: 'Dulmar Guud oo ku Saabsan Barnaamijka',
    publicAcadModalFaculty: 'Kulliyadda & Qaybta:',
    publicAcadModalDuration: 'Muddada Caadiga ah:',
    publicAcadModalDegree: 'Shahaadada La Bixinayo:',
    publicAcadModalDegreeFallback: 'Bakaloryooska Sayniska (B.Sc.)',
    publicAcadModalCurriculum: 'Kala-soocidda Maaddooyinka Sannad & Simistar kasta',
    publicAcadModalYear: 'Sannadka',
    publicAcadModalSemester: 'Simistarka',
    publicAcadModalCode: 'Koodhka',
    publicAcadModalCourseTitle: 'Magaca Maaddada',
    publicAcadModalCredits: 'Dhibcaha',
    publicAcadModalType: 'Nooca',
    publicAcadModalPrereq: 'Shuruudda Hore',
    publicAcadModalCore: 'Qasab ah',
    publicAcadModalElective: 'Ikhtiyaari Guud',
    publicAcadModalDirectEntry: 'Toos (Shuruud Ma Leh)',
    publicAcadModalNoticeTitle: 'Ogeysiiska Shuruudaha Galitaanka & Qoraalka',
    publicAcadModalNoticeDesc: 'Ardayda codsanaysa waa inay keenaan shahaadada dugsiga sare ee rasmiga ah kana gudbaan imtixaanka jaamacadda ka hor intaan qoraalka la dhamaystirin.',
    publicAcadModalClose: 'Xir Daaqadda'
  }
};

export const getLandingT = (lang: string = 'en'): LandingTranslation => {
  if (lang === 'ar') return LANDING_TRANSLATIONS.ar;
  if (lang === 'so') return LANDING_TRANSLATIONS.so;
  return LANDING_TRANSLATIONS.en;
};
