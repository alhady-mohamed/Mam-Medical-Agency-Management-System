import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import heroCareImg from '../src/assets/images/hero_medibridge_care_1794587794059.jpg';
import aboutLeadershipImg from '../src/assets/images/about_clinical_leadership_1794588331049.jpg';
import triageScanImg from '../src/assets/images/specialty_clinical_triage_1794587793665.jpg';
import interpreterConsultImg from '../src/assets/images/bilingual_interpreter_care_1794587793831.jpg';
import { useData } from '../services/dataService';
import { LanguageSelector, MobileLanguagePicker } from '../components/LanguageSelector';
import { ThemeDropdown } from '../components/ThemeDropdown';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { getUniversityDisplayName, Patient } from '../types';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  FileText,
  FlaskConical,
  Globe2,
  HeartPulse,
  Languages,
  Lock,
  Mail,
  MapPin,
  Menu,
  Monitor,
  Moon,
  Phone,
  Plane,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  UserCheck,
  X
} from 'lucide-react';

interface LandingProps {
  onLogin: () => void;
  onAcademics?: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const fadeUpVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay, ease: EASE_OUT }
  })
};

const cardStaggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 }
  }
};

const cardItem = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_OUT }
  }
};

export const Landing: React.FC<LandingProps> = ({ onLogin }) => {
  const {
    theme,
    setThemeMode,
    patients,
    doctors,
    translators,
    appointments,
    diagnosticReports,
    universityInfo
  } = useData();

  const lang = theme?.language || 'en';
  const isRTL = lang === 'ar';
  const accentColor = theme?.primaryColor || '#047857';

  const tr = (en: string, so: string, ar: string, am: string) => {
    if (lang === 'so') return so;
    if (lang === 'ar') return ar;
    if (lang === 'am') return am;
    return en;
  };

  const brandName = getUniversityDisplayName(universityInfo, lang) || 'Medi-Bridge Medical Center';
  const institutionAddress = universityInfo?.address || 'Km4 Medical District, Hodan, Mogadishu';
  const institutionEmail = universityInfo?.email || 'clinical@medibridge.health';
  const institutionPhone = universityInfo?.phone || '+252 61 500 8899';

  // Mobile Menu & Modal State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchError, setSearchError] = useState('');
  const [dossierPatient, setDossierPatient] = useState<Patient | null>(null);

  // Interactive Specialty Filter
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');

  // FAQ State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Image Error Fallbacks
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const markImageFailed = (key: string) => {
    setImgErrors(prev => ({ ...prev, [key]: true }));
  };

  // Referral Inquiry Form State
  const [inquiryForm, setInquiryForm] = useState({
    fullName: '',
    contact: '',
    specialty: 'Cardiology',
    languagePair: 'Somali <-> English',
    notes: ''
  });
  const [inquiryError, setInquiryError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const specialties = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach(d => {
      if (d.specialty) set.add(d.specialty);
    });
    return ['All', ...Array.from(set)];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    if (selectedSpecialty === 'All') return doctors.slice(0, 8);
    return doctors.filter(d => d.specialty === selectedSpecialty).slice(0, 8);
  }, [doctors, selectedSpecialty]);

  const doctorGridColsClass = useMemo(() => {
    if (filteredDoctors.length === 1) return 'grid-cols-1 max-w-md mx-auto';
    if (filteredDoctors.length === 2) return 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto';
    if (filteredDoctors.length === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
  }, [filteredDoctors.length]);

  const partnerHospitalCount = useMemo(() => {
    const hospitals = new Set(doctors.map(d => d.hospitalAffiliation).filter(Boolean));
    return hospitals.size > 0 ? hospitals.size : 8;
  }, [doctors]);

  const partnerCountriesCount = useMemo(() => {
    const countries = new Set(doctors.map(d => d.country).filter(Boolean));
    return countries.size > 0 ? countries.size : 4;
  }, [doctors]);

  const samplePatientCode = useMemo(() => {
    const first = patients[0] as any;
    return first?.patientCode || first?.patientId || 'MB-PAT-2026-001';
  }, [patients]);

  const findPatientByQuery = (raw: string): Patient | undefined => {
    const q = raw.trim().toLowerCase();
    if (!q) return undefined;
    return patients.find((p: any) => {
      const code = (p.patientCode || p.patientId || '').toLowerCase();
      return code === q;
    });
  };

  const handleHeroLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    if (!searchQuery.trim()) {
      setIsLookupModalOpen(true);
      return;
    }
    const found = findPatientByQuery(searchQuery);
    if (found) {
      setDossierPatient(found);
      setIsLookupModalOpen(true);
    } else {
      setSearchError(
        tr(
          'No active referral matched that ID. Try ' + samplePatientCode + '.',
          'Lama helin kiis ku diiwaangashan lambarkaas. Tijaabi ' + samplePatientCode + '.',
          'لم يتم العثور على ملف بهذا الرقم. جرّب ' + samplePatientCode + '.',
          'በዚህ መለያ የተመዘገበ መዝገብ አልተገኘም።'
        )
      );
      setIsLookupModalOpen(true);
    }
  };

  const handleModalLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    const found = findPatientByQuery(searchQuery);
    if (found) {
      setDossierPatient(found);
    } else {
      setSearchError(
        tr(
          'Reference ID not found in registry.',
          'Lambarkan lagama helin diiwaanka.',
          'الرقم غير موجود في السجل.',
          'የማጣቀሻ ቁጥሩ አልተገኘም።'
        )
      );
    }
  };

  const closeLookupModal = () => {
    setIsLookupModalOpen(false);
    setDossierPatient(null);
    setSearchError('');
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError('');

    const name = inquiryForm.fullName.trim();
    const contact = inquiryForm.contact.trim();

    if (name.length < 3) {
      setInquiryError(
        tr(
          'Please enter the patient or representative full name.',
          'Fadlan geli magaca buuxa ee bukaanka ama wakiilka.',
          'يرجى إدخال الاسم الكامل للمريض أو ممثل الأسرة.',
          'እባክዎ የታካሚውን ወይም የተወካዩን ሙሉ ስም ያስገቡ።'
        )
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\+?[\d\s\-()]{7,18}$/;
    if (!emailRegex.test(contact) && !phoneRegex.test(contact)) {
      setInquiryError(
        tr(
          'Please enter a valid phone number or email address.',
          'Fadlan geli lambar telefoon ama iimayl sax ah.',
          'يرجى إدخال رقم هاتف أو بريد إلكتروني صحيح.',
          'እባክዎ ትክክለኛ ስልክ ወይም ኢሜይል ያስገቡ።'
        )
      );
      return;
    }

    const refCode = 'MB-REQ-' + Math.floor(100000 + Math.random() * 900000);
    setSubmittedRef(refCode);
  };

  const assignedDoctorForDossier = useMemo(() => {
    if (!dossierPatient?.assignedDoctorId) return null;
    return doctors.find(d => d.id === dossierPatient.assignedDoctorId) || null;
  }, [dossierPatient, doctors]);

  const assignedTranslatorForDossier = useMemo(() => {
    if (!dossierPatient?.assignedTranslatorId) return null;
    return translators.find(t => t.id === dossierPatient.assignedTranslatorId) || null;
  }, [dossierPatient, translators]);

  const dossierAppointments = useMemo(() => {
    if (!dossierPatient) return [];
    return appointments.filter(a => a.patientId === dossierPatient.id).slice(0, 4);
  }, [dossierPatient, appointments]);

  const dossierDiagnostics = useMemo(() => {
    if (!dossierPatient) return [];
    return diagnosticReports.filter(r => r.patientId === dossierPatient.id).slice(0, 4);
  }, [dossierPatient, diagnosticReports]);

  const corridorHubs = [
    {
      city: tr('Local Intake', 'Xarunta Dhexe', 'مركز الاستقبال', 'ዋና ማዕከል'),
      label: tr('Triage & Files', 'Qiimeyn & Fayl', 'الفرز والملفات', 'ምርመራ እና ፋይል'),
      metric: '< 2h'
    },
    {
      city: tr('Nairobi Hub', 'Nayroobi', 'نيروبي', 'ናይሮቢ'),
      label: tr('Regional Care', 'Daryeelka Gobolka', 'رعاية إقليمية', 'ክልላዊ ህክምና'),
      metric: '24h'
    },
    {
      city: tr('Istanbul Hub', 'Istanbuul', 'إسطنبول', 'ኢስታንቡል'),
      label: tr('Tertiary Surgery', 'Qalliinka Sare', 'جراحات متقدمة', 'ከፍተኛ ቀዶ ጥገና'),
      metric: '48h'
    },
    {
      city: tr('Dubai Hub', 'Dubai', 'دبي', 'ዱባይ'),
      label: tr('Specialty Centers', 'Xarumaha Takhasuska', 'مراكز تخصصية', 'ስፔሻሊስት ማዕከላት'),
      metric: '48h'
    }
  ];

  const turnaroundBars = [
    {
      label: tr('Initial Triage', 'Qiimeynta Koowaad', 'الفرز الأولي', 'የመጀመሪያ ልየታ'),
      time: '< 2h',
      pct: 95
    },
    {
      label: tr('Report Translation', 'Turjumaadda', 'الترجمة الطبية', 'የሰነድ ትርጉም'),
      time: '6–12h',
      pct: 82
    },
    {
      label: tr('Specialist Review', 'La-talinta Dhakhtarka', 'مراجعة الاستشاري', 'የስፔሻሊስት ግምገማ'),
      time: '< 18h',
      pct: 88
    },
    {
      label: tr('Hospital Placement', 'Gudbinta Isbitaalka', 'قبول المستشفى', 'የሆስፒታል ምደባ'),
      time: '24–48h',
      pct: 76
    }
  ];

  const careJourneySteps = [
    {
      num: '01',
      icon: FileCheck2,
      title: tr('Submit Reports', 'Diiwaangelinta Faylka', 'تقديم التقارير', 'ሰነድ ማቅረብ'),
      desc: tr(
        'Share symptoms, scans, and lab results at our desk or online.',
        'La wadaag xanuunka iyo baaritaannada hore xafiiskeenna.',
        'شارك الأعراض والتقارير مع مكتب الاستقبال الطبي.',
        'ምልክቶችን እና የምርመራ ውጤቶችን ለቢሯችን ያጋሩ።'
      ),
      time: tr('< 2 hours', '< 2 saac', '< ساعتين', '< 2 ሰዓት')
    },
    {
      num: '02',
      icon: Languages,
      title: tr('Review & Translate', 'Qiimeyn & Turjumaad', 'المراجعة والترجمة', 'ግምገማ እና ትርጉም'),
      desc: tr(
        'Physicians evaluate urgency while interpreters translate records.',
        'Dhakhaatiir ayaa qiimeeya kiiska iyadoo la turjumayo warqadaha.',
        'يقيّم الأطباء الحالة وتُترجم الملفات للمستشفى.',
        'ሐኪሞች ሁኔታውን ገምግመው ተርጓሚዎች ሰነዱን ያዘጋጃሉ።'
      ),
      time: tr('6–12 hours', '6–12 saac', '6–12 ساعة', '6–12 ሰዓት')
    },
    {
      num: '03',
      icon: Stethoscope,
      title: tr('Specialist Consult', 'Kulanka Dhakhtarka', 'استشارة الأخصائي', 'የስፔሻሊስት ምክክር'),
      desc: tr(
        'Meet your matched specialist with a dedicated medical interpreter.',
        'La kulan dhakhtarka takhasuska leh adigoo wata turjubaan.',
        'استشر الطبيب المختص بحضور مترجم طبي معتمد.',
        'ከተረጋገጠ ተርጓሚ ጋር ከስፔሻሊስት ሐኪም ይመካከሩ።'
      ),
      time: tr('Priority slot', 'Ballan degdeg ah', 'موعد سريع', 'ቅድሚያ ቀጠሮ')
    },
    {
      num: '04',
      icon: Plane,
      title: tr('Hospital & Recovery', 'Isbitaalka & Dabagalka', 'العلاج والمتابعة', 'ህክምና እና ክትትል'),
      desc: tr(
        'Clear cost estimates, coordinated admission, and post-care check-ins.',
        'Kharash cad, qaabilaad diyaarsan, iyo dabagal bogsoosho.',
        'تكاليف واضحة، قبول منسق، ومتابعة بعد العلاج.',
        'ግልጽ ወጪ፣ የተቀናጀ ሆስፒታል እና የድህረ-ህክምና ክትትል።'
      ),
      time: tr('Full follow-up', 'Dabagal joogto ah', 'متابعة مستمرة', 'ቀጣይ ክትትል')
    }
  ];

  const outcomeGauges = [
    {
      value: '99.4%',
      pct: 99,
      label: tr('Translation Accuracy', 'Saxnaanta Turjumaadda', 'دقة الترجمة', 'የትርጉም ጥራት')
    },
    {
      value: '< 18h',
      pct: 90,
      label: tr('Medical Review', 'Qiimeynta Koowaad', 'زمن المراجعة', 'የግምገማ ጊዜ')
    },
    {
      value: '100%',
      pct: 100,
      label: tr('PHI Privacy', 'Sirta Bukaanka', 'خصوصية الملف', 'ሚስጥራዊነት')
    }
  ];

  const faqs = [
    {
      q: tr(
        'How do I start a consultation or international referral?',
        'Sideen u billaabaa la-talin caafimaad ama gudbin isbitaal?',
        'كيف أبدأ طلب استشارة طبية أو إحالة علاجية؟',
        'የህክምና ምክክር ወይም ሪፈራል እንዴት መጀመር እችላለሁ?'
      ),
      a: tr(
        'Submit the short form below or visit our coordination desk with your reports. Our physicians match you with the right specialist within hours.',
        'Buuxi foomka hoose ama booqo xafiiskeenna adigoo wata warqadahaaga. Dhakhaatiirteennu waxay kugu xiri doonaan takhasuska ku habboon.',
        'قدّم الطلب أدناه أو زر مكتبنا مع تقاريرك الطبية؛ وسيطابق فريقنا حالتك مع الاستشاري المناسب.',
        'ከታች ባለው ቅጽ ይጠይቁ ወይም ሪፖርቶችዎን ይዘው ወደ ቢሯችን ይምጡ።'
      )
    },
    {
      q: tr(
        'Which partner hospital hubs do you coordinate with?',
        'Waddamadee iyo isbitaalladee ayay hay’addu la shaqeysaa?',
        'ما هي الدول والمستشفيات الشريكة التي تنسقون معها؟',
        'ተቋሙ ከየትኞቹ አጋር ሆስፒታሎች ጋር ይሰራል?'
      ),
      a: tr(
        'We partner with accredited centers locally and in Nairobi (Kenya), Istanbul (Turkey), and Dubai (UAE) across major specialties.',
        'Waxaan la shaqeynaa isbitaallo la aqoonsan yahay oo ku yaalla gudaha, Nayroobi, Istanbuul, iyo Dubai.',
        'ننسق العلاج محلياً ومع مستشفيات معتمدة في نيروبي وإسطنبول ودبي في أبرز التخصصات الدقيقة.',
        'በሀገር ውስጥ እንዲሁም በናይሮቢ፣ ኢስታንቡል እና ዱባይ ካሉ እውቅ ሆስፒታሎች ጋር እንሰራለን።'
      )
    },
    {
      q: tr(
        'Do you provide certified medical interpreters?',
        'Turjubaan caafimaad miyuu i caawin doonaa?',
        'هل توفرون مترجماً طبياً معتمداً للمريض؟',
        'የተረጋገጠ የህክምና ተርጓሚ ይሰጣል?'
      ),
      a: tr(
        'Yes. Interpreters fluent in Somali, Arabic, Turkish, English, and Amharic translate records and join consultations live.',
        'Haa. Turjubaanno ku hadla Soomaali, Carabi, Turki, Ingiriisi, iyo Amxaari ayaa kaa caawinaya warqadaha iyo kulanka.',
        'نعم، يتولى مترجمون معتمدون ترجمة التقارير ومرافقتكم في الاستشارات بالصومالية والعربية والتركية والإنجليزية.',
        'አዎ፣ በሶማሊኛ፣ አረብኛ፣ ቱርክኛ፣ እንግሊዝኛ እና አማርኛ የሰነድ እና የቀጥታ ትርጉም እንሰጣለን።'
      )
    },
    {
      q: tr(
        'How are consultation and hospital fees settled?',
        'Sidee loo caddeeyaa loona bixiyaa kharashaadka?',
        'كيف يتم توضيح وسداد الرسوم العلاجية؟',
        'የምክክር እና የሆስፒታል ክፍያ እንዴት ይፈጸማል?'
      ),
      a: tr(
        'Patients receive an itemized cost estimate upfront. Payments support Bank Wire, Cards, Zaad, e-Dahab, and M-Pesa.',
        'Bukaanka waxaa horay loo siiyaa xisaab cad; waxaana lagu bixin karaa Bangi, Kaarar, Zaad, e-Dahab, iyo M-Pesa.',
        'تُقدَّم تقديرات تكلفة واضحة مسبقاً، مع دعم التحويل البنكي والبطاقات وZaad وe-Dahab وM-Pesa.',
        'ዝርዝር የወጪ ግምት አስቀድሞ ይሰጣል፤ ክፍያም በባንክ፣ ካርድ፣ Zaad፣ e-Dahab እና M-Pesa ይቻላል።'
      )
    }
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-primary/15 ${isRTL ? 'font-arabic' : 'font-sans'}`}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* Top Navigation Bar — Strict 3-Zone Contract */}
        <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-8">
            {/* Zone 1: Clean Brand Wordmark Only */}
            <a
              href="#top"
              className="flex items-center gap-2.5 text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
            >
              {universityInfo?.logoUrl ? (
                <img
                  src={universityInfo.logoUrl}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover shrink-0"
                />
              ) : (
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: accentColor }}
                >
                  <HeartPulse size={18} />
                </span>
              )}
              <span className="font-display font-extrabold text-base sm:text-lg tracking-tight truncate max-w-[210px] sm:max-w-none">
                {brandName}
              </span>
            </a>

            {/* Zone 2: Concise Single-Line Navigation Links (5 links) */}
            <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a
                href="#about"
                className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-2 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('About', 'Nagu Saabsan', 'عن المؤسسة', 'ስለ ተቋሙ')}
              </a>
              <a
                href="#services"
                className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-2 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Services', 'Adeegyada', 'الخدمات', 'አገልግሎቶች')}
              </a>
              <a
                href="#specialties"
                className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-2 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Specialties', 'Takhasusyada', 'التخصصات', 'ስፔሻሊቲዎች')}
              </a>
              <a
                href="#workflow"
                className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-2 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Care Journey', 'Socodka Daryeelka', 'رحلة العلاج', 'የህክምና ሂደት')}
              </a>
              <a
                href="#standards"
                className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-2 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Standards', 'Heerarka', 'المعايير', 'መመዘኛዎች')}
              </a>
            </nav>

            {/* Zone 3: Preferences + Primary Action + Mobile Drawer Trigger */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-2">
                <LanguageSelector />
                <ThemeDropdown />
              </div>

              <button
                type="button"
                onClick={onLogin}
                className="h-10 px-4 sm:px-5 rounded-lg text-white text-xs sm:text-sm font-semibold tracking-tight transition-all hover:opacity-90 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary"
                style={{ backgroundColor: accentColor }}
              >
                <Lock size={14} className="shrink-0" />
                <span>{tr('Portal Sign In', 'Gal Xafiiska', 'بوابة الدخول', 'ወደ ፖርታል ይግቡ')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden h-10 w-10 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                aria-label="Toggle navigation menu"
              >
                {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {isMobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-4 max-h-[80dvh] overflow-y-auto"
              >
                <div className="flex flex-col space-y-1 text-sm font-medium">
                  <a href="#about" onClick={() => setIsMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900">
                    {tr('About Us', 'Nagu Saabsan', 'عن المؤسسة', 'ስለ ተቋሙ')}
                  </a>
                  <a href="#services" onClick={() => setIsMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900">
                    {tr('Medical Services', 'Adeegyada Caafimaadka', 'الخدمات الطبية', 'የህክምና አገልግሎቶች')}
                  </a>
                  <a href="#specialties" onClick={() => setIsMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900">
                    {tr('Specialties & Doctors', 'Takhasusyada & Dhakhaatiirta', 'التخصصات والأطباء', 'ስፔሻሊቲዎች እና ሐኪሞች')}
                  </a>
                  <a href="#workflow" onClick={() => setIsMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900">
                    {tr('Care Journey', 'Socodka Daryeelka', 'رحلة العلاج', 'የህክምና ሂደት')}
                  </a>
                  <a href="#standards" onClick={() => setIsMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900">
                    {tr('Clinical Standards', 'Heerarka Caafimaadka', 'المعايير السريرية', 'የህክምና መመዘኛዎች')}
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {tr('Appearance', 'Muuqaalka', 'المظهر', 'ገጽታ')}
                    </span>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <button type="button" onClick={() => setThemeMode('light')} className={`p-1.5 rounded-md cursor-pointer ${theme.mode === 'light' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`} aria-label="Light mode">
                        <Sun size={14} />
                      </button>
                      <button type="button" onClick={() => setThemeMode('dark')} className={`p-1.5 rounded-md cursor-pointer ${theme.mode === 'dark' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-500'}`} aria-label="Dark mode">
                        <Moon size={14} />
                      </button>
                      <button type="button" onClick={() => setThemeMode('system')} className={`p-1.5 rounded-md cursor-pointer ${theme.mode === 'system' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`} aria-label="System mode">
                        <Monitor size={14} />
                      </button>
                    </div>
                  </div>

                  <MobileLanguagePicker />
                  <PWAInstallButton variant="full" lang={lang} className="w-full" />

                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsLookupModalOpen(true);
                    }}
                    className="w-full h-11 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search size={14} />
                    <span>{tr('Track Patient Referral', 'Hubi Kiiska Bukaanka', 'متابعة ملف الإحالة', 'የታካሚ ሪፈራል ይከታተሉ')}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* Hero Section — Crisp Proposition + Referral Lookup + Proof Strip */}
        <section id="top" className="pt-8 pb-16 sm:pt-10 sm:pb-20 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Quiet Institutional Location & Preference Bar */}
            <div className="hidden sm:flex items-center justify-between gap-4 pb-6 mb-10 border-b border-slate-200/70 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>{tr('Medical Consultancy & International Referral Institution', 'Hay’adda La-talinta Caafimaadka & Gudbinta Dibadda', 'مؤسسة الاستشارات الطبية والتنسيق العلاجي الدولي', 'የህክምና አማካሪ እና ዓለም አቀፍ የሪፈራል ተቋም')}</span>
                <span aria-hidden="true">·</span>
                <span>{tr('Hargeisa · Mogadishu · Nairobi · Istanbul · Dubai', 'Hargeysa · Muqdisho · Nayroobi · Istanbuul · Dubai', 'هرجيسا · مقديشو · نيروبي · إسطنبول · دبي', 'ሃርጌሳ · ሞቃዲሾ · ናይሮቢ · ኢስታንቡል · ዱባይ')}</span>
              </div>
              <div className="flex items-center gap-2">
                <PWAInstallButton lang={lang} />
              </div>
            </div>

            {/* 2-Column Balanced Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              {/* Left Institutional Proposition & Referral Status Check */}
              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUpVariants}
                custom={0}
                className="lg:col-span-6 flex flex-col justify-between gap-8 py-1"
              >
                <div className="space-y-5">
                  <p className="text-xs font-semibold tracking-wide flex flex-wrap items-center gap-2" style={{ color: accentColor }}>
                    <span>{tr('International Referrals', 'Gudbinta Caalamiga ah', 'الإحالات الطبية الدولية', 'ዓለም አቀፍ ሪፈራሎች')}</span>
                    <span aria-hidden="true">/</span>
                    <span>{tr('Specialist Consults', 'La-talinta Takhasuska', 'الاستشارات التخصصية', 'የስፔሻሊስት ምክክር')}</span>
                    <span aria-hidden="true">/</span>
                    <span>{tr('Medical Accompaniment', 'Wehlinta Bukaanka', 'مرافقة المرضى', 'የታካሚ ድጋፍ')}</span>
                  </p>

                  <h1
                    className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08] max-w-2xl"
                    style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.55rem)', textWrap: 'balance' }}
                  >
                    {tr(
                      'Compassionate specialist care and trusted medical referrals.',
                      'Daryeel caafimaad oo caalami ah, gudbin takhasus leh, iyo garab-istaag bukaan.',
                      'رعاية طبية متخصصة وتنسيق علاجي دولي موثوق للمرضى وأسرهم.',
                      'አስተማማኝ የስፔሻሊስት ህክምና እና የተቀናጀ ዓለም አቀፍ የሪፈራል እንክብካቤ።'
                    )}
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                    {tr(
                      'Connecting patients with accredited partner hospitals, senior specialists, and certified interpreters—from triage to recovery.',
                      'Waxay bukaannada ku xidhaa isbitaallada caalamiga ah, dhakhaatiirta takhasuska, iyo turjubaannada—laga bilaabo qiimeynta ilaa bogsooshada.',
                      'نربط المرضى بالمستشفيات المعتمدة وكبار الاستشاريين والمترجمين الطبيين من التقييم الأول وحتى التعافي.',
                      'ታካሚዎችን ከአጋር ሆስፒታሎች፣ ስፔሻሊስት ሐኪሞች እና የተረጋገጡ ተርጓሚዎች ጋር እናገናኛለን።'
                    )}
                  </p>

                  {/* Primary Institution CTA + Secondary Portal Link */}
                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <a
                      href="#referral-request"
                      className="h-12 px-6 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90 active:scale-[0.98] inline-flex items-center gap-2 whitespace-nowrap"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>{tr('Request Medical Referral', 'Codso Qiimeyn & Gudbin', 'طلب استشارة أو إحالة طبية', 'የህክምና ሪፈራል ይጠይቁ')}</span>
                      <ArrowRight size={16} className={isRTL ? 'rotate-180' : ''} />
                    </a>
                    <button
                      type="button"
                      onClick={onLogin}
                      className="h-12 px-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <span>{tr('Staff & Clinician Portal', 'Xafiiska Dhakhaatiirta & Shaqaalaha', 'بوابة الأطباء والكادر', 'የሐኪሞች እና የሰራተኞች መግቢያ')}</span>
                    </button>
                  </div>
                </div>

                {/* Interactive Patient Referral Verification Form */}
                <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                  <label htmlFor="hero-case-lookup" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    {tr(
                      'Track an active patient referral',
                      'La soco xaaladda kiiskaaga gudbinta caafimaadka',
                      'تابع حالة ملف الإحالة الطبية برقم المرجع',
                      'የታካሚውን የሪፈራል ሂደት በመለያ ቁጥር ይከታተሉ'
                    )}
                  </label>
                  <form onSubmit={handleHeroLookup} className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search
                        size={16}
                        className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400`}
                      />
                      <input
                        id="hero-case-lookup"
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={tr(
                          `Referral ID (e.g. ${samplePatientCode})`,
                          `Lambarka kiiska (tusaale: ${samplePatientCode})`,
                          `رقم الملف (مثال: ${samplePatientCode})`,
                          `የመለያ ቁጥር (ለምሳሌ ${samplePatientCode})`
                        )}
                        className={`w-full h-11 ${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary`}
                      />
                    </div>
                    <button
                      type="submit"
                      className="h-11 px-5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {tr('Track Referral', 'Hubi Kiiska', 'متابعة الملف', 'ሁኔታውን ይዩ')}
                    </button>
                  </form>
                </div>
              </motion.div>

              {/* Right Dominant Institutional Clinical Care Photograph */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT }}
                className="lg:col-span-6 flex"
              >
                <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[280px] sm:min-h-[380px] lg:h-full">
                  {!imgErrors.hero ? (
                    <img
                      src={heroCareImg}
                      alt="Senior medical consultant and patient liaison coordinator reviewing patient diagnostic scans"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('hero')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 flex flex-col items-center justify-center p-8 text-center text-white">
                      <HeartPulse size={48} className="text-emerald-400 mb-3" />
                      <p className="font-display font-bold text-lg">{brandName}</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 text-white">
                    <p className="text-xs font-medium text-slate-300 mb-1">
                      {tr('Patient Care & Medical Liaison Desk', 'Xafiiska Daryeelka & Xiriirka Bukaanka', 'مكتب رعاية المرضى والتنسيق الطبي', 'የታካሚ እንክብካቤ ክፍል')}
                    </p>
                    <p className="font-display font-bold text-sm sm:text-base text-white max-w-lg">
                      {tr(
                        'Connecting patients across East Africa with accredited tertiary hospitals.',
                        'Isku-xirka bukaannada Bariga Afrika iyo isbitaallada caalamiga ah.',
                        'ربط المرضى بالمستشفيات التخصصية المعتمدة حول العالم.',
                        'ታካሚዎችን ከታወቁ ዓለም አቀፍ ሆስፒታሎች ጋር እናገናኛለን።'
                      )}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Full-Width 4-Column Institutional Proof Strip */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={cardStaggerContainer}
              className="mt-12 sm:mt-14 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-slate-200 dark:divide-slate-800"
            >
              <motion.div variants={cardItem} className="lg:pe-8">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tr('Patients Assisted', 'Bukaannada La Caawiyay', 'المرضى المستفيدون', 'የታገዙ ታካሚዎች')}
                </p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
                  {patients.length > 0 ? patients.length.toLocaleString() : '140'}+
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {tr('Local & international care', 'Gudaha iyo dibadda', 'رعاية محلية ودولية', 'በሀገር ውስጥ እና በውጭ')}
                </p>
              </motion.div>

              <motion.div variants={cardItem} className="lg:px-8">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tr('Medical Specialists', 'Dhakhaatiirta Takhasuska', 'الأطباء الاستشاريون', 'ስፔሻሊስት ሐኪሞች')}
                </p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
                  {doctors.length > 0 ? doctors.length : '18'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {tr('Accredited board consultants', 'Khubaro caafimaad', 'استشاريون معتمدون', 'የተረጋገጡ ስፔሻሊስቶች')}
                </p>
              </motion.div>

              <motion.div variants={cardItem} className="lg:px-8">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tr('Partner Hospitals', 'Isbitaallada Bahwadaagta', 'المستشفيات الشريكة', 'አጋር ሆስፒታሎች')}
                </p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
                  {partnerHospitalCount}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {tr('Nairobi · Istanbul · Dubai', 'Nayroobi · Istanbuul · Dubai', 'نيروبي · إسطنبول · دبي', 'ናይሮቢ · ኢስታንቡል · ዱባይ')}
                </p>
              </motion.div>

              <motion.div variants={cardItem} className="lg:ps-8">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tr('Medical Interpreters', 'Turjubaannada Caafimaadka', 'المترجمون الطبيون', 'የህክምና ተርጓሚዎች')}
                </p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
                  {translators.length > 0 ? translators.length : '12'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {tr('5 Clinical Languages', '5 Luqadood oo Caafimaad', '5 لغات طبية معتمدة', '5 የህክምና ቋንቋዎች')}
                </p>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* 01. About the Institution — Centered Header + Corridor Infographic + Visual Split */}
        <section id="about" className="py-16 sm:py-24 bg-white dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Section Title */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-3 mb-12 sm:mb-14"
            >
              <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">01</span>
                <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                <span>{tr('About Our Institution', 'Ku Saabsan Hay’adda', 'عن المؤسسة', 'ስለ ተቋማችን')}</span>
              </p>
              <h2
                className="font-display text-3xl sm:text-[2.45rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                {tr(
                  'Medical consultancy built on clinical trust.',
                  'La-talin caafimaad oo ku dhisan kalsooni iyo xirfad.',
                  'استشارات طبية وتنسيق علاجي قائم على الثقة.',
                  'በህክምና ታማኝነት ላይ የተገነባ የህክምና አማካሪ ተቋም።'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
                {tr(
                  `Based at ${institutionAddress}, ${brandName} bridges families and regional clinics directly to accredited tertiary care centers.`,
                  `Xarunteenna ${institutionAddress} waxay si toos ah qoysaska ugu xidhaa isbitaallada caalamiga ah iyadoo wata turjumaad iyo qiimeyn dhakhtar.`,
                  `انطلاقاً من ${institutionAddress}، نوصل المرضى مباشرة إلى المستشفيات الاستشارية المعتمدة بإشراف طبي متكامل.`,
                  `ከ${institutionAddress} በመነሳት ታካሚዎችን ከአጋር ስፔሻሊስት ሆስፒታሎች ጋር በቀጥታ እናገናኛለን።`
                )}
              </p>
            </motion.div>

            {/* Interactive SVG Referral Corridor Infographic */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUpVariants}
              className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 mb-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <Globe2 size={16} style={{ color: accentColor }} />
                  <span>{tr('Cross-Border Medical Referral Network', 'Shabakadda Gudbinta Caafimaadka Gobolka', 'شبكة الإحالات الطبية الإقليمية والدولية', 'ዓለም አቀፍ የህክምና ሪፈራል መረብ')}</span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {tr('Direct Hospital Placement & Turnaround', 'Xilliga Diyaarinta & Gudbinta', 'مسار التنسيق السريع', 'ፈጣን የሪፈራል ሂደት')}
                </span>
              </div>

              <div className="relative">
                {/* Animated SVG Connecting Track (Desktop) */}
                <svg
                  className="hidden md:block absolute top-6 inset-x-10 w-[calc(100%-5rem)] h-6 pointer-events-none"
                  viewBox="0 0 800 24"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <line x1="0" y1="12" x2="800" y2="12" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" className="text-slate-300 dark:text-slate-700" />
                  <motion.line
                    x1="0"
                    y1="12"
                    x2="800"
                    y2="12"
                    stroke={accentColor}
                    strokeWidth="2.5"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.1, ease: EASE_OUT }}
                  />
                </svg>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-5 relative">
                  {corridorHubs.map((hub, idx) => (
                    <motion.div
                      key={hub.city}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: idx * 0.08, ease: EASE_OUT }}
                      className="flex flex-col items-center text-center"
                    >
                      <div
                        className="w-12 h-12 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-mono text-xs font-bold shadow-xs mb-3 relative z-10"
                        style={{ color: accentColor }}
                      >
                        {hub.metric}
                      </div>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">{hub.city}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{hub.label}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* 2-Column Visual + Concise 3-Row Commitments */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUpVariants}
                className="lg:col-span-6 flex"
              >
                <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[260px] sm:min-h-[320px] lg:h-full">
                  {!imgErrors.about ? (
                    <img
                      src={aboutLeadershipImg}
                      alt={`${brandName} multidisciplinary medical board and patient care leadership`}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('about')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 flex flex-col items-center justify-center p-8 text-center text-white">
                      <Building2 size={44} className="text-emerald-400 mb-3" />
                      <p className="font-display font-bold text-lg">{brandName}</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white">
                    <p className="text-xs font-medium text-slate-300 mb-1">
                      {tr('Medical Board & Patient Advocacy', 'Golaha Caafimaadka & Daryeelka Bukaanka', 'الهيئة الطبية ورعاية المرضى', 'የህክምና ቦርድ እና የታካሚ ድጋፍ')}
                    </p>
                    <p className="font-display font-bold text-sm sm:text-base">
                      {tr(
                        'Every case reviewed by senior specialists before referral.',
                        'Kiis kasta waxaa hubiya dhakhaatiir takhasus sare leh.',
                        'تتم مراجعة كل حالة من كبار الاستشاريين قبل السفر.',
                        'እያንዳንዱ ጉዳይ ከጉዞ በፊት በስፔሻሊስቶች ይገመገማል።'
                      )}
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Concise 3 Commitments */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={cardStaggerContainer}
                className="lg:col-span-6 flex flex-col justify-between gap-6 py-1"
              >
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                  <motion.div variants={cardItem} className="py-5 flex items-start gap-4">
                    <span className="font-mono text-xs font-bold pt-0.5 shrink-0" style={{ color: accentColor }}>01.</span>
                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {tr('Physician-Led Case Review', 'Qiimeyn Dhakhaatiir Hoggaamiso', 'تقييم طبي بإشراف الاستشاريين', 'በሐኪሞች የሚመራ ግምገማ')}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {tr(
                          'Clinical histories and scans are vetted before hospital placement.',
                          'Warqadaha iyo sawirrada raajada waa la hubiyaa ka hor safarka.',
                          'مراجعة التاريخ المرضي والأشعة قبل اختيار المستشفى.',
                          'ከሆስፒታል ምደባ በፊት የህክምና ታሪክ እና ምርመራ ይገመገማል።'
                        )}
                      </p>
                    </div>
                  </motion.div>

                  <motion.div variants={cardItem} className="py-5 flex items-start gap-4">
                    <span className="font-mono text-xs font-bold pt-0.5 shrink-0" style={{ color: accentColor }}>02.</span>
                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {tr('Multilingual Patient Accompaniment', 'Turjumaad & Garab-istaag Bukaanka', 'مرافقة طبية وترجمة معتمدة', 'የሁለት ቋንቋ ድጋፍ')}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {tr(
                          'Certified medical interpreters join every report review and doctor consult.',
                          'Turjubaanno shahaado haysta ayaa tarjuma warqadaha iyo kulamada.',
                          'مترجمون معتمدون لترجمة التقارير ومرافقة المرضى في الاستشارات.',
                          'የተረጋገጡ ተርጓሚዎች ሰነዶችን ይተረጉማሉ እና በምክክር ይገኛሉ።'
                        )}
                      </p>
                    </div>
                  </motion.div>

                  <motion.div variants={cardItem} className="py-5 flex items-start gap-4">
                    <span className="font-mono text-xs font-bold pt-0.5 shrink-0" style={{ color: accentColor }}>03.</span>
                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {tr('Transparent Cost Estimates', 'Qorshe Maaliyadeed oo Caddaan ah', 'تقديرات علاجية واضحة وشفافة', 'ግልጽ የወጪ ግምት')}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {tr(
                          'Upfront itemized hospital and consultation fees with zero hidden charges.',
                          'Xisaab cad oo horay loo siiyo qoyska iyadoo aan kharash qarsoon jirin.',
                          'بيان تفصيلي مسبق للتكاليف دون أي رسوم خفية.',
                          'ለምክክር እና ለሆስፒታል ግልጽ የወጪ ዝርዝር ያለ ድብቅ ክፍያ።'
                        )}
                      </p>
                    </div>
                  </motion.div>
                </div>

                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{tr('East Africa & Middle East Corridors', 'Bariga Afrika & Bariga Dhexe', 'مسارات شرق أفريقيا والشرق الأوسط', 'ምስራቅ አፍሪካ እና መካከለኛው ምስራቅ')}</span>
                  <a href="#specialties" className="font-semibold hover:underline inline-flex items-center gap-1" style={{ color: accentColor }}>
                    <span>{tr('Meet our medical board', 'Eeg dhakhaatiirta', 'استعرض الأطباء', 'ሐኪሞችን ይመልከቱ')}</span>
                    <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 02. Medical & Referral Services — Centered Header + Visual Turnaround Infographic + Lean Bento */}
        <section id="services" className="py-16 sm:py-24 bg-slate-50/70 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Section Title */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-3 mb-12"
            >
              <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">02</span>
                <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                <span>{tr('Specialized Care & Referral Services', 'Daryeelka & Adeegyada Caafimaadka', 'خدمات الرعاية والتنسيق الطبي', 'ልዩ የህክምና እና የሪፈራል አገልግሎቶች')}</span>
              </p>
              <h2
                className="font-display text-3xl sm:text-[2.45rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                {tr(
                  'Dedicated care from diagnosis to recovery.',
                  'Daryeel caafimaad laga bilaabo ogaanshaha ilaa bogsooshada.',
                  'رعاية طبية شاملة من التشخيص حتى التعافي.',
                  'ከምርመራ እስከ ሙሉ ማገገም የሚዘልቅ እንክብካቤ።'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                {tr(
                  'Four specialized clinical units delivering triage, consultations, lab readiness, and translation.',
                  'Afar waaxood oo caafimaad oo bixiya qiimeyn, la-talin, shaybaar, iyo turjumaad.',
                  'أربعة أقسام طبية متكاملة للفرز والاستشارات والتحاليل والترجمة.',
                  'ልየታ፣ ምክክር፣ የላብራቶሪ ዝግጅት እና ትርጉም የሚሰጡ አራት ክፍሎች።'
                )}
              </p>
            </motion.div>

            {/* Compact Turnaround Visual Infographic */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUpVariants}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 mb-8"
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2">
                  <Activity size={15} style={{ color: accentColor }} />
                  <span>{tr('Clinical Coordination Turnaround Benchmarks', 'Xawaaraha Adeegga & Jawaabta Bukaanka', 'مؤشرات سرعة الاستجابة والتنسيق الطبي', 'የህክምና አገልግሎት የጊዜ መለኪያ')}</span>
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">24/7 SLA</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {turnaroundBars.map((bar, idx) => (
                  <div key={bar.label} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{bar.label}</span>
                      <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{bar.time}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: accentColor }}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${bar.pct}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, delay: idx * 0.08, ease: EASE_OUT }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Lean Asymmetric Bento Cards */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={cardStaggerContainer}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {/* 01. Hospital Placement & Triage */}
              <motion.div
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch"
              >
                <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-mono text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                        01 · {tr('Referral Unit', 'Waaxda Gudbinta', 'وحدة الإحالات', 'የሪፈራል ክፍል')}
                      </span>
                      <Building2 size={16} className="text-slate-400 shrink-0" />
                    </div>
                    <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug mb-2">
                      {tr('International Hospital Referrals', 'Gudbinta Isbitaallada Caalamiga ah', 'التنسيق مع المستشفيات الدولية', 'ዓለም አቀፍ የሆስፒታል ሪፈራል')}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {tr(
                        'Rapid clinical triage, specialist matching, official admission letters, and coordinated medical travel.',
                        'Qiimeyn degdeg ah, warqadaha aqoonsiga isbitaalka, iyo qabanqaabinta safarka caafimaadka.',
                        'فرز سريع للحالات ومطابقة التخصص وإصدار خطابات القبول وتنسيق السفر العلاجي.',
                        'ፈጣን ልየታ፣ የስፔሻሊስት ምደባ፣ የመቀበያ ደብዳቤዎች እና የህክምና ጉዞ ቅንጅት።'
                      )}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {tr('Hospital Admission · Priority Triage', 'Aqoonsi Isbitaal · Qiimeyn Degdeg ah', 'قبول المستشفى · أولوية طبية', 'የሆስፒታል ምደባ · ቅድሚያ ልየታ')}
                  </p>
                </div>
                <div className="md:col-span-5 min-h-[200px] bg-slate-100 dark:bg-slate-800 relative">
                  {!imgErrors.triage ? (
                    <img
                      src={triageScanImg}
                      alt="Specialist physician reviewing patient diagnostic imaging"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('triage')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300 p-6">
                      <Stethoscope size={36} />
                    </div>
                  )}
                </div>
              </motion.div>

              {/* 02. Specialist Consultations */}
              <motion.div
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-mono text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                      02 · {tr('Medical Board', 'Golaha Dhakhaatiirta', 'الاستشارات الطبية', 'የስፔሻሊስት ቦርድ')}
                    </span>
                    <Stethoscope size={16} className="text-slate-400 shrink-0" />
                  </div>
                  <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug mb-2">
                    {tr('Specialist Second Opinions', 'La-talinta & Ra’yiga Labaad', 'الاستشارات والرأي الثاني', 'የስፔሻሊስት ምክክር')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(
                      'In-person and video evaluations with board specialists delivering confirmed diagnoses before travel.',
                      'La-talin toos ah iyo fogaan-arag oo aad ku helayso ogaansho sugan ka hor safarka.',
                      'استشارات مباشرة وعن بُعد مع كبار الأطباء لتأكيد التشخيص وخطة العلاج.',
                      'ከጉዞ በፊት የተረጋገጠ ምርመራ ለማግኘት በአካል እና በቪዲዮ የስፔሻሊስት ምክክር።'
                    )}
                  </p>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {tr('Senior Consultants · Treatment Plans', 'Khubaro Takhasus · Qorshe Daaweyn', 'استشاريون معتمدون · خطط علاجية', 'ከፍተኛ ስፔሻሊስቶች · የህክምና እቅድ')}
                </p>
              </motion.div>

              {/* 03. Diagnostics Readiness */}
              <motion.div
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-mono text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                      03 · {tr('Diagnostics', 'Shaybaarka', 'المختبر والأشعة', 'ምርመራ')}
                    </span>
                    <FlaskConical size={16} className="text-slate-400 shrink-0" />
                  </div>
                  <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug mb-2">
                    {tr('Lab Panels & Radiology Prep', 'Diyaarinta Shaybaarka & Raajada', 'المختبر والأشعة التشخيصية', 'የላብራቶሪ እና የራጅ ዝግጅት')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(
                      'Pre-coordinated blood work, MRI/CT imaging, and pathology files ready on arrival day.',
                      'Baaritaanno diyaar ah ka hor safarka si isbitaalku isla maalinta koowaad wax u qabto.',
                      'تجهيز التحاليل والأشعة المقطعية مسبقاً لتسريع بدء العلاج بالمستشفى.',
                      'ተቀባይ ሆስፒታሎች በመጀመሪያው ቀን ህክምና እንዲጀምሩ አስቀድመው የተዘጋጁ ምርመራዎች።'
                    )}
                  </p>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {tr('MRI · CT · Pathology Summaries', 'MRI · CT · Natiijooyinka Shaybaarka', 'الأشعة · التحاليل · الجاهزية', 'MRI · CT · ላብራቶሪ')}
                </p>
              </motion.div>

              {/* 04. Medical Translation & Accompaniment with Visual Language Matrix */}
              <motion.div
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch"
              >
                <div className="md:col-span-5 min-h-[200px] bg-slate-100 dark:bg-slate-800 relative order-2 md:order-1">
                  {!imgErrors.interpreter ? (
                    <img
                      src={interpreterConsultImg}
                      alt="Certified medical interpreter assisting a patient during a specialist doctor consultation"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('interpreter')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300 p-6">
                      <Languages size={36} />
                    </div>
                  )}
                </div>
                <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5 order-1 md:order-2">
                  <div>
                    <div className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-mono text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                        04 · {tr('Language Advocacy', 'Turjumaadda', 'الترجمة الطبية', 'የቋንቋ ድጋፍ')}
                      </span>
                      <Languages size={16} className="text-slate-400 shrink-0" />
                    </div>
                    <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug mb-2">
                      {tr('Medical Translation & Family Support', 'Turjumaadda & Garab-istaagga Bukaanka', 'الترجمة الطبية ومرافقة الأسرة', 'የህክምና ትርጉም እና የቤተሰብ ድጋፍ')}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                      {tr(
                        'Certified interpreters translate dossiers and accompany families live during doctor consultations.',
                        'Turjubaanno shahaado haysta ayaa tarjuma warbixinnada kana qayb-gala kulamada dhakhtarka.',
                        'مترجمون معتمدون لترجمة التقارير ومرافقة المرضى في الاستشارات المباشرة.',
                        'የተረጋገጡ ተርጓሚዎች ሰነዶችን ይተረጉማሉ እና በምክክሩ ወቅት ከቤተሰቦች ጋር ይገኛሉ።'
                      )}
                    </p>
                    {/* Visual Language Coverage Matrix Infographic */}
                    <div className="grid grid-cols-5 gap-1.5 pt-2 text-center">
                      {['SO', 'AR', 'TR', 'EN', 'AM'].map(code => (
                        <div key={code} className="py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{code}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {tr('Somali · Arabic · Turkish · English · Amharic', 'Soomaali · Carabi · Turki · Ingiriisi · Amxaari', 'صومالي · عربي · تركي · إنجليزي · أمهرية', 'ሶማሊኛ · አረብኛ · ቱርክኛ · እንግሊዝኛ · አማርኛ')}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* 03. Accredited Medical Board & 04. Connected Care Journey Infographic */}
        <section id="specialties" className="py-16 sm:py-24 bg-white dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Section Title + Unclipped Centered Specialty Filter */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-4 mb-10"
            >
              <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">03</span>
                <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                <span>{tr('Accredited Medical Board', 'Golaha Dhakhaatiirta Takhasuska', 'الهيئة الطبية الاستشارية', 'የተረጋገጠ የህክምና ቦርድ')}</span>
              </p>
              <h2
                className="font-display text-3xl sm:text-[2.45rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                {tr(
                  'Consulting specialists across partner hospitals.',
                  'Dhakhaatiirta takhasuska ee isbitaallada bahwadaagta ah.',
                  'نخبة الأطباء الاستشاريين في مستشفياتنا الشريكة.',
                  'በአጋር ሆስፒታሎች የሚገኙ ስፔሻሊስት ሐኪሞች።'
                )}
              </h2>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-1.5">
                {specialties.slice(0, 6).map(spec => {
                  const isActive = selectedSpecialty === spec;
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => setSelectedSpecialty(spec)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                        isActive
                          ? 'text-white border-transparent shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      style={isActive ? { backgroundColor: accentColor } : undefined}
                    >
                      {spec === 'All' ? tr('All Specialties', 'Dhammaan', 'جميع التخصصات', 'ሁሉም') : spec}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* Balanced Specialists Grid (No Orphan Blank Slots) */}
            {filteredDoctors.length > 0 ? (
              <motion.div
                key={selectedSpecialty}
                initial="hidden"
                animate="visible"
                variants={cardStaggerContainer}
                className={`grid gap-5 ${doctorGridColsClass}`}
              >
                {filteredDoctors.map(doc => {
                  const hasUniqueSub = doc.subSpecialty && doc.subSpecialty.trim().toLowerCase() !== (doc.specialty || '').trim().toLowerCase();
                  return (
                    <motion.div
                      key={doc.id}
                      variants={cardItem}
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      className="p-6 rounded-2xl bg-slate-50/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-medium">{doc.doctorCode}</span>
                          <span>{doc.status}</span>
                        </div>
                        <div>
                          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                            {doc.fullName || `${doc.title || 'Dr.'} ${doc.firstName || ''} ${doc.lastName || ''}`.trim()}
                          </h3>
                          <p className="text-sm font-medium mt-0.5" style={{ color: accentColor }}>
                            {doc.specialty}
                            {hasUniqueSub ? ` · ${doc.subSpecialty}` : ''}
                          </p>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                          <Building2 size={14} className="shrink-0 text-slate-400" />
                          <span className="truncate">{doc.hospitalAffiliation} ({doc.country})</span>
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[65%]">
                          {(doc.languages || []).join(' · ')}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          ${doc.consultationFee}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            ) : (
              <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                {tr('No specialists matched this department.', 'Lama helin dhakhaatiir ku jira qaybtan.', 'لا يوجد أطباء في هذا التخصص حالياً.', 'በዚህ ስፔሻሊቲ የተመዘገቡ ሐኪሞች የሉም።')}
              </div>
            )}

            {/* 04. Connected 4-Step Care Journey Infographic */}
            <div id="workflow" className="mt-20 pt-16 border-t border-slate-200 dark:border-slate-800 scroll-mt-24">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                variants={fadeUpVariants}
                className="max-w-3xl mx-auto text-center space-y-3 mb-12"
              >
                <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                  <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">04</span>
                  <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                  <span>{tr('Patient Care Journey', 'Socodka Daryeelka Bukaanka', 'رحلة المريض العلاجية', 'የታካሚ የህክምና ጉዞ')}</span>
                </p>
                <h2
                  className="font-display text-3xl sm:text-[2.2rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.14]"
                  style={{ textWrap: 'balance' }}
                >
                  {tr(
                    'Four steps from medical inquiry to care.',
                    'Afar tallaabo laga bilaabo codsiga ilaa daaweynta.',
                    'أربع خطوات واضحة من الاستشارة حتى العلاج.',
                    'ከህክምና ጥያቄ እስከ እንክብካቤ በአራት ደረጃዎች።'
                  )}
                </h2>
              </motion.div>

              {/* Visual Connected Timeline Infographic */}
              <div className="relative">
                <div className="hidden lg:block absolute top-6 inset-x-16 h-0.5 bg-slate-200 dark:bg-slate-800" aria-hidden="true">
                  <motion.div
                    className="h-full"
                    style={{ backgroundColor: accentColor }}
                    initial={{ width: 0 }}
                    whileInView={{ width: '100%' }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: EASE_OUT }}
                  />
                </div>

                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  variants={cardStaggerContainer}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative"
                >
                  {careJourneySteps.map(step => {
                    const StepIcon = step.icon;
                    return (
                      <motion.div
                        key={step.num}
                        variants={cardItem}
                        className="flex flex-col items-center text-center"
                      >
                        <div
                          className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs mb-4 relative z-10"
                          style={{ color: accentColor }}
                        >
                          <StepIcon size={20} />
                        </div>
                        <div className="w-full p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs mb-2">
                              <span className="font-mono font-bold" style={{ color: accentColor }}>{step.num}</span>
                              <span className="text-slate-500 dark:text-slate-400">{step.time}</span>
                            </div>
                            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1.5">
                              {step.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {step.desc}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* 05. Dark Architectural Band: Radial Clinical Gauges + Concise Voices */}
        <section id="standards" className="py-16 sm:py-24 bg-slate-950 text-white border-b border-slate-900 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Centered Section Title */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-3"
            >
              <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide text-emerald-400">
                <span className="font-mono tabular-nums text-slate-500">05</span>
                <span className="w-6 h-px bg-emerald-400/50" aria-hidden="true" />
                <span>{tr('Clinical Ethics & Confidentiality', 'Anshaxa Caafimaadka & Sirta Bukaanka', 'الأخلاقيات الطبية وسرية المرضى', 'የህክምና ስነ-ምግባር እና ሚስጥራዊነት')}</span>
              </p>
              <h2
                className="font-display text-3xl sm:text-[2.45rem] font-extrabold tracking-[-0.025em] text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                {tr(
                  'Strict patient privacy and clinical accountability.',
                  'Ilaalinta sirta bukaanka iyo masuuliyadda caafimaadka.',
                  'حماية صارمة لخصوصية المرضى ومسؤولية سريرية موثوقة.',
                  'ጥብቅ የታካሚ ሚስጥር ጥበቃ እና የህክምና ተጠያቂነት።'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
                {tr(
                  'Only the assigned specialist, care coordinator, and certified interpreter handling your case may access your medical file.',
                  'Kaliya dhakhtarka ku xilsaaran, sarkaalka daryeelka, iyo turjubaankaaga ayaa arki kara xogtaada caafimaad.',
                  'لا يطلع على الملف الطبي سوى الطبيب المعني ومنسق الحالة والمترجم المعتمد.',
                  'የህክምና መረጃዎን የሚያዩት የተመደበው ሐኪም፣ አስተባባሪ እና ተርጓሚ ብቻ ናቸው።'
                )}
              </p>
            </motion.div>

            {/* Animated SVG Radial Gauge Infographic Row */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={cardStaggerContainer}
              className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto"
            >
              {outcomeGauges.map(gauge => {
                const radius = 34;
                const circumference = 2 * Math.PI * radius;
                const targetOffset = circumference - (gauge.pct / 100) * circumference;
                return (
                  <motion.div
                    key={gauge.label}
                    variants={cardItem}
                    className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-4"
                  >
                    <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                        <circle
                          cx="40"
                          cy="40"
                          r={radius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="6"
                          className="text-slate-800"
                        />
                        <motion.circle
                          cx="40"
                          cy="40"
                          r={radius}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          initial={{ strokeDashoffset: circumference }}
                          whileInView={{ strokeDashoffset: targetOffset }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.9, ease: EASE_OUT }}
                        />
                      </svg>
                      <span className="absolute font-mono tabular-nums text-xs font-bold text-white">
                        {gauge.value}
                      </span>
                    </div>
                    <div>
                      <p className="font-display font-bold text-sm text-white">{gauge.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {tr('Verified Institutional Standard', 'Heerka La Xaqiijiyay', 'معيار مؤسسي معتمد', 'የተረጋገጠ መስፈርት')}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Concise Clinical & Family Voices */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={cardStaggerContainer}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch"
            >
              <motion.div variants={cardItem} className="p-6 sm:p-7 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-5">
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {tr(
                    '"Before coordinated board review, patients traveled with untranslated scans and lost precious days. Now hospital specialists receive verified translated files within 18 hours."',
                    '"Horay bukaannadu waxay u safri jireen iyagoon wadan baaritaan la turjumay. Hadda isbitaalladu waxay helaan fayl dhammaystiran 18 saac gudahood."',
                    '"اليوم تصل تقارير المرضى المراجعة والمترجمة بدقة إلى المستشفيات الاستشارية خلال أقل من 18 ساعة."',
                    '"አሁን የተረጋገጡ እና የተተረጎሙ የህክምና ሰነዶች በ18 ሰዓት ውስጥ ለስፔሻሊስት ሆስፒታሎች ይደርሳሉ።"'
                  )}
                </p>
                <div className="pt-4 border-t border-slate-800">
                  <p className="font-display font-bold text-sm text-white">Dr. Halima Warsame Farah</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {tr('Chief Medical Advisor · Cardiology Board', 'La-taliyaha Sare · Guddiga Wadnaha', 'كبير المستشارين الطبيين', 'ዋና የህክምና አማካሪ')}
                  </p>
                </div>
              </motion.div>

              <motion.div variants={cardItem} className="p-6 sm:p-7 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-5">
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {tr(
                    '"Upfront hospital fee estimates, scheduled specialist consultations, and dedicated interpreters give families clarity and peace of mind throughout treatment."',
                    '"Qiimaha isbitaalka oo cad, ballan diyaarsan, iyo turjubaan u gaar ah waxay qoyska siiyaan xasilooni buuxda."',
                    '"وضوح التكاليف والمرافقة الطبية الموثوقة والمترجم المخصص تمنح كل أسرة راحة واطمئناناً."',
                    '"ግልጽ የሆስፒታል ወጪ ግምት፣ የተቀናጀ ቀጠሮ እና የቋንቋ አጋዥ ለቤተሰቦች እረፍት ይሰጣሉ።"'
                  )}
                </p>
                <div className="pt-4 border-t border-slate-800">
                  <p className="font-display font-bold text-sm text-white">Abdirahman Yusuf Duale</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {tr('Director of Patient Relations · International Liaison', 'Agaasimaha Xiriirka Bukaanka', 'مدير علاقات المرضى والتنسيق الدولي', 'የታካሚ ግንኙነት ዳይሬክተር')}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* 06. FAQ + 07. Consultation & Referral Request — Centered Headings */}
        <section id="referral-request" className="py-16 sm:py-24 bg-white dark:bg-slate-900/40 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
            {/* 06. Centered FAQ Section */}
            <div className="pb-16 border-b border-slate-200 dark:border-slate-800">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                variants={fadeUpVariants}
                className="max-w-2xl mx-auto text-center space-y-3 mb-10"
              >
                <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                  <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">06</span>
                  <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                  <span>{tr('Frequently Asked Questions', 'Su’aalaha Badanaa La Isweydiiyo', 'الأسئلة الشائعة', 'ተደጋግመው የሚጠየቁ ጥያቄዎች')}</span>
                </p>
                <h2
                  className="font-display text-3xl sm:text-[2.2rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.14]"
                  style={{ textWrap: 'balance' }}
                >
                  {tr('Patient & Family Guidance', 'Tilmaamaha Bukaanka & Qoyska', 'إرشادات المرضى والأسر', 'ለታካሚዎች እና ለቤተሰቦች መመሪያ')}
                </h2>
              </motion.div>

              <div className="max-w-3xl mx-auto space-y-3">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-50/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start font-semibold text-sm sm:text-base text-slate-900 dark:text-white cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          size={18}
                          className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: EASE_OUT }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-4 pt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/80 dark:border-slate-800">
                              {item.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 07. Centered Header + Validated Patient Consultation & Referral Intake Desk */}
            <div>
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                variants={fadeUpVariants}
                className="max-w-2xl mx-auto text-center space-y-3 mb-12"
              >
                <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                  <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">07</span>
                  <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                  <span>{tr('Patient Reception & Referral Desk', 'Xafiiska Qaabilaadda Bukaanka', 'مكتب استقبال المرضى والإحالات', 'የታካሚ መቀበያ እና የሪፈራል ቢሮ')}</span>
                </p>
                <h2
                  className="font-display text-3xl sm:text-[2.2rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.14]"
                  style={{ textWrap: 'balance' }}
                >
                  {tr(
                    'Schedule a consultation or hospital referral.',
                    'Codso qiimeyn dhakhtar ama gudbin isbitaal.',
                    'اطلب استشارة تخصصية أو تقييماً لإحالة طبية.',
                    'የስፔሻሊስት ምክክር ወይም ሪፈራል ይጠይቁ።'
                  )}
                </h2>
              </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* Institution Contact & Coordination Desk Info */}
                <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin size={16} className="text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tr('Main Medical Center', 'Xarunta Dhexe ee Hay’adda', 'المقر الرئيسي', 'ዋና ማዕከል')}
                      </p>
                      <p className="font-medium text-slate-900 dark:text-white">{institutionAddress}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    <Mail size={16} className="text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tr('Medical Board Email', 'Iimaylka Xafiiska', 'بريد الاستشارات', 'ኢሜይል')}
                      </p>
                      <a href={`mailto:${institutionEmail}`} className="font-mono font-medium text-slate-900 dark:text-white hover:underline">
                        {institutionEmail}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    <Phone size={16} className="text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tr('24/7 Patient Helpline', 'Khadka Degdegga (24/7)', 'خط المساعدة المباشر', 'የ24/7 ስልክ መስመር')}
                      </p>
                      <a href={`tel:${institutionPhone.replace(/\s+/g, '')}`} className="font-mono font-medium text-slate-900 dark:text-white hover:underline">
                        {institutionPhone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    <Clock size={16} className="text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tr('Walk-In & Consultation Hours', 'Saacadaha Xafiiska', 'ساعات العمل', 'የስራ ሰዓታት')}
                      </p>
                      <p className="text-slate-800 dark:text-slate-200">
                        {tr('Saturday – Thursday, 08:00 – 20:00 EAT', 'Sabti – Khamiis, 08:00 – 20:00 EAT', 'السبت – الخميس، 08:00 ص – 08:00 م', 'ቅዳሜ – ሐሙስ፣ 08:00 – 20:00')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Validated Patient Care Evaluation Form */}
                <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {submittedRef ? (
                    <div className="py-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                        <CheckCircle2 size={24} />
                      </div>
                      <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {tr('Medical Request Received', 'Codsigaaga Caafimaad Waa La Helay', 'تم استلام طلبكم الطبي بنجاح', 'የህክምና ጥያቄዎ ደርሷል')}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                        {tr(
                          'Our patient coordinator will contact you shortly. Keep your reference number below.',
                          'Sarkaalka xiriirka bukaanka ayaa dhowaan kula soo xiriiri doona. Keydso lambarkan.',
                          'سيتواصل معك منسق رعاية المرضى قريباً. احتفظ برقم المرجع.',
                          'አስተባባሪያችን በቅርቡ ያገኝዎታል። የማጣቀሻ ቁጥሩን ይያዙ።'
                        )}
                      </p>
                      <p className="font-mono text-base font-bold" style={{ color: accentColor }}>
                        {submittedRef}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedRef(null);
                          setInquiryForm({
                            fullName: '',
                            contact: '',
                            specialty: 'Cardiology',
                            languagePair: 'Somali <-> English',
                            notes: ''
                          });
                        }}
                        className="h-10 px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {tr('Submit Another Request', 'Dir Codsi Kale', 'إرسال طلب آخر', 'ሌላ ጥያቄ ያቅርቡ')}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleInquirySubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="ref-fullname" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            {tr('Patient or Representative Name', 'Magaca Bukaanka ama Wakiilka', 'اسم المريض أو الممثل', 'የታካሚ ወይም የተወካይ ስም')}
                          </label>
                          <input
                            id="ref-fullname"
                            type="text"
                            value={inquiryForm.fullName}
                            onChange={e => setInquiryForm(prev => ({ ...prev, fullName: e.target.value }))}
                            placeholder={tr('e.g. Amina Hassan Mohamed', 'Tusaale: Aamina Xasan Maxamed', 'مثال: أمينة حسن محمد', 'ለምሳሌ አሚና ሀሰን')}
                            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label htmlFor="ref-contact" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            {tr('Phone or Email Address', 'Telefoonka ama Iimaylka', 'رقم الهاتف أو البريد الإلكتروني', 'ስልክ ወይም ኢሜይል')}
                          </label>
                          <input
                            id="ref-contact"
                            type="text"
                            value={inquiryForm.contact}
                            onChange={e => setInquiryForm(prev => ({ ...prev, contact: e.target.value }))}
                            placeholder="+252 ... / name@domain.com"
                            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="ref-specialty" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            {tr('Medical Department', 'Takhasuska Caafimaadka', 'التخصص الطبي', 'የህክምና ክፍል')}
                          </label>
                          <select
                            id="ref-specialty"
                            value={inquiryForm.specialty}
                            onChange={e => setInquiryForm(prev => ({ ...prev, specialty: e.target.value }))}
                            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                          >
                            <option value="Cardiology">Cardiology</option>
                            <option value="Oncology">Oncology</option>
                            <option value="Neurosurgery">Neurosurgery</option>
                            <option value="Orthopedics">Orthopedics</option>
                            <option value="Nephrology">Nephrology</option>
                            <option value="General Diagnostics">General Diagnostics</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="ref-language" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            {tr('Consultation Language', 'Luqadda La-talinta', 'لغة الاستشارة', 'የምክክር ቋንቋ')}
                          </label>
                          <select
                            id="ref-language"
                            value={inquiryForm.languagePair}
                            onChange={e => setInquiryForm(prev => ({ ...prev, languagePair: e.target.value }))}
                            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                          >
                            <option value="Somali <-> English">Somali &lt;-&gt; English</option>
                            <option value="Somali <-> Turkish">Somali &lt;-&gt; Turkish</option>
                            <option value="Arabic <-> English">Arabic &lt;-&gt; English</option>
                            <option value="Amharic <-> English">Amharic &lt;-&gt; English</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="ref-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          {tr('Brief Summary (Optional)', 'Faahfaahin Kooban', 'ملخص الحالة (اختياري)', 'አጭር ማብራሪያ (አማራጭ)')}
                        </label>
                        <textarea
                          id="ref-notes"
                          rows={2}
                          value={inquiryForm.notes}
                          onChange={e => setInquiryForm(prev => ({ ...prev, notes: e.target.value }))}
                          placeholder={tr(
                            'Symptoms, prior reports, or preferred destination...',
                            'Qor calaamadaha ama dalka aad doorbidayso...',
                            'الأعراض أو الفحوصات أو الوجهة المطلوبة...',
                            'ዋና ምልክቶች ወይም የቀድሞ ምርመራ...'
                          )}
                          className="w-full p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                        />
                      </div>

                      {inquiryError && (
                        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                          {inquiryError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                        <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                          <ShieldCheck size={14} />
                          <span>{tr('Confidential medical intake', 'Sir caafimaad oo la ilaaliyay', 'سرية طبية تامة', 'በጥብቅ ሚስጥር የተጠበቀ')}</span>
                        </span>
                        <button
                          type="submit"
                          className="h-11 px-6 rounded-xl text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90"
                          style={{ backgroundColor: accentColor }}
                        >
                          {tr('Submit Care Inquiry', 'Dir Codsiga Daryeelka', 'إرسال طلب الرعاية', 'ጥያቄውን ያስገቡ')}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Institutional Footer */}
        <footer className="bg-slate-950 text-slate-400 pt-14 pb-10 border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-900">
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-center gap-2.5 text-white">
                  {universityInfo?.logoUrl ? (
                    <img
                      src={universityInfo.logoUrl}
                      alt={brandName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: accentColor }}
                    >
                      <HeartPulse size={18} />
                    </span>
                  )}
                  <span className="font-display font-extrabold text-lg tracking-tight">{brandName}</span>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                  {tr(
                    'International medical consultancy connecting patients with accredited specialists, interpreters, and partner hospitals.',
                    'Hay’ad la-talin caafimaad oo bukaannada ku xidha dhakhaatiir takhasus leh, turjubaanno, iyo isbitaallo la aqoonsan yahay.',
                    'مؤسسة استشارات طبية تربط المرضى بالاستشاريين والمترجمين والمستشفيات المعتمدة.',
                    'ታካሚዎችን ከስፔሻሊስት ሐኪሞች፣ ተርጓሚዎች እና አጋር ሆስፒታሎች ጋር የሚያገናኝ ተቋም።'
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <LanguageSelector />
                  <ThemeDropdown />
                </div>
              </div>

              <div className="md:col-span-3 space-y-3">
                <h4 className="text-xs font-semibold text-white">
                  {tr('Institution', 'Hay’adda', 'المؤسسة', 'ተቋሙ')}
                </h4>
                <ul className="space-y-2.5 text-sm">
                  <li><a href="#about" className="hover:text-white transition-colors">{tr('About Us', 'Nagu Saabsan', 'من نحن', 'ስለ እኛ')}</a></li>
                  <li><a href="#services" className="hover:text-white transition-colors">{tr('Medical Services', 'Adeegyada Caafimaadka', 'الخدمات الطبية', 'የህክምና አገልግሎቶች')}</a></li>
                  <li><a href="#specialties" className="hover:text-white transition-colors">{tr('Medical Board', 'Golaha Dhakhaatiirta', 'الأطباء الاستشاريون', 'የህክምና ቦርድ')}</a></li>
                  <li><a href="#workflow" className="hover:text-white transition-colors">{tr('Care Journey', 'Socodka Daryeelka', 'رحلة العلاج', 'የህክምና ሂደት')}</a></li>
                  <li><a href="#referral-request" className="hover:text-white transition-colors">{tr('Request Consultation', 'Codso La-talin', 'طلب استشارة', 'ምክክር ይጠይቁ')}</a></li>
                </ul>
              </div>

              <div className="md:col-span-4 space-y-3">
                <h4 className="text-xs font-semibold text-white">
                  {tr('Regional Corridors & Office', 'Xarumaha & Xiriirka', 'المقر ومسارات الرعاية', 'የአገልግሎት መስመሮች እና አድራሻ')}
                </h4>
                <ul className="space-y-2.5 text-sm text-slate-400">
                  <li>{institutionAddress}</li>
                  <li>{tr('Partner Hubs: Hargeisa · Mogadishu · Nairobi · Istanbul · Dubai', 'Xarumaha: Hargeysa · Muqdisho · Nayroobi · Istanbuul · Dubai', 'الشركاء: هرجيسا · مقديشو · نيروبي · إسطنبول · دبي', 'አጋሮች: ሃርጌሳ · ሞቃዲሾ · ናይሮቢ · ኢስታንቡል · ዱባይ')}</li>
                  <li className="font-mono text-xs">{institutionPhone}</li>
                  <li className="font-mono text-xs">{institutionEmail}</li>
                </ul>
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <p>
                © {new Date().getFullYear()} {brandName}. {tr('All rights reserved.', 'Dhammaan xuquuqdu way dhowran tahay.', 'جميع الحقوق محفوظة.', 'መብቱ በህግ የተጠበቀ ነው።')}
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setIsLookupModalOpen(true)}
                  className="hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {tr('Track Patient Referral', 'Hubi Kiiska Bukaanka', 'متابعة ملف الإحالة', 'የታካሚ ሪፈራል ይከታተሉ')}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onLogin}
                  className="hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {tr('Staff & Clinician Portal', 'Xafiiska Shaqaalaha', 'بوابة الأطباء والكادر', 'የሰራተኞች መግቢያ')}
                </button>
              </div>
            </div>
          </div>
        </footer>

        {/* Patient Case Verification Dossier Modal */}
        {isLookupModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs" onClick={closeLookupModal} />

            {!dossierPatient ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 w-full max-w-md"
              >
                <button
                  type="button"
                  onClick={closeLookupModal}
                  aria-label="Close modal"
                  className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer`}
                >
                  <X size={18} />
                </button>
                <div className="space-y-2 mb-6">
                  <p className="text-xs font-semibold" style={{ color: accentColor }}>
                    {tr('Referral Status Verification', 'Xaqiijinta Gudbinta Bukaanka', 'التحقق من ملف الإحالة', 'የሪፈራል ሁኔታ ማረጋገጫ')}
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {tr('Patient Referral Summary', 'Faahfaahinta Kiiska Bukaanka', 'ملخص ملف إحالة المريض', 'የታካሚ ሪፈራል ማጠቃለያ')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr(
                      `Enter a verified Referral ID (e.g. ${samplePatientCode}).`,
                      `Geli lambarka tixraaca (tusaale: ${samplePatientCode}).`,
                      `أدخل رقم المرجع (مثال: ${samplePatientCode}).`,
                      `የማጣቀሻ ቁጥሩን (ለምሳሌ ${samplePatientCode}) ያስገቡ።`
                    )}
                  </p>
                </div>

                <form onSubmit={handleModalLookup} className="space-y-4">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={samplePatientCode}
                    autoFocus
                    className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono font-bold text-slate-900 dark:text-white uppercase focus:outline-none focus:border-primary"
                  />
                  {searchError && (
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{searchError}</p>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSearchQuery(samplePatientCode)}
                      className="text-xs font-semibold hover:underline cursor-pointer"
                      style={{ color: accentColor }}
                    >
                      {tr('Use sample ID', 'Isticmaal tusaale', 'استخدام رقم تجريبي', 'ናሙና መለያ ይጠቀሙ')}
                    </button>
                    <button
                      type="submit"
                      className="h-10 px-5 rounded-xl text-white text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: accentColor }}
                    >
                      {tr('Check Status', 'Hubi Kiiska', 'تحقق الآن', 'አረጋግጥ')}
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden text-start"
              >
                <div className="p-6 sm:p-7 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs font-bold" style={{ color: accentColor }}>
                      {(dossierPatient as any).patientCode || (dossierPatient as any).patientId} · {dossierPatient.caseStatus}
                    </p>
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                      {dossierPatient.fullName || `${dossierPatient.firstName || ''} ${dossierPatient.lastName || ''}`.trim()}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {dossierPatient.requiredSpecialty || dossierPatient.specialtyRequired || 'General Triage'} · {dossierPatient.requiredLanguagePair || dossierPatient.languagePairRequired || 'English'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeLookupModal}
                    aria-label="Close dossier"
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-6 sm:p-7 overflow-y-auto space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                        <Stethoscope size={13} />
                        <span>{tr('Consulting Specialist', 'Dhakhtarka Loo Xilsaaray', 'الطبيب الاستشاري', 'የተመደበው ስፔሻሊስት')}</span>
                      </p>
                      <p className="font-bold text-sm text-slate-900 dark:text-white">
                        {assignedDoctorForDossier?.fullName || tr('Under Medical Board Review', 'Qiimeyn ayuu ku jiraa', 'قيد المراجعة الطبية', 'በግምገማ ላይ')}
                      </p>
                      {assignedDoctorForDossier && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {assignedDoctorForDossier.specialty} · {assignedDoctorForDossier.hospitalAffiliation}
                        </p>
                      )}
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                        <UserCheck size={13} />
                        <span>{tr('Assigned Medical Interpreter', 'Turjubaanka Loo Xilsaaray', 'المترجم الطبي المعين', 'የተመደበው ተርጓሚ')}</span>
                      </p>
                      <p className="font-bold text-sm text-slate-900 dark:text-white">
                        {assignedTranslatorForDossier?.fullName || tr('Awaiting Language Pairing', 'Sugaya Turjubaan', 'بانتظار التعيين', 'በመጠባበቅ ላይ')}
                      </p>
                      {assignedTranslatorForDossier && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {(assignedTranslatorForDossier.languagePairs || []).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        <span>{tr('Scheduled Consultations', 'Ballamaha La-talinta', 'المواعيد المجدولة', 'የተያዙ ቀጠሮዎች')}</span>
                      </h4>
                      {dossierAppointments.length > 0 ? (
                        <div className="space-y-2">
                          {dossierAppointments.map(apt => (
                            <div key={apt.id} className="text-xs flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{apt.doctorName}</span>
                              <span className="font-mono text-slate-500 shrink-0">{apt.date}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">{tr('No consultations scheduled yet.', 'Weli ballan lama qaban.', 'لا توجد مواعيد مجدولة بعد.', 'እስካሁን የተያዘ ቀጠሮ የለም።')}</p>
                      )}
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <FileText size={14} />
                        <span>{tr('Diagnostic & Lab Summaries', 'Natiijooyinka Shaybaarka', 'تقارير المختبر والأشعة', 'የላብራቶሪ ውጤቶች')}</span>
                      </h4>
                      {dossierDiagnostics.length > 0 ? (
                        <div className="space-y-2">
                          {dossierDiagnostics.map(rep => (
                            <div key={rep.id} className="text-xs flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{rep.testName}</span>
                              <span className="font-mono text-slate-500 shrink-0">{rep.status}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">{tr('No diagnostic reports uploaded yet.', 'Weli warbixin shaybaar lama soo gelin.', 'لا توجد تقارير فحص مرفوعة بعد.', 'እስካሁን የተጫነ የምርመራ ውጤት የለም።')}</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </MotionConfig>
  );
};
