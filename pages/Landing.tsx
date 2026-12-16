import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import heroDoctorImg from '../src/assets/images/Dr abdilaahi.webp';
import aboutLeadershipImg from '../src/assets/images/about_clinical_leadership_1794588331049.jpg';
import triageScanImg from '../src/assets/images/specialty_clinical_triage_1794587793665.jpg';
import interpreterConsultImg from '../src/assets/images/bilingual_interpreter_care_1794587793831.jpg';
import cardiologyShowcaseImg from '../src/assets/images/cardiology_heart_care_1795691769417.jpg';
import neurosurgeryShowcaseImg from '../src/assets/images/neurosurgery_spine_care_1795691772183.jpg';
import oncologyShowcaseImg from '../src/assets/images/oncology_hematology_lab_1795691770500.jpg';
import orthopedicsShowcaseImg from '../src/assets/images/orthopedics_joint_care_1795691785227.jpg';
import nephrologyShowcaseImg from '../src/assets/images/nephrology_kidney_care_1795691772085.jpg';
import internalDiagnosticsShowcaseImg from '../src/assets/images/internal_diagnostics_care_1795691771703.jpg';
import { useData } from '../services/dataService';
import { LanguageSelector, MobileLanguagePicker } from '../components/LanguageSelector';
import { ThemeDropdown } from '../components/ThemeDropdown';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { getInitialsAvatar } from '../constants';
import { getUniversityDisplayName, Patient } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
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
  MessageCircle,
  Monitor,
  Moon,
  Paperclip,
  Phone,
  Pill,
  Plane,
  Receipt,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  User,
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

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(4, 120, 87, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const Landing: React.FC<LandingProps> = ({ onLogin }) => {
  const {
    theme,
    setThemeMode,
    patients,
    doctors,
    translators,
    hospitals,
    appointments,
    diagnosticReports,
    transactions,
    universityInfo,
    financeSettings
  } = useData();
  const currSym = financeSettings?.currencySymbol || '$';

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

  // Fixed Header Contrast Tracking (Over Dark Hero vs Scrolled Content)
  const heroBandRef = useRef<HTMLDivElement>(null);
  const [isOverHero, setIsOverHero] = useState(true);

  useEffect(() => {
    let rafId = 0;
    const updateHeaderTone = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = heroBandRef.current;
        if (!el) return;
        const nextIsOver = el.getBoundingClientRect().bottom > 56;
        setIsOverHero(prev => (prev === nextIsOver ? prev : nextIsOver));
      });
    };

    updateHeaderTone();
    window.addEventListener('scroll', updateHeaderTone, { passive: true });
    window.addEventListener('resize', updateHeaderTone, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateHeaderTone);
      window.removeEventListener('resize', updateHeaderTone);
    };
  }, []);

  // Dynamic Copyright Year (automatically updates with system date)
  const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());

  useEffect(() => {
    const syncYear = () => {
      const nextYear = new Date().getFullYear();
      setCurrentYear(prev => (prev === nextYear ? prev : nextYear));
    };

    syncYear();
    const intervalId = window.setInterval(syncYear, 60_000);
    window.addEventListener('focus', syncYear);
    document.addEventListener('visibilitychange', syncYear);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncYear);
      document.removeEventListener('visibilitychange', syncYear);
    };
  }, []);

  // Mobile Menu & Modal State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchError, setSearchError] = useState('');
  const [dossierPatient, setDossierPatient] = useState<Patient | null>(null);
  const [dossierTab, setDossierTab] = useState<'overview' | 'care' | 'diagnostics' | 'billing'>('overview');
  const [copiedCode, setCopiedCode] = useState(false);

  // Interactive Specialty Filter
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');

  // FAQ & Testimonial Spotlight State
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState<number>(0);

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
      setDossierTab('overview');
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
      setDossierTab('overview');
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
    setDossierTab('overview');
    setSearchError('');
    setCopiedCode(false);
  };

  useEffect(() => {
    if (!isLookupModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLookupModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLookupModalOpen]);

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

  const dossierFullName = useMemo(() => {
    if (!dossierPatient) return '';
    return (
      dossierPatient.fullName ||
      `${dossierPatient.firstName || ''} ${dossierPatient.lastName || ''}`.trim() ||
      'Patient'
    );
  }, [dossierPatient]);

  const dossierPatientCode = useMemo(() => {
    if (!dossierPatient) return '';
    return (dossierPatient as any).patientCode || (dossierPatient as any).patientId || dossierPatient.id;
  }, [dossierPatient]);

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
    const nameLower = dossierFullName.toLowerCase();
    return appointments
      .filter(
        a =>
          a.patientId === dossierPatient.id ||
          (nameLower && (a.patientName || '').toLowerCase() === nameLower)
      )
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [dossierPatient, dossierFullName, appointments]);

  const dossierDiagnostics = useMemo(() => {
    if (!dossierPatient) return [];
    const codeLower = dossierPatientCode.toLowerCase();
    return diagnosticReports.filter(
      r =>
        r.patientId === dossierPatient.id ||
        (codeLower && (r.patientCode || '').toLowerCase() === codeLower)
    );
  }, [dossierPatient, dossierPatientCode, diagnosticReports]);

  const dossierHospital = useMemo(() => {
    if (!dossierPatient) return null;
    const destText = `${dossierPatient.destinationHospital || ''} ${dossierPatient.destinationCountry || ''} ${assignedDoctorForDossier?.hospitalAffiliation || ''}`.toLowerCase();
    if (!destText.trim()) return null;
    return (
      hospitals.find(
        h =>
          destText.includes(h.name.toLowerCase()) ||
          (h.hospitalCode && destText.includes(h.hospitalCode.toLowerCase()))
      ) || null
    );
  }, [dossierPatient, assignedDoctorForDossier, hospitals]);

  const dossierTransactions = useMemo(() => {
    if (!dossierPatient) return [];
    const nameLower = dossierFullName.toLowerCase();
    return transactions
      .filter(
        (tx: any) =>
          !tx.isArchived &&
          (tx.personId === dossierPatient.id ||
            (nameLower && (tx.relatedName || '').toLowerCase() === nameLower))
      )
      .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
  }, [dossierPatient, dossierFullName, transactions]);

  const dossierBilling = useMemo(() => {
    if (!dossierPatient) {
      return { intakeFee: 0, consultFee: 0, translationFee: 0, totalBilled: 0, totalPaid: 0, balance: 0 };
    }
    const intakeFee = Number(dossierPatient.agencyFee) || 0;
    const consultFee = Number(dossierPatient.consultationFee) || 0;
    const translationFee = Number(dossierPatient.translationFee) || 0;
    const itemizedSum = intakeFee + consultFee + translationFee;
    const txTotalBilled = dossierTransactions.reduce(
      (sum: number, tx: any) => sum + (Number(tx.totalAmount) || Number(tx.amount) || 0),
      0
    );
    const txPaid = dossierTransactions
      .filter((tx: any) => tx.type === 'Income')
      .reduce((sum: number, tx: any) => sum + (Number(tx.amount) || 0), 0);
    const totalBilled = Number(dossierPatient.totalBilled) || itemizedSum || txTotalBilled;
    const totalPaid = Number(dossierPatient.totalPaid) || txPaid;
    const balance = Math.max(0, totalBilled - totalPaid);
    return { intakeFee, consultFee, translationFee, totalBilled, totalPaid, balance };
  }, [dossierPatient, dossierTransactions]);

  const handleCopyPatientCode = async () => {
    if (!dossierPatientCode) return;
    try {
      await navigator.clipboard.writeText(dossierPatientCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const downloadPatientDossierPDF = () => {
    if (!dossierPatient) return;
    const doc = new jsPDF();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 36, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(brandName.toUpperCase(), 14, 15);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`PATIENT REFERRAL DOSSIER · ${dossierPatientCode}`, 14, 24);
    doc.text(`Status: ${dossierPatient.caseStatus}`, 14, 30);

    autoTable(doc, {
      startY: 44,
      head: [['Field', 'Clinical / Referral Value']],
      body: [
        ['Patient Full Name', dossierFullName],
        ['Referral ID', dossierPatientCode],
        ['Demographics', `${dossierPatient.age || '-'} yrs · ${dossierPatient.gender || '-'} · Blood: ${dossierPatient.bloodGroup || '-'}`],
        ['Origin & Contact', `${dossierPatient.countryCity || dossierPatient.city || '-'} · ${dossierPatient.phone || '-'}`],
        ['Required Specialty', dossierPatient.requiredSpecialty || dossierPatient.specialtyRequired || '-'],
        ['Language Pair', dossierPatient.requiredLanguagePair || dossierPatient.languagePairRequired || '-'],
        ['Destination', dossierPatient.destinationHospital || dossierPatient.destinationCountry || '-'],
        ['Primary Condition', dossierPatient.primaryCondition || dossierPatient.chiefComplaint || '-'],
        ['Assigned Specialist', assignedDoctorForDossier?.fullName || 'Pending Board Assignment'],
        ['Assigned Interpreter', assignedTranslatorForDossier?.fullName || 'Pending Pairing'],
        ['Total Billed / Paid', `${currSym}${dossierBilling.totalBilled.toLocaleString()} / ${currSym}${dossierBilling.totalPaid.toLocaleString()} (Bal: ${currSym}${dossierBilling.balance.toLocaleString()})`]
      ],
      theme: 'grid',
      headStyles: { fillColor: [4, 120, 87] }
    });

    if (dossierAppointments.length > 0) {
      const nextY = ((doc as any).lastAutoTable?.finalY || 140) + 8;
      autoTable(doc, {
        startY: nextY,
        head: [['Code', 'Date & Time', 'Doctor', 'Type', 'Status']],
        body: dossierAppointments.map(a => [
          a.appointmentCode,
          `${a.date} ${a.time}`,
          a.doctorName,
          a.type,
          a.status
        ]),
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59] }
      });
    }

    doc.save(`Referral_Dossier_${dossierPatientCode}.pdf`);
  };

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

  const specialtyShowcases = [
    {
      key: 'Cardiology',
      icon: HeartPulse,
      img: cardiologyShowcaseImg,
      objPos: 'object-center',
      title: tr('Cardiology & Heart Care', 'Wadnaha & Xididdada', 'أمراض وجراحة القلب', 'የልብ እና የደም ቧንቧ ህክምና'),
      hubs: tr('Istanbul · Addis Ababa · Nairobi', 'Istanbuul · Addis Ababa · Nayroobi', 'إسطنبول · أديس أبابا · نيروبي', 'ኢስታንቡል · አዲስ አበባ · ናይሮቢ')
    },
    {
      key: 'Neurosurgery',
      icon: Activity,
      img: neurosurgeryShowcaseImg,
      objPos: 'object-center',
      title: tr('Neurosurgery & Spine', 'Maskaxda & Laf-dhabarta', 'جراحة الأعصاب والعمود الفقري', 'የነርቭ እና የአከርካሪ ቀዶ ጥገና'),
      hubs: tr('Istanbul · Dubai', 'Istanbuul · Dubai', 'إسطنبول · دبي', 'ኢስታንቡል · ዱባይ')
    },
    {
      key: 'Oncology',
      icon: FlaskConical,
      img: oncologyShowcaseImg,
      objPos: 'object-top',
      title: tr('Oncology & Hematology', 'Kansarka & Dhiigga', 'الأورام وأمراض الدم', 'የካንሰር እና የደም ህክምና'),
      hubs: tr('Nairobi · Istanbul · Dubai', 'Nayroobi · Istanbuul · Dubai', 'نيروبي · إسطنبول · دبي', 'ናይሮቢ · ኢስታንቡል · ዱባይ')
    },
    {
      key: 'Orthopedics',
      icon: ShieldCheck,
      img: orthopedicsShowcaseImg,
      objPos: 'object-top',
      title: tr('Orthopedics & Joint Care', 'Lafaha & Kala-goysyada', 'جراحة العظام والمفاصل', 'የአጥንት እና የመገጣጠሚያ ቀዶ ጥገና'),
      hubs: tr('Addis Ababa · Nairobi · Istanbul', 'Addis Ababa · Nayroobi · Istanbuul', 'أديس أبابا · نيروبي · إسطنبول', 'አዲስ አበባ · ናይሮቢ · ኢስታንቡል')
    },
    {
      key: 'Nephrology',
      icon: Stethoscope,
      img: nephrologyShowcaseImg,
      objPos: 'object-top',
      title: tr('Nephrology & Transplant', 'Kalyaha & Ku-tallaalidda', 'أمراض وزراعة الكلى', 'የኩላሊት እና ንቅለ ተከላ'),
      hubs: tr('Istanbul · Dubai · Nairobi', 'Istanbuul · Dubai · Nayroobi', 'إسطنبول · دبي · نيروبي', 'ኢስታንቡል · ዱባይ · ናይሮቢ')
    },
    {
      key: 'All',
      icon: Globe2,
      img: internalDiagnosticsShowcaseImg,
      objPos: 'object-top',
      title: tr('General & Internal Diagnostics', 'Baaritaanka Guud & Gudaha', 'التشخيص الباطني الشامل', 'አጠቃላይ የውስጥ ምርመራ'),
      hubs: tr('All Partner Centers', 'Dhammaan Xarumaha', 'جميع المراكز الشريكة', 'ሁሉም አጋር ማዕከላት')
    }
  ];

  const testimonialsList = [
    {
      name: 'Dr. Halima Warsame Farah',
      role: tr('Chief Medical Advisor · Cardiology Board', 'La-taliyaha Sare · Guddiga Wadnaha', 'كبير المستشارين الطبيين', 'ዋና የህክምና አማካሪ'),
      quote: tr(
        'Before coordinated board review, patients traveled with untranslated scans and lost precious days. Now hospital specialists receive verified translated files within 18 hours so treatment begins on arrival day.',
        'Horay bukaannadu waxay u safri jireen iyagoon wadan baaritaan la turjumay. Hadda isbitaalladu waxay helaan fayl dhammaystiran 18 saac gudahood iyadoo daaweyntu isla markiiba billaabanto.',
        'اليوم تصل تقارير المرضى المراجعة والمترجمة بدقة إلى المستشفيات الاستشارية خلال أقل من 18 ساعة ليبدأ العلاج فور الوصول دون تأخير.',
        'አሁን የተረጋገጡ እና የተተረጎሙ የህክምና ሰነዶች በ18 ሰዓት ውስጥ ለስፔሻሊስት ሆስፒታሎች ይደርሳሉ፤ ህክምናውም ወዲያውኑ ይጀምራል።'
      ),
      img: aboutLeadershipImg,
      tag: tr('Medical Board Perspective', 'Aragtida Golaha Caafimaadka', 'رؤية الهيئة الطبية', 'የህክምና ቦርድ እይታ')
    },
    {
      name: 'Abdirahman Yusuf Duale',
      role: tr('Director of Patient Relations · International Liaison', 'Agaasimaha Xiriirka Bukaanka', 'مدير علاقات المرضى والتنسيق الدولي', 'የታካሚ ግንኙነት ዳይሬክተር'),
      quote: tr(
        'Upfront hospital fee estimates, scheduled specialist consultations, and dedicated bilingual interpreters give every family clarity and peace of mind throughout treatment abroad.',
        'Qiimaha isbitaalka oo cad, ballan diyaarsan, iyo turjubaan u gaar ah waxay qoys kasta siiyaan kalsooni iyo xasilooni buuxda inta lagu jiro safarka caafimaadka.',
        'وضوح التكاليف والمرافقة الطبية الموثوقة والمترجم المخصص تمنح كل أسرة راحة واطمئناناً طوال رحلة العلاج.',
        'ግልጽ የሆስፒታል ወጪ ግምት፣ የተቀናጀ ቀጠሮ እና የቋንቋ አጋዥ ለእያንዳንዱ ቤተሰብ በውጭ ህክምና ወቅት ሙሉ እርግጠኝነት ይሰጣሉ።'
      ),
      img: interpreterConsultImg,
      tag: tr('Family Advocacy Desk', 'Xafiiska Garab-istaagga Qoyska', 'مكتب رعاية الأسر', 'የቤተሰብ ድጋፍ ክፍል')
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
        'We partner with accredited centers locally and in Addis Ababa (Ethiopia), Nairobi (Kenya), Istanbul (Turkey), and Dubai (UAE) across major specialties.',
        'Waxaan la shaqeynaa isbitaallo la aqoonsan yahay oo ku yaalla gudaha, Addis Ababa (Itoobiya), Nayroobi (Kenya), Istanbuul (Turkiga), iyo Dubai (UAE).',
        'ننسق العلاج محلياً ومع مستشفيات معتمدة في أديس أبابا ونيروبي وإسطنبول ودبي في أبرز التخصصات الدقيقة.',
        'በሀገር ውስጥ እንዲሁም በአዲስ አበባ (ኢትዮጵያ)፣ ናይሮቢ፣ ኢስታንቡል እና ዱባይ ካሉ እውቅ ሆስፒታሎች ጋር እንሰራለን።'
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
        {/* Top Navigation Bar — Fixed Transparent 3-Zone Contract */}
        <header className="fixed top-0 inset-x-0 z-50 w-full bg-transparent pointer-events-none">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[78px] sm:h-[86px] flex items-center justify-between gap-2.5 sm:gap-5 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:gap-6">
            {/* Zone 1: Background-Free Contrast-Aware Brand Logo Lockup */}
            <a
              href="#top"
              aria-label={brandName}
              className="pointer-events-auto translate-y-[12px] sm:translate-y-[13px] flex items-center shrink-0 xl:justify-self-start rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                dir="ltr"
                className="flex items-center h-[64px] w-[166px] sm:h-[70px] sm:w-[182px] lg:h-[76px] lg:w-[196px] overflow-hidden shrink-0"
              >
                {isOverHero ? (
                  <img
                    src="/assets/aistudio/BLACK_6964f5e9.png"
                    alt={brandName}
                    className="w-[106%] max-w-none h-auto -ml-[1.5%] shrink-0 select-none"
                  />
                ) : (
                  <>
                    <img
                      src="/assets/aistudio/WHITE_4b06a5df.png"
                      alt={brandName}
                      className="block dark:hidden w-[106%] max-w-none h-auto -ml-[1.5%] shrink-0 select-none"
                    />
                    <img
                      src="/assets/aistudio/BLACK_6964f5e9.png"
                      alt={brandName}
                      className="hidden dark:block w-[106%] max-w-none h-auto -ml-[1.5%] shrink-0 select-none"
                    />
                  </>
                )}
              </span>
            </a>

            {/* Zone 2: Glassy Hero-Matched Navigation Menu Pill */}
            <nav
              aria-label="Primary navigation"
              className="pointer-events-auto hidden lg:flex items-center justify-center xl:justify-self-center h-12 px-2.5 xl:px-3 rounded-[50px] border border-white/20 backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_30px_-10px_rgba(11,25,44,0.55)] gap-0.5 xl:gap-1 min-w-0 text-[13px] xl:text-sm font-medium text-white/95"
              style={{
                background: `linear-gradient(125deg, rgba(11, 25, 44, 0.72) 0%, rgba(15, 48, 76, 0.68) 52%, ${hexToRgba(accentColor, 0.78)} 145%)`
              }}
            >
              <a
                href="#about"
                className="px-3.5 py-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('About', 'Nagu Saabsan', 'عن المؤسسة', 'ስለ ተቋሙ')}
              </a>
              <a
                href="#services"
                className="px-3.5 py-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Services', 'Adeegyada', 'الخدمات', 'አገልግሎቶች')}
              </a>
              <a
                href="#specialties"
                className="px-3.5 py-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Specialties', 'Takhasusyada', 'التخصصات', 'ስፔሻሊቲዎች')}
              </a>
              <a
                href="#workflow"
                className="px-3.5 py-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Care Journey', 'Socodka Daryeelka', 'رحلة العلاج', 'የህክምና ሂደት')}
              </a>
              <a
                href="#standards"
                className="px-3.5 py-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                {tr('Standards', 'Heerarka', 'المعايير', 'መመዘኛዎች')}
              </a>
            </nav>

            {/* Zone 3: Unified Action Capsule (Language, Theme, Portal Sign In & Mobile Trigger) */}
            <div className="pointer-events-auto flex items-center h-11 sm:h-12 p-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-1 shrink-0 xl:justify-self-end">
              <div className="hidden sm:flex items-center gap-0.5">
                <LanguageSelector variant="dock" />
                <ThemeDropdown variant="dock" />
              </div>

              <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

              <button
                type="button"
                onClick={onLogin}
                className="h-9 sm:h-10 px-3 sm:px-5 rounded-full text-white text-xs sm:text-[13px] font-semibold tracking-tight shadow-2xs transition-all hover:opacity-95 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary"
                style={{ backgroundColor: accentColor }}
              >
                <Lock size={13} className="sm:w-[14px] sm:h-[14px] shrink-0" />
                <span>{tr('Portal Sign In', 'Gal Xafiiska', 'بوابة الدخول', 'ወደ ፖርታል ይግቡ')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                aria-label="Toggle navigation menu"
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X size={17} className="sm:w-[18px] sm:h-[18px]" /> : <Menu size={17} className="sm:w-[18px] sm:h-[18px]" />}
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
                className="pointer-events-auto lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 sm:px-6 py-4 space-y-4 max-h-[80dvh] overflow-y-auto shadow-lg"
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

        {/* Hero Section — Brand Gradient Horizon Banner + Geometric Cross Portrait + Floating 3-Column Metrics */}
        <section id="top" className="relative bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 pb-14 sm:pb-16 overflow-x-clip">
          {/* Upper Colored Horizon Band (Natural Flow Height) */}
          <div
            ref={heroBandRef}
            className="relative overflow-x-clip pb-20 sm:pb-24 lg:pb-24"
            style={{
              background: `linear-gradient(125deg, #0b192c 0%, #0f304c 52%, ${accentColor} 145%)`
            }}
          >
            {/* Soft Luminous Studio Halo Behind Portrait */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 start-[8%] w-[460px] h-[460px] rounded-full opacity-30 blur-3xl"
              style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.45) 0%, transparent 70%)' }}
            />

            {/* Subtle Regional & International Medical Corridor Skyline Silhouette */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 170"
              preserveAspectRatio="none"
              className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-24 sm:h-32 text-white opacity-[0.14]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M0 165 H1440" />
              <path d="M40 165 V125 H72 V165 M86 165 V95 L104 72 L122 95 V165 M136 165 V132 H170 V165" />
              <path d="M190 165 V110 H218 V86 H240 V110 H266 V165 M229 86 V62" />
              <path d="M310 165 V118 C310 92 354 92 354 118 V165 M332 92 V74" />
              <path d="M294 165 V76 L300 58 L306 76 V165 M360 165 V82 L366 64 L372 82 V165" />
              <path d="M410 165 V124 H462 V165 M424 124 V102 H448 V124" />
              <path d="M510 165 V94 M596 165 V94 M488 140 Q553 84 618 140 M488 140 H618" />
              <path d="M665 165 V105 H705 V165 M685 105 V85 M725 165 V72 L744 48 L763 72 V165" />
              <path d="M790 165 V122 C790 100 830 100 830 122 V165 M852 165 V112 H902 V165" />
              <path d="M945 165 V130 H962 V94 H976 V54 L984 22 L992 54 V94 H1006 V130 H1024 V165" />
              <path d="M1065 165 V115 H1115 V165 M1080 165 V136 C1080 124 1100 124 1100 136 V165" />
              <path d="M1145 165 V96 H1185 V165 M1158 112 H1172 M1158 128 H1172 M1210 165 V122 H1260 V165" />
              <path d="M1292 165 V88 L1315 62 L1338 88 V165 M1358 165 V118 H1405 V165" />
            </svg>

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-[88px] sm:pt-[108px] lg:pt-[124px]">
              {/* 2-Column Balanced Showcase (Copy first on mobile/tablet, Portrait left on desktop) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-9 lg:gap-10 items-center">
                {/* Left Column (Desktop) / Below Copy (Mobile): Doctor Portrait Framed in Geometric Medical Cross / Petal Layers */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: EASE_OUT }}
                  className="order-2 lg:order-1 lg:col-span-5 flex justify-center lg:justify-end"
                >
                  <div className="relative w-[240px] sm:w-[320px] lg:w-[375px] h-[280px] sm:h-[370px] lg:h-[430px]">
                    {/* Deep Brand Accent Cross Arm */}
                    <div
                      aria-hidden="true"
                      className="absolute -bottom-3 start-[34%] w-[36%] h-[42%] rounded-b-[44px] shadow-lg"
                      style={{ backgroundColor: '#0e4a73' }}
                    />

                    {/* Secondary Translucent Left Petal Layer */}
                    <div
                      aria-hidden="true"
                      className="absolute bottom-[10%] start-0 w-[56%] h-[58%] rounded-tl-[64px] rounded-br-[64px] rounded-tr-xl rounded-bl-xl bg-white/15 border border-white/15 backdrop-blur-xs"
                    />

                    {/* Upper-Right Deep Geometric Cross Petal Behind Doctor */}
                    <div
                      aria-hidden="true"
                      className="absolute top-[4%] end-[4%] w-[60%] h-[68%] rounded-tr-[68px] rounded-bl-[68px] rounded-tl-xl rounded-br-xl opacity-55"
                      style={{ backgroundColor: '#093454' }}
                    />

                    {/* Top-Left Clinical Accreditation Rosette Emblem */}
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.45, delay: 0.2, ease: EASE_OUT }}
                      className="absolute top-3 start-2 sm:start-3 z-20 w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-white shadow-lg flex flex-col items-center justify-center text-center p-1.5 border-[3px] border-sky-200/80"
                    >
                      <ShieldCheck size={14} className="text-[#0e4a73] mb-0.5 shrink-0" />
                      <span className="text-[8px] sm:text-[9px] font-extrabold leading-[1.05] text-slate-900 tracking-tight">
                        {tr('24/7 TRIAGE', '24/7 QIIMEYN', 'فرز 24/7', '24/7 ምርመራ')}
                      </span>
                      <span className="text-[7px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                        {tr('VERIFIED', 'LA HUBIYAY', 'معتمد', 'የተረጋገጠ')}
                      </span>
                    </motion.div>

                    {/* Primary Sculpted Portrait Frame */}
                    <div className="relative z-10 mx-auto w-[84%] h-[92%] mt-[4%] rounded-tl-[84px] rounded-br-[84px] rounded-tr-2xl rounded-bl-2xl overflow-hidden shadow-2xl border-2 border-white/25 bg-slate-800">
                      {!imgErrors.hero ? (
                        <motion.img
                          initial={{ scale: 1.04 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.85, ease: EASE_OUT }}
                          src={heroDoctorImg}
                          alt="Senior specialist physician representing Medi-Bridge medical board"
                          referrerPolicy="no-referrer"
                          onError={() => markImageFailed('hero')}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-800 via-sky-950 to-slate-900 flex flex-col items-center justify-center p-6 text-center text-white">
                          <HeartPulse size={44} className="text-sky-300 mb-3" />
                          <p className="font-display font-bold text-base">{brandName}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>

                {/* Right Column (Desktop) / First on Mobile: Stacked Display Headline, Value Proposition, Primary CTA & Quick Referral Lookup */}
                <motion.div
                  initial="hidden"
                  animate="visible"
                  variants={fadeUpVariants}
                  custom={0.05}
                  className="order-1 lg:order-2 lg:col-span-7 text-white space-y-4 sm:space-y-5 lg:ps-4 text-start"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                    <p className="text-xs sm:text-[13px] font-medium text-sky-100/90 leading-snug">
                      <span className="font-semibold text-white/95">
                        {tr('International Medical Consultancy', 'La-talinta Caafimaadka Caalamiga', 'الاستشارات الطبية الدولية', 'ዓለም አቀፍ የህክምና አማካሪ')}
                      </span>
                      <span className="hidden sm:inline text-sky-200/70" aria-hidden="true"> · </span>
                      <span className="block sm:inline text-[11px] sm:text-[13px] text-sky-200/80 mt-0.5 sm:mt-0">
                        {tr('Hargeisa · Mogadishu · Addis Ababa · Nairobi · Istanbul · Dubai · New Delhi', 'Hargeysa · Muqdisho · Addis Ababa · Nayroobi · Istanbuul · Dubai · New Delhi', 'هرجيسا · مقديشو · أديس أبابا · نيروبي · إسطنبول · دبي · نيودلهي', 'ሃርጌሳ · ሞቃዲሾ · አዲስ አበባ · ናይሮቢ · ኢስታንቡል · ዱባይ · ኒው ዴሊ')}
                      </span>
                    </p>
                    <div className="hidden sm:block shrink-0">
                      <PWAInstallButton lang={lang} />
                    </div>
                  </div>

                  {/* Stacked Weight-Contrasted Display Headline */}
                  <h1
                    className="font-display tracking-tight text-white leading-[1.14] max-w-2xl"
                    style={{ fontSize: 'clamp(1.75rem, 4.2vw, 3.25rem)', textWrap: 'balance' }}
                  >
                    <span className="block font-normal text-white/90">
                      {tr('Connecting', 'Isku-xirka', 'نربط', 'በማገናኘት')}
                    </span>
                    <span className="block font-extrabold text-white">
                      {tr('Patients & Specialists', 'Bukaanka & Dhakhaatiirta', 'المرضى بالاستشاريين', 'ታካሚዎችን እና ስፔሻሊስቶችን')}
                    </span>
                    <span className="block font-normal text-white/95">
                      {tr('Together Worldwide.', 'Dunida Oo Dhan.', 'في كل مكان.', 'በዓለም ዙሪያ።')}
                    </span>
                  </h1>

                  <p className="text-[13.5px] sm:text-[15px] text-slate-100/85 leading-relaxed max-w-xl">
                    {tr(
                      'Physician-led dossier triage, certified medical translation, and priority hospital placement across Addis Ababa, Nairobi, Istanbul, and Dubai—with continuous follow-up.',
                      'Qiimeynta faylka ee dhakhaatiirta takhasuska leh, turjumaadda saxda ah ee warqadaha, iyo ballamo degdeg ah oo isbitaallada Addis Ababa, Nayroobi, Istanbuul, iyo Dubai ah.',
                      'فرز الملفات الطبية بإشراف استشاريين مختصين، وترجمة طبية معتمدة، وتنسيق القبول والمواعيد في مستشفيات أديس أبابا ونيروبي وإسطنبول ودبي مع متابعة مستمرة.',
                      'በስፔሻሊስት ሐኪሞች የሚመራ የሰነድ ግምገማ፣ የተረጋገጠ የህክምና ትርጉም፣ እና በአዲስ አበባ፣ ናይሮቢ፣ ኢስታንቡል እና ዱባይ ሆስፒታሎች ቅድሚያ ህክምና ማመቻቸት።'
                    )}
                  </p>

                  {/* Primary CTA + Secondary Portal Button */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                    <a
                      href="#referral-request"
                      className="w-full sm:w-auto h-12 px-6 sm:px-7 rounded-full bg-[#e0a229] hover:bg-[#cf921d] text-slate-950 text-sm font-bold tracking-tight shadow-lg shadow-slate-950/25 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2.5 whitespace-nowrap"
                    >
                      <span>{tr('Request Medical Referral', 'Codso Qiimeyn & Gudbin', 'طلب استشارة أو إحالة طبية', 'የህክምና ሪፈራል ይጠይቁ')}</span>
                      <ArrowRight size={16} className={isRTL ? 'rotate-180' : ''} />
                    </a>
                    <button
                      type="button"
                      onClick={onLogin}
                      className="w-full sm:w-auto h-11 sm:h-12 px-5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold backdrop-blur-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <span>{tr('Staff & Clinician Portal', 'Xafiiska Shaqaalaha', 'بوابة الأطباء والكادر', 'የሐኪሞች መግቢያ')}</span>
                    </button>
                  </div>

                  {/* Compact Inline Referral Status Lookup */}
                  <form
                    onSubmit={handleHeroLookup}
                    className="w-full max-w-lg pt-1 flex flex-col sm:flex-row gap-2"
                  >
                    <div className="relative flex-1">
                      <Search
                        size={15}
                        className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-300`}
                      />
                      <input
                        id="hero-case-lookup"
                        type="text"
                        aria-label={tr('Track an active patient referral', 'La soco xaaladda kiiskaaga', 'متابعة ملف الإحالة الطبية', 'የታካሚውን ሪፈራል ይከታተሉ')}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={tr(
                          `Track Referral ID (e.g. ${samplePatientCode})`,
                          `Hubi Lambarka Kiiska (tusaale: ${samplePatientCode})`,
                          `تتبع رقم الملف (مثال: ${samplePatientCode})`,
                          `የሪፈራል መለያ ቁጥር (${samplePatientCode})`
                        )}
                        className={`w-full h-11 ${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} rounded-xl bg-white/10 border border-white/25 text-sm font-medium text-white placeholder:text-slate-200/70 backdrop-blur-xs focus:outline-none focus:bg-white/15 focus:border-white/50`}
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full sm:w-auto h-11 px-5 rounded-xl bg-slate-950/75 hover:bg-slate-950 border border-white/20 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {tr('Track Referral', 'Hubi Kiiska', 'متابعة الملف', 'ሁኔታውን ይዩ')}
                    </button>
                  </form>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Floating 3-Column Institutional Metrics Card (Overlapping Banner Horizon) */}
          <div className="relative z-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 sm:-mt-14">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={cardStaggerContainer}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.14)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.55)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800"
            >
              {/* Metric 1: Patients Assisted */}
              <motion.div variants={cardItem} className="px-6 py-7 sm:py-8 text-center space-y-1.5">
                <p
                  className="font-display tabular-nums text-3xl sm:text-4xl font-extrabold tracking-tight"
                  style={{ color: accentColor }}
                >
                  {patients.length > 0 ? patients.length.toLocaleString() : '140'}+
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Patients Assisted Worldwide', 'Bukaannada La Caawiyay', 'مريضاً تم تنسيق علاجهم', 'በዓለም ዙሪያ የታገዙ ታካሚዎች')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tr('Local triage & international referrals', 'Daryeel gudaha iyo dibadda ah', 'فرز طبي محلي وإحالات دولية', 'የሀገር ውስጥ እና ዓለም አቀፍ ሪፈራል')}
                </p>
              </motion.div>

              {/* Metric 2: Specialists & Partner Hospitals */}
              <motion.div variants={cardItem} className="px-6 py-7 sm:py-8 text-center space-y-1.5">
                <p
                  className="font-display tabular-nums text-3xl sm:text-4xl font-extrabold tracking-tight"
                  style={{ color: accentColor }}
                >
                  {doctors.length > 0 ? doctors.length : '18'}+ / {partnerHospitalCount}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Specialists & Partner Hospitals', 'Dhakhaatiir & Isbitaallo Bahwadaag ah', 'استشارياً ومستشفى شريكاً', 'ስፔሻሊስቶች እና አጋር ሆስፒታሎች')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tr('Addis Ababa · Nairobi · Istanbul · Dubai', 'Addis Ababa · Nayroobi · Istanbuul · Dubai', 'أديس أبابا · نيروبي · إسطنبول · دبي', 'አዲስ አበባ · ናይሮቢ · ኢስታንቡል · ዱባይ')}
                </p>
              </motion.div>

              {/* Metric 3: Certified Medical Interpreters */}
              <motion.div variants={cardItem} className="px-6 py-7 sm:py-8 text-center space-y-1.5">
                <p
                  className="font-display tabular-nums text-3xl sm:text-4xl font-extrabold tracking-tight"
                  style={{ color: accentColor }}
                >
                  {translators.length > 0 ? translators.length : '12'}+
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Certified Medical Interpreters', 'Turjubaanno Caafimaad oo Xirfad Leh', 'مترجماً طبياً معتمداً', 'የተረጋገጡ የህክምና ተርጓሚዎች')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tr('5 Clinical Languages (SO · AR · EN · TR · AM)', '5 Luqadood (SO · AR · EN · TR · AM)', '5 لغات طبية (SO · AR · EN · TR · AM)', '5 የህክምና ቋንቋዎች (SO · AR · EN · TR · AM)')}
                </p>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* 01. About the Institution — Signature 3-Column Stepped Cards + Corridor Network */}
        <section id="about" className="py-16 sm:py-24 bg-white dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Two-Tone Section Header */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-3 mb-14 sm:mb-16"
            >
              <div className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">01</span>
                <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                <span>{tr('About Our Institution', 'Ku Saabsan Hay’adda', 'عن المؤسسة', 'ስለ ተቋማችን')}</span>
              </div>
              <h2
                className="font-display text-3xl sm:text-[2.5rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                <span>{tr('About ', 'Nagu ', 'عن ', 'ስለ ')}</span>
                <span style={{ color: accentColor }}>{tr('Us', 'Saabsan', 'مؤسستنا', 'እኛ')}</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
                {tr(
                  `Based at ${institutionAddress}, ${brandName} connects patients across East Africa with accredited tertiary hospitals.`,
                  `Xarunteenna ${institutionAddress} waxay si toos ah qoysaska ugu xidhaa isbitaallada caalamiga ah iyadoo wata turjumaad iyo qiimeyn dhakhtar.`,
                  `انطلاقاً من ${institutionAddress}، نوصل المرضى مباشرة إلى المستشفيات الاستشارية المعتمدة بإشراف طبي متكامل.`,
                  `ከ${institutionAddress} በመነሳት ታካሚዎችን ከአጋር ስፔሻሊስት ሆስፒታሎች ጋር በቀጥታ እናገናኛለን።`
                )}
              </p>
            </motion.div>

            {/* 3-Column Stepped Architectural Cards (Elevated Center Focal Card) */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              variants={cardStaggerContainer}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-center mb-14 sm:mb-16"
            >
              {/* Left Supporting Card */}
              <motion.div
                variants={cardItem}
                className="rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-8 flex flex-col justify-between gap-6 h-full"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold" style={{ color: accentColor }}>01.</span>
                    <Stethoscope size={18} className="text-slate-400" />
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                    {tr('Physician-Led Case Review', 'Qiimeyn Dhakhaatiir Hoggaamiso', 'تقييم طبي بإشراف الاستشاريين', 'በሐኪሞች የሚመራ ግምገማ')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(
                      'Every medical history, diagnostic scan, and pathology report is vetted by senior physicians before recommending a specialist or hospital destination.',
                      'Warqadaha caafimaadka iyo sawirrada raajada waxaa horay u hubiya dhakhaatiir khibrad leh ka hor inta aan la dooran isbitaalka ku habboon.',
                      'تتم مراجعة التاريخ المرضي والأشعة والتقارير المخبرية من قبل استشاريين مختصين قبل تحديد المستشفى والطبيب الأنسب.',
                      'እያንዳንዱ የህክምና ታሪክ፣ ምርመራ እና ራጅ ከሆስፒታል ምደባ በፊት በከፍተኛ ሐኪሞች በጥልቀት ይገመገማል።'
                    )}
                  </p>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                  {tr('Pre-Travel Clinical Screening', 'Hubinta Caafimaadka Safarka Ka Hor', 'فحص سريري قبل السفر', 'ከጉዞ በፊት የህክምና ማጣሪያ')}
                </p>
              </motion.div>

              {/* Center Elevated Heroic Focal Card */}
              <motion.div
                variants={cardItem}
                className="md:-my-4 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 dark:border-emerald-500/30 shadow-2xl p-7 sm:p-8 lg:p-9 flex flex-col justify-between gap-6 relative overflow-hidden"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full opacity-20 blur-2xl"
                  style={{ backgroundColor: accentColor }}
                />
                <div className="relative space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400">02.</span>
                    <Globe2 size={18} className="text-emerald-400 shrink-0" />
                  </div>
                  <h3
                    className="font-display text-[36px] leading-[38px] font-bold not-italic text-left ml-[6px] tracking-[-0.02em] text-white"
                    style={{ textWrap: 'balance' }}
                  >
                    {brandName}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed text-justify">
                    {tr(
                      'Bridging Hargeisa, Mogadishu, and Addis Ababa directly to accredited hospitals in Nairobi, Istanbul, and Dubai—with certified medical interpreters accompanying patients every step of the way.',
                      'Waxaan isku xirnaa Hargeysa, Muqdisho, iyo Addis Ababa iyo isbitaallada la aqoonsan yahay ee Nayroobi, Istanbuul, iyo Dubai, iyadoo turjubaanno shahaado haysta ay garab taagan yihiin bukaanka.',
                      'نربط هرجيسا ومقديشو وأديس أبابا مباشرة بالمستشفيات المعتمدة في نيروبي وإسطنبول ودبي، مع مرافقة ومترجمين طبيين معتمدين في كل خطوة.',
                      'ሃርጌሳ፣ ሞቃዲሾ እና አዲስ አበባን በናይሮቢ፣ ኢስታንቡል እና ዱባይ ከሚገኙ እውቅ ሆስፒታሎች ጋር በተረጋገጡ ተርጓሚዎች ድጋፍ እናገናኛለን።'
                    )}
                  </p>
                </div>

                <div className="relative pt-5 border-t border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono font-semibold text-emerald-300">
                    {partnerHospitalCount} {tr('Partner Centers', 'Isbitaal Bahwadaag', 'مستشفى شريك', 'አጋር ማዕከላት')}
                  </span>
                  <a href="#specialties" className="font-semibold text-white hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors">
                    <span>{tr('Meet our board', 'Eeg dhakhaatiirta', 'استعرض الأطباء', 'ሐኪሞችን ይመልከቱ')}</span>
                    <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                  </a>
                </div>
              </motion.div>

              {/* Right Supporting Card */}
              <motion.div
                variants={cardItem}
                className="rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-8 flex flex-col justify-between gap-6 h-full"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold" style={{ color: accentColor }}>03.</span>
                    <ShieldCheck size={18} className="text-slate-400" />
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                    {tr('Transparent Cost Estimates', 'Qorshe Maaliyadeed oo Caddaan ah', 'تقديرات علاجية واضحة وشفافة', 'ግልጽ የወጪ ግምት')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(
                      'Families receive itemized consultation, translation, and hospital procedure fee estimates upfront before committing to international travel—with zero hidden charges.',
                      'Qoysasku waxay helaan qoraal cad oo muujinaya kharashka la-talinta, turjumaadda, iyo daaweynta isbitaalka ka hor safarka iyadoo aan kharash qarsoon jirin.',
                      'تحصل الأسر على بيان تفصيلي مسبق لتكاليف الاستشارة والترجمة وإجراءات المستشفى قبل السفر دون أي رسوم خفية.',
                      'ቤተሰቦች ከጉዞ በፊት የምክክር፣ የትርጉም እና የሆስፒታል ወጪዎችን በግልጽ ዝርዝር ያለ ምንም ድብቅ ክፍያ ያገኛሉ።'
                    )}
                  </p>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                  {tr('Itemized Billing & Ethics', 'Xisaab Cad & Anshax Caafimaad', 'شفافية مالية وأخلاقية', 'ግልጽ የሂሳብ አሰራር')}
                </p>
              </motion.div>
            </motion.div>

            {/* Interactive SVG Referral Corridor Infographic */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUpVariants}
              className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8"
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
          </div>
        </section>

        {/* 02. Medical & Referral Services — Signature Overlapping Medallion Dual Cards + Turnaround SLA */}
        <section id="services" className="py-16 sm:py-24 bg-slate-50/70 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Two-Tone Section Header */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-3 mb-16 sm:mb-20"
            >
              <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">02</span>
                <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                <span>{tr('Specialized Care & Referral Services', 'Daryeelka & Adeegyada Caafimaadka', 'خدمات الرعاية والتنسيق الطبي', 'ልዩ የህክምና እና የሪፈራል አገልግሎቶች')}</span>
              </p>
              <h2
                className="font-display text-3xl sm:text-[2.5rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                <span>{tr('Our ', 'Adeegyada ', 'خدماتنا ', 'የእኛ ')}</span>
                <span style={{ color: accentColor }}>{tr('Services', 'Caafimaadka', 'الطبية', 'አገልግሎቶች')}</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                {tr(
                  'Dedicated clinical teams managing international hospital placement, specialist consults, diagnostics, and bilingual care.',
                  'Kooxo caafimaad oo u heellan gudbinta isbitaallada, la-talinta takhasuska, shaybaarka, iyo turjumaadda.',
                  'فرق طبية متخصصة لإدارة الإحالات الدولية، الاستشارات التخصصية، الفحوصات، والترجمة المعتمدة.',
                  'ዓለም አቀፍ የሆስፒታል ምደባ፣ የስፔሻሊስት ምክክር፣ ምርመራ እና የሁለት ቋንቋ ድጋፍ የሚሰጡ ክፍሎች።'
                )}
              </p>
            </motion.div>

            {/* Signature Dual Elevated Service Cards with Top-Corner Overlapping Circular Clinical Portraits */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              variants={cardStaggerContainer}
              className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-8 mb-8"
            >
              {/* Primary Card 1: International Hospital Referrals */}
              <motion.div
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.1)] p-6 sm:p-8 pt-10 flex flex-col justify-between gap-6"
              >
                {/* Overlapping Top-Corner Circular Clinical Medallion */}
                <div
                  className={`absolute -top-9 ${isRTL ? 'left-6 sm:left-8' : 'right-6 sm:right-8'} w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden ring-4 ring-slate-50 dark:ring-slate-950 border-2 shadow-lg bg-slate-900`}
                  style={{ borderColor: accentColor }}
                >
                  {!imgErrors.triage ? (
                    <img
                      src={triageScanImg}
                      alt="Specialist physician reviewing diagnostic imaging"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('triage')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      <Building2 size={28} />
                    </div>
                  )}
                </div>

                <div className="space-y-3 pe-20 sm:pe-28">
                  <span className="font-mono text-xs font-bold tracking-wide block" style={{ color: accentColor }}>
                    01 · {tr('Referral Unit', 'Waaxda Gudbinta', 'وحدة الإحالات', 'የሪፈራል ክፍል')}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
                    {tr('For Patients & Families', 'Gudbinta Isbitaallada Caalamiga', 'للمرضى وأسرهم', 'ለታካሚዎች እና ለቤተሰቦች')}
                  </h3>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tr(
                    'Rapid clinical triage, specialist matching across Addis Ababa, Nairobi, Istanbul, and Dubai, official hospital admission letters, and coordinated medical travel—handled end to end.',
                    'Qiimeyn caafimaad oo degdeg ah, la-tashiyo takhasus sare leh, warqadaha aqoonsiga isbitaallada Addis Ababa, Nayroobi, Istanbuul, iyo Dubai, iyo qabanqaabinta safarka bukaanka.',
                    'فرز طبي سريع، مطابقة التخصص في أديس أبابا ونيروبي وإسطنبول ودبي، إصدار خطابات القبول الرسمية، وتنسيق السفر العلاجي بالكامل.',
                    'ፈጣን የህክምና ልየታ፣ በአዲስ አበባ፣ ናይሮቢ፣ ኢስታንቡል እና ዱባይ ከስፔሻሊስቶች ጋር ማገናኘት፣ የመቀበያ ደብዳቤዎች እና የጉዞ ቅንጅት።'
                  )}
                </p>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{tr('Hospital Admission · Priority Triage', 'Aqoonsi Isbitaal · Qiimeyn Degdeg ah', 'قبول المستشفى · أولوية طبية', 'የሆስፒታል ምደባ · ቅድሚያ ልየታ')}</span>
                  <a href="#referral-request" className="font-semibold hover:underline inline-flex items-center gap-1" style={{ color: accentColor }}>
                    <span>{tr('Request', 'Codso', 'اطلب الآن', 'ይጠይቁ')}</span>
                    <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                  </a>
                </div>
              </motion.div>

              {/* Primary Card 2: Medical Translation & Partner Coordination */}
              <motion.div
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.1)] p-6 sm:p-8 pt-10 flex flex-col justify-between gap-6"
              >
                {/* Overlapping Top-Corner Circular Clinical Medallion */}
                <div
                  className={`absolute -top-9 ${isRTL ? 'left-6 sm:left-8' : 'right-6 sm:right-8'} w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden ring-4 ring-slate-50 dark:ring-slate-950 border-2 shadow-lg bg-slate-900`}
                  style={{ borderColor: accentColor }}
                >
                  {!imgErrors.interpreter ? (
                    <img
                      src={interpreterConsultImg}
                      alt="Certified medical interpreter assisting during specialist consultation"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('interpreter')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      <Languages size={28} />
                    </div>
                  )}
                </div>

                <div className="space-y-3 pe-20 sm:pe-28">
                  <span className="font-mono text-xs font-bold tracking-wide block" style={{ color: accentColor }}>
                    02 · {tr('Language & Clinical Liaison', 'Turjumaadda & Xiriirka', 'الترجمة والتنسيق', 'ትርጉም እና ቅንጅት')}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
                    {tr('Translation & Hospital Liaison', 'Turjumaadda & Xiriirka Isbitaalka', 'الترجمة الطبية والتنسيق', 'የህክምና ትርጉም እና አጋርነት')}
                  </h3>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tr(
                    'Certified medical interpreters translate diagnostic dossiers and accompany families live during specialist video and in-person consultations across five clinical languages.',
                    'Turjubaanno shahaado haysta ayaa si sax ah u turjuma warqadaha caafimaadka, kana qayb-gala kulamada dhakhaatiirta iyagoo ku hadla shan luqadood oo caafimaad.',
                    'مترجمون طبيون معتمدون يترجمون التقارير بدقة ويرافقون الأسر في الاستشارات المباشرة وعن بُعد بخمس لغات طبية.',
                    'የተረጋገጡ ተርጓሚዎች የህክምና ሰነዶችን ይተረጉማሉ እና በአምስት ቋንቋዎች በምክክር ወቅት ከቤተሰቦች ጋር ይገኛሉ።'
                  )}
                </p>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">SO · AR · EN · TR · AM</span>
                  <span>{tr('Bilingual Dossiers & Live Support', 'Turjumaad Toos ah', 'ترجمة معتمدة ومرافقة', 'የሁለት ቋንቋ ድጋፍ')}</span>
                </div>
              </motion.div>
            </motion.div>

            {/* Supporting 2 Service Units + Turnaround SLA Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                variants={cardItem}
                className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-mono text-xs font-semibold" style={{ color: accentColor }}>
                      03 · {tr('Medical Board', 'Golaha Dhakhaatiirta', 'الاستشارات', 'የስፔሻሊስት ቦርድ')}
                    </span>
                    <Stethoscope size={16} className="text-slate-400 shrink-0" />
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-1.5">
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

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                variants={cardItem}
                className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-mono text-xs font-semibold" style={{ color: accentColor }}>
                      04 · {tr('Diagnostics', 'Shaybaarka', 'المختبر والأشعة', 'ምርመራ')}
                    </span>
                    <FlaskConical size={16} className="text-slate-400 shrink-0" />
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-1.5">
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

              {/* Turnaround Visual Benchmark Card */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUpVariants}
                className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2">
                    <Activity size={15} style={{ color: accentColor }} />
                    <span>{tr('Turnaround Benchmarks', 'Xawaaraha Jawaabta', 'سرعة الاستجابة', 'የጊዜ መለኪያ')}</span>
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">24/7 SLA</span>
                </div>
                <div className="space-y-3">
                  {turnaroundBars.map((bar, idx) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{bar.label}</span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{bar.time}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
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
            </div>
          </div>
        </section>

        {/* 03. Specialties Showcase (3x2 Visual Gradient Cards) + 04. Why Choose Us / Care Journey */}
        <section id="specialties" className="py-16 sm:py-24 bg-white dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Two-Tone Section Header */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUpVariants}
              className="max-w-3xl mx-auto text-center space-y-3 mb-12"
            >
              <p className="inline-flex items-center justify-center gap-2.5 text-xs font-semibold tracking-wide" style={{ color: accentColor }}>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">03</span>
                <span className="w-6 h-px bg-current opacity-50" aria-hidden="true" />
                <span>{tr('Accredited Medical Board', 'Golaha Dhakhaatiirta Takhasuska', 'الهيئة الطبية الاستشارية', 'የተረጋገጠ የህክምና ቦርድ')}</span>
              </p>
              <h2
                className="font-display text-3xl sm:text-[2.5rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                <span>{tr('Specialties ', 'Takhasusyada ', 'التخصصات ', 'የህክምና ')}</span>
                <span style={{ color: accentColor }}>{tr('Directory', 'Caafimaadka', 'الطبية', 'ስፔሻሊቲዎች')}</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                {tr(
                  'Select a clinical department below to view our consulting specialists and partner hospital affiliations.',
                  'Dooro qaybta takhasuska ee hoose si aad u aragto dhakhaatiirta la-talinta iyo isbitaallada bahwadaagta ah.',
                  'اختر التخصص الطبي أدناه لاستعراض الأطباء الاستشاريين والمستشفيات الشريكة.',
                  'ከታች ያለውን የህክምና ክፍል በመምረጥ ስፔሻሊስት ሐኪሞችን እና አጋር ሆስፒታሎችን ይመልከቱ።'
                )}
              </p>
            </motion.div>

            {/* Signature 3x2 Visual Gradient-Scrim Specialty Showcase Cards */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              variants={cardStaggerContainer}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-12"
            >
              {specialtyShowcases.map(specCard => {
                const SpecIcon = specCard.icon;
                const isSelected = selectedSpecialty === specCard.key;
                return (
                  <motion.button
                    key={specCard.key}
                    type="button"
                    variants={cardItem}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    onClick={() => {
                      if (specialties.includes(specCard.key)) {
                        setSelectedSpecialty(specCard.key);
                      } else {
                        setSelectedSpecialty('All');
                      }
                    }}
                    className={`group relative h-52 sm:h-56 rounded-2xl overflow-hidden text-start border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-xl'
                        : 'border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 shadow-sm'
                    }`}
                  >
                    <img
                      src={specCard.img}
                      alt={specCard.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${specCard.objPos} opacity-55 group-hover:scale-105 transition-transform duration-500`}
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0.72) 55%, rgba(2,44,34,0.96) 100%)'
                      }}
                    />
                    <div className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} w-10 h-10 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15 flex items-center justify-center text-emerald-300`}>
                      <SpecIcon size={18} />
                    </div>
                    <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                      <p className="text-[11px] font-medium text-emerald-300 mb-1">
                        {specCard.hubs}
                      </p>
                      <h3 className="font-display text-lg font-bold text-white leading-snug">
                        {specCard.title}
                      </h3>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>

            {/* Interactive Specialty Filter Bar */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 mb-8">
              {specialties.slice(0, 7).map(spec => {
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

            {/* Balanced Specialists Grid */}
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
                          {currSym}{doc.consultationFee}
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

            {/* 04. Signature 2-Column "Why Patients Choose Us" / Care Journey Stepped Rows */}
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
                  className="font-display text-3xl sm:text-[2.4rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.14]"
                  style={{ textWrap: 'balance' }}
                >
                  <span>{tr('Why Patients Choose ', 'Sababta Bukaanku u Doortaan ', 'لماذا يختار المرضى ', 'ታካሚዎች ለምን ')}</span>
                  <span style={{ color: accentColor }}>{brandName}</span>
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                  {tr(
                    'We provide end-to-end clinical coordination and bilingual accompaniment from initial inquiry to post-care recovery.',
                    'Waxaan bixinaa hage caafimaad oo dhammaystiran laga bilaabo codsiga koowaad ilaa bogsooshada.',
                    'نقدم مرافقة وتنسيقاً طبياً متكاملاً من الاستشارة الأولى وحتى تمام التعافي.',
                    'ከመጀመሪያው ጥያቄ እስከ ሙሉ ማገገም ድረስ የተቀናጀ የህክምና ድጋፍ እንሰጣለን።'
                  )}
                </p>
              </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                {/* Left Tall Clinical Leadership Portrait Frame */}
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.2 }}
                  variants={fadeUpVariants}
                  className="lg:col-span-5 flex"
                >
                  <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[300px] sm:min-h-[380px] lg:h-full">
                    {!imgErrors.about ? (
                      <img
                        src={aboutLeadershipImg}
                        alt={`${brandName} multidisciplinary medical board and patient care leadership`}
                        loading="lazy"
                        decoding="async"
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
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent pointer-events-none" />
                    <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white">
                      <p className="text-xs font-medium text-emerald-300 mb-1">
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

                {/* Right Stacked 01–04 Numbered Stepped Bars */}
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  variants={cardStaggerContainer}
                  className="lg:col-span-7 flex flex-col justify-between gap-3.5"
                >
                  {careJourneySteps.map(step => (
                    <motion.div
                      key={step.num}
                      variants={cardItem}
                      whileHover={{ x: isRTL ? -4 : 4 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      className="rounded-2xl bg-slate-100/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex items-start gap-4"
                    >
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center font-mono text-xs font-bold text-white shrink-0 mt-0.5"
                        style={{ backgroundColor: accentColor }}
                      >
                        {step.num}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {step.title}
                          </h3>
                          <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {step.time}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* 05. Dark Architectural Band: Radial Clinical Gauges + Signature Horizontal Testimonial Spotlight */}
        <section id="standards" className="py-16 sm:py-24 bg-slate-950 text-white border-b border-slate-900 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Centered Two-Tone Section Header */}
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
                className="font-display text-3xl sm:text-[2.5rem] font-extrabold tracking-[-0.025em] text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                <span>{tr('Standards & ', 'Heerarka & ', 'معاييرنا ', 'መመዘኛዎች እና ')}</span>
                <span className="text-emerald-400">{tr('Testimonials', 'Marag-furka', 'والشهادات', 'ምስክርነቶች')}</span>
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

            {/* Signature Elevated Horizontal Testimonial Spotlight Card */}
            {(() => {
              const activeVoice = testimonialsList[activeTestimonialIdx] || testimonialsList[0];
              return (
                <div className="max-w-4xl mx-auto space-y-5">
                  <motion.div
                    key={activeVoice.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center relative overflow-hidden"
                  >
                    <div className="md:col-span-4 flex justify-center">
                      <div className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-2xl overflow-hidden border-2 border-emerald-500/40 bg-slate-950 shrink-0">
                        <img
                          src={activeVoice.img}
                          alt={activeVoice.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent pointer-events-none" />
                      </div>
                    </div>

                    <div className="md:col-span-8 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-emerald-400 block">
                          {activeVoice.tag}
                        </span>
                        <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                          “{activeVoice.quote}”
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-display font-bold text-base text-white">{activeVoice.name}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{activeVoice.role}</p>
                        </div>
                        <span aria-hidden="true" className="font-display text-4xl leading-none text-slate-700 select-none">
                          ”
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Interactive Testimonial Switcher Controls */}
                  <div className="flex items-center justify-center gap-2">
                    {testimonialsList.map((item, idx) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => setActiveTestimonialIdx(idx)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                          activeTestimonialIdx === idx
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        0{idx + 1} · {item.name.split(' ').slice(0, 2).join(' ')}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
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
        <footer className="bg-slate-50/90 dark:bg-slate-950 text-slate-600 dark:text-slate-400 pt-14 pb-9 border-t border-slate-200 dark:border-slate-900 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200 dark:border-slate-800/80">
              {/* Column 1: Theme-Aware Brand Logo, Mission & Quiet Governance Line */}
              <div className="md:col-span-5 space-y-4">
                <a
                  href="#top"
                  aria-label={brandName}
                  className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                >
                  <span
                    dir="ltr"
                    className="flex items-center h-[60px] w-[152px] sm:h-[68px] sm:w-[172px] overflow-hidden shrink-0"
                  >
                    <img
                      src="/assets/aistudio/WHITE_4b06a5df.png"
                      alt={brandName}
                      className="block dark:hidden w-[108%] max-w-none h-auto -ml-[1.7%] shrink-0 select-none"
                    />
                    <img
                      src="/assets/aistudio/BLACK_6964f5e9.png"
                      alt={brandName}
                      className="hidden dark:block w-[108%] max-w-none h-auto -ml-[1.7%] shrink-0 select-none"
                    />
                  </span>
                </a>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
                  {tr(
                    'International medical consultancy connecting patients with accredited specialists, interpreters, and partner hospitals.',
                    'Hay’ad la-talin caafimaad oo bukaannada ku xidha dhakhaatiir takhasus leh, turjubaanno, iyo isbitaallo la aqoonsan yahay.',
                    'مؤسسة استشارات طبية تربط المرضى بالاستشاريين والمترجمين والمستشفيات المعتمدة.',
                    'ታካሚዎችን ከስፔሻሊስት ሐኪሞች፣ ተርጓሚዎች እና አጋር ሆስፒታሎች ጋር የሚያገናኝ ተቋም።'
                  )}
                </p>

                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <ShieldCheck size={14} className="shrink-0" style={{ color: accentColor }} />
                  <span>
                    {tr(
                      'Physician-Led Triage · 5 Clinical Languages (SO · AR · EN · TR · AM)',
                      'Qiimeyn Dhakhtar · 5 Luqadood (SO · AR · EN · TR · AM)',
                      'فرز طبي معتمد · 5 لغات طبية (SO · AR · EN · TR · AM)',
                      'በሐኪም የሚመራ ምርመራ · 5 ቋንቋዎች (SO · AR · EN · TR · AM)'
                    )}
                  </span>
                </p>
              </div>

              {/* Column 2: Institution Navigation */}
              <div className="md:col-span-3 space-y-3.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                  {tr('Institution', 'Hay’adda', 'المؤسسة', 'ተቋሙ')}
                </h4>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                  <li>
                    <a href="#about" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors">
                      {tr('About Us', 'Nagu Saabsan', 'من نحن', 'ስለ እኛ')}
                    </a>
                  </li>
                  <li>
                    <a href="#services" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors">
                      {tr('Medical Services', 'Adeegyada Caafimaadka', 'الخدمات الطبية', 'የህክምና አገልግሎቶች')}
                    </a>
                  </li>
                  <li>
                    <a href="#specialties" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors">
                      {tr('Medical Board', 'Golaha Dhakhaatiirta', 'الأطباء الاستشاريون', 'የህክምና ቦርድ')}
                    </a>
                  </li>
                  <li>
                    <a href="#workflow" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors">
                      {tr('Care Journey', 'Socodka Daryeelka', 'رحلة العلاج', 'የህክምና ሂደት')}
                    </a>
                  </li>
                  <li>
                    <a href="#referral-request" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors">
                      {tr('Request Consultation', 'Codso La-talin', 'طلب استشارة', 'ምክክር ይጠይቁ')}
                    </a>
                  </li>
                </ul>
              </div>

              {/* Column 3: Regional Corridors & Contact (Phone -> Email -> Location -> Hubs) */}
              <div className="md:col-span-4 space-y-3.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                  {tr('Regional Corridors & Office', 'Xarumaha & Xiriirka', 'المقر ومسارات الرعاية', 'የአገልግሎት መስመሮች እና አድራሻ')}
                </h4>

                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                  <li>
                    <a
                      href={`tel:${institutionPhone.replace(/[^+\d]/g, '')}`}
                      className="inline-flex items-center gap-2.5 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                      <Phone size={15} className="shrink-0" style={{ color: accentColor }} />
                      <span dir="ltr" className="font-mono text-xs font-medium">{institutionPhone}</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:${institutionEmail}`}
                      className="inline-flex items-center gap-2.5 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                      <Mail size={15} className="shrink-0" style={{ color: accentColor }} />
                      <span dir="ltr" className="font-mono text-xs font-medium">{institutionEmail}</span>
                    </a>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MapPin size={15} className="shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <span>{institutionAddress}</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Globe2 size={15} className="shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <span>{tr('Hargeisa · Mogadishu · Addis Ababa · Nairobi · Istanbul · Dubai · New Delhi', 'Hargeysa · Muqdisho · Addis Ababa · Nayroobi · Istanbuul · Dubai · New Delhi', 'هرجيسا · مقديشو · أديس أبابا · نيروبي · إسطنبول · دبي · نيودلهي', 'ሃርጌሳ · ሞቃዲሾ · አዲስ አበባ · ናይሮቢ · ኢስታንቡል · ዱባይ · ኒው ዴሊ')}</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Bottom Institutional Copyright */}
            <div className="pt-7 flex items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
              <p>
                © {currentYear} MAM Medical Consultancy. {tr('All rights reserved.', 'Dhammaan xuquuqdu way dhowran tahay.', 'جميع الحقوق محفوظة.', 'መብቱ በህግ የተጠበቀ ነው።')}
              </p>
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
            ) : (() => {
              const docSpecs = dossierPatient.requiredSpecialty || dossierPatient.specialtyRequired || tr('General Triage', 'Qiimeyn Guud', 'فرز عام', 'አጠቃላይ ምርመራ');
              const langPair = dossierPatient.requiredLanguagePair || dossierPatient.languagePairRequired || dossierPatient.primaryLanguage || 'English';
              const priorityLabel = dossierPatient.triagePriority || dossierPatient.priority || 'Routine';
              const regDate = dossierPatient.registrationDate || dossierPatient.registeredDate || '—';
              const originPlace = dossierPatient.countryCity || [dossierPatient.city, dossierPatient.nationality].filter(Boolean).join(', ') || '—';
              const destinationPlace = dossierPatient.destinationHospital || dossierPatient.destinationCountry || dossierHospital?.name || tr('Pending Placement', 'Sugaya Goobta', 'قيد التنسيق', 'በመጠባበቅ ላይ');

              const pipelineStages = [
                { key: 'Pending Triage', label: tr('Intake & Triage', 'Diyaarinta & Qiimeynta', 'الاستقبال والفرز', 'መቀበያ እና ልየታ') },
                { key: 'Assigned', label: tr('Team Assigned', 'Xilsaaridda Kooxda', 'تعيين الفريق', 'የቡድን ምደባ') },
                { key: 'In Translation', label: tr('Translation', 'Turjumaadda', 'الترجمة الطبية', 'የሰነድ ትርጉም') },
                { key: 'Under Medical Review', label: tr('Board Review', 'Eegista Dhakhtarka', 'مراجعة الطبيب', 'የሐኪም ግምገማ') },
                { key: 'Consultation Scheduled', label: tr('Consult Ready', 'Ballanka Diyaar', 'الموعد مجدول', 'ቀጠሮ ተይዟል') },
                { key: 'Completed', label: tr('Completed', 'Dhammaystiran', 'مكتمل', 'ተጠናቋል') }
              ];
              const isArchived = dossierPatient.caseStatus === 'Archived';
              const currentStageIdx = isArchived
                ? pipelineStages.length - 1
                : Math.max(0, pipelineStages.findIndex(s => s.key === dossierPatient.caseStatus));
              const stagePct = Math.round(((currentStageIdx + 1) / pipelineStages.length) * 100);
              const isUrgent = ['Urgent', 'Critical / Emergency', 'Emergency'].includes(priorityLabel);

              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="referral-patient-view-title"
                  className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden text-start"
                >
                  {/* Executive Patient Dossier Header */}
                  <div className="shrink-0 bg-slate-950 text-white px-5 pt-5 pb-0 sm:px-7 sm:pt-6 border-b border-slate-800">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border border-white/15 bg-slate-800 shrink-0">
                          <img
                            src={dossierPatient.avatarUrl || getInitialsAvatar(dossierFullName)}
                            alt={dossierFullName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span dir="ltr" className="font-mono font-bold text-emerald-400 tabular-nums">
                              {dossierPatientCode}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyPatientCode}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                              title={tr('Copy Referral ID', 'Koobi lambarka', 'نسخ رقم الملف', 'መለያውን ቅዳ')}
                            >
                              {copiedCode ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                              <span>{copiedCode ? tr('Copied', 'La koobiyay', 'تم النسخ', 'ተቀድቷል') : tr('Copy', 'Koobi', 'نسخ', 'ቅዳ')}</span>
                            </button>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="font-semibold text-white">{dossierPatient.caseStatus}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className={`font-semibold ${isUrgent ? 'text-amber-300' : 'text-slate-300'}`}>
                              {priorityLabel}
                            </span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="font-mono text-slate-400 tabular-nums">{regDate}</span>
                          </div>

                          <h3
                            id="referral-patient-view-title"
                            className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate"
                          >
                            {dossierFullName}
                          </h3>

                          <p className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{dossierPatient.age ? `${dossierPatient.age} ${tr('yrs', 'sano', 'سنة', 'ዓመት')}` : '—'}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span>{dossierPatient.gender || '—'}</span>
                            {dossierPatient.bloodGroup && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="font-mono font-semibold text-slate-200">{dossierPatient.bloodGroup}</span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span>{docSpecs}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-emerald-300">{destinationPlace}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() => {
                            setDossierPatient(null);
                            setDossierTab('overview');
                            setSearchError('');
                          }}
                          className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <ArrowLeft size={14} className={isRTL ? 'rotate-180' : ''} />
                          <span>{tr('Switch ID', 'Beddel ID', 'تغيير الرقم', 'መለያ ቀይር')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={downloadPatientDossierPDF}
                          className="h-9 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90"
                          style={{ backgroundColor: accentColor }}
                        >
                          <Download size={14} />
                          <span>{tr('Summary PDF', 'Soo Degso PDF', 'ملف PDF', 'PDF አውርድ')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={closeLookupModal}
                          aria-label={tr('Close dossier', 'Xir', 'إغلاق', 'ዝጋ')}
                          className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>

                    {/* Section Tabs inside Patient View */}
                    <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] -mx-1 px-1">
                      {([
                        { id: 'overview' as const, label: tr('Overview & Status', 'Dulmar & Xaaladda', 'نظرة عامة', 'አጠቃላይ እይታ'), icon: User },
                        {
                          id: 'care' as const,
                          label: tr('Care Team & Schedule', 'Kooxda & Ballamaha', 'الفريق والمواعيد', 'ቡድን እና ቀጠሮ'),
                          icon: Stethoscope,
                          count: dossierAppointments.length
                        },
                        {
                          id: 'diagnostics' as const,
                          label: tr('Labs & Clinical', 'Shaybaarka & Warbixin', 'المختبر والتشخيص', 'ላብራቶሪ እና ክሊኒካል'),
                          icon: FlaskConical,
                          count: dossierDiagnostics.length
                        },
                        {
                          id: 'billing' as const,
                          label: tr('Billing & Files', 'Kharashka & Faylasha', 'الفواتير والمرفقات', 'ክፍያ እና ሰነዶች'),
                          icon: Receipt,
                          count: (dossierPatient.medicalAttachments?.length || 0) + dossierTransactions.length
                        }
                      ]).map(tab => {
                        const TabIcon = tab.icon;
                        const active = dossierTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setDossierTab(tab.id)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'border-emerald-400 text-white'
                                : 'border-transparent text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <TabIcon size={14} className={active ? 'text-emerald-400' : 'text-slate-400'} />
                            <span>{tab.label}</span>
                            {typeof tab.count === 'number' && tab.count > 0 && (
                              <span className="font-mono text-[11px] tabular-nums text-slate-400">
                                ({tab.count})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scrollable Patient Dossier Content */}
                  <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-7 space-y-6 bg-slate-50/70 dark:bg-slate-950/60">
                    {/* TAB 1: OVERVIEW & LIVE PIPELINE */}
                    {dossierTab === 'overview' && (
                      <div className="space-y-6">
                        {/* 6-Stage Referral Progress Pipeline */}
                        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                {tr('Live Referral Progress Track', 'Heerka Socodka Gudbinta Bukaanka', 'مسار تقدم ملف الإحالة', 'የሪፈራል ሂደት ደረጃ')}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {isArchived
                                  ? tr('Case archived after completion.', 'Kiiska waa la kaydiyay kaddib dhammaystirka.', 'تمت أرشفة الملف بعد اكتمال العلاج.', 'ጉዳዩ ከተጠናቀቀ በኋላ ተመዝግቧል።')
                                  : tr('Real-time coordination milestone updated by Medi-Bridge Triage & Medical Board.', 'Xogta waxaa si toos ah u cusbooneysiiya Xafiiska Qiimeynta iyo Golaha Dhakhaatiirta.', 'تحديث مباشر لمراحل التنسيق من الفريق الطبي.', 'በህክምና ቦርዱ የተረጋገጠ ቀጥታ የሂደት መረጃ።')}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                              {stagePct}% · {dossierPatient.caseStatus}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                            {pipelineStages.map((stage, idx) => {
                              const done = idx < currentStageIdx || (dossierPatient.caseStatus === 'Completed' && idx === currentStageIdx);
                              const active = idx === currentStageIdx && dossierPatient.caseStatus !== 'Completed';
                              return (
                                <div
                                  key={stage.key}
                                  className={`p-3 rounded-xl border transition-colors ${
                                    active
                                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500/60'
                                      : done
                                        ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                                        : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800/80 opacity-65'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="font-mono text-[11px] font-bold tabular-nums text-slate-400">
                                      0{idx + 1}
                                    </span>
                                    {done ? (
                                      <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    ) : active ? (
                                      <Clock size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    ) : (
                                      <span className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                                    )}
                                  </div>
                                  <p className={`text-xs font-semibold leading-snug ${active || done ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                                    {stage.label}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </section>

                        {/* Summary Metrics Row */}
                        <section className="grid grid-cols-2 sm:grid-cols-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                          <div className="p-4">
                            <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Required Specialty', 'Takhasuska', 'التخصص المطلوب', 'የሚያስፈልገው ክፍል')}</p>
                            <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate" title={docSpecs}>{docSpecs}</p>
                          </div>
                          <div className="p-4">
                            <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Consultations', 'Ballamaha', 'المواعيد', 'ቀጠሮዎች')}</p>
                            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">{dossierAppointments.length}</p>
                          </div>
                          <div className="p-4">
                            <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Diagnostic Reports', 'Warbixinnada Shaybaarka', 'تقارير المختبر', 'የምርመራ ውጤቶች')}</p>
                            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">{dossierDiagnostics.length}</p>
                          </div>
                          <div className="p-4">
                            <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Account Balance', 'Haraaga Xisaabta', 'الرصيد المتبقي', 'ቀሪ ክፍያ')}</p>
                            <p className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${dossierBilling.balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                              {currSym}{dossierBilling.balance.toLocaleString()}
                            </p>
                          </div>
                        </section>

                        {/* 2-Column Patient Demographics & Clinical Referral Profile */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                          {/* Patient Profile & Emergency Contact */}
                          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                              <User size={15} style={{ color: accentColor }} />
                              <span>{tr('Patient Demographics & Contact', 'Xogta Shaqsiga & Xiriirka', 'بيانات المريض والتواصل', 'የታካሚ መረጃ እና መገኛ')}</span>
                            </h4>
                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-xs">
                              <div>
                                <dt className="text-slate-500 dark:text-slate-400">{tr('Origin / Residence', 'Deegaanka / Dalka', 'مكان الإقامة', 'መኖሪያ')}</dt>
                                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">{originPlace}</dd>
                              </div>
                              <div>
                                <dt className="text-slate-500 dark:text-slate-400">{tr('Language Pair', 'Luqadda La-talinta', 'زوج اللغات', 'የቋንቋ ጥንድ')}</dt>
                                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">{langPair}</dd>
                              </div>
                              <div>
                                <dt className="text-slate-500 dark:text-slate-400">{tr('Patient Phone & WhatsApp', 'Telefoonka & WhatsApp-ka', 'هاتف المريض والواتساب', 'የታካሚ ስልክ እና ዋትስአፕ')}</dt>
                                <dd className="mt-1 space-y-1">
                                  {dossierPatient.phone ? (
                                    <a
                                      href={`tel:${dossierPatient.phone.replace(/[^\d+]/g, '')}`}
                                      dir="ltr"
                                      className="inline-flex items-center gap-1.5 font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                                    >
                                      <Phone size={12} />
                                      <span>{dossierPatient.phone}</span>
                                    </a>
                                  ) : (
                                    <span dir="ltr" className="font-mono font-semibold text-slate-900 dark:text-white">—</span>
                                  )}
                                  {dossierPatient.extraPhone && (
                                    <div>
                                      <a
                                        href={`tel:${dossierPatient.extraPhone.replace(/[^\d+]/g, '')}`}
                                        dir="ltr"
                                        className="inline-flex items-center gap-1.5 font-mono font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                                      >
                                        <Phone size={12} />
                                        <span>{dossierPatient.extraPhone}</span>
                                      </a>
                                    </div>
                                  )}
                                  {dossierPatient.whatsappNumber && dossierPatient.whatsappNumber.replace(/[^\d]/g, '').length >= 6 && (
                                    <div>
                                      <a
                                        href={`https://wa.me/${dossierPatient.whatsappNumber.replace(/[^\d]/g, '').replace(/^00/, '')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        dir="ltr"
                                        className="inline-flex items-center gap-1.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                                      >
                                        <MessageCircle size={12} />
                                        <span>{dossierPatient.whatsappNumber}</span>
                                      </a>
                                    </div>
                                  )}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-slate-500 dark:text-slate-400">{tr('Email Address', 'Iimaylka', 'البريد الإلكتروني', 'ኢሜይል')}</dt>
                                <dd className="font-medium text-slate-900 dark:text-white mt-0.5 truncate">{dossierPatient.email || '—'}</dd>
                              </div>
                              {dossierPatient.passportNumber && (
                                <div>
                                  <dt className="text-slate-500 dark:text-slate-400">{tr('Passport Reference', 'Baasaboorka', 'رقم الجواز', 'ፓስፖርት')}</dt>
                                  <dd dir="ltr" className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{dossierPatient.passportNumber}</dd>
                                </div>
                              )}
                              <div>
                                <dt className="text-slate-500 dark:text-slate-400">{tr('Destination Hospital / Hub', 'Isbitaalka Loo Wado', 'الوجهة العلاجية', 'መድረሻ ሆስፒታል')}</dt>
                                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">{destinationPlace}</dd>
                              </div>
                              <div className="sm:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <dt className="text-slate-500 dark:text-slate-400">{tr('Emergency / Family Representative', 'Wakiilka Qoyska / Degdegga', 'جهة اتصال الطوارئ', 'የአደጋ ጊዜ ተወካይ')}</dt>
                                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 flex flex-wrap items-center gap-3">
                                  <span>{dossierPatient.emergencyContactName || '—'}</span>
                                  {dossierPatient.emergencyContactPhone && dossierPatient.emergencyContactPhone.replace(/[^\d]/g, '').length >= 6 && (
                                    <a
                                      href={`tel:${dossierPatient.emergencyContactPhone.replace(/[^\d+]/g, '')}`}
                                      dir="ltr"
                                      className="inline-flex items-center gap-1 font-mono text-blue-600 dark:text-blue-400 hover:underline"
                                    >
                                      <Phone size={12} />
                                      <span>{dossierPatient.emergencyContactPhone}</span>
                                    </a>
                                  )}
                                  {dossierPatient.emergencyContactWhatsapp && dossierPatient.emergencyContactWhatsapp.replace(/[^\d]/g, '').length >= 6 && (
                                    <a
                                      href={`https://wa.me/${dossierPatient.emergencyContactWhatsapp.replace(/[^\d]/g, '').replace(/^00/, '')}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      dir="ltr"
                                      className="inline-flex items-center gap-1 font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
                                    >
                                      <MessageCircle size={12} />
                                      <span>{dossierPatient.emergencyContactWhatsapp}</span>
                                    </a>
                                  )}
                                </dd>
                              </div>
                            </dl>
                          </section>

                          {/* Clinical Condition & Medical Triage Notes */}
                          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                              <HeartPulse size={15} style={{ color: accentColor }} />
                              <span>{tr('Clinical Condition & Triage Notes', 'Xaaladda Caafimaad & Taariikhda', 'الحالة السريرية والتشخيص', 'ክሊኒካዊ ሁኔታ እና ታሪክ')}</span>
                            </h4>
                            <div className="space-y-3 text-xs">
                              <div>
                                <p className="text-slate-500 dark:text-slate-400">{tr('Primary Diagnosis / Chief Complaint', 'Xaaladda Ugu Weyn', 'التشخيص / الشكوى الرئيسية', 'ዋና ምርመራ')}</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5 leading-relaxed">
                                  {dossierPatient.primaryCondition || dossierPatient.chiefComplaint || dossierPatient.clinicalSummary || tr('Pending clinical intake summary.', 'Qiimeyn hordhac ah ayaa socota.', 'بانتظار ملخص التقييم الطبي.', 'የመጀመሪያ ግምገማ በመጠባበቅ ላይ።')}
                                </p>
                              </div>

                              {dossierPatient.vitalSignsSummary && (
                                <div>
                                  <p className="text-slate-500 dark:text-slate-400">{tr('Recorded Vital Signs', 'Calaamadaha Muhiimka ah', 'العلامات الحيوية', 'ወሳኝ ምልክቶች')}</p>
                                  <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5">{dossierPatient.vitalSignsSummary}</p>
                                </div>
                              )}

                              {dossierPatient.chronicConditions && (
                                <div>
                                  <p className="text-slate-500 dark:text-slate-400">{tr('Chronic Conditions', 'Xanuunnada Joogtada ah', 'الأمراض المزمنة', 'ሥር የሰደዱ ሕመሞች')}</p>
                                  <p className="text-slate-800 dark:text-slate-200 mt-0.5">{dossierPatient.chronicConditions}</p>
                                </div>
                              )}

                              {dossierPatient.medicalHistoryNotes && (
                                <div>
                                  <p className="text-slate-500 dark:text-slate-400">{tr('Medical History & Referral Notes', 'Taariikhda Caafimaadka', 'التاريخ المرضي وملاحظات الإحالة', 'የህክምና ታሪክ')}</p>
                                  <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{dossierPatient.medicalHistoryNotes}</p>
                                </div>
                              )}

                              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2">
                                <AlertTriangle size={14} className={dossierPatient.allergies && dossierPatient.allergies.toLowerCase() !== 'none' ? 'text-rose-500 shrink-0 mt-0.5' : 'text-slate-400 shrink-0 mt-0.5'} />
                                <div>
                                  <span className="text-slate-500 dark:text-slate-400">{tr('Known Allergies', 'Xasaasiyadaha', 'الحساسية الدوائية', 'አለርጂዎች')}: </span>
                                  <span className={`font-semibold ${dossierPatient.allergies && dossierPatient.allergies.toLowerCase() !== 'none' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                                    {dossierPatient.allergies || tr('None reported', 'Lama soo sheegin', 'لا توجد حساسية مسجلة', 'የተመዘገበ የለም')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </section>
                        </div>

                        {/* Care Team Preview Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={assignedDoctorForDossier?.avatarUrl || getInitialsAvatar(assignedDoctorForDossier?.fullName || 'Dr')}
                                alt={assignedDoctorForDossier?.fullName || 'Consulting Specialist'}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  {tr('Consulting Specialist', 'Dhakhtarka Loo Xilsaaray', 'الطبيب الاستشاري', 'የተመደበው ስፔሻሊስት')}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {assignedDoctorForDossier?.fullName || tr('Under Medical Board Review', 'Qiimeyn ayuu ku jiraa', 'قيد المراجعة الطبية', 'በግምገማ ላይ')}
                                </p>
                                {assignedDoctorForDossier && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {assignedDoctorForDossier.specialty} · {assignedDoctorForDossier.hospitalAffiliation}
                                  </p>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDossierTab('care')}
                              className="text-xs font-semibold hover:underline shrink-0 cursor-pointer"
                              style={{ color: accentColor }}
                            >
                              {tr('Details', 'Faahfaahin', 'التفاصيل', 'ዝርዝር')}
                            </button>
                          </div>

                          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={assignedTranslatorForDossier?.avatarUrl || getInitialsAvatar(assignedTranslatorForDossier?.fullName || 'CMI')}
                                alt={assignedTranslatorForDossier?.fullName || 'Medical Interpreter'}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  {tr('Assigned Medical Interpreter', 'Turjubaanka Loo Xilsaaray', 'المترجم الطبي المعين', 'የተመደበው ተርጓሚ')}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {assignedTranslatorForDossier?.fullName || tr('Awaiting Language Pairing', 'Sugaya Turjubaan', 'بانتظار التعيين', 'በመጠባበቅ ላይ')}
                                </p>
                                {assignedTranslatorForDossier && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {(assignedTranslatorForDossier.languagePairs || []).join(' · ')}
                                  </p>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDossierTab('diagnostics')}
                              className="text-xs font-semibold hover:underline shrink-0 cursor-pointer"
                              style={{ color: accentColor }}
                            >
                              {tr('Reports', 'Warbixinnada', 'التقارير', 'ውጤቶች')}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: CARE TEAM, DEPARTMENTS & SCHEDULED CONSULTATIONS */}
                    {dossierTab === 'care' && (
                      <div className="space-y-6">
                        {/* Specialist, Interpreter & Partner Hospital */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <Stethoscope size={14} style={{ color: accentColor }} />
                                <span>{tr('Consulting Specialist Doctor', 'Dhakhtarka Takhasuska', 'الطبيب الاستشاري', 'ስፔሻሊስት ሐኪም')}</span>
                              </span>
                              {assignedDoctorForDossier?.doctorCode && (
                                <span className="font-mono text-[11px] text-slate-500">{assignedDoctorForDossier.doctorCode}</span>
                              )}
                            </div>
                            {assignedDoctorForDossier ? (
                              <div className="flex items-start gap-3.5">
                                <img
                                  src={assignedDoctorForDossier.avatarUrl || getInitialsAvatar(assignedDoctorForDossier.fullName)}
                                  alt={assignedDoctorForDossier.fullName}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                                <div className="min-w-0 space-y-1 text-xs">
                                  <p className="text-sm font-bold text-slate-900 dark:text-white">{assignedDoctorForDossier.fullName}</p>
                                  <p className="font-medium" style={{ color: accentColor }}>
                                    {assignedDoctorForDossier.specialty}
                                    {assignedDoctorForDossier.subSpecialty ? ` · ${assignedDoctorForDossier.subSpecialty}` : ''}
                                  </p>
                                  <p className="text-slate-600 dark:text-slate-300">
                                    {assignedDoctorForDossier.hospitalAffiliation} ({assignedDoctorForDossier.country})
                                  </p>
                                  <p className="text-slate-500 dark:text-slate-400">
                                    {(assignedDoctorForDossier.languages || []).join(' · ')}
                                    {assignedDoctorForDossier.availability ? ` · ${assignedDoctorForDossier.availability}` : ''}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {tr('A specialist matching your diagnosis is currently being assigned by the medical board.', 'Guddiga caafimaadku waxay hadda xulayaan dhakhtarka takhasuska ku habboon.', 'تعمل الهيئة الطبية على تعيين الاستشاري المناسب.', 'ተገቢው ስፔሻሊስት ሐኪም በመመደብ ላይ ነው።')}
                              </p>
                            )}
                          </section>

                          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <Languages size={14} style={{ color: accentColor }} />
                                <span>{tr('Certified Medical Interpreter', 'Turjubaanka Caafimaadka', 'المترجم الطبي المعتمد', 'የህክምና ተርጓሚ')}</span>
                              </span>
                              {assignedTranslatorForDossier?.translatorCode && (
                                <span className="font-mono text-[11px] text-slate-500">{assignedTranslatorForDossier.translatorCode}</span>
                              )}
                            </div>
                            {assignedTranslatorForDossier ? (
                              <div className="flex items-start gap-3.5">
                                <img
                                  src={assignedTranslatorForDossier.avatarUrl || getInitialsAvatar(assignedTranslatorForDossier.fullName)}
                                  alt={assignedTranslatorForDossier.fullName}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                                <div className="min-w-0 space-y-1 text-xs">
                                  <p className="text-sm font-bold text-slate-900 dark:text-white">{assignedTranslatorForDossier.fullName}</p>
                                  <p className="font-medium text-slate-700 dark:text-slate-300">
                                    {assignedTranslatorForDossier.certificationLevel || 'Certified Medical Interpreter'}
                                  </p>
                                  <p className="text-slate-600 dark:text-slate-300">
                                    {(assignedTranslatorForDossier.languagePairs || []).join(' · ')}
                                  </p>
                                  {assignedTranslatorForDossier.medicalDomains && assignedTranslatorForDossier.medicalDomains.length > 0 && (
                                    <p className="text-slate-500 dark:text-slate-400">
                                      {assignedTranslatorForDossier.medicalDomains.join(' · ')}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {tr('A bilingual medical interpreter for your consultation language pair will be paired shortly.', 'Waxaa dhowaan laguu xilsaari doonaa turjubaan caafimaad.', 'سيتم تعيين مترجم طبي لزوج اللغات المطلوب قريباً.', 'ተርጓሚ በቅርቡ ይመደባል።')}
                              </p>
                            )}
                          </section>
                        </div>

                        {/* Partner Hospital Card if matched */}
                        {dossierHospital && (
                          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                                <Building2 size={20} style={{ color: accentColor }} />
                              </div>
                              <div className="min-w-0 text-xs space-y-0.5">
                                <p className="text-slate-500 dark:text-slate-400">
                                  {tr('Accredited Destination Hospital', 'Isbitaalka La Aqoonsan Yahay', 'المستشفى الشريك المعتمد', 'የተረጋገጠ አጋር ሆስፒታል')}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">{dossierHospital.name}</p>
                                <p className="text-slate-600 dark:text-slate-300">
                                  {dossierHospital.city}, {dossierHospital.country}
                                  {dossierHospital.accreditation ? ` · ${dossierHospital.accreditation}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5 sm:text-end shrink-0">
                              {dossierHospital.phone && <p dir="ltr" className="font-mono">{dossierHospital.phone}</p>}
                              {dossierHospital.email && <p className="font-mono">{dossierHospital.email}</p>}
                            </div>
                          </section>
                        )}

                        {/* Multi-Department Care Tracks if present */}
                        {dossierPatient.careDepartments && dossierPatient.careDepartments.length > 0 && (
                          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                              <ClipboardList size={15} style={{ color: accentColor }} />
                              <span>{tr('Department Care Pathways', 'Qaybaha Daryeelka Caafimaadka', 'مسارات الأقسام الطبية', 'የህክምና ክፍል ሂደቶች')}</span>
                            </h4>
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                              {dossierPatient.careDepartments.map(track => (
                                <div key={track.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div>
                                    <p className="font-semibold text-slate-900 dark:text-white">{track.department}</p>
                                    {track.notes && <p className="text-slate-500 dark:text-slate-400 mt-0.5">{track.notes}</p>}
                                  </div>
                                  <div className="text-end">
                                    <p className="font-semibold text-slate-700 dark:text-slate-200">{track.consultState}</p>
                                    {track.doctorName && <p className="text-slate-500 dark:text-slate-400">{track.doctorName}</p>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                        {/* Scheduled Consultations & Clinical SOAP Plans */}
                        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <CalendarDays size={15} style={{ color: accentColor }} />
                            <span>{tr('Scheduled Consultations & Treatment Plans', 'Ballamaha & Qorshaha Daaweynta', 'المواعيد وخطط العلاج', 'ቀጠሮዎች እና የህክምና እቅዶች')}</span>
                          </h4>

                          {dossierAppointments.length > 0 ? (
                            <div className="space-y-4">
                              {dossierAppointments.map(apt => (
                                <div key={apt.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                                  <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="space-y-0.5">
                                      <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="font-mono font-bold" style={{ color: accentColor }}>{apt.appointmentCode}</span>
                                        <span aria-hidden="true" className="text-slate-400">·</span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">{apt.status}</span>
                                        <span aria-hidden="true" className="text-slate-400">·</span>
                                        <span className="text-slate-500 dark:text-slate-400">{apt.type}</span>
                                      </div>
                                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                                        {apt.doctorName} — {apt.specialty}
                                      </p>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {apt.roomOrLink}
                                        {apt.translatorName ? ` · ${tr('Interpreter', 'Turjubaan', 'المترجم', 'ተርጓሚ')}: ${apt.translatorName}` : ''}
                                      </p>
                                    </div>
                                    <div className="text-xs sm:text-end font-mono tabular-nums">
                                      <p className="font-bold text-slate-900 dark:text-white">{apt.date}</p>
                                      <p className="text-slate-500 dark:text-slate-400">
                                        {apt.time}{apt.durationMinutes ? ` (${apt.durationMinutes} min)` : ''}
                                      </p>
                                    </div>
                                  </div>

                                  {(apt.soapAssessment || apt.soapPlan || apt.treatmentPlanSummary || apt.icd10Code) && (
                                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                      {(apt.soapAssessment || apt.icd10Code) && (
                                        <div>
                                          <p className="text-slate-500 dark:text-slate-400">{tr('Clinical Assessment & ICD-10', 'Qiimeynta Dhakhtarka & ICD-10', 'التقييم السريري وICD-10', 'ክሊኒካዊ ግምገማ')}</p>
                                          {apt.icd10Code && <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{apt.icd10Code}</p>}
                                          {apt.soapAssessment && <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{apt.soapAssessment}</p>}
                                        </div>
                                      )}
                                      {(apt.soapPlan || apt.treatmentPlanSummary) && (
                                        <div>
                                          <p className="text-slate-500 dark:text-slate-400">{tr('Recommended Treatment Plan', 'Qorshaha Daaweynta', 'خطة العلاج الموصى بها', 'የህክምና እቅድ')}</p>
                                          <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{apt.soapPlan || apt.treatmentPlanSummary}</p>
                                          {apt.followUpTimeline && (
                                            <p className="text-slate-500 dark:text-slate-400 mt-1">
                                              {tr('Follow-Up', 'Dabagal', 'المتابعة', 'ክትትል')}: {apt.followUpTimeline}
                                            </p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {apt.prescriptions && apt.prescriptions.length > 0 && (
                                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                        <Pill size={13} style={{ color: accentColor }} />
                                        <span>{tr('Prescribed Medications', 'Daawooyinka La Qoray', 'الوصفات الطبية', 'የታዘዙ መድሃኒቶች')}</span>
                                      </p>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {apt.prescriptions.map(rx => (
                                          <div key={rx.id} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs">
                                            <p className="font-semibold text-slate-900 dark:text-white">{rx.medicationName} · {rx.dosage}</p>
                                            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                                              {rx.route} · {rx.frequency} · {rx.duration}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {tr('No consultations scheduled yet. Our coordination desk will notify you once a slot is confirmed.', 'Weli ballan lama qaban. Xafiiska isku-xirka ayaa kula soo socodsiin doona.', 'لا توجد مواعيد مجدولة بعد.', 'እስካሁን የተያዘ ቀጠሮ የለም።')}
                            </p>
                          )}
                        </section>
                      </div>
                    )}

                    {/* TAB 3: DIAGNOSTICS, LAB RESULTS & TRANSLATION */}
                    {dossierTab === 'diagnostics' && (
                      <div className="space-y-6">
                        {dossierPatient.interpreterTranslationNotes && (
                          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <Languages size={15} style={{ color: accentColor }} />
                                <span>{tr('Medical Interpreter Notes', 'Qoraalka Turjubaanka Caafimaadka', 'ملاحظات المترجم الطبي', 'የተርጓሚ ማስታወሻ')}</span>
                              </h4>
                              {dossierPatient.interpreterConsultState && (
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                  {dossierPatient.interpreterConsultState}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                              {dossierPatient.interpreterTranslationNotes}
                            </p>
                          </section>
                        )}

                        {dossierDiagnostics.length > 0 ? (
                          <div className="space-y-5">
                            {dossierDiagnostics.map(rep => (
                              <section key={rep.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                                  <div className="space-y-0.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                      <span className="font-mono font-bold" style={{ color: accentColor }}>{rep.reportCode}</span>
                                      <span aria-hidden="true" className="text-slate-400">·</span>
                                      <span className="font-semibold text-slate-700 dark:text-slate-200">{rep.category}</span>
                                      <span aria-hidden="true" className="text-slate-400">·</span>
                                      <span className={`font-semibold ${rep.status === 'Critical Alert' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                        {rep.status}
                                      </span>
                                    </div>
                                    <h4 className="text-base font-bold text-slate-900 dark:text-white">
                                      {rep.testTitle || (rep as any).testName}
                                    </h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                      {tr('Ordered by', 'Waxaa dalbaday', 'بأمر الطبيب', 'ያዘዘው ሐኪም')}: {rep.orderingDoctorName}
                                      {rep.translatorName ? ` · ${tr('Translated by', 'Turjumay', 'ترجمة', 'ተርጓሚ')}: ${rep.translatorName}` : ''}
                                    </p>
                                  </div>
                                  <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 sm:text-end">
                                    <p>{tr('Result', 'Natiijo', 'النتيجة', 'ውጤት')}: {rep.resultDate}</p>
                                    {rep.verifiedByDoctor && (
                                      <p className="font-sans font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1 sm:justify-end">
                                        <ShieldCheck size={12} />
                                        <span>{tr('Doctor Verified', 'Dhakhtar Xaqiijiyay', 'معتمد طبياً', 'በሐኪም የተረጋገጠ')}</span>
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {(rep.conclusionDiagnosis || rep.clinicalSummary || rep.radiologyFindings) && (
                                  <div className="space-y-2.5 text-xs">
                                    {rep.conclusionDiagnosis && (
                                      <div>
                                        <p className="text-slate-500 dark:text-slate-400">{tr('Diagnostic Conclusion', 'Gunaanadka Baaritaanka', 'الخلاصة التشخيصية', 'የምርመራ ማጠቃለያ')}</p>
                                        <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{rep.conclusionDiagnosis}</p>
                                      </div>
                                    )}
                                    {rep.clinicalSummary && (
                                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{rep.clinicalSummary}</p>
                                    )}
                                    {rep.radiologyFindings && (
                                      <div>
                                        <p className="text-slate-500 dark:text-slate-400">{tr('Imaging / Clinical Findings', 'Natiijada Sawirrada / Shaybaarka', 'نتائج الأشعة والفحوصات', 'የምስል እና የላብራቶሪ ግኝቶች')}</p>
                                        <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{rep.radiologyFindings}</p>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {(rep.translatedSummary || rep.translatedSummarySo) && (
                                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                                      {tr('Translated Patient Summary', 'Nuxurka Warbixinta ee La Turjumay', 'الملخص المترجم للمريض', 'የተተረጎመ ማጠቃለያ')}
                                      {rep.translatedLanguage ? ` (${rep.translatedLanguage})` : ''}
                                    </p>
                                    <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                                      {rep.translatedSummary || rep.translatedSummarySo}
                                    </p>
                                  </div>
                                )}

                                {rep.parameters && rep.parameters.length > 0 && (
                                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                                    <table className="w-full text-xs border-collapse">
                                      <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                                        <tr>
                                          <th className="py-2.5 px-3 text-start font-semibold">{tr('Parameter', 'Cabirka', 'المؤشر', 'መለኪያ')}</th>
                                          <th className="py-2.5 px-3 text-end font-semibold">{tr('Result', 'Natiijo', 'النتيجة', 'ውጤት')}</th>
                                          <th className="py-2.5 px-3 text-start font-semibold">{tr('Reference', 'Heerka Caadiga ah', 'المعدل الطبيعي', 'መደበኛ ክልል')}</th>
                                          <th className="py-2.5 px-3 text-end font-semibold">{tr('Flag', 'Xaaladda', 'التقييم', 'ሁኔታ')}</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {rep.parameters.map((param, pIdx) => {
                                          const flag = param.flag || 'Normal';
                                          const isAbnormal = flag !== 'Normal';
                                          return (
                                            <tr key={`${rep.id}-param-${pIdx}`}>
                                              <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">{param.parameter}</td>
                                              <td className="py-2 px-3 text-end font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                                                {param.resultValue} {param.unit}
                                              </td>
                                              <td className="py-2 px-3 font-mono text-slate-500 dark:text-slate-400 tabular-nums">{param.referenceRange}</td>
                                              <td className={`py-2 px-3 text-end font-semibold ${isAbnormal ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                                {flag}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </section>
                            ))}
                          </div>
                        ) : (
                          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                            <FlaskConical size={28} className="mx-auto text-slate-400" />
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                              {tr('No diagnostic or laboratory reports uploaded yet.', 'Weli warbixin shaybaar lama soo gelin.', 'لا توجد تقارير مختبر أو أشعة مرفوعة بعد.', 'እስካሁን የተጫነ የላብራቶሪ ውጤት የለም።')}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 4: BILLING BREAKDOWN, PAYMENTS & DOCUMENTS */}
                    {dossierTab === 'billing' && (
                      <div className="space-y-6">
                        {/* Settlement KPI Strip + Progress */}
                        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                              <Receipt size={15} style={{ color: accentColor }} />
                              <span>{tr('Itemized Cost & Payment Status', 'Faahfaahinta Kharashka & Lacag-bixinta', 'تفاصيل التكلفة والمدفوعات', 'የክፍያ ዝርዝር እና ሁኔታ')}</span>
                            </h4>
                            <span className="font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                              {dossierBilling.totalBilled > 0
                                ? `${Math.min(100, Math.round((dossierBilling.totalPaid / dossierBilling.totalBilled) * 100))}% ${tr('Settled', 'La Bixiyay', 'مسدد', 'ተከፍሏል')}`
                                : tr('No Invoice Posted', 'Biil Weli Lama Qorin', 'لا توجد فاتورة', 'ክፍያ አልተመዘገበም')}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                            <div className="p-4">
                              <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Total Estimated / Billed', 'Wadarta Guud', 'إجمالي الفاتورة', 'ጠቅላላ ክፍያ')}</p>
                              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                                {currSym}{dossierBilling.totalBilled.toLocaleString()}
                              </p>
                            </div>
                            <div className="p-4">
                              <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Amount Paid', 'Lacagta La Bixiyay', 'المبلغ المدفوع', 'የተከፈለ መጠን')}</p>
                              <p className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                                {currSym}{dossierBilling.totalPaid.toLocaleString()}
                              </p>
                            </div>
                            <div className="p-4">
                              <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Remaining Balance', 'Haraaga Dhiman', 'المبلغ المتبقي', 'ቀሪ ሂሳብ')}</p>
                              <p className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${dossierBilling.balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {currSym}{dossierBilling.balance.toLocaleString()}
                              </p>
                            </div>
                          </div>

                          {/* Itemized Fee Breakdown */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-slate-300">{tr('Agency Intake & Triage', 'Khidmada Xafiiska', 'رسوم التنسيق', 'የቢሮ አገልግሎት')}</span>
                              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{currSym}{dossierBilling.intakeFee.toLocaleString()}</span>
                            </div>
                            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-slate-300">{tr('Specialist Consult Fee', 'Khidmada Dhakhtarka', 'رسوم الاستشارة', 'የሐኪም ምክክር')}</span>
                              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{currSym}{dossierBilling.consultFee.toLocaleString()}</span>
                            </div>
                            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-slate-300">{tr('Medical Translation', 'Khidmada Turjumaadda', 'رسوم الترجمة', 'የትርጉም ክፍያ')}</span>
                              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{currSym}{dossierBilling.translationFee.toLocaleString()}</span>
                            </div>
                          </div>
                        </section>

                        {/* Payment Transactions Ledger */}
                        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <CreditCard size={15} style={{ color: accentColor }} />
                            <span>{tr('Recorded Payments & Receipts', 'Dhaqdhaqaaqyada Lacag-bixinta', 'سجل المدفوعات والإيصالات', 'የክፍያ መዝገቦች')}</span>
                          </h4>
                          {dossierTransactions.length > 0 ? (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                              {dossierTransactions.map((tx: any) => (
                                <div key={tx.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 dark:text-white truncate">{tx.description}</p>
                                    <p className="text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                      {tx.date} · {tx.reference || tx.id} · {tx.paymentMethod || 'Cash'}
                                    </p>
                                  </div>
                                  <div className="text-end shrink-0">
                                    <p className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                      {currSym}{Number(tx.amount || 0).toLocaleString()}
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{tx.status || 'Settled'}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {tr('No payment receipts recorded under this case yet.', 'Weli rasiidh lacag-bixin ah lagama diiwaangelin kiiskan.', 'لم يتم تسجيل إيصالات دفع لهذا الملف بعد.', 'እስካሁን የተመዘገበ የክፍያ ደረሰኝ የለም።')}
                            </p>
                          )}
                        </section>

                        {/* Uploaded Medical Attachments */}
                        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Paperclip size={15} style={{ color: accentColor }} />
                            <span>{tr('Attached Clinical Files & Scans', 'Lifaaqyada Faylasha Caafimaadka', 'المرفقات والتقارير الطبية', 'የተያያዙ የህክምና ሰነዶች')}</span>
                          </h4>
                          {dossierPatient.medicalAttachments && dossierPatient.medicalAttachments.length > 0 ? (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                              {dossierPatient.medicalAttachments.map(att => (
                                <div key={att.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 dark:text-white truncate">{att.fileName}</p>
                                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                                      {att.category}
                                      {att.department ? ` · ${att.department}` : ''}
                                      {att.uploadedAt ? ` · ${att.uploadedAt}` : ''}
                                    </p>
                                  </div>
                                  {att.fileUrl && (
                                    <a
                                      href={att.fileUrl}
                                      download={att.fileName}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
                                      style={{ color: accentColor }}
                                    >
                                      <span>{tr('View File', 'Fur Faylka', 'عرض الملف', 'ፋይል ክፈት')}</span>
                                      <ExternalLink size={12} />
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {tr('No digital scans or attachments have been linked to this public summary.', 'Faylal dheeraad ah laguma darin dulmarkan.', 'لا توجد مرفقات رقمية مرتبطة بهذا الملخص.', 'ምንም የተያያዙ ፋይሎች የሉም።')}
                            </p>
                          )}
                        </section>
                      </div>
                    )}
                  </div>

                  {/* Sticky Bottom Footer */}
                  <div className="shrink-0 px-5 py-3.5 sm:px-7 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck size={14} style={{ color: accentColor }} />
                      <span>{tr('Verified Patient Referral Dossier', 'Gal Caafimaad oo La Xaqiijiyay', 'ملف إحالة طبي موثق', 'የተረጋገጠ የታካሚ ሪፈራል መዝገብ')}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={closeLookupModal}
                        className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        {tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </div>
        )}
      </div>
    </MotionConfig>
  );
};
