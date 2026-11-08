import { AppTheme } from '../types';

export interface PublicTranslations {
  nav: {
    centerOfExcellence: string;
    features: string;
    academics: string;
    governance: string;
    accreditation: string;
    idLookup: string;
    portalLogin: string;
    login: string;
    studentRegistry: string;
    lookup: string;
    featuresAndInfra: string;
    academicCatalog: string;
    govAndAdmin: string;
    accredAndStandards: string;
    appearance: string;
    language: string;
    signInPortal: string;
    backToOverview: string;
  };
  hero: {
    kickerYear: string;
    multiCampusReady: string;
    titleMain: string;
    titleHighlight: string;
    description: string;
    portalSignIn: string;
    registryDossier: string;
    verifyRecord: string;
    degreePrograms: string;
    activeStudents: string;
    verifiedEnrolled: string;
    academicFaculties: string;
    degreeDepartments: string;
    examSchedules: string;
    proctoredBoards: string;
    securityLedger: string;
    cloudUptime: string;
    automatedGpa: string;
    semesterClearance: string;
    proctoredExamSec: string;
    tamperProofDossier: string;
    liveSystem: string;
  };
  features: {
    title: string;
    subtitle: string;
    items: Array<{ title: string; desc: string }>;
  };
  academicsPreview: {
    accreditedPrograms: string;
    certified: string;
    titleDisciplines: string;
    titlePathways: string;
    subtitle: string;
    facultiesCount: string;
    degreesCount: string;
    degreeCatalog: string;
    accreditedUnit: string;
    dean: string;
    degreeProgramsHeader: string;
    offerings: string;
    yrs: string;
    admissionsOpen: string;
    viewCatalog: string;
    nationalCurriculum: string;
    nationalCurriculumDesc: string;
    accessCatalog: string;
  };
  governance: {
    badge: string;
    charterCompliant: string;
    heading: string;
    headingHighlight: string;
    subtitle: string;
    pillars: Array<{ title: string; badge: string; desc: string }>;
    activeProtocol: string;
    zeroTrust: string;
    decentralizedIntegrity: string;
    ledgerDesc: string;
    auditTrace: string;
    cryptoSeal: string;
    multiRoleApproval: string;
    councilLogin: string;
    publicVerification: string;
  };
  testimonials: {
    trustedTitle: string;
    trustedSubtitle: string;
    bullets: string[];
    q1: string;
    q1Author: string;
    q1Role: string;
    q2: string;
    q2Author: string;
    q2Role: string;
  };
  cta: {
    kicker: string;
    heading: string;
    desc: string;
    ssoBadge: string;
    portalCardTitle: string;
    portalCardDesc: string;
    signInBtn: string;
    registryBadge: string;
    registryCardTitle: string;
    registryCardDesc: string;
    verifyBtn: string;
  };
  lookupModal: {
    title: string;
    subtitle: string;
    placeholder: string;
    retrieveBtn: string;
    notFound: string;
    activeBadge: string;
    exportBtn: string;
    gpaIndex: string;
    activeLevel: string;
    financialStatus: string;
    cleared: string;
    admittedYear: string;
    assessmentHistory: string;
    examPrefix: string;
    noAssessments: string;
    conductLedger: string;
    noConduct: string;
    goodStanding: string;
  };
  publicAcademics: {
    heroKicker: string;
    accredited: string;
    titleFaculties: string;
    titleDegrees: string;
    subtitle: string;
    searchPlaceholder: string;
    resetFilters: string;
    allFaculties: string;
    totalFaculties: string;
    autonomousBoards: string;
    degreeProgramsCount: string;
    bachelorsMasters: string;
    curriculumUnits: string;
    accreditedModules: string;
    accreditationGrade: string;
    hecCertified: string;
    noMatchTitle: string;
    noMatchDesc: string;
    viewAllPrograms: string;
    activeDivision: string;
    deanLabel: string;
    curriculumUnitsLabel: string;
    offeredPrograms: string;
    degreesBadge: string;
    bachelorsDegree: string;
    progDescription: string;
    duration: string;
    academicYears: string;
    structure: string;
    semesters: string;
    accreditationLabel: string;
    tamperProofLedger: string;
    curriculumMatrix: string;
    portalApply: string;
    noProgramsUnderFaculty: string;
    readyToBegin: string;
    readyToBeginDesc: string;
    signInStudent: string;
    verifyGraduate: string;
    modalCurriculum: string;
    totalDuration: string;
    graduationSemesters: string;
    facultyChair: string;
    degreeCert: string;
    nationalAccreditation: string;
    closeWindow: string;
    accessAdmissions: string;
  };
  footer: {
    systemDesc: string;
    rights: string;
    academicGov: string;
    complianceStandards: string;
    hecAccred: string;
    isoSec: string;
    tamperProofDossierFooter: string;
    dataProtection: string;
    product: string;
    company: string;
    about: string;
    careers: string;
    contact: string;
    legal: string;
    pricing: string;
    updates: string;
  };
}

