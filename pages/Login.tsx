import React, { useState, useEffect } from 'react';
import { useData } from '../services/dataService';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  ArrowRight, 
  AlertCircle,
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
  Headphones,
  Sparkles,
  Activity,
  Globe,
  Award,
  Stethoscope,
  HeartPulse
} from 'lucide-react';
import { LanguageSelector } from '../components/LanguageSelector';
import { ThemeDropdown } from '../components/ThemeDropdown';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { getUniversityDisplayName } from '../types';

interface LoginProps {
  onBack?: () => void;
}

// Direct local asset for requested photo: "a woman in a white shirt holding a stethoscope"
const PRIMARY_DOCTOR_IMAGE = "/assets/doctor-female-stethoscope.jpg";

export const Login: React.FC<LoginProps> = ({ onBack }) => {
  const { login, theme, universityInfo } = useData();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isDesktopView, setIsDesktopView] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e: MediaQueryListEvent) => setIsDesktopView(e.matches);
    setIsDesktopView(mql.matches);
    try {
      mql.addEventListener('change', handleChange);
    } catch {
      try {
        mql.addListener(handleChange);
      } catch {}
    }
    return () => {
      try {
        mql.removeEventListener('change', handleChange);
      } catch {
        try {
          mql.removeListener(handleChange);
        } catch {}
      }
    };
  }, []);

  const institutionName = getUniversityDisplayName(universityInfo, theme.language) || 'Mam Medical Consultancy';
  const institutionLogo = universityInfo?.logoUrl?.trim() || null;
  const primaryColor = theme.primaryColor || '#1e40af';

  const lang = theme.language || 'so';
  const isRTL = lang === 'ar';

  const t = {
    so: {
      backHome: 'Ku noqo Bogga Hore',
      portalTitle: 'Xarunta Maamulka Caafimaadka & Adeegga Bukaanka',
      subTitle: 'Nidaamka Isku-dhafan ee Caafimaadka Medi-Bridge Enterprise',
      institutionDesc: 'Medi-Bridge Enterprise waa nidaam caafimaad oo isku xidha diiwaanka bukaannada, ballamaha dhakhaatiirta takhasuska ah, turjubaannada caafimaadka, iyo jawaabaha shaybaarka.',
      accessBadge: 'Albaabka Caafimaadka ee Rasmiga ah',
      signInTitle: 'Ku Soo Dhowow Medi-Bridge',
      signInDesc: 'Fadlan geli aqoonsigaaga rasmiga ah ee shaqaalaha caafimaadka si aad u gasho diiwaanka iyo adeegyada bukaan-socodka.',
      quickDemo: 'Dooro Aqoonsi Tijaabo:',
      adminRole: 'Maamule Guud (Admin)',
      registrarRole: 'Madaxa Caafimaadka (CMO)',
      usernameLabel: 'Magaca Isticmaalaha (Username)',
      usernamePlaceholder: 'Geli magacaaga isticmaalaha (tusaale: admin)',
      passwordLabel: 'Furaha Sirta ah (Password)',
      passwordPlaceholder: 'Geli furahaaga sirta ah',
      showPass: 'Muuji furaha',
      hidePass: 'Qari furaha',
      rememberMe: 'I xasuuso qalabkan caafimaadka',
      forgotPass: 'Ma illowday furahaagii?',
      loginBtn: 'Sign In',
      authenticating: 'Waa la xaqiijinayaa...',
      restrictedNotice: 'PHI HIPAA-Compliant Medical Security Active',
      supportTitle: 'Taageerada Farsamada Caafimaadka (IT Desk)',
      supportDesc: 'Haddii aad dhibaato kala kulanto gelitaanka nidaamka caafimaadka, la xidhiidh Maamulka Farsamada ee Medi-Bridge.',
      close: 'Xidh',
      errorInvalid: 'Magaca ama furaha sirta ah ma saxna. Fadlan hubi xogtaada oo dib u tijaabi.',
      errorSystem: 'Khalad farsamo ayaa dhacay. Fadlan dib u tijaabi daqiiqado kadib.',
      autoFilledNotice: 'Xogta tijaabada si toos ah ayaa loo geliyay!',
      taglineDoctor: 'Guddiga Dhakhaatiirta Takhasuska Sare',
      quoteDoctor: 'Isku-xidhka bukaannada, cusbitaallada caalamiga ah ee la aqoonsan yahay, iyo turjubaannada caafimaadka ee labada af ku hadla.',
      stat1Label: 'Guusha Referralka',
      stat1Val: '99.8%',
      stat2Label: 'Dhakhaatiirta Sare',
      stat2Val: '120+',
      stat3Label: 'Adeegga Caafimaadka',
      stat3Val: '24/7 Live',
      mobileHeroLead: 'Gal si aad ',
      mobileHeroAccent: 'ula socoto ',
      mobileHeroEnd: 'xaaladaha bukaannada.',
      mobileFormTitle: 'Welcome Back',
      mobileSubmitBtn: 'Login',
      mobileFormSubtitle: 'Mam Medical Consultancy'
    },
    en: {
      backHome: 'Back to Medical Portal Home',
      portalTitle: 'Medi-Bridge Enterprise Medical Platform',
      subTitle: 'Clinical Triage, Specialist Consultations, Lab Diagnostics & Medical Translation',
      institutionDesc: 'Medi-Bridge Enterprise powers patient intake, specialist doctor SOAP consultations, bilingual medical interpretation, and diagnostic lab reporting.',
      accessBadge: 'Authorized Clinical Portal',
      signInTitle: 'Welcome to Medi-Bridge',
      signInDesc: 'Please enter your authorized medical clinician credentials to access patient dossiers and clinical records.',
      quickDemo: 'Quick Demo Access:',
      adminRole: 'System Admin',
      registrarRole: 'Chief Medical Officer',
      usernameLabel: 'Username / Clinician ID',
      usernamePlaceholder: 'e.g., admin',
      passwordLabel: 'Security Passphrase',
      passwordPlaceholder: '••••••••••••',
      showPass: 'Show password',
      hidePass: 'Hide password',
      rememberMe: 'Remember this clinical workstation',
      forgotPass: 'Help / Reset Access',
      loginBtn: 'Sign In',
      authenticating: 'Signing in, please wait...',
      restrictedNotice: 'PHI HIPAA-Compliant Medical Security Active',
      supportTitle: 'Medical Informatics IT Support',
      supportDesc: 'If you have forgotten your password or clinician ID, contact the Medi-Bridge Systems Administrator.',
      close: 'Close',
      errorInvalid: 'Invalid authorization credentials. Access denied.',
      errorSystem: 'A system synchronization error occurred. Please try again.',
      autoFilledNotice: 'Demo credentials loaded!',
      taglineDoctor: 'Specialist Medical Board & Referral Council',
      quoteDoctor: 'Bridging patients with accredited specialist hospitals, bilingual clinical interpreters, and verified diagnostic laboratory networks.',
      stat1Label: 'Referral Success',
      stat1Val: '99.8%',
      stat2Label: 'Specialists',
      stat2Val: '120+',
      stat3Label: 'Clinical Coverage',
      stat3Val: '24/7 Live',
      mobileHeroLead: 'Log In to ',
      mobileHeroAccent: 'stay on top of ',
      mobileHeroEnd: 'your clinical cases.',
      mobileFormTitle: 'Welcome Back',
      mobileSubmitBtn: 'Login',
      mobileFormSubtitle: 'Mam Medical Consultancy'
    },
    ar: {
      backHome: 'العودة للرئيسية',
      portalTitle: 'منصة ميدي-بريدج للرعاية الطبية والتنسيق العلاجي',
      subTitle: 'إدارة المرضى، المواعيد، الفحوصات المخبرية والترجمة الطبية',
      institutionDesc: 'نظام ميدي-بريدج المتكامل لإدارة ملفات المرضى، استشارات الأطباء المختصين، الترجمة الطبية الفورية، ونتائج المختبر والأشعة.',
      accessBadge: 'البوابة الطبية المعتمدة',
      signInTitle: 'مرحباً بك في ميدي-بريدج',
      signInDesc: 'يرجى إدخال بيانات الاعتماد الطبية المعتمدة للوصول إلى ملفات المرضى وسجلات الاستشارات.',
      quickDemo: 'بيانات تجريبية سريعة:',
      adminRole: 'مدير النظام (Admin)',
      registrarRole: 'المدير الطبي (CMO)',
      usernameLabel: 'اسم المستخدم',
      usernamePlaceholder: 'أدخل اسم المستخدم',
      passwordLabel: 'كلمة المرور',
      passwordPlaceholder: '••••••••••••',
      showPass: 'إظهار كلمة المرور',
      hidePass: 'إخفاء كلمة المرور',
      rememberMe: 'تذكر هذه المحطة الطبية',
      forgotPass: 'نسيت كلمة المرور؟',
      loginBtn: 'Sign In',
      authenticating: 'جاري تسجيل الدخول...',
      restrictedNotice: 'Enterprise Medical PHI Security Active',
      supportTitle: 'الدعم الفني للمنظومة الطبية',
      supportDesc: 'إذا واجهت أي صعوبة في الدخول، يرجى التواصل مع قسم تقنية المعلومات الطبية.',
      close: 'إغلاق',
      errorInvalid: 'بيانات الاعتماد غير صحيحة. تم رفض تسجيل الدخول.',
      errorSystem: 'حدث خطأ في مزامنة النظام، يرجى المحاولة لاحقاً.',
      autoFilledNotice: 'تم ملء بيانات الدخول التجريبية!',
      taglineDoctor: 'المجلس الطبي الاستشاري وإحالات المستشفيات',
      quoteDoctor: 'تنسيق متكامل بين المرضى والمستشفيات التخصصية المعتمدة مع ترجمة طبية معتمدة.',
      stat1Label: 'نجاح الإحالات',
      stat1Val: '99.8%',
      stat2Label: 'الأطباء الاستشاريون',
      stat2Val: '120+',
      stat3Label: 'التغطية الطبية',
      stat3Val: '24/7 نشط',
      mobileHeroLead: 'سجّل الدخول ',
      mobileHeroAccent: 'لمتابعة ',
      mobileHeroEnd: 'ملفات المرضى.',
      mobileFormTitle: 'أهلاً بعودتك',
      mobileSubmitBtn: 'تسجيل الدخول',
      mobileFormSubtitle: 'Mam Medical Consultancy'
    },
    am: {
      backHome: 'ወደ ዋናው ገጽ ተመለስ',
      portalTitle: 'ሜዲ-ብሪጅ የህክምና አስተዳደር ስርዓት',
      subTitle: 'የታካሚዎች ምዝገባ፣ የዶክተሮች ቀጠሮ እና የላብራቶሪ ውጤቶች',
      institutionDesc: 'ሜዲ-ብሪጅ የታካሚዎችን መዝገብ፣ የስፔሻሊስት ዶክተሮች ምክክር፣ የህክምና ትርጉም እና የላብራቶሪ ውጤቶችን በአንድ ላይ የሚያስተዳድር ዘመናዊ ስርዓት ነው።',
      accessBadge: 'ኦፊሴላዊ የህክምና መግቢያ',
      signInTitle: 'ወደ ሜዲ-ብሪጅ እንኳን ደህና መጡ',
      signInDesc: 'የታካሚዎችን መዝገብ እና የህክምና ፋይሎችን ለመድረስ እባክዎ የተፈቀደልዎትን መለያ ያስገቡ።',
      quickDemo: 'የሙከራ መለያዎች:',
      adminRole: 'ዋና አስተዳዳሪ (Admin)',
      registrarRole: 'ዋና የህክምና ኃላፊ',
      usernameLabel: 'የተጠቃሚ ስም',
      usernamePlaceholder: 'የተጠቃሚ ስም ያስገቡ',
      passwordLabel: 'የይለፍ ቃል',
      passwordPlaceholder: '••••••••••••',
      showPass: 'የይለፍ ቃል አሳይ',
      hidePass: 'የይለፍ ቃል ደብቅ',
      rememberMe: 'በዚህ መሳሪያ ላይ አስታውሰኝ',
      forgotPass: 'እርዳታ ይፈልጋሉ?',
      loginBtn: 'Sign In',
      authenticating: 'በማረጋገጥ ላይ...',
      restrictedNotice: 'Enterprise Medical PHI Security Active',
      supportTitle: 'የቴክኒክ ድጋፍ',
      supportDesc: 'የመግቢያ ችግር ካጋጠመዎት እባክዎ የIT ክፍል ያነጋግሩ።',
      close: 'ዝጋ',
      errorInvalid: 'የተሳሳተ የተጠቃሚ ስም ወይም የይለፍ ቃል።',
      errorSystem: 'የስርዓት ስህተት ተከስቷል። እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።',
      autoFilledNotice: 'የሙከራ መረጃ ተሞልቷል!',
      taglineDoctor: 'የስፔሻሊስት ዶክተሮች ቦርድ',
      quoteDoctor: 'ታካሚዎችን ከተረጋገጡ የስፔሻሊስት ሆስፒታሎች እና የህክምና ተርጓሚዎች ጋር ማገናኘት።',
      stat1Label: 'የሪፈራል ስኬት',
      stat1Val: '99.8%',
      stat2Label: 'ስፔሻሊስቶች',
      stat2Val: '120+',
      stat3Label: 'ሽፋን',
      stat3Val: '24/7 ዝግጁ',
      mobileHeroLead: 'የታካሚ ',
      mobileHeroAccent: 'ጉዳዮችን ',
      mobileHeroEnd: 'ለመከታተል ይግቡ።',
      mobileFormTitle: 'እንኳን በደህና ተመለሱ',
      mobileSubmitBtn: 'መግቢያ',
      mobileFormSubtitle: 'Mam Medical Consultancy'
    }
  };

  const curr = t[lang as keyof typeof t] || t.so;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const success = await login(username, password);
      if (!success) {
        setError(curr.errorInvalid);
      }
    } catch {
      setError(curr.errorSystem);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className={`min-h-[100dvh] w-full relative flex flex-col justify-between overflow-x-hidden bg-white dark:bg-slate-900 lg:bg-slate-900 text-slate-900 dark:text-slate-100 lg:text-slate-100 ${isRTL ? 'font-arabic' : 'font-sans'}`}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Mobile & Tablet (< lg): Lightweight System-Themed Clinical Header + Overlapping Rounded Bottom Sheet */}
      {!isDesktopView ? (
      <div className="flex flex-col min-h-[100dvh] w-full">
        {/* Top System-Themed Hero Banner */}
        <section
          className="relative overflow-hidden pt-[max(0.85rem,env(safe-area-inset-top,0px))] pb-12 sm:pb-14 px-5 sm:px-8 shrink-0"
          style={{
            backgroundColor: primaryColor,
            backgroundImage: `linear-gradient(135deg, ${primaryColor} 0%, color-mix(in srgb, ${primaryColor} 80%, #0f172a) 55%, color-mix(in srgb, ${primaryColor} 58%, #020617) 100%)`
          }}
        >
          {/* Dark Mode atmospheric scrim */}
          <span aria-hidden="true" className="hidden dark:block pointer-events-none absolute inset-0 bg-slate-950/60 z-0" />

          {/* Soft Radial Ambient Accent */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -top-12 ${isRTL ? '-left-12' : '-right-12'} w-52 h-52 rounded-full bg-white/10 blur-2xl z-0`}
          />

          {/* Decorative Soft Concentric Rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 220"
            className={`pointer-events-none absolute z-10 -top-12 ${isRTL ? '-left-10' : '-right-10'} w-52 h-52 text-white/12`}
            fill="none"
          >
            <circle cx="110" cy="110" r="88" stroke="currentColor" strokeWidth="1.25" />
            <circle cx="110" cy="110" r="56" stroke="currentColor" strokeWidth="1.25" />
          </svg>

          {/* Top Bar Controls inside Hero */}
          <div className="relative z-40 flex items-center justify-between gap-3 pb-3 mb-4 sm:mb-5 border-b border-white/15">
            <div className="flex items-center min-w-0">
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  title={curr.backHome}
                  aria-label={curr.backHome}
                  className="min-h-[44px] inline-flex items-center justify-start active:scale-[0.97] hover:opacity-90 transition-all duration-75 touch-manipulation cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-lg shrink-0"
                >
                  <span className="relative mt-[9px] h-[60px] sm:h-[68px] w-[164px] sm:w-[188px] overflow-hidden flex items-center justify-start shrink-0">
                    <img
                      src="/assets/BLACK.webp"
                      alt="Mam Medical Consultancy"
                      decoding="async"
                      className="w-[156px] h-[156px] sm:w-[180px] sm:h-[180px] max-w-none shrink-0 object-contain drop-shadow-[0_1px_3px_rgba(2,6,23,0.4)]"
                    />
                  </span>
                </button>
              ) : (
                <div className="min-h-[44px] inline-flex items-center justify-start shrink-0">
                  <span className="relative mt-[9px] h-[60px] sm:h-[68px] w-[164px] sm:w-[188px] overflow-hidden flex items-center justify-start shrink-0">
                    <img
                      src="/assets/BLACK.webp"
                      alt="Mam Medical Consultancy"
                      decoding="async"
                      className="w-[156px] h-[156px] sm:w-[180px] sm:h-[180px] max-w-none shrink-0 object-contain drop-shadow-[0_1px_3px_rgba(2,6,23,0.4)]"
                    />
                  </span>
                </div>
              )}
            </div>

            <div className="inline-flex items-center p-1 rounded-full bg-white/15 border border-white/25 backdrop-blur-md shadow-xs shrink-0">
              <LanguageSelector variant="hero" />
              <span aria-hidden="true" className="w-px h-4 bg-white/20 mx-0.5" />
              <ThemeDropdown variant="hero" />
            </div>
          </div>

          {/* Hero Banner Row: Concise Copy + Compact Editorial Banner Thumbnail */}
          <div className="relative z-20 flex items-center justify-between gap-4 sm:gap-6 max-w-2xl mx-auto">
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/75">
                {lang === 'so' ? 'Adeegga Caafimaadka' : lang === 'ar' ? 'البوابة الطبية' : lang === 'am' ? 'የህክምና ፖርታል' : 'Clinical Portal'}
              </p>
              <h1 className="text-[20px] sm:text-[26px] font-extrabold leading-[1.2] tracking-tight [text-wrap:balance]">
                <span className="text-white">{curr.mobileHeroLead}</span>
                <span className="text-white/80">{curr.mobileHeroAccent}</span>
                <span className="text-white">{curr.mobileHeroEnd}</span>
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/75 pt-0.5">
                <ShieldCheck size={13} className="text-white/90 shrink-0" />
                <span className="truncate">
                  {lang === 'so' ? 'Amni Sare · 24/7 Diyaar ah' : lang === 'ar' ? 'تشفير طبي آمن · ٢٤/٧' : lang === 'am' ? 'የተጠበቀ መግቢያ · 24/7' : 'Encrypted Access · 24/7'}
                </span>
              </div>
            </div>

            {/* Clean Compact Banner Thumbnail */}
            <div
              aria-hidden="true"
              className="relative w-24 h-28 sm:w-28 sm:h-32 rounded-[22px] overflow-hidden shrink-0 bg-white/10 ring-1 ring-white/30 shadow-[0_14px_30px_-8px_rgba(2,6,23,0.45)]"
            >
              {!imgFailed ? (
                <img
                  src={PRIMARY_DOCTOR_IMAGE}
                  alt=""
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-white/15 text-white">
                  <HeartPulse size={26} />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-white/10" />
              <div className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/25" />
            </div>
          </div>
        </section>

        {/* Overlapping Rounded White / Dark Bottom Sheet */}
        <section className="-mt-8 relative z-30 flex-1 bg-white dark:bg-slate-900 rounded-t-[32px] sm:rounded-t-[36px] shadow-[0_-10px_28px_-12px_rgba(15,23,42,0.16)] flex flex-col">
          <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-between px-6 sm:px-8 pt-4 sm:pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]">
            <div>
              <div className="text-center pb-5 mb-6 border-b border-slate-100 dark:border-slate-800/80">
                <span
                  aria-hidden="true"
                  className="block w-9 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-4"
                />
                <h2
                  className={`text-[26px] sm:text-[30px] font-bold leading-[1.15] tracking-[-0.025em] dark:tracking-[-0.015em] text-slate-900 dark:text-white [text-wrap:balance] ${
                    isRTL ? 'font-arabic' : "font-['Plus_Jakarta_Sans','DM_Sans',sans-serif]"
                  }`}
                >
                  {curr.mobileFormTitle}
                </h2>
                <p
                  className={`mt-1.5 text-[13px] sm:text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400 ${
                    isRTL ? 'font-arabic' : "font-['DM_Sans',sans-serif]"
                  }`}
                >
                  {curr.mobileFormSubtitle}
                </p>
                <span
                  aria-hidden="true"
                  className="block w-8 h-0.5 rounded-full mx-auto mt-3.5 opacity-85"
                  style={{ backgroundColor: primaryColor }}
                />
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                  <AlertCircle size={16} className="text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <p className="font-semibold leading-relaxed">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5 text-start">
                <div>
                  <label htmlFor="mobile-username-input" className="sr-only">
                    {curr.usernameLabel}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-4 flex items-center pointer-events-none text-slate-400">
                      <User size={17} />
                    </div>
                    <input
                      id="mobile-username-input"
                      type="text"
                      required
                      autoComplete="username"
                      placeholder={curr.usernamePlaceholder}
                      value={username}
                      onChange={e => setUsername(e.target.value)}
                      className="w-full min-h-[48px] ps-11 pe-4 py-3 rounded-full bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-100/80 border border-slate-200/70 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-glow)] text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm font-medium transition-colors outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="mobile-password-input" className="sr-only">
                    {curr.passwordLabel}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-4 flex items-center pointer-events-none text-slate-400">
                      <Lock size={17} />
                    </div>
                    <input
                      id="mobile-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder={curr.passwordPlaceholder}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full min-h-[48px] ps-11 pe-12 py-3 rounded-full bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-100/80 border border-slate-200/70 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-glow)] text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm font-medium transition-colors outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 end-0 pe-3.5 min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors focus:outline-none cursor-pointer"
                      title={showPassword ? curr.hidePass : curr.showPass}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 py-1">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 cursor-pointer"
                      style={{ accentColor: theme.primaryColor || '#1e40af' }}
                    />
                    <span>{curr.rememberMe}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowHelpModal(true)}
                    className="font-semibold text-[var(--color-primary)] dark:text-sky-400 hover:underline py-1 cursor-pointer shrink-0"
                  >
                    {curr.forgotPass}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 sm:h-[52px] mt-2 rounded-full hover:brightness-105 active:scale-[0.98] text-white font-bold text-sm tracking-wide shadow-lg transition-transform flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  style={{
                    backgroundColor: primaryColor,
                    backgroundImage: `linear-gradient(90deg, ${primaryColor} 0%, color-mix(in srgb, ${primaryColor} 82%, #020617) 100%)`,
                    boxShadow: `0 12px 28px -6px ${primaryColor}55`
                  }}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      <span>{curr.authenticating}</span>
                    </span>
                  ) : (
                    <span>{curr.mobileSubmitBtn}</span>
                  )}
                </button>
              </form>
            </div>

            <p className="select-none text-[11px] font-medium text-slate-400 dark:text-slate-500 text-center pt-6 mt-auto">
              © {new Date().getFullYear()} Mam Medical Consultancy. All rights reserved.
            </p>
          </div>
        </section>
      </div>
      ) : (
      /* Desktop (>= lg): Dual-Column Glassmorphic Split Layout */
      <div className="flex flex-col justify-between min-h-screen w-full relative">
      {/* Dynamic Background Atmosphere with Glowing Medical Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div 
          className="absolute -top-[20%] -left-[10%] w-[60vw] h-[60vw] rounded-full blur-[140px] opacity-25 animate-pulse"
          style={{ backgroundColor: theme.primaryColor || '#0284c7' }}
        />
        <div 
          className="absolute -bottom-[20%] -right-[10%] w-[55vw] h-[55vw] rounded-full blur-[150px] opacity-25 animate-pulse delay-1000" 
          style={{ backgroundColor: '#0ea5e9' }}
        />
        <div 
          className="absolute top-[35%] right-[25%] w-[30vw] h-[30vw] rounded-full blur-[100px] opacity-20" 
          style={{ backgroundColor: '#06b6d4' }}
        />
        
        {/* Modern Medical Grid Lattice */}
        <div 
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)`,
            backgroundSize: '32px 32px'
          }}
        />
      </div>

      {/* Top Utility Glass Header */}
      <header className="relative z-20 w-full border-b border-white/10 bg-slate-950/70 backdrop-blur-xl px-3 sm:px-8 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-3 flex items-center justify-between gap-2 transition-colors">
        {onBack ? (
          <button 
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 hover:text-white border border-white/10 hover:border-white/20 font-semibold text-xs transition-all shadow-sm group cursor-pointer backdrop-blur-md shrink-0"
          >
            <ArrowLeft size={14} className={`${isRTL ? 'rotate-180 group-hover:translate-x-1' : 'group-hover:-translate-x-1'} transition-transform`} />
            <span className="hidden sm:inline">{curr.backHome}</span>
            <span className="sm:hidden">Back</span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5 text-xs text-slate-300 font-semibold min-w-0">
            <div 
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center text-white overflow-hidden shadow-md shrink-0 border border-white/20"
              style={{ backgroundColor: theme.primaryColor || '#0284c7' }}
            >
              {institutionLogo ? (
                <img src={institutionLogo} alt={institutionName} className="w-full h-full object-cover" />
              ) : (
                <Stethoscope size={15} className="text-white" />
              )}
            </div>
            <div className="min-w-0">
              <span className="font-bold text-white block text-xs sm:text-sm tracking-tight truncate max-w-[130px] sm:max-w-xs">{institutionName}</span>
              <span className="text-[9px] sm:text-[10px] text-slate-400 block font-normal truncate">Clinical Systems</span>
            </div>
          </div>
        )}

        {/* Center / System Operational Beacon */}
        <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold backdrop-blur-md shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Clinical Gateway Active</span>
          <span className="text-slate-600">·</span>
          <span>HIPAA 256-Bit SSL</span>
        </div>

        {/* Quick Language & Theme Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <LanguageSelector />
          <ThemeDropdown />
        </div>
      </header>

      {/* Main Content Area: Responsive Glassmorphism Split Layout */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-3 sm:p-6 lg:p-8">
        
        {/* Ambient Center Glow */}
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] lg:w-[800px] h-[500px] lg:h-[800px] rounded-full blur-[140px] pointer-events-none -z-10 animate-pulse duration-1000 opacity-30" 
          style={{ background: `radial-gradient(circle, ${theme.primaryColor || '#0284c7'}40 0%, transparent 70%)` }}
        />

        {/* Master Glassmorphic Dual-Column Card */}
        <div className="w-full max-w-md sm:max-w-lg lg:max-w-5xl mx-auto rounded-3xl lg:rounded-[36px] backdrop-blur-2xl bg-slate-900/50 lg:bg-slate-900/60 border border-white/15 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] overflow-hidden transition-all duration-300 relative">
          
          {/* Top Sheen Line for Frosted Glass Effect */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none z-30" />

          <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[580px]">
            
            {/* Left Column (Desktop): Medical Doctor Showcase with Glass Overlays */}
            <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden flex-col justify-between p-8 min-h-full">
              
              {/* High-Resolution Medical Image */}
              {!imgFailed && (
                <img 
                  src={PRIMARY_DOCTOR_IMAGE} 
                  alt="Female Doctor in White Shirt Holding a Stethoscope" 
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover object-top scale-105 transition-transform duration-700 hover:scale-110"
                />
              )}

              {/* Multi-Layer Gradient Overlays for Readability & High Contrast */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/30 z-10" />
              <div 
                className="absolute inset-0 opacity-40 mix-blend-overlay z-10"
                style={{ backgroundColor: theme.primaryColor || '#0284c7' }}
              />

              {/* Top Floating Glass Badge */}
              <div className="relative z-20 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full backdrop-blur-xl bg-slate-950/60 border border-white/20 text-white shadow-lg text-xs font-semibold">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{curr.taglineDoctor}</span>
                </div>

                <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full backdrop-blur-xl bg-white/10 border border-white/20 text-slate-200 text-[11px] font-medium">
                  <Award size={13} className="text-amber-400" />
                  <span>ISO 27001 Certified</span>
                </div>
              </div>

              {/* Bottom Overlaid Glass Information Panel */}
              <div className="relative z-20 mt-auto pt-8 space-y-4">
                
                {/* Frosted Glass Quote Card */}
                <div className="hidden sm:block backdrop-blur-xl bg-slate-950/70 border border-white/20 rounded-2xl p-4 sm:p-5 shadow-2xl text-start space-y-3">
                  <p className="text-xs text-slate-200 leading-relaxed font-normal italic">
                    "{curr.quoteDoctor}"
                  </p>

                  {/* Micro KPI Metrics Inside Image Glass Container */}
                  <div className="pt-2 border-t border-white/10 grid grid-cols-3 gap-2 text-center">
                    <div className="px-1.5 py-1 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-xs font-black text-emerald-400">{curr.stat1Val}</div>
                      <div className="text-[10px] text-slate-300 truncate">{curr.stat1Label}</div>
                    </div>
                    <div className="px-1.5 py-1 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-xs font-black text-sky-400">{curr.stat2Val}</div>
                      <div className="text-[10px] text-slate-300 truncate">{curr.stat2Label}</div>
                    </div>
                    <div className="px-1.5 py-1 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-xs font-black text-amber-400">{curr.stat3Val}</div>
                      <div className="text-[10px] text-slate-300 truncate">{curr.stat3Label}</div>
                    </div>
                  </div>
                </div>

                {/* International Network Tags */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-center sm:justify-start gap-2 text-xs sm:text-[11px] text-slate-300 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-1 font-semibold text-white shrink-0">
                    <Globe size={13} className="text-sky-400" />
                    <span>Cross-Border Referral:</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-xs border border-white/15">Turkey</span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-xs border border-white/15">India</span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-xs border border-white/15">UAE</span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-xs border border-white/15">Somalia</span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-xs border border-white/15">Ethiopia</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Modern Glassmorphic Login Form */}
            <div className="lg:col-span-6 flex flex-col justify-center p-5 sm:p-9 lg:p-11 backdrop-blur-xl lg:backdrop-blur-2xl bg-slate-900/45 lg:bg-slate-900/80 lg:border-s border-white/10 relative overflow-hidden">
              
              {/* Mobile & Tablet (< lg): Translucent Doctor Photo Background Behind the Form */}
              {!imgFailed && (
                <img
                  src={PRIMARY_DOCTOR_IMAGE}
                  alt="Medical Specialist"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="lg:hidden absolute inset-0 w-full h-full object-cover object-top opacity-40 pointer-events-none select-none z-0"
                />
              )}
              <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-900/40 to-slate-950/75 pointer-events-none z-0" />
              <div
                className="lg:hidden absolute inset-0 opacity-20 mix-blend-overlay pointer-events-none z-0"
                style={{ backgroundColor: theme.primaryColor || '#0284c7' }}
              />

              {/* Card Subtle Aura */}
              <div 
                className="absolute top-0 end-0 w-48 h-48 rounded-full blur-[80px] pointer-events-none opacity-20 z-0"
                style={{ backgroundColor: theme.primaryColor || '#0284c7' }}
              />

              {/* Form Header */}
              <div className="text-center space-y-1.5 mb-4 sm:mb-6 relative z-10 flex flex-col items-center">
                <div className="hidden lg:flex items-center justify-between w-full">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-200 text-xs font-semibold backdrop-blur-md">
                    <Sparkles size={12} className="text-amber-400" />
                    <span>{curr.accessBadge}</span>
                  </div>

                  <span className="text-[11px] font-semibold text-slate-300 lg:text-slate-400">v4.5 Enterprise</span>
                </div>

                <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight pt-1 text-center w-full">
                  {curr.signInTitle}
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-200 lg:text-slate-300 font-normal leading-relaxed text-center max-w-md mx-auto">
                  {curr.signInDesc}
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="relative z-10 mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/35 text-rose-100 text-xs flex items-start gap-2.5 animate-in fade-in duration-200 backdrop-blur-md">
                  <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
                  <p className="font-semibold leading-relaxed">{error}</p>
                </div>
              )}

              {/* Login Form Inputs */}
              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 text-start relative z-10">
                
                {/* Username Input with Glass Container */}
                <div className="space-y-1.5">
                  <label htmlFor="username-input" className="block text-xs font-semibold text-slate-100 lg:text-slate-200">
                    {curr.usernameLabel}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-slate-300 lg:text-slate-400">
                      <User size={16} />
                    </div>
                    <input 
                      id="username-input"
                      type="text"
                      required
                      autoComplete="username"
                      placeholder={curr.usernamePlaceholder}
                      value={username}
                      onChange={e => setUsername(e.target.value)}
                      className="w-full min-h-[44px] ps-10 pe-4 py-2.5 sm:py-3 rounded-2xl bg-slate-950/45 lg:bg-slate-950/50 hover:bg-slate-950/65 lg:hover:bg-slate-950/70 border border-white/20 lg:border-white/15 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30 text-white placeholder-slate-400 lg:placeholder-slate-500 text-sm font-medium transition-all backdrop-blur-md outline-none"
                    />
                  </div>
                </div>

                {/* Password Input with Show/Hide Toggle */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password-input" className="block text-xs font-semibold text-slate-100 lg:text-slate-200">
                      {curr.passwordLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowHelpModal(true)}
                      className="text-[11px] font-semibold transition-colors hover:underline cursor-pointer text-sky-300 lg:text-sky-400 hover:text-sky-200 py-1"
                    >
                      {curr.forgotPass}
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-slate-300 lg:text-slate-400">
                      <Lock size={16} />
                    </div>
                    <input 
                      id="password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder={curr.passwordPlaceholder}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full min-h-[44px] ps-10 pe-11 py-2.5 sm:py-3 rounded-2xl bg-slate-950/45 lg:bg-slate-950/50 hover:bg-slate-950/65 lg:hover:bg-slate-950/70 border border-white/20 lg:border-white/15 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30 text-white placeholder-slate-400 lg:placeholder-slate-500 text-sm font-medium transition-all backdrop-blur-md outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 end-0 pe-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors focus:outline-none cursor-pointer"
                      title={showPassword ? curr.hidePass : curr.showPass}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Remember Me Checkbox */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-300 hover:text-white transition-colors">
                    <input 
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-white/20 bg-slate-950 text-sky-500 focus:ring-sky-500 cursor-pointer"
                      style={{ accentColor: theme.primaryColor || '#0284c7' }}
                    />
                    <span>{curr.rememberMe}</span>
                  </label>
                </div>

                {/* Radiant Glass CTA Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 sm:h-12 mt-1 rounded-2xl active:scale-[0.99] text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer shadow-lg hover:shadow-xl hover:brightness-105"
                  style={{ 
                    backgroundColor: theme.primaryColor || '#0284c7',
                    boxShadow: `0 10px 30px -4px ${(theme.primaryColor || '#0284c7')}88`
                  }}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      <span className="text-xs uppercase tracking-wider font-semibold">{curr.authenticating}</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <span>{curr.loginBtn}</span>
                      <ArrowRight size={16} className={`${isRTL ? 'rotate-180 group-hover:-translate-x-1' : 'group-hover:translate-x-1'} transition-transform`} />
                    </span>
                  )}
                </button>
              </form>

              {/* Bottom PHI Security Seal */}
              <div className="relative z-10 mt-4 pt-3 border-t border-white/10 flex items-center justify-center gap-2 text-center text-slate-300 lg:text-slate-400 text-xs">
                <ShieldCheck size={15} className="shrink-0 text-emerald-400" />
                <span className="font-semibold text-slate-200 lg:text-slate-300">{curr.restrictedNotice}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Global Operational Guarantee Strip below card */}
        <div className="hidden lg:flex w-full max-w-5xl mx-auto mt-4 px-2 flex-wrap items-center justify-between text-xs text-slate-400 font-medium">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 font-semibold">{institutionName}</span>
            <span>·</span>
            <span>Cross-Border Patient Triage System</span>
          </div>
        </div>

      </main>

      {/* Footer Minimal Glass Bar */}
      <footer className="mt-auto shrink-0 relative z-20 w-full border-t border-white/10 bg-slate-950/80 backdrop-blur-xl px-4 sm:px-8 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] text-center text-xs text-slate-400 flex items-center justify-center transition-colors">
        <p className="select-none font-medium text-slate-300">
          © {new Date().getFullYear()} Mam Medical Consultancy. All rights reserved.
        </p>
      </footer>
      </div>
      )}

      {/* Help & Support Glass Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/20 p-6 sm:p-7 shadow-2xl text-start space-y-4 backdrop-blur-2xl">
            <div className="flex items-center gap-3" style={{ color: theme.primaryColor || '#0284c7' }}>
              <div 
                className="p-2.5 rounded-2xl border" 
                style={{ 
                  backgroundColor: `${(theme.primaryColor || '#0284c7')}18`, 
                  borderColor: `${(theme.primaryColor || '#0284c7')}33`, 
                  color: theme.primaryColor || '#0284c7' 
                }}
              >
                <Headphones size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{curr.supportTitle}</h3>
                <p className="text-xs text-slate-400">Medi-Bridge Clinical IT Operations</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {curr.supportDesc}
            </p>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2 text-xs text-slate-300">
              <p><strong className="text-white">Email:</strong> support@medi-bridge.care</p>
              <p><strong className="text-white">Clinical Desk:</strong> +252 (63) 4944 558</p>
              <p><strong className="text-white">Operational Hours:</strong> 24/7 Clinical Triage Hotline</p>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors cursor-pointer border border-white/15"
            >
              {curr.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