export const PUBLIC_TRANSLATIONS: Record<'en' | 'ar' | 'so' | 'am', PublicTranslations> = {
  ar: {
    nav: {
      centerOfExcellence: 'مركز التميز الأكاديمي والبحثي',
      features: 'المميزات والتقنيات',
      academics: 'الكليات والبرامج',
      governance: 'الحوكمة والإدارة',
      accreditation: 'الاعتماد الأكاديمي',
      idLookup: 'استعلام القيد',
      portalLogin: 'بوابة الدخول',
      login: 'دخول',
      studentRegistry: 'سجل وثائق واعتمادات الطلاب',
      lookup: 'استعلام',
      featuresAndInfra: 'المميزات والبنية التحتية',
      academicCatalog: 'دليل الكليات والبرامج الأكاديمية',
      govAndAdmin: 'الحوكمة والإدارة المؤسسية',
      accredAndStandards: 'الاعتماد الأكاديمي والمعايير',
      appearance: 'نمط العرض',
      language: 'اللغة',
      signInPortal: 'تسجيل الدخول لبوابة الجامعة',
      backToOverview: 'العودة للصفحة الرئيسية للجامعة'
    },
    hero: {
      kickerYear: 'نظام الجيل الجديد للتعليم العالي • إصدار 2026',
      multiCampusReady: 'جاهز للحرم الجامعي المتعدد',
      titleMain: 'المنظومة التشغيلية الذكية لـ ',
      titleHighlight: 'التعليم العالي والجامعي الحديث.',
      description: 'إدارة متكاملة وموثوقة لسجلات الطلاب، وعبء أعضاء هيئة التدريس، والمصفوفات الفصلية المؤتمتة، وسجلات السلوك، ودفاتر الرسوم المؤسسية بدقة وأمان خاضع للصلاحيات.',
      portalSignIn: 'تسجيل الدخول لبوابة الجامعة',
      registryDossier: 'السجل المعتمد: الملف / الرقم الجامعي',
      verifyRecord: 'التحقق من السجل',
      degreePrograms: 'البرامج الأكاديمية',
      activeStudents: 'الطلاب المقيدون',
      verifiedEnrolled: 'مقيدون وموثقون رسمياً',
      academicFaculties: 'الكليات الأكاديمية',
      degreeDepartments: 'الأقسام والدرجات العلمية',
      examSchedules: 'جداول الاختبارات',
      proctoredBoards: 'لجان مراقبة معتمدة',
      securityLedger: 'سجل الأمان المشفر',
      cloudUptime: 'جاهزية سحابية موثقة',
      automatedGpa: 'مصفوفة المعدل التراكمي المؤتمتة',
      semesterClearance: 'اعتماد فصلي بنسبة 99.4%',
      proctoredExamSec: 'أمن الاختبارات والمراقبة',
      tamperProofDossier: 'ملف أكاديمي مشفر غير قابل للتلاعب',
      liveSystem: 'النظام نشط ويعمل حالياً'
    },
    features: {
      title: 'بنية تقنية بمعايير مؤسسية رائدة.',
      subtitle: 'كل ما تحتاجه لإدارة مؤسسة تعليمية حديثة، مصمم للنمو السريع والأمان الفائق.',
      items: [
        {
          title: 'دورة حياة الطالب المتكاملة',
          desc: 'من القبول والتسجيل حتى التخرج، تتبع كل مؤشر ودرجة وتفاعل في الوقت الفعلي بأعلى درجات الدقة.'
        },
        {
          title: 'إدارة شؤون أعضاء هيئة التدريس',
          desc: 'أتمتة الجداول الدراسية، والرواتب، والتقييمات، وتوزيع النصاب الأكاديمي بكل سهولة وانسيابية.'
        },
        {
          title: 'محرك الخطط الدراسية والمناهج',
          desc: 'تصميم الخطط الدراسية المعقدة وإدارة المتطلبات السابقة والساعات المعتمدة بأدوات تفاعلية مرنة.'
        },
        {
          title: 'صلاحيات وصول دقيقة ومحكمة',
          desc: 'أذونات وصلاحيات مبنية على الأدوار للإداريين، وأعضاء هيئة التدريس، والطلاب، والمشرفين الماليين.'
        },
        {
          title: 'تحليلات وتقارير أداء فورية',
          desc: 'اتخاذ قرارات استراتيجية مبنية على البيانات عبر لوحات تحكم وإحصائيات مباشرة وشاملة.'
        },
        {
          title: 'سحابي وآمن 100% بدون انقطاع',
          desc: 'الوصول إلى نظام الجامعة من أي مكان وأي جهاز مع تشفير متقدم وضمان استمرارية الخدمة على مدار الساعة.'
        }
      ]
    },
    academicsPreview: {
      accreditedPrograms: 'البرامج الأكاديمية المعتمدة',
      certified: 'موثق رسمياً',
      titleDisciplines: 'التخصصات الأكاديمية ومسارات ',
      titlePathways: 'الدرجات العلمية',
      subtitle: 'استكشف المناهج الجامعية المعتمدة، وقيادات الأقسام، ومسارات الدرجات العلمية عبر جميع الكليات المرخصة والمصنفة.',
      facultiesCount: 'كليات',
      degreesCount: 'برامج علمية',
      degreeCatalog: 'دليل البرامج الأكاديمية',
      accreditedUnit: 'وحدة أكاديمية معتمدة',
      dean: 'العميد',
      degreeProgramsHeader: 'البرامج الأكاديمية',
      offerings: 'برامج معتمدة',
      yrs: 'سنوات',
      admissionsOpen: 'باب القبول مفتوح',
      viewCatalog: 'عرض الدليل الكامل',
      nationalCurriculum: 'المناهج الوطنية الرسمية وهيكل المتطلبات الأكاديمية',
      nationalCurriculumDesc: 'يتضمن كل برنامج توزيعاً دقيقاً للساعات المعتمدة، واختبارات مراقبة، وسجلات أكاديمية موثقة ومعتمدة وزارياً.',
      accessCatalog: 'الاطلاع على دليل الكليات'
    },
    governance: {
      badge: 'الحوكمة والإدارة المؤسسية',
      charterCompliant: 'متوافق مع الميثاق الأكاديمي',
      heading: 'مجلس الجامعة والمجالس العلمية و',
      headingHighlight: 'الرقابة المؤسسية',
      subtitle: 'هيئات حوكمة شفافة، ولجان أكاديمية مستقلة، وبروتوكولات إدارية متعددة المستويات لحماية الرصانة العلمية وأخلاقيات التعليم والتميز الأكاديمي.',
      pillars: [
        {
          title: 'مجلس الجامعة الأكاديمي',
          badge: 'المجلس العلمي',
          desc: 'مراجعة متطلبات التخرج، ومطابقة المناهج، ومعايير الاختبارات، والترقيات والتعيينات الأكاديمية.'
        },
        {
          title: 'مجلس الأمناء',
          badge: 'المجلس التنفيذي',
          desc: 'ضمان الاستقرار المالي للمؤسسة، وتوسيع الفروع والحرم الجامعي، ومتابعة اللوائح والسياسات العامة.'
        },
        {
          title: 'عمادة القبول والتسجيل',
          badge: 'السجلات والوثائق',
          desc: 'إدارة السجلات الأكاديمية غير القابلة للتلاعب، وملفات الطلاب، وإخلاء الطرف للتخرج، وحساب المعدلات.'
        },
        {
          title: 'ضمان الجودة والرقابة',
          badge: 'الاعتماد الأكاديمي',
          desc: 'التحقق من مطابقة معايير وزارة التعليم العالي، وسياسات حماية البيانات، والتدقيق والتقييم المؤسسي الدوري.'
        }
      ],
      activeProtocol: 'بروتوكول حوكمة نشط ومعتمد',
      zeroTrust: 'سجل أكاديمي مبني على أمان الثقة الصفرية',
      decentralizedIntegrity: 'النزاهة المؤسسية والرقابة الإدارية المحكمة',
      ledgerDesc: 'تتطلب جميع تعديلات الدرجات وتوثيق المقررات وسجلات القيد تواقيع إدارية معتمدة ومسجلة في سجل تدقيق مشفر لا يمكن تغييره.',
      auditTrace: 'تتبع كامل للعمليات',
      cryptoSeal: 'تشفير بيانات فائق الأمان',
      multiRoleApproval: 'اعتماد العميد والمجلس',
      councilLogin: 'دخول أعضاء التدريس والمجلس',
      publicVerification: 'التحقق العام من الشهادات'
    },
    testimonials: {
      trustedTitle: 'تحظى بثقة المؤسسات التعليمية الرائدة إقليمياً ودولياً.',
      trustedSubtitle: 'انضم إلى مئات المدارس والجامعات المتطورة التي رفعت كفاءتها التشغيلية ودقة بياناتها الأكاديمية مع نظامنا.',
      bullets: [
        'خفض الأعباء والتعقيدات الإدارية بنسبة 98%',
        'بنية تحتية تضمن عدم فقدان البيانات نهائياً',
        'انتقال سلس وفوري من الأنظمة التقليدية',
        'دعم فني واستشاري متواصل على مدار الساعة'
      ],
      q1: '"أحدث نظام EduBahsane نقلة نوعية في إدارة ملفات الطلاب وجداول أعضاء هيئة التدريس، فهو سهل الاستخدام وسريع للغاية."',
      q1Author: 'د. زهرة علمي عمر',
      q1Role: 'عميدة العمليات الأكاديمية',
      q2: '"قدرات التحليلات متميزة جداً، أصبح لدينا رؤية واضحة وشاملة للأداء الأكاديمي ونسب النجاح عبر جميع الأقسام والكليات."',
      q2Author: 'د. أحمد علي ورسمة',
      q2Role: 'وكيل الشؤون الأكاديمية'
    },
    cta: {
      kicker: 'جاهزية تشغيل الكليات والحرم الجامعي المتعدد',
      heading: 'هل أنت مستعد لتحديث منظومتك الأكاديمية والإدارية؟',
      desc: 'انضم إلى الكليات وعمادات التسجيل الرائدة التي تقدم قبولاً سلساً، واختبارات محكمة، وسجلات طلابية موثقة بأحدث المعايير.',
      ssoBadge: 'الدخول المؤسسي الموحد',
      portalCardTitle: 'بوابة الطلاب وأعضاء هيئة التدريس',
      portalCardDesc: 'تسليم الدرجات، ومتابعة التقويم الأكاديمي، وكشوفات الرسوم، وبيئات العمل الآمنة حسب الصلاحيات.',
      signInBtn: 'تسجيل الدخول للنظام',
      registryBadge: 'السجل الأكاديمي العام',
      registryCardTitle: 'التحقق من الشهادات والوثائق',
      registryCardDesc: 'التحقق من الشهادات المعتمدة، وسجلات القيد، والمعدلات التراكمية الموثقة لجهات التوظيف والابتعاث.',
      verifyBtn: 'التحقق من سجل الطالب'
    },
    lookupModal: {
      title: 'الاستعلام في السجل الأكاديمي للطلاب',
      subtitle: 'أدخل الرقم الجامعي للوصول إلى الملف التعليمي المعتمد وبيانات القيد.',
      placeholder: 'مثال: STU-2023-001',
      retrieveBtn: 'عرض الملف الأكاديمي',
      notFound: 'لم يتم العثور على الرقم الجامعي في السجل الأكاديمي.',
      activeBadge: 'مقيد ونشط',
      exportBtn: 'تصدير الملف',
      gpaIndex: 'المعدل التراكمي',
      activeLevel: 'المستوى الدراسي الحالي',
      financialStatus: 'الموقف المالي',
      cleared: 'مسدد بالكامل',
      admittedYear: 'سنة الالتحاق',
      assessmentHistory: 'سجل الاختبارات والتقييمات',
      examPrefix: 'اختبار رقم ',
      noAssessments: 'لا توجد سجلات اختبارات مسجلة مؤخراً.',
      conductLedger: 'سجل الانضباط والسلوك الجامعي',
      noConduct: 'لا توجد مخالفات مسجلة في السجل السلوكي.',
      goodStanding: 'الطالب بحالة انضباطية ممتازة وملتزم بالأنظمة.'
    },
    publicAcademics: {
      heroKicker: 'دليل المناهج المعتمدة • العام الجامعي 2026/2027',
      accredited: 'مرخص ومعتمد رسمياً',
      titleFaculties: 'الكليات الأكاديمية و',
      titleDegrees: 'البرامج والدرجات العلمية',
      subtitle: 'استكشف التخصصات العلمية المعتمدة، وعمادات الكليات، ومتطلبات التخرج المقرة وفق المعايير الأكاديمية الوطنية والدولية.',
      searchPlaceholder: 'ابحث باسم التخصص أو الكلية أو الرمز (مثل علوم الحاسوب، CS، إدارة الأعمال)...',
      resetFilters: 'إعادة ضبط التصفية',
      allFaculties: 'جميع الكليات',
      totalFaculties: 'إجمالي الكليات',
      autonomousBoards: 'مجالس أكاديمية مستقلة',
      degreeProgramsCount: 'البرامج الأكاديمية',
      bachelorsMasters: 'بكالوريوس ودراسات عليا',
      curriculumUnits: 'المقررات والمواد الدراسية',
      accreditedModules: 'وحدات دراسية معتمدة',
      accreditationGrade: 'الاعتماد الأكاديمي',
      hecCertified: 'معتمد من وزارة التعليم العالي',
      noMatchTitle: 'لا توجد برامج مطابقة لبحثك',
      noMatchDesc: 'لم نتمكن من العثور على أي برامج مطابقة لـ "{query}". يرجى التأكد من كتابة الكلمات أو إعادة تعيين الفلاتر.',
      viewAllPrograms: 'عرض جميع البرامج',
      activeDivision: 'قسم أكاديمي نشط',
      deanLabel: 'العميد: {name}',
      curriculumUnitsLabel: 'المقررات الدراسية: {count} مادة',
      offeredPrograms: 'البرامج المطروحة',
      degreesBadge: 'تخصصات',
      bachelorsDegree: 'درجة البكالوريوس',
      progDescription: 'برنامج بكالوريوس شامل مدته {years} سنوات، مصمم بأسس نظرية رصينة وبحوث معملية وتدريب عملي متقدم.',
      duration: 'المدة المقررة',
      academicYears: '{years} سنوات دراسية',
      structure: 'الهيكل الفصلي',
      semesters: '{count} فصول دراسية',
      accreditationLabel: 'الاعتماد الأكاديمي',
      tamperProofLedger: 'سجل موثق ضد التلاعب',
      curriculumMatrix: 'الخطة الدراسية',
      portalApply: 'التقديم عبر البوابة',
      noProgramsUnderFaculty: 'لا توجد برامج مسجلة حالياً تحت هذه الكلية.',
      readyToBegin: 'هل أنت مستعد لبدء مسيرتك الأكاديمية مع {name}؟',
      readyToBeginDesc: 'قدم طلبك إلكترونياً، واطلع على خطط المقررات، وتحقق من القبول، أو سجل دخولك إلى بوابتك الطلابية.',
      signInStudent: 'تسجيل الدخول لبوابة الطالب',
      verifyGraduate: 'التحقق من وثائق الخريجين',
      modalCurriculum: 'تتبع هذه الخطة الدراسية للبكالوريوس مصفوفة أكاديمية مكثفة لمدة {years} سنوات ({semesters} فصلاً)، تؤهل الخريجين للتميز المهني والبحث العلمي والترخيص الوظيفي.',
      totalDuration: 'إجمالي مدة الدراسة',
      graduationSemesters: 'الفصول المطلوبة للتخرج',
      facultyChair: 'رئيس الكلية / العميد',
      degreeCert: 'اعتماد الشهادة الأكاديمية',
      nationalAccreditation: 'اعتماد وطني ورسمي',
      closeWindow: 'إغلاق النافذة',
      accessAdmissions: 'التقديم للقبول عبر البوابة'
    },
    footer: {
      systemDesc: 'نظام التشغيل الذكي للمؤسسات التعليمية الحديثة، لإدارة الكليات متعددة الفروع والمجالس الأكاديمية وسجلات الطلاب المعتمدة.',
      rights: 'جميع الحقوق الأكاديمية والمؤسسية محفوظة.',
      academicGov: 'الحوكمة الأكاديمية',
      complianceStandards: 'الامتثال والمعايير',
      hecAccred: 'اعتماد وزارة التعليم العالي بدرجة امتياز A+',
      isoSec: 'أمن معلومات معتمد وفق ISO 27001',
      tamperProofDossierFooter: 'سجل أكاديمي موثق ضد التلاعب',
      dataProtection: 'إطار حماية وخصوصية البيانات',
      product: 'النظام والخدمات',
      company: 'عن المؤسسة',
      about: 'نبذة عنا',
      careers: 'الوظائف والفرص',
      contact: 'اتصل بنا',
      legal: 'السياسات والشروط',
      pricing: 'الخطط والرسوم',
      updates: 'التحديثات الدورية'
    }
  },

  so: {
    nav: {
      centerOfExcellence: 'Hoyga Heerarka Sare ee Tacliinta',
      features: 'Astaamaha',
      academics: 'Kulliyadaha',
      governance: 'Hoggaanka',
      accreditation: 'Aqoonsiga',
      idLookup: 'Baadhitaanka ID',
      portalLogin: 'Galitaanka Nidaamka',
      login: 'Gal',
      studentRegistry: 'Diiwaanka Rasmiga ah ee Ardayda',
      lookup: 'Baadh',
      featuresAndInfra: 'Astaamaha & Kaabayaasha',
      academicCatalog: 'Kulliyadaha & Shahaadooyinka',
      govAndAdmin: 'Hoggaanka & Maamulka',
      accredAndStandards: 'Aqoonsiga & Heerarka Tayada',
      appearance: 'Muuqaalka',
      language: 'Luqadda',
      signInPortal: 'Galitaanka Xarunta Jaamacadda',
      backToOverview: 'Ku Laabo Bogga Hore ee Jaamacadda'
    },
    hero: {
      kickerYear: 'Nidaamka Casriga ah ee Waxbarashada Sare • Daabacaadda 2026',
      multiCampusReady: 'Diyaar u ah Xarumaha Badan',
      titleMain: 'Nidaamka xudunta u ah maamulka ',
      titleHighlight: 'waxbarashada sare ee casriga ah.',
      description: 'Isku xidhka diiwaanka ardayda, culayska shaqada macallimiinta, natiijooyinka imtixaannada ee tooska ah, anshaxa, iyo maaliyadda oo dhan hal meel oo sugan oo heer caalami ah.',
      portalSignIn: 'Galitaanka Bogga Jaamacadda',
      registryDossier: 'Diiwaanka: Aqoonsiga / ID',
      verifyRecord: 'Xaqiiji Diiwaanka',
      degreePrograms: 'Barnaamijyada Jaamacadda',
      activeStudents: 'Ardayda Firfircoon',
      verifiedEnrolled: 'Xaqiijisan & Diiwaangashan',
      academicFaculties: 'Kuliyadaha Waxbarashada',
      degreeDepartments: 'Waaxyaha Dibloomada',
      examSchedules: 'Jadwalka Imtixaannada',
      proctoredBoards: 'Guddiyada Kormeerka',
      securityLedger: 'Diiwaanka Amniga',
      cloudUptime: 'Kalsoonida Nidaamka',
      automatedGpa: 'Xisaabinta GPA-da Tooska ah',
      semesterClearance: '99.4% Gudbinta Simistarka',
      proctoredExamSec: 'Amniga Imtixaannada',
      tamperProofDossier: 'Dossier aan La Beddeli Karin',
      liveSystem: 'NIDAAMKU WAA FIRFIRCOON YAHAY'
    },
    features: {
      title: 'Qaab-dhismeed heer sare ah oo casri ah.',
      subtitle: 'Wax kasta oo aad ugu baahan tahay maamulka jaamacad casri ah oo degdeg iyo tayo leh.',
      items: [
        {
          title: 'Muddada Waxbarashada Ardayga',
          desc: 'Laga bilaabo diiwaangelinta ilaa qalin-jabinta, la soco buundo kasta, joogitaanka, iyo xog kasta si toos ah.'
        },
        {
          title: 'Maamulka Macallimiinta',
          desc: 'Si fudud u habeey jadwalka fasallada, mushaharka, iyo culayska maadooyinka macallimiinta.'
        },
        {
          title: 'Nidaamka Manhajka & Maadooyinka',
          desc: 'Naqshadee qaabka maadooyinka iyo shuruudaha horudhaca ah ee waxbarashada adigoo isticmaalaya qalab casri ah.'
        },
        {
          title: 'Xeerarka Oggolaanshaha & Amniga',
          desc: 'Xeerar iyo awoodo kala duwan oo loogu talagalay Maamulka Sare, Macallimiinta, Ardayda, iyo Xisaabiyeyaasha.'
        },
        {
          title: 'Xog-ururinta & Falanqaynta Sare',
          desc: 'Go’aanno xog ku salaysan ku gaadh xogta degdegga ah iyo warbixinnada tooska ah ee waxbarashada.'
        },
        {
          title: 'Adeeg Sugan oo Cloud ah',
          desc: 'Ka gal xogta jaamacadda meel kasta, adiga oo haysta ammaan buuxa oo aan marna go’ayn.'
        }
      ]
    },
    academicsPreview: {
      accreditedPrograms: 'Barnaamijyada Aqoonsan ee Tacliinta',
      certified: 'Shahaadaysan',
      titleDisciplines: 'Qaybaha Aqoonta & ',
      titlePathways: 'Waddooyinka Dibloomada',
      subtitle: 'Sahami manhajka jaamacadeed ee shahaadaysan, hoggaanka waaxyaha, iyo barnaamijyada 4-sano ee kulliyadaha oo dhan.',
      facultiesCount: 'Kulliyadood',
      degreesCount: 'Shahaadooyin',
      degreeCatalog: 'Buugga Dibloomoyinka',
      accreditedUnit: 'Kulliyad La Aqoonsan Yahay',
      dean: 'Hormuudka',
      degreeProgramsHeader: 'Barnaamijyada Kulliyadda',
      offerings: 'Barnaamijyo',
      yrs: 'Sano',
      admissionsOpen: 'Qoritaanka Waa Furan Yahay',
      viewCatalog: 'Eeg Buugga Buuxa',
      nationalCurriculum: 'Manhajka Qaranka ee Rasmiga ah & Qaab-dhismeedka',
      nationalCurriculumDesc: 'Barnaamij kasta wuxuu leeyahay saacado xisaabsan, imtixaanno la kormeero, iyo shahaadooyin sugan oo la xaqiijiyay.',
      accessCatalog: 'Gal Buugga Waxbarashada'
    },
    governance: {
      badge: 'Hoggaanka & Maamulka Sare',
      charterCompliant: 'Waafaqsan Xeerka Jaamacadda',
      heading: 'Golaha Sare ee Tacliinta & ',
      headingHighlight: 'Kormeerka Jaamacadda',
      subtitle: 'Guddi maamul oo hufan, kormeerayaal tacliimeed, iyo habraacyo maamul oo ilaalinaya tayada waxbarashada iyo heerka sare ee aqoonsiga.',
      pillars: [
        {
          title: 'Golaha Tacliinta',
          badge: 'Golaha Manhajka',
          desc: 'Wuxuu dib u eegaa shuruudaha qalin-jabinta, manhajka, heerarka imtixaannada, iyo xulashada macallimiinta.'
        },
        {
          title: 'Guddiga Wakiillada',
          badge: 'Guddiga Fulinta',
          desc: 'Wuxuu damaanad qaadaa maaliyadda jaamacadda, balaadhinta xarumaha, iyo shuruucda guud ee jaamacadda.'
        },
        {
          title: 'Xafiiska Diiwaangelinta',
          badge: 'Diiwaanka & Xogta',
          desc: 'Wuxuu maamulaa shahaadooyinka sugan, xogta ardayda, fasaxa qalin-jabinta, iyo xisaabinta buundooyinka GPA.'
        },
        {
          title: 'Tayada & Kormeerka',
          badge: 'Sugidda Tayada',
          desc: 'Wuxuu hubiyaa aqoonsiga Wasaaradda Waxbarashada Sare, ilaalinta xogta gaarka ah, iyo kormeerka joogtada ah.'
        }
      ],
      activeProtocol: 'Nidaamka Hoggaanka ee Firfircoon',
      zeroTrust: 'Diiwaanka Amniga Sare ee Shahaadooyinka',
      decentralizedIntegrity: 'Kalsoonida Guud ee Maamulka & Hoggaanka',
      ledgerDesc: 'Dhammaan beddelka buundooyinka iyo xaqiijinta maadooyinka waxay u baahan yihiin saxiixyo maamul oo ku qoran diiwaan aan la tirtiri karin.',
      auditTrace: 'Raadraaca Baadhitaanka',
      cryptoSeal: 'Amniga Cryptographic',
      multiRoleApproval: 'Ansixinta Hormuudka & Golaha',
      councilLogin: 'Galitaanka Macallimiinta & Golaha',
      publicVerification: 'Xaqiijinta Shahaadada Guud'
    },
    testimonials: {
      trustedTitle: 'Waxaa aaminsan jaamacadaha iyo xarumaha waxbarasho ee ugu horreeya.',
      trustedSubtitle: 'Ku biir boqolaal dugsiyo iyo jaamacado horumarsan oo kor u qaaday hab-sami u socodka shaqadooda iyagoo isticmaalaya EduBahsane.',
      bullets: [
        '98% dhimista culayska shaqada maamulka',
        'Nidaam sugan oo aan marna xogtu ku lumin',
        'Ka wareejin sahlan oo nidaamyadii hore ah',
        'Taageero farsamo oo joogto ah 24/7'
      ],
      q1: '"EduBahsane wuxuu gabi ahaanba beddelay sida aan u maareyno xogta ardayda iyo jadwalka macallimiinta. Aad buu u fudud yahay oo waxtar u leeyahay."',
      q1Author: 'Dr. Sahra Elmi Omer',
      q1Role: 'Hormuudka Hawlaha Guud',
      q2: '"Awoodda xog-ururinta iyo falanqayntu waa mid heer sare ah. Waxaan helnay aragti cad oo ku saabsan natiijooyinka ardayda kulliyad kasta."',
      q2Author: 'Dr. Axmed Cali Warsame',
      q2Role: 'Hormuudka Guud ee Jaamacadda'
    },
    cta: {
      kicker: 'Diyaar u ah Kulliyadaha & Xarumaha Badan',
      heading: 'Diyaar ma u tahay inaad casriyeyso maamulkaaga waxbarasho?',
      desc: 'Ku biir kulliyadaha iyo diiwaangeliyayaasha bixiya adeegyo hufan, imtixaanno sugan, iyo shahaadooyin la xaqiijiyay.',
      ssoBadge: 'SSO-da Jaamacadda',
      portalCardTitle: 'Bogga Macallimiinta & Ardayda',
      portalCardDesc: 'Galitaanka buundooyinka, jadwalka sanadka, xisaabaadka maaliyadda, iyo xogta sugan.',
      signInBtn: 'Gal Nidaamka',
      registryBadge: 'Diiwaanka Guud',
      registryCardTitle: 'Xaqiijinta Shahaadooyinka',
      registryCardDesc: 'Xaqiiji shahaadooyinka qalin-jabinta, diiwaanka ardayda, iyo GPA-da loo baahan yahay shaqooyinka.',
      verifyBtn: 'Xaqiiji Xogta Ardayga'
    },
    lookupModal: {
      title: 'Baadhitaanka Diiwaanka Ardayda',
      subtitle: 'Gali aqoonsiga ardayga (Student ID) si aad u hesho xogtiisa rasmiga ah.',
      placeholder: 'tusaale STU-2023-001',
      retrieveBtn: 'Soo Saara Xogta Ardayga',
      notFound: 'Aqoonsiga ardayga lagama helin diiwaanka jaamacadda.',
      activeBadge: 'FIRFIRCOON',
      exportBtn: 'Dhoofi',
      gpaIndex: 'Heerka GPA',
      activeLevel: 'Heerka Hadda',
      financialStatus: 'Xaaladda Maaliyadda',
      cleared: 'La Nadiifiyay',
      admittedYear: 'Sanadka La Qaatay',
      assessmentHistory: 'Taariikhda Imtixaannada',
      examPrefix: 'Imtixaanka #',
      noAssessments: 'Lama helin wax imtixaanno ah oo dhowaan la qabtay.',
      conductLedger: 'Diiwaanka Anshaxa & Dhaqanka',
      noConduct: 'Lama helin wax dhibaato anshaxeed ah oo la diiwaangeliyay.',
      goodStanding: 'Ardaygu wuxuu ku jiraa xaalad wanaagsan oo anshax leh.'
    },
    publicAcademics: {
      heroKicker: 'Buugga Manhajka Shahaadaysan • Sanad-dugsiyeedka 2026/2027',
      accredited: 'La Aqoonsan Yahay',
      titleFaculties: 'Kulliyadaha Waxbarashada & ',
      titleDegrees: 'Barnaamijyada Dibloomada',
      subtitle: 'Sahami takhasusaadka waxbarasho, hormuudka kulliyadaha, iyo shuruudaha qalin-jabinta ee sharciga ah.',
      searchPlaceholder: 'Ku raadi magaca dibloomada, kulliyadda, ama koodhka (tusaale CS, BBA)...',
      resetFilters: 'Dib u Deji Shaandhada',
      allFaculties: 'Dhammaan Kulliyadaha',
      totalFaculties: 'Wadarta Kulliyadaha',
      autonomousBoards: 'Guddiyo Madax-bannaan',
      degreeProgramsCount: 'Barnaamijyada Dibloomada',
      bachelorsMasters: 'Bakalooriyos & Mastaris',
      curriculumUnits: 'Maadooyinka Manhajka',
      accreditedModules: 'Qaybaha La Aqoonsan Yahay',
      accreditationGrade: 'Aqoonsiga Rasmiga ah',
      hecCertified: 'Shahaadada HEC',
      noMatchTitle: 'Lama helin Barnaamijyo U Dhigma',
      noMatchDesc: 'Ma helin barnaamij ku habboon "{query}". Fadlan hubi qoraalkaaga ama dib u deji shaandhada.',
      viewAllPrograms: 'Eeg Dhammaan Barnaamijyada',
      activeDivision: 'Qayb Firfircoon',
      deanLabel: 'Hormuudka: {name}',
      curriculumUnitsLabel: 'Maadooyinka: {count} Maaddo',
      offeredPrograms: 'Barnaamijyada La Bixiyo',
      degreesBadge: 'Shahaado',
      bachelorsDegree: 'Shahaadada Bakalooriyos',
      progDescription: 'Barnaamij 4-sano ah oo dhammaystiran, leh cilmi-baaris shaybaar, iyo khibrad dhab ah oo shaqo.',
      duration: 'Muddada',
      academicYears: '{years} Sano oo Waxbarasho ah',
      structure: 'Qaab-dhismeedka',
      semesters: '{count} Simistar',
      accreditationLabel: 'Aqoonsiga',
      tamperProofLedger: 'Diiwaan Sugan',
      curriculumMatrix: 'Jadwalka Manhajka',
      portalApply: 'Ka Dalbo Bogga',
      noProgramsUnderFaculty: 'Hadda ma jiraan barnaamijyo ka diiwaangashan kulliyaddan.',
      readyToBegin: 'Diyaar ma u tahay inaad bilowdo waxbarashadaada {name}?',
      readyToBeginDesc: 'Gudbi codsigaaga internet-ka, dib u eeg maadooyinka, xaqiiji diiwaangelinta, ama gal boggaaga gaarka ah.',
      signInStudent: 'Gal Bogga Ardayda',
      verifyGraduate: 'Xaqiiji Shahaadada Qalin-jabinta',
      modalCurriculum: 'Manhajkan wuxuu qaadanayaa {years} sano ({semesters} simistar), isaga oo ardayda u diyaarinaya hoggaamin iyo aqoon heer sare ah.',
      totalDuration: 'Wadarta Muddada',
      graduationSemesters: 'Simistarrada Qalin-jabinta',
      facultyChair: 'Hormuudka Kulliyadda',
      degreeCert: 'Shahaadada Dibloomada',
      nationalAccreditation: 'Aqoonsi Qaran',
      closeWindow: 'Xidh Daaqadda',
      accessAdmissions: 'Ka Codso Qaybta Qoraalka'
    },
    footer: {
      systemDesc: 'Nidaamka cusub ee maamulka jaamacadaha casriga ah, oo xaqiijinaya tayada, imtixaannada, iyo xogta sugan.',
      rights: 'Dhammaan xuquuqda waa la dhowray.',
      academicGov: 'Hoggaanka Tacliinta',
      complianceStandards: 'Heerarka & Shuruucda',
      hecAccred: 'Aqoonsiga HEC Heerka A+',
      isoSec: 'Amniga Shahaadaysan ee ISO 27001',
      tamperProofDossierFooter: 'Diiwaan aan La Beddeli Karin',
      dataProtection: 'Habka Ilaalinta Xogta',
      product: 'Adeegyada',
      company: 'Hay’adda',
      about: 'Naga Saabsan',
      careers: 'Shaqooyinka',
      contact: 'Nala Soo Xiriir',
      legal: 'Shuruucda & Xeerarka',
      pricing: 'Qiimaha',
      updates: 'Wararkii U Dambeeyay'
    }
  },

  en: {
    nav: {
      centerOfExcellence: 'Center of Academic Excellence',
      features: 'Features',
      academics: 'Academics',
      governance: 'Governance',
      accreditation: 'Accreditation',
      idLookup: 'ID Lookup',
      portalLogin: 'Portal Login',
      login: 'Login',
      studentRegistry: 'Student Credential Registry',
      lookup: 'Lookup',
      featuresAndInfra: 'Features & Infrastructure',
      academicCatalog: 'Academic Catalog & Degrees',
      govAndAdmin: 'Governance & Administration',
      accredAndStandards: 'Accreditation & Standards',
      appearance: 'Appearance',
      language: 'Language',
      signInPortal: 'Sign In to Institutional Portal',
      backToOverview: 'Back to Campus Overview'
    },
    hero: {
      kickerYear: 'Next-Gen Higher Education OS • 2026 Release',
      multiCampusReady: 'Multi-Campus Ready',
      titleMain: 'The central operating intelligence for ',
      titleHighlight: 'modern higher education.',
      description: 'Coordinate student records, faculty workloads, automated semester matrices, behavioral registries, and institutional bursary ledgers with unified, role-governed precision.',
      portalSignIn: 'University Portal Sign In',
      registryDossier: 'Registry: Dossier / ID',
      verifyRecord: 'Verify Record',
      degreePrograms: 'Degree Programs',
      activeStudents: 'Active Students',
      verifiedEnrolled: 'Verified & Enrolled',
      academicFaculties: 'Academic Faculties',
      degreeDepartments: 'Degree Departments',
      examSchedules: 'Exam Schedules',
      proctoredBoards: 'Proctored Boards',
      securityLedger: 'Security Ledger',
      cloudUptime: 'Cloud Uptime Verified',
      automatedGpa: 'Automated GPA Matrix',
      semesterClearance: '99.4% Semester Clearance',
      proctoredExamSec: 'Proctored Exam Security',
      tamperProofDossier: 'Tamper-Proof Dossier',
      liveSystem: 'LIVE SYSTEM RUNNING'
    },
    features: {
      title: 'Enterprise-grade architecture.',
      subtitle: 'Everything you need to run a modern educational institution, engineered for scale and speed.',
      items: [
        {
          title: 'Student Life Cycle',
          desc: 'From enrollment to graduation, track every metric, grade, and interaction in real-time.'
        },
        {
          title: 'Faculty Management',
          desc: 'Automate scheduling, payroll, and academic workload distribution effortlessly.'
        },
        {
          title: 'Curriculum Engine',
          desc: 'Design complex course structures and manage prerequisites with visual tools.'
        },
        {
          title: 'Role-Based Access',
          desc: 'Granular permissions for Admins, Faculty, Students, and Bursars.'
        },
        {
          title: 'Advanced Analytics',
          desc: 'Make data-driven decisions with real-time performance dashboards and reporting.'
        },
        {
          title: 'Cloud Native',
          desc: 'Access your campus from anywhere, with military-grade security and zero downtime.'
        }
      ]
    },
    academicsPreview: {
      accreditedPrograms: 'Accredited Academic Programs',
      certified: 'Certified',
      titleDisciplines: 'Academic Disciplines & ',
      titlePathways: 'Degree Pathways',
      subtitle: 'Explore certified university curricula, department leadership, and comprehensive 4-year degree tracks across all accredited faculties.',
      facultiesCount: 'Faculties',
      degreesCount: 'Degrees',
      degreeCatalog: 'Degree Catalog',
      accreditedUnit: 'Accredited Unit',
      dean: 'Dean',
      degreeProgramsHeader: 'Degree Programs',
      offerings: 'Offerings',
      yrs: 'Yrs',
      admissionsOpen: 'Admissions Open',
      viewCatalog: 'View Catalog',
      nationalCurriculum: 'Official National Curriculum & Prerequisite Structure',
      nationalCurriculumDesc: 'Every program includes structured credit distributions, proctored examinations, and tamper-evident student transcripts.',
      accessCatalog: 'Access Academic Catalog'
    },
    governance: {
      badge: 'Institutional Governance & Administration',
      charterCompliant: 'Charter Compliant',
      heading: 'Academic Senate, Councils & ',
      headingHighlight: 'Institutional Oversight',
      subtitle: 'Transparent governance bodies, faculty senate committees, and multi-tier administrative protocols safeguarding academic rigor, institutional ethics, and accredited excellence.',
      pillars: [
        {
          title: 'Academic Senate',
          badge: 'Curricular Council',
          desc: 'Reviews degree prerequisites, syllabi conformity, exam standards, and faculty academic appointments.'
        },
        {
          title: 'Board of Trustees',
          badge: 'Executive Board',
          desc: 'Guarantees institutional fiscal health, multi-campus expansion charters, and university policy bylaws.'
        },
        {
          title: 'Registrar Office',
          badge: 'Records & Dossiers',
          desc: 'Administers tamper-evident transcripts, student dossiers, graduation clearances, and GPA calculations.'
        },
        {
          title: 'Compliance & Audit',
          badge: 'Quality Assurance',
          desc: 'Ensures national Ministry of Education accreditation, privacy mandates, and periodic institutional audits.'
        }
      ],
      activeProtocol: 'Active Governance Protocol',
      zeroTrust: 'Zero-Trust Academic Ledger',
      decentralizedIntegrity: 'Decentralized Institutional Integrity & Role Governance',
      ledgerDesc: 'All grade modifications, course certifications, and enrollment credentials require multi-factor administrative signatures logged with unalterable audit trails.',
      auditTrace: 'Audit Traceability',
      cryptoSeal: 'Cryptographic Sealing',
      multiRoleApproval: 'Senate & Dean Approval',
      councilLogin: 'Faculty & Council Login',
      publicVerification: 'Public Credential Verification'
    },
    testimonials: {
      trustedTitle: 'Trusted by leading institutions globally.',
      trustedSubtitle: 'Join hundreds of progressive schools and universities that have transformed their operational efficiency with EduBahsane.',
      bullets: [
        '98% reduction in administrative overhead',
        'Zero data loss architecture',
        'Seamless legacy system migration',
        '24/7 priority enterprise support'
      ],
      q1: '"EduBahsane completely revolutionized how we handle student records and faculty scheduling. It\'s incredibly intuitive."',
      q1Author: 'Dr. Sahra Elmi Omer',
      q1Role: 'Dean of Operations',
      q2: '"The analytics capabilities are outstanding. We finally have a clear view of academic performance across all departments."',
      q2Author: 'Dr. Ahmed Ali Warsame',
      q2Role: 'University Provost'
    },
    cta: {
      kicker: 'Collegiate & Multi-Campus Deployment',
      heading: 'Ready to modernize your academic administration?',
      desc: 'Join leading academic faculties and registrars delivering seamless admissions, proctored examinations, and tamper-evident student records.',
      ssoBadge: 'Institutional SSO',
      portalCardTitle: 'Faculty & Student Portal',
      portalCardDesc: 'Access grade submission, academic calendars, fee statements, and secure role-based workspaces.',
      signInBtn: 'Sign In to System',
      registryBadge: 'Public Registry',
      registryCardTitle: 'Credential Verification',
      registryCardDesc: 'Verify certified diplomas, enrollment records, and active GPA dossiers for sponsors and employers.',
      verifyBtn: 'Verify Student Record'
    },
    lookupModal: {
      title: 'Student Registry Lookup',
      subtitle: 'Enter a valid Student ID to access the certified educational dossier.',
      placeholder: 'e.g. STU-2023-001',
      retrieveBtn: 'Retrieve Dossier',
      notFound: 'Student ID not found in the registry.',
      activeBadge: 'ACTIVE',
      exportBtn: 'Export',
      gpaIndex: 'GPA Index',
      activeLevel: 'Active Level',
      financialStatus: 'Financial Status',
      cleared: 'Cleared',
      admittedYear: 'Admitted Year',
      assessmentHistory: 'Assessment History',
      examPrefix: 'Exam #',
      noAssessments: 'No recent assessment records found.',
      conductLedger: 'Behavioral Conduct Ledger',
      noConduct: 'No behavioral incidents logged.',
      goodStanding: 'Student maintains good standing.'
    },
    publicAcademics: {
      heroKicker: 'Certified Curriculum Directory • 2026/2027 Academic Year',
      accredited: 'Accredited',
      titleFaculties: 'Academic Faculties & ',
      titleDegrees: 'Degree Programs',
      subtitle: 'Explore certified degree disciplines, department faculty chairmanships, and structured graduation requirements approved under the national academic standard.',
      searchPlaceholder: 'Search by degree title, faculty, or code (e.g. Computer Science, CS, BBA)...',
      resetFilters: 'Reset Filters',
      allFaculties: 'All Faculties',
      totalFaculties: 'Total Faculties',
      autonomousBoards: 'Autonomous Boards',
      degreeProgramsCount: 'Degree Programs',
      bachelorsMasters: 'Bachelors & Masters',
      curriculumUnits: 'Curriculum Units',
      accreditedModules: 'Accredited Modules',
      accreditationGrade: 'Accreditation',
      hecCertified: 'HEC Certified',
      noMatchTitle: 'No Matching Degree Programs',
      noMatchDesc: 'We couldn\'t find any programs matching "{query}". Please check your spelling or reset the faculty filters.',
      viewAllPrograms: 'View All Programs',
      activeDivision: 'Active Division',
      deanLabel: 'Dean: {name}',
      curriculumUnitsLabel: 'Curriculum Units: {count} Subjects',
      offeredPrograms: 'Offered Programs',
      degreesBadge: 'Degrees',
      bachelorsDegree: 'Bachelor\'s Degree',
      progDescription: 'A comprehensive {years}-year undergraduate curriculum designed with rigorous theoretical grounding, laboratory research, and practical industrial exposure.',
      duration: 'Duration',
      academicYears: '{years} Academic Years',
      structure: 'Structure',
      semesters: '{count} Semesters',
      accreditationLabel: 'Accreditation',
      tamperProofLedger: 'Tamper-Proof Ledger',
      curriculumMatrix: 'Curriculum Matrix',
      portalApply: 'Portal Apply',
      noProgramsUnderFaculty: 'No active degree programs currently enrolled under this faculty board.',
      readyToBegin: 'Ready to begin your academic journey with {name}?',
      readyToBeginDesc: 'Submit online applications, review course syllabi, verify enrollment clearances, or sign in to your departmental student workspace.',
      signInStudent: 'Sign In to Student Portal',
      verifyGraduate: 'Verify Graduate Record',
      modalCurriculum: 'This bachelor\'s curriculum follows a rigorous {years}-year matrix ({semesters} semesters), preparing candidates for industry leadership, scientific research, and professional licensure.',
      totalDuration: 'Total Duration',
      graduationSemesters: 'Graduation Semesters',
      facultyChair: 'Faculty Chair / Dean',
      degreeCert: 'Degree Certification',
      nationalAccreditation: 'National Accreditation',
      closeWindow: 'Close Window',
      accessAdmissions: 'Access Admissions via Portal'
    },
    footer: {
      systemDesc: 'Next-generation operating system for modern educational institutions, accrediting multi-campus faculties, academic boards, and tamper-evident student registries.',
      rights: 'All institutional rights reserved.',
      academicGov: 'Academic Governance',
      complianceStandards: 'Compliance & Standards',
      hecAccred: 'HEC Accreditation Grade A+',
      isoSec: 'ISO 27001 Certified Security',
      tamperProofDossierFooter: 'Tamper-Proof Dossier Ledger',
      dataProtection: 'Data Protection Framework',
      product: 'Product',
      company: 'Company',
      about: 'About',
      careers: 'Careers',
      contact: 'Contact',
      legal: 'Legal',
      pricing: 'Pricing',
      updates: 'Updates'
    }
  },

  am: {
    // Fallback/localized Amharic
    nav: {
      centerOfExcellence: 'የአካዳሚክ ልህቀት ማዕከል',
      features: 'ባህሪያት',
      academics: 'የትምህርት ክፍሎች',
      governance: 'አመራር እና አስተዳደር',
      accreditation: 'እውቅና',
      idLookup: 'መታወቂያ ፍለጋ',
      portalLogin: 'የመግቢያ ፖርታል',
      login: 'ግባ',
      studentRegistry: 'የተማሪዎች መረጃ መዝገብ',
      lookup: 'ፈልግ',
      featuresAndInfra: 'ባህሪያት እና መዋቅር',
      academicCatalog: 'የትምህርት ካታሎግ',
      govAndAdmin: 'አመራር እና አስተዳደር',
      accredAndStandards: 'እውቅና እና ደረጃዎች',
      appearance: 'ገጽታ',
      language: 'ቋንቋ',
      signInPortal: 'ወደ ፖርታል ይግቡ',
      backToOverview: 'ወደ ዋናው ገጽ ይመለሱ'
    },
    hero: {
      kickerYear: 'ቀጣዩ ትውልድ የከፍተኛ ትምህርት ሲስተም • 2026',
      multiCampusReady: 'ለበርካታ ካምፓሶች ዝግጁ',
      titleMain: 'ለዘመናዊ ከፍተኛ ትምህርት ',
      titleHighlight: 'ማዕከላዊ ኦፕሬቲንግ ሲስተም።',
      description: 'የተማሪ መዝገቦችን፣ የመምህራን የሥራ ጫናን፣ አውቶሜትድ ሴሚስተር ማትሪክስ እና የፋይናንስ መዝገቦችን በአስተማማኝ ሁኔታ ያቀናብሩ።',
      portalSignIn: 'ወደ ዩኒቨርሲቲ ፖርታል ይግቡ',
      registryDossier: 'መዝገብ፡ መታወቂያ / ID',
      verifyRecord: 'መረጃ ያረጋግጡ',
      degreePrograms: 'የትምህርት ፕሮግራሞች',
      activeStudents: 'ንቁ ተማሪዎች',
      verifiedEnrolled: 'የተመዘገቡ ተማሪዎች',
      academicFaculties: 'ፋኩልቲዎች',
      degreeDepartments: 'የትምህርት ክፍሎች',
      examSchedules: 'የፈተና መርሃ ግብሮች',
      proctoredBoards: 'የተፈተኑ ቦርዶች',
      securityLedger: 'የደህንነት መዝገብ',
      cloudUptime: 'የክላውድ ዝግጁነት',
      automatedGpa: 'አውቶሜትድ GPA ማትሪክስ',
      semesterClearance: '99.4% የሴሚስተር ፈቃድ',
      proctoredExamSec: 'የፈተና ደህንነት',
      tamperProofDossier: 'የተጠበቀ የተማሪ ፋይል',
      liveSystem: 'ሲስተሙ እየሰራ ነው'
    },
    features: {
      title: 'የኢንተርፕራይዝ ደረጃ ስነ-ህንፃ።',
      subtitle: 'ዘመናዊ የትምህርት ተቋም ለማካሄድ የሚያስፈልግዎ ነገር ሁሉ፣ ለፍጥነት እና ለደህንነት የተሰራ።',
      items: [
        {
          title: 'የተማሪ የትምህርት ዑደት',
          desc: 'ከተመዘገቡበት ጊዜ አንስቶ እስከ ምረቃ ድረስ ሁሉንም ደረጃዎች እና ውጤቶች በቀጥታ ይከታተሉ።'
        },
        {
          title: 'የመምህራን አስተዳደር',
          desc: 'መርሃግብርን፣ የደመወዝ ክፍያን እና የአካዳሚክ የስራ ጫናን በቀላሉ ያቀናብሩ።'
        },
        {
          title: 'የስርዓተ ትምህርት ሞተር',
          desc: 'ውስብስብ የኮርስ መዋቅሮችን እና ቅድመ-ሁኔታዎችን በቀላሉ ይንደፉ።'
        },
        {
          title: 'ሚና-ተኮር ፈቃድ',
          desc: 'ለአስተዳዳሪዎች፣ ለመምህራን እና ለተማሪዎች የተለየ እና ጥብቅ የፍቃድ ደረጃዎች።'
        },
        {
          title: 'የላቀ ትንታኔ',
          desc: 'በቅጽበታዊ የአፈጻጸም ዳሽቦርዶች በመረጃ ላይ የተመሰረተ ውሳኔ ያድርጉ።'
        },
        {
          title: 'ክላውድ ላይ የተመሰረተ',
          desc: 'ካምፓስዎን ከየትኛውም ቦታ ሆነው በከፍተኛ ደህንነት ያግኙ።'
        }
      ]
    },
    academicsPreview: {
      accreditedPrograms: 'እውቅና ያላቸው ፕሮግራሞች',
      certified: 'የተረጋገጠ',
      titleDisciplines: 'የትምህርት ዘርፎች እና ',
      titlePathways: 'የዲግሪ መንገዶች',
      subtitle: 'እውቅና ያላቸው የዩኒቨርሲቲ ሥርዓተ-ትምህርቶችን እና የ4 ዓመት የዲግሪ መስመሮችን ያስሱ።',
      facultiesCount: 'ፋኩልቲዎች',
      degreesCount: 'ዲግሪዎች',
      degreeCatalog: 'የትምህርት ካታሎግ',
      accreditedUnit: 'እውቅና ያለው ክፍል',
      dean: 'ዲን',
      degreeProgramsHeader: 'የትምህርት ፕሮግራሞች',
      offerings: 'ፕሮግራሞች',
      yrs: 'ዓመታት',
      admissionsOpen: 'ምዝገባ ክፍት ነው',
      viewCatalog: 'ሙሉ ካታሎግ ይመልከቱ',
      nationalCurriculum: 'ይፋዊ ብሄራዊ ስርዓተ-ትምህርት',
      nationalCurriculumDesc: 'እያንዳንዱ ፕሮግራም የተዋቀረ የክሬዲት ክፍፍል እና ጥብቅ ፈተናዎችን ያካትታል።',
      accessCatalog: 'ካታሎግ ይመልከቱ'
    },
    governance: {
      badge: 'አመራር እና አስተዳደር',
      charterCompliant: 'ከደንብ ጋር የሚስማማ',
      heading: 'የአካዳሚክ ሴኔት እና ',
      headingHighlight: 'ተቋማዊ ቁጥጥር',
      subtitle: 'ግልጽ የአስተዳደር አካላት እና አካዳሚክ ልህቀትን የሚጠብቁ የአስተዳደር ፕሮቶኮሎች።',
      pillars: [
        {
          title: 'አካዳሚክ ሴኔት',
          badge: 'የትምህርት ምክር ቤት',
          desc: 'የዲግሪ ቅድመ ሁኔታዎችን፣ የፈተና ደረጃዎችን እና የመምህራን ሹመቶችን ይገመግማል።'
        },
        {
          title: 'የአስተዳዳሪዎች ቦርድ',
          badge: 'ስራ አስፈፃሚ ቦርድ',
          desc: 'የተቋሙን የፋይናንስ ጤንነት እና የፖሊሲ ደንቦችን ያረጋግጣል።'
        },
        {
          title: 'ሬጅስትራር ቢሮ',
          badge: 'መዛግብት',
          desc: 'የተማሪ ፋይሎችን፣ የምረቃ ፈቃዶችን እና የGPA ስሌቶችን ያስተዳድራል።'
        },
        {
          title: 'የጥራት ማረጋገጫ',
          badge: 'ቁጥጥር',
          desc: 'የትምህርት ሚኒስቴር እውቅናን እና የተቋማዊ ኦዲቶችን ያረጋግጣል።'
        }
      ],
      activeProtocol: 'ንቁ የአስተዳደር ፕሮቶኮል',
      zeroTrust: 'የደህንነት መዝገብ',
      decentralizedIntegrity: 'ተቋማዊ ታማኝነት እና አመራር',
      ledgerDesc: 'ሁሉም የውጤት ማሻሻያዎች እና የምዝገባ መረጃዎች በአስተማማኝ የኦዲት መዝገብ ውስጥ ይመዘገባሉ።',
      auditTrace: 'የኦዲት ክትትል',
      cryptoSeal: 'የተመሰጠረ ደህንነት',
      multiRoleApproval: 'የዲን እና የሴኔት ማረጋገጫ',
      councilLogin: 'የመምህራን እና የምክር ቤት መግቢያ',
      publicVerification: 'የምስክር ወረቀት ማረጋገጫ'
    },
    testimonials: {
      trustedTitle: 'በዓለም ዙሪያ ባሉ ግንባር ቀደም ተቋማት የታመነ።',
      trustedSubtitle: 'በEduBahsane የስራ ቅልጥፍናቸውን ካሳደጉ በመቶዎች ከሚቆጠሩ ተቋማት ጋር ይቀላቀሉ።',
      bullets: [
        'የአስተዳደር ጫናን 98% መቀነስ',
        'የመረጃ መጥፋት የሌለበት መዋቅር',
        'ቀላል የስርዓት ዝውውር',
        '24/7 የቴክኒክ ድጋፍ'
      ],
      q1: '"EduBahsane የተማሪ መዝገቦችን እና የመምህራን የጊዜ ሰሌዳን የምናስተዳድርበትን መንገድ ሙሉ በሙሉ ቀይሮታል።"',
      q1Author: 'ዶ/ር ሳህራ ኢልሚ ዑመር',
      q1Role: 'የአሰራር ዲን',
      q2: '"የትንታኔ ችሎታዎች እጅግ የላቁ ናቸው። በሁሉም ክፍሎች ውስጥ ያለውን የትምህርት አፈፃፀም ግልፅ እይታ አግኝተናል።"',
      q2Author: 'ዶ/ር አህመድ አሊ ዋርሳሜ',
      q2Role: 'የዩኒቨርሲቲው ፕሮቮስት'
    },
    cta: {
      kicker: 'ለበርካታ ካምፓሶች ዝግጁ',
      heading: 'የትምህርት አስተዳደርዎን ለማዘመን ዝግጁ ነዎት?',
      desc: 'ምዝገባን፣ ፈተናዎችን እና የተማሪ መዝገቦችን በዘመናዊ መንገድ የሚያስተዳድሩ ተቋማትን ይቀላቀሉ።',
      ssoBadge: 'የተቋሙ SSO',
      portalCardTitle: 'የመምህራን እና የተማሪዎች ፖርታል',
      portalCardDesc: 'የውጤት ማስገቢያ፣ የትምህርት ቀን መቁጠሪያ እና ክፍያዎችን ያግኙ።',
      signInBtn: 'ወደ ስርዓቱ ይግቡ',
      registryBadge: 'ይፋዊ መዝገብ',
      registryCardTitle: 'የምስክር ወረቀት ማረጋገጫ',
      registryCardDesc: 'የተመረቁ ተማሪዎችን ዲፕሎማ እና የትምህርት መረጃ ያረጋግጡ።',
      verifyBtn: 'የተማሪ መረጃ ያረጋግጡ'
    },
    lookupModal: {
      title: 'የተማሪዎች መዝገብ ፍለጋ',
      subtitle: 'የተረጋገጠውን የትምህርት ፋይል ለማግኘት የተማሪ መታወቂያ ያስገቡ።',
      placeholder: 'ምሳሌ፡ STU-2023-001',
      retrieveBtn: 'መረጃ አውጣ',
      notFound: 'የተማሪው መታወቂያ በመዝገቡ ውስጥ አልተገኘም።',
      activeBadge: 'ንቁ',
      exportBtn: 'ላክ (Export)',
      gpaIndex: 'GPA ማውጫ',
      activeLevel: 'አሁን ያለበት ደረጃ',
      financialStatus: 'የፋይናንስ ሁኔታ',
      cleared: 'የተጠናቀቀ',
      admittedYear: 'የተመዘገበበት ዓመት',
      assessmentHistory: 'የፈተና ታሪክ',
      examPrefix: 'ፈተና #',
      noAssessments: 'ምንም የፈተና መዝገብ አልተገኘም።',
      conductLedger: 'የስነ-ምግባር መዝገብ',
      noConduct: 'ምንም የስነ-ምግባር ግድፈት አልተመዘገበም።',
      goodStanding: 'ተማሪው በጥሩ ሁኔታ ላይ ይገኛል።'
    },
    publicAcademics: {
      heroKicker: 'የተረጋገጠ የስርዓተ-ትምህርት ማውጫ • 2026/2027',
      accredited: 'እውቅና ያለው',
      titleFaculties: 'ፋኩልቲዎች እና ',
      titleDegrees: 'የትምህርት ፕሮግራሞች',
      subtitle: 'እውቅና ያላቸው የዲግሪ ዘርፎችን፣ የፋኩልቲ አመራሮችን እና የምረቃ መስፈርቶችን ያስሱ።',
      searchPlaceholder: 'በዲግሪ፣ በፋኩልቲ ወይም በኮድ ይፈልጉ (ምሳሌ CS, BBA)...',
      resetFilters: 'ማጣሪያውን ዳግም አስጀምር',
      allFaculties: 'ሁሉም ፋኩልቲዎች',
      totalFaculties: 'ጠቅላላ ፋኩልቲዎች',
      autonomousBoards: 'ራሳቸውን የቻሉ ቦርዶች',
      degreeProgramsCount: 'የትምህርት ፕሮግራሞች',
      bachelorsMasters: 'የመጀመሪያ እና የሁለተኛ ዲግሪ',
      curriculumUnits: 'የትምህርት ሞጁሎች',
      accreditedModules: 'እውቅና ያላቸው ሞጁሎች',
      accreditationGrade: 'እውቅና ደረጃ',
      hecCertified: 'በHEC የተረጋገጠ',
      noMatchTitle: 'ምንም ተዛማጅ ፕሮግራም አልተገኘም',
      noMatchDesc: 'ከ "{query}" ጋር የሚዛመድ ፕሮግራም ማግኘት አልቻልንም። እባክዎ ፊደላትን ያረጋግጡ።',
      viewAllPrograms: 'ሁሉንም ፕሮግራሞች ይመልከቱ',
      activeDivision: 'ንቁ የትምህርት ክፍል',
      deanLabel: 'ዲን፡ {name}',
      curriculumUnitsLabel: 'የኮርስ ክፍሎች፡ {count}',
      offeredPrograms: 'የሚሰጡ ፕሮግራሞች',
      degreesBadge: 'ዲግሪዎች',
      bachelorsDegree: 'የመጀመሪያ ዲግሪ',
      progDescription: 'የንድፈ ሃሳብ እና የላብራቶሪ ምርምርን ያካተተ አጠቃላይ የ{years} ዓመታት የቅድመ ምረቃ ስርዓተ-ትምህርት።',
      duration: 'የቆይታ ጊዜ',
      academicYears: '{years} የትምህርት ዓመታት',
      structure: 'መዋቅር',
      semesters: '{count} ሴሚስተሮች',
      accreditationLabel: 'እውቅና',
      tamperProofLedger: 'የተጠበቀ መዝገብ',
      curriculumMatrix: 'የስርዓተ-ትምህርት ማትሪክስ',
      portalApply: 'በፖርታል ያመልክቱ',
      noProgramsUnderFaculty: 'በዚህ ፋኩልቲ ስር የተመዘገበ ንቁ ፕሮግራም የለም።',
      readyToBegin: 'ከ{name} ጋር የትምህርት ጉዞዎን ለመጀመር ዝግጁ ነዎት?',
      readyToBeginDesc: 'የመስመር ላይ ማመልከቻዎችን ያስገቡ፣ የኮርስ ይዘቶችን ይገምግሙ ወይም ወደ ፖርታልዎ ይግቡ።',
      signInStudent: 'ወደ ተማሪ ፖርታል ይግቡ',
      verifyGraduate: 'የተመራቂዎችን መረጃ ያረጋግጡ',
      modalCurriculum: 'ይህ የመጀመሪያ ዲግሪ ስርአተ ትምህርት ተማሪዎችን ለስራ እና ለሳይንሳዊ ምርምር የሚያዘጋጅ የ{years} ዓመታት ማትሪክስ ይከተላል።',
      totalDuration: 'ጠቅላላ ቆይታ',
      graduationSemesters: 'ለምረቃ የሚያስፈልጉ ሴሚስተሮች',
      facultyChair: 'የፋኩልቲ ኃላፊ / ዲን',
      degreeCert: 'የዲግሪ ማረጋገጫ',
      nationalAccreditation: 'ብሔራዊ እውቅና',
      closeWindow: 'መስኮቱን ዝጋ',
      accessAdmissions: 'በፖርታል በኩል ምዝገባ ያግኙ'
    },
    footer: {
      systemDesc: 'ለዘመናዊ የትምህርት ተቋማት የተሰራ ቀጣዩ ትውልድ የአሰራር ስርዓት።',
      rights: 'መብቱ በህግ የተጠበቀ ነው።',
      academicGov: 'የትምህርት አመራር',
      complianceStandards: 'ደረጃዎች እና ደንቦች',
      hecAccred: 'የከፍተኛ ትምህርት እውቅና ደረጃ A+',
      isoSec: 'ISO 27001 የተረጋገጠ ደህንነት',
      tamperProofDossierFooter: 'የተጠበቀ የተማሪ ፋይል',
      dataProtection: 'የመረጃ ጥበቃ ማዕቀፍ',
      product: 'ምርት',
      company: 'ድርጅት',
      about: 'ስለ እኛ',
      careers: 'ስራዎች',
      contact: 'አግኙን',
      legal: 'ህጋዊ',
      pricing: 'ዋጋ',
      updates: 'ዝማኔዎች'
    }
  }
};

export const getPublicTranslations = (lang?: AppTheme['language']): PublicTranslations => {
  const selectedLang = lang && PUBLIC_TRANSLATIONS[lang] ? lang : 'en';
  return PUBLIC_TRANSLATIONS[selectedLang];
};
